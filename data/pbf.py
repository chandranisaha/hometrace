"""A small reader for OpenStreetMap .osm.pbf files, using only numpy.

Format: https://wiki.openstreetmap.org/wiki/PBF_Format
"""
import struct
import zlib

import numpy as np


def varint(buf, i):
    value = shift = 0
    while True:
        byte = buf[i]
        i += 1
        value |= (byte & 127) << shift
        if byte < 128:
            return value, i
        shift += 7


def fields(buf):
    """Yield (field number, value) for one protobuf message."""
    i, end = 0, len(buf)
    while i < end:
        tag, i = varint(buf, i)
        kind = tag & 7
        if kind == 0:
            value, i = varint(buf, i)
        elif kind == 2:
            size, i = varint(buf, i)
            value = buf[i:i + size]
            i += size
        elif kind == 5:
            value, i = buf[i:i + 4], i + 4
        elif kind == 1:
            value, i = buf[i:i + 8], i + 8
        else:
            raise ValueError(f"unexpected protobuf wire type {kind}")
        yield tag >> 3, value


def packed(buf):
    """All the variable-length integers in a packed field."""
    raw = np.frombuffer(buf, dtype=np.uint8)
    if len(raw) == 0:
        return np.zeros(0, dtype=np.int64)
    ends = np.flatnonzero(raw < 128)
    starts = np.concatenate(([0], ends[:-1] + 1))
    place = np.arange(len(raw)) - np.repeat(starts, ends - starts + 1)
    parts = (raw & 127).astype(np.uint64) << (7 * place).astype(np.uint64)
    return np.add.reduceat(parts, starts).astype(np.int64)


def deltas(buf):
    """A packed field of signed differences, added up into the real values."""
    n = packed(buf)
    return np.cumsum((n >> 1) ^ -(n & 1))


def small_ints(buf):
    out, i = [], 0
    while i < len(buf):
        value, i = varint(buf, i)
        out.append(value)
    return out


def blob_positions(path):
    """(offset, size) of every data block in the file."""
    found = []
    with open(path, "rb") as f:
        while head := f.read(4):
            header = dict(fields(f.read(struct.unpack(">I", head)[0])))
            if header[1] == b"OSMData":
                found.append((f.tell(), header[3]))
            f.seek(header[3], 1)
    return found


class Block:
    def __init__(self, path, position):
        with open(path, "rb") as f:
            f.seek(position[0])
            blob = dict(fields(f.read(position[1])))
        if 1 not in blob and 3 not in blob:
            raise ValueError("block uses a compression this reader does not support")
        data = blob[1] if 1 in blob else zlib.decompress(blob[3])
        self.groups, self.strings = [], []
        self.step, self.lat0, self.lon0 = 100, 0, 0
        for number, value in fields(data):
            if number == 1:
                self.strings = [text for _, text in fields(value)]
            elif number == 2:
                self.groups.append(value)
            elif number == 17:
                self.step = value
            elif number in (19, 20):
                value = value - (1 << 64) if value >> 63 else value
                if number == 19:
                    self.lat0 = value
                else:
                    self.lon0 = value

    def ids_of(self, texts):
        return {i for i, text in enumerate(self.strings) if text in texts}

    def _tags(self, keys, values):
        return {self.strings[k].decode(): self.strings[v].decode() for k, v in zip(keys, values)}

    def nodes(self):
        """Yield (ids, lats, lons, keys_vals) for each group of nodes."""
        for group in self.groups:
            for number, value in fields(group):
                if number == 1:
                    raise ValueError("plain nodes are not supported, only dense ones")
                if number == 2:
                    dense = dict(fields(value))
                    yield (deltas(dense[1]),
                           (self.lat0 + self.step * deltas(dense[8])) * 1e-9,
                           (self.lon0 + self.step * deltas(dense[9])) * 1e-9,
                           packed(dense.get(10, b"")))

    def tagged_nodes(self, keys):
        """Yield (id, tags, lat, lon) for nodes that have at least one of the keys."""
        wanted = np.array(sorted(self.ids_of(keys)), dtype=np.int64)
        for ids, lats, lons, flat in self.nodes():
            if len(wanted) == 0 or len(flat) == 0:
                continue
            # keys_vals is: key, value, key, value, 0, key, value, 0, ...  (0 ends a node)
            flat_list = flat.tolist()
            if not np.isin(flat, wanted).any():
                continue
            wanted_set, i = set(wanted.tolist()), 0
            for n in range(len(ids)):
                start = i
                while flat_list[i]:
                    i += 2
                if not wanted_set.isdisjoint(flat_list[start:i:2]):
                    yield (int(ids[n]), self._tags(flat_list[start:i:2], flat_list[start + 1:i:2]),
                           float(lats[n]), float(lons[n]))
                i += 1

    def _items(self, group_field):
        for group in self.groups:
            for number, value in fields(group):
                if number != group_field:
                    break  # a group holds one kind of thing
                yield value

    def tagged(self, group_field, keys):
        """Yield (id, tags, message) for ways (3) or relations (4) with one of the keys."""
        wanted = self.ids_of(keys)
        for item in self._items(group_field) if wanted else ():
            parts = dict(fields(item))
            own = small_ints(parts.get(2, b""))
            if not wanted.isdisjoint(own):
                yield parts[1], self._tags(own, small_ints(parts[3])), parts

    def ways_by_id(self, ids):
        """Yield (id, node ids) for the ways whose id is in the set."""
        for item in self._items(3):
            if varint(item, 1)[0] in ids:  # the id is always the first field
                parts = dict(fields(item))
                yield parts[1], deltas(parts.get(8, b""))

    @property
    def holds(self):
        """The kinds of thing in this block: 2 nodes, 3 ways, 4 relations."""
        return {next(fields(group))[0] for group in self.groups if group}


def way_nodes(parts):
    return deltas(parts.get(8, b""))


def member_ways(parts):
    kinds = small_ints(parts.get(10, b""))
    return [int(m) for m, kind in zip(deltas(parts.get(9, b"")), kinds) if kind == 1]
