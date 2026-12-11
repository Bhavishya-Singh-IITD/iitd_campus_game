// Inside Central Library's first floor (owner, 11 Dec afternoon: "jab Library ke first floor
// ke andar khulega, to andar bhi ek Library ke room jaisa khulna chahiye, jaise Dogra mein
// khul raha hai"), from the owner's three photos: the reading room (long dark wooden tables
// with red chairs on chrome frames, low dark bookcases behind them, tall stacks with light
// wooden end panels and blue signs, white ceiling with long tube lights and AC grilles), an
// aisle between the stacks (number plates on the end panels, a light tiled floor) and a
// seminar room (wooden slat walls, a wooden floor, curved light wooden desks with black
// chairs round a U, ring lights hanging from the ceiling, a video wall at the far end).
// You come in from the bridge through the door in the east face onto the foyer; the main
// aisle runs straight in from the door between the reading tables to the stacks; the seminar
// room fills the south-west corner, its door faces a study table.
// The layout, sizes and counts are a game choice, not the real floor plan (TODO owner).
// Returns ranged (furniture and walls, blocking only on this floor) and floors.
//
// Local frame = the library frame (dograLayout.js): x = a along the east face from the
// north-east corner (south), z = s in from that face (west), y up. Data axes: x = east,
// z = south (m).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeCanvas, toTexture, random, texMaterial } from './facades.js';
import { box, cylinder } from './shapes.js';
import { LEVEL, LIBRARY, LIB_DOOR, LIB_AXES, LIB_SEMINAR, libPoint } from './dograLayout.js';

const F = LEVEL; // floor
const C = LIBRARY.ceiling; // ceiling
const RH = C - F; // room height
const A0 = LIBRARY.wall, A1 = LIBRARY.length - LIBRARY.wall;
const S0 = LIBRARY.wall, S1 = LIBRARY.depth - LIBRARY.wall;
const D0 = LIB_DOOR.a - LIB_DOOR.half, D1 = LIB_DOOR.a + LIB_DOOR.half;
const AISLE = [LIB_DOOR.a - 2, LIB_DOOR.a + 2]; // main aisle, straight in from the door
// Seminar room in the south-west corner (photo 3), door in its east wall
const ROOM = { a0: LIB_SEMINAR.a[0], a1: LIB_SEMINAR.a[1], s0: LIB_SEMINAR.s[0], s1: LIB_SEMINAR.s[1], wall: 0.15, door: [31.9, 33.7], doorTop: F + 2.4 };
const RC = { a: 37.8, s: (ROOM.s0 + S1) / 2 }; // centre of the U of desks
const COLS_A = [7.5, 15.0, 22.6, 30.1, 37.7], COLS_S = [7.5, 15.0, 22.5, 30.0, 37.5];
const WIN = [0.85, 2.65]; // window band above the floor (the facade's first-floor windows)
const ROW = 0.36; // one shelf of books (m); the book texture holds 6 shelves
const SHELF0 = 0.12; // the lowest shelf starts this high
const STACK_ROWS = Array.from({ length: 12 }, (_, k) => 24.0 + 1.7 * k); // s of each row of stacks
const READ_ROWS = [4.0, 11.25, 26.35, 33.9, 41.5]; // a of each row of reading tables
const READ_S = [9.0, 21.0]; // they run along s from the foyer to the low bookcases
const H_FURN = 2.4, H_STACK = 2.9; // collider tops above the floor (a jump can't clear them)

// ---------- Materials ----------
let partsMat = null;
function glowing() {
  if (partsMat) return partsMat;
  partsMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  partsMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.34;'
    );
  };
  return partsMat;
}

// ---------- Textures ----------
// Light grey-white floor tiles, 0.6 m (one copy = 4.8 m).
function floorTexture() {
  const N0 = 1024, T = 8;
  const { c, g } = makeCanvas(N0, N0);
  const rand = random(7101);
  const cell = N0 / T;
  for (let i = 0; i < T; i++) {
    for (let j = 0; j < T; j++) {
      const k = 206 + Math.floor((rand() - 0.5) * 14);
      g.fillStyle = `rgb(${k},${k - 2},${k - 6})`;
      g.fillRect(i * cell, j * cell, cell, cell);
      for (let v = 0; v < 3; v++) { // faint veins
        g.strokeStyle = `rgba(150,145,138,${0.05 + rand() * 0.08})`;
        g.lineWidth = 1 + rand() * 2;
        g.beginPath();
        let x = i * cell + rand() * cell, y = j * cell + rand() * cell;
        g.moveTo(x, y);
        for (let s = 0; s < 4; s++) { x += (rand() - 0.5) * cell * 0.6; y += (rand() - 0.5) * cell * 0.6; g.lineTo(x, y); }
        g.stroke();
      }
    }
  }
  g.fillStyle = 'rgba(120,115,108,0.45)';
  for (let k = 0; k <= T; k++) {
    g.fillRect(k * cell - 1, 0, 2, N0);
    g.fillRect(0, k * cell - 1, N0, 2);
  }
  return toTexture(c, true);
}

