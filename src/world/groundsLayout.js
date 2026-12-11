// Layout of the sports grounds (owner, 11 Dec 2026 evening: a good fence round every ground,
// with gates, and inside each one whatever makes it look real). Pure geometry, shared by
// overrides.js (ground shapes and fence lines for the maps) and the 3D files
// (sportsGrounds.js, cricketGround.js, footballGround.js, athleticGround.js, courts.js).
//
// Which ground is which sport comes from the OSM `sport` tags (fetched 11 Dec 2026):
// - Cricket Ground: way/358705664 (sport=cricket, grass), a round ground about 160 m across.
// - Football Ground: way/358705665 (sport=soccer, grass), a 129 m x 77 m rectangle.
// - Athletic Ground: way/358765528 (leisure=track) round Hockey Ground way/172078609
//   (sport=field_hockey, grass).
// - Lawn Tennis Ground: 8 courts (sport=tennis, lit=yes): 4 "Synthetic_courts" (hard courts)
//   and 4 "dirt" (clay courts). Seven were merged into one ground before (overrides.js
//   MERGED_GROUNDS); the eighth, way/358699047 at the west end of the row, joins them now.
// - Volleyball Ground: 3 courts (sport=volleyball, surface=sand).
// - Basketball: two courts side by side east of the Football Ground (way/358755254 and
//   way/1304043916), one west of the Cricket Ground (way/172078603), and two small concrete
//   courts in Jwalamukhi's courtyards (way/1385707527, way/1385707528; hoops=2).
// Court and field sizes are the standard ones (cricket pitch 20.12 m, football 100 x 64 m,
// hockey 91.4 x 55 m, 400 m track lanes 1.22 m, tennis 23.77 x 10.97 m, volleyball 9 x 18 m,
// basketball 28 x 15 m), laid on the OSM shapes.
// TODO (owner to verify): everything inside the grounds is a guess (fence heights and
// colours, where the gates are, the boards, the stands, nets, scoreboard, dugouts, the track's
// colour and lane count, which side the players sit on, the floodlights at the tennis courts).
//
// Data axes: x = east (m), z = south (m).

const round2 = (v) => Math.round(v * 100) / 100;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- Frames ----------
// A local frame: origin (ox, oz), turned by theta. Local +z points along the world direction
// (sin θ, cos θ), local +x along (cos θ, -sin θ): the same as shapes.js frameMatrix.
export function makeFrame(ox, oz, theta) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return {
    ox, oz, theta,
    toWorld: ([x, z]) => [ox + x * c + z * s, oz - x * s + z * c],
    toLocal: ([wx, wz]) => {
      const dx = wx - ox, dz = wz - oz;
      return [dx * c - dz * s, dx * s + dz * c];
    },
    // A local direction as a world direction
    dirWorld: ([x, z]) => [x * c + z * s, -x * s + z * c],
  };
}

// Angle (frame theta) of the long side of a four-cornered OSM shape, and its sizes.
function rectInfo(poly) {
  const e = (i) => [poly[(i + 1) % 4][0] - poly[i][0], poly[(i + 1) % 4][1] - poly[i][1]];
  const a = e(0), b = e(1);
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  let [dx, dz] = la >= lb ? a : b;
  if (dz < 0) [dx, dz] = [-dx, -dz]; // long side pointing south-ish
  const cx = poly.reduce((t, p) => t + p[0], 0) / 4, cz = poly.reduce((t, p) => t + p[1], 0) / 4;
  return { cx, cz, theta: Math.atan2(dx, dz), long: Math.max(la, lb), short: Math.min(la, lb) };
}

// Average of angles (all within a few degrees of each other)
const meanAngle = (list) => Math.atan2(list.reduce((t, a) => t + Math.sin(a), 0), list.reduce((t, a) => t + Math.cos(a), 0));

