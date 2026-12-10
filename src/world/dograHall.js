// Dogra Hall's roof, on top of the sandstone front block (OSM "Admin Building" around
// Main Building's south half), made to look like the owner's photos (11 Dec).
// IIT Delhi's campus page calls it a "hyperbolic paraboloid" or "ship-like" roof: a
// concrete shell over the hall's whole OSM outline with one corner, the south-west one,
// lifted high like a ship's bow, and the other three corners low on the block's roof.
// Seen from the road to the south or from the west it looks like a huge tilted triangle.
// Under it, as in the photos:
// - straight ribs from both raised edges to a beam along the diagonal (a hyperbolic
//   paraboloid is made of straight lines, so every rib is straight);
// - one tall column under that beam near the raised corner, which hangs free; short piers
//   under the three low corners;
// - the hall's upper walls, set back from the edges and rising to meet the shell, with a
//   band of windows, and a balcony with a parapet and posts along the west and south.
// Heights and places are read off the photos, not measured (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { LAYOUT, makeCanvas, toTexture, random, texMaterial, bucket, bucketGeometry, prism } from './facades.js';

const DOGRA_ID = 'way/1097568674';
const BASE = LAYOUT.STONE_TOP; // the front block's roof, where the hall's upper part stands (11.5 m)

// Shell: heights (m) of its top at the four corners, thickness, and how far the corners
// sit from the hall's OSM corners.
const H_BOW = 25.5; // raised south-west corner (photos: about 2.2 times the block's height)
const H_LOW = 12.4; // north-west and south-east corners
const H_BACK = 13.2; // north-east corner
const SHELL = 0.3;
const BOW_OUT = 2.5; // the raised corner reaches past the hall's corner
const LOW_IN = 1.0; // the low corners rest inside the block's edge

const RIB_STEP = 3.4; // m between ribs along each raised edge
const COLUMN_T = 0.14; // where the column stands on the diagonal (0 = raised corner)
const BALCONY = { depth: 2.4, y: 3.5, west: 15, south: 12 }; // m; y above the block's roof

// ---------- Small vector helpers ([x, y, z]) ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((c) => c / l);
};
const flat = (a) => unit([a[0], 0, a[2]]);

