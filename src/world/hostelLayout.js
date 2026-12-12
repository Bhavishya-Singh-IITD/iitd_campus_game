// Layout of the hostels built from the owner's photo of Jwalamukhi (11 Dec 2026). Pure
// geometry, shared by overrides.js and hostels.js (no three.js here).
//
// The photo shows Jwalamukhi's entrance front: red brick walls with cream concrete bands
// at every floor, windows in pairs with a cream pier between them and one cream sunshade
// over both, small vent windows above the sunshade, a deep flat cream canopy on a square
// column at the entrance, and a blue name board (Hindi and English) on the parapet. The
// owner asked for Aravali, Karakoram and Nilgiri to look exactly the same, with their own
// names on the board, and for every side to be built in the same style.
// - The front part (up to `low` metres in from the front face) has two storeys, like the
//   photo. The wings behind have four (OSM: building:levels=4 for Aravali, Karakoram and
//   Nilgiri), in the same style.
// - `front`: a point on the front face where the entrance canopy is centred; `board`: where
//   the name board is centred on the same face.
// TODO (owner to verify): the floor counts, which part is two storeys, where the entrance
// is, the Hindi spellings of the names not seen in a photo.
//
// Data axes: x = east (m), z = south (m).

export const PLINTH = 0.45; // ground floor level
export const FLOOR = 3.5; // floor to floor
export const LOW_FLOORS = 2; // the front part (photo)
export const HIGH_FLOORS = 4; // the wings
export const PARAPET = 1.0; // parapet top above the top floor level
export const floorLevel = (k) => PLINTH + k * FLOOR;
export const LOW_TOP = floorLevel(LOW_FLOORS) + PARAPET; // 8.45 m
export const HIGH_TOP = floorLevel(HIGH_FLOORS) + PARAPET; // 15.45 m
export const PARAPET_IN = 0.85; // the flat roof lies this far below the parapet top

// One window module (photo): two windows with a cream pier between them under one sunshade.
// period: module to module along a wall; width: the pair with its cream frame.
export const MODULE = { period: 4.7, width: 2.6, win: 0.95, pier: 0.5 };
// Heights from a floor level (m): cream band round the building at each upper floor,
// window sill (ground floor lower), window head, sunshade, vent windows over it.
export const WIN = { band: [-0.35, 0.8], sill: 0.8, sillGround: 0.6, head: 2.45, hood: [2.45, 2.65], vent: [2.72, 3.1] };
export const SHORT_WALL = 3.2; // walls shorter than this have no windows (plain brick)

// Entrance canopy and name board (photo): sizes in metres.
export const CANOPY = { width: 7.5, depth: 4.0, y0: 3.0, y1: 3.55, column: 0.55 };
export const BOARD = { width: 7.6, height: 0.95, y0: 7.32 };
export const DRIVE = { from: 3.3, width: 5 }; // paved drive along the front: starts this far out

export const HOSTELS = {
  // Jwalamukhi: the owner's ID; its front faces the road to the south (the photo's K.P.
  // Photo Shop is just across it). Entrance at the west end of the long south face.
  'way/358870960': { key: 'jwalamukhi', en: 'JWALAMUKHI', hi: 'ज्वालामुखी', front: [-820.75, -475.99], board: [-808.95, -480.13], low: 31, shopSign: true },
  // Aravali: same design. Front = the south face of its wide south block (47.8 m), towards
  // the road; the wings and the middle spine behind it have four floors.
  'way/358870961': { key: 'aravali', en: 'ARAVALI', hi: 'अरावली', front: [-881.56, -364.61], board: [-868.64, -370.0], low: 29 },
  // Karakoram: same design. Front = the south face of its south block (46.9 m), towards the
  // road from JC Bose Marg.
  'way/358870962': { key: 'karakoram', en: 'KARAKORAM', hi: 'काराकोरम', front: [-930.55, -249.1], board: [-917.35, -253.76], low: 26 },
  // Nilgiri: same design. Front = the south face of its south block (31.8 m), towards
  // Apartments Road.
  'way/358870963': { key: 'nilgiri', en: 'NILGIRI', hi: 'नीलगिरि', front: [-992.86, -136.85], board: [-981.58, -140.94], low: 29.5 },
};

