// Layout of the Student Activity Centre (SAC): OSM way/351840871 "Student Activity Centre"
// (the main block), way/351840888 "Students Activity Center" (the hall south of it) and the
// unnamed block way/1097566819 joined to its west end, from the owner's photo
// `WhatsApp Image 2026-12-12 at 10.35.32.jpeg` (12 Dec 2026) and the owner's answer that the
// photo's wall faces Main Road:
// - a frame of light grey pilasters and a beam at about 3.1 m; between them, on the ground
//   floor, white painted brick walls with two big murals (left: a blue hooded figure in an
//   orange sun on a dark ground, pink clouds, maroon hills; right: a dark grey face with blue
//   strokes) and, at the left end, a window over red brick;
// - over the beam a band set back between the pilasters (in shadow), then a projecting band
//   with the name in dark raised letters: "छात्रगतिविधि केन्द्र" over "STUDENTACTIVITY
//   CENTRE", the IIT Delhi seal (a dark disc with a cog edge) at the right; plain pinkish
//   cream plaster above;
// - white downpipes on the pilasters, potted areca palms and a dracaena in white pots along the
//   wall, a blue "Say No to Sexual Harassment" board and a floodlight at the right, a CCTV
//   camera at the top left, a royal palm (ringed brown base, grey-green trunk) in front.
// Pure geometry, shared by overrides.js (outlines, maps) and sac.js (3D); no three.js here.
//
// Where things are: the photo's wall is the main block's long north face (outline edge from
// (-730.75, -89.3) to (-710.11, -89.24)), the part nearest SAC Road. SAC Road's footpath (OSM
// way/510926304) comes down from SAC Circle and ends at (-742.67, -82.86), straight in front of
// the middle of the main block's west face north of the west block, so the entrance is put
// there, in the corner between the two blocks. OSM puts a fitness centre and table tennis
// inside the hall, and a drop-off loop (way/1097566820) south of it, centred on its middle, so
// the hall gets a door there. OSM also has the swimming pool (way/358768496) north-east of the
// SAC and an open-air theatre (way/1385723579) south-west of the loop; neither is built yet.
// Web: IIT Delhi's pages say the centre has a club building, a gymnasium hall, a swimming pool,
// an amphitheatre, music rooms, a hobbies workshop and a dark room, with billiards on the first
// floor (dms.iitd.ac.in); nothing on its plan, floors or heights.
// TODO (owner to verify): two storeys for the main and west blocks (9.4 m) and an 11 m hall;
// the heights of the beam and bands (scaled from the photo); the entrance's place and look
// (not in the photo); the hall's door; the other faces (no photo: windows over red brick like
// the photo's left end, the same bands all round); the bay widths; the paving; the palms and
// pots other than the photo's; the roof plant. The murals are stand-ins in the photo's colours,
// and the seal is a stand-in, not the real emblem.
//
// Data axes: x = east (m), z = south (m).

import { ringOf, edgesOf, wallEnds, insideRing } from './hostelLayout.js';

export const SAC = {
  main: 'way/351840871',
  hall: 'way/351840888',
  west: 'way/1097566819',
  frontAt: [-720.43, -89.27], // a point on the photo's wall (main block, north)
  entranceAt: [-730.35, -83.0], // a point on the main block's west face, north of the west block
  hallFrontAt: [-664.3, -43.94], // a point on the hall's south face
  poolDoorAt: [-652.82, -77.12], // the main block's east face, onto the swimming pool's deck (poolLayout.js)
  pier: 0.5, // pilaster width
  bay: 4.5, // target bay width between pilasters
  // the photo's wall, s = metres from its east end going west (left to right as seen from
  // outside), o = metres out (north); bays [window, mural 1, mural 2, window]
  front: {
    bays: ['window', 'mural1', 'mural2', 'window'],
    hindi: [[5.46, 9.54, 'छात्रगतिविधि'], [10.43, 12.08, 'केन्द्र']], // [s0, s1, text]
    english: [[5.61, 9.96, 'STUDENTACTIVITY'], [10.57, 12.57, 'CENTRE']],
    hindiY: [4.64, 5.25], // the whole glyphs, vowel signs above the top line included
    englishY: [4.1, 4.62],
    text: [5.2, 12.9], // the letters' panel along s
    seal: { s: 13.75, y: 4.66, r: 0.62 },
    board: { s: 14.4, w: 0.72, y0: 1.9, y1: 3.08 }, // "Say No to Sexual Harassment"
    light: { s: 14.4 }, // floodlight on the beam over the board
    cctv: { s: 4.7, y: 5.0 },
    // potted plants [s, o, kind]: areca palms, a dracaena, a low spiky plant
    pots: [[2.4, 0.55, 'areca'], [4.0, 0.5, 'spiky'], [7.6, 0.55, 'dracaena'], [9.4, 0.55, 'areca'], [11.9, 0.55, 'areca'], [13.6, 0.55, 'areca'], [17.3, 0.55, 'areca'], [19.4, 0.55, 'areca']],
    palm: { s: 16.1, o: 2.7, h: 10.2 },
    walk: 3.0, // paved walk along the wall
  },
  // the entrance on the main block's west face (s from its north end going south, o out west)
  entrance: {
    bays: 3, // the middle bay is the door
    landing: { out: 2.9, h: 0.3 },
    step: { out: 3.3, h: 0.15 },
    canopy: { out: 2.85, y0: 3.13, y1: 3.36, over: 0.55 }, // over = past the door bay's pilasters
    columns: { o: 2.5, r: 0.16, inset: 0.45 },
    court: 7.0, // paved forecourt out to here
    path: { half: 1.5, to: 12.7 }, // path on to the footpath's end
    palms: [[3.4, 7.6], [9.3, 7.6]], // [s, o]
    pots: [[0.9, 0.55], [11.7, 0.55]],
  },
  // the hall's door on its south face (s from its west end going east, o out south)
  hallDoor: { bays: 5, bay: 1, half: 1.3, top: 2.7, canopy: { out: 1.6, y0: 2.92, y1: 3.12 }, path: 6.4 },
};

