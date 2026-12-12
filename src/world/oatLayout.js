// Layout of the open-air theatre (OAT) by the Student Activity Centre: OSM way/1385723579
// (amenity=theatre, theatre:type=open_air, noname=yes), south-west of the SAC's hall. No photo.
// What OSM's outline says: its west and south sides are one circular arc (radius 50.6 m round
// (-700.53, -14.72), the six points within 0.2 m), its two straight sides close in on that
// centre, and the ragged east part sits round the centre: so the stage is at the centre, the
// seats rise in a fan to the arc, and the stage building fills the ragged part. A footpath (OSM
// way/1097566822) from SAC Road ends at the arc near the north corner: a stair goes up the
// outside of the back wall there. The drop-off loop (way/1097566820) is right behind the stage
// building: a paved yard links them.
// Web: the DMS student life page says the SAC's amphitheatre "can accommodate 3,500 persons",
// "with a magnificent stage and attached green rooms" (dms.iitd.ac.in/student-life), and that the
// SAC, "with a moat on one side and a high stone-wall on the other", recalls "an ancient fort":
// so the walls are stone. Other pages give 6,000 or 8,000 (secondary sources). The seats built
// here hold about 3,500 (0.45 m² each).
// TODO (owner to verify): everything is a guess from the outline: the heights (seats 0.3 m x
// 1.08 m, 29 rows up to 8.7 m), the aisles, the stone walls, the stage (1.2 m) and its side
// steps, the stage building (6.5 m, a 10.5 m backdrop, doors, windows), the light truss, the
// floodlight masts, the stair up the back, the entries beside the stage, the paving.
// Pure geometry, shared by overrides.js (maps, the stage building) and oat.js (3D); no three.js.
//
// Frame: (u, v) round the centre: u = metres along the axis towards the seats (bearing 241°,
// west-south-west), v = metres across, + towards the north side. Polar: r and φ (degrees, 0 on
// the axis, + towards the north side). Data axes: x = east (m), z = south (m).

const OUTLINE = [
  [-716.39, 33.28], [-729.09, 27.26], [-738.36, 18.95], [-744.74, 9.56], [-749.21, -0.57],
  [-751.09, -11.74], [-750.75, -26.46], [-723.34, -24.2], [-723.81, -20.18], [-719.54, -19.84],
  [-718.82, -26.67], [-716.81, -30.01], [-712.83, -29.76], [-711.03, -26.37], [-706.96, -26.46],
  [-706.93, -22.92], [-701.03, -23.2], [-696.09, -20.94], [-693.92, -14.08], [-695.33, -9.6],
  [-688.81, -5.73], [-687.22, -0.91], [-689.09, 3.52], [-694.18, 5.21], [-700.88, 3.68],
];

const C = [-700.53, -14.72];
const AX = (151 * Math.PI) / 180; // the axis' direction in the x/z plane (the side lines' bisector)
const A = [Math.cos(AX), Math.sin(AX)]; // towards the seats
const V = [-A[1], A[0]]; // towards the north side
const D2R = Math.PI / 180;

export const OAT = {
  id: 'way/1385723579',
  stageId: 'custom/oat-stage',
  outline: OUTLINE,
  C,
  R: 50.6, // the back wall's outer face (OSM's arc)
  wall: 0.45, // stone walls' thickness
  parapet: 1.0,
  tier: { r0: 17, tread: 1.08, rise: 0.3, n: 29 }, // the last row is the walkway along the top
  aisles: [-35, -14, 14, 35], // φ of the aisles' middles
  aisleW: 1.2,
  stage: { back: 4.0, front: 13, half: 10, h: 1.2, steps: { u0: 4.6, u1: 7.6, w: 0.5 } },
  house: { low: 6.5, high: 10.5, highHalf: 12, towerBack: 0.5, base: 0.9 }, // the stage building
  truss: { u: 9.3, v: 11.7, h: 9.4, size: 0.42 },
  // the stair up the back: from φ0 (bottom, near the footpath's end) towards the axis
  stair: { phi0: 36.0, r0: 50.6, r1: 53.0, step: 0.3, rise: 0.15, flight: 29, landing: 1.5, top: 2.2, parapet: 0.3 },
  masts: 15.5,
};

