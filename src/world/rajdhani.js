// Rajdhani (Rajdhani Chatkare Food), the open food court on IIT Delhi Main Road at Boys Hostel
// Road, from the owner's photo `images (29).jpeg` (12 Dec 2026); layout, places and guesses in
// rajdhaniLayout.js.
// - Shell (pickable, campus.js): the flat steel roof (grey sheet on top, a dark fascia band round
//   the edge, a ribbed light ceiling under it, dark steel beams and purlins), the dark brown
//   columns, the kitchen block at the back (brick-red tile cladding, counters with recesses, a
//   white tiled wall with a steel door, doors and windows on its outer faces).
// - Details (main.js): the big lit board on the front edge ("RAJDHANI", "CHATKARE FOOD", "IIT
//   DELHI / CATERING", "MULTI CUISINE"), the side board, round down-lights in the ceiling, the
//   black iron railing on a low wall with white gate pillars, the lattice screen, black tables
//   and chairs, the counters' lit boards, food trays and rails, the billing counter with a menu
//   board, a wash basin, the tiled floor, red brick pavers, a menu stand, dustbins, the big tree
//   at the corner, a lamp post, roof plant (exhaust ducts, a tank, AC units).
// The photo was taken at night; the game has daylight, so the boards and lights glow a little
// on their own (emissive textures) and stay readable.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial } from './facades.js';
import { bucket, tri, solid, blob, vquad, cap, rgb, snapshot, own, meshesOf, rod, thinBox, circleRing } from './hostelKit.js';
import {
  RAJ, p, q, FRONT, BACK, EAST, WEST, kitchenBox, kitchenRing, seatingFloor, paverRing, fenceLines,
  rajdhaniPolygon,
} from './rajdhaniLayout.js';

const BRICK_TILE = 2.0, WHITE_TILE = 1.2, FLOOR_TILE = 1.2, PAVER_TILE = 1.2;
const COLUMN = '#4a3027', BEAM = '#3a2a24', FASCIA = '#242424', BLACK = '#1c1c1c';

// ---------- Textures ----------
// Thin brick tiles (the brick-red cladding at the back of the photo).
function brickTexture() {
  const W = 512, H = 512, px = W / BRICK_TILE;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7101);
  g.fillStyle = '#c9bca9';
  g.fillRect(0, 0, W, H);
  const bw = 0.24 * px, bh = 0.07 * px, j = 3;
  for (let row = 0, y = 0; y < H; row++, y += bh) {
    for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw) {
      const t = (rand() - 0.5) * 34, w = rand() * 18;
      g.fillStyle = `rgb(${150 + t + w},${70 + t * 0.6},${48 + t * 0.4})`;
      g.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
      g.fillStyle = 'rgba(255,230,210,0.07)';
      g.fillRect(x + j / 2, y + j / 2, bw - j, 2);
    }
  }
  grain(g, rand, W, H, 9000, 0.08);
  return toTexture(c, true);
}

// White glazed wall tiles, 0.3 m.
function whiteTileTexture() {
  const W = 256, H = 256, n = 4, s = W / n;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7103);
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const t = 236 + Math.round((rand() - 0.5) * 8);
    g.fillStyle = `rgb(${t},${t},${t - 3})`;
    g.fillRect(i * s, k * s, s, s);
  }
  g.fillStyle = '#c4c3bd';
  for (let k = 0; k <= n; k++) {
    g.fillRect(k * s - 1, 0, 2, H);
    g.fillRect(0, k * s - 1, W, 2);
  }
  grain(g, rand, W, H, 1200, 0.03);
  return toTexture(c, true);
}

// Light vitrified floor tiles, 0.6 m, faint marbling.
function floorTexture() {
  const W = 256, H = 256, n = 2, s = W / n;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7105);
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const t = (rand() - 0.5) * 12;
    g.fillStyle = `rgb(${206 + t},${200 + t},${189 + t})`;
    g.fillRect(i * s, k * s, s, s);
    for (let v = 0; v < 6; v++) {
      g.strokeStyle = `rgba(150,140,125,${0.05 + rand() * 0.06})`;
      g.lineWidth = 1 + rand() * 2;
      g.beginPath();
      g.moveTo(i * s + rand() * s, k * s);
      g.bezierCurveTo(i * s + rand() * s, k * s + s / 3, i * s + rand() * s, k * s + (2 * s) / 3, i * s + rand() * s, k * s + s);
      g.stroke();
    }
  }
  g.fillStyle = '#8e877b';
  for (let k = 0; k <= n; k++) {
    g.fillRect(k * s - 1, 0, 2, H);
    g.fillRect(0, k * s - 1, W, 2);
  }
  grain(g, rand, W, H, 2500, 0.04);
  return toTexture(c, true);
}

// Red brick pavers in a basket weave (photo, foreground).
function paverTexture() {
  const W = 256, H = 256, cells = 6, cs = W / cells;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7107);
  g.fillStyle = '#6c4a3c';
  g.fillRect(0, 0, W, H);
  const brick = (x, y, w, h) => {
    const t = (rand() - 0.5) * 30, grey = rand() < 0.15 ? 25 : 0;
    g.fillStyle = `rgb(${158 + t - grey},${82 + t * 0.5 + grey * 0.6},${62 + t * 0.4 + grey})`;
    g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
  };
  for (let i = 0; i < cells; i++) for (let k = 0; k < cells; k++) {
    const x = i * cs, y = k * cs;
    if ((i + k) % 2) { brick(x, y, cs, cs / 2); brick(x, y + cs / 2, cs, cs / 2); }
    else { brick(x, y, cs / 2, cs); brick(x + cs / 2, y, cs / 2, cs); }
  }
  grain(g, rand, W, H, 4000, 0.1);
  return toTexture(c, true);
}

// Ribbed metal sheet: u across the ribs (m / tile). Light under the roof, grey on top.
function sheetTexture(seed, base) {
  const W = 256, H = 32;
  const { c, g } = makeCanvas(W, H);
  for (let x = 0; x < W; x++) {
    const r = Math.sin((x / W) * Math.PI * 2 * 10);
    const t = base + 18 * r + (r > 0.92 ? 14 : 0);
    g.fillStyle = `rgb(${t},${t + 1},${t + 3})`;
    g.fillRect(x, 0, 1, H);
  }
  grain(g, random(seed), W, H, 400, 0.05);
  return toTexture(c, true);
}

// Brushed steel (counter fronts).
function steelTexture() {
  const W = 256, H = 128;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7111);
  g.fillStyle = '#b9bdc0';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,60,60,0.08)';
    g.fillRect(0, rand() * H, W, 1);
  }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(0, H * 0.18, W, 3);
  return toTexture(c, true);
}