// Hostels with a design file of their own (owner's photos, 11 Dec 2026), not the Jwalamukhi
// design: style = the file (kumaon.js, ...). corner = index of the outline corner where the
// entrance is. height = roof parapet (m), for the maps and for hiding OSM boxes inside.
export const STYLED = {
  'way/543282135': { style: 'kumaon', key: 'kumaon', en: 'KUMAON', hi: 'कुमाऊँ', corner: 1, height: 17.5 },
  // Shivalik: front = edge 11 (west face, at the end of the hostel road); sign = where the
  // standing SHIVALIK HOUSE sign goes, by the road's mouth on M. Visvesvaraya Marg.
  'way/358699046': { style: 'shivalik', key: 'shivalik', en: 'SHIVALIK', hi: 'शिवालिक', role: 'main', front: 11, height: 7.5, sign: [-692.0, -304.8], signFaces: [-697.6, -309.0] },
  'way/351840823': { style: 'shivalik', key: 'shivalik-west', role: 'wing', height: 14.15 },
  'way/351840825': { style: 'shivalik', key: 'shivalik-east', role: 'wing', height: 14.15 },
  'way/351840828': { style: 'shivalik', key: 'shivalik-north', role: 'wing', height: 14.15 },
  'way/351840829': { style: 'shivalik', key: 'shivalik-south', role: 'wing', height: 14.15 },
  // Himadri design (Sahyadri and Kailash too, owner): front = edge with the entrance porch.
  // Himadri = OSM's round core and four wings; the porch is on the south wing's south face.
  'way/351868273': { style: 'himadri', key: 'himadri', en: 'HIMADRI', hi: 'हिमाद्रि', role: 'main', front: 1, height: 23.85 },
  'way/351868136': { style: 'himadri', key: 'himadri-core', role: 'part', height: 23.85 },
  'way/351868215': { style: 'himadri', key: 'himadri-north', role: 'part', height: 23.85 },
  'way/351868265': { style: 'himadri', key: 'himadri-west', role: 'part', height: 23.85 },
  'way/351868277': { style: 'himadri', key: 'himadri-east', role: 'part', height: 23.85 },
  'relation/5251101': { style: 'himadri', key: 'kailash', en: 'KAILASH', hi: 'कैलाश', role: 'main', front: 11, height: 23.85 },
  'way/351814372': { style: 'himadri', key: 'sahyadri', en: 'SAHYADRI', hi: 'सह्याद्रि', role: 'main', front: 6, height: 23.85 },
  // Nalanda (owner, 12 Dec: "Kailash Himadri Sahyadri jaise design", screenshot from
  // (-931.6, -120.7) looking at the long west face): porch on edge 2 straight in front of
  // where the owner stood (at = 24.7 m from its north end), north of the small OSM block
  // (way/1256014190) that joins the middle of that face.
  'way/44408529': { style: 'himadri', key: 'nalanda', en: 'NALANDA', hi: 'नालंदा', role: 'main', front: 2, at: 24.7, height: 23.85 },
  // The unnamed OSM blocks joined to it (layer=1, mapped together): the small block on the
  // west face and the long L behind it, read as Nalanda's other parts (NBCC: built in two
  // phases, G+7). Same design, no porch. TODO (owner): verify they belong to Nalanda.
  'way/1256014190': { style: 'himadri', key: 'nalanda-link', role: 'part', height: 23.85 },
  'way/44408528': { style: 'himadri', key: 'nalanda-wing', role: 'part', height: 23.85 },
  // Girnar design (Udaigiri too, owner). [edge, s from the edge's left end seen from outside, ...]
  // Both laid out like the photo: the glass block with the board on one face, the door in
  // the inner corner on the next face, the planter and the railings along that face.
  // Girnar (owner, 11 Dec, screenshot from (-442, -290)): the entrance is in the U-shaped
  // court on the west side, open to the service road at x = -403. Glass, board and ramp on
  // the court's back wall (edge 18, facing west), the door in its south corner on the
  // court's south side (edge 17, facing north), planter and railings along edge 17.
  'way/358870959': {
    style: 'girnar', key: 'girnar', en: 'GIRNAR', height: 27.15,
    board: [18, 9.97], glass: [18, 6.77, 19.17], ramp: [18, 12.37], door: [17, 3.6],
    planter: [17, 12, 20, 6.5], rail: [17, 9.5, 24],
    court: [[18, 0, 20.24, 29.6]],
  },
  // Udaigiri (owner, 11 Dec, screenshot from (-334, -340) on the road to the north): the
  // entrance is in the court between Girnar's east block and Udaigiri, open to that road.
  // Glass, board and ramp on the north wing's west face (edge 23), the door in the inner
  // corner on the north face (edge 22), planter and railings along edge 22.
  'way/358870958': {
    style: 'girnar', key: 'udaigiri', en: 'UDAIGIRI', height: 27.15,
    board: [23, 7.94], glass: [23, 4.81, 17.21], ramp: [23, 10.34], door: [22, 3.6],
    planter: [22, 12, 20, 6.5], rail: [22, 9.5, 24],
    court: [[22, 0, 28.9, 26.5, 37.3]], // out to the road (its outer side runs under it)
  },
  // Vindhyachal: the one-storey entrance block is the west end of the north wing, at the end
  // of the service road from M. Visvesvaraya Marg (owner, 11 Dec: the entrance is there).
  // Block: z on the cutSide of cut, x < split; board and door on its west face (front point).
  'way/301448255': { style: 'vindhyachal', key: 'vindhyachal', height: 17.35, cut: -406.145, cutSide: -1, split: -619, front: [-626.88, -415] },
  // Satpura: the sandstone block is a notch in the south face of the west wing, by the
  // inner corner of the L (centre: a point on that face, s0-s1 along it, depth); the wing
  // east of wingFrom has the jali; the forecourt fills the corner up to the roads.
  'way/256266967': {
    style: 'satpura', key: 'satpura', height: 14.15, walkIn: true,
    centre: { face: [-470, -351.3], s0: 13.2, s1: 33.7, depth: 14.5 },
    wingFrom: -453.5, wing: [-446, -330],
    court: [[-492, -351.45], [-453, -351.1], [-450.8, -346.3], [-446, -345.2], [-446, -333], [-454.6, -333], [-454.6, -337], [-458.5, -339.6], [-492, -339.6]],
    island: [-458, -345], lamp: [-449.5, -334.2],
  },
};

