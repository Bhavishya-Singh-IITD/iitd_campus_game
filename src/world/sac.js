// Student Activity Centre (SAC): the main block, the hall south of it and the block joined to
// its west end, from the owner's photo `WhatsApp Image 2026-12-12 at 10.35.32.jpeg` (12 Dec
// 2026); layout, places and guesses in sacLayout.js.
// - Shell (pickable, campus.js): a frame of light grey pilasters and a beam; between them
//   white painted brick with the two murals (the photo's wall) or windows over red brick; over
//   the beam a band set back in shadow (small windows over the windows); the projecting band
//   all round the two-storey blocks; plaster above with a window per bay and a sunshade; the
//   parapet and flat roof. The hall: tall pilasters, high windows, a band at the top. The
//   entrance (glass doors) on the main block's west face, a door on the hall's south face.
// - Details (main.js): the name in raised dark letters with their shadow, the seal, the blue
//   board, the floodlight, the CCTV camera, downpipes, potted palms, the royal palm; the
//   entrance's landing, step, canopy, columns, palms and pots; the hall door's landing and
//   canopy; paving; roof plant.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial, facadeMaterials } from './facades.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, cap, rgb, snapshot, own, meshesOf,
  roofSpots, rod, circleRing,
} from './hostelKit.js';
import {
  SAC, BLOCK, styleOf, frameOf, frontFrame, bayLayout, neighbourOf, entranceBay, hallDoorBay,
  poolDoorBay, sacPaving,
} from './sacLayout.js';

const TILE = 4.0; // m per copy of the plaster texture
const BRICK_TILE = 2.04; // 24 courses of 85 mm, 8 bricks of 255 mm
const VENT_TILE = 1.0;
const HALL_WIN_TILE = 1.2;
const BAY_W = 4.535, BAY_H = BLOCK.infill; // the photo's bays (mural textures)

const C = {
  pier: rgb('#dfdcd6'),
  recess: rgb('#ad957b'),
  recessCeil: rgb('#c4af98'),
  soffit: rgb('#cdbcb0'),
  bandTop: rgb('#d9c9be'),
  parapetIn: rgb('#d5c5b9'),
  coping: rgb('#e3d9d0'),
  copingFace: rgb('#d9cdc3'),
  reveal: rgb('#d9cbc0'),
};
const PIER = '#dfdcd6', SILL = '#d8d2c6', CHAJJA = '#ddd4ca';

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
      gr.addColorStop(0, light ? 'rgba(255,245,240,0.06)' : 'rgba(70,40,30,0.06)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x + dx - rr, y - rr, rr * 2, rr * 2);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * W, w = 3 + rand() * 10, h = H * (0.2 + rand() * 0.6);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, `rgba(60,40,35,${streaks})`);
    gr.addColorStop(1, 'rgba(60,40,35,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, w, h);
  }
  grain(g, rand, W, H, 9000, 0.05);
  return toTexture(c, true);
}

// Brick in running bond, 2.04 m a copy: exposed red brick with light joints, or brick painted
// white with grey joints.
function brickTexture(seed, base, spread, mortar, painted) {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  g.fillStyle = mortar;
  g.fillRect(0, 0, W, H);
  const ch = H / 24, bw = W / 8, j = painted ? 2 : 3;
  for (let row = 0; row < 24; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let k = -1; k < 9; k++) {
      const t = (rand() - 0.5) * spread, warm = painted ? 0 : (rand() - 0.5) * spread * 0.6;
      g.fillStyle = `rgb(${base[0] + t + warm},${base[1] + t},${base[2] + t - warm * 0.5})`;
      g.fillRect(k * bw + off + j / 2, row * ch + j / 2, bw - j, ch - j);
      if (!painted && rand() < 0.35) { // darker burnt patch
        g.fillStyle = 'rgba(60,20,15,0.18)';
        g.fillRect(k * bw + off + j / 2 + rand() * bw * 0.5, row * ch + j / 2, bw * 0.4, ch - j);
      }
    }
  }
  for (let i = 0; i < 18; i++) { // soft weathering
    const x = rand() * W, y = rand() * H, rr = 40 + rand() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, painted ? 'rgba(120,110,95,0.07)' : 'rgba(40,20,15,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  grain(g, rand, W, H, 7000, painted ? 0.04 : 0.08);
  return toTexture(c, true);
}

