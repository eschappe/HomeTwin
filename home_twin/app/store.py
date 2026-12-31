"""Everything the user can configure: validation, storage and backups. Lives in /data, never in the image."""
import hashlib
import hmac
import json
import math
import os
import pathlib
import re
import secrets as _secrets
import threading
from urllib.parse import urlsplit

import planmodel

DATA = pathlib.Path(os.environ.get("TWIN_DATA", "/data"))
LOCK = threading.RLock()
ENTITY = re.compile(r"[a-z0-9_]{1,40}\.[a-z0-9_]{1,200}")
KINDS = ("light", "switch", "fan", "climate", "cover", "player", "media", "vacuum", "lock", "contact", "presence",
         "temperature", "humidity", "illuminance", "battery")
LAYERS = ("zones", "lights", "lux", "climate", "presence", "vacuum", "model", "cameras")
MAP_KINDS = ("rooms", "path", "coverage")
VAC_SENSORS = ("room", "battery", "tracker", "progress", "last_clean")

DEFAULTS = {
    "version": 1,
    "setupComplete": False,
    "general": {"title": "Home Twin", "units": "imperial", "temperature": "auto", "theme": "auto",
                "display": "desktop", "startFloor": "", "startLayer": "lights"},
    "model": {"source": "demo"},
    "devices": {},
    "metrics": {"outside": "", "inside": "", "power": ""},
    "controls": {"enabled": False, "garage": False},
    "cameras": {"enabled": True, "allow": []},
    "vacuums": [],
    "flights": {"source": "off", "lat": None, "lon": None, "north": 0, "radius": 5, "ceiling": 12000,
                "refresh": 20, "url": ""},
    "scans": [],
}

number, text = planmodel.number, planmodel.text


def entity(value, label, domains=None, optional=False):
    if optional and value in ("", None):
        return ""
    if not isinstance(value, str) or not ENTITY.fullmatch(value):
        raise ValueError(f"{label} is not a valid entity ID")
    if domains and value.split(".")[0] not in domains:
        raise ValueError(f"{label} must be a {' or '.join(domains)} entity")
    return value


def choice(value, allowed, label):
    if value not in allowed:
        raise ValueError(f"{label} has an unknown value")
    return value


def flag(value, label):
    if not isinstance(value, bool):
        raise ValueError(f"{label} must be on or off")
    return value


def http_url(value, label):
    if not isinstance(value, str) or len(value) > 500:
        raise ValueError(f"{label} must be a web address")
    value = value.strip().rstrip("/")
    try:
        parts = urlsplit(value)
        parts.port
    except ValueError:
        raise ValueError(f"{label} is not a valid web address") from None
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password or parts.fragment:
        raise ValueError(f"{label} must start with http:// or https:// and contain no sign-in details")
    return value


def clean_general(v):
    return {"title": text(v["title"], 40, "Name"), "units": choice(v["units"], ("imperial", "metric"), "Units"),
            "temperature": choice(v["temperature"], ("auto", "F", "C"), "Temperature unit"),
            "theme": choice(v["theme"], ("auto", "dark", "light"), "Theme"),
            "display": choice(v["display"], ("desktop", "touch"), "Layout"),
            "startFloor": text(str(v["startFloor"]), 60, "Starting floor", False),
            "startLayer": choice(v["startLayer"], LAYERS, "Starting view")}


def clean_devices(v):
    if not isinstance(v, dict) or len(v) > 200:
        raise ValueError("Too many device groups")
    out = {}
    for name, rows in v.items():
        name = text(name, 80, "Group name")
        if name in out:
            raise ValueError(f"The group “{name}” exists twice")
        if not isinstance(rows, list) or len(rows) > 300:
            raise ValueError(f"“{name}” has too many devices")
        out[name], seen = [], set()
        for row in rows:
            if not isinstance(row, list) or len(row) != 3:
                raise ValueError(f"“{name}” has an invalid device")
            eid = entity(row[0], "Device")
            if eid not in seen:
                seen.add(eid)
                out[name].append([eid, text(row[1], 80, f"The name of {eid}"),
                                  choice(row[2], KINDS, f"The type of {eid}")])
    return out


def clean_metrics(v):
    return {"outside": entity(v["outside"], "Outside", ("weather", "sensor"), True),
            "inside": entity(v["inside"], "Inside", ("climate", "sensor"), True),
            "power": entity(v["power"], "Power", ("sensor",), True)}


