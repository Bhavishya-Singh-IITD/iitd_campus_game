// Layout of IITD Hospital (OSM way/272259459, building=hospital, no name), the Apollo Pharmacy
// next to it (OSM way/1097550743) and the small pharmacy block on the hospital's front (OSM
// way/358793752, amenity=pharmacy, operator IIT Delhi), from the owner's photos (11 Dec 2026):
// - `images (21).jpeg`: the front from the drive, east of the round island: a long one-storey
//   block, red walls under a deep cream-peach fascia, white-framed windows with AC units, the
//   entrance at the right (aluminium glazing, a glass door, a small slab over it, a green mat),
//   stone-clad piers right of it, an ambulance on the drive, flowering shrubs on the island;
// - `images (23).jpeg`: across the round island (grass, a white flagpole on a small plinth, a
//   clipped "mushroom" tree, a black-and-white kerb): the blue board "आई आई टी अस्पताल / IIT
//   HOSPITAL" with a round seal standing on the roof, a small copy of it on the fascia over the
//   entrance, a dark band of high windows under the fascia, a split AC unit;
// - `images (25).jpeg`: an Apollo Pharmacy shop front (teal board "Apollo Pharmacy / अपोलो
//   फार्मेसी", "LAB TESTS DONE HERE", a sloping sheet awning, glass front with shelves, white
//   pillars, a dark granite platform). Its board names another branch (Amar Colony, Lajpat
//   Nagar), so only the look is used; the line under the name says "IIT Hospital Campus", the
//   name of this store in Apollo's store list.
// Pure geometry, shared by overrides.js (maps, outlines) and hospital.js (3D); no three.js here.
//
// Where things are: the front of the hospital is its long south side (outline edge from the
// south corner (-447.3, -85.55) east to (-418.08, -94.18), and from the south corner west to
// (-458.07, -89.48)), towards Main Road. OSM's drop-off loop (way/1097550745) round a small
// round lawn (way/1097565524) lies in front of it, fed from Main Road by way/1097550744, so the
// entrance is where the loop passes closest to the face, a little east of the island (photo 23
// has the island in front of the board and the entrance to its right). The two pharmacies stand
// in front of the west end, facing the road.
// Web: IIT Delhi's 2017 circular says the chemist shop adjacent to the IIT Hospital was allotted
// to Apollo Pharmacy (hospital.iitd.ac.in); Apollo lists the store as "IIT Hospital Campus".
// Nothing found on the hospital's floors or plan.
// TODO (owner to verify): one storey all over (the photos show only the front); the heights;
// where along the face the entrance and the boards are; the wings' windows (no photo); the
// pharmacy block's look; Apollo's size (OSM draws it 2.6 m x 2.2 m; here 4.5 m x 3.7 m, like a
// shop front in the photo) and that it faces the road; the paving; the parked ambulance.
//
// Data axes: x = east (m), z = south (m).

import { ringOf, edgesOf, wallEnds } from './hostelLayout.js';

export const HOSPITAL = {
  id: 'way/272259459',
  plinth: 0.3, // grey base band
  wallTop: 3.0, // red wall up to the fascia
  roof: 4.0, // roof slab top
  top: 4.6, // fascia (parapet) top
  fasciaOut: 0.25, // the fascia stands out from the wall
  frontAt: [-432.7, -89.9], // a point on the front edge (south corner -> east)
  westAt: [-452.7, -87.5], // a point on the front's west part (south corner -> west)
  // OSM draws a 0.8 m slot into the front's west part (points (-458.4, -95.37) and
  // (-457.61, -95.12)); it is dropped.
  slot: [[-458.4, -95.37], [-457.61, -95.12]],
  // Along the front, s = metres from the south corner going east, o = metres out from the face
  entrance: { s0: 12.6, s1: 18.4, depth: 0.9, glass: [12.85, 15.3], door: [15.6, 17.8] },
  porch: { s0: 14.9, s1: 18.4, out: 1.5, y0: 2.42, y1: 2.78 }, // slab over the door
  stones: [[18.4, 19.4], [21.0, 24.4]], // stone-clad piers right of the entrance (photo 21)
  stoneOut: 0.32,
  stoneTop: 4.95,
  board: { s: 5.5, back: 0.9, width: 4.3, height: 1.6, y0: 4.95 }, // on the roof, behind the parapet
  small: { s: 16.6, width: 1.5, height: 0.85, y0: 3.4 }, // on the fascia over the entrance
  loop: { c: [-436.11, -77.56], r: 6.92, width: 4 }, // OSM's drop-off loop (centre line)
  island: { r: 4.85, kerb: 0.24 }, // round lawn inside the loop, kerb at its edge
  // parked on the loop in front of the glazing, heading out (photo 21); turn = heading from +s
  // towards +o
  ambulance: { s: 11.6, o: 3.6, turn: 0.41, length: 4.1, width: 1.62 },
};

export const ANNEX = {
  id: 'way/358793752',
  wallTop: 2.55,
  roof: 3.0,
  top: 3.5,
};

// Apollo Pharmacy: OSM's box (front along its south side) made shop-sized: same front-right
// corner and direction, 4.5 m wide to the west, 3.7 m deep to the north.
export const APOLLO = {
  id: 'way/1097550743',
  corner: [-462.87, -87.89], // front-right (south-east) corner, from OSM
  along: [0.9971, 0.0766], // the front, west -> east (OSM's south side)
  width: 4.5,
  depth: 3.7,
  top: 4.4, // parapet top
  opening: [0.2, 2.75], // shop front (glass) between the platform and the board
  board: [2.88, 3.9],
  platform: { out: 1.35, h: 0.2 },
};

