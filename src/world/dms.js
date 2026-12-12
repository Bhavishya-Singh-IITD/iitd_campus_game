// Department of Management Studies (the MBA building, OSM "Vishwakarma Bhawan"), from the
// owner's photo `images (36).jpeg` (12 Dec 2026). Plan and heights in dmsLayout.js.
// - Cream stone everywhere, a deep grid: 3D pilasters on every bay line and a band at every
//   floor, the windows set back in stone reveals (dark glass, a light top strip, curtains).
// - Tall left wing (ground + 6), lower right wing and the rest (ground + 4), a plain box-like
//   tower where the curve meets the right wing (ground + 5, a thin cornice slab).
// - Between the wings a concave curve with two ribbon windows, over a terrace; in front of it the
//   round drum (two floors of windows between thin pilasters, a band, a cornice, a railing) on
//   columns over the entrance; glass doors behind; red stone steps.
// - The podium along the front: dark recessed ground floor between stone piers, the fascia with
//   the name in Hindi and English (left part) and the maroon board (right part), solar panels on
//   its roof; a small blue board on the left wing.
// - In front: paving, planters, red benches, lamp posts; on the roofs a lift room, tanks, AC units.
// The seals are stand-ins (not the real emblem); the boards' small text is from the photo where it
// can be read. Everything behind the front is a guess (TODO owner).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { bucket, tri, solid, blob, vquad, cquad, cap, rgb, snapshot, own, meshesOf, rod, circleRing } from './hostelKit.js';
import {
  DMS, level, FLOORS, TOP, ROOF, toWorld, dirWorld, ringWorld, rectRing, dmsGrid, dmsWalls, dmsRects,
  drumEnds, drumAt, drumArc, drumDisc, curveArc, curveBlock, porchRing, stepRings, forecourtRing, pathRing,
  planterRings, BENCHES, LAMPS,
} from './dmsLayout.js';

const { bay: BAY, pier: PIER, out: OUT, plinth: PLINTH, roofIn: ROOF_IN } = DMS;
const L1 = level(1), L2 = level(2), L3 = level(3);
const PODIUM_BAY = 3.4;
const CURVE_TILE = 6;
const DRUM_TILE = 3.8; // two bays of 1.9 m along the drum
const STONE = '#ead5b9';
const STONE_LIGHT = '#f1e2cc';
const STONE_DARK = '#ccb497';
const REVEAL = '#a8927a';
// mostly dark glass in the photo: grey and blue blinds, few light curtains
const CURTAINS = ['#6f7a82', '#5d6870', '#8a949a', '#4d5a66', '#9aa3a8', '#7d8a96', '#c9c3b5', '#596a78'];
const DEVA = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
const LATIN = '"Helvetica Neue", Arial, sans-serif';

// ---------- Textures ----------
// Cream stone with faint block joints (rows 0.6 m, blocks about 1.5 m).
function stoneBase(g, P, rand, W, H, tileW, top, y0 = 0) {
  g.fillStyle = STONE;
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, Math.round((W * H) / 45000), 30, 160, 0.07);
  const n = Math.max(1, Math.round(tileW / 1.5)), bw = tileW / n;
  g.fillStyle = 'rgba(125,104,80,0.15)';
  let row = 0;
  for (let y = 0; y < top - y0; y += 0.6, row++) {
    g.fillRect(0, P.Y(y) - 0.6, W, 1.2);
    for (let k = 0; k < n; k++) g.fillRect(P.X(k * bw + (row % 2) * bw / 2), P.Y(y + 0.6), 1.2, P.Y(y) - P.Y(y + 0.6));
  }
}

function shadeBelow(g, P, W, y, depth = 0.5, a = 0.22) {
  const gr = g.createLinearGradient(0, P.Y(y), 0, P.Y(y - depth));
  gr.addColorStop(0, `rgba(70,52,34,${a})`);
  gr.addColorStop(1, 'rgba(70,52,34,0)');
  g.fillStyle = gr;
  g.fillRect(0, P.Y(y), W, P.Y(y - depth) - P.Y(y));
}

function windowAC(P, g, rand, cx, y, w, h) {
  P.box(cx - w / 2, cx + w / 2, y, y + h, ['#e2dccd', '#d8d1c0', '#ece7da'][Math.floor(rand() * 3)]);
  for (let k = 0.12; k < 0.9; k += 0.14) P.box(cx - w * 0.42, cx + w * 0.42, y + h * k, y + h * k + h * 0.04, 'rgba(0,0,0,0.25)');
}