def clean_vacuums(v):
    if not isinstance(v, list) or len(v) > 8:
        raise ValueError("At most 8 vacuums are supported")
    out, seen = [], set()
    for item in v:
        name = text(item.get("name"), 40, "Vacuum name")
        maps, sensors = item.get("maps") or {}, item.get("sensors") or {}
        color = item.get("color") or "#32d6b0"
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            raise ValueError("Vacuum color is invalid")
        out.append({"id": planmodel._ident(item.get("id"), seen, "Vacuum"), "name": name,
                    "entity": entity(item.get("entity"), name, ("vacuum",)),
                    "type": choice(item.get("type"), ("vector", "image"), "Map type"),
                    "floor": text(str(item.get("floor", "")), 60, "Vacuum floor", False), "color": color,
                    "maps": {k: entity(maps[k], f"{name} map", ("image", "camera")) for k in MAP_KINDS if maps.get(k)},
                    "sensors": {k: entity(sensors[k], f"{name} {k.replace('_', ' ')}", ("sensor", "device_tracker"))
                                for k in VAC_SENSORS if sensors.get(k)}})
    return out


def clean_flights(v):
    source = choice(v["source"], ("off", "adsb_lol", "readsb"), "Flight source")
    out = {"source": source,
           "lat": None if v["lat"] is None else number(v["lat"], -90, 90, "Latitude"),
           "lon": None if v["lon"] is None else number(v["lon"], -180, 180, "Longitude"),
           "north": number(v["north"], -360, 360, "North angle"),
           "radius": number(v["radius"], 1, 50, "Radius"),
           "ceiling": number(v["ceiling"], 1000, 60000, "Maximum altitude"),
           "refresh": int(number(v["refresh"], 15, 600, "Refresh time")),
           "url": http_url(v["url"], "Receiver address") if v["url"] else ""}
    if source != "off" and (out["lat"] is None or out["lon"] is None):
        raise ValueError("Flight tracking needs a latitude and longitude")
    if source == "readsb" and not out["url"]:
        raise ValueError("Enter the address of your own receiver")
    return out


def clean_scans(v):
    if not isinstance(v, list) or len(v) > 6:
        raise ValueError("At most 6 Matterport tours are supported")
    out = []
    for item in v:
        found = re.search(r"(?:[?&]m=|/models/|/space/|^)([A-Za-z0-9]{11})(?:[/?&#]|$)", str(item.get("id", "")).strip())
        if not found:
            raise ValueError("That Matterport link has no model ID. Use the Share link from Matterport.")
        out.append({"name": text(item.get("name"), 30, "Tour name"), "id": found.group(1)})
    return out


CLEAN = {
    "general": clean_general, "devices": clean_devices, "metrics": clean_metrics, "vacuums": clean_vacuums,
    "flights": clean_flights, "scans": clean_scans,
    "model": lambda v: {"source": choice(v["source"], ("demo", "plan", "custom"), "3D model")},
    "controls": lambda v: {"enabled": flag(v["enabled"], "Controls"), "garage": flag(v["garage"], "Garage doors")},
    "cameras": lambda v: {"enabled": flag(v["enabled"], "Cameras"),
                          "allow": [entity(e, "Camera", ("camera",)) for e in v["allow"][:150]]},
}


def validate_settings(doc, base=None):
    """Merge a partial document over `base` and check every section."""
    if not isinstance(doc, dict):
        raise ValueError("Invalid settings")
    base = base or DEFAULTS
    out = {"version": 1, "setupComplete": bool(doc.get("setupComplete", base["setupComplete"]))}
    for name, check in CLEAN.items():
        value = doc.get(name, base[name])
        if isinstance(DEFAULTS[name], dict) and name != "devices":
            if not isinstance(value, dict):
                raise ValueError(f"Invalid {name} settings")
            value = {**DEFAULTS[name], **base[name], **value}
        try:
            out[name] = check(value)
        except (KeyError, TypeError, AttributeError):
            raise ValueError(f"Invalid {name} settings") from None
    return out


# ---------- files ----------
def path(name):
    return DATA / name


def read(name):
    with LOCK:
        try:
            return json.loads(path(name).read_text())
        except FileNotFoundError:
            return None


def write(name, doc, private=False):
    with LOCK:
        DATA.mkdir(parents=True, exist_ok=True)
        tmp = path(name + ".tmp")
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600 if private else 0o640)
        with os.fdopen(fd, "w") as handle:
            json.dump(doc, handle, separators=(",", ":"))
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp, path(name))


