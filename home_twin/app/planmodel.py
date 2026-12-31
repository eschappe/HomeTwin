"""Turns a simple floor plan (rooms drawn as outlines) into the 3D model the viewer renders.

All plan coordinates are feet. +x is east, +y is north, z is elevation.
"""
import base64
import math
import re
import struct

SCALE = 0.01          # one stored unit = 0.01 ft, fits +/- 327 ft in an int16
LIMIT = 300.0
WALL = 0.42
SLAB = 0.6
ZONES = ("living", "kitchen", "dining", "bedroom", "bath", "utility", "circulation", "other")
CATEGORIES = ("wall", "slab", "door", "window", "roof", "ceiling", "stairs", "furniture",
              "structure", "services", "finish", "site", "other")
ID = re.compile(r"[A-Za-z0-9_-]{1,40}")


def number(value, low, high, label):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{label} must be a number")
    if not low <= value <= high:
        raise ValueError(f"{label} must be between {low:g} and {high:g}")
    return round(float(value), 3)


def text(value, limit, label, required=True):
    if not isinstance(value, str):
        raise ValueError(f"{label} must be text")
    value = " ".join(value.split())[:limit]
    if required and not value:
        raise ValueError(f"{label} can't be empty")
    return value


def area_list(value):
    if not isinstance(value, list):
        return []
    out = []
    for item in value[:20]:
        if isinstance(item, str) and item.strip() and item.strip()[:80] not in out:
            out.append(item.strip()[:80])
    return out


def _ident(value, seen, label):
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise ValueError(f"{label} has an invalid ID")
    if value in seen:
        raise ValueError(f"{label} ID is used twice")
    seen.add(value)
    return value


def signed_area(poly):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1])) / 2