// Vertical structure (metres above the ground) of the two kinds of block.
export const BLOCK = {
  infill: 3.13, // ground-floor walls between the pilasters, up to the beam
  beamTop: 3.36,
  back: 0.25, // the band over the beam is set back this far
  recess: [3.36, 4.0],
  pierOut: 0.15, // pilasters and beam stand out this far
  pierTop: 4.0,
  fascia: [4.0, 5.3], // the name band, standing out
  fasciaOut: 0.3,
  upper: 5.3, // first floor wall from here
  upWin: [6.0, 7.7],
  roof: 8.6,
  top: 9.4,
  sill: 1.37, // ground-floor windows over red brick (photo, left end)
  head: 3.0,
  vent: [3.44, 3.93], // small windows in the set-back band over them
};

export const HALL = {
  infill: 3.13,
  beamTop: 3.36,
  back: 0,
  recess: null,
  pierOut: 0.15,
  pierTop: 10.0,
  fascia: [10.0, 11.0],
  fasciaOut: 0.3,
  upper: 3.36,
  upWin: [6.6, 8.9], // high windows of the hall
  roof: 10.2,
  top: 11.0,
  sill: 1.3,
  head: 2.75,
  vent: null,
};

export const styleOf = (key) => (key === 'hall' ? HALL : BLOCK);

const round2 = (v) => Math.round(v * 100) / 100;

// The hall's north side in OSM stops 0.6-1.1 m short of the main block's south wall, leaving a
// slot nobody could use: it is moved onto that wall (and a point added to the main block's
// outline where the hall's west side meets it, so the edges match).
export function sacPolygons(mainPoly, hallPoly) {
  const A = [-652.12, -70.39], B = [-695.35, -69.98]; // the main block's south wall
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  const zAt = (x) => A[1] + ((B[1] - A[1]) * (x - A[0])) / (B[0] - A[0]);
  const ia = mainPoly.findIndex((p) => near(p, A));
  if (ia < 0 || !near(mainPoly[(ia + 1) % mainPoly.length], B)) return { main: mainPoly, hall: hallPoly };
  const nw = [hallPoly[0][0], round2(zAt(hallPoly[0][0]))];
  const ne = [hallPoly[1][0], round2(zAt(hallPoly[1][0]))];
  const main = [...mainPoly.slice(0, ia + 1), nw, ...mainPoly.slice(ia + 1)];
  const hall = [nw, mainPoly[ia], ne, ...hallPoly.slice(2)];
  return { main, hall };
}

// A frame on outline edge i: p(s, o) with s along the edge from its left end (as seen from
// outside) and o outward; q(s0, s1, o0, o1) = that rectangle; rx, rz = along, nx, nz = out.
export function frameOf(polygon, i) {
  const ring = ringOf(polygon);
  const edges = edgesOf(ring);
  const e = edges[i];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  const p = (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o];
  return {
    e, index: i, len: e.len, rx, rz, nx: e.nx, nz: e.nz, p,
    q: (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)],
    sOf: (x, z) => (x - l[0]) * rx + (z - l[1]) * rz,
    oOf: (x, z) => (x - l[0]) * e.nx + (z - l[1]) * e.nz,
    dir: (as, ao) => [rx * as + e.nx * ao, rz * as + e.nz * ao],
  };
}