def remove(name):
    with LOCK:
        path(name).unlink(missing_ok=True)


def load_settings():
    try:
        saved = read("settings.json")
        if saved is not None:
            return validate_settings(saved)
    except ValueError as exc:
        # Never get stuck in a restart loop: keep the damaged file for inspection and start fresh.
        print(f"settings.json could not be read ({exc}); moved to settings.json.damaged", flush=True)
        os.replace(path("settings.json"), path("settings.json.damaged"))
    return json.loads(json.dumps(DEFAULTS))


def save_settings(patch):
    with LOCK:
        doc = validate_settings(patch, load_settings())
        if doc["model"]["source"] == "plan" and not path("plan.json").exists():
            raise ValueError("There is no saved floor plan yet")
        if doc["model"]["source"] == "custom" and not path("model.json").exists():
            raise ValueError("There is no imported 3D model yet")
        write("settings.json", doc)
        return doc


def load_plan():
    saved = read("plan.json")
    return planmodel.validate_plan(saved) if saved else None


def load_model(settings):
    source = settings["model"]["source"]
    try:
        if source == "custom":
            doc = read("model.json")
            if doc:
                return doc
        if source == "plan":
            plan = load_plan()
            if plan:
                return planmodel.build_model(plan)
    except ValueError as exc:
        print(f"The saved 3D model could not be read ({exc}); showing the demo house", flush=True)
    return planmodel.build_model(planmodel.DEMO_PLAN)


def update_rooms(rows):
    """Rename rooms or relink them to device groups, in whichever model is in use."""
    if not isinstance(rows, list) or len(rows) > 400:
        raise ValueError("Invalid rooms")
    changes = {}
    for r in rows:
        if not isinstance(r, dict):
            raise ValueError("Invalid rooms")
        changes[str(r.get("id"))] = (text(r.get("name"), 60, "Room name"),
                                     choice(r.get("zone"), planmodel.ZONES, "Room type"),
                                     planmodel.area_list(r.get("areas")))
    with LOCK:
        settings = load_settings()
        if settings["model"]["source"] == "custom" and path("model.json").exists():
            doc = read("model.json")
            for r in doc["rooms"]:
                if str(r["id"]) in changes:
                    r["name"], r["zone"], r["haAreas"] = changes[str(r["id"])]
            write("model.json", doc)
            return
        plan = (load_plan() if settings["model"]["source"] == "plan" else None) or planmodel.DEMO_PLAN
        plan = json.loads(json.dumps(plan))
        for r in plan["rooms"]:
            if r["id"] in changes:
                r["name"], r["zone"], r["areas"] = changes[r["id"]]
        write("plan.json", planmodel.validate_plan(plan))
        save_settings({"model": {"source": "plan"}})


# ---------- secrets (never returned by any API) ----------
def load_secrets():
    return read("secrets.json") or {}


def save_secrets(**changes):
    with LOCK:
        doc = load_secrets()
        for key, value in changes.items():
            if value is None:
                doc.pop(key, None)
            else:
                doc[key] = value
        write("secrets.json", doc, private=True)


def hash_pin(pin, salt=None):
    salt = salt or _secrets.token_hex(16)
    return salt + ":" + hashlib.pbkdf2_hmac("sha256", pin.encode(), bytes.fromhex(salt), 60000).hex()


def pin_matches(pin, stored):
    return hmac.compare_digest(hash_pin(pin, stored.split(":")[0]), stored)


# ---------- overlay placements ----------
MATTERPORT_RANGES = {"opacity": (0, 1), "x": (-10000, 10000), "y": (-10000, 10000), "z": (-10000, 10000),
                     "rotation": (-3600, 3600), "scale": (.001, 1000)}
VACUUM_RANGES = {"x": (-1000, 1000), "y": (-1000, 1000), "z": (-10, 10), "rotation": (-3600, 3600), "scale": (.05, 20),
                 "opacity": (.05, 1), "dockX": (-1000, 1000), "dockY": (-1000, 1000)}


def finite(v, low, high):
    return isinstance(v, (float, int)) and not isinstance(v, bool) and math.isfinite(v) and low <= v <= high


def _fields(record, ranges, flags, label):
    if not isinstance(record, dict):
        raise ValueError(f"Invalid {label}")
    out = {}
    for key, value in record.items():
        if key in ranges:
            if not finite(value, *ranges[key]):
                raise ValueError(f"Invalid {label} {key}")
            out[key] = value
        elif key in flags:
            out[key] = flag(value, f"{label} {key}")
    return out