// Black iron railing (photo): bars, a middle rail, crossed bars in the lower part. One copy is
// 1 m wide; v = 0..1 over the railing's height. Transparent between the bars.
function railTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = g.fillStyle = '#151515';
  const mid = H * 0.62; // middle rail (canvas y: top = 0)
  g.fillRect(0, mid - 4, W, 8);
  g.fillRect(0, H - 8, W, 8);
  g.fillRect(0, 0, W, 6);
  const n = 9;
  for (let k = 0; k < n; k++) g.fillRect((k * W) / n - 3, 0, 6, mid);
  g.lineWidth = 5;
  for (let k = 0; k < 4; k++) { // crossed bars below the middle rail
    const x0 = (k * W) / 4, x1 = x0 + W / 4;
    g.beginPath();
    g.moveTo(x0, mid); g.lineTo(x1, H - 6);
    g.moveTo(x1, mid); g.lineTo(x0, H - 6);
    g.stroke();
    g.beginPath();
    g.arc((x0 + x1) / 2, (mid + H) / 2, 10, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = toTexture(c, true);
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Brown wooden lattice with diamond holes (photo, left), 0.6 m a copy.
function latticeTexture() {
  const W = 128, H = 128;
  const { c, g } = makeCanvas(W, H);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#6a4a30';
  g.lineWidth = 11;
  for (let k = -2; k <= 2; k++) {
    g.beginPath(); g.moveTo(k * W / 2, 0); g.lineTo(k * W / 2 + W, H); g.stroke();
    g.beginPath(); g.moveTo(k * W / 2 + W, 0); g.lineTo(k * W / 2, H); g.stroke();
  }
  g.strokeStyle = 'rgba(40,25,15,0.5)';
  g.lineWidth = 2;
  for (let k = -2; k <= 2; k++) {
    g.beginPath(); g.moveTo(k * W / 2 + 5, 0); g.lineTo(k * W / 2 + W + 5, H); g.stroke();
  }
  return toTexture(c, true);
}

// Text that shrinks to fit a width (left aligned at x, or centred when centre is true).
function fitText(g, text, x, y, maxW, centre = false) {
  const w = g.measureText(text).width;
  const k = Math.min(1, maxW / w);
  g.save();
  g.translate(centre ? x - (w * k) / 2 : x, y);
  g.scale(k, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

const SERIF = '"Times New Roman", Georgia, "Bodoni 72", serif';
const SANS = '"Helvetica Neue", Arial, sans-serif';

// Lit letters: a soft halo, then the letters.
function litText(g, text, x, y, maxW, colour, halo, centre = false) {
  g.save();
  g.fillStyle = colour;
  g.shadowColor = halo;
  g.shadowBlur = 18;
  fitText(g, text, x, y, maxW, centre);
  g.shadowBlur = 0;
  fitText(g, text, x, y, maxW, centre);
  g.restore();
}

function darkBoard(g, W, H) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#1b1b1b');
  gr.addColorStop(1, '#0e0e0e');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#3a3a3a';
  g.lineWidth = 6;
  g.strokeRect(3, 3, W - 6, H - 6);
}

// The big board (photo): "RAJDHANI" in big white serif capitals; "CHATKARE FOOD" under it;
// "IIT DELHI" over "CATERING" on the right; "MULTI CUISINE" in pink at the bottom left.
function boardTexture() {
  const { s0, s1, y0, y1 } = RAJ.board;
  const W = 2048, H = Math.round((W * (y1 - y0)) / (s1 - s0));
  const { c, g } = makeCanvas(W, H);
  darkBoard(g, W, H);
  g.textBaseline = 'alphabetic';
  g.letterSpacing = '18px';
  g.font = `700 ${Math.round(H * 0.56)}px ${SERIF}`;
  litText(g, 'RAJDHANI', W * 0.045, H * 0.6, W * 0.91, '#fffaf0', 'rgba(255,236,200,0.9)');
  g.letterSpacing = '4px';
  g.font = `700 ${Math.round(H * 0.15)}px ${SANS}`;
  litText(g, 'CHATKARE FOOD', W * 0.27, H * 0.76, W * 0.3, '#fff6ea', 'rgba(255,230,200,0.8)');
  litText(g, 'IIT DELHI', W * 0.635, H * 0.73, W * 0.3, '#fff6ea', 'rgba(255,230,200,0.8)');
  litText(g, 'CATERING', W * 0.635, H * 0.91, W * 0.3, '#fff6ea', 'rgba(255,230,200,0.8)');
  g.font = `700 ${Math.round(H * 0.13)}px ${SANS}`;
  litText(g, 'MULTI CUISINE', W * 0.025, H * 0.93, W * 0.24, '#ff5cb4', 'rgba(255,80,170,0.9)');
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The side board (photo, right): "RAJDHANI" in white, a red line under it.
function sideBoardTexture() {
  const { d0, d1, y0, y1 } = RAJ.sideBoard;
  const W = 1536, H = Math.round((W * (y1 - y0)) / (d1 - d0));
  const { c, g } = makeCanvas(W, H);
  darkBoard(g, W, H);
  g.textBaseline = 'alphabetic';
  g.letterSpacing = '14px';
  g.font = `700 ${Math.round(H * 0.5)}px ${SERIF}`;
  litText(g, 'RAJDHANI', W / 2, H * 0.56, W * 0.9, '#fffaf0', 'rgba(255,236,200,0.9)', true);
  g.letterSpacing = '6px';
  g.font = `800 ${Math.round(H * 0.2)}px ${SANS}`;
  litText(g, 'CHATKARE FOOD', W / 2, H * 0.86, W * 0.8, '#ff3a30', 'rgba(255,40,30,0.9)', true);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Lit boards over the counters, one row each (the photo's are white with dark letters; the
// names are guesses): white face, a coloured band at the left, the name in dark red.
const ROWS = RAJ.stalls.filter((st) => st.name);
function stallBoardsTexture() {
  const W = 1024, H = 1024, rh = H / ROWS.length;
  const { c, g } = makeCanvas(W, H);
  ROWS.forEach((st, k) => {
    const y = k * rh;
    const gr = g.createLinearGradient(0, y, 0, y + rh);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, '#ecebe6');
    g.fillStyle = gr;
    g.fillRect(0, y, W, rh);
    g.fillStyle = st.accent || '#b8322a';
    g.fillRect(0, y, W * 0.06, rh);
    g.fillRect(0, y + rh - 14, W, 14);
    g.fillStyle = '#2a1a16';
    g.textBaseline = 'middle';
    g.letterSpacing = '6px';
    g.font = `800 ${Math.round(rh * 0.5)}px ${SANS}`;
    fitText(g, st.name, W * 0.53, y + rh * 0.47, W * 0.82, true);
    g.letterSpacing = '0px';
  });
  return toTexture(c);
}

// Inside a counter's opening: white tiles, a steel shelf with pots, steel containers, a hob with
// a hood, a menu board with lines too small to read, warm light from the top.
function stallInsideTexture() {
  const W = 1024, H = 372;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7121);
  g.fillStyle = '#e9e7e1';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c8c5bd';
  for (let x = 0; x < W; x += 34) g.fillRect(x, 0, 2, H);
  for (let y = 0; y < H; y += 34) g.fillRect(0, y, W, 2);
  for (let k = 0; k < 4; k++) { // a bay every quarter: shelf, pots, containers, a hood or a menu
    const x0 = (k * W) / 4;
    g.fillStyle = '#9da2a6'; // shelf
    g.fillRect(x0 + 18, H * 0.33, W / 4 - 36, 8);
    for (let i = 0; i < 4; i++) { // pots on it
      const px = x0 + 34 + i * 52, pw = 34 + rand() * 12;
      g.fillStyle = ['#b7bbbe', '#8f9497', '#c7a46a'][Math.floor(rand() * 3)];
      g.fillRect(px, H * 0.33 - 30 - rand() * 10, pw, 34);
    }
    if (k % 2 === 0) { // menu board
      g.fillStyle = '#20301f';
      g.fillRect(x0 + 40, H * 0.04, W / 4 - 80, H * 0.24);
      g.fillStyle = 'rgba(240,235,200,0.55)';
      for (let l = 0; l < 6; l++) g.fillRect(x0 + 56, H * 0.07 + l * 13, (W / 4 - 120) * (0.5 + rand() * 0.5), 5);
    } else { // hood
      g.fillStyle = '#a9aeb1';
      g.beginPath();
      g.moveTo(x0 + 50, H * 0.28); g.lineTo(x0 + W / 4 - 50, H * 0.28);
      g.lineTo(x0 + W / 4 - 90, H * 0.05); g.lineTo(x0 + 90, H * 0.05);
      g.fill();
    }
    g.fillStyle = '#c9cdd0'; // steel back counter with containers
    g.fillRect(x0 + 10, H * 0.62, W / 4 - 20, H * 0.38);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#e2e4e5';
      g.fillRect(x0 + 24 + i * 76, H * 0.55, 62, 28);
      g.fillStyle = ['#d4762a', '#e9c24a', '#a63a22', '#5c8a32', '#f1e6c8'][Math.floor(rand() * 5)];
      g.fillRect(x0 + 28 + i * 76, H * 0.55 + 2, 54, 8);
    }
    if (k % 2) { // a hob with a black pan
      g.fillStyle = '#2a2a2a';
      g.beginPath(); g.ellipse(x0 + W / 8, H * 0.6, 56, 12, 0, 0, Math.PI * 2); g.fill();
    }
  }
  const warm = g.createLinearGradient(0, 0, 0, H); // warm light from above
  warm.addColorStop(0, 'rgba(255,225,170,0.28)');
  warm.addColorStop(1, 'rgba(255,225,170,0)');
  g.fillStyle = warm;
  g.fillRect(0, 0, W, H);
  grain(g, rand, W, H, 3000, 0.04);
  return toTexture(c);
}

// The menu board over the billing counter, and the menu stand outside: a dark board, "MENU",
// rows of lines too small to read, prices in yellow.
function menuTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7123);
  g.fillStyle = '#151515';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c9a23a';
  g.lineWidth = 8;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = '#ffd34a';
  g.textBaseline = 'middle';
  g.font = `800 64px ${SANS}`;
  fitText(g, 'MENU', W / 2, 60, W * 0.6, true);
  for (let col = 0; col < 2; col++) {
    for (let l = 0; l < 11; l++) {
      const x = 34 + col * (W / 2), y = 118 + l * 34;
      g.fillStyle = 'rgba(245,240,225,0.75)';
      g.fillRect(x, y, (W / 2 - 110) * (0.45 + rand() * 0.5), 9);
      g.fillStyle = 'rgba(255,211,74,0.85)';
      g.fillRect(x + W / 2 - 96, y, 34, 9);
    }
  }
  return toTexture(c);
}

let mats = null;
function materials() {
  if (mats) return mats;
  const cut = { alphaTest: 0.5, side: THREE.DoubleSide };
  mats = {
    brick: texMaterial(brickTexture()),
    whiteTile: texMaterial(whiteTileTexture(), 0.35),
    floor: texMaterial(floorTexture(), 0.35),
    pavers: texMaterial(paverTexture(), 0.3),
    ceil: texMaterial(sheetTexture(7113, 210), 0.45),
    roofSheet: texMaterial(sheetTexture(7115, 150), 0.25),
    steel: texMaterial(steelTexture(), 0.35),
    rail: texMaterial(railTexture(), 0.2, cut),
    lattice: texMaterial(latticeTexture(), 0.3, cut),
    board: texMaterial(boardTexture(), 0.95),
    side: texMaterial(sideBoardTexture(), 0.95),
    stalls: texMaterial(stallBoardsTexture(), 0.85),
    stallIn: texMaterial(stallInsideTexture(), 0.55),
    menu: texMaterial(menuTexture(), 0.6),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff3d8 }),
  };
  return mats;
}

