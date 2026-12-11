// Layout of the Bharti School building (OSM "Bharti School of Telecom Technology and
// Management", way/272261119), from the owner's photos `images (16).jpeg` (the curved white
// "Bharti School" sign in a flower bed, the long sandstone facade with deep ribbon windows
// behind it) and `images (18).jpeg` (the entrance: a porch on two round columns over the
// drive, a five-storey tower with open recesses, an open zig-zag stair beside it, a ramp with
// steel railings, a three-storey block with a frame and pergola on the left, a lawn island with
// a cycas palm, striped kerbs, lamp posts). Pure geometry, shared by overrides.js (maps) and
// bharti.js (3D); no three.js here.
//
// Where things are (owner, 11 Dec 2026): walking from SAC Circle towards Main Building along
// IIT Delhi Main Road, Bharti is on the left; first you see the sign (photo 16), a little
// further on the entrance (photo 18). So everything is on the long south face (outline edge 7,
// from point 8 in the west to point 7 in the east, facing the road): the sign on the lawn west
// of the drive, near the road; the entrance where the drive (OSM way/1097550750) turns east
// along the face, so the drive passes under the porch like in the photo.
// Web: the school's address is "Bharti School building, IIT Delhi Main Rd"; nothing on its
// floors or layout.
// TODO (owner to verify): five storeys (OSM says 4; the photos show 5 at the tower); where on
// the face the entrance is; the sign's place and which way it faces; the ramp's side; the
// drive's shape; the lawn island; what the other faces look like (photos show the south only).
//
// Data axes: x = east (m), z = south (m).

import { ringOf, edgesOf, wallEnds } from './hostelLayout.js';

export const BHARTI = {
  id: 'way/272261119',
  front: 7, // outline edge 7 (point 7 -> point 8): the south face towards Main Road
  plinth: 0.6,
  floor: 3.75, // floor to floor
  floors: 5, // ground + 4
  roof: 19.35, // roof slab top = plinth + 5 floors
  top: 20.4, // parapet top
  // Along the front, s = metres from its west end (point 8), o = metres out from it
  low: { s0: 7.0, s1: 20.0, out: 2.3, frame: 3.0, top: 12.6 }, // three-storey block with the frame
  plainFrom: 15.5, // the face above the low block is plain stone from here to the tower
  tower: { s0: 20.0, s1: 27.0, top: 21.4, void0: 20.8, void1: 25.9 }, // open recesses on floors 1-4
  porch: { s0: 20.0, s1: 30.0, out: 9.8, y0: 4.7, y1: 5.5, top: 6.5, colS: [20.8, 29.2], colO: 9.1, colR: 0.42 },
  landing: { s0: 20.0, s1: 29.0, out: 2.4, steps: [20.6, 26.6] }, // entrance landing (0.6 m) and steps
  doors: [21.6, 25.6],
  stair: { s0: 27.0, s1: 34.8, out: 2.45, flight: [29.0, 32.9], pier: [35.6, 36.5], pierOut: 1.6 },
  ramp: { s0: 29.0, s1: 40.0, o0: 2.55, o1: 4.0 }, // rises from s1 (ground) to s0 (0.6 m)
  drive: { o: 6.5, width: 4, turnS: 14.5, r: 6 }, // the drive along the face, and its turn
  sign: { s: 2.0, o: 12.0, face: [-0.75, 0.66], width: 4.6, height: 1.9 }, // face: [along, out], towards the road from SAC Circle
};

export const LEVELS = Array.from({ length: BHARTI.floors }, (_, k) => BHARTI.plinth + BHARTI.floor * k);

// The front frame: p(s, o) -> world [x, z]; s along the face from point 8, o out; q = rectangle;
// sOf / oOf: world -> frame; dir(as, ao): a frame direction as a world vector.
export function frontFrame(polygon) {
  const ring = ringOf(polygon);
  const e = edgesOf(ring)[BHARTI.front];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  const p = (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o];
  return {
    e, len: e.len, rx, rz, nx: e.nx, nz: e.nz, p,
    q: (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)],
    sOf: (x, z) => (x - l[0]) * rx + (z - l[1]) * rz,
    oOf: (x, z) => (x - l[0]) * e.nx + (z - l[1]) * e.nz,
    dir: (as, ao) => [rx * as + e.nx * ao, rz * as + e.nz * ao],
  };
}

// The turn of the drive: a quarter circle from heading north (along s = turnS) to heading east
// (along o = drive.o). off > 0 = towards the turn's centre (the lawn island's side).
function turn(F, off, n = 8) {
  const { turnS, r, o } = BHARTI.drive;
  const cs = turnS + r, co = o + r, rr = r - off;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * (Math.PI / 2);
    return F.p(cs - rr * Math.cos(a), co - rr * Math.sin(a));
  });
}

