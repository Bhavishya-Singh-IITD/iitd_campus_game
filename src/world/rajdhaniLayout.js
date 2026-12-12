// Layout of Rajdhani ("Rajdhani Chatkare Food", OSM point node/4993985109 "Rajdhani Chatkare
// Foods, IIT Delhi", amenity=fast_food; OSM has no building), from the owner's photo
// `images (29).jpeg` (12 Dec 2026, taken at night):
// - an open-sided food court under a flat steel roof on dark columns; seen from below, a grid of
//   steel beams with many round down-lights;
// - on the roof's front edge a big dark board with lit letters: "RAJDHANI" in large white serif
//   capitals, "CHATKARE FOOD" under it, "IIT DELHI" / "CATERING" on the right, "MULTI CUISINE"
//   in pink at the bottom left;
// - on the side face (right of the photo) a second board: "RAJDHANI" in white with a red line
//   under it;
// - a black iron railing on a low wall round the seating, a white gate pillar, black tables and
//   chairs, a brown lattice screen on the left;
// - at the back, counters with lit name boards between brick-red tiled pillars and a white wall;
// - red brick pavers in front, a big tree near the corner, a thin lamp post on the left.
// The photo looks at a corner: the front (the long board) and the side (the second board). The
// OSM point stands just north of the footpath along IIT Delhi Main Road, west of Boys Hostel
// Road, so the front faces Main Road and the side faces Boys Hostel Road, and the photo was taken
// from the footpath near that junction.
// Web: no source found on its size, layout or stalls (IIT Delhi's eateries page does not list it).
// TODO (owner to verify): the size (24.2 m x 16.6 m) and which corner it fills; one storey with a
// flat roof at about 5 m; the column grid; the seating layout (23 tables); the counters and their
// names (CHAAT CORNER, SOUTH INDIAN, CHINESE, ROLLS & MOMOS, BILLING are guesses: the photo's
// boards cannot be read); the door and wash basin; the gates' places; the lattice side; the tree
// and the lamp post.
// Pure geometry, shared by overrides.js (outline, maps) and rajdhani.js (3D); no three.js here.
//
// Frame: s = metres west along the Main Road footpath (OSM way/1097550747) from where it meets
// Boys Hostel Road (-572.6, -128.8); d = metres north from that footpath's centre line (into the
// site, away from the road). p(s, d) -> world [x, z].
// Data axes: x = east (m), z = south (m).

const O = [-572.6, -128.8];
const U = [-50 / Math.hypot(50, 25), -25 / Math.hypot(50, 25)]; // along the footpath, west
const IN = [-U[1], U[0]]; // north, into the site

export const RAJ = {
  id: 'custom/rajdhani',
  roof: { s0: 5.4, s1: 29.6, d0: 3.0, d1: 19.6 }, // roof edge = the building's outline
  plinth: { s0: 5.6, s1: 29.4, d0: 3.2, h: 0.15 }, // raised floor under the seating
  fence: 0.15, // the railing stands this far in from the plinth's edge
  kerbTop: 0.4, // low wall under the railing
  railTop: 1.35,
  ceiling: 4.9, // underside of the roof sheet
  beamBottom: 4.55,
  roofTop: 5.2,
  fascia: [4.7, 5.35], // dark band round the roof edge
  columns: { s: [6.3, 11.9, 17.5, 23.1, 28.7], d: [3.9, 9.6], size: 0.26 },
  back: 15.4, // front face of the kitchen block (the counters stand out from it)
  counterOut: 0.5,
  // the big board on the roof's front edge (photo), and the one on the side face
  board: { s0: 8.8, s1: 19.6, y0: 2.85, y1: 5.4 },
  sideBoard: { d0: 3.4, d1: 10.4, y0: 3.55, y1: 5.4 },
  // gaps in the railing (white pillars either side)
  gates: { front: [6.65, 8.45], east: [11.6, 13.4] },
  // tables (centres); one left out behind the front gate
  tables: { s: [7.7, 10.5, 13.3, 16.1, 18.9, 21.7, 24.5, 27.3], d: [5.6, 8.6, 11.6], skip: [[7.7, 5.6]] },
  // along the kitchen block's front, east to west
  stalls: [
    { s0: 5.6, s1: 8.3, kind: 'billing', name: 'BILLING' },
    { s0: 8.8, s1: 12.8, kind: 'stall', name: 'CHAAT CORNER', accent: '#d8402e' },
    { s0: 13.3, s1: 17.3, kind: 'stall', name: 'SOUTH INDIAN', accent: '#2f8a3e' },
    { s0: 17.8, s1: 20.6, kind: 'door' },
    { s0: 21.1, s1: 25.1, kind: 'stall', name: 'CHINESE', accent: '#c4202a' },
    { s0: 25.6, s1: 29.4, kind: 'stall', name: 'ROLLS & MOMOS', accent: '#e07b18' },
  ],
  tree: { s: 3.3, d: 1.7 }, // the big tree near the corner (photo, right)
  lamp: { s: 30.6, d: 1.9 }, // the thin lamp post (photo, left)
};