// The frame on the edge whose middle is nearest to `at`.
export function frameNear(polygon, at) {
  const edges = edgesOf(ringOf(polygon));
  let best = 0, d = Infinity;
  edges.forEach((e, i) => {
    const m = Math.hypot((e.a[0] + e.b[0]) / 2 - at[0], (e.a[1] + e.b[1]) / 2 - at[1]);
    if (m < d) [best, d] = [i, m];
  });
  return frameOf(polygon, best);
}

export const frontFrame = (mainPoly) => frameNear(mainPoly, SAC.frontAt);
export const entranceFrame = (mainPoly) => frameNear(mainPoly, SAC.entranceAt);
export const hallFrame = (hallPoly) => frameNear(hallPoly, SAC.hallFrontAt);
// The door from the main block onto the pool deck: the middle bay of its east face (a guess).
export function poolDoorBay(mainPoly) {
  const F = frameNear(mainPoly, SAC.poolDoorAt);
  const L = bayLayout(F.len);
  return { F, L, mid: Math.floor(L.bays.length / 2) };
}

// Pilasters and bays along a wall of length len: n bays (default: as near SAC.bay wide as
// fits) between n + 1 pilasters, the end ones at the wall's ends. Walls under 2.2 m get no
// pilasters (one plain bay).
export function bayLayout(len, n) {
  const pw = SAC.pier;
  if (len < 2.2) return { piers: [], bays: [[0, len]] };
  let k = n || Math.max(1, Math.round((len - pw) / (SAC.bay + pw)));
  while (k > 1 && (len - (k + 1) * pw) / k < 1.2) k--;
  const w = (len - (k + 1) * pw) / k;
  const piers = [], bays = [];
  for (let i = 0; i <= k; i++) piers.push([i * (w + pw), i * (w + pw) + pw]);
  for (let i = 0; i < k; i++) bays.push([piers[i][1], piers[i + 1][0]]);
  return { piers, bays };
}

// Which other SAC block (if any) an edge is built against: the middle of the edge moved 0.3 m
// out lies inside it.
export function neighbourOf(polygon, i, others) {
  const edges = edgesOf(ringOf(polygon));
  const e = edges[i];
  const x = (e.a[0] + e.b[0]) / 2 + e.nx * 0.3, z = (e.a[1] + e.b[1]) / 2 + e.nz * 0.3;
  return others.find((o) => insideRing(ringOf(o.polygon), x, z)) || null;
}

// The entrance's middle bay on the west face.
export function entranceBay(mainPoly) {
  const E = entranceFrame(mainPoly);
  const L = bayLayout(E.len, SAC.entrance.bays);
  const mid = Math.floor(L.bays.length / 2);
  return { E, L, mid, bay: L.bays[mid], piers: [L.piers[mid], L.piers[mid + 1]] };
}

export function hallDoorBay(hallPoly) {
  const F = hallFrame(hallPoly);
  const L = bayLayout(F.len, SAC.hallDoor.bays);
  const bay = L.bays[Math.min(SAC.hallDoor.bay, L.bays.length - 1)];
  return { F, L, bay, m: (bay[0] + bay[1]) / 2 };
}

// Paving: the walk along the photo's wall, round the corner into the forecourt in front of the
// entrance, the path on to SAC Road's footpath; the path from the hall's door to the loop.
export function sacPaving(mainPoly, hallPoly) {
  const F = frontFrame(mainPoly);
  const { E, bay } = entranceBay(mainPoly);
  const en = SAC.entrance;
  const m = (bay[0] + bay[1]) / 2;
  const out = [
    F.q(0, F.len + SAC.front.walk, 0.02, SAC.front.walk),
    E.q(-SAC.front.walk, E.len - 0.02, 0.02, en.court),
    E.q(m - en.path.half, m + en.path.half, en.court - 0.3, en.path.to),
  ];
  if (hallPoly) {
    const { F: H, m: hm } = hallDoorBay(hallPoly);
    out.push(H.q(hm - 1.6, hm + 1.6, 0.02, SAC.hallDoor.path));
  }
  return out;
}

export function sacMapShapes(mainPoly, hallPoly) {
  return sacPaving(mainPoly, hallPoly).map((polygon) => ({ type: 'paved', polygon: polygon.map(([x, z]) => [round2(x), round2(z)]) }));
}

// Jump-list spots (printed by the test tools; landmarks.json holds the numbers).
export function sacSpots(mainPoly) {
  const F = frontFrame(mainPoly);
  const { E, bay } = entranceBay(mainPoly);
  const m = (bay[0] + bay[1]) / 2;
  return {
    frontStand: F.p(6.8, 11.5), // a little east of the name, looking at an angle like the photo
    frontLook: F.p(10.32, 0), // the pilaster between the murals (the player hides only that)
    entranceStand: E.p(m + 1.2, 13.2), // at the end of SAC Road's footpath
    entranceLook: E.p(m - 0.6, 0),
  };
}
