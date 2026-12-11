// Layout of RnI Park (Research & Innovation Park, OSM "RnI Park, IIT Delhi", way/1088202869),
// from the owner's photo `images (20).jpeg` (11 Dec 2026). Pure geometry, shared by
// overrides.js (maps) and rni.js (3D); no three.js here.
//
// The photo is taken in the building's court: glass walls wrapped in thick white bands that
// run level at most floors and jump one floor up or down in diagonals, six levels of glass
// (ground floor + 5), a grey paved court with low planters, young trees and shrubs, a low
// brown wall at the foot of the glass, a glass door on the right and a deep overhang over
// the camera (top right).
// - OSM's outline has one court: a 5-6 m wide slot that opens to the west (between outline
//   points 27 and 14), turns north at its east end into a 10 m wide part, and ends in a small
//   pocket. The photo is laid out in it, looking east from the slot's open end.
// - The main entrance is put where OSM's service road (way/1075745425) ends, on the east
//   face (outline edges 2 and 3).
// Web: the park is about 3 lakh sq ft, designed by Kunal Bose (Bose Brothers), built by NBCC,
// Façade Project of the Year 2021 (Careers360, India Education Diary). Six floors over this
// footprint (about 5,000 m²) give about that area.
// TODO (owner to verify): six storeys and the floor heights; that the photo's court is OSM's
// slot (the photo's court looks wider than 6 m); the overhang over the slot's open end; where
// the main entrance is and its board; the band pattern (the photo shows only the court).
//
// Data axes: x = east (m), z = south (m).

import { ringOf, edgesOf } from './hostelLayout.js';

export const RNI = {
  id: 'way/1088202869',
  name: 'RnI Park',
  plinth: 0.3,
  levels: [4.8, 8.8, 12.8, 16.8, 20.8, 24.8], // slab levels of floors 1-5 and the roof
  roof: 24.8,
  top: 26.0, // parapet top (the top band)
  courtFrom: 14, // outline points 14 ... 27 are the court's walls; 27 -> 14 is its open end
  courtTo: 27,
  door: { edge: 14, at: 7.6 }, // the glass door in the court (photo: on the right, near)
  entrance: { from: 2, to: 4 }, // main entrance between outline points 2 and 4 (edges 2, 3)
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const unit = (v) => {
  const l = len(v) || 1;
  return [v[0] / l, v[1] / l];
};

// The court: outline points courtFrom ... courtTo, closed across the open end.
export function courtRing(polygon) {
  const ring = ringOf(polygon);
  return ring.slice(RNI.courtFrom, RNI.courtTo + 1).map((p) => [...p]);
}

// Edges of the outline that face the court.
export function isCourtEdge(i) {
  return i >= RNI.courtFrom && i < RNI.courtTo;
}

// Frame of the slot: origin in the middle of the open end, u along the slot (east-south-east,
// parallel to its south wall, outline edge 15), v across it (+ = towards the south wall).
export function slotFrame(polygon) {
  const ring = ringOf(polygon);
  const a = ring[RNI.courtTo], b = ring[RNI.courtFrom];
  const o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const u = unit(sub(ring[16], ring[15]));
  let v = [-u[1], u[0]];
  if ((b[0] - o[0]) * v[0] + (b[1] - o[1]) * v[1] < 0) v = [-v[0], -v[1]];
  const p = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t];
  return { o, u, v, p, width: len(sub(b, a)) };
}

// Frame of the court's wider part: origin at outline point 26 (where the slot's north wall
// turns north), a along its west wall towards point 25 (north-north-east), b across it to the
// east (its east wall, outline edges 16 and 17, is about 10 m away).
export function channelFrame(polygon) {
  const ring = ringOf(polygon);
  const o = ring[26];
  const a = unit(sub(ring[25], ring[26]));
  let b = [-a[1], a[0]];
  const east = ring[17];
  if ((east[0] - o[0]) * b[0] + (east[1] - o[1]) * b[1] < 0) b = [-b[0], -b[1]];
  const p = (s, t) => [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t];
  return { o, a, b, p };
}

