// Manual changes on top of the OSM data (campus.json).
// Kept separate so re-running `npm run fetch-osm` never wipes them.
// Keys are building IDs, as shown by the click-to-inspect card.

// Building heights in meters.
export const HEIGHT_OVERRIDES = {
  'way/44408525': 20, // Main Building
};

// Buildings taken off the map.
export const REMOVED_BUILDINGS = [
  'way/1097564986', // "Nescafe" kiosk next to Central Library
];

// Buildings turned into an open cycle stand (roof on posts, walk-through).
export const CYCLE_STANDS = [
  { id: 'way/1097553100', name: 'Cycle Stand' }, // next to the Cycle Repair Shop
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

export function applyOverrides(data) {
  for (const b of data.buildings) {
    const h = HEIGHT_OVERRIDES[b.id];
    if (h != null) b.height = h;
  }

  data.buildings = data.buildings.filter((b) => !REMOVED_BUILDINGS.includes(b.id));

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

  for (const p of PASSAGES) {
    const i = data.buildings.findIndex((b) => b.id === p.building);
    if (i === -1) continue;
    data.buildings.splice(i, 1, ...splitForPassage(data.buildings[i], p));
  }
}