// ---------- Geometry ----------
export function ringOf(polygon) {
  const out = [];
  for (const p of polygon) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 1e-4) out.push(p);
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-4) out.pop();
  return out;
}

export function insideRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function segDistance(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]);
}

// Edges with length, direction and outward normal.
export function edgesOf(ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    let nx = dz, nz = -dx;
    if (insideRing(ring, (a[0] + b[0]) / 2 + nx * 0.02, (a[1] + b[1]) / 2 + nz * 0.02)) {
      nx = -nx;
      nz = -nz;
    }
    return { a, b, len, dx, dz, nx, nz };
  });
}

// Where the window modules of a wall go. s runs along the wall from its left end (as seen
// from outside), 0..len. Returns { modules: [{ s, width }], u: (s) => texture u } where the
// texture holds 4 modules side by side (hostels.js), or null for a plain wall.
export function moduleLayout(len) {
  const { period, width } = MODULE;
  if (len < SHORT_WALL) return null;
  if (len < period * 1.45) {
    // one module in the middle, true size
    return { modules: [{ s: len / 2, width }], u: (s) => (s - len / 2) / (4 * period) + 0.125 };
  }
  const n = Math.max(2, Math.round(len / period));
  const p = len / n; // modules stretched a little to fill the wall evenly
  return {
    modules: Array.from({ length: n }, (_, i) => ({ s: (i + 0.5) * p, width: (width * p) / period })),
    u: (s) => s / (4 * p),
  };
}

// Left and right ends of a wall a-b as seen from outside (normal nx, nz), and the
// direction to the right.
export function wallEnds(a, b, nx, nz) {
  const [l, r] = (b[0] - a[0]) * nz - (b[1] - a[1]) * nx >= 0 ? [a, b] : [b, a];
  return { l, r, rx: nz, rz: -nx };
}

// Frame on edge i of an outline: p(s, o) = the point s metres along the wall from its left
// end (seen from outside) and o metres out from it; q(s0, s1, o0, o1) = that rectangle.
export function edgeFrame(polygon, i) {
  const ring = ringOf(polygon);
  const e = edgesOf(ring)[i];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  const p = (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o];
  return { e, len: e.len, p, q: (a0, a1, o0, o1) => [p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1)] };
}

// Paved court of a Girnar-design hostel: [edge, s0, s1, depth at s0, depth at s1 (default:
// the same)], from the wall out to the depth (a slanted outer side can meet a road).
export function courtPolygon(polygon, [i, s0, s1, d0, d1 = d0]) {
  const { p } = edgeFrame(polygon, i);
  return [p(s0, 0.02), p(s1, 0.02), p(s1, d1), p(s0, d0)];
}

