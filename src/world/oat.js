// The open-air theatre (OAT) by the SAC in 3D (layout, sources and guesses in oatLayout.js):
// - Shell (pickable, campus.js): the stage building: a stone base, plaster walls with windows,
//   doors to the yard and the entries, and on the stage side a dark backdrop between two
//   pilasters, rising to 10.5 m, with two doors onto the stage.
// - Details (main.js): 29 rows of stone seats in a fan with four aisles of half steps, the
//   stone side walls and the high stone back wall with a parapet, the stair up the back from
//   the footpath, the stage with side steps, the light truss over it, two floodlight masts,
//   the paved orchestra, entries, paths and yard.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial } from './facades.js';
import { bucket, tri, solid, blob, outline, cap, rgb, snapshot, own, meshesOf, circleRing } from './hostelKit.js';
import {
  OAT, toUV, fromUV, polar, sideAt, sidePoint, row, rIn, topY, rakeY, aisleSpans, seatHeight, seatRing,
  stageRing, stageSteps, orchestraRing, stairInfo, stairRing, stairOpening, oatPaths,
} from './oatLayout.js';

const STONE_TILE = 2.4, SEAT_TILE = 2.0, PLASTER_TILE = 4.0, PAVE_TILE = 2.4;
const D2R = Math.PI / 180;

// ---------- Textures ----------
// Random rubble masonry: grey and brown stones in pale mortar (Delhi quartzite).
function stoneTexture() {
  const N = 512, k = N / STONE_TILE;
  const { c, g } = makeCanvas(N, N);
  const rand = random(6101);
  g.fillStyle = '#b9ad9a';
  g.fillRect(0, 0, N, N);
  const cols = [[128, 118, 104], [146, 132, 112], [112, 104, 96], [156, 140, 118], [120, 108, 92], [138, 128, 120]];
  // courses of irregular stones (drawn with wrap-round so it tiles)
  let y = 0;
  while (y < N) {
    const h = (0.16 + rand() * 0.14) * k;
    let x = -rand() * 40;
    while (x < N) {
      const w = (0.22 + rand() * 0.34) * k;
      const [r, gg, b] = cols[Math.floor(rand() * cols.length)];
      const t = (rand() - 0.5) * 22;
      g.fillStyle = `rgb(${r + t},${gg + t},${b + t})`;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
        g.beginPath();
        const x0 = x + dx + 2, y0 = y + dy + 2, x1 = x + dx + w - 2, y1 = y + dy + Math.min(h, N - y + h) - 2;
        g.moveTo(x0 + rand() * 4, y0 + rand() * 3);
        g.lineTo(x1 - rand() * 4, y0 + rand() * 3);
        g.lineTo(x1 - rand() * 3, y1 - rand() * 4);
        g.lineTo(x0 + rand() * 3, y1 - rand() * 4);
        g.closePath();
        g.fill();
      }
      x += w;
    }
    y += h;
  }
  grain(g, rand, N, N, 9000, 0.12);
  return toTexture(c, true);
}

// Seat tops and risers: grey stone slabs, a little worn.
function seatTexture() {
  const N = 512, k = N / SEAT_TILE;
  const { c, g } = makeCanvas(N, N);
  const rand = random(6202);
  g.fillStyle = '#a9a398';
  g.fillRect(0, 0, N, N);
  for (let x = 0; x < N; x += 0.6 * k) {
    const t = (rand() - 0.5) * 16;
    g.fillStyle = `rgb(${170 + t},${164 + t},${152 + t})`;
    g.fillRect(x + 1, 0, 0.6 * k - 2, N);
  }
  for (let i = 0; i < 50; i++) {
    const x = rand() * N, yy = rand() * N, r = 10 + rand() * 40;
    const gr = g.createRadialGradient(x, yy, 0, x, yy, r);
    gr.addColorStop(0, rand() < 0.5 ? 'rgba(80,70,60,0.10)' : 'rgba(255,250,240,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, yy - r, 2 * r, 2 * r);
  }
  grain(g, rand, N, N, 7000, 0.1);
  return toTexture(c, true);
}

function plasterTexture() {
  const N = 512;
  const { c, g } = makeCanvas(N, N);
  const rand = random(6303);
  g.fillStyle = 'rgb(226,208,196)';
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 40; i++) {
    const x = rand() * N, y = rand() * N, r = 30 + rand() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rand() < 0.5 ? 'rgba(255,245,240,0.06)' : 'rgba(70,40,30,0.06)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  grain(g, rand, N, N, 5000, 0.07);
  return toTexture(c, true);
}

function pavingTexture() {
  const N = 512, k = N / PAVE_TILE;
  const { c, g } = makeCanvas(N, N);
  const rand = random(6404);
  g.fillStyle = '#a8977f';
  g.fillRect(0, 0, N, N);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const t = (rand() - 0.5) * 20;
    g.fillStyle = `rgb(${196 + t},${178 + t},${150 + t})`;
    g.fillRect(i * 0.6 * k + 2, j * 0.6 * k + 2, 0.6 * k - 4, 0.6 * k - 4);
  }
  grain(g, rand, N, N, 6000, 0.1);
  return toTexture(c, true);
}

