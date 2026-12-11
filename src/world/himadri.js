// Himadri, from the owner's photo `50459772987_776b9e686f_h.jpg` (11 Dec 2026); the owner
// said Sahyadri and Kailash look the same with their own names.
// - Exposed red brick, a thin white concrete band at every floor, windows set deep in
//   cream concrete frames with a brick fin beside each, grey drainpipes, a few AC units.
// - Entrance porch on the front face: a raised floor with steps and steel railings, brick
//   piers, a concrete beam and brick parapet with the blue Hindi + English board standing
//   on it, glass doors, the Indian flag and a hostel flag on the porch roof, a dish,
//   clipped shrubs and pots.
// - Flat roofs with a stair room and black tanks.
// Himadri is OSM's round core and its four wings (moved earlier at the owner's request);
// its porch is on the south wing. Storeys are a guess from the photo (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { wallEnds } from './hostelLayout.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots,
} from './hostelKit.js';

const PLINTH = 0.45, FLOOR = 3.2, FLOORS = 7;
const fl = (k) => PLINTH + k * FLOOR;
const TOP = fl(FLOORS) + 1.0; // 23.85 m
const PARAPET_IN = 0.8;
const MOD = 3.4, TILE = 4 * MOD;
const PORCH = { width: 7, depth: 4.5, floor: 0.6, beam: [3.7, 4.3], parapet: 5.3 };

const BRICK = ['#b5604a', '#a9553f', '#bd6a52', '#a24f3b', '#b85f47', '#c27258', '#ad5a44'];
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4', '#8fa6bf', '#d9c7a3'];

// ---------- Textures ----------
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = '#cdbcab';
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * sx)));
  const bw = W / n, ch = 0.075 * sy;
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      g.fillStyle = BRICK[Math.floor(rand() * BRICK.length)];
      g.fillRect(x + 0.7, y - ch + 1, bw - 1.4, ch - 1.7);
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 45000), 25, 160, 0.13);
  grain(g, rand, W, H, Math.round((W * H) / 80), 0.07);
}

// A window deep in a cream frame, with the shadow of the brick fin on its right.
function deepWindow(P, g, rand, x0, k) {
  const f = fl(k), x1 = x0 + 1.3, y0 = f + 0.9, y1 = f + 2.3;
  g.fillStyle = 'rgba(45,22,12,0.28)';
  g.fillRect(P.X(x1 + 0.16), P.Y(y1 + 0.3), P.X(x1 + 0.6) - P.X(x1 + 0.16), P.Y(y0 - 0.3) - P.Y(y1 + 0.3));
  P.box(x0 - 0.16, x1 + 0.16, y0 - 0.16, y1 + 0.16, '#dbd3c4');
  P.box(x0, x1, y0, y1, '#3b3431');
  pane(g, rand, P.X(x0 + 0.2), P.Y(y1 - 0.14), P.X(x1) - P.X(x0 + 0.2), P.Y(y0) - P.Y(y1 - 0.14), '#cfc8ba', CURTAINS);
  const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 0.5));
  gr.addColorStop(0, 'rgba(20,12,8,0.5)');
  gr.addColorStop(1, 'rgba(20,12,8,0)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y1 - 0.5) - P.Y(y1));
  P.box(x0 - 0.2, x1 + 0.2, y0 - 0.2, y0 - 0.1, '#cfc6b5'); // sill
}

function wallTexture(withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? TILE : MOD, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#8a7d70');
  for (let k = 1; k <= FLOORS; k++) {
    P.band(fl(k) - 0.08, fl(k) + 0.1, '#ebe5d9');
    const gr = g.createLinearGradient(0, P.Y(fl(k) - 0.08), 0, P.Y(fl(k) - 0.4));
    gr.addColorStop(0, 'rgba(40,20,10,0.22)');
    gr.addColorStop(1, 'rgba(40,20,10,0)');
    g.fillStyle = gr;
    g.fillRect(0, P.Y(fl(k) - 0.08), W, P.Y(fl(k) - 0.4) - P.Y(fl(k) - 0.08));
  }
  P.band(TOP - 0.14, TOP, '#ddd5c5');
  if (withWindows) {
    for (let m = 0; m < 4; m++) for (let k = 0; k < FLOORS; k++) deepWindow(P, g, rand, m * MOD + 1.0, k);
    P.box(2 * MOD - 0.06, 2 * MOD + 0.06, PLINTH, TOP - 0.4, '#8d9091'); // drainpipe
    for (let i = 0; i < 3; i++) { // AC units under a few windows
      const m = Math.floor(rand() * 4), k = 1 + Math.floor(rand() * (FLOORS - 1));
      const x = m * MOD + 1.1, y = fl(k) + 0.25;
      P.box(x, x + 0.85, y, y + 0.55, '#e4e2dc');
      P.box(x + 0.08, x + 0.5, y + 0.1, y + 0.45, '#9c9c98');
    }
  }
  grain(g, rand, W, H, 8000, 0.04);
  return toTexture(c);
}