// A mural on white painted brick, one bay of the photo's wall (4.535 m x 3.13 m): stand-ins in
// the photo's colours. 1: a blue hooded figure under a dark cone hat in an orange sun on a
// dark ground, pink clouds at the top left, maroon hills at the bottom, green leaves, a small
// red lantern. 2: a big dark grey face with blue strokes at the bottom left, white brick to
// its right (where the blue board hangs).
function muralTexture(kind) {
  const W = 1024, H = Math.round((W * BAY_H) / BAY_W);
  const px = W / BAY_W;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7600 + kind);
  const X = (x) => x * px, Y = (y) => H - y * px; // metres from the bay's left end / the ground
  const ch = 0.085 * px, bw = 0.255 * px;
  g.fillStyle = '#c9c4ba';
  g.fillRect(0, 0, W, H);
  for (let r = 0; r * ch < H + ch; r++) {
    for (let k = -1; k * bw < W; k++) {
      const t = (rand() - 0.5) * 9;
      g.fillStyle = `rgb(${236 + t},${233 + t},${226 + t})`;
      g.fillRect(k * bw + (r % 2 ? bw / 2 : 0) + 1.5, H - (r + 1) * ch + 1.5, bw - 3, ch - 3);
    }
  }
  const ell = (x, y, rx, ry, col, rot = 0) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(X(x), Y(y), rx * px, ry * px, rot, 0, Math.PI * 2);
    g.fill();
  };
  const poly = (pts, col) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.closePath();
    g.fill();
  };
  const stroke = (pts, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w * px;
    g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.stroke();
  };
  let region;
  if (kind === 1) {
    region = [0.42, 4.16, 0, 2.89];
    g.save();
    g.beginPath();
    g.rect(X(region[0]), Y(region[3]), (region[1] - region[0]) * px, region[3] * px);
    g.clip();
    const bg = g.createLinearGradient(0, Y(2.9), 0, Y(0));
    bg.addColorStop(0, '#1b2130');
    bg.addColorStop(1, '#262c3c');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    ell(0.62, 2.62, 0.55, 0.3, '#e7a2b5'); // pink clouds
    ell(1.15, 2.72, 0.42, 0.24, '#eeb6c6');
    ell(0.5, 2.25, 0.36, 0.2, '#d98ba3');
    ell(0.95, 2.4, 0.3, 0.16, '#f3c6d3');
    ell(3.75, 2.6, 0.45, 0.22, '#d98ba3');
    ell(2.05, 1.72, 0.97, 0.97, '#ef9d38'); // the sun
    ell(2.05, 1.72, 0.87, 0.87, '#f6c25a');
    ell(2.05, 1.72, 0.72, 0.72, '#f1a843');
    g.strokeStyle = 'rgba(120,60,20,0.35)';
    g.lineWidth = 3;
    for (const r of [0.97, 0.87, 0.72]) {
      g.beginPath();
      g.arc(X(2.05), Y(1.72), r * px, 0, Math.PI * 2);
      g.stroke();
    }
    poly([[1.32, 0.9], [1.62, 1.85], [2.05, 2.05], [2.5, 1.85], [2.8, 0.9]], '#1f5596'); // robe
    poly([[1.55, 1.05], [1.75, 1.7], [1.95, 1.2]], '#3f8ccd');
    poly([[2.2, 1.15], [2.38, 1.7], [2.6, 1.05]], '#2f7bc0');
    ell(2.05, 1.98, 0.27, 0.22, '#2c9cc4'); // face
    ell(1.97, 2.0, 0.05, 0.025, '#10202a');
    ell(2.14, 2.0, 0.05, 0.025, '#10202a');
    poly([[1.78, 2.14], [2.32, 2.14], [2.05, 2.86]], '#3d4250'); // cone hat
    poly([[1.86, 2.14], [2.05, 2.14], [2.05, 2.75]], '#4e5464');
    ell(1.15, 0.22, 0.95, 0.55, '#7b2638'); // hills
    ell(2.65, 0.15, 0.85, 0.45, '#8f3046');
    ell(3.7, 0.28, 0.7, 0.52, '#6c1f31');
    ell(2.2, 0.05, 0.5, 0.25, '#a63a52');
    for (let k = 0; k < 9; k++) { // leaves
      const x = 3.15 + rand() * 0.8, y = 0.55 + rand() * 0.7;
      ell(x, y, 0.16, 0.05, k % 2 ? '#2e8a4f' : '#4aa85e', rand() * Math.PI);
    }
    g.fillStyle = '#c8352c'; // red lantern
    g.fillRect(X(3.18), Y(1.55), 0.26 * px, 0.36 * px);
    g.fillStyle = '#3a1a18';
    for (const y of [1.22, 1.33, 1.48]) g.fillRect(X(3.18), Y(y), 0.26 * px, 0.025 * px);
    g.fillRect(X(3.27), Y(1.62), 0.08 * px, 0.07 * px);
    stroke([[0.55, 1.2], [0.8, 1.5], [0.7, 1.85]], '#d98aa1', 0.06);
    g.restore();
  } else {
    region = [0.04, 3.47, 0, 3.1];
    g.save();
    g.beginPath();
    g.rect(X(region[0]), Y(region[3]), (region[1] - region[0]) * px, region[3] * px);
    g.clip();
    g.fillStyle = '#2c2f34';
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) ell(rand() * 3.5, rand() * 3, 0.3 + rand() * 0.4, 0.15 + rand() * 0.2, 'rgba(70,74,80,0.35)');
    ell(2.05, 2.55, 1.15, 0.6, '#1c1e22'); // hair
    ell(1.85, 1.65, 0.92, 1.12, '#50545a'); // head
    ell(1.6, 1.95, 0.45, 0.35, '#666a70'); // forehead light
    ell(2.45, 1.55, 0.35, 0.7, '#3c3f45'); // cheek in shadow
    ell(1.5, 1.82, 0.2, 0.07, '#141519'); // eye
    ell(1.46, 1.83, 0.04, 0.03, '#d8d8d4');
    stroke([[1.25, 1.98], [1.75, 2.0]], '#18191c', 0.06); // brow
    stroke([[1.32, 1.6], [1.22, 1.3], [1.38, 1.25]], '#2a2c30', 0.05); // nose
    ell(1.7, 0.95, 0.55, 0.3, '#2b2d32'); // beard
    for (let k = 0; k < 6; k++) { // blue strokes
      const y = 0.2 + k * 0.16;
      stroke([[0.1, y], [0.55, y + 0.25], [1.1, y + 0.1], [1.45, y + 0.4]], ['#2f6db5', '#3f8fd6', '#1f4f8f', '#3aa0a8'][k % 4], 0.07);
    }
    g.restore();
  }
  // joints show through the paint
  g.save();
  g.beginPath();
  g.rect(X(region[0]), Y(region[3]), (region[1] - region[0]) * px, region[3] * px);
  g.clip();
  g.fillStyle = 'rgba(25,25,25,0.22)';
  for (let r = 0; r * ch < H + ch; r++) {
    const y = H - r * ch;
    g.fillRect(0, y - 1.5, W, 3);
    for (let k = -1; k * bw < W; k++) g.fillRect(k * bw + (r % 2 ? bw / 2 : 0) - 1.5, y - ch, 3, ch);
  }
  g.restore();
  const d = g.createLinearGradient(0, Y(0.45), 0, H); // dirt at the foot
  d.addColorStop(0, 'rgba(60,50,40,0)');
  d.addColorStop(1, 'rgba(60,50,40,0.22)');
  g.fillStyle = d;
  g.fillRect(0, Y(0.45), W, 0.45 * px);
  grain(g, rand, W, H, 9000, 0.05);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Windows with cream frames (photo, left end): three panes and a top light; 4 kinds side by
// side (trees reflected, blinds, curtains, dark), a quarter of the texture each.
function windowTexture(seed) {
  const W = 1024, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const q = W / 4;
  for (let k = 0; k < 4; k++) {
    const x0 = k * q;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#5b6a66');
    gr.addColorStop(0.5, '#34403d');
    gr.addColorStop(1, '#232a29');
    g.fillStyle = gr;
    g.fillRect(x0, 0, q, H);
    if (k === 0) { // trees reflected
      for (let i = 0; i < 14; i++) {
        g.fillStyle = `rgba(${70 + rand() * 30},${95 + rand() * 30},${60 + rand() * 20},0.35)`;
        g.beginPath();
        g.arc(x0 + rand() * q, H * (0.15 + rand() * 0.5), 12 + rand() * 22, 0, Math.PI * 2);
        g.fill();
      }
    } else if (k === 1) { // blinds
      g.fillStyle = 'rgba(226,222,208,0.55)';
      for (let y = H * 0.3; y < H * 0.7; y += 6) g.fillRect(x0 + 6, y, q - 12, 3);
    } else if (k === 2) { // curtains
      g.fillStyle = 'rgba(205,190,160,0.75)';
      g.fillRect(x0 + q * 0.04, H * 0.3, q * 0.3, H * 0.66);
      g.fillStyle = 'rgba(190,200,205,0.7)';
      g.fillRect(x0 + q * 0.66, H * 0.3, q * 0.3, H * 0.66);
    }
    g.fillStyle = 'rgba(220,235,240,0.12)'; // a slanted reflection
    g.beginPath();
    g.moveTo(x0 + q * 0.12, H);
    g.lineTo(x0 + q * 0.3, H);
    g.lineTo(x0 + q * 0.6, H * 0.28);
    g.lineTo(x0 + q * 0.42, H * 0.28);
    g.fill();
    g.fillStyle = '#d5cdab'; // frames
    const m = 10;
    g.fillRect(x0, 0, q, m);
    g.fillRect(x0, H - m, q, m);
    g.fillRect(x0, 0, m, H);
    g.fillRect(x0 + q - m, 0, m, H);
    g.fillRect(x0, H * 0.26, q, 8);
    for (const f of [1 / 3, 2 / 3]) g.fillRect(x0 + q * f - 4, 0, 8, H);
  }
  grain(g, rand, W, H, 1500, 0.04);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The small windows in the set-back band (photo, left end): panes in cream frames, 1 m a copy.
function ventTexture() {
  const W = 256, H = 128;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7621);
  for (let k = 0; k < 2; k++) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, k ? '#8d9590' : '#4d5855');
    gr.addColorStop(1, k ? '#6f7773' : '#2c3432');
    g.fillStyle = gr;
    g.fillRect((k * W) / 2, 0, W / 2, H);
  }
  g.fillStyle = '#d5cdab';
  g.fillRect(0, 0, W, 9);
  g.fillRect(0, H - 9, W, 9);
  for (const x of [0, W / 2, W]) g.fillRect(x - 5, 0, 10, H);
  grain(g, rand, W, H, 400, 0.04);
  return toTexture(c);
}