// Frame helpers
export const toUV = (x, z) => [(x - C[0]) * A[0] + (z - C[1]) * A[1], (x - C[0]) * V[0] + (z - C[1]) * V[1]];
export const fromUV = (u, v) => [C[0] + A[0] * u + V[0] * v, C[1] + A[1] * u + V[1] * v];
export const polar = (r, phi) => fromUV(r * Math.cos(phi * D2R), r * Math.sin(phi * D2R));
export const rOf = (x, z) => Math.hypot(x - C[0], z - C[1]);
export const phiOf = (x, z) => { const [u, v] = toUV(x, z); return Math.atan2(v, u) / D2R; };
export const AXIS = { A, V, deg: 151 };

// The side walls' faces as lines in (u, v): the outer faces run through OSM's points (north
// side: points 7 and 6, south side: points 24 and 0), the inner faces 0.45 m in.
function sideLine(p, q, inset) {
  const [pu, pv] = toUV(...p), [qu, qv] = toUV(...q);
  const l = Math.hypot(qu - pu, qv - pv), d = [(qu - pu) / l, (qv - pv) / l];
  let n = [-d[1], d[0]];
  if (n[0] * -pu + n[1] * -pv < 0) n = [-n[0], -n[1]]; // towards the centre (the axis side)
  return { p: [pu + n[0] * inset, pv + n[1] * inset], d };
}
const LINES = {
  north: { out: sideLine(OUTLINE[7], OUTLINE[6], 0), in: sideLine(OUTLINE[7], OUTLINE[6], OAT.wall) },
  south: { out: sideLine(OUTLINE[24], OUTLINE[0], 0), in: sideLine(OUTLINE[24], OUTLINE[0], OAT.wall) },
};
// Where a side line crosses the circle of radius r (the crossing towards the back), as φ.
export function sideAt(side, face, r) {
  const L = LINES[side][face];
  const b = L.p[0] * L.d[0] + L.p[1] * L.d[1];
  const c = L.p[0] * L.p[0] + L.p[1] * L.p[1] - r * r;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  const u = L.p[0] + L.d[0] * t, v = L.p[1] + L.d[1] * t;
  return Math.atan2(v, u) / D2R;
}
// A point on a side line at radius r, in world.
export const sidePoint = (side, face, r) => polar(r, sideAt(side, face, r));

// Rows: row k from rows(k).r0 to .r1, top at .y (the last one reaches the back wall).
export const rIn = () => OAT.R - OAT.wall; // the back wall's inner face
export function row(k) {
  const t = OAT.tier;
  return { r0: t.r0 + k * t.tread, r1: k === t.n - 1 ? rIn() : t.r0 + (k + 1) * t.tread, y: (k + 1) * t.rise };
}
export const topY = () => OAT.tier.n * OAT.tier.rise; // 8.7
// The seats' height at radius r ignoring the steps (for the side walls' sloping tops).
export const rakeY = (r) => Math.min(topY(), OAT.tier.rise * (1 + Math.max(0, r - OAT.tier.r0) / OAT.tier.tread));
// Is φ (at radius r) in an aisle?
export const inAisle = (r, phi) => OAT.aisles.some((a) => Math.abs((phi - a) * D2R * r) < OAT.aisleW / 2);
// Aisle edges as φ at radius r: [[φ0, φ1], ...]
export const aisleSpans = (r) => OAT.aisles.map((a) => { const h = (OAT.aisleW / 2 / r) / D2R; return [a - h, a + h]; });