// ---------- Small geometry helpers ----------
const at = (pt, y) => [pt[0], y, pt[1]];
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

// Flat quad over a frame rectangle at height y, uv in frame metres / tile.
function hq(bk, s0, s1, d0, d1, y, up, tile) {
  tquad(bk, at(p(s0, d0), y), at(p(s1, d0), y), at(p(s1, d1), y), at(p(s0, d1), y), [0, up ? 1 : -1, 0],
    [s0 / tile, d0 / tile], [s1 / tile, d0 / tile], [s1 / tile, d1 / tile], [s0 / tile, d1 / tile]);
}

// Upright quad from a to b facing n ([x, z]), with uvs in world metres / tile so walls tile on
// without seams; u runs left to right as seen from outside.
const uAt = (pt, n) => pt[0] * n[1] - pt[1] * n[0];
function wq(bk, a, b, n, y0, y1, tile) {
  const ua = uAt(a, n) / tile, ub = uAt(b, n) / tile;
  vquad(bk, a, b, n[0], n[1], y0, y1, Math.min(ua, ub), Math.max(ua, ub), y0 / tile, y1 / tile);
}
const cq = (P, a, b, n, y0, y1, hex) => pquad(P, at(a, y0), at(b, y0), at(b, y1), at(a, y1), [n[0], 0, n[1]], hex);