// High windows of the hall: a steel grid of small panes, a few open, 1.2 m a copy.
function hallWindowTexture() {
  const W = 256, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7623);
  const cols = 3, rows = 6, cw = W / cols, rh = H / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const open = rand() < 0.15;
    const gr = g.createLinearGradient(0, j * rh, 0, (j + 1) * rh);
    gr.addColorStop(0, open ? '#1d2124' : '#6d7a82');
    gr.addColorStop(1, open ? '#2a2f33' : '#4b565d');
    g.fillStyle = gr;
    g.fillRect(i * cw, j * rh, cw, rh);
  }
  g.fillStyle = 'rgba(220,235,245,0.1)';
  g.fillRect(0, H * 0.2, W, H * 0.12);
  g.fillStyle = '#c3c6c3';
  for (let i = 0; i <= cols; i++) g.fillRect(i * cw - 4, 0, 8, H);
  for (let j = 0; j <= rows; j++) g.fillRect(0, j * rh - 4, W, 8);
  grain(g, rand, W, H, 800, 0.04);
  return toTexture(c);
}

// The entrance: side lights, a glass double door, a top light, dark bronze frames; the lit
// lobby inside with a notice board.
function doorTexture() {
  const W = 640, H = 536;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7625);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#3c4650');
  gr.addColorStop(1, '#1e2328');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,238,205,0.16)'; // lit lobby
  g.fillRect(W * 0.18, H * 0.25, W * 0.64, H * 0.75);
  g.fillStyle = 'rgba(185,140,85,0.55)'; // notice board inside, left
  g.fillRect(W * 0.03, H * 0.38, W * 0.15, H * 0.24);
  const paper = ['#f2e9d0', '#e94e4e', '#f3c43b', '#58a8e0', '#7fd37f', '#ffffff', '#f08ac0'];
  for (let i = 0; i < 9; i++) {
    g.fillStyle = paper[Math.floor(rand() * paper.length)];
    g.globalAlpha = 0.6;
    g.fillRect(W * (0.035 + rand() * 0.11), H * (0.4 + rand() * 0.17), W * 0.03, H * 0.045);
  }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,250,235,0.4)'; // tube light
  g.fillRect(W * 0.38, H * 0.27, W * 0.24, 5);
  g.fillStyle = '#3d3b37';
  const m = 12;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  g.fillRect(0, H * 0.17, W, m);
  for (const x of [0, W * 0.2, W * 0.5, W * 0.8, W]) g.fillRect(x - m / 2, 0, m, H);
  g.fillStyle = '#b9bcbe'; // push bars
  g.fillRect(W * 0.42, H * 0.55, 8, H * 0.18);
  g.fillRect(W * 0.57, H * 0.55, 8, H * 0.18);
  g.fillStyle = 'rgba(255,255,255,0.1)';
  g.beginPath();
  g.moveTo(W * 0.55, H);
  g.lineTo(W * 0.66, H);
  g.lineTo(W * 0.86, H * 0.2);
  g.lineTo(W * 0.75, H * 0.2);
  g.fill();
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The hall's door: a painted steel double door with small vision panels and kick plates.
function hallDoorTexture() {
  const W = 512, H = 432;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7627);
  g.fillStyle = '#6f7472';
  g.fillRect(0, 0, W, H);
  for (const x0 of [14, W / 2 + 4]) {
    const w = W / 2 - 18;
    g.fillStyle = '#58695f';
    g.fillRect(x0, 14, w, H - 14);
    g.fillStyle = '#26303a';
    g.fillRect(x0 + w * 0.3, H * 0.18, w * 0.4, H * 0.2);
    g.fillStyle = '#9aa29d';
    g.fillRect(x0 + 6, H * 0.86, w - 12, H * 0.1);
    g.fillStyle = '#c1c4c2';
    g.fillRect(x0 + (x0 < W / 2 ? w - 22 : 12), H * 0.5, 10, H * 0.12);
  }
  grain(g, rand, W, H, 2500, 0.06);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Text fitted into a box (canvas px): its inked shape fills [x0, x1] x [yTop, yBottom].
function boxText(g, text, x0, x1, yTop, yBottom) {
  const m = g.measureText(text);
  const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
  const left = m.actualBoundingBoxLeft, right = m.actualBoundingBoxRight;
  const sx = (x1 - x0) / (left + right), sy = (yBottom - yTop) / (asc + desc);
  g.save();
  g.translate(x0 + left * sx, yBottom - desc * sy);
  g.scale(sx, sy);
  g.fillText(text, 0, 0);
  g.restore();
}

// The name (photo): "छात्रगतिविधि केन्द्र" over "STUDENTACTIVITY CENTRE" in dark grey letters,
// on a clear background (shadow = the same, soft and offset, for the band behind them).
function lettersTexture(shadow) {
  const fr = SAC.front;
  const [s0, s1] = fr.text;
  const yTop = BLOCK.fascia[1] - 0.02, yBot = BLOCK.fascia[0] + 0.02;
  const W = 2048, px = W / (s1 - s0), H = Math.round((yTop - yBot) * px);
  const { c, g } = makeCanvas(W, H);
  const X = (s) => (s - s0) * px, Y = (y) => (yTop - y) * px;
  if (shadow) {
    g.filter = 'blur(5px)';
    g.translate(7, 10);
    g.fillStyle = 'rgba(30,22,18,0.5)';
  } else {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#4b4e54');
    gr.addColorStop(1, '#2d3034');
    g.fillStyle = gr;
  }
  g.font = '700 200px "Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", sans-serif';
  for (const [a, b, t] of fr.hindi) boxText(g, t, X(a), X(b), Y(fr.hindiY[1]), Y(fr.hindiY[0]));
  g.font = '700 200px "DIN Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  for (const [a, b, t] of fr.english) boxText(g, t, X(a), X(b), Y(fr.englishY[1]), Y(fr.englishY[0]));
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Text round an arc, one character (grapheme) at a time. top: reading clockwise over the top;
// else along the bottom, upright.
function arcText(g, text, cx, cy, r, from, to, top) {
  const parts = typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment)
    : [...text];
  const widths = parts.map((p) => g.measureText(p).width);
  const total = widths.reduce((a, b) => a + b, 0);
  const span = to - from;
  let acc = 0;
  parts.forEach((p, i) => {
    const a = from + (span * (acc + widths[i] / 2)) / total;
    acc += widths[i];
    g.save();
    g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
    g.fillText(p, 0, 0);
    g.restore();
  });
}