// A window set back in a deep stone reveal (photo): two panes and a light top strip, the shade
// of the lintel and the left reveal, a light sill.
function bayWindow(P, g, rand, x0, x1, y0, y1, ac = false) {
  P.box(x0 - 0.16, x1 + 0.16, y0 - 0.1, y1 + 0.16, REVEAL);
  const split = y1 - 0.5, mid = (x0 + x1) / 2;
  pane(g, rand, P.X(x0), P.Y(split), P.X(mid) - P.X(x0), P.Y(y0) - P.Y(split), '#57534c', CURTAINS);
  pane(g, rand, P.X(mid), P.Y(split), P.X(x1) - P.X(mid), P.Y(y0) - P.Y(split), '#57534c', CURTAINS);
  P.box(x0, x1, split, y1, ['#aeb8bd', '#8d99a0', '#6b7880', '#c4cacb'][Math.floor(rand() * 4)]);
  P.box(x0, x1, split - 0.04, split + 0.04, '#57534c');
  P.box(mid - 0.03, mid + 0.03, split, y1, '#57534c');
  if (ac) windowAC(P, g, rand, x0 + (x1 - x0) * (rand() < 0.5 ? 0.27 : 0.73), y0 + 0.05, 0.62, 0.42);
  const gr = g.createLinearGradient(0, P.Y(y1 + 0.16), 0, P.Y(y1 - 0.75));
  gr.addColorStop(0, 'rgba(25,16,8,0.62)');
  gr.addColorStop(1, 'rgba(25,16,8,0)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0 - 0.16), P.Y(y1 + 0.16), P.X(x1 + 0.16) - P.X(x0 - 0.16), P.Y(y1 - 0.75) - P.Y(y1 + 0.16));
  const gl = g.createLinearGradient(P.X(x0 - 0.16), 0, P.X(x0 + 0.3), 0);
  gl.addColorStop(0, 'rgba(25,16,8,0.4)');
  gl.addColorStop(1, 'rgba(25,16,8,0)');
  g.fillStyle = gl;
  g.fillRect(P.X(x0 - 0.16), P.Y(y1 + 0.16), P.X(x0 + 0.3) - P.X(x0 - 0.16), P.Y(y0 - 0.1) - P.Y(y1 + 0.16));
  P.box(x0 - 0.2, x1 + 0.2, y0 - 0.14, y0, STONE_LIGHT); // sill
}

// The grid faces: four bays a copy, every floor different (seeded); the 3D pilasters and bands
// stand on the lighter strips.
function gridTexture(seed, floors, H) {
  const W = 1024, top = level(floors) + 1.0, tileW = 4 * BAY;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, tileW, top);
  stoneBase(g, P, rand, W, H, tileW, top);
  P.band(0, PLINTH, '#ad9a80');
  for (let k = 0; k < floors; k++) {
    const f = level(k);
    const [y0, y1] = k === 0 ? [1.0, 3.95] : [f + 0.8, f + 3.0];
    for (let m = 0; m < 4; m++) bayWindow(P, g, rand, m * BAY + 0.62, (m + 1) * BAY - 0.62, y0, y1, k > 0 && rand() < 0.12);
  }
  for (let k = 1; k <= floors; k++) {
    P.band(level(k) - 0.15, level(k) + 0.2, STONE_LIGHT);
    shadeBelow(g, P, W, level(k) - 0.15);
  }
  for (let m = 0; m <= 4; m++) P.box(m * BAY - PIER, m * BAY + PIER, PLINTH, top - 1.0, STONE_LIGHT);
  P.band(top - 0.14, top, STONE_LIGHT);
  grain(g, rand, W, H, 9000, 0.035);
  return toTexture(c);
}

// The podium: stone piers, the dark recessed ground floor (glass deep in shadow), a lintel, the
// plain fascia (the name and the board are on top of it).
function podiumTexture(seed) {
  const W = 1024, H = 512, tileW = 2 * PODIUM_BAY, top = TOP.podium;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, tileW, top);
  stoneBase(g, P, rand, W, H, tileW, top);
  P.band(0, PLINTH, '#ad9a80');
  for (let m = 0; m < 2; m++) {
    const x0 = m * PODIUM_BAY + 0.45, x1 = (m + 1) * PODIUM_BAY - 0.45;
    P.box(x0, x1, PLINTH, 3.65, '#1f2225');
    const gr = g.createLinearGradient(0, P.Y(3.6), 0, P.Y(PLINTH));
    gr.addColorStop(0, '#2c3236');
    gr.addColorStop(1, '#3d454a');
    g.fillStyle = gr;
    g.fillRect(P.X(x0 + 0.12), P.Y(3.45), P.X(x1 - 0.12) - P.X(x0 + 0.12), P.Y(PLINTH + 0.1) - P.Y(3.45));
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(200,215,225,${0.04 + rand() * 0.06})`;
      const x = P.X(x0) + rand() * (P.X(x1) - P.X(x0));
      g.fillRect(x, P.Y(3.4), 6 + rand() * 18, P.Y(PLINTH) - P.Y(3.4));
    }
    const nm = 3;
    for (let i = 0; i <= nm; i++) { const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / nm; P.box(x - 0.03, x + 0.03, PLINTH + 0.1, 3.45, '#6c7174'); }
    P.box(x0 + 0.12, x1 - 0.12, 2.5, 2.56, '#6c7174');
    const sh = g.createLinearGradient(0, P.Y(3.65), 0, P.Y(2.4));
    sh.addColorStop(0, 'rgba(10,8,6,0.7)');
    sh.addColorStop(1, 'rgba(10,8,6,0)');
    g.fillStyle = sh;
    g.fillRect(P.X(x0), P.Y(3.65), P.X(x1) - P.X(x0), P.Y(2.4) - P.Y(3.65));
    P.box(x0 - 0.05, x1 + 0.05, PLINTH, PLINTH + 0.12, STONE_DARK);
  }
  P.band(3.65, 3.9, STONE_LIGHT);
  shadeBelow(g, P, W, 3.65, 0.3, 0.3);
  P.band(top - 0.14, top, STONE_LIGHT);
  grain(g, rand, W, H, 4000, 0.035);
  return toTexture(c);
}

// The tower and the stair core: plain stone with a narrow window on each floor.
function plainTexture(seed, tileW, top, H, windows) {
  const W = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, tileW, top);
  stoneBase(g, P, rand, W, H, tileW, top);
  P.band(0, PLINTH, '#ad9a80');
  if (windows) {
    for (let k = 1; level(k) + 3 < top - 1; k++) {
      const f = level(k) + (windows === 'stair' ? (k % 2) * 1.6 : 0);
      bayWindow(P, g, rand, tileW / 2 - 0.35, tileW / 2 + 0.35, f + 0.9, f + 2.5);
    }
  }
  P.band(top - 0.14, top, STONE_LIGHT);
  grain(g, rand, W, H, 5000, 0.035);
  return toTexture(c);
}

// The curve: two ribbon windows (dark glass, mullions every 1.2 m), stone spandrels, the top
// band with a shadowed slot under the coping (photo). Covers the terrace (12 m) to the top.
function curveTexture(seed) {
  const W = 1024, H = 1024, y0 = TOP.cbase, span = TOP.mid - y0;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, CURVE_TILE, span);
  stoneBase(g, P, rand, W, H, CURVE_TILE, TOP.mid, y0);
  for (const fl of [L3, level(4)]) {
    const f = fl - y0, a = f + 0.95, b = f + 2.85;
    const gr = g.createLinearGradient(0, P.Y(b), 0, P.Y(a));
    gr.addColorStop(0, '#5d7280');
    gr.addColorStop(0.5, '#33424b');
    gr.addColorStop(1, '#222b31');
    g.fillStyle = gr;
    g.fillRect(0, P.Y(b), W, P.Y(a) - P.Y(b));
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(220,232,240,${0.05 + rand() * 0.08})`;
      g.fillRect(rand() * W, P.Y(b), 20 + rand() * 60, P.Y(a) - P.Y(b));
    }
    for (let x = 0; x <= CURVE_TILE + 0.01; x += 1.2) P.box(x - 0.035, x + 0.035, a, b, '#43484b');
    P.box(0, CURVE_TILE, b - 0.62, b - 0.56, '#43484b');
    P.box(0, CURVE_TILE, a - 0.06, a, STONE_LIGHT);
    shadeBelow(g, P, W, b, 0.45, 0.4);
  }
  P.box(0, CURVE_TILE, level(5) - y0 + 0.05, level(5) - y0 + 0.4, '#5b4f42');
  P.band(span - 0.14, span, STONE_LIGHT);
  grain(g, rand, W, H, 6000, 0.035);
  return toTexture(c);
}