// Plan of one hostel: the front frame and the walls split into the two-storey front part
// and the four-storey wings.
// - walls: { a, b, nx, nz, top } along the outline (split where it crosses the line
//   `low` metres in from the front face);
// - steps: walls on that line inside the building, from LOW_TOP up to HIGH_TOP, facing
//   the front;
// - w(p): metres in from the front face; low(p): p is in the two-storey part;
// - clip(poly, low): a convex polygon cut to the two-storey part (low) or the rest;
// - at(t, d): the point t metres along the front face from its left end (as seen from
//   outside) and d metres out from it; tFront, tBoard: where the entrance and the board are.
export function hostelPlan(polygon, h) {
  const ring = ringOf(polygon);
  const edges = edgesOf(ring);
  let front = edges[0];
  for (const e of edges) if (segDistance(h.front, e.a, e.b) < segDistance(h.front, front.a, front.b)) front = e;
  const ix = -front.nx, iz = -front.nz; // inward
  const [ox, oz] = front.a;
  const w = ([x, z]) => (x - ox) * ix + (z - oz) * iz;
  const D = h.low + 0.0137; // a little off, so no corner lies exactly on the line
  const low = (p) => w(p) < D;

  const walls = [];
  for (const e of edges) {
    if (e.len < 0.05) continue;
    const wa = w(e.a) - D, wb = w(e.b) - D;
    if (wa * wb >= 0) {
      walls.push({ a: e.a, b: e.b, nx: e.nx, nz: e.nz, top: wa + wb < 0 ? LOW_TOP : HIGH_TOP });
    } else {
      const k = wa / (wa - wb);
      const c = [e.a[0] + (e.b[0] - e.a[0]) * k, e.a[1] + (e.b[1] - e.a[1]) * k];
      walls.push({ a: e.a, b: c, nx: e.nx, nz: e.nz, top: wa < 0 ? LOW_TOP : HIGH_TOP });
      walls.push({ a: c, b: e.b, nx: e.nx, nz: e.nz, top: wb < 0 ? LOW_TOP : HIGH_TOP });
    }
  }

  // The split line: points p = o + t * (front direction) + D * inward
  const ux = front.dx, uz = front.dz;
  const linePoint = (t) => [ox + ux * t + ix * D, oz + uz * t + iz * D];
  const ts = [];
  for (const e of edges) {
    const wa = w(e.a) - D, wb = w(e.b) - D;
    if (wa * wb >= 0) continue;
    const k = wa / (wa - wb);
    const c = [e.a[0] + (e.b[0] - e.a[0]) * k, e.a[1] + (e.b[1] - e.a[1]) * k];
    ts.push((c[0] - ox) * ux + (c[1] - oz) * uz);
  }
  ts.sort((p, q) => p - q);
  const steps = [];
  for (let i = 0; i + 1 < ts.length; i += 2) {
    const a = linePoint(ts[i]), b = linePoint(ts[i + 1]);
    const mid = linePoint((ts[i] + ts[i + 1]) / 2);
    if (ts[i + 1] - ts[i] > 0.05 && insideRing(ring, mid[0], mid[1])) {
      steps.push({ a, b, nx: front.nx, nz: front.nz, y0: LOW_TOP - PARAPET_IN, top: HIGH_TOP });
    }
  }

  // Cut a convex polygon by the line (Sutherland-Hodgman, one plane).
  const clip = (poly, keepLow) => {
    const out = [];
    const f = (p) => (keepLow ? D - w(p) : w(p) - D); // >= 0 inside
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const fp = f(p), fq = f(q);
      if (fp >= 0) out.push(p);
      if (fp * fq < 0) {
        const k = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
      }
    }
    return out.length >= 3 ? out : null;
  };

  // Front frame: t from the front face's left end (seen from outside) to the right.
  const fe = wallEnds(front.a, front.b, front.nx, front.nz);
  const at = (t, d = 0) => [fe.l[0] + fe.rx * t + front.nx * d, fe.l[1] + fe.rz * t + front.nz * d];
  const tOf = ([x, z]) => (x - fe.l[0]) * fe.rx + (z - fe.l[1]) * fe.rz;
  return {
    ring, edges, front, walls, steps, w, low, clip, at,
    frontLen: front.len,
    out: [front.nx, front.nz],
    right: [fe.rx, fe.rz],
    tFront: tOf(h.front),
    tBoard: tOf(h.board),
  };
}

// Paved drive along the front face (a road strip in campus.js, also on the maps): from
// just past the canopy's far side to the end of the face on the board's side.
export function drivePoints(plan) {
  const { tFront, tBoard, frontLen } = plan;
  const d = DRIVE.from + DRIVE.width / 2;
  const toBoard = tBoard >= tFront ? 1 : -1;
  const t0 = tFront - toBoard * (CANOPY.width / 2 + 1.5);
  const t1 = toBoard > 0 ? frontLen - 0.5 : 0.5;
  return [plan.at(t0, d), plan.at(t1, d)].map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
}
