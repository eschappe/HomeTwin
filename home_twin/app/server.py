"""Home Twin: a local 3D dashboard for Home Assistant. Python standard library only.

There is no generic proxy to Home Assistant. The browser can only reach the fixed routes below, and
can only send a fixed set of actions to devices the user has added.
"""
import gzip
import hashlib
import hmac
import json
import math
import os
import pathlib
import re
import ssl
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote, unquote, urlsplit

import discover
import planmodel
import store

VERSION = "9.0.0"
ROOT = pathlib.Path(__file__).resolve().parent
WEB = ROOT / "web"
PORT = int(os.environ.get("PORT", "8099"))
SCAN = "scan.glb"
MAX_SCAN = 1024 * 1024 * 1024
MAX_IMPORT = 80 * 1024 * 1024
STATIC = {"/app.css": "text/css", "/settings.css": "text/css", "/app.js": "text/javascript",
          "/settings.js": "text/javascript", "/editor.js": "text/javascript"}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "connect-src 'self'; frame-src https://my.matterport.com; base-uri 'none'; form-action 'none'")
NETWORK_ERRORS = (OSError, ValueError, TypeError, AttributeError, TimeoutError)


def env(name):
    value = os.environ.get(name, "").strip()
    if not value and os.environ.get(name + "_FILE"):
        value = pathlib.Path(os.environ[name + "_FILE"]).read_text().strip()
    return "" if value.startswith("${") else value  # ignore an unresolved compose placeholder


SUPERVISOR = env("SUPERVISOR_TOKEN")
INGRESS = {"172.30.32.2", "127.0.0.1", "::1"}  # the only peers allowed when running as a Home Assistant app
ENV_URL = store.http_url(env("HA_URL"), "HA_URL") if env("HA_URL") else ""
ENV_TOKEN, ENV_PIN = env("HA_TOKEN"), env("CONTROL_PIN")


# ---------- Home Assistant connection ----------
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def opener(verify=True):
    context = ssl.create_default_context()
    if not verify:
        context.check_hostname, context.verify_mode = False, ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect(),
                                       urllib.request.HTTPSHandler(context=context))


class Connection:
    def __init__(self, url, token, verify=True):
        self.url, self.token, self.opener = url, token, opener(verify)

    def open(self, path, data=None, timeout=10):
        headers = {"Authorization": "Bearer " + self.token, "Accept": "application/json"}
        if data is not None:
            data, headers["Content-Type"] = json.dumps(data).encode(), "application/json"
        return self.opener.open(urllib.request.Request(self.url + path, data=data, headers=headers), timeout=timeout)

    def get(self, path):
        with self.open(path) as response:
            return json.load(response)

    def render(self, template):
        with self.open("/api/template", {"template": template}, 20) as response:
            return response.read().decode()


def current_connection():
    if SUPERVISOR:
        return Connection("http://supervisor/core", SUPERVISOR)
    saved = store.load_secrets()
    if ENV_URL and ENV_TOKEN:
        return Connection(ENV_URL, ENV_TOKEN, env("HA_VERIFY_TLS").lower() not in ("false", "0", "no", "off"))
    if saved.get("url") and saved.get("token"):
        return Connection(saved["url"], saved["token"], saved.get("verify", True))
    return None


def explain(exc):
    if isinstance(exc, urllib.error.HTTPError):
        if exc.code in (401, 403):
            return "Home Assistant rejected the token."
        if exc.code in (301, 302, 307, 308):
            return "Home Assistant redirected the request. Check the address, including http or https."
        return f"Home Assistant returned HTTP {exc.code}."
    reason = getattr(exc, "reason", None)
    if isinstance(reason, ssl.SSLError) or isinstance(exc, ssl.SSLError):
        return "The security certificate could not be verified."
    return "Home Assistant could not be reached at that address."


