// Manual changes on top of the OSM data (campus.json).
// Kept separate so re-running `npm run fetch-osm` never wipes them.
// Keys are building IDs, as shown by the click-to-inspect card.

// Building heights in meters.
export const HEIGHT_OVERRIDES = {
  'way/44408525': 20, // Main Building
};

// Names shown in the game instead of the OSM name (buildings and grounds), by ID.
export const NAME_OVERRIDES = {
  'way/272259459': 'IITD Hospital', // OSM: building=hospital, no name
  'way/358701096': 'BT Lawn', // OSM: "Bio-Tech Lawns"
  'way/358765528': 'Athletic Ground', // OSM: "Athletics grounds track"
  'way/172078609': 'Hockey Ground', // OSM pitch, sport=field_hockey, no name
  'way/358705664': 'Cricket Ground', // OSM pitch, sport=cricket, no name
  'way/358705665': 'Football Ground', // OSM pitch, sport=soccer, no name
  'way/351814372': 'Sahyadri Hostel', // owner: "yeh Sahyadri Hostel hai" (OSM: no name)
};

// Names replaced wherever they appear (buildings, grounds, places).
export const RENAMES = {
  'State Bank of India': 'SBI',
};

// Road names shown on the maps / painted on roads instead of the OSM name.
export const ROAD_NAME_ALIASES = {
  'IIT Delhi Main Road': 'Main Road',
  'IIT Delhi Main road': 'Main Road',
  'S.S. Bhattnagar Circle': 'Jwala Circle',
  'North Ave': 'North Avenue',
};

// Buildings taken off the map.
export const REMOVED_BUILDINGS = [
  'way/1097564986', // "Nescafe" kiosk next to Central Library
];

// Several OSM buildings joined into one. polygon = their combined outline.
export const MERGED_BUILDINGS = [
  {
    id: 'custom/scoops',
    name: 'SCOOPS',
    from: ['way/1097564983', 'way/1097564982', 'way/1097564981'], // three shops side by side
    polygon: [
      [-85.01, -41.98], [-80.71, -43.64], [-77.37, -44.68], [-72.4, -46.67],
      [-75.49, -53.14], [-80.03, -51.28], [-83.3, -49.96], [-87.5, -48.35],
    ],
  },
];

// Buildings moved as a group by offset [x, z] in meters.
export const MOVED_BUILDINGS = [
  {
    // Himadri (the round core and its 4 wings), moved forward so it touches Kailash
    // (relation/5251101) on one side and Sahyadri (way/351814372) on the other (owner's request).
    name: 'Himadri',
    ids: ['way/351868136', 'way/351868215', 'way/351868277', 'way/351868265', 'way/351868273'],
    offset: [19.12, 27.12],
    kind: 'hostel', // all 5 parts in the hostel colour, so it stands apart from its neighbours
  },
];

// New grounds that OSM doesn't have. type works like OSM grounds (grass, park, pitch, ...).
export const NEW_GROUNDS = [
  {
    // Small lawn between the U-shaped service road and Block 1 (owner's sketch).
    id: 'custom/mac-lawn',
    name: 'Mac Lawn', // TODO: owner to confirm spelling (sketch said "Mach Lawn")
    type: 'grass',
    polygon: [[21.97, -56.98], [31.2, -60.8], [23.6, -79.1], [14.37, -75.25]],
  },
];

// New footpaths that OSM doesn't have. Same fields as campus.json roads.
export const NEW_ROADS = [
  {
    // Along the passage through Block 2 to Block 6 (see CORRIDORS).
    id: 'custom/blocks-passage',
    name: null,
    type: 'footway',
    points: [[-98.49, -43.53], [-170.52, -232.74]],
  },
];

// Big stones, kept together as one object. center [x, z] and size
// [length, height, width] in meters, angle in degrees. seed = shape of that stone.
export const STONES = [
  {
    name: 'Stones',
    // Inside the U-shaped service road near Main Building / Block 1 (owner's sketch)
    rocks: [
      { center: [11.6, -48.6], size: [3.8, 2.0, 3.0], angle: 20, seed: 1 },
      { center: [17.4, -50.6], size: [3.2, 1.7, 2.6], angle: -35, seed: 2 },
      { center: [14.6, -54.2], size: [1.7, 1.0, 1.3], angle: 60, seed: 3 },
      { center: [9.9, -52.3], size: [1.1, 0.7, 0.9], angle: 10, seed: 4 },
    ],
  },
];