// Height of the seats at (x, z): rows, and half steps in the aisles.
export function seatHeight(x, z) {
  const t = OAT.tier, r = rOf(x, z);
  if (r < t.r0) return 0;
  const k = Math.min(t.n - 1, Math.floor((r - t.r0) / t.tread));
  if (k < t.n - 1 && inAisle(r, phiOf(x, z))) {
    const j = Math.floor((r - t.r0) / (t.tread / 2));
    return (j + 1) * (t.rise / 2);
  }
  return (k + 1) * t.rise;
}

// The seats' outline: row 0's front edge, the north inner face, the back wall, the south one.
export function seatRing(n = 48) {
  const r0 = OAT.tier.r0, r1 = rIn();
  const out = [];
  const a0 = sideAt('south', 'in', r0), a1 = sideAt('north', 'in', r0);
  for (let i = 0; i <= n; i++) out.push(polar(r0, a0 + ((a1 - a0) * i) / n));
  const b1 = sideAt('north', 'in', r1), b0 = sideAt('south', 'in', r1);
  for (let i = 0; i <= n; i++) out.push(polar(r1, b1 + ((b0 - b1) * i) / n));
  return out;
}

// The stage building: OSM's points 12 to 23, the two ends moved onto the front wall (u = 4).
export function housePolygon() {
  const pts = OUTLINE.slice(12, 24).map(([x, z]) => toUV(x, z));
  pts[0] = [OAT.stage.back, pts[0][1]];
  pts[pts.length - 1] = [OAT.stage.back, pts[pts.length - 1][1]];
  return pts.map(([u, v]) => fromUV(u, v));
}
export const houseFrontV = () => { const h = housePolygon().map(([x, z]) => toUV(x, z)); return [h[h.length - 1][1], h[0][1]]; }; // [south, north]

// The stage: |v| <= half, from the building's front to an arc of radius `front`.
export function stageRing(n = 20) {
  const s = OAT.stage, out = [fromUV(s.back, -s.half)];
  const a = Math.asin(s.half / s.front) / D2R;
  for (let i = 0; i <= n; i++) out.push(polar(s.front, -a + (2 * a * i) / n));
  out.push(fromUV(s.back, s.half));
  return out;
}
// The side steps up to the stage: three treads each side, outermost lowest.
export function stageSteps() {
  const s = OAT.stage, st = s.steps, out = [];
  for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
    const v0 = sg * (s.half + i * st.w), v1 = sg * (s.half + (i + 1) * st.w);
    out.push({ ring: [fromUV(st.u0, v0), fromUV(st.u1, v0), fromUV(st.u1, v1), fromUV(st.u0, v1)], y: s.h - (i + 1) * (s.h / 4), side: sg });
  }
  return out;
}

// The orchestra (the flat floor between the stage building and the first row).
export function orchestraRing(n = 40) {
  const [vs, vn] = houseFrontV();
  const r0 = OAT.tier.r0;
  const out = [fromUV(OAT.stage.back, vs), fromUV(OAT.stage.back, vn)];
  const a1 = sideAt('north', 'out', r0), a0 = sideAt('south', 'out', r0);
  for (let i = 0; i <= n; i++) out.push(polar(r0, a1 + ((a0 - a1) * i) / n));
  return out;
}