// The drive's new centre line: from the junction on the library road (OSM's first point),
// north, the turn, east along the face under the porch, then back to OSM's last point at
// SIT Road. Replaces OSM way/1097550750's points.
export function drivePoints(polygon, from = [-205.0, 43.0], to = [-168.4, 3.0]) {
  const F = frontFrame(polygon);
  const { turnS, o } = BHARTI.drive;
  return [from, F.p(turnS, 20), ...turn(F, 0), F.p(41, o), F.p(50, o - 1.1), to];
}

// Lawn island inside the drive's turn: bounded by the drive (north, west), the library road
// (south, OSM way/577531961) and SIT Road (east). Its edge has the striped kerb.
export function islandRing(polygon) {
  const F = frontFrame(polygon);
  const { turnS, o, width } = BHARTI.drive;
  const w = width / 2 + 0.05;
  const south = (s) => 28.3 - 0.049 * (s - 15.8) - 2.4; // the library road's north side, less a verge
  return [
    F.p(turnS + w, south(turnS + w) - 1.2),
    ...turn(F, w),
    F.p(41, o + w),
    F.p(50, o - 1.1 + w),
    F.p(61.6, o - 2.1 + w),
    F.p(61.6, south(61.6)),
    F.p(turnS + w + 1.6, south(turnS + w + 1.6)),
  ];
}

// Lawn west of the drive, between the building's south-west corner and Main Road (the sign
// stands on it).
export function westLawnRing(polygon) {
  const F = frontFrame(polygon);
  const outer = turn(F, -BHARTI.drive.width / 2 - 0.4, 6).reverse(); // the turn's outer side
  return [
    F.p(-9, 0.6), F.p(2.8, 0.6), F.p(2.8, 4.6), F.p(16.8, 4.6),
    ...outer.filter((pt) => F.oOf(...pt) > 5.2),
    F.p(12.0, 25.6), F.p(1.0, 25.7), F.p(-9.7, 16.4),
  ];
}

// Beds: shrubs in front of the low block behind its low wall (photo 18, left), in front of the
// face east of the ramp; and the flower bed round the sign (photo 16).
export function bedRings(polygon) {
  const F = frontFrame(polygon);
  const { low } = BHARTI;
  return {
    low: [F.p(3.0, 0.05), F.p(low.s0, 0.05), F.p(low.s0, low.frame + 0.3), F.p(18.5, low.frame + 0.3), F.p(18.5, 4.2), F.p(3.0, 4.2)],
    east: F.q(36.8, 60.5, 0.05, 2.2),
  };
}

// The sign's frame: c = centre of its base, a = along its face (left to right as seen from the
// front), n = the way it faces.
export function signFrame(polygon) {
  const F = frontFrame(polygon);
  const { s, o, face } = BHARTI.sign;
  const l = Math.hypot(face[0], face[1]);
  const n = F.dir(face[0] / l, face[1] / l);
  const a = [n[1], -n[0]]; // the right hand of someone in front of it, looking at it
  const c = F.p(s, o);
  const p = (u, v) => [c[0] + a[0] * u + n[0] * v, c[1] + a[1] * u + n[1] * v];
  return { c, a, n, p, q: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] };
}

// The flower bed round the sign (photo 16: flowers in front of it), deeper in front.
export function signBedRing(polygon) {
  const S = signFrame(polygon);
  const hw = BHARTI.sign.width / 2 + 1.0;
  return [S.p(-hw, -0.9), S.p(hw, -0.9), S.p(hw + 0.4, 0.5), S.p(hw - 0.4, 2.0), S.p(-hw + 0.4, 2.0), S.p(-hw - 0.4, 0.5)];
}

// Lamp posts (photo 18: slender, white globes) and the cycas on the island.
export function lampSpots(polygon) {
  const F = frontFrame(polygon);
  return [F.p(18.9, 10.4), F.p(38.0, 9.4), F.p(50.5, 8.9), F.p(5.5, 5.4)];
}
export function cycasSpot(polygon) {
  return frontFrame(polygon).p(26.4, 12.0);
}

// Shapes for the maps: lawns (grass, also drawn in 3D by campus.js), the beds, the paved
// porch, landing and ramp.
export function bhartiMapShapes(polygon) {
  const F = frontFrame(polygon);
  const { porch, ramp } = BHARTI;
  const beds = bedRings(polygon);
  return [
    { type: 'grass', polygon: islandRing(polygon) },
    { type: 'grass', polygon: westLawnRing(polygon) },
    { type: 'planter', polygon: beds.low },
    { type: 'planter', polygon: beds.east },
    { type: 'planter', polygon: signBedRing(polygon) },
    { type: 'paved', polygon: F.q(porch.s0, porch.s1, 0.05, porch.out) },
    { type: 'paved', polygon: F.q(ramp.s0, ramp.s1, ramp.o0, ramp.o1) },
  ];
}