// Buildings turned into an open cycle stand (roof on posts, walk-through).
export const CYCLE_STANDS = [
  { id: 'way/1097553100', name: 'Cycle Repair Shop' }, // next to OSM "Cycle Repair Shop"
];

// New buildings that OSM doesn't have as a shape.
// center [x, z] and size [length, width] in meters, angle in degrees.
export const NEW_BUILDINGS = [
  {
    // At OSM point "Rajdhani Chatkare Foods" (node/4993985109), moved 2.5 m off the footpath.
    id: 'custom/rajdhani',
    name: 'Rajdhani',
    kind: 'food',
    tags: { building: 'restaurant', amenity: 'restaurant' },
    center: [-580.9, -141.2],
    size: [14, 9],
    angle: 26.7,
    height: 5,
  },
];

// Passages through buildings: open at ground level, the building continues above.
// The cut runs along the line from -> to (and past it, right through the building).
// openings = sideways offsets (m) of each opening's centre from that line.
export const PASSAGES = [
  {
    // Wind Tunnel (WindT), along OSM way/662293434 "Wind Tunnel" (tunnel=building_passage)
    name: 'Wind Tunnel',
    building: 'way/44408525',
    from: [-12.51, -31.98],
    to: [-35.32, -23.32],
    openings: [-3.5, 3.5], // two gates side by side with a 2 m pillar between
    width: 5,
    height: 5,
  },
];

// Straight walk-through passages that cut through every building on the way.
// The passage runs from -> to (meters), open at ground level up to height,
// buildings continue above it (like the Wind Tunnel).
export const CORRIDORS = [
  {
    // From the footpath door in Block 2 straight through Block 3, 4, 5 and 6
    // (at right angles to the blocks), to the road behind Block 6. Owner's request.
    name: 'Blocks passage',
    from: [-98.49, -43.53],
    to: [-170.52, -232.74],
    width: 4,
    height: 4,
  },
];

// Sky bridges between two buildings. By default the bridge runs between the
// closest points of the two buildings; fromPoint / toPoint ([x, z] in meters)
// pin the exact ends instead. floor = height of the bridge floor above ground (m).
export const BRIDGES = [
  // Central Library (edge behind HPMC) <-> unnamed building to its east
  {
    from: 'way/272259457',
    to: 'way/1097564977',
    fromPoint: [-96.88, 30.0],
    toPoint: [-79.5, 23.66],
    floor: 3.5,
    height: 3,
    width: 3.5,
  },
];

// ---------- Helpers ----------
function rectangle([cx, cz], [length, width], angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(a), uz = Math.sin(a); // along length
  const vx = -uz, vz = ux; // along width
  const hl = length / 2, hw = width / 2;
  return [
    [cx - ux * hl - vx * hw, cz - uz * hl - vz * hw],
    [cx + ux * hl - vx * hw, cz + uz * hl - vz * hw],
    [cx + ux * hl + vx * hw, cz + uz * hl + vz * hw],
    [cx - ux * hl + vx * hw, cz - uz * hl + vz * hw],
  ].map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
}

// Keep the part of polygon where f(point) >= 0 (Sutherland–Hodgman, one edge).
function clipHalf(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

function area(poly) {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  return Math.abs(a / 2);
}

// Splits building b into ground-level pieces (between openings) and roof pieces
// (above each opening, starting at passage height).
function splitForPassage(b, p) {
  const len = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
  const ux = (p.to[0] - p.from[0]) / len, uz = (p.to[1] - p.from[1]) / len;
  const side = (pt) => (pt[0] - p.from[0]) * -uz + (pt[1] - p.from[1]) * ux; // sideways offset
  const band = (lo, hi) => {
    let poly = b.polygon;
    if (lo !== -Infinity) poly = clipHalf(poly, (pt) => side(pt) - lo);
    if (hi !== Infinity) poly = clipHalf(poly, (pt) => hi - side(pt));
    return poly.length >= 3 && area(poly) > 0.5 ? poly : null;
  };
  const gaps = p.openings.map((o) => [o - p.width / 2, o + p.width / 2]).sort((a, c) => a[0] - c[0]);
  const pieces = [];
  let start = -Infinity;
  for (const [lo, hi] of gaps) {
    const solid = band(start, lo);
    if (solid) pieces.push({ ...b, polygon: solid });
    const roof = band(lo, hi);
    if (roof) pieces.push({ ...b, polygon: roof, minHeight: p.height });
    start = hi;
  }
  const last = band(start, Infinity);
  if (last) pieces.push({ ...b, polygon: last });
  delete b.holes;
  return pieces.map((piece) => ({ ...piece, passage: p.name }));
}

// True if polygon b overlaps the rectangle of corridor c (from -> to, given width).
function touchesCorridor(b, c) {
  const len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]);
  const ux = (c.to[0] - c.from[0]) / len, uz = (c.to[1] - c.from[1]) / len;
  let poly = b.polygon;
  poly = clipHalf(poly, (pt) => (pt[0] - c.from[0]) * ux + (pt[1] - c.from[1]) * uz); // past `from`
  poly = clipHalf(poly, (pt) => len - ((pt[0] - c.from[0]) * ux + (pt[1] - c.from[1]) * uz)); // before `to`
  const side = (pt) => (pt[0] - c.from[0]) * -uz + (pt[1] - c.from[1]) * ux;
  poly = clipHalf(poly, (pt) => side(pt) + c.width / 2);
  poly = clipHalf(poly, (pt) => c.width / 2 - side(pt));
  return poly.length >= 3 && area(poly) > 0.5;
}