def triangulate(poly):
    """Ear clipping. Returns counter-clockwise triangles, or raises if the outline crosses itself."""
    pts = [tuple(p) for p in poly]
    if signed_area(pts) < 0:
        pts.reverse()

    def cross(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    idx, out = list(range(len(pts))), []
    while len(idx) > 3:
        for n, i in enumerate(idx):
            a, b, c = pts[idx[n - 1]], pts[i], pts[idx[(n + 1) % len(idx)]]
            turn = cross(a, b, c)
            if abs(turn) < 1e-7:            # a point on a straight run
                idx.pop(n)
                break
            if turn < 0:
                continue
            if any(p not in (a, b, c) and cross(a, b, p) >= -1e-9 and cross(b, c, p) >= -1e-9
                   and cross(c, a, p) >= -1e-9 for p in (pts[j] for j in idx)):
                continue
            out.append((a, b, c))
            idx.pop(n)
            break
        else:
            raise ValueError("outline crosses itself")
    a, b, c = (pts[i] for i in idx)
    if cross(a, b, c) > 1e-7:
        out.append((a, b, c))
    covered = sum(cross(*t) / 2 for t in out)
    if not out or abs(covered - abs(signed_area(pts))) > 0.05:
        raise ValueError("outline crosses itself")
    return out


def validate_plan(doc):
    """Return a clean copy of a plan, or raise ValueError with a message fit for the UI."""
    if not isinstance(doc, dict) or not isinstance(doc.get("floors"), list) or not isinstance(doc.get("rooms"), list):
        raise ValueError("Not a valid floor plan")
    if not 1 <= len(doc["floors"]) <= 12:
        raise ValueError("A plan needs between 1 and 12 floors")
    if len(doc["rooms"]) > 200:
        raise ValueError("A plan can have at most 200 rooms")
    floors, rooms, seen, room_ids = [], [], set(), set()
    for f in doc["floors"]:
        if not isinstance(f, dict):
            raise ValueError("Invalid floor")
        floors.append({"id": _ident(f.get("id"), seen, "Floor"),
                       "name": text(f.get("name"), 40, "Floor name"),
                       "z": number(f.get("z", 0), -100, 100, "Floor elevation"),
                       "height": number(f.get("height", 8), 6, 30, "Ceiling height")})
    floors.sort(key=lambda f: f["z"])
    for lower, upper in zip(floors, floors[1:]):
        if upper["z"] - lower["z"] < 3:
            raise ValueError(f"“{lower['name']}” and “{upper['name']}” are at nearly the same elevation")
    for r in doc["rooms"]:
        if not isinstance(r, dict):
            raise ValueError("Invalid room")
        name = text(r.get("name"), 60, "Room name")
        rid = _ident(r.get("id"), room_ids, f"Room “{name}”")
        if r.get("floor") not in seen:
            raise ValueError(f"Room “{name}” is not on a known floor")
        poly = r.get("poly")
        if not isinstance(poly, list) or not 3 <= len(poly) <= 60:
            raise ValueError(f"Room “{name}” needs 3 to 60 corners")
        clean = []
        for p in poly:
            if not isinstance(p, (list, tuple)) or len(p) != 2:
                raise ValueError(f"Room “{name}” has an invalid corner")
            q = [number(p[0], -LIMIT, LIMIT, "Corner"), number(p[1], -LIMIT, LIMIT, "Corner")]
            if not clean or math.dist(q, clean[-1]) > 0.05:
                clean.append(q)
        if len(clean) > 3 and math.dist(clean[0], clean[-1]) <= 0.05:
            clean.pop()
        if len(clean) < 3 or abs(signed_area(clean)) < 1:
            raise ValueError(f"Room “{name}” is too small")
        try:
            triangulate(clean)
        except ValueError:
            raise ValueError(f"The outline of “{name}” crosses itself") from None
        rooms.append({"id": rid, "name": name, "floor": r["floor"], "poly": clean,
                      "zone": r.get("zone") if r.get("zone") in ZONES else "other",
                      "areas": area_list(r.get("areas"))})
    openings, items = [], []
    for o in (doc.get("openings") or [])[:600]:
        if isinstance(o, dict) and o.get("floor") in seen and o.get("type") in ("door", "window"):
            openings.append({"floor": o["floor"], "type": o["type"],
                             "x": number(o.get("x"), -LIMIT, LIMIT, "Opening"),
                             "y": number(o.get("y"), -LIMIT, LIMIT, "Opening"),
                             "width": number(o.get("width", 3), 1, 30, "Opening width")})
    for o in (doc.get("items") or [])[:400]:
        if isinstance(o, dict) and o.get("floor") in seen:
            items.append({"floor": o["floor"], "x": number(o.get("x"), -LIMIT, LIMIT, "Furniture"),
                          "y": number(o.get("y"), -LIMIT, LIMIT, "Furniture"),
                          "w": number(o.get("w"), 0.3, 60, "Furniture width"),
                          "d": number(o.get("d"), 0.3, 60, "Furniture depth"),
                          "h": number(o.get("h", 2.5), 0.1, 12, "Furniture height")})
    return {"version": 1, "floors": floors, "rooms": rooms, "openings": openings, "items": items}


class Mesh:
    def __init__(self):
        self.data, self.objects, self.count = [], [], 0

    def add(self, category, level, triangles):
        pts = [p for t in triangles for p in t]
        if not pts:
            return
        self.objects.append({
            "id": len(self.objects) + 1, "category": category, "level": level,
            "start": self.count, "count": len(pts),
            "bounds": [[min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]]})
        for p in pts:
            self.data.extend(max(-32767, min(32767, round(v / SCALE))) for v in p)
        self.count += len(pts)


def prism(poly, z0, z1):
    """Solid between two heights; triangles wind outward so wall cuts render as filled."""
    pts = [tuple(p) for p in poly]
    if signed_area(pts) < 0:
        pts.reverse()
    out = []
    for a, b, c in triangulate(pts):
        out.append(((*a, z1), (*b, z1), (*c, z1)))
        out.append(((*a, z0), (*c, z0), (*b, z0)))
    for a, b in zip(pts, pts[1:] + pts[:1]):
        out.append(((*a, z0), (*b, z0), (*b, z1)))
        out.append(((*a, z0), (*b, z1), (*a, z1)))
    return out


def wall_lines(rooms):
    """Merge the edges of all rooms on a floor so that a shared wall is only built once."""
    lines = []
    for room in rooms:
        poly = room["poly"]
        for p, q in zip(poly, poly[1:] + poly[:1]):
            dx, dy = q[0] - p[0], q[1] - p[1]
            size = math.hypot(dx, dy)
            if size < 0.05:
                continue
            dx, dy = dx / size, dy / size
            if dx < -1e-6 or (abs(dx) <= 1e-6 and dy < 0):
                dx, dy = -dx, -dy
            off = dx * p[1] - dy * p[0]
            ends = sorted((dx * p[0] + dy * p[1], dx * q[0] + dy * q[1]))
            for line in lines:
                if abs(line["d"][0] * dy - line["d"][1] * dx) < 0.01 and abs(line["off"] - off) < 0.35:
                    line["runs"].append(ends)
                    break
            else:
                lines.append({"d": (dx, dy), "off": off, "runs": [ends], "cuts": []})
    for line in lines:
        merged = []
        for run in sorted(line["runs"]):
            if merged and run[0] <= merged[-1][1] + 0.3:
                merged[-1][1] = max(merged[-1][1], run[1])
            else:
                merged.append(list(run))
        line["runs"] = merged
    return lines


def add_walls(mesh, floor, rooms, openings):
    z, top = floor["z"], floor["z"] + floor["height"]
    lines = wall_lines(rooms)
    for o in openings:
        best, near = None, 1.0
        for line in lines:
            (dx, dy), t = line["d"], line["d"][0] * o["x"] + line["d"][1] * o["y"]
            gap = abs(dx * o["y"] - dy * o["x"] - line["off"])
            if gap < near and any(a <= t <= b for a, b in line["runs"]):
                best, near = (line, t), gap
        if best:
            best[0]["cuts"].append((best[1] - o["width"] / 2, best[1] + o["width"] / 2, o["type"]))
    for line in lines:
        (dx, dy), off = line["d"], line["off"]

        def box(a, b, z0, z1, thick=WALL, category="wall"):
            if b - a < 0.02 or z1 - z0 < 0.02:
                return
            h = thick / 2
            ox, oy = -dy * off, dx * off
            corners = [(ox + dx * t - dy * s, oy + dy * t + dx * s) for t, s in ((a, -h), (b, -h), (b, h), (a, h))]
            mesh.add(category, floor["id"], prism(corners, z0, z1))

        for start, end in line["runs"]:
            at = start - WALL / 2
            for a, b, kind in sorted(line["cuts"]):
                a, b = max(a, start + 0.1, at), min(b, end - 0.1)
                if b - a < 0.3:
                    continue
                box(at, a, z, top)
                if kind == "door":
                    box(a, b, min(z + 6.8, top), top)
                else:
                    box(a, b, z, z + 2.6)
                    box(a, b, z + 2.6, min(z + 6.6, top), 0.12, "window")
                    box(a, b, min(z + 6.6, top), top)
                at = b
            box(at, end + WALL / 2, z, top)


def label_point(poly):
    """A point well inside the room for its label."""
    cx, cy = (sum(p[i] for p in poly) / len(poly) for i in (0, 1))
    tris = triangulate(poly)
    area = sum(abs(signed_area(list(t))) for t in tris)
    gx = sum(abs(signed_area(list(t))) * sum(p[0] for p in t) / 3 for t in tris) / area
    gy = sum(abs(signed_area(list(t))) * sum(p[1] for p in t) / 3 for t in tris) / area

    def inside(x, y):
        hit = False
        for a, b in zip(poly, poly[1:] + poly[:1]):
            if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
                hit = not hit
        return hit

    for x, y in ((gx, gy), (cx, cy)):
        if inside(x, y):
            return x, y
    big = max(tris, key=lambda t: abs(signed_area(list(t))))
    return sum(p[0] for p in big) / 3, sum(p[1] for p in big) / 3


def build_model(plan):
    mesh, rooms_out = Mesh(), []
    for floor in plan["floors"]:
        rooms = [r for r in plan["rooms"] if r["floor"] == floor["id"]]
        for r in rooms:
            mesh.add("slab", floor["id"], prism(r["poly"], floor["z"] - SLAB, floor["z"]))
        add_walls(mesh, floor, rooms, [o for o in plan["openings"] if o["floor"] == floor["id"]])
        for i in (i for i in plan["items"] if i["floor"] == floor["id"]):
            x, y, w, d = i["x"], i["y"], i["w"], i["d"]
            mesh.add("furniture", floor["id"],
                     prism([(x, y), (x + w, y), (x + w, y + d), (x, y + d)], floor["z"], floor["z"] + i["h"]))
        for r in rooms:
            z = floor["z"]
            xs, ys = [p[0] for p in r["poly"]], [p[1] for p in r["poly"]]
            x, y = label_point(r["poly"])
            rooms_out.append({
                "id": r["id"], "name": r["name"], "level": floor["id"], "zone": r["zone"], "haAreas": r["areas"],
                "position": [x, y, z + 1.2], "area": abs(signed_area(r["poly"])),
                "bounds": [[min(xs), min(ys), z], [max(xs), max(ys), z + floor["height"]]],
                "footprint": [[p[0], p[1], round(z + 0.18, 3)] for t in triangulate(r["poly"]) for p in t]})
    if mesh.objects:
        bounds = [[min(o["bounds"][0][i] for o in mesh.objects) for i in range(3)],
                  [max(o["bounds"][1][i] for o in mesh.objects) for i in range(3)]]
    else:
        bounds = [[-20, -15, -1], [20, 15, 8]]
    return {"scale": SCALE, "bounds": bounds,
            "levels": [{"id": f["id"], "name": f["name"], "z": f["z"], "height": f["height"]} for f in plan["floors"]],
            "rooms": rooms_out, "referenceRooms": [], "objects": mesh.objects,
            "vertices": base64.b64encode(struct.pack(f"<{len(mesh.data)}h", *mesh.data)).decode()}


def validate_model(doc):
    """Check an imported detailed model and keep only the fields the viewer needs."""
    def ref(value, label):
        if isinstance(value, bool) or not isinstance(value, (int, str)) or len(str(value)) > 60:
            raise ValueError(f"{label} has an invalid ID")
        return value

    def vec(value, size, label):
        if not isinstance(value, (list, tuple)) or len(value) != size:
            raise ValueError(f"{label} is invalid")
        return [number(v, -5000, 5000, label) for v in value]

    if not isinstance(doc, dict) or not all(isinstance(doc.get(k), list) for k in ("levels", "rooms", "objects")):
        raise ValueError("This file is not a Home Twin 3D model")
    if not 1 <= len(doc["levels"]) <= 40 or len(doc["rooms"]) > 400 or len(doc["objects"]) > 20000:
        raise ValueError("The 3D model is too large")
    if not isinstance(doc.get("vertices"), str):
        raise ValueError("The 3D model has no geometry")
    try:
        size = len(base64.b64decode(doc["vertices"], validate=True))
    except ValueError:
        raise ValueError("The 3D model geometry is damaged") from None
    if size % 6:
        raise ValueError("The 3D model geometry is damaged")
    out = {"scale": number(doc.get("scale"), 0.0001, 10, "Scale"), "vertices": doc["vertices"],
           "bounds": [vec(b, 3, "Bounds") for b in doc.get("bounds", [])], "levels": [], "objects": []}
    if len(out["bounds"]) != 2:
        raise ValueError("The 3D model has no bounds")
    levels = set()
    for lv in doc["levels"]:
        clean = {"id": ref(lv.get("id"), "Level"), "name": text(lv.get("name"), 60, "Level name"),
                 "z": number(lv.get("z"), -1000, 1000, "Level elevation")}
        if "height" in lv:
            clean["height"] = number(lv["height"], 1, 100, "Level height")
        levels.add(clean["id"])
        out["levels"].append(clean)
    if len(levels) != len(doc["levels"]):
        raise ValueError("Two levels share an ID")

    def room(r, reference):
        clean = {"id": ref(r.get("id"), "Room"), "name": text(r.get("name"), 60, "Room name"), "level": r.get("level"),
                 "position": vec(r.get("position"), 3, "Room position"), "haAreas": area_list(r.get("haAreas"))}
        if clean["level"] not in levels:
            raise ValueError(f"Room “{clean['name']}” is on an unknown level")
        if r.get("zone") in ZONES:
            clean["zone"] = r["zone"]
        if r.get("bounds"):
            clean["bounds"] = [vec(b, 3, "Room bounds") for b in r["bounds"][:2]]
        if isinstance(r.get("area"), (int, float)):
            clean["area"] = number(r["area"], 0, 1e7, "Room area")
        if r.get("aggregate") is True:
            clean["aggregate"] = True
        if reference:
            clean["reference"] = True
        else:
            fp = r.get("footprint")
            if not isinstance(fp, list) or not fp or len(fp) % 3 or len(fp) > 6000:
                raise ValueError(f"Room “{clean['name']}” has no floor area")
            clean["footprint"] = [vec(p, 3, "Room outline") for p in fp]
        return clean

    out["rooms"] = [room(r, False) for r in doc["rooms"]]
    out["referenceRooms"] = [room(r, True) for r in (doc.get("referenceRooms") or [])[:200]]
    keys = [str(r["id"]) for r in out["rooms"] + out["referenceRooms"]]
    if len(set(keys)) != len(keys):
        raise ValueError("Two rooms share an ID")
    for o in doc["objects"]:
        start, count = o.get("start"), o.get("count")
        if not all(isinstance(v, int) and not isinstance(v, bool) and v >= 0 for v in (start, count)) \
                or (start + count) * 6 > size or o.get("level") not in levels:
            raise ValueError("The 3D model has an invalid object")
        out["objects"].append({"id": len(out["objects"]) + 1, "level": o["level"], "start": start, "count": count,
                               "category": o.get("category") if o.get("category") in CATEGORIES else "other",
                               "bounds": [vec(b, 3, "Object bounds") for b in o["bounds"]]})
    return out


def _rect(x0, y0, x1, y1):
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def _demo():
    """An invented two-storey house. It is not based on a real home."""
    rooms = [
        ("living", "Living Room", "main", _rect(-22, -14, 0, 4), "living"),
        ("kitchen", "Kitchen", "main", [[0, -2], [20, -2], [20, 14], [6, 14], [6, 4], [0, 4]], "kitchen"),
        ("dining", "Dining Room", "main", _rect(0, -14, 13, -2), "dining"),
        ("office", "Office", "main", _rect(-22, 4, -9, 14), "other"),
        ("hall", "Hallway", "main", _rect(-9, 4, 6, 9), "circulation"),
        ("powder", "Bathroom", "main", _rect(-9, 9, -2, 14), "bath"),
        ("laundry", "Laundry", "main", _rect(-2, 9, 6, 14), "utility"),
        ("primary", "Primary Bedroom", "upper", _rect(-22, -14, -5, 2), "bedroom"),
        ("bed2", "Guest Room", "upper", _rect(-5, -14, 9, 2), "bedroom"),
        ("landing", "Landing", "upper", _rect(-22, 2, 9, 6.5), "circulation"),
        ("bath2", "Upstairs Bathroom", "upper", _rect(-22, 6.5, -11, 14), "bath"),
        ("studio", "Studio", "upper", _rect(-11, 6.5, 9, 14), "other"),
    ]
    door = [("main", -11, -14, 3.4), ("main", 0, -8, 5), ("main", 7, -2, 6), ("main", -5, 4, 5), ("main", -9, 6.5, 2.8),
            ("main", -5.5, 9, 2.6), ("main", 2, 9, 2.6), ("main", 6, 6.5, 3.5),
            ("upper", -13, 2, 2.8), ("upper", 2, 2, 2.8), ("upper", -16, 6.5, 2.6), ("upper", 0, 6.5, 2.8)]
    window = [("main", -17.5, -14, 5), ("main", -5, -14, 5), ("main", -22, -5, 6), ("main", -22, 9, 4), ("main", 6.5, -14, 6),
              ("main", 13, -8, 5), ("main", 20, 6, 6), ("main", 13, 14, 5), ("main", -5.5, 14, 2),
              ("upper", -14, -14, 6), ("upper", -22, -6, 5), ("upper", 2, -14, 5), ("upper", 9, -6, 4),
              ("upper", -16.5, 14, 2.5), ("upper", -1, 14, 7)]
    items = [("main", -20.5, -12.5, 3, 9, 2.4), ("main", -15, -10, 4, 5, 1.3), ("main", -3, -11, 1.4, 6, 2),
             ("main", 3, -10.5, 7, 4, 2.5), ("main", 18, 0, 2, 13, 3), ("main", 8, 12, 10, 2, 3), ("main", 10, 4, 4, 6, 3),
             ("main", -21, 11, 7, 2.4, 2.5), ("main", 4, 11, 1.8, 2.8, 3),
             ("upper", -21.5, -10, 7, 6.5, 2.2), ("upper", -3, -13, 5.5, 7, 2.2), ("upper", 6.8, -4, 2, 4, 3),
             ("upper", -21.5, 11, 5.5, 2.6, 1.9), ("upper", -8, 11.3, 8, 2.4, 2.5)]
    return validate_plan({
        "floors": [{"id": "main", "name": "Main floor", "z": 0, "height": 8},
                   {"id": "upper", "name": "Upstairs", "z": 9.2, "height": 8}],
        "rooms": [{"id": i, "name": n, "floor": f, "poly": p, "zone": z, "areas": [n]} for i, n, f, p, z in rooms],
        "openings": [{"floor": f, "type": t, "x": x, "y": y, "width": w}
                     for t, group in (("door", door), ("window", window)) for f, x, y, w in group],
        "items": [{"floor": f, "x": x, "y": y, "w": w, "d": d, "h": h} for f, x, y, w, d, h in items]})


DEMO_PLAN = _demo()
DEMO_DEVICES = {
    "Living Room": [["light.demo_living_lamp", "Floor lamp", "light"], ["light.demo_living_ceiling", "Ceiling lights", "light"],
                    ["media_player.demo_living_tv", "TV", "player"], ["fan.demo_living_purifier", "Air purifier", "fan"],
                    ["cover.demo_living_blinds", "Blinds", "cover"], ["vacuum.demo_vacuum", "Robot vacuum", "vacuum"],
                    ["binary_sensor.demo_living_presence", "Presence", "presence"],
                    ["sensor.demo_living_temperature", "Temperature", "temperature"],
                    ["sensor.demo_living_humidity", "Humidity", "humidity"],
                    ["sensor.demo_living_lux", "Light level", "illuminance"]],
    "Kitchen": [["light.demo_kitchen_ceiling", "Ceiling lights", "light"], ["light.demo_kitchen_counter", "Counter lights", "light"],
                ["binary_sensor.demo_kitchen_presence", "Presence", "presence"],
                ["sensor.demo_kitchen_temperature", "Temperature", "temperature"],
                ["sensor.demo_kitchen_lux", "Light level", "illuminance"], ["switch.demo_kitchen_coffee", "Coffee maker", "switch"]],
    "Dining Room": [["light.demo_dining_pendants", "Pendants", "light"]],
    "Office": [["light.demo_office_desk", "Desk lamp", "light"], ["binary_sensor.demo_office_presence", "Presence", "presence"],
               ["sensor.demo_office_temperature", "Temperature", "temperature"]],
    "Hallway": [["climate.demo_thermostat", "Thermostat", "climate"], ["lock.demo_front_door", "Front door lock", "lock"],
                ["binary_sensor.demo_front_door", "Front door", "contact"]],
    "Primary Bedroom": [["light.demo_primary_lamps", "Bedside lamps", "light"], ["fan.demo_primary_fan", "Ceiling fan", "fan"],
                        ["sensor.demo_primary_temperature", "Temperature", "temperature"],
                        ["binary_sensor.demo_primary_presence", "Presence", "presence"]],
    "Guest Room": [["light.demo_guest_lamp", "Lamp", "light"], ["sensor.demo_guest_temperature", "Temperature", "temperature"]],
    "Studio": [["light.demo_studio_track", "Track lights", "light"]],
}
DEMO_METRICS = {"outside": "weather.demo_home", "inside": "climate.demo_thermostat", "power": "sensor.demo_power"}