def validate_placements(doc):
    if not isinstance(doc, dict) or doc.get("version") != 1 or not isinstance(doc.get("cameras"), dict) \
            or len(doc["cameras"]) > 150:
        raise ValueError("Invalid placement layout")
    cameras = {}
    ranges = {k: (-10000, 10000) for k in ("x", "y", "z", "yaw")} | {"fov": (10, 170), "range": (1, 1000)}
    for eid, record in doc["cameras"].items():
        entity(eid, "Camera", ("camera",))
        clean = _fields(record, ranges, ("configured", "enabled", "cones"), "camera")
        for key in ("room", "motionSensor", "personSensor"):
            if key in record:
                if not isinstance(record[key], str) or len(record[key]) > 220:
                    raise ValueError("Invalid camera setting")
                clean[key] = record[key]
        if "level" in record:
            if not (isinstance(record["level"], str) and len(record["level"]) <= 60 or finite(record["level"], -1e6, 1e6)):
                raise ValueError("Invalid camera floor")
            clean["level"] = record["level"]
        cameras[eid] = clean
    return {"version": 1, "cameras": cameras,
            "matterport": _fields(doc.get("matterport") or {}, MATTERPORT_RANGES, ("enabled", "wireframe", "yUp"), "scan")}


def validate_vacuum_placements(doc):
    if not isinstance(doc, dict) or doc.get("version") != 1 or not isinstance(doc.get("layouts"), dict) \
            or len(doc["layouts"]) > 30:
        raise ValueError("Invalid vacuum placement")
    out = {}
    for key, record in doc["layouts"].items():
        if not planmodel.ID.fullmatch(key):
            raise ValueError("Invalid vacuum")
        out[key] = _fields(record, VACUUM_RANGES, ("flipX", "flipY", "calibrated", "dockSet"), "vacuum")
    return {"version": 1, "layouts": out}


# ---------- backup ----------
def backup():
    with LOCK:
        return {"format": "home-twin-backup", "version": 1, "settings": load_settings(), "plan": load_plan(),
                "model": read("model.json"), "placements": read("placements.json"),
                "vacuumPlacements": read("vacuum-placements.json")}


def restore(doc):
    """Accepts a full backup, a floor plan, a detailed 3D model, or a placements file. Checks all of it before writing."""
    if not isinstance(doc, dict):
        raise ValueError("This is not a Home Twin file")
    if doc.get("format") == "home-twin-backup":
        settings = validate_settings(doc.get("settings"))
        files = {"plan.json": planmodel.validate_plan(doc["plan"]) if doc.get("plan") else None,
                 "model.json": planmodel.validate_model(doc["model"]) if doc.get("model") else None,
                 "placements.json": validate_placements(doc["placements"]) if doc.get("placements") else None,
                 "vacuum-placements.json": validate_vacuum_placements(doc["vacuumPlacements"])
                 if doc.get("vacuumPlacements") else None}
        needed = {"plan": "plan.json", "custom": "model.json"}.get(settings["model"]["source"])
        if needed and not files[needed]:
            raise ValueError("The backup refers to a 3D model that it does not contain")
        with LOCK:
            for name, content in files.items():
                write(name, content) if content else remove(name)
            write("settings.json", settings)
        return "Backup restored"
    if "objects" in doc and "vertices" in doc:
        write("model.json", planmodel.validate_model(doc))
        save_settings({"model": {"source": "custom"}})
        return "3D model imported"
    if "floors" in doc:
        write("plan.json", planmodel.validate_plan(doc))
        save_settings({"model": {"source": "plan"}})
        return "Floor plan imported"
    if "layouts" in doc:
        write("vacuum-placements.json", validate_vacuum_placements(doc))
        return "Vacuum alignment imported"
    if "cameras" in doc and "matterport" in doc:
        # Placements saved by v8 used the scan's raw axes; keep them aligned.
        doc = {**doc, "matterport": {"yUp": False, **(doc["matterport"] or {})}}
        write("placements.json", validate_placements(doc))
        return "Camera and scan placements imported"
    raise ValueError("This is not a Home Twin file")


def reset():
    with LOCK:
        for name in ("settings.json", "plan.json", "model.json", "placements.json", "vacuum-placements.json"):
            remove(name)