export function applyOverrides(data) {
  for (const b of data.buildings) {
    const h = HEIGHT_OVERRIDES[b.id];
    if (h != null) b.height = h;
  }

  // Names (b.name only: tags stay as in OSM, so building colours don't change)
  for (const s of [...data.buildings, ...(data.grounds || []), ...(data.pois || [])]) {
    if (NAME_OVERRIDES[s.id]) s.name = NAME_OVERRIDES[s.id];
    if (s.name && RENAMES[s.name]) s.name = RENAMES[s.name];
  }

  // Removed buildings: keep their outlines so places inside them can be hidden too.
  data.removed = data.buildings.filter((b) => REMOVED_BUILDINGS.includes(b.id)).map((b) => b.polygon);
  data.buildings = data.buildings.filter((b) => !REMOVED_BUILDINGS.includes(b.id));

  for (const m of MERGED_BUILDINGS) {
    const parts = data.buildings.filter((b) => m.from.includes(b.id));
    if (!parts.length) continue;
    data.buildings = data.buildings.filter((b) => !m.from.includes(b.id));
    data.buildings.push({
      id: m.id,
      name: m.name,
      tags: { ...parts[0].tags, name: m.name, merged_from: m.from.join(';') },
      height: Math.max(...parts.map((b) => b.height)),
      polygon: m.polygon,
    });
  }

  data.cycleStands = [];
  for (const cs of CYCLE_STANDS) {
    const b = data.buildings.find((x) => x.id === cs.id);
    if (!b) continue;
    data.cycleStands.push({ id: cs.id, name: cs.name, polygon: b.polygon });
    data.buildings = data.buildings.filter((x) => x !== b);
  }

  for (const nb of NEW_BUILDINGS) {
    data.buildings.push({
      id: nb.id,
      name: nb.name,
      kind: nb.kind,
      tags: nb.tags,
      height: nb.height,
      polygon: rectangle(nb.center, nb.size, nb.angle),
    });
  }

  for (const m of MOVED_BUILDINGS) {
    const [ox, oz] = m.offset;
    const move = (ring) => ring.map(([x, z]) => [Math.round((x + ox) * 100) / 100, Math.round((z + oz) * 100) / 100]);
    for (const b of data.buildings) {
      if (!m.ids.includes(b.id)) continue;
      b.polygon = move(b.polygon);
      if (b.holes) b.holes = b.holes.map(move);
      if (m.kind) b.kind = m.kind;
    }
  }

  data.grounds = [...(data.grounds || []), ...NEW_GROUNDS.map((g) => ({ ...g, polygon: g.polygon.map((p) => [...p]) }))];
  data.roads = [...data.roads, ...NEW_ROADS.map((r) => ({ ...r, points: r.points.map((p) => [...p]) }))];
  data.stones = STONES;

  for (const p of PASSAGES) {
    const i = data.buildings.findIndex((b) => b.id === p.building);
    if (i === -1) continue;
    data.buildings.splice(i, 1, ...splitForPassage(data.buildings[i], p));
  }

  // Corridors: every building (piece) on the way gets the same cut as a passage.
  for (const c of CORRIDORS) {
    const cut = { ...c, openings: [0] };
    const next = [];
    for (const b of data.buildings) {
      if (!b.minHeight && touchesCorridor(b, c)) next.push(...splitForPassage(b, { ...cut, name: c.name }));
      else next.push(b);
    }
    data.buildings = next;
  }
}