// White ceiling tiles (0.6 m grid), long tube-light panels and AC grilles (photo). One copy
// = 7.2 m. plain: tiles only (the seminar room, which has ring lights instead).
function ceilingTexture(plain = false) {
  const N0 = 1024, M = 7.2, px = N0 / M;
  const { c, g } = makeCanvas(N0, N0);
  const rand = random(plain ? 7103 : 7102);
  g.fillStyle = '#f3f1ec';
  g.fillRect(0, 0, N0, N0);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(0,0,0,${rand() * 0.04})`;
    g.fillRect(rand() * N0, rand() * N0, 2, 2);
  }
  g.fillStyle = 'rgba(150,145,138,0.5)';
  for (let k = 0; k <= 12; k++) {
    g.fillRect(Math.round(k * 0.6 * px) - 1, 0, 2, N0);
    g.fillRect(0, Math.round(k * 0.6 * px) - 1, N0, 2);
  }
  if (!plain) {
    // Tube-light panels: 1.2 m x 0.3 m, two rows of three per copy
    for (const y of [1.2, 4.8]) {
      for (const x of [0.6, 3.0, 5.4]) {
        const X = x * px, Y = y * px, w = 1.2 * px, h = 0.3 * px;
        g.fillStyle = '#c9c6bf';
        g.fillRect(X - 4, Y - 4, w + 8, h + 8);
        const gr = g.createLinearGradient(0, Y, 0, Y + h);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(0.5, '#fffdf4');
        gr.addColorStop(1, '#f2f0e8');
        g.fillStyle = gr;
        g.fillRect(X, Y, w, h);
        g.fillStyle = 'rgba(180,175,165,0.6)';
        for (let k = 1; k < 8; k++) g.fillRect(X + (w * k) / 8, Y, 1, h); // louvres
      }
    }
    // AC grilles
    for (const [x, y] of [[1.8, 3.0], [5.4, 6.3]]) {
      const X = x * px, Y = y * px, s = 0.6 * px;
      g.fillStyle = '#d8d5ce';
      g.fillRect(X, Y, s, s);
      g.fillStyle = 'rgba(70,70,70,0.45)';
      for (let k = 6; k < s - 4; k += 7) g.fillRect(X + 6, Y + k, s - 12, 2);
    }
  }
  return toTexture(c, true);
}

// Cream walls with the window band (frames every 1.6 m, daylight in the glass, a few blinds
// half down), a dark skirting. One copy = 6.4 m wide, the room's height tall.
function wallTexture() {
  const W = 1024, H = Math.round((1024 * RH) / 6.4);
  const { c, g } = makeCanvas(W, H);
  const rand = random(7104);
  const px = W / 6.4;
  const Y = (m) => H - m * px;
  g.fillStyle = '#efe6d2';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.05)';
    g.fillRect(rand() * W, rand() * H, 2, 2);
  }
  g.fillStyle = '#5d5853';
  g.fillRect(0, Y(0.1), W, 0.1 * px); // skirting
  g.fillStyle = '#e2d7c0';
  g.fillRect(0, Y(WIN[0]), W, 0.08 * px); // sill
  for (let k = 0; k < 4; k++) {
    const x0 = k * 1.6 * px;
    g.fillStyle = '#d9d4ca'; // frame
    g.fillRect(x0 + 2, Y(WIN[1]), 1.6 * px - 4, (WIN[1] - WIN[0]) * px);
    const ix = x0 + 0.06 * px, iw = 1.6 * px - 0.12 * px, iy = Y(WIN[1] - 0.06), ih = (WIN[1] - WIN[0] - 0.12) * px;
    const gr = g.createLinearGradient(0, iy, 0, iy + ih);
    gr.addColorStop(0, '#dbe9f4');
    gr.addColorStop(0.6, '#c9dceb');
    gr.addColorStop(1, '#b8c9b0'); // trees outside at the bottom
    g.fillStyle = gr;
    g.fillRect(ix, iy, iw, ih);
    g.fillStyle = '#d9d4ca';
    g.fillRect(ix + iw / 2 - 3, iy, 6, ih); // mullion
    g.fillRect(ix, iy + ih * 0.32, iw, 5); // transom
    if (rand() < 0.5) { // blind half down
      const bh = ih * (0.25 + rand() * 0.45);
      g.fillStyle = '#ece8df';
      g.fillRect(ix, iy, iw, bh);
      g.fillStyle = 'rgba(0,0,0,0.08)';
      for (let y = iy + 3; y < iy + bh; y += 5) g.fillRect(ix, y, iw, 1);
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.06)';
  g.fillRect(0, 0, W, 0.06 * px); // shade under the ceiling
  return toTexture(c);
}

// Books on shelves, 2.4 m wide x 6 shelves (photos: maroon, navy, green, brown bindings,
// some light paperbacks), dark shelf edges.
function bookTexture() {
  const W = 1024, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7105);
  const px = W / 2.4, rowH = H / 6;
  const PAL = ['#6e1f22', '#7d2a26', '#1f2f55', '#24365e', '#2c4a2e', '#3c5a33', '#5a3d25', '#6b4a2b', '#2a2622',
    '#8a6f4a', '#d9cdb0', '#c9b98f', '#a33a2a', '#2f5b6e', '#4b2a4a', '#e0d8c4', '#b0412c', '#3a3a6a', '#c48a2c'];
  for (let r = 0; r < 6; r++) {
    const top = r * rowH, bottom = top + rowH;
    g.fillStyle = '#211c18'; // back of the shelf
    g.fillRect(0, top, W, rowH);
    let x = 0;
    while (x < W) {
      if (rand() < 0.03) { x += 10 + rand() * 30; continue; } // a gap
      const w = Math.max(6, (0.02 + rand() * 0.035) * px);
      const h = rowH * (0.62 + rand() * 0.3);
      const col = PAL[Math.floor(rand() * PAL.length)];
      const lean = rand() < 0.04;
      g.save();
      if (lean) { g.translate(x, bottom - 10); g.rotate(-0.18); g.translate(-x, -(bottom - 10)); }
      g.fillStyle = col;
      g.fillRect(x, bottom - 10 - h, w - 1, h);
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.fillRect(x + 1, bottom - 10 - h, Math.max(1, w * 0.18), h); // highlight
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + w - 3, bottom - 10 - h, 2, h);
      if (rand() < 0.55) { // label bands
        g.fillStyle = rand() < 0.5 ? 'rgba(230,205,120,0.75)' : 'rgba(255,255,255,0.7)';
        g.fillRect(x + 1, bottom - 10 - h * 0.82, w - 3, Math.max(2, h * 0.04));
        g.fillRect(x + 1, bottom - 10 - h * 0.2, w - 3, Math.max(4, h * 0.09));
      }
      g.restore();
      x += w;
    }
    g.fillStyle = '#3b332c'; // shelf edge
    g.fillRect(0, bottom - 10, W, 10);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(0, bottom - 10, W, 2);
  }
  return toTexture(c, true);
}

// Number plates for the stack ends: white numbers on blue, 8 x 8 cells (1..64).
function plateTexture() {
  const W = 1024, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const cw = W / 8, ch = H / 8;
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) * cw, y = Math.floor(i / 8) * ch;
    g.fillStyle = '#1f4f9e';
    g.fillRect(x, y, cw, ch);
    g.strokeStyle = '#e8eef8';
    g.lineWidth = 4;
    g.strokeRect(x + 5, y + 5, cw - 10, ch - 10);
    g.fillStyle = '#ffffff';
    g.font = '700 70px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(i + 1), x + cw / 2, y + ch / 2 + 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Blue sign with a Hindi and an English line (as on the stacks in the owner's photo).
function blueSign(hindi, english) {
  const W = 512, H = 256;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#1f4f9e';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8eef8';
  g.lineWidth = 6;
  g.strokeRect(8, 8, W - 16, H - 16);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = (text, weight, size, y, fam) => {
    g.font = `${weight} ${size}px ${fam}`;
    const w = g.measureText(text).width;
    if (w > W - 50) g.font = `${weight} ${Math.floor((size * (W - 50)) / w)}px ${fam}`;
    g.fillText(text, W / 2, y);
  };
  fit(hindi, 600, 56, H * 0.34, '"Kohinoor Devanagari", "Noto Sans Devanagari", system-ui, sans-serif');
  fit(english, 700, 46, H * 0.7, 'system-ui, sans-serif');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Honey-brown wooden slats (the seminar room's walls). One copy = 2 m.
function slatTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7106);
  g.fillStyle = '#a8703f';
  g.fillRect(0, 0, W, H);
  const slat = (W / 2) * 0.1;
  for (let x = 0; x < W; x += slat) {
    const k = (rand() - 0.5) * 0.16;
    g.fillStyle = k > 0 ? `rgba(240,200,150,${k})` : `rgba(40,20,8,${-k})`;
    g.fillRect(x, 0, slat, H);
    g.fillStyle = 'rgba(40,20,8,0.55)';
    g.fillRect(x + slat - 3, 0, 3, H);
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(70,40,20,${0.05 + rand() * 0.08})`;
    g.fillRect(rand() * W, rand() * H, 1, 20 + rand() * 70);
  }
  return toTexture(c, true);
}