// The seal (photo): a dark disc with a cog edge, the institute's name round it in Hindi
// (top) and English (bottom); the middle is a stand-in, not the real emblem.
function sealTexture() {
  const W = 512, cx = W / 2, R = 250;
  const { c, g } = makeCanvas(W, W);
  g.fillStyle = '#44463f';
  g.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, r = i % 2 ? R * 0.95 : R;
    i ? g.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r);
  }
  g.fill();
  g.fillStyle = '#56584f';
  g.beginPath(); g.arc(cx, cx, R * 0.92, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8f9086';
  g.lineWidth = 5;
  for (const r of [0.9, 0.62]) { g.beginPath(); g.arc(cx, cx, R * r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#cfcdc0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 34px "Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif';
  arcText(g, 'भारतीय प्रौद्योगिकी संस्थान दिल्ली', cx, cx, R * 0.76, -Math.PI * 0.92, -Math.PI * 0.08, true);
  g.font = '700 27px "Helvetica Neue", Arial, sans-serif';
  arcText(g, 'INDIAN INSTITUTE OF TECHNOLOGY DELHI', cx, cx, R * 0.76, Math.PI * 0.97, Math.PI * 0.03, false);
  g.fillStyle = '#666860'; // middle (stand-in): a cog round a lamp
  g.beginPath(); g.arc(cx, cx, R * 0.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a4c45';
  g.beginPath();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2, r = i % 2 ? R * 0.4 : R * 0.45;
    i ? g.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r);
  }
  g.fill();
  g.fillStyle = '#6e7068';
  g.beginPath(); g.arc(cx, cx, R * 0.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3f413b';
  g.beginPath();
  g.moveTo(cx - R * 0.12, cx + R * 0.16);
  g.lineTo(cx + R * 0.12, cx + R * 0.16);
  g.lineTo(cx + R * 0.05, cx - R * 0.02);
  g.lineTo(cx - R * 0.05, cx - R * 0.02);
  g.fill();
  g.beginPath();
  g.ellipse(cx, cx - R * 0.1, R * 0.04, R * 0.08, 0, 0, Math.PI * 2);
  g.fill();
  grain(g, random(7629), W, W, 3000, 0.06);
  // clear outside the disc (an opaque fill: grain() leaves a faint fill colour behind)
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = '#000';
  g.beginPath(); g.arc(cx, cx, R + 1, 0, Math.PI * 2); g.fill();
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// "Say No to Sexual Harassment" (photo): blue frame, a white panel, the heading in blue, the
// body as grey lines too small to read.
function boardTexture() {
  const W = 360, H = 590;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#2a58a6';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#eef3fa';
  g.fillRect(14, 14, W - 28, H - 28);
  g.fillStyle = '#2a58a6';
  g.beginPath(); g.arc(52, 58, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#eef3fa';
  g.beginPath(); g.arc(52, 58, 15, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1d4690';
  g.textBaseline = 'alphabetic';
  g.font = '800 44px "Helvetica Neue", Arial, sans-serif';
  boxText(g, 'Say No to', 92, W - 30, 34, 76);
  boxText(g, 'Sexual Harassment', 30, W - 30, 100, 136);
  g.fillStyle = 'rgba(40,50,70,0.55)';
  for (let k = 0; k < 18; k++) {
    const y = 168 + k * 21, w = (k % 6 === 5 ? 0.55 : 0.92) * (W - 60);
    g.fillRect(30, y, w, 7);
  }
  g.fillStyle = '#1d4690';
  g.fillRect(30, H - 70, W - 60, 30);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Grey concrete paving tiles, 2.4 m a copy.
function pavingTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7631);
  const n = 4, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t = 172 + Math.round((rand() - 0.5) * 16);
    g.fillStyle = `rgb(${t + 4},${t + 1},${t - 4})`;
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

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    plaster: texMaterial(plaster(7501, [229, 212, 203], 0.05)),
    redBrick: texMaterial(brickTexture(7503, [156, 72, 64], 26, '#cfc2b1', false)),
    whiteBrick: texMaterial(brickTexture(7505, [236, 233, 226], 8, '#c9c4ba', true)),
    mural1: texMaterial(muralTexture(1)),
    mural2: texMaterial(muralTexture(2)),
    win: texMaterial(windowTexture(7511), 0.3),
    upWin: texMaterial(windowTexture(7513), 0.3),
    vent: texMaterial(ventTexture(), 0.25),
    hallWin: texMaterial(hallWindowTexture(), 0.3),
    door: texMaterial(doorTexture(), 0.35),
    hallDoor: texMaterial(hallDoorTexture(), 0.3),
    letters: texMaterial(lettersTexture(false), 0.2, { alphaTest: 0.5 }),
    shadow: new THREE.MeshBasicMaterial({ map: lettersTexture(true), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    seal: texMaterial(sealTexture(), 0.25, { alphaTest: 0.5 }),
    board: texMaterial(boardTexture(), 0.45),
    paving: texMaterial(pavingTexture(), 0.3),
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

// Fill the rectangle [s0, s1] x [y0, y1] of a wall (frame f, o out) with a texture laid in
// world metres, leaving rectangular holes { s0, s1, y0, y1 }.
function fillRect(bk, f, s0, s1, y0, y1, o, holes, tw, th) {
  if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return;
  const hs = holes
    .map((h) => ({ s0: Math.max(s0, h.s0), s1: Math.min(s1, h.s1), y0: Math.max(y0, h.y0), y1: Math.min(y1, h.y1) }))
    .filter((h) => h.s1 - h.s0 > 1e-3 && h.y1 - h.y0 > 1e-3);
  const ys = [...new Set([y0, y1, ...hs.flatMap((h) => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const ya = ys[i], yb = ys[i + 1];
    const cover = hs.filter((h) => h.y0 <= ya + 1e-6 && h.y1 >= yb - 1e-6).sort((a, b) => a.s0 - b.s0);
    const put = (a, b) => {
      if (b - a > 1e-3) vquad(bk, f.p(a, o), f.p(b, o), f.nx, f.nz, ya, yb, a / tw, b / tw, ya / th, yb / th);
    };
    let s = s0;
    for (const h of cover) {
      put(s, h.s0);
      s = Math.max(s, h.s1);
    }
    put(s, s1);
  }
}

// The sides and head (and bottom) of an opening d metres deep.
function reveal(P, f, s0, s1, y0, y1, d, col, bottom = false) {
  cap(P, f.q(s0, s1, -d, 0), y1, false, col);
  if (bottom) cap(P, f.q(s0, s1, -d, 0), y0, true, col);
  cquad(P, f.p(s0, -d), f.p(s0, 0), f.rx, f.rz, y0, y1, col);
  cquad(P, f.p(s1, -d), f.p(s1, 0), -f.rx, -f.rz, y0, y1, col);
}

// A window set d metres into the wall: reveals, the glass (u0..u1 of its texture), a sill.
function windowIn(B, f, h, d, key, u0, u1) {
  const P = bucket(B, 'parts');
  reveal(P, f, h.s0, h.s1, h.y0, h.y1, d, C.reveal);
  vquad(bucket(B, key), f.p(h.s0, -d), f.p(h.s1, -d), f.nx, f.nz, h.y0, h.y1, u0, u1, 0, 1);
  solid(P, f.q(h.s0 - 0.05, h.s1 + 0.05, -d, 0.07), h.y0 - 0.07, h.y0, SILL);
}

// ---------- Walls ----------
// Ground floor between two pilasters: murals, white brick, plaster, the entrance, the hall's
// door, or (default) a window over red brick.
function infill(B, f, a, b, st, kind, rand) {
  const PL = bucket(B, 'plaster'), P = bucket(B, 'parts');
  const top = st.infill;
  if (kind === 'mural1' || kind === 'mural2') {
    vquad(bucket(B, kind), f.p(a, 0), f.p(b, 0), f.nx, f.nz, 0, top, 0, 1, 0, 1);
  } else if (kind === 'white') {
    fillRect(bucket(B, 'whiteBrick'), f, a, b, 0, top, 0, [], BRICK_TILE, BRICK_TILE);
  } else if (kind === 'plain') {
    fillRect(PL, f, a, b, 0, top, 0, [], TILE, TILE);
  } else if (kind === 'door') {
    const h = { s0: a + 0.15, s1: b - 0.15, y0: 0, y1: 3.0 };
    fillRect(PL, f, a, b, 0, top, 0, [h], TILE, TILE);
    vquad(bucket(B, 'door'), f.p(h.s0, -0.3), f.p(h.s1, -0.3), f.nx, f.nz, SAC.entrance.landing.h, h.y1, 0, 1, 0, 1);
    reveal(P, f, h.s0, h.s1, SAC.entrance.landing.h, h.y1, 0.3, C.reveal);
  } else if (kind === 'hallDoor') {
    const m = (a + b) / 2, hd = SAC.hallDoor;
    const h = { s0: m - hd.half, s1: m + hd.half, y0: 0, y1: hd.top };
    fillRect(bucket(B, 'redBrick'), f, a, b, 0, st.sill, 0, [h], BRICK_TILE, BRICK_TILE);
    fillRect(PL, f, a, b, st.sill, top, 0, [h], TILE, TILE);
    vquad(bucket(B, 'hallDoor'), f.p(h.s0, -0.2), f.p(h.s1, -0.2), f.nx, f.nz, 0.15, h.y1, 0, 1, 0, 1);
    reveal(P, f, h.s0, h.s1, 0.15, h.y1, 0.2, C.reveal);
  } else {
    const h = { s0: a + 0.12, s1: b - 0.12, y0: st.sill, y1: st.head };
    fillRect(bucket(B, 'redBrick'), f, a, b, 0, st.sill, 0, [], BRICK_TILE, BRICK_TILE);
    fillRect(PL, f, a, b, st.sill, top, 0, [h], TILE, TILE);
    const v = Math.floor(rand() * 4);
    windowIn(B, f, h, 0.1, 'win', v / 4, (v + 1) / 4);
  }
}

// One wall of a block (frame f), with pilasters and bays (layout L, kind per bay).
function facadeWall(B, f, st, L, kinds, rand) {
  const P = bucket(B, 'parts'), PL = bucket(B, 'plaster');
  const len = f.len;
  if (!L.piers.length) { // short wall: plain plaster
    fillRect(PL, f, 0, len, 0, st.fascia[0], 0, [], TILE, TILE);
    if (st.fascia[1] < st.top) fillRect(PL, f, 0, len, st.fascia[1], st.top, 0, [], TILE, TILE);
    return;
  }
  L.piers.forEach(([a, b]) => {
    const a2 = a < 1e-6 ? a - st.pierOut : a, b2 = b > len - 1e-6 ? b + st.pierOut : b;
    solid(P, f.q(a2, b2, -Math.max(st.back, 0.05), st.pierOut), 0, st.pierTop, PIER);
  });
  L.bays.forEach(([a, b], k) => {
    const kind = kinds[k] || 'window';
    infill(B, f, a, b, st, kind, rand);
    // the beam
    cquad(P, f.p(a, st.pierOut), f.p(b, st.pierOut), f.nx, f.nz, st.infill, st.beamTop, C.pier);
    cap(P, f.q(a, b, 0, st.pierOut), st.infill, false, C.pier);
    cap(P, f.q(a, b, -st.back, st.pierOut), st.beamTop, true, C.pier);
    if (st.recess) {
      // the band set back over the beam (in shadow), small windows over the windows
      cquad(P, f.p(a, -st.back), f.p(b, -st.back), f.nx, f.nz, st.recess[0], st.recess[1], C.recess);
      cap(P, f.q(a, b, -st.back, 0), st.recess[1], false, C.recessCeil);
      if (kind === 'window' || kind === 'door') {
        vquad(bucket(B, 'vent'), f.p(a + 0.1, -st.back + 0.01), f.p(b - 0.1, -st.back + 0.01), f.nx, f.nz, st.vent[0], st.vent[1], 0, (b - a - 0.2) / VENT_TILE, 0, 1);
      }
    } else {
      // hall: wall between the pilasters up to the top band, a high window per bay
      const hole = { s0: a + 0.4, s1: b - 0.4, y0: st.upWin[0], y1: st.upWin[1] };
      const ok = hole.s1 - hole.s0 > 0.8;
      fillRect(PL, f, a, b, st.beamTop, st.pierTop, 0, ok ? [hole] : [], TILE, TILE);
      if (ok) windowIn(B, f, hole, 0.15, 'hallWin', 0, (hole.s1 - hole.s0) / HALL_WIN_TILE);
    }
  });
  if (st.recess) {
    // first floor: plaster from the band to the top, a window per bay with a sunshade
    const holes = L.bays.map(([a, b]) => {
      const w = Math.min(2.6, b - a - 0.9);
      if (w < 0.8) return null;
      const m = (a + b) / 2;
      return { s0: m - w / 2, s1: m + w / 2, y0: st.upWin[0], y1: st.upWin[1] };
    }).filter(Boolean);
    fillRect(PL, f, 0, len, st.upper, st.top, 0, holes, TILE, TILE);
    for (const h of holes) {
      const v = Math.floor(rand() * 4);
      windowIn(B, f, h, 0.12, 'upWin', v / 4, (v + 1) / 4);
      solid(P, f.q(h.s0 - 0.2, h.s1 + 0.2, 0, 0.45), h.y1 + 0.12, h.y1 + 0.2, CHAJJA);
    }
  }
}

// Bands round a block, edge by edge (yFrom: 0 = free edge, a height = built against a lower
// block (start above its roof), Infinity = against one as tall: skip): the projecting band,
// the parapet with its coping, the roof.
function bands(B, ring, edges, st, yFrom) {
  const P = bucket(B, 'parts'), PL = bucket(B, 'plaster');
  const fo = offsetRing(ring, edges, st.fasciaOut);
  const inner = offsetRing(ring, edges, -0.2);
  const cop = offsetRing(ring, edges, 0.06);
  const fasciaIsTop = st.fascia[1] >= st.top - 1e-6;
  ring.forEach((_, i) => {
    if (yFrom[i] === Infinity || edges[i].len < 1e-3) return;
    const j = (i + 1) % ring.length, e = edges[i];
    if (st.fascia[0] >= yFrom[i] - 1e-6) {
      const len = Math.hypot(fo[j][0] - fo[i][0], fo[j][1] - fo[i][1]);
      vquad(PL, fo[i], fo[j], e.nx, e.nz, st.fascia[0], st.fascia[1], 0, len / TILE, st.fascia[0] / TILE, st.fascia[1] / TILE);
      cap(P, [ring[i], ring[j], fo[j], fo[i]], st.fascia[0], false, C.soffit);
      if (!fasciaIsTop) cap(P, [ring[i], ring[j], fo[j], fo[i]], st.fascia[1], true, C.bandTop);
    }
    cquad(P, inner[i], inner[j], -e.nx, -e.nz, st.roof, st.top, C.parapetIn);
    const outerTop = fasciaIsTop ? fo : cop;
    cap(P, [inner[i], inner[j], outerTop[j], outerTop[i]], st.top, true, C.coping);
    if (!fasciaIsTop) {
      cquad(P, cop[i], cop[j], e.nx, e.nz, st.top - 0.1, st.top, C.copingFace);
      cap(P, [ring[i], ring[j], cop[j], cop[i]], st.top - 0.1, false, C.copingFace);
    }
  });
  cap(bucket(B, 'roof'), ring, st.roof, true, null, 8);
}

function blockShell(B, b, list) {
  const key = b.styled.key, st = styleOf(key);
  const others = list.filter((o) => o !== b);
  const { ring, edges } = outline(b.polygon);
  const rand = random(key === 'main' ? 7101 : key === 'hall' ? 7202 : 7303);
  const front = key === 'main' ? frontFrame(b.polygon).index : -1;
  const ent = key === 'main' ? entranceBay(b.polygon) : null;
  const hd = key === 'hall' ? hallDoorBay(b.polygon) : null;
  const pd = key === 'main' ? poolDoorBay(b.polygon) : null;
  const yFrom = edges.map((e, i) => {
    const nb = neighbourOf(b.polygon, i, others);
    if (!nb) return 0;
    const ns = styleOf(nb.styled.key);
    return st.top > ns.top + 0.01 ? ns.roof : Infinity;
  });
  edges.forEach((e, i) => {
    if (e.len < 1e-3 || yFrom[i] === Infinity) return;
    const f = frameOf(b.polygon, i);
    if (yFrom[i] > 0) {
      fillRect(bucket(B, 'plaster'), f, 0, f.len, yFrom[i], st.fascia[0], 0, [], TILE, TILE);
      return;
    }
    let L, kinds;
    if (i === front) {
      L = bayLayout(f.len);
      kinds = L.bays.map((_, k) => SAC.front.bays[k] || 'window');
    } else if (ent && i === ent.E.index) {
      L = ent.L;
      kinds = L.bays.map((_, k) => (k === ent.mid ? 'door' : 'window'));
    } else if (hd && i === hd.F.index) {
      L = hd.L;
      kinds = L.bays.map((bb) => (bb === hd.bay ? 'hallDoor' : 'window'));
    } else if (pd && i === pd.F.index) {
      L = pd.L;
      kinds = L.bays.map((_, k) => (k === pd.mid ? 'hallDoor' : 'window'));
    } else {
      L = bayLayout(f.len);
      kinds = L.bays.map(([a, c]) => (c - a < 1.4 ? 'plain' : 'window'));
    }
    facadeWall(B, f, st, L, kinds, rand);
  });
  bands(B, ring, edges, st, yFrom);
}

function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    blockShell(B, b, list);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'sac');
}

// ---------- Plants ----------
// A thin leaf triangle, seen from both sides, lit as if facing up.
function leaf(P, a, b, c, hex) {
  const col = rgb(hex);
  let n = norm3(cross(sub3(b, a), sub3(c, a)));
  if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
  n = norm3([n[0] * 0.5, n[1] * 0.5 + 0.5, n[2] * 0.5]);
  for (const [p, q, r] of [[a, b, c], [a, c, b]]) {
    P.pos.push(...p, ...q, ...r);
    for (let i = 0; i < 3; i++) {
      P.nor.push(...n);
      P.col.push(...col);
    }
  }
}

// A palm frond: a drooping curve from base along dir, leaflets on both sides.
function frond(P, base, dir, len, droop, leafLen, hex, hex2, rachis = 0, n = 10) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([base[0] + dir[0] * len * t, base[1] + dir[1] * len * t - droop * len * t * t, base[2] + dir[2] * len * t]);
  }
  if (rachis) for (let i = 0; i < n; i += 2) rod(P, pts[i], pts[Math.min(n, i + 2)], rachis * (1 - (0.7 * i) / n), '#7f8f4a');
  for (let i = 1; i < n; i++) {
    const p = pts[i], q = pts[i + 1], tg = norm3(sub3(pts[i + 1], pts[i - 1]));
    let side = cross(tg, [0, 1, 0]);
    side = Math.hypot(...side) < 1e-3 ? [1, 0, 0] : norm3(side);
    const t = i / n, L = leafLen * (0.55 + 0.45 * Math.sin(Math.PI * t));
    for (const sg of [-1, 1]) {
      const tip = [p[0] + side[0] * sg * L * 0.8 + tg[0] * L * 0.5, p[1] - L * 0.3 + tg[1] * L * 0.5, p[2] + side[2] * sg * L * 0.8 + tg[2] * L * 0.5];
      leaf(P, p, q, tip, (i + (sg > 0 ? 1 : 0)) % 3 === 0 ? hex2 : hex);
    }
  }
}

// A long narrow leaf (dracaena, spiky plants): a thin diamond from base along dir.
function strap(P, base, dir, len, width, droop, hex) {
  let side = cross(dir, [0, 1, 0]);
  side = Math.hypot(...side) < 1e-3 ? [1, 0, 0] : norm3(side);
  const mid = [base[0] + dir[0] * len * 0.5, base[1] + dir[1] * len * 0.5, base[2] + dir[2] * len * 0.5];
  const tip = [base[0] + dir[0] * len, base[1] + dir[1] * len - droop, base[2] + dir[2] * len];
  const l = [mid[0] + side[0] * width, mid[1], mid[2] + side[2] * width];
  const r = [mid[0] - side[0] * width, mid[1], mid[2] - side[2] * width];
  leaf(P, base, l, tip, hex);
  leaf(P, base, tip, r, hex);
}

// A white planter with a plant: 'areca' (arching yellow-green fronds), 'dracaena' (canes with
// rosettes of strap leaves) or 'spiky' (stiff upright blades).
function potPlant(P, [x, z], kind, rand, colliders, y0 = 0.09) {
  blob(P, new THREE.CylinderGeometry(0.27, 0.2, 0.46, 18), x, y0 + 0.23, z, '#f1efe9');
  const rim = new THREE.TorusGeometry(0.27, 0.025, 6, 18);
  rim.rotateX(Math.PI / 2);
  blob(P, rim, x, y0 + 0.46, z, '#f7f5f0');
  const soil = new THREE.CircleGeometry(0.25, 16);
  soil.rotateX(-Math.PI / 2);
  blob(P, soil, x, y0 + 0.42, z, '#3b2d22');
  colliders.push(circleRing(x, z, 0.3, 10));
  const top = y0 + 0.42;
  if (kind === 'areca') {
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2 + rand() * 0.4;
      const inner = k % 3 === 0;
      const lean = inner ? 0.25 : 0.55 + rand() * 0.2;
      const by = top + (inner ? 0.5 : 0.25) + rand() * 0.35;
      const bx = x + Math.cos(a) * 0.06, bz = z + Math.sin(a) * 0.06;
      rod(P, [x, top, z], [bx, by, bz], 0.015, '#9aa556');
      frond(P, [bx, by, bz], norm3([Math.cos(a) * lean, 1, Math.sin(a) * lean]), 1.1 + rand() * 0.5, 0.55, 0.32, '#8fb24a', '#a3c25a');
    }
  } else if (kind === 'dracaena') {
    for (const [h, dx, dz] of [[0.75, -0.06, 0.03], [1.05, 0.05, -0.04], [1.35, 0.02, 0.06]]) {
      const cx = x + dx, cz = z + dz, cy = top + h;
      rod(P, [x + dx * 0.5, top, z + dz * 0.5], [cx, cy, cz], 0.025, '#7a6e5c');
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + rand() * 0.3, up = 0.4 + rand() * 1.0;
        strap(P, [cx, cy, cz], norm3([Math.cos(a), up, Math.sin(a)]), 0.45 + rand() * 0.2, 0.045, 0.12, k % 2 ? '#36662c' : '#4f7f34');
      }
    }
  } else {
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + rand() * 0.3, up = 2.2 + rand() * 2;
      strap(P, [x, top, z], norm3([Math.cos(a), up, Math.sin(a)]), 0.45 + rand() * 0.25, 0.04, 0.02, k % 2 ? '#2c5226' : '#3d6630');
    }
  }
}

// A royal palm (photo): a flared base, a brown lower trunk with pale rings, a smooth grey-green
// trunk, a green crownshaft, arching fronds.
function palm(P, x, z, h, rand, colliders, y0 = 0.09) {
  blob(P, new THREE.CylinderGeometry(0.27, 0.35, 0.45, 14), x, y0 + 0.22, z, '#6d5b45');
  blob(P, new THREE.CylinderGeometry(0.255, 0.27, 2.4, 14), x, y0 + 1.65, z, '#7d6448', 0.03, rand);
  for (const y of [0.95, 1.55, 2.15, 2.75]) blob(P, new THREE.CylinderGeometry(0.263, 0.268, 0.07, 14), x, y0 + y, z, '#cbb68c');
  const shaft = h - 1.7;
  blob(P, new THREE.CylinderGeometry(0.205, 0.252, shaft - 2.85, 14, 3), x, y0 + 2.85 + (shaft - 2.85) / 2, z, '#8b9283', 0.03, rand);
  blob(P, new THREE.CylinderGeometry(0.17, 0.212, 1.7, 12), x, y0 + shaft + 0.85, z, '#5f8d3e', 0.03, rand);
  const cy = y0 + h;
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * Math.PI * 2 + rand() * 0.3, up = k % 4 === 0 ? 1.2 : 0.3 + rand() * 0.3;
    frond(P, [x, cy, z], norm3([Math.cos(a), up, Math.sin(a)]), 3.3 + rand() * 0.6, 0.75, 0.75, '#4d7a30', '#5e8b38', 0.035, 18);
  }
  colliders.push(circleRing(x, z, 0.33, 8));
}

// ---------- Details ----------
// The photo's wall: the name in raised letters with their shadow, the seal, the blue board,
// the floodlight, the CCTV camera, downpipes, potted plants, the royal palm.
function frontDetails(B, b, rand, colliders) {
  const F = frontFrame(b.polygon), st = BLOCK, fr = SAC.front, fo = st.fasciaOut;
  const P = bucket(B, 'parts');
  const [t0, t1] = fr.text;
  const yb = st.fascia[0] + 0.02, yt = st.fascia[1] - 0.02;
  vquad(bucket(B, 'shadow'), F.p(t0, fo + 0.01), F.p(t1, fo + 0.01), F.nx, F.nz, yb, yt, 0, 1, 0, 1);
  vquad(bucket(B, 'letters'), F.p(t0, fo + 0.06), F.p(t1, fo + 0.06), F.nx, F.nz, yb, yt, 0, 1, 0, 1);
  // the seal: a dark disc with the face on it
  const sl = fr.seal;
  const [sx, sz] = F.p(sl.s, fo + 0.035);
  const disc = new THREE.CylinderGeometry(sl.r * 0.97, sl.r * 0.97, 0.06, 40);
  disc.rotateX(Math.PI / 2);
  disc.rotateY(Math.atan2(F.nx, F.nz));
  blob(P, disc, sx, sl.y, sz, '#3a3c37');
  vquad(bucket(B, 'seal'), F.p(sl.s - sl.r, fo + 0.067), F.p(sl.s + sl.r, fo + 0.067), F.nx, F.nz, sl.y - sl.r, sl.y + sl.r, 0, 1, 0, 1);
  // the blue board on the white brick, the floodlight over it on the beam
  const bd = fr.board;
  solid(P, F.q(bd.s - bd.w / 2 - 0.02, bd.s + bd.w / 2 + 0.02, 0, 0.03), bd.y0 - 0.02, bd.y1 + 0.02, '#244e96');
  vquad(bucket(B, 'board'), F.p(bd.s - bd.w / 2, 0.033), F.p(bd.s + bd.w / 2, 0.033), F.nx, F.nz, bd.y0, bd.y1, 0, 1, 0, 1);
  const lt = fr.light;
  solid(P, F.q(lt.s - 0.03, lt.s + 0.03, st.pierOut, 0.24), 3.22, 3.26, '#2a2b2d');
  solid(P, F.q(lt.s - 0.16, lt.s + 0.16, 0.22, 0.3), 3.14, 3.34, '#1d1e20');
  cquad(P, F.p(lt.s - 0.13, 0.302), F.p(lt.s + 0.13, 0.302), F.nx, F.nz, 3.17, 3.31, rgb('#d3d7da'));
  // CCTV camera on the band, left of the letters
  const cc = fr.cctv;
  solid(P, F.q(cc.s - 0.04, cc.s + 0.04, fo, fo + 0.1), cc.y - 0.04, cc.y + 0.04, '#e3e3df');
  rod(P, at(F.p(cc.s, fo + 0.06), cc.y + 0.02), at(F.p(cc.s + 0.05, fo + 0.3), cc.y - 0.1), 0.055, '#f0f0eb');
  // downpipes on the inner pilasters, from the roof to the ground
  const L = bayLayout(F.len);
  for (const [p0, p1] of L.piers.slice(1, -1)) {
    const s = (p0 + p1) / 2, o = 0.36, white = '#e9e7e2';
    rod(P, at(F.p(s, o), 0.3), at(F.p(s, o), st.top - 0.14), 0.055, white);
    rod(P, at(F.p(s, o), 0.32), at(F.p(s, o + 0.16), 0.12), 0.055, white);
    rod(P, at(F.p(s, o), st.top - 0.16), at(F.p(s, 0.02), st.top - 0.16), 0.05, white);
    for (const y of [1.2, 2.5, 6.3, 7.9]) solid(P, F.q(s - 0.025, s + 0.025, y < st.pierTop ? st.pierOut : 0, o), y, y + 0.05, '#d6d4cf');
  }
  for (const [s, o, kind] of fr.pots) potPlant(P, F.p(s, o), kind, rand, colliders);
  const pm = fr.palm;
  palm(P, ...F.p(pm.s, pm.o), pm.h, rand, colliders);
}

// The entrance on the west face: landing and step, door mat, canopy on two columns, lights
// under it; palms flanking the path; pots.
function entranceDetails(B, b, rand, colliders, floors, ranged) {
  const { E, bay } = entranceBay(b.polygon);
  const en = SAC.entrance, cp = en.canopy;
  const P = bucket(B, 'parts');
  const m = (bay[0] + bay[1]) / 2;
  const s0 = bay[0] - cp.over, s1 = bay[1] + cp.over;
  const land = E.q(s0, s1, -0.3, en.landing.out);
  solid(P, land, 0, en.landing.h - 0.005, '#9a958d');
  cap(P, land, en.landing.h, true, rgb('#7f7b76'));
  floors.push({ polygon: land, y: en.landing.h });
  const step = E.q(s0, s1, en.landing.out, en.step.out);
  solid(P, step, 0, en.step.h - 0.005, '#9a958d');
  cap(P, step, en.step.h, true, rgb('#88847e'));
  floors.push({ polygon: step, y: en.step.h });
  solid(P, E.q(m - 1.1, m + 1.1, -0.28, 0.55), en.landing.h, en.landing.h + 0.015, '#4a4038');
  const slab = E.q(s0, s1, BLOCK.pierOut, cp.out); // from the beam's face
  solid(P, slab, cp.y0, cp.y1, PIER);
  for (const s of [m - 1.0, m + 1.0]) {
    const [lx, lz] = E.p(s, 1.4);
    blob(P, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), lx, cp.y0 - 0.015, lz, '#fbf6e8');
  }
  ranged.push({ polygon: slab, minH: cp.y0, h: cp.y1 });
  for (const s of [s0 + en.columns.inset, s1 - en.columns.inset]) {
    const [cx, cz] = E.p(s, en.columns.o);
    const h = cp.y0 - en.landing.h;
    blob(P, new THREE.CylinderGeometry(en.columns.r, en.columns.r, h, 16), cx, en.landing.h + h / 2, cz, '#e2dfd9');
    colliders.push(circleRing(cx, cz, en.columns.r + 0.03, 10));
  }
  for (const [s, o] of en.palms) palm(P, ...E.p(s, o), 9.2 + rand() * 1.2, rand, colliders);
  for (const [s, o] of en.pots) potPlant(P, E.p(s, o), 'areca', rand, colliders);
}

// The hall's door: landing, canopy, a light.
function hallDoorDetails(B, b, floors, ranged) {
  const { F, m } = hallDoorBay(b.polygon);
  const P = bucket(B, 'parts'), cp = SAC.hallDoor.canopy;
  const land = F.q(m - 1.7, m + 1.7, -0.2, 1.3);
  solid(P, land, 0, 0.145, '#9a958d');
  cap(P, land, 0.15, true, rgb('#7f7b76'));
  floors.push({ polygon: land, y: 0.15 });
  const slab = F.q(m - 1.9, m + 1.9, 0, cp.out);
  solid(P, slab, cp.y0, cp.y1, PIER);
  const [lx, lz] = F.p(m, 0.8);
  blob(P, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), lx, cp.y0 - 0.015, lz, '#fbf6e8');
  ranged.push({ polygon: slab, minH: cp.y0, h: cp.y1 });
}

