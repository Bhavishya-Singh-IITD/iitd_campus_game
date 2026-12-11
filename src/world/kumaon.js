// Kumaon House, from the owner's two photos (11 Dec 2026).
// - Five storeys. Deep cream concrete balconies run round every face at each upper floor,
//   with solid weathered parapets; behind them terracotta-red brick walls with a door and
//   a window per room (windows only on the ground floor). The roof slab sticks out like
//   the balconies and carries the roof parapet.
// - A round stair tower of dark glass blocks stands in the inner corner that faces
//   S.S. Bhatnagar Circle, with cream rings and KUMAON written down it in white letters.
// - At its foot the entrance porch: blue "KUMAON HOUSE" board on the canopy front, glass
//   doors, light painted-brick side walls, potted plants, a climber, a plastic chair.
// - A small blue Hindi + English board on the second-floor balcony, as in the photo.
// Walls and roofs are pickable (shell, via campus.js); the rest comes from details (main.js).
// Sizes are read off the photos, not measured (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, circleRing, rgb,
  snapshot, own, meshesOf, roofSpots, geoInto,
} from './hostelKit.js';

const PLINTH = 0.45, FLOOR = 3.2, FLOORS = 5;
const fl = (k) => PLINTH + k * FLOOR;
const ROOF = fl(FLOORS); // 16.45 m
const DEPTH = 1.5; // the balconies stick out this far
const SLAB = 0.2, RAIL = 1.05, RAIL_T = 0.12;
const MOD = 3.6; // one room on the wall: a door and a window
const TILE = 4 * MOD; // one copy of the wall texture
const TOWER = { r: 2.9, out: 2.2, h: ROOF + 3.2 };
const RINGS = [2, 3, 4, 5].map((k) => fl(k) - 0.9);
const LETTERS = [16.35, 14.75, 13.15, 11.55, 9.95, 8.35]; // K U M A O N (centre heights)
const PORCH = { s0: 4.8, s1: 10.4, depth: 2.4, y: 3.0 };

const SOFFIT = rgb('#c9bfa8'), RAIL_IN = rgb('#cfc4ab'), RAIL_TOP = rgb('#ddd3bb'), WALKWAY = rgb('#9a958c');
const BRICK = ['#a3463a', '#9b4136', '#ad4f40', '#963d33', '#a84a3c', '#b15645', '#913b31', '#a64c3f'];
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4', '#8fa6bf', '#d9c7a3'];

// ---------- Textures ----------
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = '#b29a8a';
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * sx)));
  const bw = W / n, ch = 0.075 * sy;
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      g.fillStyle = BRICK[Math.floor(rand() * BRICK.length)];
      g.fillRect(x + 0.6, y - ch + 0.9, bw - 1.2, ch - 1.4);
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 50000), 20, 140, 0.14);
  grain(g, rand, W, H, Math.round((W * H) / 90), 0.07);
}

function windowAt(P, g, rand, x0, x1, y0, y1) {
  P.box(x0 - 0.09, x1 + 0.09, y0 - 0.1, y1 + 0.08, '#d9d2c3'); // whitewashed surround
  pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#e4dfd4', CURTAINS);
  P.box(x0 - 0.13, x1 + 0.13, y0 - 0.14, y0 - 0.05, '#c9c0ae'); // sill
}

function doorAt(P, g, x0, x1, y0, y1) {
  P.box(x0 - 0.07, x1 + 0.07, y0, y1 + 0.07, '#cfc7b6');
  P.box(x0, x1, y0, y1, '#5a3a28');
  g.fillStyle = 'rgba(0,0,0,0.2)';
  const w = x1 - x0, h = y1 - y0;
  for (const [a, b] of [[0.12, 0.42], [0.52, 0.9]]) g.fillRect(P.X(x0 + w * 0.15), P.Y(y0 + h * b), P.X(x0 + w * 0.85) - P.X(x0 + w * 0.15), P.Y(y0 + h * a) - P.Y(y0 + h * b));
  P.box(x1 - 0.14, x1 - 0.08, y0 + 1.0, y0 + 1.08, '#c9a54a'); // handle
}

