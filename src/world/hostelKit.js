// Shared pieces for the hostels that have their own design file (kumaon.js and the next
// ones): outlines with outward normals, outlines moved in or out, quads and caps with
// texture coordinates in world metres or with plain colours, picking data for the meshes.
// The Jwalamukhi design (hostels.js) keeps its own code; the low-level helpers come from it.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { ringOf, edgesOf, insideRing, wallEnds } from './hostelLayout.js';
import { bucket, tri, geometryOf, solid, blob, panel, partsMaterial } from './hostels.js';

export { bucket, tri, geometryOf, solid, blob, panel, partsMaterial, insideRing };

export function rgb(hex) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

// Outline as a ring, with each edge's length, direction (dx, dz) and outward normal.
export function outline(polygon) {
  const ring = ringOf(polygon);
  return { ring, edges: edgesOf(ring) };
}

// The ring moved outward by d metres (mitred corners); d < 0 moves it inward.
export function offsetRing(ring, edges, d) {
  return ring.map((p, i) => {
    const a = edges[(i - 1 + ring.length) % ring.length], b = edges[i];
    const k = d / (1 + a.nx * b.nx + a.nz * b.nz);
    return [p[0] + (a.nx + b.nx) * k, p[1] + (a.nz + b.nz) * k];
  });
}

function ctri(bk, a, b, c, n, col) {
  bk.pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) {
    bk.nor.push(...n);
    bk.col.push(...col);
  }
}

// Vertical quad between a and b, y0..y1, facing (nx, nz). u0 is at the left end as seen
// from outside, whichever way a and b are given.
export function vquad(bk, a, b, nx, nz, y0, y1, u0, u1, v0, v1) {
  if ((b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0) [a, b] = [b, a];
  const n = [nx, 0, nz];
  const A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], C = [b[0], y1, b[1]], D = [a[0], y1, a[1]];
  tri(bk, A, B, C, n, [u0, v0], [u1, v0], [u1, v1]);
  tri(bk, A, C, D, n, [u0, v0], [u1, v1], [u0, v1]);
}

// Same, in one colour (for the parts bucket).
export function cquad(bk, a, b, nx, nz, y0, y1, col) {
  if ((b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0) [a, b] = [b, a];
  const n = [nx, 0, nz];
  const A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], C = [b[0], y1, b[1]], D = [a[0], y1, a[1]];
  ctri(bk, A, B, C, n, col);
  ctri(bk, A, C, D, n, col);
}

// Flat triangle at height y facing up (or down): coloured if col is given, else textured
// with uv = world metres / s.
function htri(bk, p, q, r, y, up, col, s = 8) {
  const ny = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
  if (Math.abs(ny) < 1e-9) return;
  if ((ny > 0) !== up) [q, r] = [r, q];
  const n = [0, up ? 1 : -1, 0];
  const P = [p[0], y, p[1]], Q = [q[0], y, q[1]], R = [r[0], y, r[1]];
  if (col) ctri(bk, P, Q, R, n, col);
  else tri(bk, P, Q, R, n, [p[0] / s, p[1] / s], [q[0] / s, q[1] / s], [r[0] / s, r[1] / s]);
}

// Flat strip between two rings with matching corners (e.g. a balcony slab), at height y.
export function ringFace(bk, A, B, y, up, col, s) {
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length;
    htri(bk, A[i], A[j], B[j], y, up, col, s);
    htri(bk, A[i], B[j], B[i], y, up, col, s);
  }
}

// Flat cap over any simple ring at height y.
export function cap(bk, ring, y, up, col, s) {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
  for (const [i, j, k] of tris) htri(bk, ring[i], ring[j], ring[k], y, up, col, s);
}

// Walls along a ring: edge i runs ring[i] -> ring[i + 1] and faces edges[i]'s outward
// normal (or inward). paint(bk, a, b, nx, nz, len, i) draws one edge.
export function alongRing(ring, edges, inward, paint) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-3) continue;
    const s = inward ? -1 : 1;
    paint(a, b, edges[i].nx * s, edges[i].nz * s, len, i);
  }
}

// A regular polygon (n corners) round (x, z), for round colliders and floors.
export function circleRing(x, z, r, n = 16) {
  return Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]);
}

