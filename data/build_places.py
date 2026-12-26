"""Build data/places.json.gz from the two OpenStreetMap downloads in data/raw/.

Usage: python data/build_places.py
Map data (c) OpenStreetMap contributors, ODbL.
"""
import gzip
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import shapely
from scipy.spatial import cKDTree

from pbf import Block, blob_positions, member_ways, way_nodes

HERE = Path(__file__).parent
FILES = {
    "Madhya Pradesh": HERE / "raw" / "central-zone-latest.osm.pbf",
    "Maharashtra": HERE / "raw" / "western-zone-latest.osm.pbf",
}
OUT = HERE / "places.json.gz"
NEEDED = HERE / "raw" / "needed_nodes.npy"  # temporary, shared between workers

PLACE_KINDS = ("city", "town", "village", "suburb", "neighbourhood", "hamlet")
NAME_TAGS = ("name", "name:en", "name:hi", "name:mr", "alt_name", "old_name")
LANDMARKS = ("station", "river", "dam", "waterfall", "lake", "water_tower", "temple",
             "mosque", "church", "fort", "police", "cinema", "market", "hill", "forest",
             "quarry", "chimney")
SIMPLE_TAGS = {
    ("railway", "station"): "station", ("railway", "halt"): "station",
    ("waterway", "river"): "river", ("waterway", "dam"): "dam",
    ("waterway", "waterfall"): "waterfall", ("natural", "water"): "lake",
    ("man_made", "water_tower"): "water_tower", ("man_made", "chimney"): "chimney",
    ("historic", "fort"): "fort", ("amenity", "police"): "police",
    ("amenity", "cinema"): "cinema", ("amenity", "marketplace"): "market",
    ("natural", "peak"): "hill", ("natural", "wood"): "forest",
    ("landuse", "forest"): "forest", ("landuse", "quarry"): "quarry",
}
WORSHIP = {"hindu": "temple", "muslim": "mosque", "christian": "church"}
KEYS = {b"place", b"admin_level", b"historic", *(key.encode() for key, _ in SIMPLE_TAGS)}
METRO = {"subway", "light_rail", "monorail"}
EARTH_KM = 6371.0
MAX_BORDER_GAP_KM = 25
MAX_GAP_DEG = 0.005  # about 500 m; long straight edges get extra points


def landmark_types(tags):
    found = {kind for (key, value), kind in SIMPLE_TAGS.items() if tags.get(key) == value}
    if tags.get("station") in METRO:
        found.discard("station")
    if tags.get("amenity") == "place_of_worship" and tags.get("religion") in WORSHIP:
        found.add(WORSHIP[tags.get("religion")])
    if tags.get("historic") == "castle" and tags.get("castle_type") == "fort":
        found.add("fort")
    return found


def fill_gaps(lons, lats):
    """Add points along long straight edges, so distances to them stay right."""
    if len(lons) < 2:
        return np.column_stack((lons, lats))
    longest = np.maximum(np.abs(np.diff(lons)), np.abs(np.diff(lats)))
    steps = (longest / MAX_GAP_DEG).astype(int) + 1
    ends = np.concatenate(([0], np.cumsum(steps)))
    at = np.arange(ends[-1] + 1)
    return np.column_stack((np.interp(at, ends, lons), np.interp(at, ends, lats)))


def names_of(tags):
    return {key: tags.get(key) for key in NAME_TAGS if tags.get(key)}


def outline(state, lines):
    """Join border lines into one shape. A download can miss a short piece of the border."""
    lines = [line for line in lines if len(line) > 1]
    ends, times = np.unique([p for line in lines for p in (line[0], line[-1])],
                            axis=0, return_counts=True)
    loose = ends[times % 2 == 1]
    if len(loose) == 2:
        gap = float(np.hypot(*(loose[0] - loose[1]))) * 111
        print(f"{state}: closed a gap of about {gap:.1f} km in the border")
        if gap > MAX_BORDER_GAP_KM:
            sys.exit("That gap is too long to close with a straight line.")
        lines.append(loose)
    elif len(loose):
        sys.exit(f"{state}: the border has {len(loose)} loose ends")
    rings = shapely.polygonize([shapely.linestrings(line) for line in lines])
    return shapely.union_all(shapely.get_parts(rings))


def wanted(tags):
    return tags.get("place") in PLACE_KINDS or tags.get("admin_level") == "4" or landmark_types(tags)


def scan(job):
    """First pass: everything with a tag we want, and which kinds of data the block holds."""
    block = Block(*job)
    nodes = [n for n in block.tagged_nodes(KEYS) if wanted(n[1])]
    ways = [(i, tags, way_nodes(parts)) for i, tags, parts in block.tagged(3, KEYS) if wanted(tags)]
    relations = [(i, tags, member_ways(parts))
                 for i, tags, parts in block.tagged(4, KEYS) if wanted(tags)]
    return block.holds, nodes, ways, relations


def scan_ways(job):
    path, position, ids = job
    return list(Block(path, position).ways_by_id(ids))


def scan_coordinates(job):
    path, position, ids_file = job
    ids = np.load(ids_file, mmap_mode="r")
    found = []
    for node_ids, lats, lons, _ in Block(path, position).nodes():
        # ids is sorted, so only the part that overlaps this block needs checking
        low, high = np.searchsorted(ids, (node_ids.min(), node_ids.max() + 1))
        keep = np.isin(node_ids, ids[low:high])
        found.append((node_ids[keep], lons[keep], lats[keep]))
    return found