# ---------- runtime state ----------
class Runtime:
    """Settings plus everything derived from them. Rebuilt whenever something is saved."""

    def __init__(self):
        self.lock = threading.RLock()
        self.reload()

    def reload(self):
        with self.lock:
            settings = store.load_settings()
            model = store.load_model(settings)
            demo = not settings["setupComplete"] and not settings["devices"]
            devices = planmodel.DEMO_DEVICES if demo else settings["devices"]
            metrics = planmodel.DEMO_METRICS if demo else settings["metrics"]
            self.connection = current_connection()
            self.pin = store.load_secrets().get("pin")
            self.settings, self.devices, self.metrics = settings, devices, metrics
            self.controllable = {row[0] for rows in devices.values() for row in rows}
            self.wanted = self.controllable | {m for m in metrics.values() if m}
            self.map_ids = {e for v in settings["vacuums"] for e in v["maps"].values()}
            flights = settings["flights"]
            self.config = {
                "general": settings["general"], "roomDevices": devices, "metrics": metrics,
                "vacuums": settings["vacuums"], "scans": settings["scans"], "modelSource": settings["model"]["source"],
                "setupComplete": settings["setupComplete"], "demoConfig": demo, "app": bool(SUPERVISOR),
                "connected": self.connection is not None, "cameras": settings["cameras"]["enabled"],
                "flights": flights["source"] != "off", "flightRadius": flights["radius"],
                "flightCeiling": flights["ceiling"], "scanFile": store.path(SCAN).is_file(),
                # The Supervisor proxy is not suited to endless MJPEG responses, so the app refreshes stills instead.
                "mjpeg": not SUPERVISOR, "version": VERSION}
            self.rev = hashlib.sha256(json.dumps([self.config, settings], sort_keys=True).encode()
                                      + model["vertices"].encode() + json.dumps(model["rooms"]).encode()).hexdigest()[:12]
            self.config["rev"] = self.rev
            page = (WEB / "index.html").read_text()
            fill = {"MODEL": json.dumps(model, separators=(",", ":")).replace("<", "\\u003c"),
                    "CONFIG": json.dumps(self.config, separators=(",", ":")).replace("<", "\\u003c"), "VERSION": VERSION}
            self.page = re.sub("__(MODEL|CONFIG|VERSION)__", lambda m: fill[m[1]], page).encode()
            self.page_gz = gzip.compress(self.page, 6)
            self.states, self.states_at, self.states_error = None, -1e9, ""
            self.history, self.history_at = None, -1e9
            self.unit = None  # Home Assistant's own temperature unit
            self.aircraft, self.aircraft_at = None, -1e9

    def controls(self):
        return self.settings["controls"]["enabled"]


RUN = None
STATES_LOCK, HISTORY_LOCK, FLIGHT_LOCK = threading.Lock(), threading.Lock(), threading.Lock()


def all_states():
    """Every entity by ID, shared by all views and at most 4 seconds old. None when not connected."""
    with STATES_LOCK:
        if time.monotonic() - RUN.states_at < 4:
            return RUN.states
        states, error = None, ""
        if RUN.connection is None:
            error = "Home Assistant is not connected yet."
        else:
            try:
                rows = RUN.connection.get("/api/states")
                if not isinstance(rows, list):
                    raise ValueError("Invalid response")
                states = {r["entity_id"]: r for r in rows if isinstance(r, dict) and isinstance(r.get("entity_id"), str)}
                if RUN.unit is None:
                    RUN.unit = str((RUN.connection.get("/api/config").get("unit_system") or {}).get("temperature") or "°F")
            except NETWORK_ERRORS as exc:
                error = explain(exc)
        RUN.states, RUN.states_error, RUN.states_at = states, error, time.monotonic()
        return states


ATTRIBUTES = {
    "temperature", "temperature_unit", "current_temperature", "unit_of_measurement", "brightness", "battery_level",
    "percentage", "hvac_action", "humidity", "current_humidity", "target_temp_low", "target_temp_high", "rgb_color",
    "color_temp_kelvin", "fan_mode", "preset_mode", "options", "hvac_modes", "min_temp", "max_temp", "target_temp_step",
    "percentage_step", "supported_color_modes", "device_class", "current_position", "media_title", "volume_level",
}


def public_state(row):
    attrs = row.get("attributes") or {}
    if str(row.get("entity_id")).startswith("climate."):  # thermostats do not state their unit
        attrs = {"temperature_unit": RUN.unit or "°F", **attrs}
    return {"state": row.get("state"), "last_changed": row.get("last_changed"),
            "attributes": {k: v for k, v in attrs.items() if k in ATTRIBUTES}}


def snapshot():
    states = all_states()
    result = {"connected": states is not None, "states": {}, "rev": RUN.rev,
              "controls": {"enabled": RUN.controls(), "pin": bool(ENV_PIN or RUN.pin),
                           "garage": RUN.settings["controls"]["garage"]}}
    if states is None:
        result["reason"] = RUN.states_error
    else:
        result["unit"] = "C" if "C" in (RUN.unit or "") else "F"
        result["states"] = {e: public_state(states[e]) for e in RUN.wanted if e in states}
    return result