// ---------- Rings ----------
export const rectRing = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Stadium shape (a running track): straights of half-length `half` along local z, ends of
// radius r. n points per end.
export function stadiumRing(half, r, n = 24) {
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI; // south end: east -> south -> west
    pts.push([r * Math.cos(a), half + r * Math.sin(a)]);
  }
  for (let k = 0; k <= n; k++) {
    const a = Math.PI + (k / n) * Math.PI; // north end: west -> north -> east
    pts.push([r * Math.cos(a), -half + r * Math.sin(a)]);
  }
  return pts;
}

export function pointInRing(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function segDist(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}
const ringDist = (ring, p) => Math.min(...ring.map((a, i) => segDist(p, a, ring[(i + 1) % ring.length])));

// Ring moved outward by d (each corner along the mean of its two edge normals; fine for the
// gentle corners used here).
export function grow(ring, d) {
  const n = ring.length;
  const area = ring.reduce((t, p, i) => t + p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1], 0);
  const sign = area > 0 ? -1 : 1; // outward side of each edge
  const normal = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [(sign * dz) / l, (-sign * dx) / l];
  };
  return ring.map((p, i) => {
    const n1 = normal(ring[(i - 1 + n) % n], p), n2 = normal(p, ring[(i + 1) % n]);
    const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}

// Arc length along a closed ring
function ringInfo(ring) {
  const L = [0];
  for (let i = 0; i < ring.length; i++) L.push(L[i] + dist(ring[i], ring[(i + 1) % ring.length]));
  return { L, total: L[ring.length] };
}
function pointAt(ring, info, s) {
  const T = info.total;
  s = ((s % T) + T) % T;
  let i = 0;
  while (i < ring.length - 1 && info.L[i + 1] < s) i++;
  const a = ring[i], b = ring[(i + 1) % ring.length];
  const t = (s - info.L[i]) / (info.L[i + 1] - info.L[i] || 1);
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], i };
}
function locate(ring, info, p) {
  let best = { d: Infinity, s: 0 };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
    const d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
    if (d < best.d) best = { d, s: info.L[i] + t * Math.sqrt(l2) };
  }
  return best.s;
}
// Points of the ring from arc length s0 forward to s1 (s1 > s0, may go past the start)
function slice(ring, info, s0, s1) {
  const out = [pointAt(ring, info, s0).p];
  const T = info.total;
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < ring.length; i++) {
      const s = info.L[i] + lap * T;
      if (s > s0 + 1e-6 && s < s1 - 1e-6) out.push(ring[i]);
    }
  }
  out.push(pointAt(ring, info, s1).p);
  return out;
}

// A fence along a closed ring (world points) with gate openings.
// gates: [{ at: [x, z] near the ring, width, board?: { en, hi } }].
// Returns { ring, runs: open polylines of fence, gates: [{ ..., a, b, mid, dir, out }] }:
// a and b are the ends of the opening, dir the unit direction a -> b, out the outward normal.
export function fenceOf(ring, gates = [], style = 'ground') {
  ring = ring.map(([x, z]) => [round2(x), round2(z)]);
  const info = ringInfo(ring);
  const list = gates
    .map((g) => {
      const s = locate(ring, info, g.at);
      const a = pointAt(ring, info, s - g.width / 2).p, b = pointAt(ring, info, s + g.width / 2).p;
      const mid = pointAt(ring, info, s).p;
      const l = dist(a, b) || 1;
      const dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      let out = [dir[1], -dir[0]];
      if (pointInRing(ring, mid[0] + out[0] * 0.5, mid[1] + out[1] * 0.5)) out = [-out[0], -out[1]];
      return { ...g, s, a, b, mid, dir, out };
    })
    .sort((m, n) => m.s - n.s);
  let runs;
  if (!list.length) runs = [[...ring, ring[0]]];
  else {
    runs = list.map((g, k) => {
      const next = list[(k + 1) % list.length];
      let s1 = next.s - next.width / 2;
      const s0 = g.s + g.width / 2;
      if (s1 <= s0) s1 += info.total;
      return slice(ring, info, s0, s1);
    });
  }
  return { ring, runs, gates: list, style };
}