// The polygon of a building with the hospital's slot dropped.
export function hospitalPolygon(polygon) {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  return polygon.filter((p) => !HOSPITAL.slot.some((q) => near(p, q)));
}

// A frame on the outline edge whose middle is nearest to `at`: p(s, o) -> world [x, z] with s
// along the edge from its left end (as seen from outside) and o outward.
function frameNear(polygon, at) {
  const ring = ringOf(polygon);
  const edges = edgesOf(ring);
  let e = edges[0], best = Infinity;
  for (const c of edges) {
    const d = Math.hypot((c.a[0] + c.b[0]) / 2 - at[0], (c.a[1] + c.b[1]) / 2 - at[1]);
    if (d < best) [e, best] = [c, d];
  }
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  const p = (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o];
  return {
    e, len: e.len, rx, rz, nx: e.nx, nz: e.nz, p, index: edges.indexOf(e),
    q: (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)],
    sOf: (x, z) => (x - l[0]) * rx + (z - l[1]) * rz,
    oOf: (x, z) => (x - l[0]) * e.nx + (z - l[1]) * e.nz,
    dir: (as, ao) => [rx * as + e.nx * ao, rz * as + e.nz * ao],
  };
}

export const frontFrame = (polygon) => frameNear(polygon, HOSPITAL.frontAt);
export const westFrame = (polygon) => frameNear(polygon, HOSPITAL.westAt);

export function circle(c, r, n = 32) {
  return Array.from({ length: n }, (_, k) => [c[0] + r * Math.cos((k / n) * Math.PI * 2), c[1] + r * Math.sin((k / n) * Math.PI * 2)]);
}

// OSM's loop drawn as a true circle (its 19 points showed as corners on the wide road).
export function loopPoints() {
  const pts = circle(HOSPITAL.loop.c, HOSPITAL.loop.r, 48);
  return [...pts, pts[0]];
}

// The round lawn inside the loop (replaces OSM's 4 m lawn way/1097565524, which left a strip of
// bare ground before the road): out to the kerb at the road's inner edge.
export const islandRing = () => circle(HOSPITAL.loop.c, HOSPITAL.island.r, 40);

// Paving along the front (photo 23: a grey strip at the foot of the wall) and in front of the
// entrance out to the loop, which it meets under the road.
export function frontPaving(polygon) {
  const F = frontFrame(polygon);
  const { c } = HOSPITAL.loop;
  const cs = F.sOf(...c), co = F.oOf(...c), r = 8.2;
  const arc = [];
  for (let d = 62; d >= -48; d -= 10) {
    const a = (d * Math.PI) / 180;
    arc.push(F.p(cs + r * Math.sin(a), co - r * Math.cos(a)));
  }
  return [F.p(-0.3, 0.02), F.p(F.len, 0.02), F.p(F.len, 2.0), F.p(23.5, 2.0), F.p(22.5, 4.3), F.p(18.2, 7.6), ...arc, F.p(0.6, 2.0), F.p(-0.3, 2.0)];
}

export function westPaving(polygon) {
  const W = westFrame(polygon);
  return W.q(-0.6, W.len + 0.3, 0.02, 2.0);
}

// The footpath along Main Road (OSM way/1097550747) near the pharmacies: z of its north edge.
const footwayNorth = (x) => -59.6 + (x + 426.2) * 0.4896 - 1.05;

// Paving in front of the two pharmacies, from Apollo's front down to the footpath.
export function pharmacyPaving() {
  return [[-468.3, -88.35], [-456.3, -87.45], [-456.3, footwayNorth(-456.3)], [-468.3, footwayNorth(-468.3)]];
}

// Apollo's frame: p(s, o) with s along the front from its west end, o out (south) from it.
export function apolloFrame() {
  const { corner, along, width } = APOLLO;
  const [ux, uz] = along;
  const nx = uz, nz = -ux; // candidate normal; flip to point south (+z)
  const [ox, oz] = nz > 0 ? [nx, nz] : [-nx, -nz];
  const l = [corner[0] - ux * width, corner[1] - uz * width];
  const p = (s, o) => [l[0] + ux * s + ox * o, l[1] + uz * s + oz * o];
  return { p, q: (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)], rx: ux, rz: uz, nx: ox, nz: oz, len: width };
}

export const apolloPolygon = () => apolloFrame().q(0, APOLLO.width, -APOLLO.depth, 0);

// Shapes for the maps: the paving (the round lawn replaces OSM's in overrides.js).
export function hospitalMapShapes(polygon) {
  return [
    { type: 'paved', polygon: frontPaving(polygon) },
    { type: 'paved', polygon: westPaving(polygon) },
    { type: 'paved', polygon: pharmacyPaving() },
  ];
}

// Jump-list spots (printed by the test tools; landmarks.json holds the numbers). The campus
// wall's corner (Jia Sarai) is about 10 m east of the entrance, so the entrance view looks
// north-west from the drive's south side, keeping the camera inside the wall.
export function hospitalSpots(polygon) {
  const F = frontFrame(polygon);
  const A = apolloFrame();
  return {
    look: F.p(7.5, 0), // between the board and the entrance
    stand: F.p(5.0, 19.5), // across the island, like photo 23
    entranceStand: F.p(17.7, 16.0), // south-east of the entrance, like photo 21
    entranceLook: F.p(13.0, 0.5),
    apolloLook: A.p(1.6, 0),
    apolloStand: A.p(3.6, 7.0),
  };
}