# ---------- history ----------
def series(rows, pick):
    """Turn history rows into 5-minute averaged [epoch, value] points."""
    buckets = {}
    for row in rows:
        try:
            value = float(pick(row))
            stamp = datetime.fromisoformat(str(row.get("last_changed") or row.get("last_updated"))).timestamp()
        except (TypeError, ValueError, AttributeError):
            continue
        if math.isfinite(value):
            key = int(stamp // 300) * 300
            total, count = buckets.get(key, (0.0, 0))
            buckets[key] = (total + value, count + 1)
    return [[key, round(total / count, 2)] for key, (total, count) in sorted(buckets.items())]


def history():
    """The last 24 hours of the three top-bar readings."""
    with HISTORY_LOCK:
        if RUN.history is not None and time.monotonic() - RUN.history_at < 300:
            return RUN.history
        result = {"power": None, "inside": None, "outside": None}
        start = quote((datetime.now(timezone.utc) - timedelta(hours=24)).isoformat(timespec="seconds"), safe="")
        for key, default in (("power", "W"), ("inside", RUN.unit or "°F"), ("outside", RUN.unit or "°F")):
            eid = RUN.metrics.get(key)
            if not eid or RUN.connection is None:
                continue
            attr = {"climate": "current_temperature", "weather": "temperature"}.get(eid.split(".")[0])
            try:
                rows = RUN.connection.get(f"/api/history/period/{start}?filter_entity_id={quote(eid, safe='')}"
                                          + ("" if attr else "&minimal_response"))
                rows = [r for r in (rows[0] if rows else []) if isinstance(r, dict)]
                unit = next((a[u] for a in ((r.get("attributes") or {}) for r in rows)
                             for u in ("temperature_unit", "unit_of_measurement") if a.get(u)), default)
                pick = (lambda r, a=attr: (r.get("attributes") or {}).get(a)) if attr else (lambda r: r.get("state"))
                result[key] = {"unit": str(unit), "points": series(rows, pick)}
            except (LookupError, *NETWORK_ERRORS):
                pass
        RUN.history, RUN.history_at = result, time.monotonic()
        return result


# ---------- controls ----------
def in_range(value, low, high):
    number = float(value)
    if not math.isfinite(number) or not low <= number <= high:
        raise ValueError("out of range")
    return number


def build_call(eid, action, value, row):
    """Translate a dashboard action into exactly one Home Assistant service call, or raise ValueError."""
    domain, attrs, data = eid.split(".", 1)[0], (row or {}).get("attributes") or {}, {"entity_id": eid}
    if domain in ("light", "switch", "fan", "input_boolean", "media_player") and action in ("toggle", "turn_on", "turn_off"):
        return domain, action, data
    if domain == "light" and action == "brightness":
        return "light", "turn_on", {**data, "brightness_pct": int(in_range(value, 1, 100))}
    if domain == "fan" and action == "percentage":
        return "fan", "set_percentage", {**data, "percentage": int(in_range(value, 0, 100))}
    if domain == "media_player" and action == "media_play_pause":
        return domain, action, data
    if domain == "media_player" and action == "volume":
        return domain, "volume_set", {**data, "volume_level": round(in_range(value, 0, 100) / 100, 2)}
    if domain == "cover" and action in ("open_cover", "close_cover", "stop_cover", "position"):
        if attrs.get("device_class") in ("garage", "gate", "door") and not RUN.settings["controls"]["garage"]:
            raise ValueError("Garage doors and gates are turned off in Settings › Security.")
        if action == "position":
            return domain, "set_cover_position", {**data, "position": int(in_range(value, 0, 100))}
        return domain, action, data
    if domain == "vacuum" and action in ("start", "pause", "return_to_base", "locate", "stop"):
        return domain, action, data
    if domain == "select" and action == "select_option" and value in (attrs.get("options") or []):
        return domain, action, {**data, "option": value}
    if domain == "climate" and action == "hvac_mode" and value in (attrs.get("hvac_modes") or []):
        return domain, "set_hvac_mode", {**data, "hvac_mode": value}
    if domain == "climate" and action == "temperature":
        low, high = float(attrs.get("min_temp", 7)), float(attrs.get("max_temp", 95))
        if isinstance(value, dict):
            data["target_temp_low"] = in_range(value.get("low"), low, high)
            data["target_temp_high"] = in_range(value.get("high"), low, high)
            if data["target_temp_low"] >= data["target_temp_high"]:
                raise ValueError("The low temperature must be below the high one.")
        else:
            data["temperature"] = in_range(value, low, high)
        return domain, "set_temperature", data
    raise ValueError("That action isn't allowed for this device.")


def control(eid, action, value):
    states = all_states() or {}
    domain, service, data = build_call(eid, action, value, states.get(eid))
    with RUN.connection.open(f"/api/services/{domain}/{service}", data) as response:
        changed = json.load(response)
    RUN.states_at = -1e9  # the next poll fetches fresh states
    print(f"control {eid} {action}", flush=True)
    return {r["entity_id"]: public_state(r) for r in (changed if isinstance(changed, list) else [])
            if isinstance(r, dict) and r.get("entity_id") in RUN.wanted}


# ---------- cameras ----------
DETECTION = re.compile(r"motion|person|human|occupancy|vehicle|animal|package|detected", re.I)


def camera_inventory():
    settings, states = RUN.settings["cameras"], all_states()
    result = {"items": [], "sensors": [], "connected": states is not None}
    if not settings["enabled"] or states is None:
        return result
    for eid, row in states.items():
        name = str((row.get("attributes") or {}).get("friendly_name") or eid)[:100]
        item = {"id": eid, "name": name, "state": row.get("state"), "last_changed": row.get("last_changed")}
        if eid.startswith("camera.") and (not settings["allow"] or eid in settings["allow"]):
            result["items"].append(item)
        elif eid.startswith("binary_sensor.") and DETECTION.search(eid + " " + name):
            result["sensors"].append(item)
    return result


# ---------- vacuums ----------
def vac_num(v, low=-1e7, high=1e7):
    return store.finite(v, low, high)


def vac_poly(value):
    return [list(p[:2]) for p in value[:1600] if isinstance(p, (list, tuple)) and len(p) >= 2
            and vac_num(p[0]) and vac_num(p[1])] if isinstance(value, list) else []


def vacuum_map(row):
    if not row or row.get("state") in ("unknown", "unavailable", None):
        return {"available": False}
    a = row.get("attributes") or {}
    out = {"available": True, "updated": row.get("state"), "frame": a.get("frame"),
           "alignment_pending": a.get("alignment_pending") is True, "calibration": [], "rooms": [], "zones": []}
    for p in (a.get("calibration_points") or [])[:3]:
        v, m = (p.get("vacuum") or {}, p.get("map") or {}) if isinstance(p, dict) else ({}, {})
        if all(vac_num(k) for k in (v.get("x"), v.get("y"), m.get("x"), m.get("y"))):
            out["calibration"].append({"vacuum": [v["x"], v["y"]], "map": [m["x"], m["y"]]})
    if isinstance(a.get("rooms"), dict):
        for name, r in list(a["rooms"].items())[:80]:
            poly = vac_poly(r.get("outline")) if isinstance(r, dict) else []
            if len(poly) >= 3:
                center = [r.get("x"), r.get("y")]
                out["rooms"].append({"name": str(r.get("name") or name)[:100], "outline": poly,
                                     "center": center if all(vac_num(c) for c in center) else None})
    for z in (a.get("zones") or [])[:100]:
        poly = vac_poly(z.get("polygon")) if isinstance(z, dict) else []
        if len(poly) >= 3:
            out["zones"].append({"type": str(z.get("type") or "zone")[:40], "polygon": poly})
    if vac_num(a.get("cell_count"), 0, 1e9):
        out["cell_count"] = a["cell_count"]
    e, keys = a.get("render_extent_mm"), ("x_min", "x_max", "y_min", "y_max", "size_px")
    if isinstance(e, dict) and all(vac_num(e.get(k)) for k in keys) \
            and e["x_max"] > e["x_min"] and e["y_max"] > e["y_min"] and e["size_px"] > 0:
        turns = e.get("quarter_turns", a.get("quarter_turns", 0))
        out["extent"] = {**{k: e[k] for k in keys}, "mirror_x": e.get("mirror_x", a.get("mirror_x")) is True,
                         "quarter_turns": int(turns) % 4 if vac_num(turns, -100, 100) else 0}
    return out  # never forwards entity_picture URLs or other attributes


def vacuum_snapshot():
    states = all_states()
    result = {"connected": states is not None, "items": {}}
    for spec in RUN.settings["vacuums"] if states is not None else []:
        def value(key, default=None):
            return states.get(spec["sensors"].get(key), {}).get("state", default)
        row = states.get(spec["entity"], {})
        a = row.get("attributes") or {}
        item = {"state": row.get("state", "unavailable"), "room": value("room"), "progress": value("progress"),
                "battery": value("battery", a.get("battery_level")), "last_clean": value("last_clean"),
                "mission": a.get("mission_id"),
                "maps": {k: {"entity": e, **vacuum_map(states.get(e))} for k, e in spec["maps"].items()}}
        if isinstance(a.get("last_cleaned_rooms"), list):
            item["last_rooms"] = [x[:100] for x in a["last_cleaned_rooms"][:80] if isinstance(x, str)]
        result["items"][spec["id"]] = item
    return result


def vacuum_position(vid):
    tracker = next((v["sensors"].get("tracker") for v in RUN.settings["vacuums"] if v["id"] == vid), None)
    if tracker and RUN.connection:
        try:
            row = RUN.connection.get("/api/states/" + tracker)
            a = row.get("attributes") or {}
            if vac_num(a.get("map_x_mm")) and vac_num(a.get("map_y_mm")):
                return {"available": True, "point": [a["map_x_mm"], a["map_y_mm"]], "updated": row.get("last_updated")}
        except NETWORK_ERRORS:
            pass
    return {"available": False}


def vacuum_placements():
    saved = store.read("vacuum-placements.json")
    return {"saved": True, **store.validate_vacuum_placements(saved)} if saved else {"saved": False, "layouts": {}}


def save_vacuum_placements(doc):
    clean = store.validate_vacuum_placements(doc)
    known = {v["id"] for v in RUN.settings["vacuums"]}
    if not set(clean["layouts"]) <= known:
        raise ValueError("Unknown vacuum")
    with store.LOCK:
        layouts = {k: v for k, v in {**vacuum_placements()["layouts"], **clean["layouts"]}.items() if k in known}
        store.write("vacuum-placements.json", {"version": 1, "layouts": layouts})
    return {"ok": True, "layouts": layouts}


# ---------- aircraft ----------
PUBLIC_WEB = opener()


def aircraft():
    """Normalized readsb / adsb.lol data. Off by default, because it shares the home's location with the feed."""
    with FLIGHT_LOCK:
        f = RUN.settings["flights"]
        if RUN.aircraft and time.monotonic() - RUN.aircraft_at < f["refresh"]:
            return RUN.aircraft
        out = {"status": "disabled", "source": f["source"], "radius_mi": f["radius"], "max_alt_ft": f["ceiling"],
               "lat": f["lat"], "lon": f["lon"], "north_deg": f["north"], "aircraft": [],
               "message": "Flight tracking is off. Turn it on in Settings › Flights."}
        if f["source"] != "off":
            try:
                nautical = math.ceil(f["radius"] / 1.15) + 1
                url = f["url"] if f["source"] == "readsb" else \
                    f"https://api.adsb.lol/v2/point/{f['lat']:.3f}/{f['lon']:.3f}/{nautical}"
                request = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "HomeTwin/" + VERSION})
                with PUBLIC_WEB.open(request, timeout=8) as response:
                    payload = response.read(3000001)
                if len(payload) > 3000000:
                    raise ValueError("The aircraft feed sent too much data")
                data = json.loads(payload)
                rows = data.get("ac", data.get("aircraft")) or []
                out["aircraft"] = sorted(filter(None, (plane(a, f) for a in rows[:1200])), key=lambda a: a["distance_mi"])
                out.update(status="ok", message="")
            except urllib.error.HTTPError as exc:
                out.update(status="error", message=f"The aircraft feed returned HTTP {exc.code}")
            except NETWORK_ERRORS:
                out.update(status="error", message="The aircraft feed is unavailable")
        RUN.aircraft, RUN.aircraft_at = out, time.monotonic()
        return out


