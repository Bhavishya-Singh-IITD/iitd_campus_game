// IITD Hospital, the small pharmacy block on its front and the Apollo Pharmacy next to it, from
// the owner's photos `images (21).jpeg`, `images (23).jpeg` and `images (25).jpeg` (11 Dec
// 2026); layout, places and guesses in hospitalLayout.js.
// - Shell (pickable, campus.js): hospital and pharmacy block: red painted walls with
//   white-framed windows (some with window AC units), a dark band of high windows along the
//   front (photo 23), a grey plinth, the deep cream-peach fascia standing out all round, a flat
//   roof; the entrance recess with its aluminium glazing and glass door; the stone-clad piers
//   right of it (photo 21). Apollo: cream walls, white pillars, the glass shop front.
// - Details (main.js): the slab over the door, the landing and mat, the blue boards (on the roof
//   and on the fascia), the lamp on the roof, roof tanks and AC units, the paving, the round
//   island (striped kerb, flagpole, clipped tree, shrubs), a parked ambulance; Apollo's teal
//   board, sheet awning, "LAB TESTS" board, green cross, granite platform, a potted plant.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial, facadeMaterials } from './facades.js';
import { edgeFrame } from './hostelLayout.js';
import {
  bucket, tri, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod, thinBox, circleRing,
} from './hostelKit.js';
import {
  HOSPITAL, ANNEX, APOLLO, frontFrame, westFrame, islandRing, frontPaving, westPaving,
  pharmacyPaving, apolloFrame,
} from './hospitalLayout.js';

const RED = '#9c3a30', RED_SHADE = '#7f2d25', PLINTH_GREY = '#8e8a83';
const PEACH_SOFFIT = '#c99a84', PEACH_TOP = '#dcbca8', PEACH_IN = '#cfa58f';
const WHITE = '#ece8e0';
const WALL_TILE = 4.0; // m per copy of the plaster textures
const STONE_TILE = 2.0;