// One copy: 4 rooms side by side (TILE m), plinth to roof (ROOF m).
function wallTexture(withWindows, seed) {
  const W = withWindows ? 2048 : 512, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? TILE : MOD, ROOF);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#6f655d');
  P.band(PLINTH - 0.04, PLINTH, '#8d8279');
  if (withWindows) {
    for (let m = 0; m < 4; m++) {
      const x = m * MOD;
      windowAt(P, g, rand, x + 1.1, x + 2.5, fl(0) + 0.9, fl(0) + 2.4);
      for (let k = 1; k < FLOORS; k++) {
        doorAt(P, g, x + 0.45, x + 1.35, fl(k), fl(k) + 2.15);
        windowAt(P, g, rand, x + 1.85, x + 3.15, fl(k) + 0.95, fl(k) + 2.3);
      }
    }
    P.box(MOD * 2 - 0.05, MOD * 2 + 0.05, PLINTH, ROOF - 0.3, '#8a8d8e'); // drainpipe
  }
  // Shadow under every balcony slab
  for (let k = 1; k <= FLOORS; k++) {
    const y = fl(k) - SLAB;
    const gr = g.createLinearGradient(0, P.Y(y), 0, P.Y(y - 1.0));
    gr.addColorStop(0, 'rgba(25,12,8,0.55)');
    gr.addColorStop(1, 'rgba(25,12,8,0)');
    g.fillStyle = gr;
    g.fillRect(0, P.Y(y), W, P.Y(y - 1.0) - P.Y(y));
  }
  grain(g, rand, W, H, 6000, 0.04);
  return toTexture(c);
}

// Balcony front: slab edge (bottom SLAB m) and parapet, weathered cream concrete; 8 m a copy.
function bandTexture() {
  const W = 1024, H = 160;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3105);
  g.fillStyle = '#d3c7ab';
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 22, 20, 90, 0.2);
  for (let i = 0; i < 80; i++) {
    const x = rand() * W, w = 3 + rand() * 16, len = H * (0.25 + rand() * 0.75);
    const gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, `rgba(62,54,42,${0.1 + rand() * 0.2})`);
    gr.addColorStop(1, 'rgba(62,54,42,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, w, len);
  }
  const sl = (H * SLAB) / (SLAB + RAIL);
  g.fillStyle = 'rgba(45,38,30,0.3)';
  g.fillRect(0, H - sl - 2, W, 3); // joint between slab and parapet
  const gb = g.createLinearGradient(0, H - sl, 0, H);
  gb.addColorStop(0, 'rgba(40,35,30,0.05)');
  gb.addColorStop(1, 'rgba(40,35,30,0.32)');
  g.fillStyle = gb;
  g.fillRect(0, H - sl, W, sl);
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.fillRect(0, 0, W, 3);
  grain(g, rand, W, H, 7000, 0.07);
  return toTexture(c);
}