def plane(a, f):
    def num(*keys):
        for key in keys:
            try:
                value = float(a.get(key))
                if math.isfinite(value):
                    return value
            except (ValueError, TypeError):
                pass
        return None
    if not isinstance(a, dict):
        return None
    lat, lon, alt, ident = num("lat"), num("lon"), num("alt_geom", "alt_baro"), str(a.get("hex") or "")[:18].strip()
    if None in (lat, lon, alt) or not ident or (num("seen_pos", "seen") or 0) > 65 or not 0 <= alt <= f["ceiling"]:
        return None
    p1, p2 = math.radians(f["lat"]), math.radians(lat)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon - f["lon"]) / 2) ** 2
    miles = 3958.7613 * 2 * math.asin(min(1.0, math.sqrt(h)))
    if miles > f["radius"]:
        return None
    return {"id": ident, "flight": str(a.get("flight") or ident).strip()[:24], "lat": round(lat, 6), "lon": round(lon, 6),
            "alt_ft": round(alt), "speed_kt": num("gs"), "heading": num("track"), "distance_mi": round(miles, 3),
            "overhead": miles <= 0.5, "registration": str(a.get("r") or "")[:16], "type": str(a.get("t") or "")[:16]}


# ---------- access ----------
RATE, RATE_LOCK = {}, threading.Lock()
PIN_FAILS = {"count": 0, "until": 0.0}