// Picking: remember which building owns the triangles added since `before`.
export function snapshot(B) {
  return Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v.pos.length]));
}
export function own(B, before, owners, b) {
  for (const [k, v] of Object.entries(B)) {
    if (v.pos.length !== (before[k] || 0)) (owners[k] ||= []).push({ b, end: v.pos.length / 9 });
  }
}

// One mesh per bucket (key 'parts' is vertex-coloured), with the picking data campus.js
// uses for Option+click when owners is given.
export function meshesOf(B, mats, owners, name) {
  const meshes = [];
  for (const [k, bk] of Object.entries(B)) {
    if (!bk.pos.length) continue;
    const mesh = new THREE.Mesh(geometryOf(bk, k === 'parts'), k === 'parts' ? partsMaterial() : mats[k]);
    mesh.name = `${name}-${k}`;
    if (owners) {
      const list = owners[k] || [];
      mesh.userData = { faceEnds: Uint32Array.from(list.map((o) => o.end)), buildings: list.map((o) => o.b) };
    }
    meshes.push(mesh);
  }
  return meshes;
}

// Points well inside a ring (for roof tanks): centres of its biggest triangles that have
// `room` metres free round them, at least `apart` metres from each other.
export function roofSpots(ring, room, apart, max) {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const cands = tris.map(([i, j, k]) => {
    const a = ring[i], b = ring[j], c = ring[k];
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    return { x: (a[0] + b[0] + c[0]) / 3, z: (a[1] + b[1] + c[1]) / 3, area };
  }).sort((p, q) => q.area - p.area);
  const ok = (x, z) => [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]].every(([dx, dz]) => insideRing(ring, x + dx, z + dz));
  const out = [];
  for (const c of cands) {
    if (out.length >= max) break;
    if (!ok(c.x, c.z) || out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < apart)) continue;
    out.push(c);
  }
  return out;
}

// Any three.js geometry with uvs into a textured bucket, moved to (x, y, z).
export function geoInto(bk, geo, x = 0, y = 0, z = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    bk.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
    bk.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    bk.uv.push(uv.getX(i), uv.getY(i));
  }
  if (g !== geo) g.dispose();
  geo.dispose();
}

// A thin rod from a to b ([x, y, z]).
export function rod(P, a, b, r, hex) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = v.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 6);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
  blob(P, geo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, hex);
}

// A thin rectangle round the segment a-c (for colliders).
export function thinBox(a, c, w) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  const px = (-(c[1] - a[1]) / l) * w, pz = ((c[0] - a[0]) / l) * w;
  return [[a[0] + px, a[1] + pz], [c[0] + px, c[1] + pz], [c[0] - px, c[1] - pz], [a[0] - px, a[1] - pz]];
}

// Keep the part of a ring where sign * (p[axis] - v) >= 0 for every plane (Sutherland-Hodgman).
export function clipRing(ring, planes) {
  let out = ring;
  for (const [axis, v, sign] of planes) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      const da = sign * (a[axis] - v), db = sign * (b[axis] - v);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  let pts = out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01;
  });
  for (let again = true; again && pts.length > 3; ) { // drop straight-through points and spikes
    again = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], p = pts[i], c = pts[(i + 1) % pts.length];
      if (Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) < 0.01) {
        pts.splice(i, 1);
        again = true;
        break;
      }
    }
  }
  return pts;
}

export function area(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(s / 2);
}

// The edge of an outline whose middle is nearest to [x, z], with its frame.
export function faceNear(polygon, x, z) {
  const { edges } = outline(polygon);
  let best = edges[0], d = Infinity;
  for (const e of edges) {
    const m = Math.hypot((e.a[0] + e.b[0]) / 2 - x, (e.a[1] + e.b[1]) / 2 - z);
    if (m < d) [best, d] = [e, m];
  }
  const { l, rx, rz } = wallEnds(best.a, best.b, best.nx, best.nz);
  const p = (s, o) => [l[0] + rx * s + best.nx * o, l[1] + rz * s + best.nz * o];
  return { e: best, len: best.len, rx, rz, p, q: (a0, a1, o0, o1) => [p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1)] };
}