// ---------- The grounds ----------
const ROAD_WIDTHS = { tertiary: 8, residential: 6, service: 4, footway: 2, path: 1.5 };
const roadHalf = (r) => (r.widths ? Math.max(...r.widths) : r.width || ROAD_WIDTHS[r.type] || 4) / 2;

// Bearing (degrees, 0 = north, 90 = east) -> unit direction in x/z
export const bearing = (deg) => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)];

// Distance from p along dir to the first edge of ring
function rayToRing(p, dir, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const den = dir[0] * ez - dir[1] * ex;
    if (Math.abs(den) < 1e-12) continue;
    const wx = a[0] - p[0], wz = a[1] - p[1];
    const t = (wx * ez - wz * ex) / den, u = (wx * dir[1] - wz * dir[0]) / den;
    if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}

export const CRICKET = {
  id: 'way/358705664',
  centre: [-357, 84], // pitch centre: 3 m west of the OSM shape's middle, clear of the path on its east
  theta: 0, // pitch runs north-south
  ropeMax: 65, // boundary rope radius at most (m)
  pitch: { length: 20.12, width: 3.05 },
};

// Cricket: the fence follows the OSM shape 1 m inside it, but stays clear of the footpaths
// along its north and east sides and of the Mittal Sports Complex at its south-east corner.
function cricketLayout(data, poly) {
  const C = CRICKET.centre;
  const near = (p) => dist(p, C) < 125;
  const segs = [];
  for (const r of data.roads) {
    if (r.hidden || !r.points.some(near)) continue;
    for (let i = 0; i < r.points.length - 1; i++) segs.push({ a: r.points[i], b: r.points[i + 1], half: roadHalf(r) });
  }
  const blocks = data.buildings.filter((b) => !b.minHeight && b.polygon.some(near)).map((b) => b.polygon);
  const N = 144;
  const raw = [];
  for (let k = 0; k < N; k++) {
    const dir = bearing((k / N) * 360);
    const edge = rayToRing(C, dir, poly) - 1;
    let r = 45;
    for (; r < edge; r += 0.25) {
      const p = [C[0] + dir[0] * r, C[1] + dir[1] * r];
      if (segs.some((s) => segDist(p, s.a, s.b) < s.half + 1.4)) break;
      if (blocks.some((b) => pointInRing(b, p[0], p[1]) || ringDist(b, p) < 1.2)) break;
    }
    raw.push(Math.min(r - 0.25, edge));
  }
  // Smooth without going past any limit: the smallest within ±3 rays, then the mean of those.
  const at = (arr, k) => arr[((k % N) + N) % N];
  const lo = raw.map((_, k) => Math.min(...[-3, -2, -1, 0, 1, 2, 3].map((d) => at(raw, k + d))));
  const R = lo.map((_, k) => [-3, -2, -1, 0, 1, 2, 3].reduce((t, d) => t + at(lo, k + d), 0) / 7);
  const ringAt = (extra) => R.map((r, k) => {
    const d = bearing((k / N) * 360);
    return [C[0] + d[0] * (r + extra), C[1] + d[1] * (r + extra)];
  });
  const radiusAt = (deg) => {
    const f = ((((deg % 360) + 360) % 360) / 360) * N;
    const k = Math.floor(f), t = f - k;
    return at(R, k) * (1 - t) + at(R, k + 1) * t;
  };
  const ropeR = Math.min(CRICKET.ropeMax, Math.min(...R) - 4.5);
  const gateAt = (deg) => {
    const d = bearing(deg), r = radiusAt(deg);
    return [C[0] + d[0] * r, C[1] + d[1] * r];
  };
  const fence = fenceOf(ringAt(0), [
    // Main gate towards the footpath along the Main Road (north), off the pitch's line
    { at: gateAt(22), width: 4.2, board: { en: 'CRICKET GROUND', hi: 'क्रिकेट मैदान' } },
    // Small gate on the east, at the path from the Athletic Ground
    { at: gateAt(92), width: 1.6 },
  ]);
  return { ...CRICKET, frame: makeFrame(C[0], C[1], CRICKET.theta), ropeR, radiusAt, fence, ground: ringAt(0.6) };
}