// Round tower: dark glass blocks, cream rings, KUMAON down the side at u = 0.5.
function towerTexture() {
  const W = 1024, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3107);
  const circ = 2 * Math.PI * TOWER.r;
  const sx = W / circ, sy = H / TOWER.h;
  const Y = (m) => (TOWER.h - m) * sy;
  g.fillStyle = '#8e9597';
  g.fillRect(0, 0, W, H);
  const cols = Math.round(circ / 0.2), rows = Math.round(TOWER.h / 0.2);
  const cw = W / cols, rh = H / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = 0.8 + rand() * 0.4;
      const blue = rand() < 0.15 ? 14 : 0;
      g.fillStyle = `rgb(${(52 * k) | 0},${(60 * k) | 0},${(64 * k + blue) | 0})`;
      g.fillRect(i * cw + 1.2, j * rh + 1.5, cw - 2.4, rh - 3);
      if (rand() < 0.25) {
        g.fillStyle = 'rgba(200,215,225,0.12)';
        g.fillRect(i * cw + 1.2, j * rh + 1.5, (cw - 2.4) * 0.5, rh - 3);
      }
    }
  }
  // reflections of the sky, brighter on one side
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, 'rgba(160,180,195,0.10)');
  gr.addColorStop(0.5, 'rgba(160,180,195,0.02)');
  gr.addColorStop(1, 'rgba(160,180,195,0.10)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  for (const y of RINGS) {
    g.fillStyle = '#e0d4ba';
    g.fillRect(0, Y(y + 0.24), W, 0.24 * sy);
    g.fillStyle = 'rgba(40,30,20,0.35)';
    g.fillRect(0, Y(y), W, 3);
  }
  g.fillStyle = '#6f655d';
  g.fillRect(0, Y(PLINTH), W, PLINTH * sy);
  // Letters: 0.9 m tall, drawn upright in metres (the canvas is squashed sideways)
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.scale(sx / sy, 1);
  const font = 0.9 * sy * 1.38;
  g.font = `700 ${font}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  'KUMAON'.split('').forEach((ch, i) => {
    const x = (W / 2) * (sy / sx), y = Y(LETTERS[i]);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillText(ch, x + 5, y + 6);
    g.fillStyle = '#f5f4ef';
    g.fillText(ch, x, y);
  });
  g.restore();
  return toTexture(c);
}

// Boards: top half "KUMAON HOUSE" for the canopy, bottom half the Hindi + English board.
function boardsTexture() {
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * 2);
  const blue = (y0) => {
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2a55bd');
    gr.addColorStop(1, '#183f9f');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
  };
  blue(0);
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.fillRect(0, RH - 10, W, 6);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 168px "Times New Roman", Georgia, serif';
  const word = 'KUMAON HOUSE';
  const spacing = 18;
  const widths = word.split('').map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (word.length - 1);
  let x = W / 2 - total / 2;
  word.split('').forEach((ch, i) => {
    g.fillText(ch, x + widths[i] / 2, RH / 2 + 8);
    x += widths[i] + spacing;
  });
  // Hindi + English, white border (the board on the balcony)
  blue(RH);
  g.strokeStyle = '#f2f4f8';
  g.lineWidth = 9;
  g.strokeRect(14, RH + 14, W - 28, RH - 28);
  g.fillStyle = '#ffffff';
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  g.font = `700 140px ${deva}`;
  const hi = 'कुमाऊँ', en = 'KUMAON';
  const wHi = g.measureText(hi).width;
  g.font = '800 124px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  const wEn = g.measureText(en).width;
  const dash = 120, all = wHi + dash + wEn;
  let x0 = W / 2 - all / 2;
  g.textAlign = 'left';
  g.font = `700 140px ${deva}`;
  g.fillText(hi, x0, RH + RH / 2 + 10);
  g.fillRect(x0 + wHi + 35, RH + RH / 2 + 2, 50, 12);
  g.font = '800 124px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  g.fillText(en, x0 + wHi + dash, RH + RH / 2 + 6);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Glass doors with aluminium frames: side light, double door, side light, a transom.
function doorsTexture() {
  const W = 1024, H = 896;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3109);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2c3337');
  gr.addColorStop(1, '#13171a');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,226,170,0.10)'; // lit hall inside
  g.fillRect(W * 0.3, H * 0.3, W * 0.4, H * 0.7);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(200,212,220,${0.03 + rand() * 0.05})`;
    g.fillRect(rand() * W, 0, 20 + rand() * 50, H);
  }
  g.fillStyle = '#f1efe6'; // papers stuck on the side lights
  g.fillRect(W * 0.07, H * 0.42, 70, 95);
  g.fillRect(W * 0.8, H * 0.38, 80, 60);
  const al = '#a8adb1', m = 16;
  g.fillStyle = al;
  g.fillRect(0, 0, W, m * 1.3);
  g.fillRect(0, H - m * 1.3, W, m * 1.3);
  g.fillRect(0, 0, m * 1.3, H);
  g.fillRect(W - m * 1.3, 0, m * 1.3, H);
  g.fillRect(0, H * 0.17, W, m);
  for (const x of [W * 0.25, W * 0.5, W * 0.75]) g.fillRect(x - m / 2, H * 0.17, m, H);
  g.fillStyle = '#c9ccce';
  g.fillRect(W * 0.3, H * 0.55, W * 0.17, 12); // push bars
  g.fillRect(W * 0.53, H * 0.55, W * 0.17, 12);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    wall: texMaterial(wallTexture(true, 3101)),
    plain: texMaterial(wallTexture(false, 3102)),
    band: texMaterial(bandTexture()),
    tower: texMaterial(towerTexture()),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(), 0.45),
    doors: texMaterial(doorsTexture(), 0.3),
  };
  return mats;
}

