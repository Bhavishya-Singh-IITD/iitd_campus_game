// Department of Management Studies (OSM way/351840835 "Vishwakarma Bhawan"; the owner calls it
// the MBA building and asked for the name "Department of Management Studies" everywhere), from
// the owner's photo `images (36).jpeg` (12 Dec 2026). Pure geometry (no three.js), shared by
// overrides.js (outline, map shapes), dms.js (3D) and the jump stands.
//
// What the photo shows: a cream stone building with a deep grid of recessed windows; a tall
// left wing, a lower right wing, between them a concave curved part with ribbon windows and a
// box-like tower where the curve meets the right wing; in front of the curve a round two-storey
// drum over the entrance (columns, red stone steps); a one-storey podium along the front with
// "प्रबंध अध्ययन विभाग, भारतीय प्रौद्योगिकी संस्थान दिल्ली" and "DEPARTMENT OF MANAGEMENT STUDIES,
// INDIAN INSTITUTE OF TECHNOLOGY DELHI" on its fascia and solar panels on its roof; a maroon
// board on the right part of the podium; a small blue board on the left wing; red benches and a
// lamp post in front.
//
// Which face: the owner stood just inside Gate 4 at (-997.2, 295.0), looking at the building's
// south-west corner, and said the entrance is on that side; asked which of the two faces, they
// picked the left one, the short west face that looks at the gate (12 Dec 2026). The photo's
// front is about twice as long as that face (30.5 m), so it is built narrower: 4 bays in the
// left wing, 3 in the right wing (TODO owner).
//
// Frame: s = metres along the west face from its north end (the left end seen from outside),
// d = metres in from that face (negative = outside, towards the forecourt). OSM's outline is a
// clean rectilinear shape in this frame (errors under 2 cm), so it is used squared up.
//
// Guesses (TODO owner): storeys (left wing ground + 6, the rest ground + 4, the tower one more,
// the block on the south side ground + 2), which parts are tall, the curve's size, the drum's
// size, everything behind the front (no photo), the forecourt and path.
//
// Data axes: x = east (m), z = south (m).

export const DMS = {
  id: 'way/351840835',
  name: 'Department of Management Studies',
  O: [-976.45, 242.59],
  R: [0.25632, 0.96659], // along the west face, north to south
  N: [0.96659, -0.25632], // inwards (east)
  plinth: 0.45, // porch floor and the ground floor inside
  ground: 4.8, // ground floor, floor to floor (tall: the podium's fascia is above it)
  floor: 3.6,
  roofIn: 0.8, // flat roofs lie this far below the parapet top
  bay: 3.0, // one window bay on the grid faces (each wall gets a whole number of bays)
  pier: 0.42, // 3D pilasters on the bay lines: half width
  out: 0.3, // how far the pilasters and floor bands stand out
  width: 30.51, // the west face
  depth: 56,
  front: 6, // the wings' front: the podium is in front of it (d 0..6)
  leftWing: 11, // s 0..11: the tall left wing (and the whole north side)
  tower: [18.4, 22, 15], // s range and depth (d 6..15)
  drum: { s: 14.7, d: 4.6, r: 4.6 }, // circle in (s, d): its front touches d = 0
  curve: { s: 11, d: 6, r: 7.4 }, // quarter circle: from (11, 13.4) round to (18.4, 6)
  steps: { n: 3, rise: 0.15, run: 0.4, wide: 1.0 },
};

export const level = (k) => (k <= 0 ? 0 : DMS.ground + (k - 1) * DMS.floor);
// floors (ground included) and parapet top of each part
export const FLOORS = { tall: 7, mid: 5, tower: 6, aud: 3, podium: 1 };
export const TOP = {
  tall: level(7) + 1.0, // 27.4
  mid: level(5) + 1.0, // 20.2
  tower: level(6) + 1.2, // 24.0
  aud: level(3) + 1.0, // 13.0
  podium: level(1) + 0.9, // 5.7
  cbase: level(3), // 12.0: the terrace on top of the drum and in the curve
  core: level(7) + 1.0 + 2.2, // 29.6: the stair core on the north face
  porch: 0,
};
export const ROOF = Object.fromEntries(Object.entries(TOP).map(([k, v]) => [k, k === 'cbase' ? v : v - DMS.roofIn]));
export const HEIGHT = TOP.core;