// The drum: two floors of windows between thin pilasters (photo), from the first floor up.
function drumTexture(seed) {
  const W = 1024, H = 1024, span = L3 - L1;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, DRUM_TILE, span);
  stoneBase(g, P, rand, W, H, DRUM_TILE, L3, L1);
  for (const f of [0, L2 - L1]) {
    for (let m = 0; m < 2; m++) bayWindow(P, g, rand, m * 1.9 + 0.32, (m + 1) * 1.9 - 0.32, f + 0.85, f + 2.85);
  }
  for (let m = 0; m <= 2; m++) P.box(m * 1.9 - 0.14, m * 1.9 + 0.14, 0, span, STONE_LIGHT);
  P.band(L2 - L1 - 0.12, L2 - L1 + 0.15, STONE_LIGHT);
  shadeBelow(g, P, W, L2 - L1 - 0.12);
  grain(g, rand, W, H, 5000, 0.035);
  return toTexture(c);
}

// The entrance glass behind the porch: aluminium grid, a double door in the middle, the lit
// lobby glimpsed inside. One copy across the whole opening.
function entranceTexture(len) {
  const W = 1024, H = 512, top = L1;
  const { c, g } = makeCanvas(W, H);
  const rand = random(6611);
  const P = painter(g, W, H, len, top);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#6f8390');
  gr.addColorStop(0.5, '#3f4f58');
  gr.addColorStop(1, '#2a3338');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  P.box(0, len, 3.25, 3.45, 'rgba(255,245,215,0.35)'); // lights inside
  for (let x = 0.8; x < len; x += 1.6) P.box(x - 0.25, x + 0.25, 3.3, 3.38, 'rgba(255,250,230,0.8)');
  P.box(len * 0.18, len * 0.3, PLINTH, 1.5, 'rgba(110,80,55,0.55)'); // reception desk
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(225,235,242,${0.04 + rand() * 0.06})`;
    const x = rand() * W;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 50, 0); g.lineTo(x - 40, H); g.lineTo(x - 90, H); g.fill();
  }
  const al = '#b7bcbf', mid = len / 2, dw = 1.2;
  P.box(0, len, PLINTH, PLINTH + 0.1, al);
  P.box(0, len, 3.0, 3.1, al);
  P.box(0, len, top - 0.12, top, al);
  const n = Math.round(len / 1.1);
  for (let i = 0; i <= n; i++) {
    const x = (len * i) / n;
    if (Math.abs(x - mid) < dw - 0.05) continue;
    P.box(x - 0.05, x + 0.05, PLINTH, top, al);
  }
  for (const s of [-1, 1]) { // door leaves with push bars
    const x0 = mid + s * dw, x1 = mid;
    P.box(Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, PLINTH, 3.0, '#8e9497');
    P.box(Math.min(x0, x1) + 0.05, Math.max(x0, x1) - 0.05, PLINTH + 0.12, 2.9, '#405058');
    P.box(mid + s * 0.15 - 0.03, mid + s * 0.15 + 0.03, 0.95, 1.95, '#d9dcdd');
  }
  return toTexture(c);
}

function pavingTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(6612);
  const n = 4, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t = 182 + Math.round((rand() - 0.5) * 18);
    g.fillStyle = `rgb(${t + 6},${t},${t - 8})`;
    g.fillRect(i * s, j * s, s, s);
  }
  g.fillStyle = 'rgba(90,80,68,0.38)';
  for (let k = 0; k <= n; k++) { g.fillRect(k * s - 1, 0, 2, H); g.fillRect(0, k * s - 1, W, 2); }
  grain(g, rand, W, H, 3000, 0.06);
  return toTexture(c, true);
}

// One solar module (1 m x 1.65 m): blue-black cells, white lines, an aluminium edge.
function solarTexture() {
  const W = 128, H = 208;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#c3c7c9';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d2a44';
  g.fillRect(3, 3, W - 6, H - 6);
  g.fillStyle = 'rgba(200,215,235,0.35)';
  for (let x = 3; x < W; x += (W - 6) / 6) g.fillRect(x, 3, 1, H - 6);
  for (let y = 3; y < H; y += (H - 6) / 10) g.fillRect(3, y, W - 6, 1);
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, 'rgba(160,190,230,0.25)');
  gr.addColorStop(0.5, 'rgba(160,190,230,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  return toTexture(c, true);
}

// ---------- Boards (one canvas, three rows) ----------
const SIGN_ROWS = { fascia: [0, 336], maroon: [336, 746], blue: [746, 1386] };
const SIGN_H = 1386;

function arcText(g, text, cx, cy, r, a0, a1, top) {
  const chars = [...text];
  chars.forEach((ch, i) => {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / chars.length;
    g.save();
    g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
    g.fillText(ch, 0, 0);
    g.restore();
  });
}

// A round seal (stand-in, not the real emblem): a cog edge, the name round it, a lamp in a cog.
function seal(g, cx, cy, R, ink, paper) {
  g.save();
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2, r = i % 2 ? R * 0.95 : R;
    i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.fill();
  g.fillStyle = paper;
  g.beginPath(); g.arc(cx, cy, R * 0.88, 0, Math.PI * 2); g.fill();
  g.strokeStyle = ink;
  g.lineWidth = Math.max(2, R * 0.03);
  for (const r of [0.84, 0.6]) { g.beginPath(); g.arc(cx, cy, R * r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${Math.round(R * 0.15)}px ${DEVA}`;
  arcText(g, 'भारतीय प्रौद्योगिकी संस्थान दिल्ली', cx, cy, R * 0.72, -Math.PI * 0.92, -Math.PI * 0.08, true);
  g.font = `700 ${Math.round(R * 0.11)}px ${LATIN}`;
  arcText(g, 'INDIAN INSTITUTE OF TECHNOLOGY DELHI', cx, cy, R * 0.72, Math.PI * 0.97, Math.PI * 0.03, false);
  g.beginPath();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2, r = i % 2 ? R * 0.4 : R * 0.46;
    i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.fill();
  g.fillStyle = paper;
  g.beginPath(); g.arc(cx, cy, R * 0.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(cx - R * 0.12, cy + R * 0.17); g.lineTo(cx + R * 0.12, cy + R * 0.17);
  g.lineTo(cx + R * 0.05, cy - R * 0.02); g.lineTo(cx - R * 0.05, cy - R * 0.02);
  g.fill();
  g.beginPath(); g.ellipse(cx, cy - R * 0.1, R * 0.04, R * 0.08, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}

// Text squeezed to fit maxW, left-aligned at x (or centred when align = 'center').
function fitText(g, text, x, y, maxW, font, align = 'left') {
  g.font = font;
  const w = g.measureText(text).width, k = Math.min(1, maxW / w);
  g.save();
  g.translate(align === 'center' ? x - (w * k) / 2 : x, y);
  g.scale(k, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

function signsTexture() {
  const W = 2048;
  const { c, g } = makeCanvas(W, SIGN_H);
  g.textBaseline = 'middle';
  // the podium fascia (photo): dark raised letters on the stone, the seal at the left
  {
    const [y0, y1] = SIGN_ROWS.fascia, h = y1 - y0;
    g.fillStyle = STONE;
    g.fillRect(0, y0, W, h);
    grain(g, random(6620), W, h, 3000, 0.04);
    seal(g, 150, y0 + h / 2, 120, '#4b4a44', '#d9cdb8');
    g.fillStyle = 'rgba(40,32,24,0.35)'; // letter shadow
    fitText(g, 'प्रबंध अध्ययन विभाग, भारतीय प्रौद्योगिकी संस्थान दिल्ली', 318, y0 + 96, 1680, `700 104px ${DEVA}`);
    fitText(g, 'DEPARTMENT OF MANAGEMENT STUDIES, INDIAN INSTITUTE OF TECHNOLOGY DELHI', 318, y0 + 250, 1690, `800 92px ${LATIN}`);
    g.fillStyle = '#2a2724';
    fitText(g, 'प्रबंध अध्ययन विभाग, भारतीय प्रौद्योगिकी संस्थान दिल्ली', 312, y0 + 90, 1680, `700 104px ${DEVA}`);
    fitText(g, 'DEPARTMENT OF MANAGEMENT STUDIES, INDIAN INSTITUTE OF TECHNOLOGY DELHI', 312, y0 + 244, 1690, `800 92px ${LATIN}`);
  }
  // the maroon board (photo): seal at the left, the name, the institute, a small Hindi mark
  {
    const [y0, y1] = SIGN_ROWS.maroon, h = y1 - y0;
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, '#8a2532');
    gr.addColorStop(1, '#6e1a26');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, h);
    g.strokeStyle = '#e9d9cf';
    g.lineWidth = 8;
    g.strokeRect(14, y0 + 14, W - 28, h - 28);
    seal(g, 200, y0 + h / 2 + 30, 120, '#f2e6e2', '#a8404c');
    g.fillStyle = '#ffffff';
    fitText(g, 'Department of Management Studies', 360, y0 + 150, 1400, `700 132px Georgia, "Times New Roman", serif`);
    fitText(g, 'Indian Institute of Technology Delhi', 360, y0 + 300, 1400, `700 104px Georgia, "Times New Roman", serif`);
    fitText(g, 'प्रबंध', 1880, y0 + 92, 200, `700 96px ${DEVA}`, 'center');
  }
  // the small blue board on the left wing (photo): Hindi heading, two small English lines
  {
    const [y0, y1] = SIGN_ROWS.blue, h = y1 - y0;
    g.fillStyle = '#1f62b5';
    g.fillRect(0, y0, W, h);
    g.strokeStyle = '#f2f5fa';
    g.lineWidth = 16;
    g.strokeRect(24, y0 + 24, W - 48, h - 48);
    g.fillStyle = '#ffffff';
    fitText(g, 'प्रबंध अध्ययन विभाग', W / 2, y0 + 210, 1800, `700 220px ${DEVA}`, 'center');
    fitText(g, 'DEPARTMENT OF MANAGEMENT STUDIES', W / 2, y0 + 420, 1800, `700 110px ${LATIN}`, 'center');
    fitText(g, 'INDIAN INSTITUTE OF TECHNOLOGY DELHI', W / 2, y0 + 540, 1700, `600 88px ${LATIN}`, 'center');
  }
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}
const signV = (row) => [1 - SIGN_ROWS[row][1] / SIGN_H, 1 - SIGN_ROWS[row][0] / SIGN_H];

let mats = null;
function materials() {
  if (mats) return mats;
  const { s0, s1 } = drumEnds();
  mats = {
    tall: texMaterial(gridTexture(6601, FLOORS.tall, 2048)),
    mid: texMaterial(gridTexture(6602, FLOORS.mid, 1536)),
    aud: texMaterial(gridTexture(6603, FLOORS.aud, 1024)),
    podium: texMaterial(podiumTexture(6604)),
    tower: texMaterial(plainTexture(6605, 3.6, TOP.tower, 2048, 'slot')),
    core: texMaterial(plainTexture(6606, 2.5, TOP.core, 2048, 'stair')),
    curve: texMaterial(curveTexture(6607)),
    drum: texMaterial(drumTexture(6608)),
    entrance: texMaterial(entranceTexture(s1 - s0), 0.3),
    roof: facadeMaterials().roof,
    paving: texMaterial(pavingTexture(), 0.28),
    solar: texMaterial(solarTexture(), 0.15),
    signs: texMaterial(signsTexture(), 0.4),
  };
  return mats;
}

// ---------- Helpers ----------
const W = (s, d) => toWorld(s, d);
const WR = (ring) => ringWorld(ring);
const rr = (s0, s1, d0, d1) => WR(rectRing(s0, s1, d0, d1));

// vquad puts u0 at the left end seen from outside; this takes u at each end instead.
function wallQuad(bk, a, b, nx, nz, y0, y1, uA, uB, v0, v1) {
  const swap = (b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0;
  vquad(bk, a, b, nx, nz, y0, y1, swap ? uB : uA, swap ? uA : uB, v0, v1);
}

// A box on a wall run's line: along a0..a1, out o0..o1 (along the run's normal), y0..y1.
function lineBox(Pk, run, a0, a1, o0, o1, y0, y1, hex) {
  const [ns, nd] = run.n;
  const onS = run.a[0] === run.b[0]; // the line is s = const
  const v = onS ? run.a[0] : run.a[1];
  const pt = (t, o) => (onS ? [v + ns * o, t] : [t, v + nd * o]);
  solid(Pk, WR([pt(a0, o0), pt(a1, o0), pt(a1, o1), pt(a0, o1)]), y0, y1, hex);
}
const alongOf = (run) => (run.a[0] === run.b[0] ? [run.a[1], run.b[1]] : [run.a[0], run.b[0]]);

// Solid blocks between two matching arcs (one per segment: solid() fills a convex ring).
function arcBand(Pk, A, B, y0, y1, hex) {
  for (let i = 0; i + 1 < A.length; i++) solid(Pk, WR([A[i], A[i + 1], B[i + 1], B[i]]), y0, y1, hex);
}

// Grid walls on one line share their bays (so the left wing's front reads as one face).
function bayPlan(runs) {
  const plan = new Map();
  for (const r of runs) {
    if (!['tall', 'mid', 'aud'].includes(r.kind)) continue;
    const key = `${r.a[0] === r.b[0] ? 's' : 'd'}|${r.a[0] === r.b[0] ? r.a[0] : r.a[1]}|${r.n}|${r.kind}`;
    const [t0, t1] = alongOf(r);
    const p = plan.get(key) || { lo: Infinity, hi: -Infinity };
    p.lo = Math.min(p.lo, t0);
    p.hi = Math.max(p.hi, t1);
    plan.set(key, p);
    r.planKey = key;
  }
  for (const p of plan.values()) {
    p.n = Math.max(1, Math.round((p.hi - p.lo) / BAY));
    p.bw = (p.hi - p.lo) / p.n;
  }
  return plan;
}

// ---------- Shell (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const G = dmsGrid();
    const runs = dmsWalls(G);
    const plan = bayPlan(runs);
    const Pk = bucket(B, 'parts');
    const stone = rgb(STONE), light = rgb(STONE_LIGHT);
    for (const r of runs) {
      const a = W(...r.a), bb = W(...r.b);
      const [nx, nz] = dirWorld(...r.n);
      const [t0, t1] = alongOf(r);
      if (r.kind === 'entrance') {
        wallQuad(bucket(B, 'entrance'), a, bb, nx, nz, r.y0, r.y1, 0, 1, 0, 1);
        continue;
      }
      const top = TOP[r.kind];
      if (plan.has(r.planKey)) {
        const p = plan.get(r.planKey), tile = 4 * p.bw;
        wallQuad(bucket(B, r.kind), a, bb, nx, nz, r.y0, r.y1, (t0 - p.lo) / tile, (t1 - p.lo) / tile, r.y0 / top, r.y1 / top);
        // the grid in 3D: a pilaster on every bay line, a band at every floor
        const yp = Math.max(r.y0, PLINTH);
        for (let k = 0; k <= p.n; k++) {
          const t = p.lo + k * p.bw;
          if (t < t0 - 0.01 || t > t1 + 0.01) continue;
          lineBox(Pk, r, Math.max(t0 - OUT, t - PIER), Math.min(t1 + OUT, t + PIER), 0, OUT, yp, top - 0.05, STONE_LIGHT);
        }
        for (let k = 1; k <= FLOORS[r.kind]; k++) {
          const y = level(k);
          if (y - 0.15 < r.y0 + 0.05 || y + 0.2 > r.y1) continue;
          lineBox(Pk, r, t0 - OUT, t1 + OUT, 0, OUT + 0.04, y - 0.15, y + 0.2, STONE_LIGHT);
        }
      } else if (r.kind === 'podium') {
        const n = Math.max(1, Math.round(r.len / PODIUM_BAY)), tile = (2 * r.len) / n;
        wallQuad(bucket(B, 'podium'), a, bb, nx, nz, r.y0, r.y1, 0, r.len / tile, r.y0 / top, r.y1 / top);
        lineBox(Pk, r, t0 - 0.2, t1 + 0.2, 0, 0.18, 3.65, 3.9, STONE_LIGHT); // lintel ledge
      } else { // tower, core: plain stone
        const tile = r.kind === 'tower' ? 3.6 : 2.5;
        wallQuad(bucket(B, r.kind), a, bb, nx, nz, r.y0, r.y1, t0 / tile, t1 / tile, r.y0 / top, r.y1 / top);
      }
      // parapet: inner face and coping
      const ia = [a[0] - nx * 0.25, a[1] - nz * 0.25], ib = [bb[0] - nx * 0.25, bb[1] - nz * 0.25];
      cquad(Pk, ia, ib, -nx, -nz, ROOF[r.kind], top, stone);
      cap(Pk, [a, bb, ib, ia], top + 0.004, true, light);
    }
    // roofs (the terrace over the drum's back and the curve's floor included)
    for (const rc of dmsRects(['podium', 'tall', 'mid', 'tower', 'aud', 'core', 'cbase'], G)) {
      cap(bucket(B, 'roof'), rr(rc.s0, rc.s1, rc.d0, rc.d1), ROOF[rc.kind], true, null, 8);
    }
    // the tower's cornice slab (photo: a thin slab standing out all round)
    const [ts0, ts1, td] = DMS.tower;
    solid(Pk, rr(ts0 - 0.55, ts1 + 0.55, DMS.front - 0.55, td + 0.55), TOP.tower - 0.32, TOP.tower + 0.02, STONE_LIGHT);
    curveShell(B, Pk);
    drumShell(B, Pk);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'dms');
}

// The concave curve from the terrace up: ribbon windows, a cornice, coping, the roof behind it.
function curveShell(B, Pk) {
  const arc = curveArc(16), C = [DMS.curve.s, DMS.curve.d];
  const y0 = TOP.cbase, y1 = TOP.mid;
  let u = 0;
  for (let i = 0; i + 1 < arc.length; i++) {
    const p = arc[i], q = arc[i + 1];
    const m = [(p[0] + q[0]) / 2 - C[0], (p[1] + q[1]) / 2 - C[1]], l = Math.hypot(...m);
    const [nx, nz] = dirWorld(-m[0] / l, -m[1] / l); // faces the open middle of the curve
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    wallQuad(bucket(B, 'curve'), W(...p), W(...q), nx, nz, y0, y1, u / CURVE_TILE, (u + len) / CURVE_TILE, 0, 1);
    const pi = [p[0] + (p[0] - C[0]) / DMS.curve.r * 0.25, p[1] + (p[1] - C[1]) / DMS.curve.r * 0.25];
    const qi = [q[0] + (q[0] - C[0]) / DMS.curve.r * 0.25, q[1] + (q[1] - C[1]) / DMS.curve.r * 0.25];
    cquad(Pk, W(...pi), W(...qi), -nx, -nz, ROOF.mid, y1, rgb(STONE));
    cap(Pk, WR([p, q, qi, pi]), y1 + 0.004, true, rgb(STONE_LIGHT));
    u += len;
  }
  // a thin cornice at the roof line and a sill band on the terrace
  arcBand(Pk, curveArc(16, DMS.curve.r - 0.3), curveArc(16, DMS.curve.r), level(5) - 0.1, level(5) + 0.18, STONE_LIGHT);
  arcBand(Pk, curveArc(16, DMS.curve.r - 0.12), curveArc(16, DMS.curve.r), y0, y0 + 0.35, STONE_DARK);
  cap(bucket(B, 'roof'), WR(curveBlock(16)), ROOF.mid, true, null, 8);
}

// The drum: windows on two floors, the band between them, the cornice slab, the soffit over the
// porch, the beam edge round it, the terrace on top.
function drumShell(B, Pk) {
  const r = DMS.drum.r, arc = drumArc(r, 28), C = [DMS.drum.s, DMS.drum.d];
  let u = 0;
  for (let i = 0; i + 1 < arc.length; i++) {
    const p = arc[i], q = arc[i + 1];
    const m = [(p[0] + q[0]) / 2 - C[0], (p[1] + q[1]) / 2 - C[1]], l = Math.hypot(...m);
    const [nx, nz] = dirWorld(m[0] / l, m[1] / l);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    wallQuad(bucket(B, 'drum'), W(...p), W(...q), nx, nz, L1, L3, u / DRUM_TILE, (u + len) / DRUM_TILE, 0, 1);
    u += len;
  }
  arcBand(Pk, drumArc(r - 0.05, 28), drumArc(r + 0.24, 28), L2 - 0.12, L2 + 0.15, STONE_LIGHT); // band
  arcBand(Pk, drumArc(r - 0.1, 28), drumArc(r + 0.55, 28), L3 - 0.05, L3 + 0.3, STONE_LIGHT); // cornice slab
  arcBand(Pk, drumArc(r + 0.3, 28), drumArc(r + 0.5, 28), L3 + 0.3, L3 + 0.7, STONE); // upstand
  arcBand(Pk, drumArc(r - 0.05, 28), drumArc(r + 0.2, 28), L1 - 0.45, L1 + 0.02, STONE_LIGHT); // beam edge
  cap(Pk, WR(drumDisc(28)), L1 - 0.45, false, rgb('#e6dccb')); // soffit over the porch
  cap(bucket(B, 'roof'), WR(drumDisc(28)), L3, true, null, 8); // terrace
}

// ---------- Details ----------
function shrub(Pk, x, z, y, rand, s = 1) {
  blob(Pk, new THREE.IcosahedronGeometry((0.32 + rand() * 0.18) * s, 1), x, y + 0.26 * s, z, rand() < 0.5 ? '#3d7a31' : '#55913e', 0.2, rand);
}

// A bench at (s, d) facing the building (its back towards the outside): red slats, white frame.
function bench(Pk, s, d, colliders) {
  const q = (s0, s1, d0, d1) => rr(s + s0, s + s1, d + d0, d + d1);
  solid(Pk, q(-0.9, 0.9, -0.24, 0.24), 0.42, 0.49, '#c4473f');
  solid(Pk, q(-0.9, 0.9, -0.3, -0.22), 0.52, 0.92, '#c4473f');
  for (const e of [-0.86, 0.86]) {
    solid(Pk, q(e - 0.04, e + 0.04, -0.26, 0.24), 0, 0.42, '#e8e6e0');
    solid(Pk, q(e - 0.04, e + 0.04, -0.3, -0.22), 0.42, 0.95, '#e8e6e0');
  }
  colliders.push(q(-0.95, 0.95, -0.34, 0.3));
}

function lampPost(Pk, s, d, heads, rand, colliders) {
  const [x, z] = W(s, d);
  const h = heads > 1 ? 7.0 : 4.6;
  rod(Pk, [x, 0, z], [x, h, z], heads > 1 ? 0.09 : 0.06, '#5d6164');
  blob(Pk, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 10), x, 0.25, z, '#4a4d50', 0, rand);
  if (heads > 1) {
    for (let k = 0; k < heads; k++) {
      const a = (k / heads) * Math.PI * 2 + 0.4, ex = x + Math.cos(a) * 0.55, ez = z + Math.sin(a) * 0.55;
      rod(Pk, [x, h - 0.2, z], [ex, h + 0.05, ez], 0.03, '#5d6164');
      blob(Pk, new THREE.SphereGeometry(0.17, 10, 8), ex, h + 0.12, ez, '#f2efe4', 0, rand);
    }
  } else blob(Pk, new THREE.SphereGeometry(0.2, 12, 8), x, h + 0.15, z, '#f2efe4', 0, rand);
  colliders.push(circleRing(x, z, 0.2, 8));
}