export const p = (s, d) => [O[0] + U[0] * s + IN[0] * d, O[1] + U[1] * s + IN[1] * d];
export const q = (s0, s1, d0, d1) => [p(s0, d0), p(s1, d0), p(s1, d1), p(s0, d1)];
export const sOf = (x, z) => (x - O[0]) * U[0] + (z - O[1]) * U[1];
export const dOf = (x, z) => (x - O[0]) * IN[0] + (z - O[1]) * IN[1];
// Outward normals of the four faces ([x, z]) and a direction in the frame.
export const FRONT = [-IN[0], -IN[1]]; // towards Main Road
export const BACK = [IN[0], IN[1]];
export const EAST = [-U[0], -U[1]]; // towards Boys Hostel Road
export const WEST = [U[0], U[1]];
export const dir = (as, ad) => [U[0] * as + IN[0] * ad, U[1] * as + IN[1] * ad];

// The building's outline (roof edge): maps, labels, Option+click.
export function rajdhaniPolygon() {
  const r = RAJ.roof;
  return q(r.s0, r.s1, r.d0, r.d1);
}

// The raised floor under the seating, up to the counters.
export function seatingFloor() {
  const { plinth: pl, back, counterOut } = RAJ;
  return q(pl.s0, pl.s1, pl.d0, back - counterOut);
}

// The kitchen block (solid; the roof stands out 0.2 m past its back wall), and with its counters.
export function kitchenBox() {
  const { plinth: pl, roof, back } = RAJ;
  return { s0: pl.s0, s1: pl.s1, d0: back, d1: roof.d1 - 0.2 };
}
export function kitchenRing() {
  const k = kitchenBox();
  return q(k.s0, k.s1, k.d0 - RAJ.counterOut, k.d1);
}

// Red brick pavers in front (photo) and along the side towards Boys Hostel Road, from the
// footpath's edge to the plinth; the side strip follows the road's west edge.
export function paverRing() {
  const { plinth: pl, roof } = RAJ;
  const roadEdge = (d) => 2.15 + 0.061 * d; // Boys Hostel Road's west edge (centre line + 2 m)
  return [p(roadEdge(1.0), 1.0), p(31.2, 1.0), p(31.2, pl.d0), p(pl.s0, pl.d0), p(pl.s0, roof.d1), p(roadEdge(roof.d1), roof.d1)];
}

// The railing's line (open polylines, gaps at the gates): front, east side and west side, up to
// the kitchen block.
export function fenceLines() {
  const { plinth: pl, fence: f, back, counterOut, gates } = RAJ;
  const s0 = pl.s0 + f, s1 = pl.s1 - f, d0 = pl.d0 + f, dEnd = back - counterOut;
  return [
    [p(s0, gates.east[0]), p(s0, d0), p(gates.front[0], d0)],
    [p(gates.front[1], d0), p(s1, d0), p(s1, dEnd)],
    [p(s0, gates.east[1]), p(s0, dEnd)],
  ];
}

// Shapes for the maps: the pavers.
export function rajdhaniMapShapes() {
  return [{ type: 'paved', polygon: paverRing() }];
}

// Jump-list spots (landmarks.json holds the numbers): from the footpath near the junction,
// looking at the corner like the photo; and inside, between the tables, towards the counters.
export function rajdhaniSpots() {
  return {
    look: p(11.0, 4.0),
    stand: p(6.0, -2.6),
    insideStand: p(6.9, 7.1),
    insideLook: p(19.5, 15.0),
  };
}