// A wall on the frame line from a to b (both [s, d]) facing n, from y0 to y1, with rectangular
// openings ({ s0, s1, y0, y1 } in s along it, for walls along s) left out.
function wallAlongS(bk, d, sA, sB, n, y0, y1, openings, tile) {
  const ys = [...new Set([y0, y1, ...openings.flatMap((o) => [o.y0, o.y1])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const ya = ys[i], yb = ys[i + 1];
    const cover = openings.filter((o) => o.y0 <= ya + 1e-6 && o.y1 >= yb - 1e-6).sort((a, b) => a.s0 - b.s0);
    let s = sA;
    for (const o of cover) {
      if (o.s0 > s + 1e-3) wq(bk, p(s, d), p(o.s0, d), n, ya, yb, tile);
      s = Math.max(s, o.s1);
    }
    if (sB > s + 1e-3) wq(bk, p(s, d), p(sB, d), n, ya, yb, tile);
  }
}

// ---------- Shell (pickable) ----------
// Roof: grey sheet on top, the dark fascia band with a light top edge, a ribbed ceiling, steel
// beams and purlins under it.
function roofShell(B) {
  const { roof: r, ceiling, beamBottom, roofTop, fascia, columns, back } = RAJ;
  const P = bucket(B, 'parts');
  hq(bucket(B, 'roofSheet'), r.s0, r.s1, r.d0, r.d1, roofTop, true, 2.0);
  hq(bucket(B, 'ceil'), r.s0, r.s1, r.d0, r.d1, ceiling, false, 2.0);
  const ring = rajdhaniPolygon(); // corners: (s0,d0) (s1,d0) (s1,d1) (s0,d1)
  const normals = [FRONT, WEST, BACK, EAST];
  const inner = q(r.s0 + 0.08, r.s1 - 0.08, r.d0 + 0.08, r.d1 - 0.08);
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4], n = normals[i];
    cq(P, a, b, n, fascia[0], fascia[1], FASCIA);
    const o = (pt) => [pt[0] + n[0] * 0.006, pt[1] + n[1] * 0.006];
    cq(P, o(a), o(b), n, fascia[1] - 0.06, fascia[1], '#d4d4d0'); // gutter edge (photo: a light line)
    const ia = inner[i], ib = inner[(i + 1) % 4];
    cq(P, ia, ib, [-n[0], -n[1]], fascia[0], ceiling, '#303030'); // inside of the band, below the ceiling
    cq(P, ia, ib, [-n[0], -n[1]], roofTop, fascia[1], '#4a4a4a'); // upstand above the roof
  }
  // fascia's bottom and top edges
  const strip = (y, up) => {
    for (let i = 0; i < 4; i++) {
      const a = ring[i], b = ring[(i + 1) % 4], ia = inner[i], ib = inner[(i + 1) % 4];
      pquad(P, at(a, y), at(b, y), at(ib, y), at(ia, y), [0, up ? 1 : -1, 0], up ? '#9a9a96' : '#2a2a2a');
    }
  };
  strip(fascia[0], false);
  strip(fascia[1], true);
  // main beams over each column line (along d), cross beams over the column rows (along s)
  for (const s of columns.s) solid(P, q(s - 0.11, s + 0.11, r.d0 + 0.08, back), beamBottom, ceiling, BEAM);
  for (const d of columns.d) solid(P, q(r.s0 + 0.08, r.s1 - 0.08, d - 0.11, d + 0.11), beamBottom, ceiling, BEAM);
  // purlins every 1.2 m or so between them
  for (let d = r.d0 + 0.65; d < back - 0.3; d += 1.18) {
    if (columns.d.some((cd) => Math.abs(cd - d) < 0.4)) continue;
    solid(P, q(r.s0 + 0.08, r.s1 - 0.08, d - 0.035, d + 0.035), ceiling - 0.12, ceiling, '#4b4642');
  }
}

// Columns: dark brown steel on base plates.
function columnsShell(B) {
  const P = bucket(B, 'parts');
  const { columns: c, plinth, beamBottom } = RAJ;
  const h = c.size / 2;
  for (const s of c.s) for (const d of c.d) {
    solid(P, q(s - h, s + h, d - h, d + h), plinth.h, beamBottom, COLUMN);
    solid(P, q(s - 0.22, s + 0.22, d - 0.22, d + 0.22), plinth.h, plinth.h + 0.03, '#6b6b68');
    solid(P, q(s - h - 0.03, s + h + 0.03, d - h - 0.03, d + h + 0.03), beamBottom - 0.18, beamBottom, '#3a2620'); // head plate
  }
}

