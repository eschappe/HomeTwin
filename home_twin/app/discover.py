"""Reads areas and entities from Home Assistant and suggests a starting configuration."""
import json
import re

# Uses only read-only template functions. Needs an administrator token.
AREAS = """{%- set ns = namespace(a=[], f=[]) -%}
{%- for f in floors() -%}{%- set ns.f = ns.f + [{'id': f, 'name': floor_name(f)}] -%}{%- endfor -%}
{%- for a in areas() -%}{%- set e = namespace(x=[]) -%}
{%- for i in area_entities(a) if not is_hidden_entity(i) -%}{%- set e.x = e.x + [i] -%}{%- endfor -%}
{%- set ns.a = ns.a + [{'id': a, 'name': area_name(a), 'floor': floor_id(a), 'entities': e.x}] -%}{%- endfor -%}
{{ {'floors': ns.f, 'areas': ns.a} | to_json }}"""
VACUUMS = """{%- set ns = namespace(v={}) -%}
{%- for s in states.vacuum -%}{%- set d = device_id(s.entity_id) -%}
{%- set ns.v = dict(ns.v, **{s.entity_id: device_entities(d) if d else []}) -%}{%- endfor -%}
{{ ns.v | to_json }}"""

BINARY = {"motion": "presence", "occupancy": "presence", "presence": "presence", "door": "contact", "window": "contact",
          "opening": "contact", "garage_door": "contact"}
SENSOR = {"temperature": "temperature", "humidity": "humidity", "illuminance": "illuminance", "battery": "battery"}
DOMAIN = {"light": "light", "fan": "fan", "switch": "switch", "input_boolean": "switch", "climate": "climate",
          "vacuum": "vacuum", "media_player": "player", "cover": "cover", "lock": "lock"}
# Readings about a device itself rather than the room it is in.
INTERNAL = re.compile(r"chip|cpu|processor|soc|device_temp|internal|coolant|target|setpoint|dew|feels|water|freezer|fridge|oven")
COLORS = ("#32d6b0", "#74b9ff", "#ffb547", "#a48bff")


def classify(eid, attrs):
    domain, cls = eid.split(".")[0], attrs.get("device_class")
    if domain == "binary_sensor":
        return BINARY.get(cls)
    if domain == "sensor":
        return SENSOR.get(cls)
    if domain == "select":
        return "media" if re.search(r"activity|input_source", eid) else None
    return DOMAIN.get(domain)


def suggested(eid, kind):
    if kind in ("switch", "battery", "media"):
        return False
    return not (kind in ("temperature", "humidity", "illuminance") and INTERNAL.search(eid))


def short_name(name, area):
    """“Kitchen Ceiling lights” in the Kitchen reads better as “Ceiling lights”."""
    if area and name.lower().startswith(area.lower() + " ") and len(name) > len(area) + 2:
        name = name[len(area) + 1:].strip()
        name = name[:1].upper() + name[1:]
    return name[:80]


def suggest_vacuum(eid, name, siblings, states, index):
    root = eid.split(".")[1]
    related = [s for s in states if s in siblings or s.split(".")[1].startswith(root)]

    def pick(domain, *patterns):
        for pattern in patterns:
            for e in sorted(related, key=len):
                if e.startswith(domain + ".") and re.search(pattern, e.split(".")[1]):
                    return e
        return None

    maps, vector = {}, False
    for e in related:
        if e.startswith("image."):
            attrs = states[e].get("attributes") or {}
            if isinstance(attrs.get("rooms"), dict) and any(
                    isinstance(r, dict) and r.get("outline") for r in attrs["rooms"].values()):
                maps["rooms"], vector = e, True
    maps["rooms"] = maps.get("rooms") or pick("image", r"map")
    if vector:
        maps["coverage"] = pick("image", r"coverage")
        maps["path"] = next((e for e in sorted(related, key=len) if e.startswith("image.")
                             and e not in (maps["rooms"], maps["coverage"]) and "map" in e), None)
    sensors = {"room": pick("sensor", r"current_room"), "battery": pick("sensor", r"battery$", r"battery"),
               "progress": pick("sensor", r"progress"), "last_clean": pick("sensor", r"last_clean_end", r"last_(clean|mission)"),
               "tracker": pick("device_tracker", r".") if vector else None}
    return {"id": re.sub(r"[^a-z0-9_-]", "_", root)[:40], "name": name[:40], "entity": eid,
            "type": "vector" if vector else "image", "floor": "", "color": COLORS[index % len(COLORS)],
            "maps": {k: v for k, v in maps.items() if v}, "sensors": {k: v for k, v in sensors.items() if v}}


def suggest_metrics(entities):
    def best(rows, prefer):
        rows = sorted(rows, key=lambda e: (0 if re.search(prefer, (e["id"] + " " + e["name"]).lower()) else 1, len(e["id"])))
        return rows[0]["id"] if rows else ""

    def of(domain):
        return [e for e in entities if e["id"].startswith(domain + ".")]

    power = [e for e in of("sensor") if e["class"] == "power"
             and re.search(r"total|whole|home|house|grid|mains?\b|consumption|sense", (e["id"] + " " + e["name"]).lower())]
    return {"outside": best(of("weather"), r"home"),
            "inside": best(of("climate"), r"hall|main|living|thermostat")
            or best([e for e in entities if e["kind"] == "temperature" and e["suggested"]], r"living|hall"),
            "power": best(power, r"total|whole|house|grid|mains?\b")}


def discover(get, render):
    """`get(path)` reads the REST API; `render(template)` renders a template to text."""
    rows = [r for r in get("/api/states") if isinstance(r, dict) and isinstance(r.get("entity_id"), str)]
    config = get("/api/config")
    states, warning = {r["entity_id"]: r for r in rows}, ""
    try:
        layout = json.loads(render(AREAS))
    except (OSError, ValueError, TypeError):
        layout = {"floors": [], "areas": []}
        warning = ("Home Assistant did not share its areas. Use a token from an administrator account to import "
                   "rooms automatically.")
    try:
        siblings = json.loads(render(VACUUMS))
    except (OSError, ValueError, TypeError):
        siblings = {}
    area_of = {e: a["name"] for a in layout["areas"] for e in a["entities"]}
    entities = []
    for r in rows:
        eid, attrs = r["entity_id"], r.get("attributes") or {}
        kind, domain = classify(eid, attrs), eid.split(".")[0]
        if not kind and domain not in ("weather", "camera", "sensor", "image", "device_tracker"):
            continue
        name, area = str(attrs.get("friendly_name") or eid), area_of.get(eid, "")
        entities.append({"id": eid, "name": name[:120], "short": short_name(name, area), "area": area, "kind": kind,
                         "class": attrs.get("device_class"), "suggested": bool(kind and suggested(eid, kind))})
    vacs = [e for e in entities if e["kind"] == "vacuum"]
    return {"warning": warning, "floors": layout["floors"],
            "areas": [{"id": a["id"], "name": str(a["name"])[:80], "floor": a.get("floor")} for a in layout["areas"]],
            "entities": entities, "metrics": suggest_metrics(entities),
            "vacuums": [suggest_vacuum(v["id"], v["name"], siblings.get(v["id"]) or [], states, n)
                        for n, v in enumerate(vacs[:8])],
            "home": {"name": config.get("location_name"), "lat": config.get("latitude"), "lon": config.get("longitude"),
                     "metric": (config.get("unit_system") or {}).get("length") == "km",
                     "celsius": "C" in str((config.get("unit_system") or {}).get("temperature", ""))}}