// Football: the OSM rectangle (129.4 m x 77.2 m); a 100 m x 64 m field in the middle.
export const FOOTBALL = { id: 'way/358705665', field: [64, 100] };
function footballLayout(poly) {
  // Corners: OSM points 0 (north), 1 (west), 2 (south); the 5th point is the 4th corner.
  const A = poly[0], B = poly[1], Cc = poly[2];
  const along = [B[0] - A[0], B[1] - A[1]], across = [Cc[0] - B[0], Cc[1] - B[1]];
  const hz = Math.hypot(...along) / 2, hx = Math.hypot(...across) / 2;
  const frame = makeFrame((A[0] + Cc[0]) / 2, (A[1] + Cc[1]) / 2, Math.atan2(along[0], along[1]));
  const fx = hx - 0.8, fz = hz - 0.8; // fence 0.8 m inside the OSM edge
  const W = (p) => frame.toWorld(p);
  const fence = fenceOf(rectRing(-fx, fx, -fz, fz).map(W), [
    { at: W([-18, -fz]), width: 4.2, board: { en: 'FOOTBALL GROUND', hi: 'फ़ुटबॉल मैदान' } }, // north end, towards the Main Road
    { at: W([fx, 0]), width: 1.6 }, // east side, towards the Cricket Ground
  ]);
  return { ...FOOTBALL, frame, half: [hx, hz], fenceHalf: [fx, fz], fence, ground: rectRing(-hx, hx, -hz, hz).map(W) };
}

// Athletic Ground: a 400 m-type track fitted to the OSM track (166 m x 82 m outside), six
// lanes, the hockey field in the middle; fence 8 m outside the track.
export const ATHLETIC = {
  id: 'way/358765528',
  hockeyId: 'way/172078609',
  centre: [-223.74, 151.45],
  theta: (0.5 * Math.PI) / 180, // the hockey field's direction in OSM
  half: 41.8, // half the straight
  rOut: 41.15, // outer edge of the track
  lanes: 6,
  lane: 1.22,
  fenceOut: 8,
  hockey: [55, 91.4], // width, length
};
function athleticLayout() {
  const A = ATHLETIC;
  const frame = makeFrame(A.centre[0], A.centre[1], A.theta);
  const W = (p) => frame.toWorld(p);
  const rIn = A.rOut - A.lanes * A.lane - 0.1;
  const rf = A.rOut + A.fenceOut;
  const fence = fenceOf(stadiumRing(A.half, rf, 24).map(W), [
    { at: W([0, -A.half - rf]), width: 4.2, board: { en: 'ATHLETIC GROUND', hi: 'एथलेटिक मैदान' } }, // north end, by the Main Road
    { at: W([-rf, -30]), width: 1.6 }, // west side, towards the Cricket Ground
  ]);
  return {
    ...A, frame, rIn, fence,
    ground: stadiumRing(A.half, rf + 0.5, 24).map(W),
    track: stadiumRing(A.half, A.rOut, 24).map(W),
    infield: stadiumRing(A.half, rIn, 24).map(W),
    hockeyGround: rectRing(-A.hockey[0] / 2 - 3, A.hockey[0] / 2 + 3, -A.hockey[1] / 2 - 4, A.hockey[1] / 2 + 4).map(W),
  };
}