// ---------- Textures ----------
// Painted plaster: a base colour with soft patches, streaks down from the top, grain.
function plaster(seed, [r, g0, b], streaks = 0.05) {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  g.fillStyle = `rgb(${r},${g0},${b})`;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = rand() * W, y = rand() * H, rr = 30 + rand() * 90;
    for (const dx of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rr);
      const light = rand() < 0.5;
      gr.addColorStop(0, light ? 'rgba(255,245,235,0.06)' : 'rgba(60,30,20,0.06)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x + dx - rr, y - rr, rr * 2, rr * 2);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * W, w = 3 + rand() * 10, h = H * (0.2 + rand() * 0.6);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, `rgba(50,35,30,${streaks})`);
    gr.addColorStop(1, 'rgba(50,35,30,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, w, h);
  }
  grain(g, rand, W, H, 9000, 0.05);
  return toTexture(c, true);
}

// White aluminium window (photo 21): three panes with a top light; 4 kinds side by side
// (curtains, blinds, frosted, dark), each 1 x 1 in uv quarter.
function windowTexture() {
  const W = 1024, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9201);
  const q = W / 4;
  for (let k = 0; k < 4; k++) {
    const x0 = k * q;
    const gr = g.createLinearGradient(0, 0, 0, H);
    if (k === 2) { // frosted
      gr.addColorStop(0, '#c9cdcf');
      gr.addColorStop(1, '#aab0b3');
    } else {
      gr.addColorStop(0, '#5d6c76');
      gr.addColorStop(0.45, '#33404a');
      gr.addColorStop(1, '#222a31');
    }
    g.fillStyle = gr;
    g.fillRect(x0, 0, q, H);
    if (k === 0) { // curtains
      g.fillStyle = 'rgba(214,200,170,0.75)';
      g.fillRect(x0 + q * 0.05, H * 0.3, q * 0.28, H * 0.66);
      g.fillStyle = 'rgba(196,210,214,0.7)';
      g.fillRect(x0 + q * 0.68, H * 0.3, q * 0.27, H * 0.66);
    } else if (k === 1) { // blinds
      g.fillStyle = 'rgba(232,228,218,0.55)';
      for (let y = H * 0.3; y < H * 0.62; y += 6) g.fillRect(x0 + 6, y, q - 12, 3);
    }
    if (k !== 2) {
      g.fillStyle = 'rgba(220,235,245,0.13)'; // a slanted reflection
      g.beginPath();
      g.moveTo(x0 + q * 0.15, H);
      g.lineTo(x0 + q * 0.32, H);
      g.lineTo(x0 + q * 0.62, H * 0.28);
      g.lineTo(x0 + q * 0.45, H * 0.28);
      g.fill();
    }
    g.fillStyle = '#eeece6'; // frames
    const m = 9;
    g.fillRect(x0, 0, q, m);
    g.fillRect(x0, H - m, q, m);
    g.fillRect(x0, 0, m, H);
    g.fillRect(x0 + q - m, 0, m, H);
    g.fillRect(x0, H * 0.27, q, 7);
    for (const f of [1 / 3, 2 / 3]) g.fillRect(x0 + q * f - 3, H * 0.27, 6, H * 0.73);
    g.fillRect(x0 + q * 0.5 - 3, 0, 6, H * 0.27);
  }
  grain(g, rand, W, H, 1500, 0.04);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The dark band of high windows under the fascia (photo 23): near-black glass, thin light
// frames every 0.8 m. One copy = 2.4 m x the band.
function ribbonTexture() {
  const W = 512, H = 160;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9203);
  for (let k = 0; k < 3; k++) {
    const t = 0.85 + rand() * 0.3;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgb(${24 * t},${28 * t},${33 * t})`);
    gr.addColorStop(0.6, `rgb(${46 * t},${54 * t},${62 * t})`);
    gr.addColorStop(1, `rgb(${30 * t},${35 * t},${40 * t})`);
    g.fillStyle = gr;
    g.fillRect((k * W) / 3, 0, W / 3, H);
  }
  g.fillStyle = 'rgba(200,215,225,0.08)';
  g.fillRect(0, H * 0.55, W, H * 0.12);
  g.fillStyle = '#d8d6d0';
  g.fillRect(0, 0, W, 6);
  g.fillRect(0, H - 7, W, 7);
  for (let k = 0; k <= 3; k++) g.fillRect((k * W) / 3 - 4, 0, 8, H);
  grain(g, rand, W, H, 800, 0.04);
  return toTexture(c);
}

// Entrance glazing left of the door (photo 21): white frames, a low panel row, tall panes, a
// top row; the lit hall inside.
function glazingTexture() {
  const W = 512, H = 560;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9205);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#3a4148');
  gr.addColorStop(0.5, '#2a3036');
  gr.addColorStop(1, '#1e2226');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,210,0.12)'; // lit hall
  g.fillRect(W * 0.1, H * 0.35, W * 0.8, H * 0.5);
  g.fillStyle = 'rgba(240,240,235,0.35)'; // a notice on the glass
  g.fillRect(W * 0.08, H * 0.42, W * 0.16, H * 0.12);
  g.fillStyle = '#cfd6cf';
  g.fillRect(0, H * 0.82, W, H * 0.18); // low panels
  g.fillStyle = '#eeece6';
  const m = 12;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  g.fillRect(0, H * 0.27, W, 10);
  g.fillRect(0, H * 0.81, W, 10);
  for (const f of [0, 1 / 3, 2 / 3, 1]) g.fillRect(W * f - 6, 0, 12, H);
  grain(g, rand, W, H, 1500, 0.04);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Glass double door with a top light, aluminium frames, the lit hall behind.
function doorTexture() {
  const W = 512, H = 560;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#30363c');
  gr.addColorStop(1, '#15181b');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,215,0.16)'; // lit corridor
  g.fillRect(W * 0.25, H * 0.3, W * 0.5, H * 0.7);
  g.fillStyle = 'rgba(255,250,235,0.35)'; // tube light
  g.fillRect(W * 0.35, H * 0.33, W * 0.3, 6);
  g.fillStyle = '#c8ccce';
  const m = 14;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  g.fillRect(0, H * 0.18, W, m);
  for (const x of [0, W / 2, W]) g.fillRect(x - m / 2, 0, m, H);
  g.fillStyle = '#9ea4a7'; // push plates and handles
  g.fillRect(W / 2 - 40, H * 0.55, 12, H * 0.16);
  g.fillRect(W / 2 + 28, H * 0.55, 12, H * 0.16);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Rough stone cladding (photo 21): courses of irregular grey-brown and tan stones, dark joints.
function stoneTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9207);
  g.fillStyle = '#5e5650';
  g.fillRect(0, 0, W, H);
  const px = W / STONE_TILE;
  let y = 0;
  while (y < H) {
    const h = (0.12 + rand() * 0.16) * px;
    let x = -rand() * 0.4 * px;
    while (x < W) {
      const w = (0.25 + rand() * 0.45) * px;
      const t = (rand() - 0.5) * 40, warm = rand() * 22;
      g.fillStyle = `rgb(${150 + t + warm},${138 + t + warm * 0.4},${124 + t - warm * 0.2})`;
      g.fillRect(x + 2, y + 2, w - 4, h - 4);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x + 2, y + 2, w - 4, 3);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x + 2, y + h - 5, w - 4, 3);
      x += w;
    }
    y += h;
  }
  grain(g, rand, W, H, 12000, 0.1);
  return toTexture(c, true);
}

// The IIT Delhi seal stand-in: rings and ticks (not the real emblem).
function seal(g, x, y, r) {
  g.fillStyle = '#f7f4ec';
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#c4632c';
  g.lineWidth = r * 0.12;
  g.beginPath(); g.arc(x, y, r * 0.8, 0, Math.PI * 2); g.stroke();
  g.lineWidth = r * 0.05;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35);
    g.lineTo(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58);
    g.stroke();
  }
  g.fillStyle = '#c4632c';
  g.beginPath(); g.arc(x, y, r * 0.2, 0, Math.PI * 2); g.fill();
}

// Text that shrinks to fit a width.
function fitText(g, text, x, y, maxW) {
  const w = g.measureText(text).width;
  g.save();
  g.translate(x, y);
  if (w > maxW) g.scale(maxW / w, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

// The blue board (photo 23): white seal on the left, "आई आई टी अस्पताल" over "IIT HOSPITAL".
function boardTexture() {
  const W = 1024, H = 380;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2350a6');
  gr.addColorStop(1, '#1b4290');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8ecf4';
  g.lineWidth = 8;
  g.strokeRect(10, 10, W - 20, H - 20);
  seal(g, 150, H / 2, 105);
  g.fillStyle = '#ffffff';
  g.textBaseline = 'alphabetic';
  g.font = '700 118px "Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", sans-serif';
  fitText(g, 'आई आई टी अस्पताल', 290, 168, W - 330);
  g.font = '700 120px "Helvetica Neue", Arial, sans-serif';
  fitText(g, 'IIT HOSPITAL', 300, 318, W - 340);
  const d = g.createLinearGradient(0, H * 0.8, 0, H);
  d.addColorStop(0, 'rgba(40,40,30,0)');
  d.addColorStop(1, 'rgba(40,40,30,0.18)');
  g.fillStyle = d;
  g.fillRect(0, H * 0.8, W, H * 0.2);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Striped kerb: black and white, 0.5 m each (photo 23).
function kerbTexture() {
  const W = 128, H = 16;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#262626';
  g.fillRect(0, 0, W / 2, H);
  g.fillStyle = '#ecebe5';
  g.fillRect(W / 2, 0, W / 2, H);
  grain(g, random(9211), W, H, 200, 0.12);
  return toTexture(c, true);
}

// Grey concrete paving tiles (photo 23), 2.4 m a copy.
function pavingTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9213);
  const n = 4, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t = 168 + Math.round((rand() - 0.5) * 16);
    g.fillStyle = `rgb(${t + 3},${t + 1},${t - 4})`;
    g.fillRect(i * s, j * s, s, s);
  }
  g.fillStyle = 'rgba(80,74,66,0.4)';
  for (let k = 0; k <= n; k++) {
    g.fillRect(k * s - 1, 0, 2, H);
    g.fillRect(0, k * s - 1, W, 2);
  }
  grain(g, rand, W, H, 3000, 0.06);
  return toTexture(c, true);
}

// Apollo's board (photo 25): a white end with the name mark, then teal with "Apollo Pharmacy"
// and "अपोलो फार्मेसी" in white; the store's name in Apollo's list under it.
function apolloBoardTexture() {
  const W = 1536, H = 342;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#16a597');
  gr.addColorStop(1, '#0d8a7e');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  const wEnd = W * 0.17;
  g.fillStyle = '#f6f4ee';
  g.fillRect(0, 0, wEnd, H);
  g.fillStyle = '#e8792e'; // orange edge, as on the photo's board
  g.fillRect(wEnd - 10, 0, 10, H);
  g.fillStyle = '#0d8a7e';
  g.font = '700 54px "Helvetica Neue", Arial, sans-serif';
  g.textBaseline = 'alphabetic';
  fitText(g, 'Apollo', 34, H * 0.62, wEnd - 60);
  g.strokeStyle = '#e8792e';
  g.lineWidth = 7;
  g.beginPath(); g.arc(wEnd / 2, H * 0.32, 36, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '300 112px "Helvetica Neue", Arial, sans-serif';
  const x = wEnd + 60;
  g.fillText('Apollo', x, 138);
  const aw = g.measureText('Apollo').width;
  g.font = '500 112px "Helvetica Neue", Arial, sans-serif';
  g.fillText('Pharmacy', x + aw + 24, 138);
  g.font = '700 116px "Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", sans-serif';
  fitText(g, 'अपोलो फार्मेसी', x, 268, W - x - 40);
  g.font = '500 30px "Helvetica Neue", Arial, sans-serif';
  g.fillText('IIT Hospital Campus', W - 330, H - 22);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// "LAB TESTS / DONE HERE" (photo 25): navy with white letters and an orange tag.
function labTexture() {
  const W = 512, H = 180;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#1f2f6a';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff';
  g.font = '800 78px "Helvetica Neue", Arial, sans-serif';
  g.textBaseline = 'alphabetic';
  fitText(g, 'LAB TESTS', 28, 92, W - 56);
  g.fillStyle = '#e8492e';
  g.fillRect(150, 112, 300, 54);
  g.fillStyle = '#ffffff';
  g.font = '800 40px "Helvetica Neue", Arial, sans-serif';
  fitText(g, 'DONE HERE', 168, 154, 264);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Apollo's glass front: aluminium frames, the door on the left, shelves of boxes inside and
// a counter, a poster on the glass.
function apolloFrontTexture() {
  const W = 1024, H = 688;
  const { c, g } = makeCanvas(W, H);
  const rand = random(9217);
  g.fillStyle = '#e9ecef'; // lit shop
  g.fillRect(0, 0, W, H);
  const colours = ['#d94a3a', '#2e7fc2', '#f2c230', '#4aa356', '#e2e2e2', '#8a4fb0', '#f08a3c', '#2bb3a8', '#ffffff', '#e55e8a'];
  for (let shelf = 0; shelf < 6; shelf++) { // shelves of boxes
    const y = H * 0.1 + shelf * H * 0.12;
    g.fillStyle = '#c9c5bd';
    g.fillRect(0, y + H * 0.1, W, 5);
    for (let x = 0; x < W; ) {
      const w = 10 + rand() * 22, h = H * (0.05 + rand() * 0.05);
      g.fillStyle = colours[Math.floor(rand() * colours.length)];
      g.fillRect(x, y + H * 0.1 - h, w - 2, h);
      x += w;
    }
  }
  g.fillStyle = '#d7d2c8'; // counter
  g.fillRect(W * 0.45, H * 0.78, W * 0.55, H * 0.22);
  g.fillStyle = 'rgba(30,40,50,0.18)'; // glass tint
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.12)'; // reflection
  g.beginPath();
  g.moveTo(W * 0.55, H); g.lineTo(W * 0.68, H); g.lineTo(W * 0.92, 0); g.lineTo(W * 0.79, 0);
  g.fill();
  // poster on the glass (plain)
  const pg = g.createLinearGradient(0, H * 0.35, 0, H * 0.85);
  pg.addColorStop(0, '#f5d76e');
  pg.addColorStop(1, '#f08a3c');
  g.fillStyle = pg;
  g.fillRect(W * 0.62, H * 0.42, W * 0.13, H * 0.36);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(W * 0.64, H * 0.47, W * 0.09, H * 0.05);
  // frames: door (left), its top light, fixed panes
  g.fillStyle = '#5f6468';
  const m = 12;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  for (const x of [0, W * 0.17, W * 0.42, W * 0.71, W]) g.fillRect(x - m / 2, 0, m, H);
  g.fillRect(0, H * 0.13, W * 0.42, m);
  g.fillStyle = '#b8bcbf'; // door handle
  g.fillRect(W * 0.385, H * 0.5, 8, H * 0.18);
  g.fillStyle = '#c0312b'; // small "OPEN"-style tag colour block, no text
  g.fillRect(W * 0.2, H * 0.3, W * 0.05, H * 0.04);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Corrugated sheet (Apollo's awning): grey ridges, 1 m a copy across.
function sheetTexture() {
  const W = 256, H = 32;
  const { c, g } = makeCanvas(W, H);
  for (let x = 0; x < W; x++) {
    const t = 150 + 40 * Math.sin((x / W) * Math.PI * 2 * 8);
    g.fillStyle = `rgb(${t},${t + 3},${t + 6})`;
    g.fillRect(x, 0, 1, H);
  }
  grain(g, random(9219), W, H, 300, 0.08);
  return toTexture(c, true);
}

// "AMBULANCE" in red on white (front and sides of the van, photo 21).
function ambulanceTexture() {
  const W = 512, H = 96;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#f4f4f1';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#d42a26';
  g.font = '900 74px "Helvetica Neue", Arial, sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.save();
  g.translate(W / 2, H / 2 + 3);
  const w = g.measureText('AMBULANCE').width;
  g.scale(Math.min(1, (W - 30) / w), 1);
  g.fillText('AMBULANCE', 0, 0);
  g.restore();
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    red: texMaterial(plaster(9221, [158, 52, 43], 0.06)),
    peach: texMaterial(plaster(9223, [224, 176, 150], 0.05)),
    cream: texMaterial(plaster(9225, [232, 226, 212], 0.04)),
    win: texMaterial(windowTexture(), 0.3),
    ribbon: texMaterial(ribbonTexture(), 0.25),
    glazing: texMaterial(glazingTexture(), 0.3),
    door: texMaterial(doorTexture(), 0.3),
    stone: texMaterial(stoneTexture()),
    board: texMaterial(boardTexture(), 0.45),
    kerb: texMaterial(kerbTexture(), 0.3),
    paving: texMaterial(pavingTexture(), 0.3),
    apolloBoard: texMaterial(apolloBoardTexture(), 0.5),
    lab: texMaterial(labTexture(), 0.45),
    apolloFront: texMaterial(apolloFrontTexture(), 0.45),
    sheet: texMaterial(sheetTexture(), 0.3, { side: THREE.DoubleSide }),
    amb: texMaterial(ambulanceTexture(), 0.4),
    roof: facadeMaterials().roof,
  };
  return mats;
}

// ---------- Small geometry helpers ----------
const at = (p, y) => [p[0], y, p[1]];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

// Textured quad A-B-C-D (uvs per corner) facing `face`.
function tquad(bk, A, B, C, D, face, ua, ub, uc, ud) {
  let g = cross(sub3(B, A), sub3(C, A));
  if (g[0] * face[0] + g[1] * face[1] + g[2] * face[2] < 0) {
    [B, D] = [D, B];
    [ub, ud] = [ud, ub];
    g = [-g[0], -g[1], -g[2]];
  }
  const n = norm3(g);
  tri(bk, A, B, C, n, ua, ub, uc);
  tri(bk, A, C, D, n, ua, uc, ud);
}

// Coloured quad A-B-C-D facing `face`.
function pquad(P, A, B, C, D, face, hex) {
  let g = cross(sub3(B, A), sub3(C, A));
  if (g[0] * face[0] + g[1] * face[1] + g[2] * face[2] < 0) {
    [B, D] = [D, B];
    g = [-g[0], -g[1], -g[2]];
  }
  const n = norm3(g), col = rgb(hex);
  P.pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < 6; i++) {
    P.nor.push(...n);
    P.col.push(...col);
  }
}

// ---------- Walls ----------
// One wall of an outline (frame f, length len): grey plinth, red plaster up to `top`, with
// openings: 'win' (white window set in 0.12 m, a sill; kind v = 0..3 of the texture; ac =
// window AC unit in its top light), 'ribbon' (the dark high band), 'gap' (left open: the
// entrance recess is drawn on its own).
function wall(B, f, len, openings, plinth, top) {
  const R = bucket(B, 'red'), P = bucket(B, 'parts');
  const { nx, nz } = f.e;
  const fill = (s0, s1, y0, y1) => {
    if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return;
    if (y1 <= plinth + 1e-6) cquad(P, f.p(s0, 0), f.p(s1, 0), nx, nz, y0, y1, rgb(PLINTH_GREY));
    else vquad(R, f.p(s0, 0), f.p(s1, 0), nx, nz, y0, y1, s0 / WALL_TILE, s1 / WALL_TILE, y0 / WALL_TILE, y1 / WALL_TILE);
  };
  const ys = [...new Set([0, plinth, top, ...openings.flatMap((o) => [o.y0, o.y1])])].filter((y) => y <= top).sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const ya = ys[i], yb = ys[i + 1];
    const cover = openings.filter((o) => o.y0 <= ya + 1e-6 && o.y1 >= yb - 1e-6).sort((a, b) => a.x0 - b.x0);
    let s = 0;
    for (const o of cover) {
      fill(s, o.x0, ya, yb);
      s = Math.max(s, o.x1);
    }
    fill(s, len, ya, yb);
  }
  const r = [f.p(1, 0)[0] - f.p(0, 0)[0], f.p(1, 0)[1] - f.p(0, 0)[1]]; // along the wall
  for (const o of openings) {
    if (o.kind === 'gap') continue;
    const d = o.kind === 'win' ? 0.12 : 0.08;
    const box = [f.p(o.x0, -d), f.p(o.x1, -d), f.p(o.x1, 0), f.p(o.x0, 0)];
    cap(P, box, o.y1, false, rgb(RED_SHADE)); // head
    cquad(P, f.p(o.x0, -d), f.p(o.x0, 0), r[0], r[1], o.y0, o.y1, rgb(RED_SHADE));
    cquad(P, f.p(o.x1, -d), f.p(o.x1, 0), -r[0], -r[1], o.y0, o.y1, rgb(RED_SHADE));
    solid(P, [f.p(o.x0 - 0.05, -d), f.p(o.x1 + 0.05, -d), f.p(o.x1 + 0.05, 0.06), f.p(o.x0 - 0.05, 0.06)], o.y0 - 0.06, o.y0, '#d6d0c4');
    if (o.kind === 'win') {
      const v = o.v || 0;
      vquad(bucket(B, 'win'), f.p(o.x0, -d), f.p(o.x1, -d), nx, nz, o.y0, o.y1, v / 4, (v + 1) / 4, 0, 1);
      if (o.ac) {
        const m = (o.x0 + o.x1) / 2, y1 = o.y1 - 0.06, y0 = y1 - 0.42;
        solid(P, f.q(m - 0.33, m + 0.33, -d, 0.34), y0, y1, '#dcdad4');
        cquad(P, f.p(m - 0.28, 0.345), f.p(m + 0.28, 0.345), nx, nz, y0 + 0.06, y1 - 0.06, rgb('#a3a19b'));
      }
    } else {
      vquad(bucket(B, 'ribbon'), f.p(o.x0, -d), f.p(o.x1, -d), nx, nz, o.y0, o.y1, o.x0 / 2.4, o.x1 / 2.4, 0, 1);
    }
  }
}

// Windows in even bays along a wall (no photo of the back and sides: like the front's).
function bayWindows(len, seed, y0 = 0.95, y1 = 2.35) {
  if (len < 2.8) return [];
  const rand = random(seed);
  const n = Math.max(1, Math.floor((len - 0.8) / 3.6)), bay = len / n;
  const w = Math.min(1.4, bay - 0.9);
  return Array.from({ length: n }, (_, k) => {
    const m = bay * (k + 0.5);
    const r = rand();
    return { kind: 'win', x0: m - w / 2, x1: m + w / 2, y0, y1, v: r < 0.15 ? 2 : r < 0.55 ? 0 : r < 0.85 ? 1 : 3, ac: rand() < 0.3 };
  });
}

// The front (photo 23 left of the entrance, photo 21 right of it).
function frontOpenings(len) {
  const { entrance: en } = HOSPITAL;
  const lower = (x0, x1, v, ac) => ({ kind: 'win', x0, x1, y0: 0.95, y1: 1.95, v, ac });
  return [
    { kind: 'ribbon', x0: 0.6, x1: en.s0 - 0.35, y0: 2.05, y1: 2.8 },
    lower(1.5, 2.9, 0), lower(6.6, 8.0, 1), lower(9.9, 11.3, 0),
    { kind: 'gap', x0: en.s0, x1: en.s1, y0: 0, y1: HOSPITAL.wallTop },
    { kind: 'win', x0: 19.8, x1: 20.6, y0: 0.95, y1: 2.6, v: 2 },
    { kind: 'win', x0: 25.2, x1: 26.6, y0: 0.95, y1: 2.35, v: 0, ac: true },
    { kind: 'win', x0: 28.1, x1: Math.min(29.5, len - 0.6), y0: 0.95, y1: 2.35, v: 1 },
  ];
}

function westOpenings(len) {
  const lower = (x0, x1, v, ac) => ({ kind: 'win', x0, x1, y0: 0.95, y1: 1.95, v, ac });
  return [
    { kind: 'ribbon', x0: 0.6, x1: len - 0.6, y0: 2.05, y1: 2.8 },
    lower(1.4, 2.8, 1, true), lower(5.0, 6.4, 0), lower(8.6, 10.0, 3),
  ];
}

// The fascia standing out all round (photos), its soffit and top, the parapet's inner side,
// the flat roof.
function fascia(B, ring, edges, wallTop, roof, top, out) {
  const P = bucket(B, 'parts'), E = bucket(B, 'peach');
  const outer = offsetRing(ring, edges, out);
  const inner = offsetRing(ring, edges, -0.25);
  alongRing(outer, edges, false, (a, c, nx, nz, len) => vquad(E, a, c, nx, nz, wallTop, top, 0, len / WALL_TILE, wallTop / WALL_TILE, top / WALL_TILE));
  ringFace(P, ring, outer, wallTop, false, rgb(PEACH_SOFFIT));
  ringFace(P, inner, outer, top, true, rgb(PEACH_TOP));
  alongRing(inner, edges, true, (a, c, nx, nz) => cquad(P, a, c, nx, nz, roof, top, rgb(PEACH_IN)));
  cap(bucket(B, 'roof'), inner, roof, true, null, 8);
  return inner;
}

// Entrance recess (photo 21): white back wall, the glazing and the glass door, red returns, a
// light ceiling.
function entranceRecess(B, F) {
  const { entrance: en, wallTop } = HOSPITAL;
  const P = bucket(B, 'parts'), R = bucket(B, 'red');
  const d = en.depth;
  cquad(P, F.p(en.s0, -d), F.p(en.s1, -d), F.nx, F.nz, 0, wallTop, rgb(WHITE));
  vquad(R, F.p(en.s0, -d), F.p(en.s0, 0), F.rx, F.rz, 0, wallTop, 0, d / WALL_TILE, 0, wallTop / WALL_TILE);
  vquad(R, F.p(en.s1, -d), F.p(en.s1, 0), -F.rx, -F.rz, 0, wallTop, 0, d / WALL_TILE, 0, wallTop / WALL_TILE);
  cap(P, F.q(en.s0, en.s1, -d, 0), wallTop, false, rgb('#efe7de'));
  vquad(bucket(B, 'glazing'), F.p(en.glass[0], -d + 0.02), F.p(en.glass[1], -d + 0.02), F.nx, F.nz, 0.15, 2.85, 0, 1, 0, 1);
  vquad(bucket(B, 'door'), F.p(en.door[0], -d + 0.02), F.p(en.door[1], -d + 0.02), F.nx, F.nz, 0.15, 2.85, 0, 1, 0, 1);
}

// Stone-clad piers right of the entrance (photo 21), standing out from the wall and the fascia.
function stonePiers(B, F) {
  const S = bucket(B, 'stone'), P = bucket(B, 'parts');
  const o = HOSPITAL.stoneOut, top = HOSPITAL.stoneTop;
  for (const [s0, s1] of HOSPITAL.stones) {
    vquad(S, F.p(s0, o), F.p(s1, o), F.nx, F.nz, 0, top, s0 / STONE_TILE, s1 / STONE_TILE, 0, top / STONE_TILE);
    vquad(S, F.p(s0, 0), F.p(s0, o), -F.rx, -F.rz, 0, top, 0, o / STONE_TILE, 0, top / STONE_TILE);
    vquad(S, F.p(s1, 0), F.p(s1, o), F.rx, F.rz, 0, top, 0, o / STONE_TILE, 0, top / STONE_TILE);
    solid(P, F.q(s0 - 0.03, s1 + 0.03, -0.3, o + 0.03), top, top + 0.07, '#8f877c');
  }
}

// ---------- Shell (pickable) ----------
function hospitalShell(B, b) {
  const H = HOSPITAL;
  const { ring, edges } = outline(b.polygon);
  const F = frontFrame(b.polygon), W = westFrame(b.polygon);
  edges.forEach((e, i) => {
    if (e.len < 1e-3) return;
    const f = edgeFrame(b.polygon, i);
    const openings = i === F.index ? frontOpenings(e.len) : i === W.index ? westOpenings(e.len) : bayWindows(e.len, 9300 + i);
    wall(B, f, e.len, openings, H.plinth, H.wallTop);
  });
  fascia(B, ring, edges, H.wallTop, H.roof, H.top, H.fasciaOut);
  entranceRecess(B, F);
  stonePiers(B, F);
}

function annexShell(B, b) {
  const { ring, edges } = outline(b.polygon);
  edges.forEach((e, i) => {
    if (e.len < 1e-3) return;
    wall(B, edgeFrame(b.polygon, i), e.len, bayWindows(e.len, 9400 + i, 0.95, 2.1), HOSPITAL.plinth, ANNEX.wallTop);
  });
  fascia(B, ring, edges, ANNEX.wallTop, ANNEX.roof, ANNEX.top, 0.2);
}

// Apollo (photo 25): cream walls, two white pillars with orange lines, the glass front set
// back between them, a flat roof with a parapet.
function apolloShell(B, b) {
  const A = apolloFrame();
  const { width: w, top, opening, board } = APOLLO;
  const C = bucket(B, 'cream'), P = bucket(B, 'parts');
  const { ring, edges } = outline(b.polygon);
  const front = edges.findIndex((e) => Math.abs(e.nx - A.nx) + Math.abs(e.nz - A.nz) < 0.05);
  alongRing(ring, edges, false, (a, c, nx, nz, len, i) => {
    if (i === front) return;
    vquad(C, a, c, nx, nz, 0, top, 0, len / WALL_TILE, 0, top / WALL_TILE);
    cquad(P, a, c, nx, nz, 0, 0.25, rgb(PLINTH_GREY));
  });
  // front: wall above the opening, the glass set back 0.15 m between the pillars
  const pw = 0.35, back = 0.15;
  vquad(C, A.p(0, 0), A.p(w, 0), A.nx, A.nz, opening[1], top, 0, w / WALL_TILE, opening[1] / WALL_TILE, top / WALL_TILE);
  vquad(bucket(B, 'apolloFront'), A.p(pw, -back), A.p(w - pw, -back), A.nx, A.nz, opening[0], opening[1], 0, 1, 0, 1);
  cquad(P, A.p(pw, -back), A.p(w - pw, -back), A.nx, A.nz, 0, opening[0], rgb('#5f6468'));
  cap(P, A.q(pw, w - pw, -back, 0), opening[1], false, rgb('#d9d4ca'));
  for (const [s0, s1] of [[0, pw], [w - pw, w]]) {
    solid(P, A.q(s0, s1, -back, 0.05), 0, board[0], '#f1eee8');
    for (const s of [s0 + 0.09, s1 - 0.12]) solid(P, A.q(s, s + 0.03, 0.05, 0.06), 0.25, board[0] - 0.05, '#e59a5e');
  }
  // parapet's inner side and the roof
  const inner = offsetRing(ring, edges, -0.18);
  alongRing(inner, edges, true, (a, c, nx, nz) => cquad(P, a, c, nx, nz, top - 0.45, top, rgb('#d9d3c6')));
  ringFace(P, inner, ring, top, true, rgb('#e6e0d4'));
  cap(bucket(B, 'roof'), inner, top - 0.45, true, null, 8);
}

function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    if (b.styled.key === 'hospital') hospitalShell(B, b);
    else if (b.styled.key === 'annex') annexShell(B, b);
    else if (b.styled.key === 'apollo') apolloShell(B, b);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'hospital');
}

// ---------- Details ----------
// Slab over the door, the landing with its mat, the small board on the fascia, a light.
function entranceDetails(B, F, floors, ranged) {
  const { entrance: en, porch: p, small, fasciaOut } = HOSPITAL;
  const P = bucket(B, 'parts');
  solid(P, F.q(p.s0, p.s1, -en.depth, p.out), p.y0, p.y1, '#e7c7b2');
  solid(P, F.q(p.s0, p.s1, p.out - 0.1, p.out), p.y0 - 0.1, p.y1, '#e3c0aa');
  const [lx, lz] = F.p((p.s0 + p.s1) / 2, 0.4);
  blob(P, new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), lx, p.y0 - 0.02, lz, '#fbf6e8');
  // landing (granite) and the green mat at the door (photo 21)
  solid(P, F.q(en.s0, en.s1, -en.depth, 0.6), 0, 0.14, '#8f8a82');
  cap(P, F.q(en.s0, en.s1, -en.depth, 0.6), 0.145, true, rgb('#6f6c68'));
  solid(P, F.q(en.door[0] - 0.1, en.door[1] + 0.1, -0.2, 0.55), 0.145, 0.16, '#3f8f4a');
  floors.push({ polygon: F.q(en.s0, en.s1, -en.depth, 0.6), y: 0.15 });
  // small blue board on the fascia over the entrance (photo 23)
  const o = fasciaOut + 0.03;
  solid(P, F.q(small.s - small.width / 2 - 0.03, small.s + small.width / 2 + 0.03, fasciaOut, o), small.y0 - 0.03, small.y0 + small.height + 0.03, '#d9dce2');
  vquad(bucket(B, 'board'), F.p(small.s - small.width / 2, o + 0.003), F.p(small.s + small.width / 2, o + 0.003), F.nx, F.nz, small.y0, small.y0 + small.height, 0, 1, 0, 1);
  ranged.push({ polygon: F.q(p.s0, p.s1, 0, p.out), minH: p.y0, h: p.y1 });
}

// The big board on the roof (photo 23): two steel posts, the board behind the parapet.
function roofBoard(B, F) {
  const { board: bd, roof } = HOSPITAL;
  const P = bucket(B, 'parts');
  const s0 = bd.s - bd.width / 2, s1 = bd.s + bd.width / 2, o = -bd.back;
  solid(P, F.q(s0, s1, o - 0.1, o), bd.y0, bd.y0 + bd.height, '#1a3a7c');
  vquad(bucket(B, 'board'), F.p(s0, o + 0.004), F.p(s1, o + 0.004), F.nx, F.nz, bd.y0, bd.y0 + bd.height, 0, 1, 0, 1);
  for (const s of [s0 + 0.55, s1 - 0.55]) {
    solid(P, F.q(s - 0.05, s + 0.05, o - 0.2, o - 0.1), roof, bd.y0 + bd.height - 0.1, '#5b5f63');
    solid(P, F.q(s - 0.12, s + 0.12, o - 0.27, o - 0.03), roof, roof + 0.12, '#9d9a94');
  }
  // the lamp on the roof right of the board (photo 23)
  const [lx, lz] = F.p(11.4, -2.4);
  rod(P, [lx, roof, lz], [lx, 7.4, lz], 0.06, '#2b2d2f');
  const [hx, hz] = F.p(11.4, -1.4);
  rod(P, [lx, 7.35, lz], [hx, 7.55, hz], 0.035, '#2b2d2f');
  blob(P, new THREE.BoxGeometry(0.42, 0.12, 0.24), hx, 7.5, hz, '#2f3133');
}

// Kerb along a closed line, centred on it: striped faces and top.
function kerbRing(B, pts, h, w) {
  const K = bucket(B, 'kerb');
  let u = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const box = thinBox(a, c, w / 2);
    const nx = (box[0][0] - a[0]) / (w / 2), nz = (box[0][1] - a[1]) / (w / 2);
    vquad(K, box[0], box[1], nx, nz, 0, h, u, u + len, 0, 1);
    vquad(K, box[3], box[2], -nx, -nz, 0, h, u, u + len, 0, 1);
    tquad(K, at(box[0], h), at(box[1], h), at(box[2], h), at(box[3], h), [0, 1, 0], [u, 0], [u + len, 0], [u + len, 1], [u, 1]);
    u += len;
  }
}

// The round island (photos 21, 23): striped kerb, a band of low flowering plants inside it,
// clipped bushes on the side towards the building, the white flagpole on its plinth, the
// clipped "mushroom" tree in a ring of soil.
function island(B, F, rand, colliders) {
  const P = bucket(B, 'parts');
  const { loop, island: is } = HOSPITAL;
  const [cx, cz] = loop.c;
  const kr = is.r - is.kerb / 2;
  kerbRing(B, Array.from({ length: 48 }, (_, k) => [cx + kr * Math.cos((k / 48) * Math.PI * 2), cz + kr * Math.sin((k / 48) * Math.PI * 2)]), 0.28, is.kerb);
  // ground cover along the kerb (dark green, a few flowers)
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2 + rand() * 0.05, r = is.r - 0.55 - rand() * 0.3;
    const geo = new THREE.IcosahedronGeometry(0.22 + rand() * 0.12, 0);
    geo.scale(1, 0.5, 1);
    const flower = rand() < 0.22;
    blob(P, geo, cx + Math.cos(a) * r, 0.1, cz + Math.sin(a) * r, flower ? ['#e0643c', '#f2b83a', '#e05aa0'][Math.floor(rand() * 3)] : ['#35602a', '#3e6b2f', '#2c5223'][Math.floor(rand() * 3)], 0.08, rand);
  }
  // clipped bushes on the building side
  const toward = [-F.nx, -F.nz];
  for (const [side, r0] of [[-1.9, 0.7], [0.4, 0.62], [2.4, 0.66]]) {
    const x = cx + toward[0] * 3.2 + F.rx * side, z = cz + toward[1] * 3.2 + F.rz * side;
    const geo = new THREE.IcosahedronGeometry(r0, 2);
    geo.scale(1, 0.85, 1);
    blob(P, geo, x, r0 * 0.75, z, '#3a6a2c', 0.08, rand);
  }
  // flagpole on a small plinth (photo 23: no flag flying)
  const fx = cx - F.rx * 1.6 + F.nx * 0.7, fz = cz - F.rz * 1.6 + F.nz * 0.7;
  solid(P, [[fx - 0.36, fz - 0.36], [fx + 0.36, fz - 0.36], [fx + 0.36, fz + 0.36], [fx - 0.36, fz + 0.36]], 0, 0.36, '#8a5444');
  rod(P, [fx, 0.36, fz], [fx, 9.2, fz], 0.055, '#f2f2ee');
  blob(P, new THREE.SphereGeometry(0.1, 10, 8), fx, 9.28, fz, '#c9b26a');
  colliders.push([[fx - 0.38, fz - 0.38], [fx + 0.38, fz - 0.38], [fx + 0.38, fz + 0.38], [fx - 0.38, fz + 0.38]]);
  // clipped tree: thin trunk, flat round crown (photo 23), in a ring of soil
  const tx = cx + toward[0] * 0.5 + F.rx * 0.2, tz = cz + toward[1] * 0.5 + F.rz * 0.2;
  cap(P, circleRing(tx, tz, 0.8, 16), 0.045, true, rgb('#6e5a44'));
  rod(P, [tx, 0, tz], [tx + 0.05, 1.95, tz + 0.03], 0.06, '#5b4636');
  const crown = new THREE.SphereGeometry(0.9, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  crown.scale(1, 0.62, 1);
  blob(P, crown, tx + 0.05, 1.85, tz + 0.03, '#3f6d2d', 0.1, rand);
  const under = new THREE.CircleGeometry(0.9, 18);
  under.rotateX(Math.PI / 2);
  blob(P, under, tx + 0.05, 1.85, tz + 0.03, '#2d4f21', 0.05, rand);
  colliders.push(circleRing(tx, tz, 0.15, 8));
}

// A textured label on a vertical face with outward normal m ([x, z]), centred on c, reading
// left to right as seen from outside.
function faceText(T, c, m, half, y0, y1) {
  const r = [m[1], -m[0]]; // the right hand of someone looking at the face
  const a = [c[0] - r[0] * half, c[1] - r[1] * half], b = [c[0] + r[0] * half, c[1] + r[1] * half];
  tquad(T, at(a, y0), at(b, y0), at(b, y1), at(a, y1), [m[0], 0, m[1]], [0, 0], [1, 0], [1, 1], [0, 1]);
}

// A parked ambulance (both photos): a white van with dark windows, red stripe, "AMBULANCE"
// in red, a light bar.
function ambulance(B, F, colliders) {
  const P = bucket(B, 'parts'), T = bucket(B, 'amb');
  const am = HOSPITAL.ambulance;
  const [cx, cz] = F.p(am.s, am.o);
  const h = am.turn; // heading, from along the face (+s) towards +o
  const d = F.dir(Math.cos(h), Math.sin(h)); // forward
  const n = [-d[1], d[0]]; // left
  const L = am.length / 2, Wd = am.width / 2;
  const pt = (x, z) => [cx + d[0] * x + n[0] * z, cz + d[1] * x + n[1] * z];
  const box = (x0, x1, z0, z1, y0, y1, hex) => solid(P, [pt(x0, z0), pt(x1, z0), pt(x1, z1), pt(x0, z1)], y0, y1, hex);
  box(-L, L, -Wd, Wd, 0.32, 1.0, '#f2f2ef'); // lower body
  box(-L, L - 0.25, -Wd + 0.04, Wd - 0.04, 1.0, 1.9, '#f4f4f1'); // upper body
  box(-L - 0.05, L + 0.05, -Wd - 0.01, Wd + 0.01, 0.92, 1.0, '#cf2b26'); // red stripe
  box(-L - 0.06, -L + 0.1, -Wd + 0.05, Wd - 0.05, 0.3, 0.52, '#3b3d40'); // bumpers
  box(L - 0.1, L + 0.07, -Wd + 0.05, Wd - 0.05, 0.3, 0.52, '#3b3d40');
  box(-L + 1.2, L - 0.15, -0.35, 0.35, 1.9, 1.98, '#e6e6e2'); // roof rack
  box(L - 0.75, L - 0.35, -0.55, 0.55, 1.9, 2.04, '#d8302a'); // light bar
  box(L - 0.75, L - 0.35, -0.1, 0.1, 1.9, 2.05, '#2f6fd8');
  // windscreen (sloped a little) and side windows
  const glass = '#1d252c';
  pquad(P, at(pt(L - 0.24, -Wd + 0.1), 1.08), at(pt(L - 0.24, Wd - 0.1), 1.08), at(pt(L - 0.32, Wd - 0.12), 1.82), at(pt(L - 0.32, -Wd + 0.12), 1.82), [d[0], 0.2, d[1]], glass);
  for (const sgn of [-1, 1]) {
    const z = sgn * (Wd - 0.035);
    pquad(P, at(pt(L - 1.4, z), 1.12), at(pt(L - 0.35, z), 1.12), at(pt(L - 0.4, z), 1.78), at(pt(L - 1.4, z), 1.78), [n[0] * sgn, 0, n[1] * sgn], glass);
    pquad(P, at(pt(-L + 0.2, z), 1.15), at(pt(-L + 1.6, z), 1.15), at(pt(-L + 1.6, z), 1.75), at(pt(-L + 0.2, z), 1.75), [n[0] * sgn, 0, n[1] * sgn], '#dfe3e6');
    // "AMBULANCE" on the side
    faceText(T, pt((-L + 1.75 + L - 1.5) / 2, sgn * (Wd + 0.008)), [n[0] * sgn, n[1] * sgn], (L - 1.5 - (-L + 1.75)) / 2, 0.55, 0.88);
    // wheels
    for (const x of [-L + 0.7, L - 0.75]) {
      const [wx, wz] = pt(x, sgn * (Wd - 0.12));
      const geo = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 16);
      geo.rotateX(Math.PI / 2);
      geo.rotateY(-Math.atan2(d[1], d[0]));
      blob(P, geo, wx, 0.31, wz, '#1b1b1c');
      const hub = new THREE.CylinderGeometry(0.15, 0.15, 0.235, 12);
      hub.rotateX(Math.PI / 2);
      hub.rotateY(-Math.atan2(d[1], d[0]));
      blob(P, hub, wx, 0.31, wz, '#a9adb0');
    }
  }
  // "AMBULANCE" on the front, headlights
  faceText(T, pt(L + 0.008, 0), d, Wd - 0.12, 0.6, 0.88);
  for (const z of [-Wd + 0.25, Wd - 0.25]) box(L - 0.02, L + 0.03, z - 0.14, z + 0.14, 0.58, 0.72, '#f6f1d8');
  colliders.push([pt(-L - 0.05, -Wd - 0.05), pt(L + 0.08, -Wd - 0.05), pt(L + 0.08, Wd + 0.05), pt(-L - 0.05, Wd + 0.05)]);
}

// Roof plant: black water tanks on stands and AC units on the wings.
function roofPlant(B, inner, roof, rand) {
  const P = bucket(B, 'parts');
  roofSpots(inner, 3.0, 9, 6).forEach((s, i) => {
    if (i % 2 === 0) {
      solid(P, [[s.x - 1.0, s.z - 0.6], [s.x + 1.0, s.z - 0.6], [s.x + 1.0, s.z + 0.6], [s.x - 1.0, s.z + 0.6]], roof, roof + 0.5, '#8d8a85');
      for (const dx of [-0.5, 0.5]) blob(P, new THREE.CylinderGeometry(0.5, 0.54, 1.15, 16), s.x + dx, roof + 1.08, s.z, '#252729', 0.02, rand);
    } else {
      for (let k = 0; k < 3; k++) {
        const x = s.x - 1.1 + k * 1.1;
        solid(P, [[x - 0.42, s.z - 0.3], [x + 0.42, s.z - 0.3], [x + 0.42, s.z + 0.3], [x - 0.42, s.z + 0.3]], roof, roof + 0.62, '#d9d7d1');
        blob(P, new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), x, roof + 0.64, s.z, '#55595c');
      }
    }
  });
}

// Apollo's details (photo 25): teal board on the front, the sheet awning above it on
// brackets, "LAB TESTS" board, green cross on an arm, granite platform, mat, potted plant,
// a tank on the roof.
function apolloDetails(B, rand, colliders, floors) {
  const P = bucket(B, 'parts');
  const A = apolloFrame();
  const { width: w, board, platform, top } = APOLLO;
  // board
  solid(P, A.q(-0.05, w + 0.05, 0, 0.2), board[0], board[1], '#0c7f74');
  vquad(bucket(B, 'apolloBoard'), A.p(-0.05, 0.204), A.p(w + 0.05, 0.204), A.nx, A.nz, board[0], board[1], 0, 1, 0, 1);
  // awning: sloping sheet from the wall over the board, brackets under it
  const S = bucket(B, 'sheet');
  const yHi = top - 0.12, yLo = board[1] + 0.12, out = 1.05;
  const a0 = at(A.p(-0.12, 0), yHi), a1 = at(A.p(w + 0.12, 0), yHi), a2 = at(A.p(w + 0.12, out), yLo), a3 = at(A.p(-0.12, out), yLo);
  tquad(S, a0, a1, a2, a3, [A.nx * 0.3, 1, A.nz * 0.3], [0, 0], [w + 0.24, 0], [w + 0.24, out], [0, out]);
  solid(P, A.q(-0.12, w + 0.12, out - 0.04, out + 0.02), yLo - 0.08, yLo + 0.02, '#8b8f93'); // front edge
  for (const s of [0.15, w / 2, w - 0.15]) rod(P, at(A.p(s, 0.02), board[1] + 0.05), at(A.p(s, out - 0.05), yLo - 0.04), 0.025, '#6d7175');
  // LAB TESTS board, hung under the main board on the right
  solid(P, A.q(2.95, 4.05, 0.0, 0.05), 2.3, 2.76, '#1a285c');
  vquad(bucket(B, 'lab'), A.p(2.95, 0.054), A.p(4.05, 0.054), A.nx, A.nz, 2.3, 2.76, 0, 1, 0, 1);
  // green cross on an arm off the right end, facing along the street
  rod(P, at(A.p(w + 0.02, 0.05), 3.3), at(A.p(w + 0.02, 0.95), 3.3), 0.025, '#6d7175');
  const crossFace = (sgn) => {
    const e = 0.074 * sgn, nrm = [A.rx * sgn, 0, A.rz * sgn];
    const q = (o0, o1, y0, y1, hex) => {
      const p0 = A.p(w + 0.08 + e, o0), p1 = A.p(w + 0.08 + e, o1);
      pquad(P, at(p0, y0), at(p1, y0), at(p1, y1), at(p0, y1), nrm, hex);
    };
    q(0.32, 0.92, 2.72, 3.32, '#f3f5f2');
    q(0.54, 0.7, 2.79, 3.25, '#1f9a4b');
    q(0.39, 0.85, 2.94, 3.1, '#1f9a4b');
  };
  solid(P, [A.p(w + 0.01, 0.32), A.p(w + 0.15, 0.32), A.p(w + 0.15, 0.92), A.p(w + 0.01, 0.92)], 2.72, 3.32, '#e6e8e4');
  crossFace(1);
  crossFace(-1);
  // granite platform, mat, plant
  solid(P, A.q(-0.2, w + 0.2, 0, platform.out), 0, platform.h - 0.005, '#2f3236');
  cap(P, A.q(-0.2, w + 0.2, 0, platform.out), platform.h, true, rgb('#3c4044'));
  floors.push({ polygon: A.q(-0.2, w + 0.2, 0, platform.out), y: platform.h });
  solid(P, A.q(0.75, 1.65, 0.05, 0.75), platform.h, platform.h + 0.015, '#3d7f45');
  const [px, pz] = A.p(-0.02, 0.62);
  blob(P, new THREE.CylinderGeometry(0.2, 0.15, 0.36, 14), px, platform.h + 0.18, pz, '#eae6dc');
  rod(P, [px, platform.h + 0.3, pz], [px + 0.03, platform.h + 1.15, pz], 0.025, '#5b4636');
  for (let k = 0; k < 7; k++) {
    const geo = new THREE.IcosahedronGeometry(0.16 + rand() * 0.08, 0);
    blob(P, geo, px + (rand() - 0.5) * 0.45, platform.h + 0.95 + rand() * 0.45, pz + (rand() - 0.5) * 0.45, ['#3c6e2e', '#4a7d36', '#2f5b25'][k % 3], 0.1, rand);
  }
  colliders.push(circleRing(px, pz, 0.24, 8));
  // tank on the roof
  const [rx, rz] = A.p(w * 0.7, -2.4);
  blob(P, new THREE.CylinderGeometry(0.5, 0.54, 1.1, 16), rx, top - 0.45 + 0.55, rz, '#242628', 0.02, rand);
}

function paving(B, polygons) {
  const T = bucket(B, 'paving');
  for (const ring of polygons) cap(T, ring, 0.09, true, null, 2.4);
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(9331);
  for (const b of list) {
    if (b.styled.key === 'hospital') {
      const F = frontFrame(b.polygon);
      entranceDetails(B, F, floors, ranged);
      roofBoard(B, F);
      island(B, F, rand, colliders);
      ambulance(B, F, colliders);
      const { ring, edges } = outline(b.polygon);
      roofPlant(B, offsetRing(ring, edges, -0.25), HOSPITAL.roof, rand);
      const pave = [frontPaving(b.polygon), westPaving(b.polygon)];
      paving(B, pave);
      for (const [s0, s1] of HOSPITAL.stones) colliders.push(F.q(s0, s1, 0, HOSPITAL.stoneOut));
      // Trees stay off the island, the paving and the view of the front from the road
      avoid.push(islandRing(), ...pave, F.q(-3, 27, 0, 24));
    } else if (b.styled.key === 'apollo') {
      apolloDetails(B, rand, colliders, floors);
      paving(B, [pharmacyPaving()]);
      avoid.push(pharmacyPaving());
    }
  }
  const meshes = meshesOf(B, materials(), null, 'hospital-details');
  for (const m of meshes) scene.add(m);
  console.log(`Hospital: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const hospital = { shell, details };