// Planters in the court (low stone kerbs round grass, shrubs and young trees): corner lists
// in world metres, and the young trees in them. Laid out like the photo: angled ends, set off
// the middle, paths on both sides.
export function planters(polygon) {
  const S = slotFrame(polygon), C = channelFrame(polygon);
  const out = [];
  // In the slot: from u 6 (past the overhang) to u 37; v 0 = the middle.
  const slot = [
    [6.0, 12.8, 0.15, 0.9, -1.0], // u0, u1, v offset, end slant at u0, end slant at u1
    [14.6, 21.6, -0.25, -0.9, 0.8],
    [23.4, 30.2, 0.2, 1.0, -0.8],
  ];
  for (const [u0, u1, off, k0, k1] of slot) {
    const h = 0.95;
    out.push({
      ring: [S.p(u0 - k0, off - h), S.p(u1 - k1, off - h), S.p(u1 + k1, off + h), S.p(u0 + k0, off + h)],
      trees: [S.p((u0 + u1) / 2 - 1.6, off), S.p((u0 + u1) / 2 + 1.8, off + 0.2)],
    });
  }
  // In the wider part (a 0..18.8 north, b 0..10 east) and the pocket at its north end
  // (a 18.5..29, b -13..4), with paths round them.
  const wide = [
    [[-0.5, 2.3], [6.2, 2.3], [7.4, 5.9], [-0.5, 6.1]],
    [[8.6, 4.6], [14.6, 4.3], [14.6, 8.2], [10.0, 8.4]],
    [[20.2, -11.0], [26.6, -10.6], [26.0, -6.8], [20.2, -7.4]],
  ];
  for (const q of wide) {
    const ring = q.map(([a, b]) => C.p(a, b));
    const cx = q.reduce((t, p) => t + p[0], 0) / 4, cz = q.reduce((t, p) => t + p[1], 0) / 4;
    out.push({ ring, trees: [C.p(cx - 1.5, cz), C.p(cx + 1.7, cz + 0.3)] });
  }
  return out;
}

// The overhang at the slot's open end (photo, top right): a white slab sticking out 3.2 m from
// the slot's south wall (outline edges 14 and 13) high up, over the first 10 m of the slot.
export function overhang(polygon) {
  const ring = ringOf(polygon);
  const a = ring[RNI.courtFrom + 1], c = ring[RNI.courtFrom - 1]; // points 15 and 13
  const d = unit(sub(c, a));
  const S = slotFrame(polygon);
  const n = [-S.v[0], -S.v[1]]; // from the south wall into the slot
  const L = len(sub(c, a));
  const p = (s, o) => [a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o];
  return [p(L - 12.4, 0), p(L, 0), p(L, 3.2), p(L - 12.4, 3.2)];
}

// Main entrance frame: the wall between outline points 2 and 4 (edges 2 and 3, nearly one
// line), facing the end of the service road. p(s, o): s along the wall from point 2, o out.
export function entranceFrame(polygon) {
  const ring = ringOf(polygon);
  const edges = edgesOf(ring);
  const a = ring[RNI.entrance.from], c = ring[RNI.entrance.to];
  const d = unit(sub(c, a));
  const e = edges[RNI.entrance.from];
  let n = [-d[1], d[0]];
  if (n[0] * e.nx + n[1] * e.nz < 0) n = [-n[0], -n[1]];
  const L = len(sub(c, a));
  const p = (s, o) => [a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o];
  return { a, c, d, n, len: L, p, q: (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)] };
}

// Shapes for the maps: the paved court and the planters.
export function rniMapShapes(polygon) {
  return [
    { type: 'paved', polygon: courtRing(polygon) },
    ...planters(polygon).map((p) => ({ type: 'planter', polygon: p.ring })),
  ];
}