// Blue boards, one row per hostel (Hindi + English, white border).
function boardsTexture(list) {
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * Math.max(1, list.length));
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const latin = '"Times New Roman", Georgia, serif';
  list.forEach((h, row) => {
    const y0 = row * RH;
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2a55bd');
    gr.addColorStop(1, '#183f9f');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
    g.strokeStyle = '#f2f4f8';
    g.lineWidth = 9;
    g.strokeRect(14, y0 + 14, W - 28, RH - 28);
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `700 150px ${deva}`;
    const wHi = g.measureText(h.hi).width;
    g.font = `700 140px ${latin}`;
    const wEn = g.measureText(h.en).width;
    const gap = 160, total = wHi + gap + wEn, k = Math.min(1, (W * 0.88) / total);
    g.save();
    g.translate(W / 2 - (total * k) / 2, y0 + RH / 2 + 6);
    g.scale(k, 1);
    g.font = `700 150px ${deva}`;
    g.fillText(h.hi, 0, 8);
    g.font = `700 140px ${latin}`;
    g.fillText(h.en, wHi + gap, 6);
    g.restore();
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Glass doors in steel frames behind the porch.
function doorsTexture() {
  const W = 1024, H = 768;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3409);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#30373b');
  gr.addColorStop(1, '#151a1c');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,226,170,0.1)';
  g.fillRect(W * 0.25, H * 0.25, W * 0.5, H * 0.75);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(200,212,220,${0.03 + rand() * 0.05})`;
    g.fillRect(rand() * W, 0, 20 + rand() * 50, H);
  }
  g.fillStyle = '#f0eee5';
  g.fillRect(W * 0.06, H * 0.4, 80, 100);
  const st = '#6f7376', m = 16;
  g.fillStyle = st;
  g.fillRect(0, 0, W, m * 1.4);
  g.fillRect(0, H - m * 1.3, W, m * 1.3);
  g.fillRect(0, 0, m * 1.4, H);
  g.fillRect(W - m * 1.4, 0, m * 1.4, H);
  g.fillRect(0, H * 0.2, W, m);
  for (const x of [W * 0.25, W * 0.5, W * 0.75]) g.fillRect(x - m / 2, H * 0.2, m, H);
  g.fillStyle = '#b9bcbe';
  g.fillRect(W * 0.3, H * 0.56, W * 0.16, 12);
  g.fillRect(W * 0.54, H * 0.56, W * 0.16, 12);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null, boardRows = [];
function materials() {
  if (mats) return mats;
  mats = {
    wall: texMaterial(wallTexture(true, 3401)),
    plain: texMaterial(wallTexture(false, 3402)),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(boardRows), 0.45),
    doors: texMaterial(doorsTexture(), 0.3),
  };
  return mats;
}

// ---------- Shell (pickable): walls, parapet insides, roof ----------
function shell(list) {
  boardRows = list.filter((b) => b.styled.role === 'main').map((b) => b.styled);
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const { ring, edges } = outline(b.polygon);
    alongRing(ring, edges, false, (a, c, nx, nz, len) => {
      const n = Math.round(len / MOD);
      if (len < 2.6 || n < 1) vquad(bucket(B, 'plain'), a, c, nx, nz, 0, TOP, 0, len / MOD, 0, 1);
      else vquad(bucket(B, 'wall'), a, c, nx, nz, 0, TOP, 0, n / 4, 0, 1);
    });
    const inner = offsetRing(ring, edges, -0.25);
    alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, TOP - PARAPET_IN, TOP, rgb('#c9b9a6')));
    ringFace(bucket(B, 'parts'), inner, ring, TOP, true, rgb('#ddd5c5'));
    cap(bucket(B, 'roof'), inner, TOP - PARAPET_IN, true, null, 8);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'himadri');
}

// ---------- Details ----------
function frameOf(b) {
  const { ring, edges } = outline(b.polygon);
  const e = edges[b.styled.front];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  return { ring, e, len: e.len, rx, rz, p: (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o] };
}

// A thin rod from a to b ([x, y, z]).
function rod(P, a, b, r, hex) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = v.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 6);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
  blob(P, geo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, hex);
}

// A thin rectangle round the segment a-c (for colliders).
function thinBox(a, c, w) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  const px = (-(c[1] - a[1]) / l) * w, pz = ((c[0] - a[0]) / l) * w;
  return [[a[0] + px, a[1] + pz], [c[0] + px, c[1] + pz], [c[0] - px, c[1] - pz], [a[0] - px, a[1] - pz]];
}

function shrub(P, x, z, rand, tall) {
  if (tall) { // clipped in tiers, like the photo
    for (const [y, r] of [[0.35, 0.5], [0.95, 0.42], [1.45, 0.32]]) blob(P, new THREE.IcosahedronGeometry(r, 1), x, y, z, '#2f6a2a', 0.15, rand);
  } else blob(P, new THREE.IcosahedronGeometry(0.45 + rand() * 0.25, 1), x, 0.4, z, rand() < 0.5 ? '#3d7a31' : '#4c8a3a', 0.2, rand);
}

function flag(P, base, rx, rz, top, stripes) {
  rod(P, [base[0], PORCH.parapet - 0.4, base[1]], [base[0], top, base[1]], 0.035, '#d8d8d4');
  const h = 0.95, w = 1.4, n = stripes.length;
  for (let i = 0; i < n; i++) {
    const y1 = top - 0.1 - (i * h) / n, y0 = y1 - h / n;
    const a = [base[0] + rx * 0.05, base[1] + rz * 0.05], c = [base[0] + rx * (0.05 + w), base[1] + rz * (0.05 + w)];
    const t = [-rz * 0.02, rx * 0.02];
    solid(P, [a, c, [c[0] + t[0], c[1] + t[1]], [a[0] + t[0], a[1] + t[1]]], y0, y1, stripes[i]);
  }
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3433);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const ring = outline(b.polygon).ring;
    // roof: a stair room and tanks
    const top = TOP - PARAPET_IN;
    roofSpots(ring, 3.2, 14, 3).forEach((s, i) => {
      if (i === 0) {
        solid(P, [[s.x - 2, s.z - 1.6], [s.x + 2, s.z - 1.6], [s.x + 2, s.z + 1.6], [s.x - 2, s.z + 1.6]], top, top + 2.7, '#ad5a44');
        solid(P, [[s.x - 2.2, s.z - 1.8], [s.x + 2.2, s.z - 1.8], [s.x + 2.2, s.z + 1.8], [s.x - 2.2, s.z + 1.8]], top + 2.7, top + 2.95, '#ddd5c5');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 3.57, s.z, '#1d1e1f', 0.02, rand);
      } else {
        solid(P, [[s.x - 1.6, s.z - 0.9], [s.x + 1.6, s.z - 0.9], [s.x + 1.6, s.z + 0.9], [s.x - 1.6, s.z + 0.9]], top, top + 0.45, '#8d8b86');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 1.07, s.z, '#1d1e1f', 0.02, rand);
      }
    });
    if (b.styled.role !== 'main') continue;
    const F = frameOf(b);
    const { e, p, rx, rz } = F;
    const { width: W, depth: D, floor: y0, beam, parapet } = PORCH;
    const mid = b.styled.at ?? F.len / 2;
    const s0 = mid - W / 2, s1 = mid + W / 2;
    const quad = (a0, a1, o0, o1) => [p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1)];
    // Raised floor with three steps down in front
    solid(P, quad(s0, s1, 0, D - 0.2), 0, y0, '#a24f3b');
    solid(P, quad(s0, s1, 0, D - 0.2), y0 - 0.04, y0, '#8f8a83');
    floors.push({ polygon: quad(s0, s1, 0, D - 0.2), y: y0 });
    for (let i = 0; i < 3; i++) {
      const st = quad(mid - 1.6, mid + 1.6, D - 0.2 + i * 0.3, D + 0.1 + i * 0.3);
      solid(P, st, 0, y0 - 0.15 * (i + 1), '#9a958d');
      floors.push({ polygon: st, y: y0 - 0.15 * (i + 1) });
    }
    // Steel railings: along the floor's edges (not across the steps) and down the steps
    const R = '#c3c6c8';
    const rail = (a, c) => {
      rod(P, [a[0], y0 + 0.95, a[1]], [c[0], y0 + 0.95, c[1]], 0.03, R);
      rod(P, [a[0], y0 + 0.5, a[1]], [c[0], y0 + 0.5, c[1]], 0.02, R);
      const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 1.2));
      for (let i = 0; i <= n; i++) {
        const x = a[0] + ((c[0] - a[0]) * i) / n, z = a[1] + ((c[1] - a[1]) * i) / n;
        rod(P, [x, y0, z], [x, y0 + 0.95, z], 0.025, R);
      }
      colliders.push(thinBox(a, c, 0.06));
    };
    rail(p(s0 + 0.1, D - 0.25), p(mid - 1.65, D - 0.25));
    rail(p(mid + 1.65, D - 0.25), p(s1 - 0.1, D - 0.25));
    rail(p(s0 + 0.1, 0.1), p(s0 + 0.1, D - 0.25));
    rail(p(s1 - 0.1, 0.1), p(s1 - 0.1, D - 0.25));
    for (const s of [mid - 1.65, mid + 1.65]) {
      const a = p(s, D - 0.25), c = p(s, D + 0.75);
      rod(P, [a[0], y0 + 0.95, a[1]], [c[0], 0.95, c[1]], 0.03, R);
      rod(P, [c[0], 0, c[1]], [c[0], 0.95, c[1]], 0.025, R);
    }
    // Brick piers, concrete beam, brick parapet round the porch roof
    for (const [a0, a1] of [[s0, s0 + 0.7], [s1 - 0.7, s1]]) {
      const q = quad(a0, a1, D - 0.9, D - 0.2);
      solid(P, q, y0, beam[0], '#a9553f');
      colliders.push(q);
    }
    solid(P, quad(s0 - 0.2, s1 + 0.2, 0, D + 0.1), beam[0] + 0.25, beam[1], '#cfc8bb'); // roof slab
    solid(P, quad(s0 - 0.2, s1 + 0.2, D - 0.25, D + 0.1), beam[0], beam[1], '#cfc8bb'); // beam
    solid(P, quad(s0 - 0.2, s0 + 0.15, 0, D + 0.1), beam[0], beam[1], '#cfc8bb');
    solid(P, quad(s1 - 0.15, s1 + 0.2, 0, D + 0.1), beam[0], beam[1], '#cfc8bb');
    solid(P, quad(s0 - 0.2, s1 + 0.2, D - 0.2, D + 0.1), beam[1], parapet, '#a9553f');
    solid(P, quad(s0 - 0.2, s0 + 0.1, 0, D + 0.1), beam[1], parapet, '#a9553f');
    solid(P, quad(s1 - 0.1, s1 + 0.2, 0, D + 0.1), beam[1], parapet, '#a9553f');
    solid(P, quad(s0 - 0.25, s1 + 0.25, D - 0.25, D + 0.15), parapet, parapet + 0.08, '#cfc8bb'); // coping
    solid(P, quad(mid - 0.6, mid + 0.6, 1.6, 1.75), beam[0] + 0.15, beam[0] + 0.25, '#f6f6ef'); // tube light
    // Board standing on the front parapet
    const hb = 3.3;
    solid(P, quad(mid - hb, mid + hb, D - 0.12, D - 0.04), parapet + 0.08, parapet + 0.98, '#1c3a8f');
    const row = Math.max(0, boardRows.findIndex((h) => h.key === b.styled.key));
    const v0 = 1 - (row + 1) / boardRows.length, v1 = 1 - row / boardRows.length;
    vquad(bucket(B, 'boards'), p(mid - hb, D - 0.035), p(mid + hb, D - 0.035), e.nx, e.nz, parapet + 0.08, parapet + 0.98, 0, 1, v0, v1);
    // Glass doors and the wall round them inside the porch
    vquad(bucket(B, 'doors'), p(mid - 1.5, 0.04), p(mid + 1.5, 0.04), e.nx, e.nz, y0, y0 + 2.6, 0, 1, 0, 1);
    // Flags on the porch roof: the Tiranga and a hostel flag
    flag(P, p(mid - 2.4, D - 1.4), rx, rz, parapet + 4.6, ['#ff9933', '#f7f7f2', '#138808']);
    flag(P, p(mid + 1.2, D - 1.4), rx, rz, parapet + 4.2, ['#7a1f1f', '#efe3a8', '#efe3a8']);
    // Dish on the roof
    {
      const [x, z] = p(s0 + 0.9, 1.2);
      rod(P, [x, beam[1], z], [x, beam[1] + 0.9, z], 0.04, '#bdb8b0');
      const geo = new THREE.CylinderGeometry(0.5, 0.06, 0.18, 16);
      geo.rotateX(-0.9);
      geo.rotateY(Math.atan2(e.nx, e.nz));
      blob(P, geo, x, beam[1] + 1.05, z, '#e8ddd2');
    }
    // Shrubs: clipped ones by the steps, others along the wall
    shrub(P, ...p(mid - 2.4, D + 0.9), rand, true);
    shrub(P, ...p(mid + 2.4, D + 0.9), rand, true);
    for (const s of [s0 - 1.2, s0 - 2.4, s1 + 1.2, s1 + 2.4, s1 + 3.6]) shrub(P, ...p(s, 0.9 + rand() * 0.4), rand, false);
    avoid.push(quad(s0 - 4, s1 + 4, 0, D + 10));
  }
  const meshes = meshesOf(B, materials(), null, 'himadri-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const himadri = { shell, details };