// ---------- Layout ----------
// The inner corner (b.styled.corner) with the tower; the porch is on the edge starting there.
function layoutOf(b) {
  const { ring, edges } = outline(b.polygon);
  const c = b.styled.corner;
  const e = edges[c], eL = edges[(c - 1 + ring.length) % ring.length];
  const v = ring[c];
  let bx = e.nx + eL.nx, bz = e.nz + eL.nz;
  const bl = Math.hypot(bx, bz) || 1;
  bx /= bl;
  bz /= bl;
  return {
    ring, edges, e, eL, v,
    tower: { x: v[0] + bx * TOWER.out, z: v[1] + bz * TOWER.out, bx, bz },
    p: (s, o) => [v[0] + e.dx * s + e.nx * o, v[1] + e.dz * s + e.nz * o], // along the porch face
    q: (s, o) => [v[0] - eL.dx * s + eL.nx * o, v[1] - eL.dz * s + eL.nz * o], // along the other face
  };
}

// ---------- Shell: walls, balconies, roof, tower (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const L = layoutOf(b);
    const { ring, edges } = L;
    const outer = offsetRing(ring, edges, DEPTH);
    const rail = offsetRing(ring, edges, DEPTH - RAIL_T);
    const P = bucket(B, 'parts');
    alongRing(ring, edges, false, (a, c, nx, nz, len) => {
      const n = Math.round(len / MOD);
      if (len < 2.4 || n < 1) vquad(bucket(B, 'plain'), a, c, nx, nz, 0, ROOF, 0, len / MOD, 0, 1);
      else vquad(bucket(B, 'wall'), a, c, nx, nz, 0, ROOF, 0, n / 4, 0, 1);
    });
    for (let k = 1; k <= FLOORS; k++) {
      const y = fl(k);
      ringFace(P, ring, outer, y - SLAB, false, SOFFIT);
      alongRing(outer, edges, false, (a, c, nx, nz, len) => vquad(bucket(B, 'band'), a, c, nx, nz, y - SLAB, y + RAIL, 0, len / 8, 0, 1));
      alongRing(rail, edges, true, (a, c, nx, nz) => cquad(P, a, c, nx, nz, y, y + RAIL, RAIL_IN));
      ringFace(P, rail, outer, y + RAIL, true, RAIL_TOP);
      if (k < FLOORS) ringFace(P, ring, rail, y, true, WALKWAY);
    }
    cap(bucket(B, 'roof'), rail, ROOF, true, null, 8);
    // Tower: glass-block cylinder turned so its letters face the circle, cream cap
    const t = L.tower;
    const geo = new THREE.CylinderGeometry(TOWER.r, TOWER.r, TOWER.h, 48, 1, true);
    geo.rotateY(Math.atan2(-t.bx, -t.bz));
    geoInto(bucket(B, 'tower'), geo, t.x, TOWER.h / 2, t.z);
    blob(P, new THREE.CylinderGeometry(TOWER.r + 0.2, TOWER.r + 0.2, 0.6, 48), t.x, TOWER.h - 0.2, t.z, '#ded3ba');
    blob(P, new THREE.CylinderGeometry(TOWER.r - 0.1, TOWER.r - 0.1, 0.25, 48), t.x, TOWER.h + 0.2, t.z, '#9a978f');
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'kumaon');
}