// ---------- Frame ----------
export function toWorld(s, d) {
  const { O, R, N } = DMS;
  return [O[0] + s * R[0] + d * N[0], O[1] + s * R[1] + d * N[1]];
}
export function dirWorld(ns, nd) {
  const { R, N } = DMS;
  return [ns * R[0] + nd * N[0], ns * R[1] + nd * N[1]];
}
export function toLocal(x, z) {
  const { O, R, N } = DMS;
  const dx = x - O[0], dz = z - O[1];
  return [dx * R[0] + dz * R[1], dx * N[0] + dz * N[1]];
}
export const ringWorld = (ring) => ring.map(([s, d]) => toWorld(s, d));
export const rectRing = (s0, s1, d0, d1) => [[s0, d0], [s1, d0], [s1, d1], [s0, d1]];

function pointIn(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- Drum and curve ----------
// The drum's ends: where its circle crosses the wings' front (d = 6).
export function drumEnds() {
  const { s, d, r } = DMS.drum;
  const half = Math.sqrt(r * r - (DMS.front - d) ** 2);
  const phi = Math.acos((d - DMS.front) / r); // angle from the front (d min) to the ends
  return { s0: s - half, s1: s + half, phi };
}
// A point on the drum's circle at angle phi (0 = the front, + = towards s1), radius r.
export function drumAt(phi, r = DMS.drum.r) {
  return [DMS.drum.s + r * Math.sin(phi), DMS.drum.d - r * Math.cos(phi)];
}
// The part of the drum in front of the wings, from end s0 round to end s1.
export function drumArc(r = DMS.drum.r, n = 28) {
  const { phi } = drumEnds();
  const out = [];
  for (let i = 0; i <= n; i++) out.push(drumAt(-phi + (2 * phi * i) / n, r));
  return out;
}
// Its outline (arc + the chord along the wings' front), for the soffit, the terrace and collision.
export const drumDisc = (n = 28) => drumArc(DMS.drum.r, n);

// The concave curve between the left wing and the tower: a quarter circle round (11, 6) from
// A = (11, 13.4) (parallel to the face, deep) to B = (18.4, 6) (at right angles, at the front).
export function curveArc(n = 16, r = DMS.curve.r) {
  const { s, d } = DMS.curve;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = ((Math.PI / 2) * i) / n;
    out.push([s + r * Math.sin(t), d + r * Math.cos(t)]);
  }
  return out;
}
// The block behind the curve (from the terrace up): the corner of its rectangle outside the arc.
export function curveBlock(n = 16) {
  const { s, d, r } = DMS.curve;
  return [[s + r, d + r], ...curveArc(n).reverse()]; // corner, then B round the arc to A
}

// ---------- Plan ----------
// OSM's outline, squared up in the frame (way/351840835: west face s 0..30.51; a small stair
// bump on the north face; on the south side a block 9.7 m out between d 20.25 and 35.17).
export const OUTER = [
  [0, 0], [30.51, 0], [30.51, 20.25], [40.25, 20.25], [40.25, 35.17], [35.62, 35.17], [35.62, 52.67],
  [28.82, 52.67], [28.82, 56], [0, 56], [0, 15.55], [-2.06, 15.55], [-2.06, 9.67], [0, 9.67],
];

// The building's outline for the maps, picking and the shell: OSM's, with the open porch under
// the drum cut out of the front.
export function dmsOutline() {
  const { s0, s1 } = drumEnds();
  return [[0, 0], [s0, 0], [s0, DMS.front], [s1, DMS.front], [s1, 0], ...OUTER.slice(1)];
}
export const dmsPolygon = () => ringWorld(dmsOutline());

// The stair core: OSM's bump on the north face and as far into the left wing, 2.2 m above it.
export const CORE = [-2.06, 2.5, 9.67, 15.55];

// Kind of the part of the building at (s, d) (a cell's middle), or null outside.
function kindAt(s, d) {
  if (!pointIn(OUTER, s, d)) return null;
  const { s0, s1 } = drumEnds();
  const [t0, t1, td] = DMS.tower;
  if (d < DMS.front) return s > s0 && s < s1 ? 'porch' : 'podium';
  if (s < CORE[1] && d > CORE[2] && d < CORE[3]) return 'core';
  if (s < DMS.leftWing) return 'tall';
  if (s < t0) return d < DMS.curve.d + DMS.curve.r ? 'cbase' : 'mid';
  if (s < t1 && d < td) return 'tower';
  if (s < 35.62) return 'mid';
  return 'aud';
}