// The stair up the outside of the back wall: s = metres from its bottom along the middle.
export function stairInfo() {
  const st = OAT.stair, rm = (st.r0 + st.r1) / 2;
  const fl = st.flight * st.step; // one flight's length
  const len = 2 * fl + st.landing + st.top;
  const phiAt = (s) => st.phi0 - (s / rm) / D2R;
  const yAt = (s) => {
    if (s < 0) return 0;
    if (s < fl) return (Math.floor(s / st.step) + 1) * st.rise;
    if (s < fl + st.landing) return st.flight * st.rise;
    if (s < 2 * fl + st.landing) return st.flight * st.rise + (Math.floor((s - fl - st.landing) / st.step) + 1) * st.rise;
    return 2 * st.flight * st.rise;
  };
  const sOf = (x, z) => ((st.phi0 - phiOf(x, z)) * D2R) * rm;
  return { rm, fl, len, phiAt, yAt, sOf, phiTop: phiAt(len), phiLandTop: phiAt(2 * fl + st.landing) };
}
export function stairRing(n = 40) {
  const st = OAT.stair, S = stairInfo(), out = [];
  for (let i = 0; i <= n; i++) out.push(polar(st.r1 - st.parapet, S.phiAt((S.len * i) / n)));
  for (let i = n; i >= 0; i--) out.push(polar(st.r0, S.phiAt((S.len * i) / n)));
  return out;
}
// The opening in the back wall's parapet at the top of the stair (φ range) and its floor.
export function stairOpening() {
  const S = stairInfo(), st = OAT.stair;
  const p0 = S.phiAt(2 * S.fl + st.landing + 0.2), p1 = S.phiAt(S.len - 0.2);
  const ring = [];
  for (let i = 0; i <= 6; i++) ring.push(polar(OAT.R + 0.02, p0 + ((p1 - p0) * i) / 6));
  for (let i = 6; i >= 0; i--) ring.push(polar(rIn() - 0.3, p0 + ((p1 - p0) * i) / 6));
  return { phi: [Math.min(p0, p1), Math.max(p0, p1)], ring };
}

// Paths: north entry (beside the stage building) round the north side wall to the footpath,
// south entry to the service road, and the yard between the stage building and the loop.
const band = (pts, w) => { // a polyline widened into a ring
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    L.push([p[0] + nx * w / 2, p[1] + nz * w / 2]);
    R.push([p[0] - nx * w / 2, p[1] - nz * w / 2]);
  });
  return [...L, ...R.reverse()];
};
export function oatPaths() {
  const [vs, vn] = houseFrontV();
  const r0 = OAT.tier.r0;
  // north: from the gap between the building and the north wall, out and along the wall
  const nGap = (() => { const a = fromUV(OAT.stage.back + 1.5, vn - 0.5), b = sidePoint('north', 'out', r0); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })();
  const nOut = (r) => { const [u, v] = toUV(...sidePoint('north', 'out', r)); const L = LINES.north.out; let n = [-L.d[1], L.d[0]]; if (n[0] * -u + n[1] * -v > 0) n = [-n[0], -n[1]]; return fromUV(u + n[0] * 2.2, v + n[1] * 2.2); };
  const north = [nGap, nOut(20), nOut(OAT.R + 1.5), [-756.0, -23.5]];
  // south: from its gap, out and along the south wall a little, then to the service road
  const sGap = (() => { const a = fromUV(OAT.stage.back + 1.5, vs + 0.5), b = sidePoint('south', 'out', r0); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })();
  const south = [sGap, [-694.5, 9.5], [-678.0, 9.0], [-662.5, 7.0]];
  // yard: behind the stage building, out to the loop's west side
  const yard = [[-697.6, -22.6], [-693.0, -26.5], [-683.6, -27.5], [-683.0, -19.5], [-689.6, -6.2], [-693.2, -9.0], [-692.0, -14.6]];
  return { north: band(north, 2.4), south: band(south, 2.4), yard };
}

// Shapes for the maps: the outline (concrete, the seats), the orchestra and the paths (paved).
export function oatMapShapes() {
  const P = oatPaths();
  return [
    { id: OAT.id, type: 'concrete', polygon: OUTLINE },
    { type: 'paved', polygon: orchestraRing() },
    { type: 'paved', polygon: P.north },
    { type: 'paved', polygon: P.south },
    { type: 'paved', polygon: P.yard },
    { type: 'concrete', polygon: stairRing() },
  ];
}

// Jump spots: on the seats on the axis looking at the stage; on the stage looking at the seats.
export function oatSpots() {
  return {
    seatStand: polar(31.6, 0), seatLook: polar(8, 0),
    stageStand: polar(11.2, 0), stageLook: polar(40, 0),
  };
}