// ---------- Details: porch, boards, plants, roof tanks ----------
function fern(P, x, y, z, rand, size = 1) {
  for (let i = 0; i < 9; i++) {
    const geo = new THREE.ConeGeometry(0.06 * size, 0.85 * size, 4);
    geo.translate(0, 0.42 * size, 0);
    geo.rotateZ(0.55 + rand() * 0.45);
    geo.rotateY((i / 9) * Math.PI * 2 + rand() * 0.4);
    blob(P, geo, x, y, z, i % 2 ? '#2f6d2b' : '#3d7d32', 0.15, rand);
  }
}

function pot(P, x, z, rand, big) {
  const r = big ? 0.3 : 0.17 + rand() * 0.06, h = big ? 0.5 : 0.28 + rand() * 0.08;
  blob(P, new THREE.CylinderGeometry(r, r * 0.75, h, 12), x, h / 2, z, big ? '#2f6a48' : '#a5532f', 0.05, rand);
  if (big) fern(P, x, h, z, rand, 1.15);
  else {
    blob(P, new THREE.IcosahedronGeometry(r * 1.3, 0), x, h + r * 0.9, z, rand() < 0.5 ? '#3f7d33' : '#4f8a3a', 0.2, rand);
    if (rand() < 0.6) {
      const col = ['#d8323a', '#f08a24', '#f2c230', '#e05aa0'][Math.floor(rand() * 4)];
      for (let i = 0; i < 4; i++) blob(P, new THREE.IcosahedronGeometry(0.06, 0), x + (rand() - 0.5) * r * 1.6, h + r * (1.3 + rand() * 0.6), z + (rand() - 0.5) * r * 1.6, col, 0.1, rand);
    }
  }
}