// Kitchen block: brick-red tiles outside; on the seating side the counters' openings (recesses
// with the inside picture), the billing window, the white tiled part with the steel door.
function kitchenShell(B) {
  const K = kitchenBox(), { ceiling, stalls } = RAJ;
  const BR = bucket(B, 'brick'), P = bucket(B, 'parts');
  const grey = '#7f7c77';
  // outer faces (east, back, west), a grey plinth band
  const back = [{ s0: 9.0, s1: 10.1, y0: 1.6, y1: 2.4 }, { s0: 13.6, s1: 14.7, y0: 1.6, y1: 2.4 }, { s0: 22.0, s1: 23.1, y0: 0, y1: 2.2 }];
  wallAlongS(BR, K.d1, K.s0, K.s1, BACK, 0.3, ceiling, back, BRICK_TILE);
  cq(P, p(K.s0, K.d1), p(back[2].s0, K.d1), BACK, 0, 0.3, grey);
  cq(P, p(back[2].s1, K.d1), p(K.s1, K.d1), BACK, 0, 0.3, grey);
  for (const o of back) {
    const door = o.y0 === 0;
    cq(P, p(o.s0, K.d1 - 0.06), p(o.s1, K.d1 - 0.06), BACK, Math.max(o.y0, 0), o.y1, door ? '#5c6064' : '#2b3036');
    cq(P, p(o.s0, K.d1 - 0.06), p(o.s0, K.d1), WEST, o.y0, o.y1, '#8a5a48');
    cq(P, p(o.s1, K.d1 - 0.06), p(o.s1, K.d1), EAST, o.y0, o.y1, '#8a5a48');
    pquad(P, at(p(o.s0, K.d1 - 0.06), o.y1), at(p(o.s1, K.d1 - 0.06), o.y1), at(p(o.s1, K.d1), o.y1), at(p(o.s0, K.d1), o.y1), [0, -1, 0], '#8a5a48');
    if (!door) for (let k = 1; k < 6; k++) { // window grill
      const s = o.s0 + ((o.s1 - o.s0) * k) / 6;
      solid(P, q(s - 0.012, s + 0.012, K.d1 - 0.03, K.d1 + 0.02), o.y0, o.y1, '#2e2e2e');
    }
  }
  // exhaust fan in the back wall
  const [fx, fz] = p(18.2, K.d1 + 0.02);
  const fan = new THREE.CylinderGeometry(0.34, 0.34, 0.04, 18);
  fan.rotateX(Math.PI / 2);
  fan.rotateY(Math.atan2(BACK[0], BACK[1]));
  blob(P, fan, fx, 3.2, fz, '#3b3f42');
  for (const [s0, s1, n, wins] of [[K.d0, K.d1, EAST, [{ s0: 16.6, s1: 17.6, y0: 1.6, y1: 2.4 }]], [K.d0, K.d1, WEST, [{ s0: 17.0, s1: 18.0, y0: 0, y1: 2.2 }]]]) {
    const s = n === EAST ? K.s0 : K.s1;
    // walls along d: drawn in pieces round the opening
    const o = wins[0];
    const piece = (d0, d1, y0, y1) => wq(BR, p(s, d0), p(s, d1), n, y0, y1, BRICK_TILE);
    piece(s0, o.s0, 0.3, ceiling);
    piece(o.s1, s1, 0.3, ceiling);
    piece(o.s0, o.s1, o.y1, ceiling);
    if (o.y0 > 0.3) piece(o.s0, o.s1, 0.3, o.y0);
    if (o.y0 > 0) cq(P, p(s, s0), p(s, s1), n, 0, 0.3, grey);
    else {
      cq(P, p(s, s0), p(s, o.s0), n, 0, 0.3, grey);
      cq(P, p(s, o.s1), p(s, s1), n, 0, 0.3, grey);
    }
    const inset = n === EAST ? 0.06 : -0.06;
    cq(P, p(s + inset, o.s0), p(s + inset, o.s1), n, Math.max(o.y0, 0), o.y1, o.y0 === 0 ? '#5c6064' : '#2b3036');
  }
  // the seating side
  const front = K.d0, n = FRONT;
  const holes = [];
  for (const st of stalls) {
    if (st.kind === 'stall') holes.push({ s0: st.s0 + 0.2, s1: st.s1 - 0.2, y0: 1.0, y1: 2.45 });
    else if (st.kind === 'billing') holes.push({ s0: st.s0 + 0.25, s1: st.s1 - 0.25, y0: 1.0, y1: 2.2 });
    else if (st.kind === 'door') holes.push({ s0: st.s0, s1: st.s1, y0: 0, y1: 3.3, tile: true });
  }
  wallAlongS(BR, front, K.s0, K.s1, n, 0, ceiling, holes, BRICK_TILE);
  const WT = bucket(B, 'whiteTile'), IN = bucket(B, 'stallIn');
  holes.forEach((o, k) => {
    if (o.tile) {
      wq(WT, p(o.s0, front), p(o.s1, front), n, 0, o.y1, WHITE_TILE);
      return;
    }
    const dIn = front + 0.75;
    const w = o.s1 - o.s0;
    vquad(IN, p(o.s0, dIn), p(o.s1, dIn), n[0], n[1], o.y0, o.y1, k * 0.21, k * 0.21 + w / 4, 0, (o.y1 - o.y0) / 1.45);
    cq(P, p(o.s0, front), p(o.s0, dIn), WEST, o.y0, o.y1, '#e4e2dc');
    cq(P, p(o.s1, front), p(o.s1, dIn), EAST, o.y0, o.y1, '#e4e2dc');
    pquad(P, at(p(o.s0, front), o.y1), at(p(o.s1, front), o.y1), at(p(o.s1, dIn), o.y1), at(p(o.s0, dIn), o.y1), [0, -1, 0], '#f2efe6');
  });
  // the kitchen's top under the roof sheet (not seen; closes the box for Option+click)
  const yk = ceiling - 0.01;
  pquad(P, at(p(K.s0, K.d0), yk), at(p(K.s1, K.d0), yk), at(p(K.s1, K.d1), yk), at(p(K.s0, K.d1), yk), [0, -1, 0], '#cfcac0');
}

function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    roofShell(B);
    columnsShell(B);
    kitchenShell(B);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'rajdhani');
}

// ---------- Details ----------
// A label on an upright face with outward normal n ([x, z]), between a and b, reading left to
// right as seen from outside (uv rectangle given).
function sign(bk, a, b, n, y0, y1, [u0, v0, u1, v1]) {
  vquad(bk, a, b, n[0], n[1], y0, y1, u0, u1, v0, v1);
}

// The big board on the front edge and the side board on the east edge (photo).
function boards(B, ranged) {
  const P = bucket(B, 'parts');
  const { board: bd, sideBoard: sb, roof: r } = RAJ;
  const d = r.d0 - 0.06;
  solid(P, q(bd.s0, bd.s1, d, r.d0 + 0.1), bd.y0, bd.y1, '#151515');
  sign(bucket(B, 'board'), p(bd.s0, d - 0.004), p(bd.s1, d - 0.004), FRONT, bd.y0, bd.y1, [0, 0, 1, 1]);
  ranged.push({ polygon: q(bd.s0, bd.s1, d, r.d0 + 0.1), minH: bd.y0, h: bd.y1 });
  const s = r.s0 - 0.06;
  solid(P, q(s, r.s0 + 0.1, sb.d0, sb.d1), sb.y0, sb.y1, '#151515');
  sign(bucket(B, 'side'), p(s - 0.004, sb.d0), p(s - 0.004, sb.d1), EAST, sb.y0, sb.y1, [0, 0, 1, 1]);
  ranged.push({ polygon: q(s, r.s0 + 0.1, sb.d0, sb.d1), minH: sb.y0, h: sb.y1 });
  // brackets tying the boards to the beams
  for (const ss of [bd.s0 + 0.6, (bd.s0 + bd.s1) / 2, bd.s1 - 0.6]) rod(P, at(p(ss, r.d0 + 0.1), bd.y1 - 0.2), at(p(ss, RAJ.columns.d[0]), RAJ.beamBottom + 0.1), 0.03, '#2a2a2a');
}

// Round down-lights in the ceiling between the beams (photo: many bright spots).
function downLights(B) {
  const L = bucket(B, 'lamp'), P = bucket(B, 'parts');
  const { roof: r, ceiling, columns, back } = RAJ;
  const y = ceiling - 0.13;
  for (let s = r.s0 + 1.1; s < r.s1 - 0.6; s += 1.86) {
    if (columns.s.some((cs) => Math.abs(cs - s) < 0.35)) continue;
    for (let d = r.d0 + 1.24; d < back - 0.4; d += 1.18) { // between the purlins
      if (columns.d.some((cd) => Math.abs(cd - d) < 0.3)) continue;
      const [x, z] = p(s, d);
      cap(P, circleRing(x, z, 0.17, 10), y + 0.005, false, rgb('#bdbdb8'));
      cap(L, circleRing(x, z, 0.12, 10), y, false, null, 1);
    }
  }
}

// Floor: light tiles on the raised plinth, its grey edge; the pavers outside.
function floors(B, out) {
  const { plinth: pl } = RAJ;
  const K = kitchenBox();
  const fr = seatingFloor();
  hq(bucket(B, 'floor'), pl.s0, pl.s1, pl.d0, K.d0 - RAJ.counterOut, pl.h, true, FLOOR_TILE);
  const P = bucket(B, 'parts');
  cq(P, p(pl.s0, pl.d0), p(pl.s1, pl.d0), FRONT, 0, pl.h, '#77746f');
  cq(P, p(pl.s0, pl.d0), p(pl.s0, K.d0), EAST, 0, pl.h, '#77746f');
  cq(P, p(pl.s1, pl.d0), p(pl.s1, K.d0), WEST, 0, pl.h, '#77746f');
  out.push({ polygon: fr, y: pl.h });
  cap(bucket(B, 'pavers'), paverRing(), 0.09, true, null, PAVER_TILE);
}