// Light wooden floor boards (the seminar room). One copy = 4 m.
function woodFloorTexture() {
  const W = 1024, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7107);
  const px = W / 4, bw = 0.16 * px;
  for (let x = 0, i = 0; x < W; x += bw, i++) {
    let y = -rand() * px;
    while (y < H) {
      const len = (0.8 + rand() * 1.2) * px;
      const k = Math.floor((rand() - 0.5) * 30);
      g.fillStyle = `rgb(${178 + k},${122 + k},${72 + k})`;
      g.fillRect(x, y, bw, len);
      for (let s = 0; s < 6; s++) {
        g.fillStyle = `rgba(90,50,20,${0.05 + rand() * 0.08})`;
        g.fillRect(x + rand() * bw, y, 1, len);
      }
      g.fillStyle = 'rgba(60,35,15,0.5)';
      g.fillRect(x, y, bw, 2);
      y += len;
    }
    g.fillStyle = 'rgba(60,35,15,0.45)';
    g.fillRect(x, 0, 2, H);
  }
  return toTexture(c, true);
}

// What the video wall shows: a plain welcome slide (no facts about the library).
function screenTexture() {
  const W = 1024, H = 330;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, '#f6f7fa');
  gr.addColorStop(1, '#e6ebf2');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#a3262a';
  g.fillRect(0, 0, W, 34);
  g.fillStyle = '#1d3a63';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 92px system-ui, sans-serif';
  g.fillText('Welcome', W / 2, H * 0.47);
  g.font = '600 38px system-ui, sans-serif';
  g.fillStyle = '#4a5f7d';
  g.fillText('Central Library · IIT Delhi', W / 2, H * 0.74);
  for (let k = 1; k < 3; k++) { // the panels' seams
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect((W * k) / 3 - 1, 0, 2, H);
  }
  g.fillRect(0, H / 2 - 1, W, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Geometry helpers ----------
function sheet() {
  return { pos: [], nor: [], uv: [] };
}
function quad(sh, P, n, uv) {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    sh.pos.push(...P[i]);
    sh.nor.push(...n);
    sh.uv.push(...uv[i]);
  }
}
// Upright quad from p to q ([x, z]), y0..y1, facing n ([x, z]); u in metres / tu from p,
// v = (y - vOff) / tv. Wound so it faces n.
function wallQuad(sh, p, q, y0, y1, n, tu, tv, vOff = F, u0 = 0) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 1e-4 || y1 - y0 < 1e-4) return;
  let a = p, b = q, ua = u0, ub = u0 + len / tu;
  const dx = q[0] - p[0], dz = q[1] - p[1];
  if (dz * n[0] - dx * n[1] > 0) { a = q; b = p; [ua, ub] = [ub, ua]; }
  const v0 = (y0 - vOff) / tv, v1 = (y1 - vOff) / tv;
  quad(sh, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [n[0], 0, n[1]], [[ua, v0], [ub, v0], [ub, v1], [ua, v1]]);
}
// Flat rectangle x0..x1, z0..z1 at y, facing up (or down, lit as if from above), uv in metres / tile.
function flatQuad(sh, x0, x1, z0, z1, y, down, tile) {
  const P = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  const uv = P.map(([x, , z]) => [x / tile, z / tile]);
  const order = down ? [0, 1, 2, 3] : [0, 3, 2, 1];
  quad(sh, order.map((i) => P[i]), [0, 1, 0], order.map((i) => uv[i]));
}
function sheetGeometry(sh) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sh.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(sh.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(sh.uv, 2));
  return g;
}
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// ---------- Chairs (instanced) ----------
// Both face +z (the sitter looks along +z), origin on the floor under the seat's middle.
function redChairGeometry() {
  const RED = 0xb3121c, CHROME = 0xc8ccd0, WOODA = 0xc8955a;
  const parts = [
    box(0.48, 0.09, 0.46, 0, 0.46, 0.02, RED), // seat
    box(0.03, 0.03, 0.5, 0.25, 0.03, 0.02, CHROME), box(0.03, 0.03, 0.5, -0.25, 0.03, 0.02, CHROME), // runners
    box(0.03, 0.44, 0.03, 0.25, 0.23, 0.25, CHROME), box(0.03, 0.44, 0.03, -0.25, 0.23, 0.25, CHROME), // front legs
    box(0.03, 0.62, 0.03, 0.25, 0.33, -0.2, CHROME), box(0.03, 0.62, 0.03, -0.25, 0.33, -0.2, CHROME), // back legs
    box(0.05, 0.035, 0.42, 0.27, 0.66, 0.04, WOODA), box(0.05, 0.035, 0.42, -0.27, 0.66, 0.04, WOODA), // arm rests
    box(0.025, 0.2, 0.025, 0.27, 0.55, 0.22, CHROME), box(0.025, 0.2, 0.025, -0.27, 0.55, 0.22, CHROME),
  ];
  const back = box(0.48, 0.44, 0.08, 0, 0, 0, RED);
  back.rotateX(-0.12);
  back.translate(0, 0.78, -0.23);
  parts.push(back);
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
}
function officeChairGeometry() {
  const BLACK = 0x1c1c1e, STEEL = 0x3a3a3c;
  const parts = [
    box(0.5, 0.08, 0.48, 0, 0.48, 0.02, BLACK),
    box(0.04, 0.38, 0.04, 0, 0.26, 0, STEEL),
    box(0.62, 0.04, 0.06, 0, 0.06, 0, STEEL), box(0.06, 0.04, 0.62, 0, 0.06, 0, STEEL),
    box(0.04, 0.04, 0.32, 0.27, 0.66, 0.02, BLACK), box(0.04, 0.04, 0.32, -0.27, 0.66, 0.02, BLACK),
    box(0.03, 0.16, 0.03, 0.27, 0.57, 0.02, STEEL), box(0.03, 0.16, 0.03, -0.27, 0.57, 0.02, STEEL),
  ];
  const back = box(0.48, 0.52, 0.06, 0, 0, 0, BLACK);
  back.rotateX(-0.1);
  back.translate(0, 0.86, -0.24);
  parts.push(back);
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
}
function chairMesh(geo, list, matrix, name) {
  const mesh = new THREE.InstancedMesh(geo, glowing(), Math.max(1, list.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  list.forEach((c, i) => {
    q.setFromAxisAngle(up, c.yaw);
    m4.compose(new THREE.Vector3(c.x, F, c.z), q, one);
    m4.premultiply(matrix);
    mesh.setMatrixAt(i, m4);
  });
  mesh.count = list.length;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.name = name;
  return mesh;
}
const faceTo = (dx, dz) => Math.atan2(dx, dz);

// ---------- Room shell: floor, ceiling, walls with windows ----------
function buildShell(floorSh, ceilSh, wallSh) {
  flatQuad(floorSh, A0, A1, S0, S1, F + 0.015, false, 4.8);
  flatQuad(ceilSh, A0, A1, S0, S1, C - 0.02, true, 7.2);
  const i = 0.02, TU = 6.4;
  const W = (p, q, n, y0 = F, y1 = C, u0 = 0) => wallQuad(wallSh, p, q, y0, y1, n, TU, RH, F, u0);
  // East wall with the door from the bridge
  W([A0, S0 + i], [D0, S0 + i], [0, 1]);
  W([D1, S0 + i], [A1, S0 + i], [0, 1], F, C, (D1 - A0) / TU);
  W([D0, S0 + i], [D1, S0 + i], [0, 1], LIB_DOOR.top, C, (D0 - A0) / TU);
  // North wall; south and west walls up to the seminar room (it has its own walls)
  W([A0 + i, S0], [A0 + i, S1], [1, 0]);
  W([A1 - i, S0], [A1 - i, ROOM.s0], [-1, 0]);
  W([A0, S1 - i], [ROOM.a0, S1 - i], [0, -1]);
}

// ---------- Columns ----------
function buildColumns(parts, ranged) {
  for (const a of COLS_A) {
    for (const s of COLS_S) {
      if (a > ROOM.a0 - 0.3 && s > ROOM.s0 - 0.3) continue; // none inside the seminar room
      if (a > AISLE[0] - 0.3 && a < AISLE[1] + 0.3) continue;
      parts.push(box(0.6, RH, 0.6, a, F + RH / 2, s, 0xe9dfca));
      parts.push(box(0.64, 0.1, 0.64, a, F + 0.05, s, 0x6a645d)); // skirting
      ranged.push({ polygon: rect(a - 0.32, a + 0.32, s - 0.32, s + 0.32), minH: F - 0.1, h: C + 0.5 });
    }
  }
}

// ---------- Book stacks ----------
// A double-sided stack along x from x0 to x1, centred on z = zc, `rows` shelves tall.
// Book faces go into books; wood into parts; number plates on the ends facing the aisles.
function stack(books, parts, plates, ranged, x0, x1, zc, rows, dark, plateEnds = []) {
  const top = F + SHELF0 + rows * ROW;
  const half = 0.3;
  for (const [z, n] of [[zc - half, [0, -1]], [zc + half, [0, 1]]]) {
    const p = [x0 + 0.02, z], q = [x1 - 0.02, z];
    const len = q[0] - p[0];
    let a = p, b = q, ua = x0 / 2.4, ub = (x0 + len) / 2.4;
    if (n[1] > 0) { a = q; b = p; [ua, ub] = [ub, ua]; }
    const v0 = 0, v1 = rows / 6;
    quad(books, [[a[0], F + SHELF0, a[1]], [b[0], F + SHELF0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], [0, 0, n[1]], [[ua, v0], [ub, v0], [ub, v1], [ua, v1]]);
  }
  const END = dark ? 0x4e3322 : 0xd8b27a, TOP = dark ? 0x5a3b27 : 0xe0bd88;
  parts.push(box(x1 - x0, 0.035, 2 * half + 0.04, (x0 + x1) / 2, top + 0.017, zc, TOP));
  parts.push(box(x1 - x0 - 0.04, SHELF0, 2 * half - 0.02, (x0 + x1) / 2, F + SHELF0 / 2, zc, 0x2c2622));
  for (const x of [x0, x1]) parts.push(box(0.04, top - F + 0.05, 2 * half + 0.06, x + (x === x0 ? -0.02 : 0.02), (F + top + 0.05) / 2, zc, END));
  for (const [x, num] of plateEnds) {
    const out = x === x0 ? -1 : 1;
    if (!dark) parts.push(box(0.02, 0.4, 0.4, x + out * 0.045, top - 0.4, zc, 0x16386f)); // sign holder
    plates.push({ x: x + out * 0.06, y: top - 0.4, z: zc, out, num });
  }
  ranged.push({ polygon: rect(x0 - 0.06, x1 + 0.06, zc - half - 0.04, zc + half + 0.04), minH: F - 0.1, h: F + H_STACK });
}

function plateMesh(plates, matrix) {
  const pos = [], nor = [], uv = [];
  const w = 0.36, h = 0.36;
  for (const p of plates) {
    const i = p.num - 1, cu = (i % 8) / 8, cv = 1 - (Math.floor(i / 8) + 1) / 8;
    const z0 = p.z + (p.out * w) / 2, z1 = p.z - (p.out * w) / 2; // left to right as seen from the aisle
    const P = [[p.x, p.y - h / 2, z0], [p.x, p.y - h / 2, z1], [p.x, p.y + h / 2, z1], [p.x, p.y + h / 2, z0]];
    const U = [[cu, cv], [cu + 1 / 8, cv], [cu + 1 / 8, cv + 1 / 8], [cu, cv + 1 / 8]];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      pos.push(...P[k]);
      nor.push(p.out, 0, 0);
      uv.push(...U[k]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.applyMatrix4(matrix);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: plateTexture(), side: THREE.DoubleSide }));
  mesh.name = 'library-stack-numbers';
  return mesh;
}

function buildStacks(books, parts, plates, ranged) {
  let num = 1;
  // North block: two runs per row, the cross aisle between them on the columns' line
  // South block: one run per row, up to the aisle in front of the seminar room
  for (const zc of STACK_ROWS) {
    stack(books, parts, plates, ranged, 1.2, 6.9, zc, 6, false, []);
    stack(books, parts, plates, ranged, 8.1, 14.4, zc, 6, false, [[14.4, num]]);
    stack(books, parts, plates, ranged, 23.2, 29.3, zc, 6, false, [[23.2, num + 12]]);
    num++;
  }
  // Low dark bookcases between the reading tables and the stacks (photo 1)
  const LOW = 21.85;
  for (const [x0, x1] of [[1.0, 6.8], [8.2, 14.6], [23.0, 29.6], [30.6, 37.0], [38.4, 44.9]]) {
    stack(books, parts, plates, ranged, x0, x1, LOW, 3, true, []);
  }
}

// ---------- Reading tables ----------
function readingRow(parts, chairs, ranged, a, s0, s1, along = 's') {
  const MOD = 2.4, W2 = 0.7; // module length, half width (two tables side by side)
  const n = Math.round((s1 - s0) / MOD);
  const P = (u, v) => (along === 's' ? [a + v, s0 + u] : [s0 + u, a + v]); // u along the row, v across
  for (let k = 0; k < n; k++) {
    const u0 = k * MOD, u1 = u0 + MOD - 0.02;
    const [x0, z0] = P(u0, -W2), [x1, z1] = P(u1, W2);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wx = Math.abs(x1 - x0), wz = Math.abs(z1 - z0);
    parts.push(box(wx, 0.04, wz, cx, F + 0.74, cz, 0x5b3726)); // top
    parts.push(box(wx - 0.04, 0.012, wz - 0.04, cx, F + 0.761, cz, 0x6a4230));
    for (const du of [0.08, MOD - 0.1]) {
      for (const dv of [-W2 + 0.06, W2 - 0.06]) {
        const [lx, lz] = P(u0 + du, dv);
        parts.push(box(0.04, 0.72, 0.04, lx, F + 0.36, lz, 0x2a2a2a));
      }
    }
    // Two chairs on each long side, facing the table
    for (const du of [0.6, 1.8]) {
      for (const side of [-1, 1]) {
        const [x, z] = P(u0 + du, side * (W2 + 0.42));
        const [tx, tz] = P(u0 + du, 0);
        chairs.push({ x, z, yaw: faceTo(tx - x, tz - z) });
      }
    }
  }
  const [x0, z0] = P(-0.05, -(W2 + 0.75)), [x1, z1] = P(n * MOD + 0.05, W2 + 0.75);
  ranged.push({ polygon: rect(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)), minH: F - 0.1, h: F + H_FURN });
}

function buildReading(parts, chairs, ranged) {
  for (const a of READ_ROWS) readingRow(parts, chairs, ranged, a, READ_S[0], READ_S[1]);
  // Study table in front of the seminar room (along a)
  readingRow(parts, chairs, ranged, 26.3, 34.2, 44.0 + 0.0, 'a');
}

// ---------- Foyer: counter, catalogue computers, magazine racks, the glass doors ----------
function monitor(parts, x, y, z, faceX) {
  parts.push(box(0.16, 0.012, 0.2, x - faceX * 0.06, y + 0.006, z, 0x2a2a2a));
  parts.push(box(0.03, 0.14, 0.03, x - faceX * 0.06, y + 0.08, z, 0x2a2a2a));
  parts.push(box(0.04, 0.34, 0.56, x - faceX * 0.06, y + 0.3, z, 0x1d1d1d));
  parts.push(box(0.01, 0.29, 0.5, x - faceX * 0.06 + faceX * 0.025, y + 0.3, z, 0x6fb0e0));
  parts.push(box(0.15, 0.02, 0.44, x + faceX * 0.2, y + 0.01, z, 0x2d2d2d)); // keyboard
}

function buildFoyer(parts, officeChairs, ranged, glass) {
  // Issue counter facing the main aisle (visitors on its north side, staff behind it)
  const ca0 = 23.2, ca1 = 24.0, cs0 = 1.8, cs1 = 6.6;
  parts.push(box(ca1 - ca0, 1.0, cs1 - cs0, (ca0 + ca1) / 2, F + 0.5, (cs0 + cs1) / 2, 0xb98a55));
  parts.push(box(0.04, 0.12, cs1 - cs0, ca0 - 0.02, F + 0.06, (cs0 + cs1) / 2, 0x3a2a1e));
  parts.push(box(ca1 - ca0 + 0.12, 0.05, cs1 - cs0 + 0.1, (ca0 + ca1) / 2, F + 1.03, (cs0 + cs1) / 2, 0xf1ece2));
  // Staff desk behind it with two computers, chairs, a shelf of returned books
  parts.push(box(0.75, 0.04, 4.0, 25.4, F + 0.74, 4.2, 0xd8d2c4));
  parts.push(box(0.7, 0.72, 0.04, 25.4, F + 0.36, 2.22, 0xbdb6a6));
  parts.push(box(0.7, 0.72, 0.04, 25.4, F + 0.36, 6.18, 0xbdb6a6));
  monitor(parts, 25.3, F + 0.76, 3.2, -1);
  monitor(parts, 25.3, F + 0.76, 5.2, -1);
  officeChairs.push({ x: 24.6, z: 3.2, yaw: faceTo(1, 0) }, { x: 24.6, z: 5.2, yaw: faceTo(1, 0) });
  ranged.push({ polygon: rect(ca0 - 0.06, 25.85, cs0 - 0.06, cs1 + 0.06), minH: F - 0.1, h: F + H_FURN });
  // Catalogue computers on a table north of the door (standing height)
  parts.push(box(0.7, 0.04, 2.2, 14.2, F + 1.0, 3.2, 0xd8d2c4));
  parts.push(box(0.6, 0.98, 0.05, 14.2, F + 0.49, 2.15, 0xbdb6a6));
  parts.push(box(0.6, 0.98, 0.05, 14.2, F + 0.49, 4.25, 0xbdb6a6));
  monitor(parts, 14.3, F + 1.02, 2.7, -1);
  monitor(parts, 14.3, F + 1.02, 3.7, -1);
  ranged.push({ polygon: rect(13.8, 14.6, 2.05, 4.35), minH: F - 0.1, h: F + H_FURN });
  // Low magazine racks under the windows of the east wall, north of the door
  for (const [x0, x1] of [[2.0, 7.0], [8.0, 13.0]]) {
    parts.push(box(x1 - x0, 0.8, 0.45, (x0 + x1) / 2, F + 0.4, S0 + 0.25, 0x6b4a32));
    for (let k = 0; k < 3; k++) parts.push(box(x1 - x0 - 0.1, 0.02, 0.32, (x0 + x1) / 2, F + 0.25 + k * 0.25, S0 + 0.32, 0x8a6a4a));
    for (let x = x0 + 0.25; x < x1 - 0.2; x += 0.42) parts.push(box(0.3, 0.2, 0.02, x, F + 0.37 + (Math.floor(x * 7) % 3) * 0.25, S0 + 0.5, [0xd8452f, 0x2f6fb5, 0xe8d24a, 0x3e8a4f][Math.floor(x * 3) % 4]));
    ranged.push({ polygon: rect(x0, x1, S0, S0 + 0.55), minH: F - 0.1, h: F + H_FURN });
  }
  // Glass doors from the bridge, opened into the room against the opening's sides
  for (const [a, k] of [[D0 + 0.04, 1], [D1 - 0.04, -1]]) {
    const z0 = S0 + 0.02, z1 = S0 + LIB_DOOR.half - 0.05;
    parts.push(box(0.06, 0.08, z1 - z0, a, F + 0.06, (z0 + z1) / 2, 0x2b2b2b));
    parts.push(box(0.06, 0.08, z1 - z0, a, LIB_DOOR.top - 0.15, (z0 + z1) / 2, 0x2b2b2b));
    parts.push(box(0.06, LIB_DOOR.top - 0.15 - F, 0.07, a, (F + LIB_DOOR.top - 0.15) / 2, z1, 0x2b2b2b));
    parts.push(box(0.03, 0.03, 0.4, a + k * 0.06, F + 1.05, z1 - 0.3, 0xc0c4c8)); // handle
    glass.push(box(0.012, LIB_DOOR.top - F - 0.3, z1 - z0 - 0.06, a, (F + LIB_DOOR.top - 0.15 + F + 0.1) / 2, (z0 + z1) / 2, 0xbfd8e0));
    ranged.push({ line: [[a, z0], [a, z1]], minH: F - 0.1, h: LIB_DOOR.top });
  }
}

// ---------- Seminar room ----------
function buildSeminar(parts, slatSh, roomFloorSh, roomCeilSh, officeChairs, ranged, lights) {
  const { a0, a1, s0, s1, wall: t, door } = ROOM;
  const OUT = 0xb48a5c; // light wood outside the room
  // Walls (outside faces plain wood; slats on the inside faces)
  parts.push(box(t, RH, s1 - s0, a0 + t / 2, F + RH / 2, (s0 + s1) / 2, OUT)); // north wall
  for (const [x0, x1] of [[a0, door[0]], [door[1], a1]]) parts.push(box(x1 - x0, RH, t, (x0 + x1) / 2, F + RH / 2, s0 + t / 2, OUT));
  parts.push(box(door[1] - door[0], C - ROOM.doorTop, t, (door[0] + door[1]) / 2, (ROOM.doorTop + C) / 2, s0 + t / 2, OUT));
  for (const x of [door[0], door[1]]) parts.push(box(0.08, ROOM.doorTop - F, t + 0.06, x, (F + ROOM.doorTop) / 2, s0 + t / 2, 0x3b2a1d)); // frame
  ranged.push({ line: [[a0 + t / 2, s0], [a0 + t / 2, s1]], minH: F - 0.1, h: C + 1 });
  ranged.push({ line: [[a0, s0 + t / 2], [door[0], s0 + t / 2]], minH: F - 0.1, h: C + 1 });
  ranged.push({ line: [[door[1], s0 + t / 2], [a1, s0 + t / 2]], minH: F - 0.1, h: C + 1 });
  const i = 0.01;
  const S = (p, q, n, y0 = F, y1 = C, u0 = 0) => wallQuad(slatSh, p, q, y0, y1, n, 2, 2, F, u0);
  S([a0 + t + i, s0 + t], [a0 + t + i, s1], [1, 0]);
  S([a1 - 0.02, s0 + t], [a1 - 0.02, s1], [-1, 0]);
  S([a0 + t, s1 - 0.02], [a1, s1 - 0.02], [0, -1]);
  S([a0 + t, s0 + t + i], [door[0], s0 + t + i], [0, 1]);
  S([door[1], s0 + t + i], [a1, s0 + t + i], [0, 1], F, C, (door[1] - a0) / 2);
  S([door[0], s0 + t + i], [door[1], s0 + t + i], [0, 1], ROOM.doorTop, C, (door[0] - a0) / 2);
  flatQuad(roomFloorSh, a0 + t, a1, s0 + t, s1, F + 0.025, false, 4);
  flatQuad(roomCeilSh, a0 + t, a1, s0 + t, s1, C - 0.03, true, 7.2);

  // Video wall at the far (south) end: three by two dark panels, the slide in front
  const vw = 6.0, vh = 1.95, vy = F + 1.85;
  parts.push(box(0.08, vh + 0.12, vw + 0.12, a1 - 0.07, vy, RC.s, 0x121212));
  lights.screen = { a: a1 - 0.115, y: vy, s: RC.s, w: vw, h: vh };
  // Clock and a plant (photo)
  parts.push(cylinder(0.2, 0.2, 0.04, a1 - 0.05, F + 2.5, RC.s - 4.6, 0xf2f2f2, 20).rotateZ(Math.PI / 2).translate(0, 0, 0));
  parts.push(cylinder(0.25, 0.2, 0.45, a1 - 0.6, F + 0.225, s1 - 0.6, 0x7a7a7a, 12));
  parts.push(cylinder(0.05, 0.05, 0.6, a1 - 0.6, F + 0.75, s1 - 0.6, 0x4a3a20, 6));
  parts.push(cylinder(0.05, 0.42, 0.9, a1 - 0.6, F + 1.3, s1 - 0.6, 0x2f6b32, 10));
  ranged.push({ polygon: rect(a1 - 0.95, a1, s1 - 0.95, s1), minH: F - 0.1, h: F + H_FURN });

  // Two rings of light wooden desks round a U open towards the screen, black chairs on the
  // outside facing in, a microphone every two seats (photo)
  for (const [R, aEnd] of [[3.0, 43.4], [5.0, 44.0]]) uDesks(parts, officeChairs, ranged, R, aEnd);

  // Ring lights hanging from the ceiling along the room, linear lights along its sides,
  // AC cassettes
  for (const a of [35.0, 38.6, 42.2]) {
    lights.rings.push({ a, s: RC.s, y: C - 0.6, r: 1.3 });
    for (let k = 0; k < 3; k++) {
      const th = (k / 3) * Math.PI * 2;
      parts.push(box(0.01, 0.58, 0.01, a + 1.3 * Math.cos(th), C - 0.3, RC.s + 1.3 * Math.sin(th), 0x555555));
    }
  }
  for (const s of [s0 + 1.2, s1 - 1.2]) lights.strips.push({ a0: a0 + 1.0, a1: a1 - 1.0, s });
  for (const [a, s] of [[34.5, RC.s - 4.5], [34.5, RC.s + 4.5], [41.5, RC.s - 4.5], [41.5, RC.s + 4.5]]) {
    parts.push(box(0.8, 0.06, 0.8, a, C - 0.06, s, 0xe9e9e6));
    parts.push(box(0.5, 0.02, 0.5, a, C - 0.1, s, 0xbdbdb8));
  }
}

// Desks round a U: straight from aEnd to RC.a on both sides, a half circle round the north end.
function uDesks(parts, chairs, ranged, R, aEnd) {
  const path = []; // points [a, s] with their outward normal
  const straight = aEnd - RC.a;
  const nS = Math.max(1, Math.round(straight / 1.2));
  for (let k = 0; k <= nS; k++) path.push({ p: [aEnd - (straight * k) / nS, RC.s - R], n: [0, -1] });
  const nA = Math.round((Math.PI * R) / 1.2);
  for (let k = 1; k < nA; k++) {
    const th = -Math.PI / 2 - (Math.PI * k) / nA; // round the north end (smaller a)
    const n = [Math.cos(th), Math.sin(th)];
    path.push({ p: [RC.a + R * n[0], RC.s + R * n[1]], n });
  }
  for (let k = 0; k <= nS; k++) path.push({ p: [RC.a + (straight * k) / nS, RC.s + R], n: [0, 1] });
  const DW = 0.62;
  for (let k = 0; k < path.length - 1; k++) {
    const A = path[k], B = path[k + 1];
    const len = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
    if (len < 0.05) continue;
    const mid = [(A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2];
    const n = [(A.n[0] + B.n[0]) / 2, (A.n[1] + B.n[1]) / 2];
    const nl = Math.hypot(...n);
    n[0] /= nl; n[1] /= nl;
    const ang = -Math.atan2(B.p[1] - A.p[1], B.p[0] - A.p[0]);
    parts.push(box(len + 0.04, 0.04, DW, mid[0], F + 0.74, mid[1], 0xd8b07a, ang)); // top
    // dark front panel on the inside of the U (photo), legs under it
    const fp = [mid[0] - n[0] * (DW / 2 - 0.03), mid[1] - n[1] * (DW / 2 - 0.03)];
    parts.push(box(len, 0.7, 0.03, fp[0], F + 0.37, fp[1], 0x1e1e1e, ang));
    // a chair on the outside, facing in; a microphone on every other desk
    const cp = [mid[0] + n[0] * (DW / 2 + 0.45), mid[1] + n[1] * (DW / 2 + 0.45)];
    chairs.push({ x: cp[0], z: cp[1], yaw: faceTo(-n[0], -n[1]) });
    if (k % 2 === 0) {
      const mp = [mid[0] - n[0] * 0.12, mid[1] - n[1] * 0.12];
      parts.push(box(0.1, 0.02, 0.08, mp[0], F + 0.77, mp[1], 0x222222, ang));
      parts.push(box(0.012, 0.3, 0.012, mp[0], F + 0.92, mp[1], 0x333333));
      parts.push(box(0.03, 0.05, 0.03, mp[0] - n[0] * 0.04, F + 1.08, mp[1] - n[1] * 0.04, 0x111111));
    }
    // collider: desk and chair
    const o = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
    ranged.push({ polygon: [o(A.p, -DW / 2 - 0.05), o(B.p, -DW / 2 - 0.05), o(B.p, DW / 2 + 0.85), o(A.p, DW / 2 + 0.85)], minH: F - 0.1, h: F + H_FURN });
  }
}

// ---------- Main ----------
export function createLibraryInside(scene, data) {
  const out = { ranged: [], floors: [] };
  const it = (data.interiors || []).find((x) => x.name === 'Library inside');
  if (!it) return out;
  const [ux, uz] = LIB_AXES.U;
  const theta = Math.atan2(-uz, ux);
  const matrix = new THREE.Matrix4().makeTranslation(LIBRARY.from[0], 0, LIBRARY.from[1]).multiply(new THREE.Matrix4().makeRotationY(theta));
  const toWorld = ([a, s]) => libPoint(a, s);

  const group = new THREE.Group();
  group.name = 'library-inside';
  const floorSh = sheet(), ceilSh = sheet(), wallSh = sheet(), books = sheet(), slatSh = sheet(), roomFloorSh = sheet(), roomCeilSh = sheet();
  const parts = [], glass = [], plates = [], chairs = [], officeChairs = [], ranged = [];
  const lights = { rings: [], strips: [], screen: null };
  buildShell(floorSh, ceilSh, wallSh);
  buildColumns(parts, ranged);
  buildStacks(books, parts, plates, ranged);
  buildReading(parts, chairs, ranged);
  buildFoyer(parts, officeChairs, ranged, glass);
  buildSeminar(parts, slatSh, roomFloorSh, roomCeilSh, officeChairs, ranged, lights);

  const add = (geo, material, name) => {
    geo.applyMatrix4(matrix);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  add(sheetGeometry(floorSh), texMaterial(floorTexture(), 0.22), 'library-floor');
  add(sheetGeometry(ceilSh), texMaterial(ceilingTexture(), 0.38), 'library-ceiling');
  add(sheetGeometry(wallSh), texMaterial(wallTexture(), 0.34), 'library-walls');
  add(sheetGeometry(books), texMaterial(bookTexture(), 0.3), 'library-books');
  add(sheetGeometry(slatSh), texMaterial(slatTexture(), 0.3), 'library-seminar-walls');
  add(sheetGeometry(roomFloorSh), texMaterial(woodFloorTexture(), 0.32), 'library-seminar-floor');
  add(sheetGeometry(roomCeilSh), texMaterial(ceilingTexture(true), 0.38), 'library-seminar-ceiling');
  const pg = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  add(pg, glowing(), 'library-parts');
  const gg = mergeGeometries(glass, false);
  glass.forEach((g) => g.dispose());
  add(gg, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false }), 'library-door-glass').renderOrder = 2;
  group.add(plateMesh(plates, matrix));

  // Lights that glow: ring lights and the linear strips (unlit white), the video wall
  const lightParts = [];
  for (const r of lights.rings) {
    const tg = new THREE.TorusGeometry(r.r, 0.055, 8, 56);
    tg.rotateX(Math.PI / 2);
    tg.translate(r.a, r.y, r.s);
    lightParts.push(tg);
  }
  for (const st of lights.strips) {
    const bg = new THREE.BoxGeometry(st.a1 - st.a0, 0.05, 0.09);
    bg.translate((st.a0 + st.a1) / 2, C - 0.07, st.s);
    lightParts.push(bg.toNonIndexed());
    bg.dispose();
  }
  const lg = mergeGeometries(lightParts.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }), false);
  add(lg, new THREE.MeshBasicMaterial({ color: 0xfffdf3 }), 'library-lights');
  const sc = lights.screen;
  const scr = new THREE.PlaneGeometry(sc.w, sc.h);
  scr.rotateY(-Math.PI / 2);
  scr.translate(sc.a, sc.y, sc.s);
  add(scr, new THREE.MeshBasicMaterial({ map: screenTexture() }), 'library-video-wall');
  // Blue signs on the first stacks by the main aisle (owner's photo)
  const signs = [
    { tex: blueSign('पुस्तकालय में अनुशासन रखें', 'Please maintain discipline in the Library'), a: 14.4 + 0.065, s: STACK_ROWS[0], out: 1 },
    { tex: blueSign('सम्मेलन कार्यवाही', 'Conference Proceedings'), a: 23.2 - 0.065, s: STACK_ROWS[1], out: -1 },
  ];
  for (const sg of signs) {
    const pl = new THREE.PlaneGeometry(0.5, 0.25);
    pl.rotateY((sg.out * Math.PI) / 2);
    pl.translate(sg.a + sg.out * 0.005, F + SHELF0 + 6 * ROW - 0.95, sg.s);
    add(pl, new THREE.MeshBasicMaterial({ map: sg.tex }), 'library-sign');
  }

  group.add(chairMesh(redChairGeometry(), chairs, matrix, 'library-red-chairs'));
  group.add(chairMesh(officeChairGeometry(), officeChairs, matrix, 'library-office-chairs'));
  scene.add(group);

  out.ranged = ranged.map((r) => (r.polygon ? { ...r, polygon: r.polygon.map(toWorld) } : { ...r, line: r.line.map(toWorld) }));
  out.floors.push({ polygon: rect(A0 - 0.05, A1, S0 - 0.05, S1).map(toWorld), y: F, upper: true });
  console.log(`Library inside: ${chairs.length} reading chairs, ${officeChairs.length} office chairs, ${plates.length} stack numbers, ${out.ranged.length} colliders`);
  return out;
}