// Tennis: court with its run-off (6.40 m behind the baselines, 3.66 m at the sides).
export const TENNIS = { length: 23.77, width: 10.97, back: 6.4, side: 3.66 };
const TENNIS_HARD = ['way/358699047', 'way/1304043917', 'way/1304043918', 'way/1304043919'];
const TENNIS_CLAY = ['way/358699048', 'way/1304043920', 'way/1304043921', 'way/1304043922'];
function tennisLayout(osm) {
  const groups = [];
  for (const [ids, surface] of [[TENNIS_HARD, 'hard'], [TENNIS_CLAY, 'clay']]) {
    const infos = ids.map((id) => osm(id)).filter(Boolean).map(rectInfo);
    if (!infos.length) continue;
    const cx = infos.reduce((t, c) => t + c.cx, 0) / infos.length, cz = infos.reduce((t, c) => t + c.cz, 0) / infos.length;
    const frame = makeFrame(cx, cz, meanAngle(infos.map((c) => c.theta)));
    const courts = infos.map((c) => {
      const [x, z] = frame.toLocal([c.cx, c.cz]);
      return { x, z, surface };
    });
    // Rows of courts (same z within 5 m), each with one fenced rectangle
    const rows = [];
    for (const c of [...courts].sort((a, b) => a.z - b.z)) {
      const row = rows.find((r) => Math.abs(r.z - c.z) < 5);
      if (row) row.courts.push(c);
      else rows.push({ z: c.z, courts: [c] });
    }
    const hz = TENNIS.length / 2 + TENNIS.back, hx = TENNIS.width / 2 + TENNIS.side;
    const rects = rows.map((r) => ({
      x0: Math.min(...r.courts.map((c) => c.x)) - hx, x1: Math.max(...r.courts.map((c) => c.x)) + hx,
      z0: r.z - hz, z1: r.z + hz,
    }));
    let ring;
    if (rects.length === 1) {
      const r = rects[0];
      ring = rectRing(r.x0, r.x1, r.z0, r.z1);
    } else {
      // Two rows one behind the other: one stepped fence round both (they share a side)
      const [r1, r2] = rects;
      const zm = (r1.z1 + r2.z0) / 2;
      ring = [[r1.x0, r1.z0], [r1.x1, r1.z0], [r1.x1, zm], [r2.x1, zm], [r2.x1, r2.z1], [r2.x0, r2.z1], [r2.x0, zm], [r1.x0, zm]];
    }
    const W = (p) => frame.toWorld(p);
    const gates = [];
    if (surface === 'hard') {
      const r = rects[0];
      gates.push({ at: W([r.x1 - 2.2, r.z1]), width: 1.4, board: { en: 'LAWN TENNIS', hi: 'लॉन टेनिस' } });
    } else {
      const r = rects[rects.length - 1];
      gates.push({ at: W([r.x0, r.z0 + 2.5]), width: 1.4 });
    }
    const fence = fenceOf(ring.map(W), gates, 'tennis');
    fence.frame = frame; // windscreens go on the sides across the courts' ends
    groups.push({ surface, frame, courts, rects, fence, local: ring });
  }
  return { groups };
}

// Volleyball: sand pits 14 m x 24 m (court 9 x 18, free zone 2.5 m at the sides, 3 m at the
// ends), one fence round all three.
export const VOLLEYBALL = { court: [9, 18], pit: [14, 24], ids: ['way/358699049', 'way/1304043923', 'way/1304043924'] };
function volleyballLayout(osm) {
  const infos = VOLLEYBALL.ids.map(osm).filter(Boolean).map(rectInfo);
  if (!infos.length) return null;
  const cx = infos.reduce((t, c) => t + c.cx, 0) / infos.length, cz = infos.reduce((t, c) => t + c.cz, 0) / infos.length;
  const frame = makeFrame(cx, cz, meanAngle(infos.map((c) => c.theta)));
  const courts = infos.map((c) => {
    const [x, z] = frame.toLocal([c.cx, c.cz]);
    return { x, z };
  });
  const [pw, pl] = VOLLEYBALL.pit;
  const x0 = Math.min(...courts.map((c) => c.x)) - pw / 2 - 1.5, x1 = Math.max(...courts.map((c) => c.x)) + pw / 2 + 1.5;
  const z0 = Math.min(...courts.map((c) => c.z)) - pl / 2 - 1.5, z1 = Math.max(...courts.map((c) => c.z)) + pl / 2 + 1.5;
  const W = (p) => frame.toWorld(p);
  // The courts' long sides run north-south; the east side faces M. Visvesvaraya Marg.
  const east = frame.dirWorld([1, 0])[0] > 0 ? x1 : x0;
  const fence = fenceOf(rectRing(x0, x1, z0, z1).map(W), [
    { at: W([east, (z0 + z1) / 2]), width: 1.6, board: { en: 'VOLLEYBALL', hi: 'वॉलीबॉल' } },
  ], 'court');
  return { ...VOLLEYBALL, frame, courts, box: [x0, x1, z0, z1], fence, ground: rectRing(x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5).map(W) };
}