def rate_ok(who):
    now = time.monotonic()
    with RATE_LOCK:
        for key in [k for k, v in RATE.items() if now - v[-1] > 60]:
            del RATE[key]
        recent = [t for t in RATE.get(who, []) if now - t < 10]
        recent.append(now)
        RATE[who] = recent[-200:]
        return len(recent) <= 100


class Refused(Exception):
    def __init__(self, code, message, **extra):
        super().__init__(message)
        self.code, self.body = code, {"error": message, **extra}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "HomeTwin"
    sys_version = ""
    timeout = 60

    def log_message(self, *args):
        pass  # never log request values, query strings, or credentials

    # ----- replies
    def respond(self, code, body, content_type="text/plain; charset=utf-8", extra=None):
        self.send_response(code)
        for key, value in {"Content-Type": content_type, "Content-Length": str(len(body)), "Cache-Control": "no-store",
                           "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", **(extra or {})}.items():
            self.send_header(key, value)
        if self.close_connection:
            self.send_header("Connection", "close")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def reply(self, obj, code=200, extra=None):
        self.respond(code, json.dumps(obj).encode(), "application/json; charset=utf-8", extra)

    # ----- request bodies
    def body(self, limit):
        """Yield the body in pieces. Home Assistant ingress streams uploads with chunked encoding."""
        total = 0
        if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
            while True:
                size = int(self.rfile.readline(100).split(b";")[0].strip() or b"0", 16)
                if size == 0:
                    while self.rfile.readline(1000).strip():
                        pass
                    return
                total += size
                if size < 0 or total > limit:
                    raise Refused(413, "That file is too large.")
                while size:
                    piece = self.rfile.read(min(size, 262144))
                    if not piece:
                        raise ValueError("upload interrupted")
                    size -= len(piece)
                    yield piece
                self.rfile.readline(10)
        else:
            left = int(self.headers.get("Content-Length") or 0)
            if left > limit:
                raise Refused(413, "That file is too large.")
            while left > 0:
                piece = self.rfile.read(min(left, 262144))
                if not piece:
                    raise ValueError("upload interrupted")
                left -= len(piece)
                yield piece

    def json_body(self, limit=1024 * 1024):
        doc = json.loads(b"".join(self.body(limit)) or b"{}")
        self.close_connection = False
        if not isinstance(doc, dict):
            raise ValueError("Invalid request")
        return doc

    # ----- checks
    def check_peer(self):
        if SUPERVISOR and self.client_address[0] not in INGRESS:
            raise Refused(403, "Open Home Twin from Home Assistant.")

    def check_pin(self):
        if not (ENV_PIN or RUN.pin):
            return
        now = time.monotonic()
        if PIN_FAILS["until"] > now:
            raise Refused(429, "Too many wrong PINs. Try again in a minute.")
        given = self.headers.get("X-Twin-Pin") or ""
        good = hmac.compare_digest(given.encode(), ENV_PIN.encode()) if ENV_PIN else store.pin_matches(given, RUN.pin)
        if not good:
            if given:
                PIN_FAILS["count"] += 1
                if PIN_FAILS["count"] >= 5:
                    PIN_FAILS.update(count=0, until=now + 60)
            raise Refused(401, "PIN required.", pin=True)
        PIN_FAILS["count"] = 0

    def check_write(self):
        # A custom header forces a CORS preflight, which this server never approves.
        origin = urlsplit(self.headers.get("Origin") or "").netloc
        if self.headers.get("X-Twin-Control") != "1" or (origin and not SUPERVISOR and origin != self.headers.get("Host")):
            raise Refused(403, "Request blocked.")
        if not rate_ok(self.headers.get("X-Remote-User-Id") if SUPERVISOR else self.client_address[0]):
            raise Refused(429, "Too many requests. Slow down a little.")
        self.check_pin()

    # ----- dispatch
    def handle_request(self, action):
        try:
            action()
        except Refused as exc:
            self.reply(exc.body, exc.code)
        except urllib.error.HTTPError as exc:
            self.reply({"error": explain(exc)}, 502)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        except (ValueError, TypeError, KeyError, AttributeError) as exc:
            known = isinstance(exc, ValueError) and not isinstance(exc, (json.JSONDecodeError, UnicodeError))
            self.reply({"error": str(exc) if known else "Invalid request."}, 400)
        except (OSError, TimeoutError) as exc:
            storage = exc.errno in (13, 28, 30) if isinstance(exc, OSError) else False
            self.reply({"error": "Settings could not be saved. Check the /data volume and free space." if storage
                        else "Home Assistant did not respond."}, 503)

    def do_GET(self):
        self.handle_request(self.get)

    do_HEAD = do_GET

    def do_POST(self):
        self.close_connection = True  # until the body has been read in full
        self.handle_request(self.post)

    def get(self):
        path = urlsplit(self.path).path
        if path == "/healthz":
            return self.reply({"status": "ok"})
        self.check_peer()
        packed = "gzip" in (self.headers.get("Accept-Encoding") or "")
        if path in ("/", "/index.html"):
            extra = {"Content-Security-Policy": CSP, "Vary": "Accept-Encoding"}
            return self.respond(200, RUN.page_gz if packed else RUN.page, "text/html; charset=utf-8",
                                {**extra, "Content-Encoding": "gzip"} if packed else extra)
        if path in STATIC:
            return self.respond(200, STATIC_BODY[path][packed], STATIC[path] + "; charset=utf-8",
                                {"Vary": "Accept-Encoding", "Cache-Control": "no-cache",
                                 **({"Content-Encoding": "gzip"} if packed else {})})
        if path == "/assets/" + SCAN:
            return self.send_scan()
        if path.startswith("/api/vacuum-position/"):
            return self.reply(vacuum_position(unquote(path.rsplit("/", 1)[-1])))
        if path.startswith("/api/vacuum-map/"):
            return self.send_image(unquote(path.rsplit("/", 1)[-1]))
        if path.startswith("/api/camera/"):
            _, _, _, kind, eid = (path.split("/", 4) + [""])[:5]
            return self.send_camera(unquote(eid), kind == "live")
        simple = {"/api/states": snapshot, "/api/history": history, "/api/aircraft": aircraft,
                  "/api/cameras": camera_inventory, "/api/vacuums": vacuum_snapshot,
                  "/api/vacuum-placements": vacuum_placements}
        if path in simple:
            return self.reply(simple[path]())
        if path == "/api/placements":
            saved = store.read("placements.json")
            return self.reply({"saved": True, **store.validate_placements(saved)} if saved else {"saved": False})
        if path in ("/api/settings", "/api/discover", "/api/backup"):
            self.check_pin()
            if path == "/api/settings":
                return self.reply(self.settings_view())
            if path == "/api/backup":
                return self.reply(store.backup(), extra={"Content-Disposition": 'attachment; filename="home-twin-backup.json"'})
            if RUN.connection is None:
                raise Refused(409, "Connect Home Assistant first.")
            return self.reply(discover.discover(RUN.connection.get, RUN.connection.render))
        raise Refused(404, "Not found")

    def settings_view(self):
        saved = store.load_secrets()
        locked = bool(SUPERVISOR or (ENV_URL and ENV_TOKEN))
        plan = store.load_plan()
        return {"settings": RUN.settings, "plan": plan or planmodel.DEMO_PLAN, "hasPlan": plan is not None,
                "hasModel": store.path("model.json").exists(),
                "scanBytes": store.path(SCAN).stat().st_size if store.path(SCAN).is_file() else 0,
                "connection": {"mode": "app" if SUPERVISOR else "environment" if locked else "saved", "locked": locked,
                               "url": "" if SUPERVISOR else ENV_URL if locked else saved.get("url", ""),
                               "hasToken": RUN.connection is not None, "verify": saved.get("verify", True)},
                "pin": {"set": bool(ENV_PIN or RUN.pin), "locked": bool(ENV_PIN)}, "version": VERSION}

    def post(self):
        path = urlsplit(self.path).path
        self.check_peer()
        self.check_write()
        if path == "/api/control":
            doc = self.json_body(4096)
            if not RUN.controls():
                raise Refused(403, "Controls are turned off in Settings › Security.")
            if RUN.connection is None:
                raise Refused(503, "Home Assistant is not connected.")
            if doc.get("entity_id") not in RUN.controllable or not isinstance(doc.get("action"), str):
                raise Refused(400, "That device can't be controlled from here.")
            return self.reply({"ok": True, "states": control(doc["entity_id"], doc["action"], doc.get("value"))})
        if path == "/api/placements":
            doc = store.validate_placements(self.json_body())
            store.write("placements.json", doc)
            return self.reply({"ok": True, "camera_count": len(doc["cameras"])})
        if path == "/api/vacuum-placements":
            return self.reply(save_vacuum_placements(self.json_body(65536)))
        if path == "/api/settings":
            store.save_settings(self.json_body(4 * 1024 * 1024))
        elif path == "/api/rooms":
            store.update_rooms(self.json_body(4 * 1024 * 1024).get("rooms"))
        elif path == "/api/plan":
            plan = planmodel.validate_plan(self.json_body(4 * 1024 * 1024))
            planmodel.build_model(plan)
            store.write("plan.json", plan)
            store.save_settings({"model": {"source": "plan"}})
        elif path == "/api/restore":
            message = store.restore(self.json_body(MAX_IMPORT))
            RUN.reload()
            return self.reply({"ok": True, "message": message, "rev": RUN.rev})
        elif path == "/api/reset":
            if self.json_body().get("confirm") != "reset":
                raise ValueError("Not confirmed")
            store.reset()
        elif path == "/api/connection":
            self.save_connection(self.json_body())
        elif path == "/api/pin":
            self.save_pin(self.json_body())
        elif path == "/api/scan":
            self.receive_scan()
        elif path == "/api/scan/delete":
            self.json_body()
            store.remove(SCAN)
        else:
            raise Refused(404, "Not found")
        RUN.reload()
        self.reply({"ok": True, "rev": RUN.rev})

    def save_connection(self, doc):
        if SUPERVISOR or (ENV_URL and ENV_TOKEN):
            raise Refused(409, "The connection is managed outside of Home Twin.")
        saved = store.load_secrets()
        if doc.get("forget") is True:
            return store.save_secrets(url=None, token=None, verify=None)
        url, token = store.http_url(doc.get("url"), "The address"), str(doc.get("token") or "").strip()
        verify = doc.get("verify") is not False
        if not token:
            # A saved token is only ever sent to the address it was saved for.
            if url != saved.get("url") or (saved.get("verify", True) and not verify) or not saved.get("token"):
                raise ValueError("Enter an access token for this address.")
            token = saved["token"]
        if not re.fullmatch(r"[\x21-\x7e]{20,2000}", token):
            raise ValueError("That doesn't look like a long-lived access token.")
        try:
            if "version" not in Connection(url, token, verify).get("/api/config"):
                raise ValueError
        except NETWORK_ERRORS as exc:
            raise Refused(400, explain(exc)) from None
        store.save_secrets(url=url, token=token, verify=verify)

    def save_pin(self, doc):
        if ENV_PIN:
            raise Refused(409, "The PIN is set with the CONTROL_PIN variable.")
        pin = doc.get("pin")
        if pin is not None and not re.fullmatch(r"\d{4,12}", str(pin)):
            raise ValueError("Use 4 to 12 digits.")
        store.save_secrets(pin=store.hash_pin(str(pin)) if pin is not None else None)

    # ----- files and media
    def receive_scan(self):
        target = store.path(SCAN + ".upload")
        store.DATA.mkdir(parents=True, exist_ok=True)
        try:
            with target.open("wb") as handle:
                first = True
                for piece in self.body(MAX_SCAN):
                    if first and not piece.startswith(b"glTF"):
                        raise ValueError("That is not a .glb file.")
                    first = False
                    handle.write(piece)
            if first:
                raise ValueError("The file is empty.")
            os.replace(target, store.path(SCAN))
            self.close_connection = False
        finally:
            target.unlink(missing_ok=True)

    def send_scan(self):
        try:
            handle = store.path(SCAN).open("rb")
        except FileNotFoundError:
            raise Refused(404, "No scan has been uploaded.") from None
        with handle:
            info = os.fstat(handle.fileno())
            tag = f'"{info.st_mtime_ns:x}-{info.st_size:x}"'
            if self.headers.get("If-None-Match") == tag:
                self.send_response(304)
                self.send_header("ETag", tag)
                return self.end_headers()
            self.send_response(200)
            for key, value in (("Content-Type", "model/gltf-binary"), ("Content-Length", str(info.st_size)), ("ETag", tag),
                               ("Cache-Control", "private, no-cache"), ("X-Content-Type-Options", "nosniff")):
                self.send_header(key, value)
            self.end_headers()
            while self.command != "HEAD" and (chunk := handle.read(262144)):
                self.wfile.write(chunk)

    def send_image(self, eid):
        if eid not in RUN.map_ids or RUN.connection is None:
            raise Refused(404, "Map not available")
        route = "image_proxy" if eid.startswith("image.") else "camera_proxy"
        with RUN.connection.open(f"/api/{route}/{eid}", timeout=15) as response:
            kind = (response.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            data = response.read(12 * 1024 * 1024 + 1)
        if kind not in ("image/png", "image/jpeg", "image/webp") or len(data) > 12 * 1024 * 1024:
            raise Refused(502, "Unsupported map image")
        self.respond(200, data, kind)

    def send_camera(self, eid, stream):
        if self.command == "HEAD" or RUN.connection is None or eid not in {c["id"] for c in camera_inventory()["items"]}:
            raise Refused(404, "Camera not available")
        stream = stream and not SUPERVISOR
        # interval=1 gives a still-image fallback for cameras without a native MJPEG stream.
        with RUN.connection.open(f"/api/camera_proxy{'_stream' if stream else ''}/{eid}" + ("?interval=1" if stream else ""),
                                 timeout=20) as response:
            kind = response.headers.get("Content-Type") or ""
            if not kind.startswith(("image/jpeg", "image/png", "image/webp")) \
                    and not (stream and kind.startswith("multipart/x-mixed-replace")):
                raise Refused(502, "Unsupported camera format")
            if not stream:
                return self.respond(200, response.read(20 * 1024 * 1024), kind)
            self.close_connection = True
            self.send_response(200)
            for key, value in (("Content-Type", kind), ("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff"),
                               ("Connection", "close")):
                self.send_header(key, value)
            self.end_headers()
            try:
                while chunk := response.read1(65536):
                    self.wfile.write(chunk)
            except OSError:
                pass  # viewer closed, or the camera stopped


STATIC_BODY = {}


def drop_privileges():
    """Start as root only to take ownership of the data volume, then continue as an unprivileged user."""
    if not hasattr(os, "getuid") or os.getuid() != 0:
        return
    user = 65534
    try:
        store.DATA.mkdir(parents=True, exist_ok=True)
        for item in (store.DATA, *store.DATA.iterdir()):
            if item.is_file() or item == store.DATA:
                os.chown(item, user, user, follow_symlinks=False)
        os.setgroups([])
        os.setgid(user)
        os.setuid(user)
    except OSError as exc:
        sys.exit(f"Could not prepare {store.DATA}: {exc}")


def main():
    global RUN
    drop_privileges()
    for name in STATIC:
        raw = (WEB / name[1:]).read_bytes()
        STATIC_BODY[name] = (raw, gzip.compress(raw, 6))
    RUN = Runtime()
    mode = "Home Assistant app" if SUPERVISOR else "standalone"
    print(f"Home Twin {VERSION} listening on port {PORT} ({mode})", flush=True)
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    server.daemon_threads = True
    server.serve_forever()


if __name__ == "__main__":
    main()