// The plan cut into cells along every line where something changes.
export function dmsGrid() {
  const { s0, s1 } = drumEnds();
  const S = [...new Set([-2.06, 0, CORE[1], s0, DMS.leftWing, DMS.tower[0], s1, DMS.tower[1], 28.82, 30.51, 35.62, 40.25].map((v) => +v.toFixed(3)))].sort((a, b) => a - b);
  const D = [...new Set([0, DMS.front, 9.67, DMS.curve.d + DMS.curve.r, DMS.tower[2], 15.55, 20.25, 35.17, 52.67, 56])].sort((a, b) => a - b);
  const cells = [];
  for (let i = 0; i + 1 < S.length; i++) {
    cells.push([]);
    for (let j = 0; j + 1 < D.length; j++) cells[i].push(kindAt((S[i] + S[i + 1]) / 2, (D[j] + D[j + 1]) / 2));
  }
  return { S, D, cells, kind: (i, j) => (i < 0 || j < 0 || i >= S.length - 1 || j >= D.length - 1 ? null : cells[i][j]) };
}

// Height a neighbour hides of a wall of kind k: the terrace block (cbase) has the curve block on
// it, so for the tower and the parts behind it hides up to the mid roof; the left wing's side
// stands over the open curve, so for it only the terrace counts.
function hides(nb, k) {
  if (!nb) return 0;
  if (nb === 'cbase') return k === 'tall' ? TOP.cbase : TOP.mid;
  return TOP[nb];
}

// Wall runs: { a, b ([s, d]), n ([ns, nd] outward), y0, y1, kind, len }. Walls facing the open
// porch: the entrance glass on the ground floor, nothing where the drum stands in front (up to
// its terrace), the part's own wall above.
export function dmsWalls(G = dmsGrid()) {
  const { S, D, kind } = G;
  const segs = [];
  const add = (line, along0, along1, n, y0, y1, k) => { if (y1 - y0 > 0.01) segs.push({ line, along0, along1, n, y0, y1, kind: k }); };
  for (let i = 0; i + 1 < S.length; i++) {
    for (let j = 0; j + 1 < D.length; j++) {
      const k = kind(i, j);
      if (!k || k === 'porch') continue;
      const top = TOP[k];
      const sides = [
        { nb: kind(i - 1, j), line: ['s', S[i]], a0: D[j], a1: D[j + 1], n: [-1, 0] },
        { nb: kind(i + 1, j), line: ['s', S[i + 1]], a0: D[j], a1: D[j + 1], n: [1, 0] },
        { nb: kind(i, j - 1), line: ['d', D[j]], a0: S[i], a1: S[i + 1], n: [0, -1] },
        { nb: kind(i, j + 1), line: ['d', D[j + 1]], a0: S[i], a1: S[i + 1], n: [0, 1] },
      ];
      for (const sd of sides) {
        if (sd.nb === 'porch' && sd.n[1] === -1) { // the wings' front behind the porch
          add(sd.line, sd.a0, sd.a1, sd.n, 0, level(1), 'entrance');
          if (top > TOP.cbase) add(sd.line, sd.a0, sd.a1, sd.n, TOP.cbase, top, k);
          continue;
        }
        const h = hides(sd.nb, k);
        if (top > h) add(sd.line, sd.a0, sd.a1, sd.n, h, top, k);
      }
    }
  }
  // merge neighbouring pieces on the same line with the same kind and heights
  const key = (g) => `${g.line[0]}|${g.line[1]}|${g.n}|${g.kind}|${g.y0.toFixed(2)}|${g.y1.toFixed(2)}`;
  const groups = new Map();
  for (const g of segs) (groups.get(key(g)) || groups.set(key(g), []).get(key(g))).push(g);
  const runs = [];
  for (const list of groups.values()) {
    list.sort((p, q) => p.along0 - q.along0);
    let cur = null;
    for (const g of list) {
      if (cur && Math.abs(cur.along1 - g.along0) < 1e-6) cur.along1 = g.along1;
      else runs.push((cur = { ...g }));
    }
  }
  return runs.map((g) => {
    const [ax, v] = g.line;
    const a = ax === 's' ? [v, g.along0] : [g.along0, v];
    const b = ax === 's' ? [v, g.along1] : [g.along1, v];
    return { a, b, n: g.n, y0: g.y0, y1: g.y1, kind: g.kind, len: g.along1 - g.along0 };
  });
}