// Black iron railing on a low grey wall (photo), posts every 2 m or less, white gate pillars.
// They block the player only up to their own height (ranged), so the camera looks over them.
function railing(B, ranged) {
  const P = bucket(B, 'parts'), R = bucket(B, 'rail');
  const { kerbTop: k0, railTop: k1 } = RAJ;
  for (const line of fenceLines()) {
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      solid(P, thinBox(a, b, 0.11), 0, k0, '#6d6b67');
      solid(P, thinBox(a, b, 0.13), k0 - 0.03, k0, '#8b8984');
      vquad(R, a, b, n[0], n[1], k0, k1 - 0.03, 0, len, 0, 1);
      solid(P, thinBox(a, b, 0.025), k1 - 0.04, k1, '#141414');
      const posts = Math.max(1, Math.ceil(len / 2));
      for (let j = 0; j <= posts; j++) {
        const t = j / posts, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        solid(P, circleRing(x, z, 0.035, 4), k0, k1 + 0.05, '#141414');
        blob(P, new THREE.SphereGeometry(0.045, 6, 4), x, k1 + 0.07, z, '#141414');
      }
    }
    ranged.push({ line, minH: 0, h: k1 + 0.05 });
  }
  // white pillars either side of each gate (photo: a white pillar)
  const { plinth: pl, fence: f, gates } = RAJ;
  const s0 = pl.s0 + f, d0 = pl.d0 + f;
  const pillars = [p(gates.front[0] - 0.18, d0), p(gates.front[1] + 0.18, d0), p(s0, gates.east[0] - 0.18), p(s0, gates.east[1] + 0.18)];
  for (const [x, z] of pillars) {
    const sq = (h) => [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
    solid(P, sq(0.18), 0, 1.55, '#eeede8');
    solid(P, sq(0.22), 1.55, 1.63, '#e0dfda');
    ranged.push({ polygon: sq(0.2), minH: 0, h: 1.63 });
  }
}

// Lattice screen on the west side, behind the railing (photo, left).
function lattice(B, ranged) {
  const P = bucket(B, 'parts'), L = bucket(B, 'lattice');
  const { plinth: pl, columns } = RAJ;
  const s = pl.s1 - 0.45, d0 = columns.d[0] + 0.25, d1 = kitchenBox().d0 - RAJ.counterOut - 0.05;
  const y0 = pl.h + 0.25, y1 = 2.3;
  vquad(L, p(s, d0), p(s, d1), WEST[0], WEST[1], y0, y1, d0 / 0.6, d1 / 0.6, y0 / 0.6, y1 / 0.6);
  solid(P, q(s - 0.04, s + 0.04, d0, d1), y1, y1 + 0.08, '#5a3e28');
  solid(P, q(s - 0.04, s + 0.04, d0, d1), y0 - 0.06, y0, '#5a3e28');
  for (let d = d0; d <= d1 + 0.01; d += (d1 - d0) / 5) solid(P, q(s - 0.05, s + 0.05, d - 0.05, d + 0.05), pl.h, y1 + 0.08, '#5a3e28');
  ranged.push({ polygon: q(s - 0.08, s + 0.08, d0, d1), minH: 0, h: y1 + 0.08 });
}

// Black metal table with four chairs (photo), a steel napkin holder; one blocker for the set,
// up to the chair backs.
function tableSet(P, cs, cd, rand, ranged) {
  const y = RAJ.plinth.h;
  const box = (s0, s1, d0, d1, y0, y1, hex = BLACK) => solid(P, q(s0, s1, d0, d1), y + y0, y + y1, hex);
  box(cs - 0.4, cs + 0.4, cd - 0.4, cd + 0.4, 0.72, 0.75, '#202020');
  const [tx, tz] = p(cs, cd);
  rod(P, [tx, y + 0.04, tz], [tx, y + 0.72, tz], 0.04, '#2a2a2a');
  box(cs - 0.28, cs + 0.28, cd - 0.03, cd + 0.03, 0, 0.04);
  box(cs - 0.03, cs + 0.03, cd - 0.28, cd + 0.28, 0, 0.04);
  box(cs - 0.07, cs + 0.07, cd - 0.03, cd + 0.03, 0.75, 0.86, '#c3c6c8');
  // chairs: seat, back away from the table, four legs
  for (const [ds, dd] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const off = 0.6 + (rand() - 0.5) * 0.08, js = (rand() - 0.5) * 0.08;
    const c = [cs + ds * off + (dd ? js : 0), cd + dd * off + (ds ? js : 0)];
    const h = 0.21;
    box(c[0] - h, c[0] + h, c[1] - h, c[1] + h, 0.44, 0.47);
    // back: two posts, a top rail and a middle rail, on the side away from the table
    const k = ds ? c[0] + ds * h : c[1] + dd * h;
    const back = (u0, u1, w, y0, y1) => (ds ? box(k - w, k + w, u0, u1, y0, y1) : box(u0, u1, k - w, k + w, y0, y1));
    const mid = ds ? c[1] : c[0];
    for (const e of [-1, 1]) back(mid + e * (h - 0.035) - 0.017, mid + e * (h - 0.035) + 0.017, 0.015, 0.47, 0.9);
    back(mid - h, mid + h, 0.016, 0.79, 0.9);
    back(mid - h + 0.03, mid + h - 0.03, 0.012, 0.6, 0.66);
    for (const [ls, ld] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lx = c[0] + ls * (h - 0.03), ld2 = c[1] + ld * (h - 0.03);
      box(lx - 0.013, lx + 0.013, ld2 - 0.013, ld2 + 0.013, 0, 0.44);
    }
  }
  ranged.push({ polygon: q(cs - 0.85, cs + 0.85, cd - 0.85, cd + 0.85), minH: 0, h: y + 0.9 });
}