// Basketball: courts on concrete pads, painted lines and hoops at both ends.
export const BASKETBALL = { court: [15, 28] };
function basketballLayout(osm) {
  const out = [];
  // Two courts side by side (two OSM pads touching): laid out again as two full courts.
  const twin = ['way/358755254', 'way/1304043916'].map(osm);
  if (twin.every(Boolean)) {
    const infos = twin.map(rectInfo);
    const theta = meanAngle(infos.map((c) => c.theta));
    const all = twin.flat();
    const c0 = [all.reduce((t, p) => t + p[0], 0) / all.length, all.reduce((t, p) => t + p[1], 0) / all.length];
    let frame = makeFrame(c0[0], c0[1], theta);
    const loc = all.map((p) => frame.toLocal(p));
    const mx = (Math.min(...loc.map((p) => p[0])) + Math.max(...loc.map((p) => p[0]))) / 2;
    const mz = (Math.min(...loc.map((p) => p[1])) + Math.max(...loc.map((p) => p[1]))) / 2;
    frame = makeFrame(...frame.toWorld([mx, mz]), theta);
    const hx = 16.8, hz = 16.6; // two 15 m courts with 1.2 m round them and between
    const W = (p) => frame.toWorld(p);
    out.push({
      id: 'custom/basketball-courts', name: 'Basketball Courts', from: ['way/358755254', 'way/1304043916'],
      frame, pad: [hx, hz], paint: true,
      courts: [{ x: -8.1, z: 0, w: 15, l: 28 }, { x: 8.1, z: 0, w: 15, l: 28 }],
      fence: fenceOf(rectRing(-hx, hx, -hz, hz).map(W), [{ at: W([0, -hz]), width: 1.4, board: { en: 'BASKETBALL', hi: 'बास्केटबॉल' } }], 'court'),
      ground: rectRing(-hx - 0.4, hx + 0.4, -hz - 0.4, hz + 0.4).map(W),
    });
  }
  // One court west of the Cricket Ground
  const one = osm('way/172078603');
  if (one) {
    const c = rectInfo(one);
    const frame = makeFrame(c.cx, c.cz, c.theta);
    const hx = c.short / 2, hz = c.long / 2;
    const W = (p) => frame.toWorld(p);
    out.push({
      id: 'custom/basketball-court', name: 'Basketball Court', from: ['way/172078603'],
      frame, pad: [hx, hz], paint: false,
      courts: [{ x: 0, z: 0, w: Math.min(15, c.short - 2.2), l: Math.min(28, c.long - 1.8) }],
      fence: fenceOf(rectRing(-hx - 0.6, hx + 0.6, -hz - 0.6, hz + 0.6).map(W), [{ at: W([-(hx - 2), -hz - 0.6]), width: 1.4 }], 'court'), // off the hoop's line
      ground: rectRing(-hx - 1, hx + 1, -hz - 1, hz + 1).map(W),
    });
  }
  // Small concrete courts in Jwalamukhi's courtyards: walls all round already, no fence.
  for (const id of ['way/1385707527', 'way/1385707528']) {
    const p = osm(id);
    if (!p) continue;
    const c = rectInfo(p);
    out.push({
      id, name: null, from: [id], frame: makeFrame(c.cx, c.cz, c.theta), pad: [c.short / 2, c.long / 2], paint: false, small: true,
      courts: [{ x: 0, z: 0, w: c.short - 1.2, l: c.long - 1.4 }],
      fence: null,
      ground: p.map((q) => [...q]),
    });
  }
  return out;
}