// A tilted quad (textured): corners in order, its normal, uv corners.
function tiltQuad(bk, P4, n, uv) {
  tri(bk, P4[0], P4[1], P4[2], n, uv[0], uv[1], uv[2]);
  tri(bk, P4[0], P4[2], P4[3], n, uv[0], uv[2], uv[3]);
}

// Solar panel rows on the podium roof (photo: tilted down towards the front).
function solarRows(B, Pk, s0, s1) {
  const tilt = (20 * Math.PI) / 180, y0 = ROOF.podium + 0.35, depth = 2.1;
  const [ux, uz] = dirWorld(0, -Math.sin(tilt));
  const n = [ux, Math.cos(tilt), uz];
  for (const dA of [0.45, 3.35]) {
    const dB = dA + depth, yA = y0, yB = y0 + depth * Math.tan(tilt);
    const p = (s, d, y) => { const [x, z] = W(s, d); return [x, y, z]; };
    tiltQuad(bucket(B, 'solar'), [p(s0, dA, yA), p(s1, dA, yA), p(s1, dB, yB), p(s0, dB, yB)], n,
      [[0, 0], [s1 - s0, 0], [s1 - s0, depth / Math.cos(tilt) / 1.65], [0, depth / Math.cos(tilt) / 1.65]]);
    const dn = [-ux, -Math.cos(tilt), -uz]; // underside
    const col = rgb('#3b3f44');
    const P4 = [p(s0, dA, yA - 0.04), p(s0, dB, yB - 0.04), p(s1, dB, yB - 0.04), p(s1, dA, yA - 0.04)];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
      Pk.pos.push(...P4[i], ...P4[j], ...P4[k]);
      for (let t = 0; t < 3; t++) { Pk.nor.push(...dn); Pk.col.push(...col); }
    }
    for (let s = s0 + 0.3; s < s1; s += 2.4) { // frame legs
      for (const [d, y] of [[dA + 0.2, yA], [dB - 0.2, yB]]) {
        const [x, z] = W(s, d);
        rod(Pk, [x, ROOF.podium, z], [x, y - 0.05, z], 0.035, '#8d9295');
      }
    }
  }
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(6650);
  const Pk = bucket(B, 'parts');
  if (!list.length) return { colliders, floors, avoid, ranged, ceilings };
  const G = dmsGrid();
  // ---- the building as blockers (full height, so they stop the camera too); the porch is open
  for (const rc of dmsRects(['podium', 'tall', 'mid', 'tower', 'aud', 'core', 'cbase'], G)) {
    ranged.push({ polygon: rr(rc.s0, rc.s1, rc.d0, rc.d1), minH: 0, h: TOP[rc.kind] });
  }
  ranged.push({ polygon: WR(curveBlock(8)), minH: TOP.cbase, h: TOP.mid });
  ranged.push({ polygon: WR(drumDisc(16)), minH: L1 - 0.45, h: L3 + 0.7 }); // the drum over the porch: camera
  ceilings.push({ polygon: WR(drumDisc(16)), y: L1 - 0.5 });
  // ---- porch floor, steps, columns
  solid(Pk, WR(porchRing()), 0, PLINTH, '#b98270');
  floors.push({ polygon: WR(porchRing()), y: PLINTH });
  for (const st of stepRings()) {
    solid(Pk, WR(st.ring), 0, st.y, '#a8604f');
    const [[s0, d0], [s1]] = st.ring;
    solid(Pk, rr(s0, s1, d0, d0 + 0.05), st.y - 0.03, st.y + 0.005, '#c48a76'); // nosing
    floors.push({ polygon: WR(st.ring), y: st.y });
  }
  for (const phi of [-1.1, -0.4, 0.4, 1.1]) {
    const [x, z] = W(...drumAt(phi, DMS.drum.r - 0.45));
    blob(Pk, new THREE.CylinderGeometry(0.28, 0.28, L1 - 0.45 - PLINTH, 16), x, (PLINTH + L1 - 0.45) / 2, z, STONE_LIGHT, 0, rand);
    blob(Pk, new THREE.CylinderGeometry(0.36, 0.36, 0.18, 16), x, PLINTH + 0.09, z, STONE_DARK, 0, rand);
    colliders.push(circleRing(x, z, 0.32, 10));
  }
  avoid.push(WR(porchRing()));
  // ---- the terrace railing on the drum and a satellite dish (photo)
  const rail = drumArc(DMS.drum.r + 0.4, 28);
  for (let i = 0; i < rail.length; i += 2) {
    const [x, z] = W(...rail[i]);
    rod(Pk, [x, L3 + 0.7, z], [x, L3 + 1.3, z], 0.025, '#8b8f91');
  }
  for (let i = 0; i + 1 < rail.length; i++) {
    const [x0, z0] = W(...rail[i]), [x1, z1] = W(...rail[i + 1]);
    rod(Pk, [x0, L3 + 1.3, z0], [x1, L3 + 1.3, z1], 0.03, '#8b8f91');
  }
  {
    const [x, z] = W(12.6, 7.4);
    rod(Pk, [x, L3, z], [x, L3 + 0.9, z], 0.03, '#77797b');
    const dish = new THREE.SphereGeometry(0.42, 14, 6, 0, Math.PI * 2, 0, 0.9);
    dish.rotateX(-1.1);
    blob(Pk, dish, x, L3 + 1.05, z, '#d9d9d4', 0, rand);
  }
  // ---- boards: the name on the podium fascia, the maroon board, the blue board on the left wing
  const { s0, s1 } = drumEnds();
  const signs = bucket(B, 'signs');
  {
    const [nx, nz] = dirWorld(0, -1);
    const [v0, v1] = signV('fascia');
    wallQuad(signs, W(0.25, -0.03), W(s0 - 0.25, -0.03), nx, nz, 3.98, 5.56, 0, 1, v0, v1);
    const ma = [s1 + 1.4, DMS.width - 1.8];
    solid(Pk, rr(ma[0] - 0.08, ma[1] + 0.08, -0.16, -0.01), 3.82, 5.58, '#5a1620');
    const [m0, m1] = signV('maroon');
    wallQuad(signs, W(ma[0], -0.17), W(ma[1], -0.17), nx, nz, 3.9, 5.5, 0, 1, m0, m1);
    const [b0, b1] = signV('blue'), bd = DMS.front - OUT - 0.06;
    solid(Pk, rr(3.0, 5.3, bd, bd + 0.05), L2 - 0.25, L2 + 0.47, '#164a8c');
    wallQuad(signs, W(3.0, bd - 0.01), W(5.3, bd - 0.01), nx, nz, L2 - 0.25, L2 + 0.47, 0, 1, b0, b1);
  }
  // ---- solar panels on the podium roof, either side of the drum
  solarRows(B, Pk, 0.5, s0 - 0.5);
  solarRows(B, Pk, s1 + 0.5, DMS.width - 0.5);
  // ---- forecourt, path, planters, benches, lamps
  const pave = bucket(B, 'paving');
  cap(pave, WR(forecourtRing()), 0.05, true, null, 2.4);
  cap(pave, WR(pathRing()), 0.05, true, null, 2.4);
  avoid.push(WR(forecourtRing()), WR(pathRing()), rr(-1, 34, -24, 0));
  avoid.push(WR([[8, -2], [36, -2], [56, -36], [44, -46]])); // the view from Gate 4 (owner's screenshot)
  for (const ring of planterRings()) {
    const [[a0, c0], [a1], [, c1]] = ring;
    solid(Pk, WR(ring), 0, 0.45, STONE_DARK);
    solid(Pk, rr(a0 + 0.12, a1 - 0.12, c0 + 0.12, c1 - 0.12), 0.43, 0.46, '#4a3a2c');
    for (let s = a0 + 0.45; s < a1 - 0.3; s += 0.75) shrub(Pk, ...W(s, (c0 + c1) / 2 + (rand() - 0.5) * 0.3), 0.45, rand, 0.9);
    colliders.push(WR(ring));
  }
  for (const bn of BENCHES) bench(Pk, bn.s, bn.d, colliders);
  for (const lp of LAMPS) lampPost(Pk, lp.s, lp.d, lp.heads, rand, colliders);
  // ---- roofs: lift room, tanks and a white box on the left wing; AC units and tanks elsewhere
  const yT = ROOF.tall;
  solid(Pk, rr(3, 8, 24, 29), yT, yT + 3.0, STONE);
  solid(Pk, rr(2.9, 8.1, 23.9, 29.1), yT + 3.0, yT + 3.15, STONE_LIGHT);
  solid(Pk, rr(1.2, 3.6, 7.2, 8.3), yT, yT + 1.3, '#f1f1ec');
  for (const [s, d] of [[5, 40], [8, 40], [5, 44]]) {
    const [x, z] = W(s, d);
    blob(Pk, new THREE.CylinderGeometry(0.65, 0.68, 1.4, 16), x, yT + 0.75, z, '#1d1e1f', 0.02, rand);
  }
  const yM = ROOF.mid;
  for (let s = 21.5; s < 29; s += 2.2) for (const d of [30, 33.5]) {
    solid(Pk, rr(s, s + 1.0, d, d + 0.75), yM, yM + 0.85, '#d9d8d2');
    const [x, z] = W(s + 0.5, d - 0.02);
    blob(Pk, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12).rotateX(Math.PI / 2), x, yM + 0.45, z, '#4d5154', 0, rand);
  }
  for (const [s, d] of [[16, 46], [19, 46]]) {
    const [x, z] = W(s, d);
    blob(Pk, new THREE.CylinderGeometry(0.6, 0.62, 1.3, 16), x, yM + 0.7, z, '#1d1e1f', 0.02, rand);
  }
  for (const d of [24, 28, 32]) solid(Pk, rr(37, 38.2, d, d + 0.8), ROOF.aud, ROOF.aud + 0.9, '#d9d8d2');
  const meshes = meshesOf(B, materials(), null, 'dms-details');
  for (const m of meshes) scene.add(m);
  console.log(`Department of Management Studies: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const dms = { shell, details };