// Roof plant: a stair room on the main block, black water tanks, AC units, round ventilators
// on the hall.
function roofPlant(B, b, rand) {
  const key = b.styled.key, st = styleOf(key);
  const P = bucket(B, 'parts');
  const { ring, edges } = outline(b.polygon);
  const spots = roofSpots(offsetRing(ring, edges, -0.6), 2.2, 7, key === 'main' ? 5 : 4);
  const box = (x, z, hw, hd, y0, y1, hex) => solid(P, [[x - hw, z - hd], [x + hw, z - hd], [x + hw, z + hd], [x - hw, z + hd]], y0, y1, hex);
  const y = st.roof;
  spots.forEach((s, i) => {
    if (key === 'main' && i === 0) { // stair room with a door, a tank on it
      box(s.x, s.z, 1.6, 1.5, y, y + 2.7, '#e3d2c7');
      box(s.x, s.z, 1.75, 1.65, y + 2.7, y + 2.85, '#d9cdc3');
      cquad(P, [s.x - 0.45, s.z - 1.505], [s.x + 0.45, s.z - 1.505], 0, -1, y, y + 2.1, rgb('#5a4636'));
      blob(P, new THREE.CylinderGeometry(0.6, 0.64, 1.25, 16), s.x + 0.6, y + 2.85 + 0.62, s.z, '#252729', 0.02, rand);
    } else if (i % 2 === 1) { // tanks on a stand
      box(s.x, s.z, 1.1, 0.65, y, y + 0.5, '#8d8a85');
      for (const dx of [-0.55, 0.55]) blob(P, new THREE.CylinderGeometry(0.52, 0.56, 1.2, 16), s.x + dx, y + 1.1, s.z, '#252729', 0.02, rand);
    } else if (key === 'hall') { // round ventilators
      for (const dx of [-1.2, 0, 1.2]) {
        blob(P, new THREE.CylinderGeometry(0.16, 0.16, 0.4, 10), s.x + dx, y + 0.2, s.z, '#b9bcbe');
        blob(P, new THREE.SphereGeometry(0.32, 12, 8), s.x + dx, y + 0.55, s.z, '#c9cccd', 0.06, rand);
      }
    } else { // AC units
      for (let k = 0; k < 3; k++) {
        const x = s.x - 1.1 + k * 1.1;
        box(x, s.z, 0.42, 0.3, y, y + 0.62, '#d9d7d1');
        blob(P, new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), x, y + 0.64, s.z, '#55595c');
      }
    }
  });
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(7411);
  const main = list.find((b) => b.styled.key === 'main');
  const hall = list.find((b) => b.styled.key === 'hall');
  if (main) {
    frontDetails(B, main, rand, colliders);
    entranceDetails(B, main, rand, colliders, floors, ranged);
    const pave = sacPaving(main.polygon, hall?.polygon);
    const T = bucket(B, 'paving');
    for (const ring of pave) cap(T, ring, 0.09, true, null, 2.4);
    // Trees stay off the paving, the view of the photo's wall from the lawn and the forecourt
    const F = frontFrame(main.polygon);
    const { E } = entranceBay(main.polygon);
    avoid.push(...pave, F.q(-2, F.len + 3, 0, 24), E.q(-3, E.len, 0, 15));
  }
  if (hall) hallDoorDetails(B, hall, floors, ranged);
  for (const b of list) roofPlant(B, b, rand);
  const meshes = meshesOf(B, materials(), null, 'sac-details');
  for (const m of meshes) scene.add(m);
  console.log(`SAC: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const sac = { shell, details };