// Everything above, from the data after the other overrides. Also gives the shapes for the
// maps: the grounds' new outlines, the surfaces inside them and the fence lines.
export function sportsLayout(data) {
  const byId = new Map((data.grounds || []).map((g) => [g.id, g]));
  // The tennis and volleyball courts were merged into one ground each before this runs; their
  // OSM shapes are kept on the side (overrides.js data.mergedFrom).
  const osm = (id) => byId.get(id)?.polygon || data.mergedFrom?.[id] || null;
  const L = {};
  if (osm(CRICKET.id)) L.cricket = cricketLayout(data, osm(CRICKET.id));
  if (osm(FOOTBALL.id)) L.football = footballLayout(osm(FOOTBALL.id));
  if (osm(ATHLETIC.id)) L.athletic = athleticLayout();
  L.tennis = tennisLayout(osm);
  L.volleyball = volleyballLayout(osm);
  L.basketball = basketballLayout(osm);
  return L;
}

// Ground shapes for the maps and the ground names, in drawing order (big ground first, then
// what lies on it). type: one of the map's ground types (mapDraw.js).
export function sportsShapes(L) {
  const shapes = [];
  const add = (polygon, type, extra = {}) => shapes.push({ polygon: polygon.map(([x, z]) => [round2(x), round2(z)]), type, ...extra });
  if (L.cricket) {
    const C = L.cricket;
    const sq = [[-12, -15], [12, -15], [12, 15], [-12, 15]].map(C.frame.toWorld);
    add(sq, 'turf-square');
    const p = C.pitch;
    add(rectRing(-p.width / 2, p.width / 2, -p.length / 2 - 1.3, p.length / 2 + 1.3).map(C.frame.toWorld), 'cricket-pitch');
  }
  if (L.football) { /* the grass field is the ground itself */ }
  if (L.athletic) {
    add(L.athletic.track, 'running-track');
    add(L.athletic.infield, 'turf');
  }
  for (const g of L.tennis?.groups || []) {
    for (const r of g.rects) add(rectRing(r.x0 + 0.3, r.x1 - 0.3, r.z0 + 0.3, r.z1 - 0.3).map(g.frame.toWorld), g.surface === 'hard' ? 'court-surround' : 'court-clay');
    if (g.surface === 'hard') {
      for (const c of g.courts) add(rectRing(c.x - TENNIS.width / 2 - 0.5, c.x + TENNIS.width / 2 + 0.5, c.z - TENNIS.length / 2 - 0.5, c.z + TENNIS.length / 2 + 0.5).map(g.frame.toWorld), 'court-hard');
    }
  }
  if (L.volleyball) {
    const V = L.volleyball;
    for (const c of V.courts) add(rectRing(c.x - V.pit[0] / 2, c.x + V.pit[0] / 2, c.z - V.pit[1] / 2, c.z + V.pit[1] / 2).map(V.frame.toWorld), 'sand');
  }
  for (const b of L.basketball || []) {
    add(rectRing(-b.pad[0], b.pad[0], -b.pad[1], b.pad[1]).map(b.frame.toWorld), 'concrete');
    if (b.paint) for (const c of b.courts) add(rectRing(c.x - c.w / 2, c.x + c.w / 2, c.z - c.l / 2, c.z + c.l / 2).map(b.frame.toWorld), 'court-paint');
  }
  return shapes;
}

// Lawn Tennis Ground's outline: both fenced groups and the strip between them, 1 m out.
export function tennisOutline(L) {
  const [A, B] = L.tennis?.groups || [];
  if (!A) return null;
  if (!B || B.fence.ring.length !== 8) return grow(A.fence.ring, 1);
  const a = A.fence.ring, b = B.fence.ring; // a: NW, NE, SE, SW; b: the stepped ring from its NW
  return grow([a[0], a[1], b[0], b[1], b[2], b[3], b[4], b[5], b[6], a[3]], 1);
}

// All fences: { runs, gates, style } for the maps and the 3D.
export function allFences(L) {
  return [
    L.cricket?.fence, L.football?.fence, L.athletic?.fence,
    ...(L.tennis?.groups || []).map((g) => g.fence),
    L.volleyball?.fence,
    ...(L.basketball || []).map((b) => b.fence),
  ].filter(Boolean);
}