def read_zone(state, pool):
    path = str(FILES[state])
    positions = blob_positions(path)
    nodes, ways, relations, node_blocks, way_blocks = [], [], [], [], []
    for position, (holds, n, w, r) in zip(
            positions, pool.imap(scan, [(path, p) for p in positions], chunksize=8)):
        nodes += n
        ways += w
        relations += r
        if 2 in holds:
            node_blocks.append(position)
        if 3 in holds:
            way_blocks.append(position)

    # Second pass: the outlines of relations are ordinary ways, often without tags.
    shapes = {i: refs for i, _, refs in ways}
    missing = {m for _, _, members in relations for m in members} - shapes.keys()
    for found in pool.imap(scan_ways, [(path, p, missing) for p in way_blocks], chunksize=8):
        shapes.update(found)

    # Third pass: coordinates, only for the nodes those ways use.
    needed = np.unique(np.concatenate(list(shapes.values())))
    jobs = [(path, p, str(NEEDED)) for p in node_blocks]
    np.save(NEEDED, needed)
    found = [part for parts in pool.imap(scan_coordinates, jobs, chunksize=8) for part in parts]
    node_ids, lons, lats = (np.concatenate(column) for column in zip(*found))
    NEEDED.unlink()
    order = np.argsort(node_ids)
    node_ids, lons, lats = node_ids[order], lons[order], lats[order]

    def line(way_id):
        refs = shapes.get(way_id, np.zeros(0, dtype=np.int64))
        at = np.minimum(np.searchsorted(node_ids, refs), len(node_ids) - 1)
        at = at[node_ids[at] == refs]
        return lons[at], lats[at]

    places, stations, border = [], [], None
    marks = {kind: [] for kind in LANDMARKS}
    counts = dict.fromkeys(LANDMARKS, 0)

    def add(osm_id, tags, points):
        if len(points) == 0:
            return
        lon, lat = (float(x) for x in points.mean(axis=0))
        names = names_of(tags)
        if tags.get("place") in PLACE_KINDS and names:
            places.append((osm_id, tags["place"], lat, lon, names))
        for kind in landmark_types(tags):
            counts[kind] += 1
            if kind == "station":
                marks[kind].append(np.array([[lon, lat]]))
                if names:
                    stations.append((osm_id, "station", lat, lon, names))
            else:
                marks[kind].append(points)

    for i, tags, lat, lon in nodes:
        add(f"n{i}", tags, np.array([[lon, lat]]))
    for i, tags, _ in ways:
        add(f"w{i}", tags, fill_gaps(*line(i)))
    for i, tags, members in relations:
        if tags.get("admin_level") == "4":
            if state in (tags.get("name"), tags.get("name:en")):
                border = outline(state, [np.column_stack(line(m)) for m in members])
            continue
        parts = [fill_gaps(*line(m)) for m in members]
        add(f"r{i}", tags, np.concatenate(parts) if parts else np.zeros((0, 2)))

    if border is None or border.is_empty:
        sys.exit(f"No complete border found for {state}")
    marks = {kind: np.concatenate(p) if p else np.zeros((0, 2)) for kind, p in marks.items()}
    return state, places, stations, border, marks, counts


def on_sphere(lat, lon):
    lat, lon = np.radians(lat), np.radians(lon)
    return np.column_stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)))


def nearest_km(tree, points):
    chord, _ = tree.query(points, workers=-1)
    return 2 * EARTH_KM * np.arcsin(np.clip(chord / 2, 0, 1))


def inside(border, rows):
    shapely.prepare(border)
    keep = shapely.contains_xy(border, [r[3] for r in rows], [r[2] for r in rows])
    return [row for row, ok in zip(rows, keep) if ok]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    with Pool(4) as pool:
        zones = [read_zone(state, pool) for state in FILES]

    places, stations = [], []
    marks = {kind: [] for kind in LANDMARKS}
    for state, zone_places, zone_stations, border, zone_marks, counts in zones:
        kept = inside(border, zone_places)
        kept_stations = inside(border, zone_stations)
        kinds = [row[1] for row in kept]
        print("  places:", {kind: kinds.count(kind) for kind in PLACE_KINDS})
        places += [(state, *row) for row in kept]
        stations += [(state, *row) for row in kept_stations]
        for kind in LANDMARKS:
            marks[kind].append(zone_marks[kind])
        area = border.area * 111.2 ** 2 * np.cos(np.radians(border.centroid.y))
        print(f"{state}: about {area:,.0f} square km, {len(kept)} places, {len(kept_stations)} named stations")
        print("  landmarks in the whole download:", counts)

    for rows in (places, stations):
        ids = [row[1] for row in rows]
        assert len(ids) == len(set(ids)), "duplicate place ids"

    here = on_sphere(np.array([p[3] for p in places]), np.array([p[4] for p in places]))
    near = {}
    for kind in LANDMARKS:
        points = np.concatenate(marks[kind])
        if len(points) == 0:
            near[kind] = [None] * len(places)
            continue
        km = nearest_km(cKDTree(on_sphere(points[:, 1], points[:, 0])), here)
        near[kind] = [round(float(x), 1) for x in km]
        print(f"{kind:12} within 10 km of {np.mean(km <= 10):6.1%} of places")

    def table(rows):
        return {
            "id": [r[1] for r in rows], "kind": [r[2] for r in rows],
            "state": [r[0] for r in rows],
            "lat": [round(r[3], 5) for r in rows], "lon": [round(r[4], 5) for r in rows],
            "names": [r[5] for r in rows],
        }

    data = {"credit": "(c) OpenStreetMap contributors, ODbL",
            "places": table(places), "stations": table(stations), "near_km": near}
    with gzip.open(OUT, "wt", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{OUT.name}: {len(places)} places, {len(stations)} stations, "
          f"{OUT.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