// The stage's backdrop: dark grey-blue, faint vertical panels.
function backdropTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(6505);
  g.fillStyle = '#2f343b';
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) {
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x, 0, 2, H);
    g.fillStyle = 'rgba(255,255,255,0.04)';
    g.fillRect(x + 2, 0, 2, H);
  }
  grain(g, rand, W, H, 4000, 0.06);
  return toTexture(c, true);
}

function windowTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#d5cdab';
  g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#5b6a66');
  gr.addColorStop(1, '#232a29');
  g.fillStyle = gr;
  for (const [x, y, w, h] of [[14, 14, 108, 228], [134, 14, 108, 228]]) g.fillRect(x, y, w, h);
  g.fillStyle = '#d5cdab';
  g.fillRect(14, 90, 228, 8);
  g.fillStyle = 'rgba(220,235,240,0.14)';
  g.beginPath(); g.moveTo(30, 240); g.lineTo(90, 20); g.lineTo(120, 20); g.lineTo(60, 240); g.fill();
  g.strokeStyle = '#8d8670';
  g.lineWidth = 6;
  g.strokeRect(3, 3, W - 6, H - 6);
  return toTexture(c);
}

function doorTexture() {
  const W = 256, H = 384;
  const { c, g } = makeCanvas(W, H);
  const rand = random(6606);
  g.fillStyle = '#c9c1ad';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#5a4030';
  g.fillRect(12, 12, W - 24, H - 12);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '30,20,10' : '120,90,60'},0.15)`; g.fillRect(12 + rand() * (W - 24), 12 + rand() * (H - 12), 1, 6 + rand() * 20); }
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(W / 2 - 2, 12, 4, H - 12);
  for (const x of [26, W / 2 + 14]) for (const y of [30, 200]) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(x, y, W / 2 - 40, 150); }
  g.fillStyle = '#c8b37a';
  g.fillRect(W / 2 - 14, 200, 6, 30);
  g.fillRect(W / 2 + 8, 200, 6, 30);
  return toTexture(c);
}

let mats = null;
function materials() {
  if (mats) return mats;
  const seatTex = seatTexture();
  mats = {
    stone: texMaterial(stoneTexture(), 0.25),
    seat: texMaterial(seatTex, 0.28),
    riser: texMaterial(seatTex, 0.06, { color: 0x8f897f }), // the rows' fronts, in shade
    plaster: texMaterial(plasterTexture(), 0.3),
    paving: texMaterial(pavingTexture(), 0.25),
    backdrop: texMaterial(backdropTexture(), 0.15),
    win: texMaterial(windowTexture(), 0.3),
    door: texMaterial(doorTexture(), 0.3),
  };
  return mats;
}

// ---------- Geometry helpers ----------
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm3 = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const at = (p, y) => [p[0], y, p[1]];

// A quad p0..p3 (3D, in order round it) facing `want`, textured with uv0..uv3.
function quad(bk, p, uv, want) {
  let n = norm3(cross(sub3(p[1], p[0]), sub3(p[2], p[0])));
  if (dot3(n, want) < 0) { p = [p[0], p[3], p[2], p[1]]; uv = [uv[0], uv[3], uv[2], uv[1]]; n = [-n[0], -n[1], -n[2]]; }
  tri(bk, p[0], p[1], p[2], n, uv[0], uv[1], uv[2]);
  tri(bk, p[0], p[2], p[3], n, uv[0], uv[2], uv[3]);
}
// Same, in one colour (parts bucket).
function cquad(bk, p, col, want) {
  let n = norm3(cross(sub3(p[1], p[0]), sub3(p[2], p[0])));
  if (dot3(n, want) < 0) { p = [p[0], p[3], p[2], p[1]]; n = [-n[0], -n[1], -n[2]]; }
  for (const t of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) {
    bk.pos.push(...t[0], ...t[1], ...t[2]);
    for (let i = 0; i < 3; i++) { bk.nor.push(...n); bk.col.push(...col); }
  }
}
// Flat quad (facing up) textured in world metres.
const topUV = (p, s) => p.map((q) => [q[0] / s, -q[2] / s]);
function hquad(bk, p, s) { quad(bk, p, topUV(p, s), [0, 1, 0]); }
// Upright quad between ground points a and b, from heights ya0/yb0 to ya1/yb1, facing `want`,
// u from ua to ub (m), textured in metres / s.
function wall(bk, a, b, ya0, ya1, yb0, yb1, ua, ub, s, want) {
  quad(bk, [at(a, ya0), at(b, yb0), at(b, yb1), at(a, ya1)], [[ua / s, ya0 / s], [ub / s, yb0 / s], [ub / s, yb1 / s], [ua / s, ya1 / s]], [want[0], 0, want[1]]);
}
const radial = (phi) => { const [x0, z0] = polar(0, 0), [x1, z1] = polar(1, phi); return [x1 - x0, z1 - z0]; };
const tangent = (phi) => { const [x, z] = radial(phi + 90); return [x, z]; }; // towards larger φ

// ---------- Shell: the stage building ----------
const COL = {
  coping: rgb('#ddd2c4'), copingFace: rgb('#d2c6b6'), roof: rgb('#8e8a84'), wallTop: rgb('#cfc3b0'),
  stageTop: rgb('#5d4c3e'), stageSide: rgb('#2f2c2a'), pilaster: rgb('#e2d6c8'), tread: rgb('#a39d92'),
};

function stageHouse(B, b) {
  const H = OAT.house, PL = bucket(B, 'plaster'), ST = bucket(B, 'stone'), P = bucket(B, 'parts');
  const W = bucket(B, 'win'), DR = bucket(B, 'door'), BD = bucket(B, 'backdrop');
  const { ring, edges } = outline(b.polygon);
  const top = H.low + 0.5; // parapet
  // the front edge: the one with the largest u (towards the seats)
  let front = 0, best = -Infinity;
  edges.forEach((e, i) => { const m = toUV((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)[0]; if (m > best) [best, front] = [m, i]; });
  const longestBack = edges.reduce((bi, e, i) => (i !== front && e.len > edges[bi].len ? i : bi), front === 0 ? 1 : 0);
  edges.forEach((e, i) => {
    if (e.len < 0.05) return;
    // a and b as seen from outside: left to right
    const want = [e.nx, e.nz];
    const lr = (e.b[0] - e.a[0]) * e.nz - (e.b[1] - e.a[1]) * e.nx < 0 ? [e.b, e.a] : [e.a, e.b];
    const pt = (s, o = 0) => [lr[0][0] + (lr[1][0] - lr[0][0]) * (s / e.len) + e.nx * o, lr[0][1] + (lr[1][1] - lr[0][1]) * (s / e.len) + e.nz * o];
    if (i !== front) {
      wall(ST, pt(0), pt(e.len), 0, H.base, 0, H.base, 0, e.len, STONE_TILE, want);
      wall(PL, pt(0), pt(e.len), H.base, top, H.base, top, 0, e.len, PLASTER_TILE, want);
      const n = Math.floor((e.len - 0.8) / 3.2);
      for (let k = 0; k < n; k++) {
        const s = (e.len - n * 3.2) / 2 + k * 3.2 + 1.0;
        const isDoor = i === longestBack && k === Math.floor(n / 2);
        if (isDoor) quad(DR, [at(pt(s - 0.4, 0.03), 0), at(pt(s + 1.6, 0.03), 0), at(pt(s + 1.6, 0.03), 2.4), at(pt(s - 0.4, 0.03), 2.4)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
        else quad(W, [at(pt(s, 0.03), 1.3), at(pt(s + 1.2, 0.03), 1.3), at(pt(s + 1.2, 0.03), 2.6), at(pt(s, 0.03), 2.6)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
        quad(W, [at(pt(s, 0.03), 4.0), at(pt(s + 1.2, 0.03), 4.0), at(pt(s + 1.2, 0.03), 5.3), at(pt(s, 0.03), 5.3)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
        solid(P, [pt(s - 0.1, 0), pt(s + 1.3, 0), pt(s + 1.3, 0.12), pt(s - 0.1, 0.12)], 3.95, 4.0, '#d8d0c2'); // sill
      }
      return;
    }
    // Front: wings with a door and windows, the backdrop between pilasters in the middle
    const vOf = (s) => toUV(...pt(s))[1];
    const sv = (v) => { // s where the front reaches v
      const v0 = vOf(0), v1 = vOf(e.len);
      return ((v - v0) / (v1 - v0)) * e.len;
    };
    const sA = Math.min(sv(-H.highHalf), sv(H.highHalf)), sB = Math.max(sv(-H.highHalf), sv(H.highHalf));
    for (const [s0, s1] of [[0, sA], [sB, e.len]]) {
      wall(ST, pt(s0), pt(s1), 0, H.base, 0, H.base, s0, s1, STONE_TILE, want);
      wall(PL, pt(s0), pt(s1), H.base, top, H.base, top, s0, s1, PLASTER_TILE, want);
      const m = (s0 + s1) / 2;
      quad(DR, [at(pt(m - 0.9, 0.03), 0), at(pt(m + 0.9, 0.03), 0), at(pt(m + 0.9, 0.03), 2.4), at(pt(m - 0.9, 0.03), 2.4)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
      for (const s of [s0 + 1.0, m - 0.6, s1 - 2.2]) {
        if (s < s0 + 0.5 || s + 1.2 > s1 - 0.5) continue;
        quad(W, [at(pt(s, 0.03), 4.0), at(pt(s + 1.2, 0.03), 4.0), at(pt(s + 1.2, 0.03), 5.3), at(pt(s, 0.03), 5.3)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
      }
    }
    // the backdrop (from the stage floor), plaster band over it, stone below the stage
    wall(ST, pt(sA), pt(sB), 0, OAT.stage.h, 0, OAT.stage.h, sA, sB, STONE_TILE, want);
    wall(BD, pt(sA), pt(sB), OAT.stage.h, 9.6, OAT.stage.h, 9.6, sA, sB, 3, want);
    wall(PL, pt(sA), pt(sB), 9.6, H.high + 0.5, 9.6, H.high + 0.5, sA, sB, PLASTER_TILE, want);
    for (const v of [-7, 7]) { // doors onto the stage
      const s = sv(v);
      quad(DR, [at(pt(s - 0.8, 0.03), OAT.stage.h), at(pt(s + 0.8, 0.03), OAT.stage.h), at(pt(s + 0.8, 0.03), OAT.stage.h + 2.5), at(pt(s - 0.8, 0.03), OAT.stage.h + 2.5)], [[0, 0], [1, 0], [1, 1], [0, 1]], [e.nx, 0, e.nz]);
    }
    for (const s of [sA, sB]) solid(P, [pt(s - 0.45, -0.05), pt(s + 0.45, -0.05), pt(s + 0.45, 0.4), pt(s - 0.45, 0.4)], 0, H.high + 0.6, '#e2d6c8'); // pilasters
    solid(P, [pt(sA, -0.05), pt(sB, -0.05), pt(sB, 0.3), pt(sA, 0.3)], 9.45, 9.65, '#d9cdbd'); // a cornice under the band
  });
  // Roof and parapet coping
  cap(P, ring, H.low, true, COL.roof);
  edges.forEach((e) => {
    const a = e.a, bb = e.b, n = [e.nx, e.nz];
    const ai = [a[0] - n[0] * 0.25, a[1] - n[1] * 0.25], bi = [bb[0] - n[0] * 0.25, bb[1] - n[1] * 0.25];
    cquad(P, [at(a, top), at(bb, top), at(bi, top), at(ai, top)], COL.coping, [0, 1, 0]);
    cquad(P, [at(ai, H.low), at(bi, H.low), at(bi, top), at(ai, top)], COL.copingFace, [-n[0], 0, -n[1]]);
  });
  // The tower behind the backdrop (6.5 -> 10.5 m)
  const t = [fromUV(H.towerBack, -H.highHalf), fromUV(OAT.stage.back, -H.highHalf), fromUV(OAT.stage.back, H.highHalf), fromUV(H.towerBack, H.highHalf)];
  const tTop = H.high + 0.5;
  const sides = [[t[0], t[1]], [t[2], t[3]], [t[3], t[0]]];
  for (const [a, c] of sides) {
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    const [cx, cz] = fromUV((H.towerBack + OAT.stage.back) / 2, 0);
    wall(PL, a, c, H.low, tTop, H.low, tTop, 0, Math.hypot(c[0] - a[0], c[1] - a[1]), PLASTER_TILE, [mx - cx, mz - cz]);
  }
  cap(P, t, H.high, true, COL.roof);
  const { edges: te } = outline(t);
  te.forEach((e) => {
    const n = [e.nx, e.nz];
    const ai = [e.a[0] - n[0] * 0.25, e.a[1] - n[1] * 0.25], bi = [e.b[0] - n[0] * 0.25, e.b[1] - n[1] * 0.25];
    cquad(P, [at(e.a, tTop), at(e.b, tTop), at(bi, tTop), at(ai, tTop)], COL.coping, [0, 1, 0]);
    cquad(P, [at(ai, H.high), at(bi, H.high), at(bi, tTop), at(ai, tTop)], COL.copingFace, [-n[0], 0, -n[1]]);
  });
}

function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    stageHouse(B, b);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'oat');
}

// ---------- Details ----------
// One run of seat (or a half-step) between radii r0 and r1, angles a (at r0) and b (at r1).
function seatRun(SE, RS, P, r0, r1, a0, a1, b0, b1, y, yLow) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(a1 - a0), Math.abs(b1 - b0)) / 1.5));
  for (let i = 0; i < n; i++) {
    const fa = a0 + ((a1 - a0) * i) / n, fa2 = a0 + ((a1 - a0) * (i + 1)) / n;
    const fb = b0 + ((b1 - b0) * i) / n, fb2 = b0 + ((b1 - b0) * (i + 1)) / n;
    const p = [at(polar(r0, fa), y), at(polar(r0, fa2), y), at(polar(r1, fb2), y), at(polar(r1, fb), y)];
    hquad(SE, p, SEAT_TILE);
    // riser at r0, facing the stage
    const [ax, az] = radial((fa + fa2) / 2);
    const u0 = r0 * fa * D2R, u1 = r0 * fa2 * D2R;
    quad(RS, [at(polar(r0, fa), yLow), at(polar(r0, fa2), yLow), at(polar(r0, fa2), y), at(polar(r0, fa), y)],
      [[u0 / SEAT_TILE, yLow / SEAT_TILE], [u1 / SEAT_TILE, yLow / SEAT_TILE], [u1 / SEAT_TILE, y / SEAT_TILE], [u0 / SEAT_TILE, y / SEAT_TILE]], [-ax, 0, -az]);
    // a darker line at the front edge of each seat
    cquad(P, [at(polar(r0 - 0.005, fa), y - 0.04), at(polar(r0 - 0.005, fa2), y - 0.04), at(polar(r0 - 0.005, fa2), y + 0.002), at(polar(r0 - 0.005, fa), y + 0.002)], COL.tread, [-ax, 0, -az]);
  }
}

function seats(B) {
  const SE = bucket(B, 'seat'), RS = bucket(B, 'riser'), P = bucket(B, 'parts');
  const t = OAT.tier;
  for (let k = 0; k < t.n; k++) {
    const R = row(k), yPrev = k * t.rise;
    const s0 = sideAt('south', 'in', R.r0), n0 = sideAt('north', 'in', R.r0);
    const s1 = sideAt('south', 'in', R.r1), n1 = sideAt('north', 'in', R.r1);
    if (k === t.n - 1) { seatRun(SE, RS, P, R.r0, R.r1, s0, n0, s1, n1, R.y, yPrev); continue; }
    const A0 = aisleSpans(R.r0), A1 = aisleSpans(R.r1);
    const rm = R.r0 + t.tread / 2, Am = aisleSpans(rm);
    // seats between the aisles
    const cuts0 = [s0, ...A0.flat(), n0], cuts1 = [s1, ...A1.flat(), n1];
    for (let i = 0; i < cuts0.length; i += 2) seatRun(SE, RS, P, R.r0, R.r1, cuts0[i], cuts0[i + 1], cuts1[i], cuts1[i + 1], R.y, yPrev);
    // aisles: two half steps, and the seats' sides beside the lower one
    A0.forEach((a, i) => {
      const am = Am[i], a1 = A1[i];
      seatRun(SE, RS, P, R.r0, rm, a[0], a[1], am[0], am[1], R.y - t.rise / 2, yPrev);
      seatRun(SE, RS, P, rm, R.r1, am[0], am[1], a1[0], a1[1], R.y, R.y - t.rise / 2);
      for (const [j, sg] of [[0, 1], [1, -1]]) { // side faces, facing into the aisle
        const pA = polar(R.r0, a[j]), pB = polar(rm, am[j]);
        const [tx, tz] = tangent((a[j] + am[j]) / 2);
        quad(SE, [at(pA, R.y - t.rise / 2), at(pB, R.y - t.rise / 2), at(pB, R.y), at(pA, R.y)], [[0, 0], [0.27, 0], [0.27, 0.075], [0, 0.075]], [tx * sg, 0, tz * sg]);
      }
    });
  }
}

// Stone walls: the two side walls (sloping tops) and the back wall with its parapet; ranged
// pieces for collision.
function walls(B, ranged) {
  const ST = bucket(B, 'stone'), P = bucket(B, 'parts');
  const t = OAT.tier, par = OAT.parapet, R = OAT.R, ri = rIn(), yTop = topY() + par;
  const wallTop = (r) => Math.min(yTop, rakeY(r) + par);
  for (const side of ['north', 'south']) {
    const sg = side === 'north' ? 1 : -1;
    const rs = [];
    for (let r = t.r0; r < R; r += t.tread) rs.push(r);
    rs.push(R);
    for (let i = 0; i < rs.length - 1; i++) {
      const r0 = rs[i], r1 = rs[i + 1];
      const o0 = sidePoint(side, 'out', r0), o1 = sidePoint(side, 'out', Math.min(r1, R));
      const i0 = sidePoint(side, 'in', r0), i1 = sidePoint(side, 'in', Math.min(r1, ri));
      const y0 = wallTop(r0), y1 = wallTop(r1);
      const ph = sideAt(side, 'out', (r0 + r1) / 2);
      const [tx, tz] = tangent(ph); // + towards larger φ (outward for the north side)
      const out = [tx * sg, tz * sg], inn = [-tx * sg, -tz * sg];
      wall(ST, o0, o1, 0, y0, 0, y1, r0, r1, STONE_TILE, out);
      const yRow = row(Math.min(t.n - 1, i)).y;
      wall(ST, i0, i1, yRow, y0, yRow, y1, r0, r1, STONE_TILE, inn);
      cquad(P, [at(o0, y0), at(o1, y1), at(i1, y1), at(i0, y0)], COL.wallTop, [0, 1, 0]);
      ranged.push({ polygon: [o0, o1, i1, i0], minH: 0, h: Math.max(y0, y1) });
      if (i === 0) wall(ST, o0, i0, 0, y0, 0, y0, 0, OAT.wall, STONE_TILE, radial(ph).map((v) => -v)); // front end
    }
  }
  // Back wall: the outer face up to the parapet's top, the parapet's inner face, coping; an
  // opening at the top of the stair
  const a0 = sideAt('south', 'out', R), a1 = sideAt('north', 'out', R);
  const op = stairOpening().phi;
  const n = Math.ceil((a1 - a0) / 1.2);
  const cuts = [];
  for (let i = 0; i <= n; i++) cuts.push(a0 + ((a1 - a0) * i) / n);
  for (const p of op) if (!cuts.includes(p)) cuts.push(p);
  cuts.sort((p, q) => p - q);
  for (let i = 0; i < cuts.length - 1; i++) {
    const f0 = cuts[i], f1 = cuts[i + 1], fm = (f0 + f1) / 2;
    const inOpening = fm > op[0] && fm < op[1];
    const yT = inOpening ? topY() : yTop;
    const o0 = polar(R, f0), o1 = polar(R, f1), i0 = polar(ri, f0), i1 = polar(ri, f1);
    const [rx, rz] = radial(fm);
    wall(ST, o0, o1, 0, yT, 0, yT, R * f0 * D2R, R * f1 * D2R, STONE_TILE, [rx, rz]);
    if (!inOpening) wall(ST, i0, i1, topY(), yTop, topY(), yTop, R * f0 * D2R, R * f1 * D2R, STONE_TILE, [-rx, -rz]);
    cquad(P, [at(o0, yT), at(o1, yT), at(i1, yT), at(i0, yT)], inOpening ? COL.tread : COL.wallTop, [0, 1, 0]);
    ranged.push({ polygon: [o0, o1, i1, i0], minH: 0, h: yT });
  }
  for (const f of op) { // the opening's sides
    const [tx, tz] = tangent(f);
    const sgn = f === op[0] ? 1 : -1;
    wall(ST, polar(R, f), polar(ri, f), topY(), yTop, topY(), yTop, 0, OAT.wall, STONE_TILE, [tx * sgn, tz * sgn]);
  }
  // Pilasters (buttresses) on the outer face every ~9 m, below the stair's reach
  const S = stairInfo();
  for (let f = a0 + 4; f < a1 - 2; f += 10) {
    const s = (OAT.stair.phi0 - f) * D2R * S.rm;
    if (s > -1.5 && s < S.len + 1.5) continue;
    const p = [polar(R - 0.05, f - 0.5), polar(R - 0.05, f + 0.5), polar(R + 0.45, f + 0.5), polar(R + 0.45, f - 0.5)];
    solid(P, p, 0, yTop - 0.4, '#a2968a');
  }
}

// The stair up the outside of the back wall, with a stone parapet.
function stair(B, floors, ranged) {
  const ST = bucket(B, 'stone'), SE = bucket(B, 'seat'), P = bucket(B, 'parts');
  const st = OAT.stair, S = stairInfo();
  const rIn0 = st.r0, rP = st.r1 - st.parapet, rO = st.r1;
  const yLin = (s) => Math.min(topY(), Math.max(0, s < S.fl ? (s / S.fl) * st.flight * st.rise : s < S.fl + st.landing ? st.flight * st.rise : st.flight * st.rise + ((s - S.fl - st.landing) / S.fl) * st.flight * st.rise));
  const parTop = (s) => yLin(s) + OAT.parapet;
  // treads and risers: one per step (landings as one piece)
  const marks = [0];
  for (let s = st.step; s < S.fl - 1e-6; s += st.step) marks.push(s);
  marks.push(S.fl, S.fl + st.landing);
  for (let s = S.fl + st.landing + st.step; s < 2 * S.fl + st.landing - 1e-6; s += st.step) marks.push(s);
  marks.push(2 * S.fl + st.landing, S.len);
  let yPrev = 0;
  for (let i = 0; i < marks.length - 1; i++) {
    const s0 = marks[i], s1 = marks[i + 1], y = S.yAt(s0 + 1e-4);
    const f0 = S.phiAt(s0), f1 = S.phiAt(s1);
    hquad(SE, [at(polar(rIn0, f0), y), at(polar(rP, f0), y), at(polar(rP, f1), y), at(polar(rIn0, f1), y)], SEAT_TILE);
    const [tx, tz] = tangent(f0); // the riser faces down the stair (towards larger φ)
    quad(bucket(B, 'riser'), [at(polar(rIn0, f0), yPrev), at(polar(rP, f0), yPrev), at(polar(rP, f0), y), at(polar(rIn0, f0), y)], [[0, yPrev / 2], [1, yPrev / 2], [1, y / 2], [0, y / 2]], [tx, 0, tz]);
    // the parapet's inner face from the tread up (or the stair's open side at the bottom)
    const par = s1 > 1.5;
    const [rx, rz] = radial((f0 + f1) / 2);
    if (par) wall(ST, polar(rP, f0), polar(rP, f1), y, parTop(s0), y, parTop(s1), s0, s1, STONE_TILE, [-rx, -rz]);
    wall(ST, polar(par ? rO : rP, f0), polar(par ? rO : rP, f1), 0, par ? parTop(s0) : y, 0, par ? parTop(s1) : y, s0, s1, STONE_TILE, [rx, rz]);
    if (par) {
      cquad(P, [at(polar(rP, f0), parTop(s0)), at(polar(rO, f0), parTop(s0)), at(polar(rO, f1), parTop(s1)), at(polar(rP, f1), parTop(s1))], COL.wallTop, [0, 1, 0]);
      ranged.push({ polygon: [polar(rP - 0.02, f0), polar(rO, f0), polar(rO, f1), polar(rP - 0.02, f1)], minH: 0, h: Math.max(parTop(s0), parTop(s1)) });
    }
    yPrev = y;
  }
  // the top end: a stone end wall up to the parapet
  const fe = S.phiAt(S.len);
  const [tx, tz] = tangent(fe);
  wall(ST, polar(rIn0, fe), polar(rO, fe), 0, topY() + OAT.parapet, 0, topY() + OAT.parapet, 0, rO - rIn0, STONE_TILE, [-tx, -tz]);
  cquad(P, [at(polar(rIn0, fe), topY() + OAT.parapet), at(polar(rO, fe), topY() + OAT.parapet), at(polar(rO, fe - 0.35), topY() + OAT.parapet), at(polar(rIn0, fe - 0.35), topY() + OAT.parapet)], COL.wallTop, [0, 1, 0]);
  solid(P, [polar(rIn0, fe), polar(rO, fe), polar(rO, fe - 0.35), polar(rIn0, fe - 0.35)], 0, topY() + OAT.parapet - 0.01, '#9c9183');
  ranged.push({ polygon: [polar(rIn0, fe), polar(rO, fe), polar(rO, fe - 0.35), polar(rIn0, fe - 0.35)], minH: 0, h: topY() + OAT.parapet });
  // floors: the stair, and the opening through the parapet
  floors.push({ polygon: stairOpening().ring, y: topY() });
  floors.push({ polygon: stairRing(), at: (x, z) => S.yAt(S.sOf(x, z)) });
}

// The stage, its side steps and the light truss over its front.
function stage(B, floors, colliders) {
  const P = bucket(B, 'parts');
  const s = OAT.stage;
  const ring = stageRing();
  solid(P, ring, 0, s.h - 0.005, '#2f2c2a');
  cap(P, ring, s.h, true, COL.stageTop);
  // a light nosing round the front edge
  for (let i = 1; i < ring.length - 2; i++) {
    const a = ring[i], b = ring[i + 1];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, [cx, cz] = OAT.C;
    cquad(P, [at(a, s.h - 0.08), at(b, s.h - 0.08), at(b, s.h + 0.002), at(a, s.h + 0.002)], rgb('#8a7f72'), [mx - cx, 0, mz - cz]);
  }
  floors.push({ polygon: ring, y: s.h });
  for (const st of stageSteps()) {
    solid(P, st.ring, 0, st.y - 0.005, '#8f897e');
    cap(P, st.ring, st.y, true, COL.tread);
    floors.push({ polygon: st.ring, y: st.y });
  }
  // Light truss: two square towers and a beam, with spotlights under it
  const T = OAT.truss, al = '#b9bdc1', half = T.size / 2;
  const box = (u, v, y0, y1) => {
    const c = [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]].map(([a, b]) => fromUV(a, b));
    for (const p of c) blob(P, new THREE.CylinderGeometry(0.03, 0.03, y1 - y0, 6), p[0], (y0 + y1) / 2, p[1], al);
    for (let y = y0; y < y1 - 0.3; y += 0.5) { // zig-zag braces on each face
      for (let k = 0; k < 4; k++) {
        const pa = c[k], pb = c[(k + 1) % 4];
        rod3(P, [pa[0], y, pa[1]], [pb[0], y + 0.5, pb[1]], 0.015, al);
      }
    }
  };
  for (const sg of [1, -1]) {
    box(T.u, sg * T.v, 0, T.h + T.size);
    const [x, z] = fromUV(T.u, sg * T.v);
    blob(P, new THREE.BoxGeometry(0.8, 0.12, 0.8), x, 0.06, z, '#55595c');
    colliders.push(circleRing(x, z, 0.5, 8));
  }
  // the beam across: four chords and braces
  const chords = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [du, dy] of chords) {
    const a = fromUV(T.u + du, -T.v), b = fromUV(T.u + du, T.v);
    rod3(P, [a[0], T.h + half + dy, a[1]], [b[0], T.h + half + dy, b[1]], 0.035, al);
  }
  const span = 2 * T.v, nb = Math.round(span / 0.5);
  for (let i = 0; i < nb; i++) {
    const v0 = -T.v + (span * i) / nb, v1 = -T.v + (span * (i + 1)) / nb;
    for (const [du, dy, du2, dy2] of [[-half, -half, -half, half], [half, -half, half, half], [-half, -half, half, -half], [-half, half, half, half]]) {
      const a = fromUV(T.u + du, v0), b = fromUV(T.u + du2, v1);
      rod3(P, [a[0], T.h + half + dy, a[1]], [b[0], T.h + half + dy2, b[1]], 0.015, al);
    }
  }
  // spotlights hanging under the beam, aimed back at the stage
  for (let i = 0; i < 8; i++) {
    const v = -T.v + 1.6 + (i * (2 * T.v - 3.2)) / 7;
    const [x, z] = fromUV(T.u, v), [tx, tz] = fromUV(5.5, v * 0.7); // aimed at the stage
    const geo = new THREE.CylinderGeometry(0.1, 0.14, 0.42, 10);
    const dir = new THREE.Vector3(tx - x, OAT.stage.h + 1.5 - (T.h - 0.35), tz - z).normalize();
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    blob(P, geo, x, T.h - 0.35, z, '#222426');
    rod3(P, [x, T.h - 0.2, z], [x, T.h, z], 0.02, '#333');
  }
}

function rod3(P, a, b, r, hex) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = v.length();
  if (len < 1e-4) return;
  const geo = new THREE.CylinderGeometry(r, r, len, 5);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
  blob(P, geo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, hex);
}

// Floodlight masts just outside the back corners, aimed at the stage.
function masts(B, colliders) {
  const P = bucket(B, 'parts');
  for (const side of ['north', 'south']) {
    const f = sideAt(side, 'out', OAT.R) + (side === 'north' ? -1.6 : 1.6);
    const [x, z] = polar(OAT.R + 1.8, f);
    blob(P, new THREE.CylinderGeometry(0.12, 0.22, OAT.masts, 10), x, OAT.masts / 2, z, '#8d9497');
    blob(P, new THREE.CylinderGeometry(0.35, 0.35, 0.8, 10), x, 0.4, z, '#a9a49b');
    const [cx, cz] = OAT.C;
    const a = Math.atan2(cx - x, cz - z);
    const frame = new THREE.BoxGeometry(2.6, 0.08, 0.08);
    frame.rotateY(a);
    for (const y of [OAT.masts - 0.2, OAT.masts + 0.7]) blob(P, frame.clone(), x, y, z, '#6b7175');
    for (let i = 0; i < 6; i++) {
      const dx = -1.0 + (i % 3) * 1.0, y = OAT.masts + (i < 3 ? 0.05 : 0.95);
      const lx = x + Math.cos(a) * dx, lz = z - Math.sin(a) * dx;
      const h = new THREE.BoxGeometry(0.7, 0.55, 0.18);
      h.rotateX(0.35);
      h.rotateY(a);
      blob(P, h, lx, y, lz, '#3b3f42');
      const f2 = new THREE.BoxGeometry(0.6, 0.45, 0.02);
      f2.rotateX(0.35);
      f2.rotateY(a);
      blob(P, f2, lx + Math.sin(a) * 0.1, y - 0.03, lz + Math.cos(a) * 0.1, '#fff6d8');
    }
    colliders.push(circleRing(x, z, 0.45, 8));
  }
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  if (!list.length) return { colliders, floors, avoid, ranged, ceilings };
  stage(B, floors, colliders);
  stair(B, floors, ranged);
  floors.push({ polygon: seatRing(), at: (x, z) => seatHeight(x, z) });
  seats(B);
  walls(B, ranged);
  masts(B, colliders);
  // paving: the orchestra, the paths and the yard
  const PV = bucket(B, 'paving');
  cap(PV, orchestraRing(), 0.04, true, null, PAVE_TILE);
  const paths = oatPaths();
  for (const ring of [paths.north, paths.south, paths.yard]) cap(PV, ring, 0.03, true, null, PAVE_TILE);
  // trees stay off the theatre, its paths and the yard
  const { ring: or, edges: oe } = outline(OAT.outline);
  avoid.push(or.map((p, i) => { const e = oe[i], e2 = oe[(i + or.length - 1) % or.length]; return [p[0] + (e.nx + e2.nx) * 2.5, p[1] + (e.nz + e2.nz) * 2.5]; }));
  avoid.push(paths.north, paths.south, paths.yard, stairRing());
  const meshes = meshesOf(B, materials(), null, 'oat-details');
  for (const m of meshes) scene.add(m);
  console.log(`OAT: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const oat = { shell, details };