// Rectangles of one kind (cells merged along s, then along d), for roofs and collision.
export function dmsRects(kinds, G = dmsGrid()) {
  const { S, D, kind } = G;
  const rows = [];
  for (let j = 0; j + 1 < D.length; j++) {
    let i = 0;
    while (i + 1 < S.length) {
      const k = kind(i, j);
      if (!k || !kinds.includes(k)) { i++; continue; }
      let e = i;
      while (e + 1 < S.length - 1 && kind(e + 1, j) === k) e++;
      rows.push({ kind: k, s0: S[i], s1: S[e + 1], d0: D[j], d1: D[j + 1] });
      i = e + 1;
    }
  }
  const out = [];
  for (const r of rows) {
    const prev = out.find((o) => o.kind === r.kind && Math.abs(o.s0 - r.s0) < 1e-6 && Math.abs(o.s1 - r.s1) < 1e-6 && Math.abs(o.d1 - r.d0) < 1e-6);
    if (prev) prev.d1 = r.d1;
    else out.push({ ...r });
  }
  return out;
}

// ---------- Outside ----------
// The porch under the drum (floor at the plinth) and the red stone steps up to it.
export function porchRing() {
  const { s0, s1 } = drumEnds();
  return rectRing(s0, s1, 0, DMS.front);
}
export function stepRings() {
  const { s0, s1 } = drumEnds();
  const { n, rise, run, wide } = DMS.steps;
  const out = [];
  for (let k = 0; k < n; k++) {
    const d0 = -(n - k) * run;
    out.push({ ring: rectRing(s0 - wide, s1 + wide, d0, k === n - 1 ? 0 : d0 + run), y: rise * (k + 1) });
  }
  return out;
}

// Paved forecourt in front of the west face, cut back at its north end where the ring road
// (way/1071837623) bends round the corner; a path from it to the ring road towards Gate 4.
export const FORE = 12;
export function forecourtRing() {
  return [[-1.5, 0], [33.5, 0], [33.5, -FORE], [3.5, -FORE], [0.5, -6]];
}
export function pathRing() {
  // the ring road's near edge (way/1071837622 from (9.2, -26.8) to (15.7, -34.9), 4 m wide)
  return [[13.3, -FORE], [16.3, -FORE], [16.3, -32.3], [13.3, -28.6]];
}
export function planterRings() {
  const { s0, s1 } = drumEnds();
  const w = DMS.steps.wide;
  return [rectRing(0.6, s0 - w - 0.6, -1.5, -0.3), rectRing(s1 + w + 0.6, DMS.width - 0.6, -1.5, -0.3)];
}
// Benches (photo: red benches in front of the podium), each { s, d } facing the building.
export const BENCHES = [1.6, 4.4, 7.2, 22.6, 25.4, 28.2].map((s) => ({ s, d: -6.2 }));
export const LAMPS = [{ s: 9.0, d: -4.2, heads: 4 }, { s: 20.6, d: -4.2, heads: 1 }, { s: 13.0, d: -20, heads: 1 }, { s: 16.6, d: -26, heads: 1 }];

export function dmsMapShapes() {
  const W = ringWorld;
  return [
    { type: 'paved', polygon: W(forecourtRing()) },
    { type: 'paved', polygon: W(pathRing()) },
    { type: 'paved', polygon: W(porchRing()) },
    ...stepRings().map((st) => ({ type: 'paved', polygon: W(st.ring) })),
    ...planterRings().map((r) => ({ type: 'planter', polygon: W(r) })),
  ];
}

// Jump stands: like the photo (from the forecourt's left, the left wing, the drum and the right
// wing in view; the player stands in front of the podium's left part, not the entrance), and
// close to the steps.
export function dmsSpots() {
  return {
    main: { stand: toWorld(3.5, -24), look: toWorld(9.5, 2) }, // the player hides the podium's left part
    entrance: { stand: toWorld(DMS.drum.s, -10.5), look: toWorld(DMS.drum.s, 3) },
  };
}