// Counters: steel fronts, a dark granite top, steel food trays with food, a rail on posts, the
// lit name boards; the billing counter with a screen and the menu board; the wash basin and the
// steel door in the white part.
function counters(B, rand) {
  const P = bucket(B, 'parts'), S = bucket(B, 'steel'), T = bucket(B, 'stalls');
  const K = kitchenBox(), front = K.d0, out = front - RAJ.counterOut, y = RAJ.plinth.h;
  let row = 0;
  for (const st of RAJ.stalls) {
    if (st.kind === 'door') {
      // steel door with a small window, a frame; the wash basin and a mirror
      const d0 = st.s1 - 1.3, d1 = st.s1 - 0.3;
      cq(P, p(d0, front - 0.02), p(d1, front - 0.02), FRONT, y, 2.25, '#646a6e');
      cq(P, p(d0 + 0.3, front - 0.025), p(d1 - 0.3, front - 0.025), FRONT, 1.5, 1.9, '#2b3238');
      solid(P, q(d0 - 0.06, d0, front - 0.06, front), y, 2.31, '#8f9498');
      solid(P, q(d1, d1 + 0.06, front - 0.06, front), y, 2.31, '#8f9498');
      solid(P, q(d0 - 0.06, d1 + 0.06, front - 0.06, front), 2.25, 2.31, '#8f9498');
      solid(P, q(d1 - 0.18, d1 - 0.1, front - 0.08, front - 0.02), 1.0, 1.08, '#c9c9c9');
      const b = st.s0 + 0.9;
      solid(P, q(b - 0.28, b + 0.28, front - 0.42, front), 0.78, 0.92, '#f3f3f0');
      solid(P, q(b - 0.06, b + 0.06, front - 0.18, front), y, 0.78, '#e8e8e4');
      const [tx, tz] = p(b, front - 0.06);
      rod(P, [tx, 0.92, tz], [tx, 1.08, tz], 0.015, '#bfc3c6');
      rod(P, [tx, 1.08, tz], [p(b, front - 0.2)[0], 1.06, p(b, front - 0.2)[1]], 0.012, '#bfc3c6');
      solid(P, q(b - 0.3, b + 0.3, front - 0.03, front), 1.3, 1.95, '#c5ccd0');
      cq(P, p(b - 0.26, front - 0.032), p(b + 0.26, front - 0.032), FRONT, 1.34, 1.91, '#9fb0ba');
      continue;
    }
    const billing = st.kind === 'billing';
    const o0 = st.s0 + (billing ? 0.25 : 0.2), o1 = st.s1 - (billing ? 0.25 : 0.2);
    // counter body and top
    const c0 = st.s0 + 0.05, c1 = st.s1 - 0.05;
    vquad(S, p(c0, out), p(c1, out), FRONT[0], FRONT[1], y, 0.95, c0, c1, 0, 1);
    cq(P, p(c0, out), p(c0, front), EAST, y, 0.95, '#a9adb0');
    cq(P, p(c1, out), p(c1, front), WEST, y, 0.95, '#a9adb0');
    solid(P, q(c0 - 0.03, c1 + 0.03, out - 0.06, front), 0.95, 1.0, '#26282a');
    solid(P, q(o0, o1, front, front + 0.75), 0.95, 1.0, '#26282a');
    cq(P, p(c0, out + 0.02), p(c1, out + 0.02), FRONT, y, y + 0.1, '#2e2e2e'); // toe kick shadow
    if (billing) {
      const m = (o0 + o1) / 2;
      solid(P, q(m - 0.22, m + 0.22, out + 0.12, out + 0.16), 1.12, 1.42, '#1e1f21'); // screen
      solid(P, q(m - 0.03, m + 0.03, out + 0.14, out + 0.2), 1.0, 1.12, '#2a2a2a');
      solid(P, q(m + 0.35, m + 0.6, out + 0.1, out + 0.3), 1.0, 1.06, '#d9d9d6'); // card machine
      // menu board above the billing board
      const mb0 = st.s0 + 0.15, mb1 = st.s1 - 0.15;
      solid(P, q(mb0, mb1, front - 0.08, front), 3.3, 4.55, '#151515');
      vquad(bucket(B, 'menu'), p(mb0, front - 0.084), p(mb1, front - 0.084), FRONT[0], FRONT[1], 3.32, 4.53, 0, 1, 0, 1);
    } else {
      // steel trays with food in the opening, a rail on two posts in front
      const nT = Math.floor((o1 - o0) / 0.62);
      for (let k = 0; k < nT; k++) {
        const s = o0 + 0.15 + k * ((o1 - o0 - 0.3) / nT);
        solid(P, q(s, s + 0.5, front + 0.12, front + 0.5), 1.0, 1.1, '#c9cccf');
        solid(P, q(s + 0.03, s + 0.47, front + 0.15, front + 0.47), 1.1, 1.105, ['#d4762a', '#e9c24a', '#a63a22', '#6f9a3a', '#efe4c4', '#c8502a'][Math.floor(rand() * 6)]);
      }
      const [r0x, r0z] = p(o0 + 0.1, front - 0.25), [r1x, r1z] = p(o1 - 0.1, front - 0.25);
      rod(P, [r0x, 1.0, r0z], [r0x, 1.45, r0z], 0.018, '#bfc3c6');
      rod(P, [r1x, 1.0, r1z], [r1x, 1.45, r1z], 0.018, '#bfc3c6');
      rod(P, [r0x, 1.45, r0z], [r1x, 1.45, r1z], 0.018, '#bfc3c6');
    }
    // the lit board: a box standing out from the wall, the name on its face (one atlas row)
    const b0 = st.s0 + 0.1, b1 = st.s1 - 0.1, bh = (b1 - b0) / 5, by0 = billing ? 2.55 : 2.58, by1 = by0 + bh;
    solid(P, q(b0, b1, front - 0.18, front), by0, by1, '#d9d8d2');
    const v0 = 1 - (row + 1) / ROWS.length, v1 = 1 - row / ROWS.length;
    sign(T, p(b0, front - 0.184), p(b1, front - 0.184), FRONT, by0 + 0.02, by1 - 0.02, [0, v0 + 0.002, 1, v1 - 0.002]);
    row++;
  }
}