function details(scene, list) {
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3131);
  for (const b of list) {
    const L = layoutOf(b);
    const { e, p, q } = L;
    const P = bucket(B, 'parts');
    const { s0, s1, depth, y } = PORCH;
    // Porch floor (granite) and a step down to the road
    const floor = [p(s0, 0), p(s1, 0), p(s1, depth), p(s0, depth)];
    solid(P, floor, 0, 0.15, '#76726c');
    solid(P, [p(s0 + 0.5, depth), p(s1 - 0.5, depth), p(s1 - 0.5, depth + 0.4), p(s0 + 0.5, depth + 0.4)], 0, 0.08, '#8b8781');
    floors.push({ polygon: floor, y: 0.15 });
    // Side walls of light painted brick, the back wall, the glass doors
    for (const [a, c] of [[s0, s0 + 0.45], [s1 - 0.45, s1]]) {
      const box = [p(a, 0), p(c, 0), p(c, depth), p(a, depth)];
      solid(P, box, 0, y, '#dccdc5');
      colliders.push(box);
    }
    cquad(P, p(s0 + 0.45, 0.02), p(s1 - 0.45, 0.02), e.nx, e.nz, 0.15, y, rgb('#d8c9c1'));
    vquad(bucket(B, 'doors'), p(6.0, 0.04), p(9.2, 0.04), e.nx, e.nz, 0.15, 2.75, 0, 1, 0, 1);
    // Canopy slab, its tube light, the KUMAON HOUSE board on its front
    solid(P, [p(s0 - 0.1, 0), p(s1 + 0.1, 0), p(s1 + 0.1, depth + 0.1), p(s0 - 0.1, depth + 0.1)], y, y + 0.18, '#ddd3bd');
    solid(P, [p(7.0, 1.0), p(8.2, 1.0), p(8.2, 1.14), p(7.0, 1.14)], y - 0.05, y, '#f6f6ef');
    solid(P, [p(s0 - 0.1, depth + 0.04), p(s1 + 0.1, depth + 0.04), p(s1 + 0.1, depth + 0.12), p(s0 - 0.1, depth + 0.12)], y - 0.05, y + 0.72, '#1c3a8f');
    vquad(bucket(B, 'boards'), p(s0 - 0.1, depth + 0.125), p(s1 + 0.1, depth + 0.125), e.nx, e.nz, y - 0.05, y + 0.72, 0, 1, 0.5, 1);
    // Hindi + English board on the second-floor balcony
    vquad(bucket(B, 'boards'), p(8.2, DEPTH + 0.03), p(12.6, DEPTH + 0.03), e.nx, e.nz, fl(2) + 0.28, fl(2) + 0.83, 0, 1, 0, 0.5);
    // Plants: big green pots inside the porch, terracotta pots along the wall, a climber
    for (const s of [s0 + 0.85, s1 - 0.85]) pot(P, ...p(s, depth - 0.4), rand, true);
    for (let s = s1 + 0.6; s < s1 + 6.5; s += 0.62 + rand() * 0.2) pot(P, ...p(s, 0.45 + rand() * 0.15), rand, false);
    // the climber covers the outer side of the left porch wall and hangs over the canopy
    for (let o = 0.25; o < depth; o += 0.42) {
      for (let h = 0.35; h < y + 0.3; h += 0.42) {
        if (rand() < 0.2) continue;
        const [x, z] = p(s0 - 0.12 - rand() * 0.12, o + (rand() - 0.5) * 0.2);
        blob(P, new THREE.IcosahedronGeometry(0.24 + rand() * 0.14, 0), x, h + (rand() - 0.5) * 0.2, z, rand() < 0.5 ? '#2e5f26' : '#3b6f2d', 0.25, rand);
      }
    }
    // A plastic chair in the porch
    {
      const seat = (s, o, w, d) => [p(s0 + 1.3 + s - w, 1.3 + o - d), p(s0 + 1.3 + s + w, 1.3 + o - d), p(s0 + 1.3 + s + w, 1.3 + o + d), p(s0 + 1.3 + s - w, 1.3 + o + d)];
      solid(P, seat(0, 0, 0.23, 0.23), 0.58, 0.63, '#9fb0bf');
      solid(P, seat(0, -0.21, 0.23, 0.03), 0.63, 1.05, '#9fb0bf');
      for (const [ds, dd] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) solid(P, seat(ds, dd, 0.025, 0.025), 0.15, 0.58, '#8c9daa');
    }
    // Black water tanks on stands on the roof
    for (const s of roofSpots(L.ring, 3.2, 18, 4)) {
      const pt = (a, d) => [s.x + e.dx * a + e.nx * d, s.z + e.dz * a + e.nz * d];
      solid(P, [pt(-1.6, -0.9), pt(1.6, -0.9), pt(1.6, 0.9), pt(-1.6, 0.9)], ROOF, ROOF + 0.45, '#8d8b86');
      for (const a of [-0.8, 0.8]) {
        const [x, z] = pt(a, 0);
        blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), x, ROOF + 0.45 + 0.62, z, '#1d1e1f', 0.02, rand);
        blob(P, new THREE.CylinderGeometry(0.25, 0.3, 0.12, 12), x, ROOF + 0.45 + 1.31, z, '#2c2d2e', 0.02, rand);
      }
    }
    // The tower blocks the way; no trees by the entrance
    const t = L.tower;
    colliders.push(circleRing(t.x, t.z, TOWER.r + 0.05, 16));
    avoid.push(circleRing(t.x, t.z, TOWER.r + 3, 12));
    avoid.push([p(s0 - 1.5, 0), p(s1 + 7.5, 0), p(s1 + 7.5, 6), p(s0 - 1.5, 6)]);
    avoid.push([q(0, 0), q(14, 0), q(14, 6), q(0, 6)]);
    // and none in the view of the tower from the circle (the jump-list spot)
    const view = (d, w) => [t.x + t.bx * d - t.bz * w, t.z + t.bz * d + t.bx * w];
    avoid.push([view(4, -4), view(4, 4), view(28, 4), view(28, -4)]);
  }
  const meshes = meshesOf(B, materials(), null, 'kumaon-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const kumaon = { shell, details };