// ---------- Textures (canvas, no image files) ----------
function stains(g, rand, W, H, n, rMin, rMax, alpha, dark = '70,58,44', light = '245,236,220') {
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = rMin + rand() * (rMax - rMin);
    const c = rand() < 0.6 ? dark : light;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${alpha * (0.4 + rand() * 0.6)})`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) g.fillRect(x - r + ox, y - r + oy, r * 2, r * 2);
  }
}

function grain(g, rand, W, H, n, a) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(rand() * W, rand() * H, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
}

// Weathered concrete on top of the shell. One copy = 8 m x 8 m.
function shellTopTexture() {
  const N = 512;
  const { c, g } = makeCanvas(N, N);
  const rand = random(1701);
  g.fillStyle = '#bcae98';
  g.fillRect(0, 0, N, N);
  stains(g, rand, N, N, 18, 30, 90, 0.12);
  g.strokeStyle = 'rgba(70,58,44,0.12)';
  for (let i = 0; i < 40; i++) {
    const x = rand() * N, y = rand() * N, l = 20 + rand() * 90, a = rand() * Math.PI;
    g.lineWidth = 1 + rand() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  grain(g, rand, N, N, 9000, 0.08);
  return toTexture(c, true);
}

// Shell underside: concrete with faint board marks. One copy = 6 m x 6 m.
function shellUnderTexture() {
  const N = 512;
  const { c, g } = makeCanvas(N, N);
  const rand = random(1702);
  g.fillStyle = '#a99780';
  g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += N / 24) {
    g.fillStyle = `rgba(80,64,48,${0.05 + rand() * 0.06})`;
    g.fillRect(0, Math.round(y), N, 2);
  }
  stains(g, rand, N, N, 12, 30, 90, 0.08);
  grain(g, rand, N, N, 7000, 0.07);
  return toTexture(c, true);
}

// The hall's upper walls: large warm beige stone panels, a band of windows above the
// balcony. One copy = 6 m along x 12 m up, from the block's roof.
const HALL_TILE = [6, 12];
const PANEL_TONES = ['#c9ab8e', '#c1a185', '#cdb196', '#bf9f82', '#c6a88b', '#b99a7d', '#d0b59a'];
function hallTexture() {
  const W = 512, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(1703);
  const sx = W / HALL_TILE[0], sy = H / HALL_TILE[1];
  const X = (m) => Math.round(m * sx);
  const Y = (m) => Math.round((HALL_TILE[1] - m) * sy); // m above the block's roof -> canvas y
  g.fillStyle = '#c4a689';
  g.fillRect(0, 0, W, H);
  // Panels 1.5 m x 1 m in a plain grid, light joints
  for (let y = 0.25; y < HALL_TILE[1]; y += 1) {
    for (let x = 0; x < HALL_TILE[0] - 0.01; x += 1.5) {
      const tone = PANEL_TONES[Math.floor(rand() * PANEL_TONES.length)];
      g.fillStyle = tone;
      g.fillRect(X(x), Y(y + 1), X(1.5), Math.round(sy));
      g.fillStyle = 'rgba(232,214,194,0.8)';
      g.fillRect(X(x), Y(y + 1), 2, Math.round(sy));
      g.fillRect(X(x), Y(y + 1), X(1.5), 2);
      g.fillStyle = 'rgba(80,58,40,0.14)';
      g.fillRect(X(x) + 2, Y(y + 1) + 2, X(1.5) - 2, 1);
    }
  }
  stains(g, rand, W, H, 24, 25, 110, 0.12);
  // Plinth on the block's roof
  g.fillStyle = '#a48469';
  g.fillRect(0, Y(0.25), W, Y(0) - Y(0.25));
  // Band of windows (dark glass, thin frames, a few curtains) with a sill
  const y0 = 5.2, y1 = 6.1;
  g.fillStyle = '#e2c9ae';
  g.fillRect(0, Y(y0), W, Math.round(0.12 * sy));
  g.fillStyle = '#2a2b2d';
  g.fillRect(0, Y(y1), W, Y(y0) - Y(y1));
  for (let x = 0; x < HALL_TILE[0] - 0.01; x += 1) {
    const glass = rand() < 0.25 ? ['#d9d4c6', '#cdd6dd', '#e6dccb'][Math.floor(rand() * 3)] : rand() < 0.5 ? '#1d2329' : '#2f3a44';
    g.fillStyle = glass;
    g.fillRect(X(x + 0.05), Y(y1 - 0.05), X(0.9), Y(y0 + 0.05) - Y(y1 - 0.05));
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(X(x + 0.1), Y(y1 - 0.08), X(0.25), Y(y0 + 0.4) - Y(y1 - 0.08));
  }
  g.fillStyle = 'rgba(40,28,18,0.35)';
  g.fillRect(0, Y(y1 + 0.08), W, Y(y1) - Y(y1 + 0.08));
  // Rain streaks from the top
  for (let i = 0; i < 26; i++) {
    const x = rand() * W, top = Y(HALL_TILE[1]), len = (2 + rand() * 6) * sy;
    const gr = g.createLinearGradient(0, top, 0, top + len);
    gr.addColorStop(0, 'rgba(70,55,40,0.16)');
    gr.addColorStop(1, 'rgba(70,55,40,0)');
    g.fillStyle = gr;
    g.fillRect(x, top, 3 + rand() * 8, len);
  }
  grain(g, rand, W, H, 16000, 0.06);
  const tex = toTexture(c);
  return tex;
}

// ---------- Materials ----------
function solid(color, glow) {
  return new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow });
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    top: texMaterial(shellTopTexture(), 0.22),
    under: texMaterial(shellUnderTexture(), 0.45),
    rib: solid(0xb5a48c, 0.36),
    edge: solid(0xc2b39d, 0.3), // thick edge beams of the shell
    hall: texMaterial(hallTexture(), 0.3),
    trim: solid(0xd6b898, 0.28), // balcony, posts, column, piers
  };
  return mats;
}

// ---------- Geometry ----------
// One triangle, turned so its face agrees with its vertex normals.
function tri(bk, P, Nn, U) {
  const g = cross(sub(P[1], P[0]), sub(P[2], P[0]));
  const s = [0, 1, 2].map((i) => Nn[0][i] + Nn[1][i] + Nn[2][i]);
  for (const i of dot(g, s) >= 0 ? [0, 1, 2] : [0, 2, 1]) {
    bk.pos.push(...P[i]);
    bk.nor.push(...Nn[i]);
    bk.uv.push(...U[i]);
  }
}

// Straight bar along p0 -> p1 ([x, y, z]), w wide, from `top` above the line down to d0
// below it at p0 and d1 at p1 (measured square to the bar), ext longer at both ends.
// The ribs are deeper at the shell's edge (their ends show under it like teeth, photos).
function bar(buckets, key, p0, p1, w, top, d0, d1 = d0, ext = 0) {
  let X = sub(p1, p0);
  if (Math.hypot(...X) < 0.05) return;
  X = unit(X);
  let Z = cross(X, [0, 1, 0]);
  Z = Math.hypot(...Z) < 1e-6 ? [1, 0, 0] : unit(Z);
  const Y = cross(Z, X);
  const at = (p, k, y, side) => p.map((c, i) => c + X[i] * k + Y[i] * y + Z[i] * side * (w / 2));
  const ends = [[p0, -ext, d0], [p1, ext, d1]];
  // c[end][side][0 bottom | 1 top]
  const c = ends.map(([p, k, d]) => [-1, 1].map((side) => [at(p, k, -d, side), at(p, k, top, side)]));
  const mid = [0, 1, 2].map((i) => (c[0][0][0][i] + c[1][1][1][i]) / 2);
  const bk = bucket(buckets, key);
  const quad = (q) => {
    let n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    const fc = [0, 1, 2].map((i) => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4);
    if (dot(n, sub(fc, mid)) < 0) n = n.map((v) => -v);
    const uv = [0, 0];
    tri(bk, [q[0], q[1], q[2]], [n, n, n], [uv, uv, uv]);
    tri(bk, [q[0], q[2], q[3]], [n, n, n], [uv, uv, uv]);
  };
  for (const e of [0, 1]) quad([c[e][0][0], c[e][1][0], c[e][1][1], c[e][0][1]]);
  for (const sd of [0, 1]) quad([c[0][sd][0], c[1][sd][0], c[1][sd][1], c[0][sd][1]]);
  for (const h of [0, 1]) quad([c[0][0][h], c[1][0][h], c[1][1][h], c[0][1][h]]);
}

// The hall's four extreme corners: A south-west (raised), N north-west, F north-east,
// E south-east. Null if the outline doesn't have four distinct ones.
function hallCorners(polygon) {
  const by = (f) => polygon.reduce((m, p) => (f(p) > f(m) ? p : m));
  const A = by(([x, z]) => z - x), F = by(([x, z]) => x - z);
  const N = by(([x, z]) => -x - z), E = by(([x, z]) => x + z);
  const set = new Set([A, N, F, E].map(String));
  return set.size === 4 ? { A, N, F, E } : null;
}

// Shell surface: S(u, v) blends the four corners ([x, y, z]); u runs from the raised
// corner to the north-west one, v from it to the south-east one. Lines of constant u or
// v are straight (that is what makes it a hyperbolic paraboloid).
function shellSurface(A, N, F, E) {
  const at = (u, v) => {
    const a = (1 - u) * (1 - v), n = u * (1 - v), f = u * v, e = (1 - u) * v;
    return [0, 1, 2].map((i) => A[i] * a + N[i] * n + F[i] * f + E[i] * e);
  };
  const du = (u, v) => [0, 1, 2].map((i) => (N[i] - A[i]) * (1 - v) + (F[i] - E[i]) * v);
  const dv = (u, v) => [0, 1, 2].map((i) => (E[i] - A[i]) * (1 - u) + (F[i] - N[i]) * u);
  const normal = (u, v) => {
    const n = unit(cross(dv(u, v), du(u, v)));
    return n[1] < 0 ? n.map((c) => -c) : n;
  };
  return { at, normal };
}

// Top and underside of the shell as smooth sheets, laid with world-metre UVs.
function addShell(buckets, S) {
  const NU = 28, NV = 18;
  const sheet = (key, dy, up, tile) => {
    const bk = bucket(buckets, key);
    const P = (i, j) => {
      const p = S.at(i / NU, j / NV);
      return [p[0], p[1] + dy, p[2]];
    };
    const Nn = (i, j) => {
      const n = S.normal(i / NU, j / NV);
      return up ? n : n.map((c) => -c);
    };
    const U = (p) => [p[0] / tile, p[2] / tile];
    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const ps = q.map(([a, b]) => P(a, b)), ns = q.map(([a, b]) => Nn(a, b)), us = ps.map(U);
        tri(bk, [ps[0], ps[1], ps[2]], [ns[0], ns[1], ns[2]], [us[0], us[1], us[2]]);
        tri(bk, [ps[0], ps[2], ps[3]], [ns[0], ns[2], ns[3]], [us[0], us[2], us[3]]);
      }
    }
  };
  sheet('top', 0, true, 8);
  sheet('under', -SHELL, false, 6);
}

// Ribs under the shell: from each raised edge to the diagonal, straight along the
// surface's own lines; a deeper beam along the diagonal; thick beams on all four edges.
function addRibs(buckets, S, lenU, lenV) {
  const inShell = -(SHELL - 0.08); // a rib's top sits a little into the shell
  const deep = SHELL + 1.1, shallow = SHELL + 0.4; // at the edge | at the diagonal
  let count = 0;
  const nu = Math.max(4, Math.round(lenU / RIB_STEP)), nv = Math.max(4, Math.round(lenV / RIB_STEP));
  for (let k = 1; k < nu; k++) {
    const u = k / nu;
    bar(buckets, 'rib', S.at(u, 0), S.at(u, u), 0.3, inShell, deep, shallow);
    count++;
  }
  for (let k = 1; k < nv; k++) {
    const v = k / nv;
    bar(buckets, 'rib', S.at(0, v), S.at(v, v), 0.3, inShell, deep, shallow);
    count++;
  }
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    bar(buckets, 'rib', S.at(i / steps, i / steps), S.at((i + 1) / steps, (i + 1) / steps), 0.55, inShell, SHELL + 0.85, SHELL + 0.85, 0.03);
  }
  // Edges: a thick rim on the two raised ones, a lighter one on the two low ones
  bar(buckets, 'edge', S.at(0, 0), S.at(1, 0), 0.45, 0.06, 0.75, 0.75, 0.22);
  bar(buckets, 'edge', S.at(0, 0), S.at(0, 1), 0.45, 0.06, 0.75, 0.75, 0.22);
  bar(buckets, 'edge', S.at(1, 0), S.at(1, 1), 0.4, 0.04, 0.6, 0.6, 0.2);
  bar(buckets, 'edge', S.at(0, 1), S.at(1, 1), 0.4, 0.04, 0.6, 0.6, 0.2);
  return count;
}

// The hall's upper part under the shell: walls along the surface's lines (so their tops
// meet the underside in straight lines), a balcony on the west and south, posts, the tall
// column under the diagonal and piers under the low corners.
function addHall(buckets, S, lenU, lenV) {
  const D = BALCONY.depth;
  const U0 = COLUMN_T + D / lenU, V0 = COLUMN_T + D / lenV; // balcony's outer corner on the diagonal
  const U1 = 0.94, V1 = 0.94;
  const under = (u, v) => S.at(u, v)[1] - SHELL;
  const xz = (p) => [p[0], p[2]];

  // Walls: quads from the block's roof up to the underside
  const bk = bucket(buckets, 'hall');
  const centre = S.at((U0 + U1) / 2, (V0 + V1) / 2);
  const wall = (a, b) => {
    const pa = S.at(...a), pb = S.at(...b);
    const ya = under(...a), yb = under(...b);
    const d = flat(sub(pb, pa));
    let n = [d[2], 0, -d[0]];
    const mid = [(pa[0] + pb[0]) / 2, 0, (pa[2] + pb[2]) / 2];
    if (dot(n, sub(mid, [centre[0], 0, centre[2]])) < 0) n = n.map((c) => -c);
    const len = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]);
    const [tw, th] = HALL_TILE;
    const BL = [pa[0], BASE, pa[2]], BR = [pb[0], BASE, pb[2]], TR = [pb[0], yb, pb[2]], TL = [pa[0], ya, pa[2]];
    const uv = (s, y) => [s / tw, (y - BASE) / th];
    tri(bk, [BL, BR, TR], [n, n, n], [uv(0, BASE), uv(len, BASE), uv(len, yb)]);
    tri(bk, [BL, TR, TL], [n, n, n], [uv(0, BASE), uv(len, yb), uv(0, ya)]);
  };
  wall([U0, V0], [U1, V0]); // west
  wall([U0, V0], [U0, V1]); // south
  wall([U1, V0], [U1, V1]); // north
  wall([U0, V1], [U1, V1]); // east

  // Frame at the hall's south-west corner: p along the west wall (north), q along the
  // south wall (east).
  const C0 = xz(S.at(U0, V0));
  const eP = flat(sub(S.at(U1, V0), S.at(U0, V0))), eQ = flat(sub(S.at(U0, V1), S.at(U0, V0)));
  const at = (p, q) => [C0[0] + eP[0] * p + eQ[0] * q, C0[1] + eP[2] * p + eQ[2] * q];
  const box = (p0, p1, q0, q1, y0, y1) => prism(buckets, [at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)], y0, y1, () => ({ key: 'trim' }), 'trim', 'trim');
  // Roof underside above a point of the frame (for posts that rise to the shell)
  const pq = (p, q) => {
    // nearest (u, v): the frame is the surface's own grid, so map back linearly
    const u = U0 + p / lenU, v = V0 + q / lenV;
    return under(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  };

  // Balcony: slab, parapet on the outer edges and at both ends
  const y = BASE + BALCONY.y, W = BALCONY.west, So = BALCONY.south;
  box(-D, W, -D, 0, y, y + 0.3);
  box(-D, 0, 0, So, y, y + 0.3);
  box(-D, W, -D, -D + 0.2, y + 0.3, y + 1.3);
  box(-D, -D + 0.2, -D + 0.2, So, y + 0.3, y + 1.3);
  box(W - 0.2, W, -D + 0.2, 0, y + 0.3, y + 1.3);
  box(-D + 0.2, 0, So - 0.2, So, y + 0.3, y + 1.3);

  // Posts on the outer edges, from the block's roof up to the shell; a beam joins them
  // where there is room under the ribs
  const posts = [];
  for (let p = 5; p <= W - 0.5; p += 5) posts.push([p, -D + 0.1]);
  for (let q = 4.5; q <= So - 0.5; q += 4.5) posts.push([-D + 0.1, q]);
  for (const [p, q] of posts) box(p - 0.22, p + 0.22, q - 0.22, q + 0.22, BASE, pq(p, q) - 0.1);
  const yB = BASE + 6.4;
  const room = (p, q) => pq(p, q) - 0.75 > yB + 0.4;
  if (room(W, -D)) box(-D, W, -D, -D + 0.3, yB, yB + 0.4);
  else if (room(5, -D)) box(-D, 5, -D, -D + 0.3, yB, yB + 0.4);
  if (room(-D, So)) box(-D, -D + 0.3, -D + 0.3, So, yB, yB + 0.4);
  else if (room(-D, 4.5)) box(-D, -D + 0.3, -D + 0.3, 4.5, yB, yB + 0.4);

  // The tall column under the diagonal, at the balcony's outer corner
  const col = S.at(COLUMN_T, COLUMN_T);
  const c = [col[0], col[2]];
  const r = 0.5;
  const ring = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [c[0] + eP[0] * p + eQ[0] * q, c[1] + eP[2] * p + eQ[2] * q]);
  prism(buckets, ring, BASE, col[1] - SHELL - 0.5, () => ({ key: 'trim' }), 'trim', null);

  // Piers under the three low corners
  for (const [u, v] of [[1, 0], [1, 1], [0, 1]]) {
    const pc = S.at(u === 1 ? 0.985 : 0.015, v === 1 ? 0.985 : 0.015);
    const h = 0.8;
    const pr = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([p, q]) => [pc[0] + eP[0] * p + eQ[0] * q, pc[2] + eP[2] * p + eQ[2] * q]);
    prism(buckets, pr, BASE, pc[1] - SHELL + 0.05, () => ({ key: 'trim' }), 'trim', null);
  }
}

// ---------- Main ----------
export function createDograHall(scene, data) {
  const hall = data.buildings.find((b) => b.id === DOGRA_ID);
  const k = hall && hallCorners(hall.polygon);
  if (!k) {
    console.warn('Dogra Hall: outline not found, roof not built');
    return { colliders: [] };
  }
  const cx = (k.A[0] + k.N[0] + k.F[0] + k.E[0]) / 4, cz = (k.A[1] + k.N[1] + k.F[1] + k.E[1]) / 4;
  const move = ([x, z], d, y) => {
    const l = Math.hypot(x - cx, z - cz) || 1;
    return [x + ((x - cx) / l) * d, y, z + ((z - cz) / l) * d];
  };
  const S = shellSurface(move(k.A, BOW_OUT, H_BOW), move(k.N, -LOW_IN, H_LOW), move(k.F, -LOW_IN, H_BACK), move(k.E, -LOW_IN, H_LOW));
  const len = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]);
  const lenU = len(S.at(0, 0), S.at(1, 0)), lenV = len(S.at(0, 0), S.at(0, 1));

  const buckets = {};
  addShell(buckets, S);
  const ribs = addRibs(buckets, S, lenU, lenV);
  addHall(buckets, S, lenU, lenV);

  const m = materials();
  const group = new THREE.Group();
  group.name = 'dogra-hall-roof';
  for (const [key, bk] of Object.entries(buckets)) {
    const mesh = new THREE.Mesh(bucketGeometry(bk), m[key]);
    mesh.name = `dogra-hall-${key}`;
    group.add(mesh);
  }
  scene.add(group);
  console.log(`Dogra Hall: shell roof ${lenU.toFixed(0)} m x ${lenV.toFixed(0)} m, ${ribs} ribs, ${group.children.length} meshes`);
  return { colliders: [] };
}