// Outside: a menu stand by the front gate, two dustbins, the big tree at the corner (photo,
// right), a lamp post (photo, left).
function outside(B, rand, colliders, ranged) {
  const P = bucket(B, 'parts');
  // menu stand (A-frame), facing the footpath
  const ms = 9.3, md = 2.35;
  const top = at(p(ms, md), 1.25);
  const legF = [p(ms - 0.32, md - 0.28), p(ms + 0.32, md - 0.28)];
  const legB = [p(ms - 0.32, md + 0.28), p(ms + 0.32, md + 0.28)];
  const M = bucket(B, 'menu');
  tquad(M, at(legF[0], 0.12), at(legF[1], 0.12), at(p(ms + 0.32, md - 0.02), 1.22), at(p(ms - 0.32, md - 0.02), 1.22), [FRONT[0], 0.2, FRONT[1]], [1, 0], [0, 0], [0, 1], [1, 1]);
  pquad(P, at(legB[0], 0.12), at(legB[1], 0.12), at(p(ms + 0.32, md + 0.02), 1.22), at(p(ms - 0.32, md + 0.02), 1.22), [BACK[0], 0.2, BACK[1]], '#2a2a2a');
  for (const l of [...legF, ...legB]) rod(P, at(l, 0.09), [top[0], 1.24, top[2]], 0.012, '#3a3a3a');
  ranged.push({ polygon: q(ms - 0.36, ms + 0.36, md - 0.32, md + 0.32), minH: 0, h: 1.25 });
  // dustbins (green, blue)
  [[10.3, 2.7, '#2f8a43'], [10.9, 2.7, '#2d5fb0']].forEach(([s, d, hex]) => {
    const [x, z] = p(s, d);
    blob(P, new THREE.CylinderGeometry(0.24, 0.21, 0.72, 14), x, 0.09 + 0.36, z, hex, 0.04, rand);
    blob(P, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14), x, 0.09 + 0.74, z, '#2a2a2a');
    ranged.push({ polygon: circleRing(x, z, 0.27, 8), minH: 0, h: 0.85 });
  });
  // the big tree near the corner: a thick trunk, branches, a wide crown
  const [tx, tz] = p(RAJ.tree.s, RAJ.tree.d);
  rod(P, [tx, 0, tz], [tx + 0.1, 5.6, tz - 0.05], 0.3, '#4f4336');
  const branch = (ds, dd, y, len, h) => {
    const [bx, bz] = p(RAJ.tree.s + ds * len, RAJ.tree.d + dd * len);
    rod(P, [tx + 0.08, y, tz - 0.04], [bx, y + h, bz], 0.13, '#54473a');
    return [bx, y + h, bz];
  };
  // the crown stays above the boards (5.4 m), as in the photo, where only the trunk is in front
  const tips = [branch(-0.7, 0.7, 4.8, 2.2, 2.2), branch(0.8, 0.5, 5.0, 2.0, 2.0), branch(-0.2, -0.9, 5.1, 1.8, 2.1), branch(0.3, 0.9, 5.3, 2.4, 2.3)];
  tips.push([tx + 0.1, 7.6, tz - 0.05]);
  for (const [bx, by, bz] of tips) {
    for (let k = 0; k < 3; k++) {
      const geo = new THREE.IcosahedronGeometry(1.3 + rand() * 0.6, 1);
      geo.scale(1, 0.72, 1);
      blob(P, geo, bx + (rand() - 0.5) * 1.6, by + 0.7 + rand() * 0.6, bz + (rand() - 0.5) * 1.6, ['#355f27', '#3e6d2c', '#2d5221', '#47772f'][Math.floor(rand() * 4)], 0.1, rand);
    }
  }
  colliders.push(circleRing(tx, tz, 0.4, 8));
  // lamp post on the left: thin pole, an arm over the footpath, a lamp
  const [lx, lz] = p(RAJ.lamp.s, RAJ.lamp.d);
  solid(P, circleRing(lx, lz, 0.14, 8), 0, 0.5, '#5d5d5a');
  rod(P, [lx, 0.5, lz], [lx, 6.2, lz], 0.06, '#3c3d3e');
  const [ax, az] = p(RAJ.lamp.s, RAJ.lamp.d - 1.3);
  rod(P, [lx, 6.1, lz], [ax, 6.35, az], 0.035, '#3c3d3e');
  blob(P, new THREE.BoxGeometry(0.5, 0.12, 0.26), ax, 6.3, az, '#2f3031');
  cap(bucket(B, 'lamp'), circleRing(ax, az, 0.12, 8), 6.235, false, null, 1);
  colliders.push(circleRing(lx, lz, 0.16, 8));
}

// Roof plant over the kitchen: two exhaust ducts with cowls, a black tank on a stand, AC units.
function roofPlant(B, rand) {
  const P = bucket(B, 'parts');
  const top = RAJ.roofTop, K = kitchenBox();
  const dm = (K.d0 + K.d1) / 2;
  for (const s of [10.8, 23.6]) {
    solid(P, q(s - 0.3, s + 0.3, dm - 0.3, dm + 0.3), top, top + 1.6, '#a9afb2');
    solid(P, q(s - 0.45, s + 0.45, dm - 0.45, dm + 0.45), top + 1.75, top + 1.85, '#9aa0a3');
    for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) solid(P, q(s + a - 0.02, s + a + 0.02, dm + b - 0.02, dm + b + 0.02), top + 1.6, top + 1.75, '#8a9093');
  }
  solid(P, q(15.6, 17.4, dm - 0.6, dm + 0.6), top, top + 0.45, '#8d8a85');
  const [wx, wz] = p(16.5, dm);
  blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 18), wx, top + 1.08, wz, '#232527', 0.02, rand);
  for (const s of [19.5, 20.6]) {
    solid(P, q(s - 0.42, s + 0.42, dm + 0.6, dm + 1.0), top, top + 0.62, '#dcdad4');
    const [fx, fz] = p(s, dm + 0.58);
    const f = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14);
    f.rotateX(Math.PI / 2);
    f.rotateY(Math.atan2(FRONT[0], FRONT[1]));
    blob(P, f, fx, top + 0.31, fz, '#55595c');
  }
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floorsOut = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(7331);
  for (const b of list) {
    const P = bucket(B, 'parts');
    boards(B, ranged);
    downLights(B);
    floors(B, floorsOut);
    railing(B, ranged);
    lattice(B, ranged);
    const { tables: tb } = RAJ;
    for (const s of tb.s) for (const d of tb.d) {
      if (tb.skip.some(([a, c]) => a === s && c === d)) continue;
      tableSet(P, s, d, rand, ranged);
    }
    counters(B, rand);
    outside(B, rand, colliders, ranged);
    roofPlant(B, rand);
    // the columns and the kitchen block block the player and the camera up to the roof; the
    // roof's edge stops the camera (the colliders list is 2 m tall: the kitchen is also there to
    // keep trees off)
    const h = RAJ.columns.size / 2 + 0.03;
    for (const s of RAJ.columns.s) for (const d of RAJ.columns.d) ranged.push({ polygon: q(s - h, s + h, d - h, d + h), minH: 0, h: RAJ.beamBottom });
    colliders.push(kitchenRing());
    ranged.push({ polygon: kitchenRing(), minH: 0, h: RAJ.ceiling });
    ranged.push({ polygon: b.polygon, minH: RAJ.beamBottom, h: RAJ.fascia[1] });
    ceilings.push({ polygon: b.polygon, y: RAJ.beamBottom - 0.05 });
    // no trees in the food court, on the pavers or between the board and the footpath
    avoid.push(b.polygon, paverRing(), q(3.5, 31, -4.5, 3.2));
  }
  const meshes = meshesOf(B, materials(), null, 'rajdhani-details');
  for (const m of meshes) scene.add(m);
  console.log(`Rajdhani: ${colliders.length} colliders, ${floorsOut.length} floors, ${ranged.length} ranged`);
  return { colliders, floors: floorsOut, avoid, ranged, ceilings };
}

export const rajdhani = { shell, details };
