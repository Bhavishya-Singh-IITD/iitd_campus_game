// Bharti School building, from the owner's photos `images (16).jpeg` and `images (18).jpeg`
// (11 Dec 2026); layout, places and guesses in bhartiLayout.js.
// - Shell (pickable, campus.js): pink-beige sandstone panels on every face, a deep ribbon of
//   windows on each floor between stone fins (photo 16), a few floors set in at one end so the
//   rows step (photo 16); on the front, the tower with its open recesses (photo 18) and the
//   plain wall next to it; the flat roof with its parapet.
// - Details (main.js): the three-storey block with its stone frame and pergola, the porch on
//   two round columns over the drive, the entrance landing, steps and doors, the open zig-zag
//   stair with its landings and the tall pier, the ramp with steel railings, the lawn island's
//   striped kerbs, lamp posts, the cycas palm, beds with a low wall and shrubs, the curved
//   white "Bharti School" sign in its flower bed (photo 16), roof plant.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial, facadeMaterials } from './facades.js';
import { edgeFrame, edgesOf } from './hostelLayout.js';
import {
  bucket, tri, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod, thinBox, circleRing,
} from './hostelKit.js';
import {
  BHARTI, LEVELS, frontFrame, islandRing, bedRings, signFrame, signBedRing, lampSpots, cycasSpot,
} from './bhartiLayout.js';

const { plinth: PLINTH, floor: FLOOR, roof: ROOF, top: TOP } = BHARTI;
const STONE_TILE = 4.8; // m per copy of the stone texture
const BAY = 1.65; // window bay (between fins), photo 16
const RECESS = 0.5; // windows sit this far back from the face
const WIN_LO = 0.95, WIN_HI = 2.95; // window band within a floor (m above the floor)
const MARGIN = 0.7; // solid stone at the ends of a wall
const STONE = '#cdbfa9', STONE_LIGHT = '#d6cab6', STONE_SHADE = '#b3a693', FIN = '#c9bba5';
const DARK = '#2e2924';

// ---------- Textures ----------
// Sandstone cladding (photos: pink-beige, flat panels with thin joints): panels 1.2 m x 0.6 m,
// each a slightly different tone, faint streaks down from the joints. 4.8 m per copy.
function stonePanels(g, rand, W, H, metres) {
  const px = W / metres;
  const cols = Math.round(metres / 1.2), rows = Math.round(metres / 0.6);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = (rand() - 0.5) * 7, warm = (rand() - 0.5) * 4;
      g.fillStyle = `rgb(${206 + t + warm},${192 + t},${172 + t - warm})`;
      g.fillRect(c * 1.2 * px, r * 0.6 * px, 1.2 * px, 0.6 * px);
      if (rand() < 0.2) {
        g.fillStyle = `rgba(120,95,80,${0.025 + rand() * 0.03})`;
        g.fillRect(c * 1.2 * px + rand() * px, r * 0.6 * px, (0.15 + rand() * 0.4) * px, 0.6 * px);
      }
    }
  }
  g.fillStyle = 'rgba(160,145,128,0.38)';
  for (let c = 0; c <= cols; c++) g.fillRect(c * 1.2 * px - 1, 0, 2, H);
  for (let r = 0; r <= rows; r++) g.fillRect(0, r * 0.6 * px - 1, W, 2);
}

function stoneTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8101);
  stonePanels(g, rand, W, H, STONE_TILE);
  grain(g, rand, W, H, 7000, 0.05);
  return toTexture(c, true);
}

// Ribbon windows (photo 16): two bays per copy (2 x 1.65 m) by the window band (2.0 m): dark
// bronze frames, a mullion in each bay, a fixed top light, glass with sky and some curtains;
// the top darker (the deep head of the recess shades it).
function glassTexture() {
  const W = 512, H = 312;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8103);
  const bw = W / 2;
  for (let b = 0; b < 2; b++) {
    for (let k = 0; k < 2; k++) {
      const x0 = b * bw + k * (bw / 2);
      const t = 0.85 + rand() * 0.3;
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, `rgb(${30 * t},${33 * t},${36 * t})`);
      gr.addColorStop(0.35, `rgb(${70 * t},${80 * t},${90 * t})`);
      gr.addColorStop(1, `rgb(${44 * t},${50 * t},${57 * t})`);
      g.fillStyle = gr;
      g.fillRect(x0, 0, bw / 2, H);
      const r = rand();
      if (r < 0.18) {
        g.fillStyle = ['#cdbfa6', '#c4bbac', '#d6cbb6'][Math.floor(rand() * 3)];
        g.globalAlpha = 0.6;
        g.fillRect(x0 + 6, H * 0.3, bw / 2 - 12, H * (0.35 + rand() * 0.5));
        g.globalAlpha = 1;
      } else if (r < 0.5) {
        g.fillStyle = 'rgba(230,226,215,0.5)'; // blinds
        for (let y = H * 0.3; y < H * 0.6; y += 7) g.fillRect(x0 + 4, y, bw / 2 - 8, 3);
      }
      g.fillStyle = 'rgba(220,232,240,0.10)'; // a slanted reflection
      g.beginPath();
      g.moveTo(x0 + bw * 0.1, H);
      g.lineTo(x0 + bw * 0.25, H);
      g.lineTo(x0 + bw * 0.45, H * 0.3);
      g.lineTo(x0 + bw * 0.3, H * 0.3);
      g.fill();
    }
  }
  // shade from the recess head
  const sh = g.createLinearGradient(0, 0, 0, H * 0.4);
  sh.addColorStop(0, 'rgba(20,16,12,0.65)');
  sh.addColorStop(1, 'rgba(20,16,12,0)');
  g.fillStyle = sh;
  g.fillRect(0, 0, W, H * 0.4);
  g.fillStyle = '#3d362f'; // frames
  g.fillRect(0, H * 0.28, W, 5);
  g.fillRect(0, 0, W, 6);
  g.fillRect(0, H - 8, W, 8);
  for (let x = 0; x <= W; x += bw / 2) g.fillRect(x - (x % bw === 0 ? 6 : 3), 0, x % bw === 0 ? 12 : 6, H);
  grain(g, rand, W, H, 1500, 0.04);
  return toTexture(c);
}

// The low block's walls (photo 18, left): stone with two windows per bay; one copy = one bay
// (5.9 m) by one floor (3.75 m).
function lowWindowsTexture() {
  const W = 512, H = 326;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8107);
  stonePanels(g, rand, W, H * (5.9 / 3.75), 5.9);
  const px = W / 5.9;
  for (const x of [1.75, 3.05]) {
    const x0 = x * px, w = 1.1 * px, y0 = H - 2.75 * px, h = 1.6 * px;
    g.fillStyle = '#3b352f';
    g.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
    const gr = g.createLinearGradient(0, y0, 0, y0 + h);
    gr.addColorStop(0, '#2d3238');
    gr.addColorStop(1, '#5d6670');
    g.fillStyle = gr;
    g.fillRect(x0, y0, w, h);
    if (rand() < 0.6) {
      g.fillStyle = 'rgba(214,204,186,0.7)';
      g.fillRect(x0 + 3, y0 + h * 0.15, w / 2 - 4, h * 0.8);
    }
    g.fillStyle = '#3b352f';
    g.fillRect(x0 + w / 2 - 2, y0, 4, h);
    g.fillStyle = '#ddd1bd'; // sill
    g.fillRect(x0 - 8, y0 + h + 4, w + 16, 6);
  }
  grain(g, rand, W, H, 3000, 0.05);
  return toTexture(c, true);
}

// Entrance doors: dark glass in brown aluminium frames, two leaves, a top light.
function doorTexture() {
  const W = 512, H = 384;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#1d1f22');
  gr.addColorStop(1, '#0d0e10');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,236,200,0.10)'; // lit lobby inside
  g.fillRect(W * 0.2, H * 0.45, W * 0.6, H * 0.55);
  g.fillStyle = '#4a4036';
  const m = 12;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  g.fillRect(0, H * 0.22, W, m);
  for (const x of [0, W / 4, W / 2, (3 * W) / 4, W]) g.fillRect(x - m / 2, 0, m, H);
  g.fillStyle = '#a9a39a';
  g.fillRect(W / 2 - 26, H * 0.55, 8, H * 0.16);
  g.fillRect(W / 2 + 18, H * 0.55, 8, H * 0.16);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The sign (photo 16): white-grey face, "bharti" small at the top left, "Bharti School" big,
// the line under it small, a round maroon seal at the top right (a plain stand-in).
function signTexture() {
  const W = 2048, H = 846;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#f2f3f4');
  gr.addColorStop(1, '#d9dde1');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  const rand = random(8111);
  g.fillStyle = 'rgba(255,255,255,0.25)'; // faint brushed lines
  for (let i = 0; i < 160; i++) g.fillRect(0, rand() * H, W, 1);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#26282b';
  g.font = '700 118px "Helvetica Neue", Arial, sans-serif';
  g.fillText('bharti', W * 0.06, H * 0.22);
  g.fillStyle = '#1a1c1f';
  g.font = '500 205px "Helvetica Neue", Arial, sans-serif';
  const big = 'Bharti School';
  const bw = g.measureText(big).width, k = Math.min(1, (W * 0.74) / bw);
  g.save();
  g.translate(W * 0.2, H * 0.58);
  g.scale(k, 1);
  g.fillText(big, 0, 0);
  g.restore();
  g.font = '500 50px "Helvetica Neue", Arial, sans-serif';
  g.fillText('of Telecommunication Technology and Management', W * 0.2, H * 0.73);
  // seal
  const sx = W * 0.885, sy = H * 0.19, r = H * 0.12;
  g.strokeStyle = '#8a3030';
  g.lineWidth = 7;
  g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4;
  g.beginPath(); g.arc(sx, sy, r * 0.72, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.beginPath();
    g.moveTo(sx + Math.cos(a) * r * 0.78, sy + Math.sin(a) * r * 0.78);
    g.lineTo(sx + Math.cos(a) * r * 0.92, sy + Math.sin(a) * r * 0.92);
    g.stroke();
  }
  g.fillStyle = '#8a3030';
  g.beginPath(); g.arc(sx, sy, r * 0.18, 0, Math.PI * 2); g.fill();
  // dust at the bottom
  const d = g.createLinearGradient(0, H * 0.85, 0, H);
  d.addColorStop(0, 'rgba(120,115,100,0)');
  d.addColorStop(1, 'rgba(120,115,100,0.25)');
  g.fillStyle = d;
  g.fillRect(0, H * 0.85, W, H * 0.15);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Striped kerb: black and white, 0.5 m each.
function kerbTexture() {
  const W = 128, H = 16;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#2a2a2a';
  g.fillRect(0, 0, W / 2, H);
  g.fillStyle = '#e9e8e2';
  g.fillRect(W / 2, 0, W / 2, H);
  const rand = random(8113);
  grain(g, rand, W, H, 200, 0.12);
  return toTexture(c, true);
}

// Flower bed (photo 16): fleshy green leaves with pink, magenta and white daisies. 2 m a copy.
function flowerTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8117);
  g.fillStyle = '#4c7535';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = ['#5f8a42', '#6f9a50', '#45692f', '#7aa65a'][Math.floor(rand() * 4)];
    g.beginPath();
    g.ellipse(rand() * W, rand() * H, 4 + rand() * 6, 2 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 260; i++) {
    const x = rand() * W, y = rand() * H, r = 5 + rand() * 6;
    g.fillStyle = ['#e85fb0', '#f08ac8', '#c43f95', '#f4eef2', '#e070c0'][Math.floor(rand() * 5)];
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.18, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#8a2a4a';
    g.beginPath(); g.arc(x, y, r * 0.22, 0, Math.PI * 2); g.fill();
  }
  return toTexture(c, true);
}

// Grey paving slabs under the porch.
function pavingTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8119);
  const n = 4, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t = 176 + Math.round((rand() - 0.5) * 18);
    g.fillStyle = `rgb(${t + 4},${t},${t - 6})`;
    g.fillRect(i * s, j * s, s, s);
  }
  g.fillStyle = 'rgba(80,72,64,0.45)';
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
    stone: texMaterial(stoneTexture()),
    glass: texMaterial(glassTexture(), 0.3),
    lowWin: texMaterial(lowWindowsTexture()),
    doors: texMaterial(doorTexture(), 0.3),
    sign: texMaterial(signTexture(), 0.45),
    kerb: texMaterial(kerbTexture(), 0.3),
    flowers: texMaterial(flowerTexture(), 0.25),
    paving: texMaterial(pavingTexture(), 0.3),
    roof: facadeMaterials().roof,
  };
  return mats;
}

// ---------- Small geometry helpers ----------
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

// Coloured quad A-B-C-D facing `face` (only its direction matters); lit with normal n
// (default: the quad's own normal, facing `face`).
function pquad(P, A, B, C, D, face, hex, n) {
  let g = cross(sub3(B, A), sub3(C, A));
  if (g[0] * face[0] + g[1] * face[1] + g[2] * face[2] < 0) {
    [B, D] = [D, B];
    g = [-g[0], -g[1], -g[2]];
  }
  const nn = n || norm3(g);
  const col = rgb(hex);
  P.pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < 6; i++) {
    P.nor.push(...nn);
    P.col.push(...col);
  }
}

// Textured quad, uvs per corner, facing `face`.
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

// A six-sided body from a bottom ring b and a top ring t (4 corners each, [x, y, z]).
function hexa(P, b, t, hex) {
  const c = [0, 0, 0];
  for (const p of [...b, ...t]) for (let k = 0; k < 3; k++) c[k] += p[k] / 8;
  const out = (pts) => {
    const m = [0, 0, 0];
    for (const p of pts) for (let k = 0; k < 3; k++) m[k] += p[k] / pts.length;
    return sub3(m, c);
  };
  pquad(P, b[0], b[1], b[2], b[3], out(b), hex);
  pquad(P, t[0], t[1], t[2], t[3], out(t), hex);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const f = [b[i], b[j], t[j], t[i]];
    pquad(P, ...f, out(f), hex);
  }
}

const at = (p, y) => [p[0], y, p[1]];

// ---------- Shell (pickable) ----------
// One wall of the outline: stone panels round the openings; each opening is a window band
// (glass set back, sill, head, jambs, fins between bays) or an open recess (tower).
function wall(B, f, len, openings, top) {
  const S = bucket(B, 'stone'), P = bucket(B, 'parts'), G = bucket(B, 'glass');
  const { nx, nz } = f.e;
  const quad = (s0, s1, y0, y1) => {
    if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return;
    vquad(S, f.p(s0, 0), f.p(s1, 0), nx, nz, y0, y1, s0 / STONE_TILE, s1 / STONE_TILE, y0 / STONE_TILE, y1 / STONE_TILE);
  };
  // stone: split the height at every opening's top and bottom, fill the gaps in each band
  const ys = [...new Set([0, top, ...openings.flatMap((o) => [o.y0, o.y1])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const ya = ys[i], yb = ys[i + 1];
    const cover = openings.filter((o) => o.y0 <= ya + 1e-6 && o.y1 >= yb - 1e-6).sort((a, b) => a.x0 - b.x0);
    let s = 0;
    for (const o of cover) {
      quad(s, o.x0, ya, yb);
      s = Math.max(s, o.x1);
    }
    quad(s, len, ya, yb);
  }
  const r = [f.p(1, 0)[0] - f.p(0, 0)[0], f.p(1, 0)[1] - f.p(0, 0)[1]]; // along the wall
  for (const o of openings) {
    const d = o.kind === 'void' ? 1.6 : RECESS;
    // sill, head, jambs
    cap(P, [f.p(o.x0, -d), f.p(o.x1, -d), f.p(o.x1, 0), f.p(o.x0, 0)], o.y0, true, rgb(STONE_LIGHT));
    cap(P, [f.p(o.x0, -d), f.p(o.x1, -d), f.p(o.x1, 0), f.p(o.x0, 0)], o.y1, false, rgb(o.kind === 'void' ? '#6d6458' : STONE_SHADE));
    cquad(P, f.p(o.x0, -d), f.p(o.x0, 0), r[0], r[1], o.y0, o.y1, rgb(o.kind === 'void' ? '#9a8f80' : STONE_SHADE));
    cquad(P, f.p(o.x1, -d), f.p(o.x1, 0), -r[0], -r[1], o.y0, o.y1, rgb(o.kind === 'void' ? '#9a8f80' : STONE_SHADE));
    if (o.kind === 'void') {
      // dark back of the open recess, a ceiling light, slits in the parapet below
      cquad(P, f.p(o.x0, -d), f.p(o.x1, -d), nx, nz, o.y0, o.y1, rgb('#3a332c'));
      for (let s = o.x0 + 0.35; s + 0.3 < o.x1 - 0.2; s += 0.62) {
        cquad(P, f.p(s, 0.012), f.p(s + 0.3, 0.012), nx, nz, o.y0 - 0.45, o.y0 - 0.33, rgb(DARK));
      }
    } else {
      const n = Math.max(1, Math.round((o.x1 - o.x0) / BAY)), bay = (o.x1 - o.x0) / n;
      vquad(G, f.p(o.x0, -d), f.p(o.x1, -d), nx, nz, o.y0, o.y1, 0, n / 2, 0, 1);
      for (let j = 1; j < n; j++) {
        const s = o.x0 + j * bay;
        solid(P, f.q(s - 0.11, s + 0.11, -d, 0), o.y0, o.y1, FIN);
      }
    }
  }
}

// Window bands of a wall from x0 to x1 on the given floors; on long walls every other floor
// is set in two bays at one end (photo 16: the rows step).
function bands(x0, x1, floors, stagger, leftEnd) {
  const out = [];
  for (const k of floors) {
    let a = x0, b = x1;
    if (stagger && k % 2 === 1) {
      if (leftEnd) a += 2 * BAY;
      else b -= 2 * BAY;
    }
    if (b - a < 1.2) continue;
    out.push({ kind: 'win', x0: a, x1: b, y0: LEVELS[k] + WIN_LO, y1: LEVELS[k] + WIN_HI });
  }
  return out;
}

const ALL = [0, 1, 2, 3, 4];

function frontOpenings(len) {
  const { low, tower, stair } = BHARTI;
  return [
    ...bands(MARGIN, low.s0 - 1.4, [0, 1, 2], false),
    ...bands(MARGIN, BHARTI.plainFrom - 0.5, [3, 4], false),
    ...[1, 2, 3, 4].map((k) => ({ kind: 'void', x0: tower.void0, x1: tower.void1, y0: LEVELS[k] + 1.0, y1: LEVELS[k] + 3.25 })),
    ...bands(stair.pier[1] + MARGIN, len - MARGIN, ALL, true, false),
  ];
}

function shell(list) {
  const B = {}, owners = {};
  const P = bucket(B, 'parts');
  for (const b of list) {
    const before = snapshot(B);
    const { ring, edges } = outline(b.polygon);
    edges.forEach((e, i) => {
      if (e.len < 1e-3) return;
      const f = edgeFrame(b.polygon, i);
      const openings = i === BHARTI.front
        ? frontOpenings(e.len)
        : e.len >= 3.2 ? bands(MARGIN, e.len - MARGIN, ALL, e.len >= 12, i % 2 === 0) : [];
      wall(B, f, e.len, openings, TOP);
    });
    // The tower rises a metre above the roof (photo 18)
    {
      const F = frontFrame(b.polygon), { tower } = BHARTI, S = bucket(B, 'stone');
      const q = F.q(tower.s0, tower.s1, -5.5, 0);
      const ring4 = [q[0], q[1], q[2], q[3]];
      const ed = edgesOf(ring4);
      alongRing(ring4, ed, false, (a, c, nx, nz, len) => vquad(S, a, c, nx, nz, TOP - 0.02, tower.top, 0, len / STONE_TILE, TOP / STONE_TILE, tower.top / STONE_TILE));
      cap(P, ring4, tower.top, true, rgb(STONE_LIGHT));
    }
    // Roof and the parapet's inner side
    const inner = offsetRing(ring, edges, -0.3);
    alongRing(inner, edges, true, (a, c, nx, nz) => cquad(P, a, c, nx, nz, ROOF, TOP, rgb('#cbbfac')));
    ringFace(P, inner, ring, TOP, true, rgb('#d8ccb9'));
    cap(bucket(B, 'roof'), inner, ROOF, true, null, 8);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'bharti');
}

// ---------- Details ----------
// The three-storey block left of the porch (photo 18): body with windows, a stone frame in
// front (three piers, bands at the floors, a top beam), the top floor set back under a pergola.
function lowBlock(B, F, colliders, ranged) {
  const { low } = BHARTI;
  const P = bucket(B, 'parts'), S = bucket(B, 'stone'), W = bucket(B, 'lowWin');
  const [nx, nz] = [F.nx, F.nz];
  const uw = (s) => (s - low.s0 - 0.6) / 5.9; // window bays from the first pier
  // body: front wall (ground and first floor) at low.out, top floor set back to 1.2
  vquad(W, F.p(low.s0, low.out), F.p(low.s1, low.out), nx, nz, PLINTH, LEVELS[2], uw(low.s0), uw(low.s1), 0, 2);
  vquad(S, F.p(low.s0, low.out), F.p(low.s1, low.out), nx, nz, 0, PLINTH, low.s0 / STONE_TILE, low.s1 / STONE_TILE, 0, PLINTH / STONE_TILE);
  vquad(W, F.p(low.s0, 1.2), F.p(low.s1, 1.2), nx, nz, LEVELS[2], LEVELS[3], uw(low.s0), uw(low.s1), 0, 1);
  cap(P, F.q(low.s0, low.s1, 1.2, low.out), LEVELS[2], true, rgb('#b9ab97')); // terrace floor
  // sides
  for (const [s, sign] of [[low.s0, -1], [low.s1, 1]]) {
    const dx = F.rx * sign, dz = F.rz * sign;
    vquad(S, F.p(s, 0), F.p(s, low.out), dx, dz, 0, LEVELS[2], 0, low.out / STONE_TILE, 0, LEVELS[2] / STONE_TILE);
    vquad(S, F.p(s, 0), F.p(s, 1.2), dx, dz, LEVELS[2], low.top, 0, 1.2 / STONE_TILE, LEVELS[2] / STONE_TILE, low.top / STONE_TILE);
  }
  // roof slab over the body, its parapet
  solid(P, F.q(low.s0, low.s1, 0, 1.2), LEVELS[3], low.top - 0.3, STONE);
  // frame: piers, floor bands, sills, top beam
  for (const s of [low.s0, (low.s0 + low.s1) / 2 - 0.3, low.s1 - 0.6]) solid(P, F.q(s, s + 0.6, low.out, low.frame), 0, low.top, STONE);
  for (const y of [LEVELS[1], LEVELS[2]]) solid(P, F.q(low.s0, low.s1, low.out, low.frame + 0.05), y - 0.45, y + 0.15, STONE);
  for (const y of [LEVELS[0], LEVELS[1], LEVELS[2]]) solid(P, F.q(low.s0 + 0.6, low.s1 - 0.6, low.out, low.out + 0.4), y + 0.86, y + 0.94, STONE_LIGHT);
  solid(P, F.q(low.s0, low.s1, low.out, low.frame), low.top - 1.05, low.top, STONE);
  // pergola beams over the top floor's terrace
  for (let s = low.s0 + 0.85; s < low.s1 - 0.7; s += 0.62) solid(P, F.q(s - 0.09, s + 0.09, 1.2, low.frame), low.top - 1.4, low.top - 1.05, STONE_LIGHT);
  ranged.push({ polygon: F.q(low.s0, low.s1, 0, low.frame + 0.05), minH: 0, h: low.top });
}

// Porch over the drive (photo 18): a deep slab with a slitted parapet on two round columns.
function porch(B, F, colliders, ranged) {
  const { porch: p } = BHARTI;
  const P = bucket(B, 'parts'), S = bucket(B, 'stone');
  solid(P, F.q(p.s0, p.s1, 0, p.out), p.y0, p.y1, STONE);
  // fascia and parapet faces in stone; the parapet's tops and insides plain
  const face = (a, c, nx, nz, y0, y1) => vquad(S, a, c, nx, nz, y0, y1, 0, Math.hypot(c[0] - a[0], c[1] - a[1]) / STONE_TILE, y0 / STONE_TILE, y1 / STONE_TILE);
  face(F.p(p.s0, p.out + 0.005), F.p(p.s1, p.out + 0.005), F.nx, F.nz, p.y0, p.top);
  face(F.p(p.s0 - 0.005, 0), F.p(p.s0 - 0.005, p.out), -F.rx, -F.rz, p.y0, p.top);
  face(F.p(p.s1 + 0.005, 0), F.p(p.s1 + 0.005, p.out), F.rx, F.rz, p.y0, p.top);
  solid(P, F.q(p.s0, p.s1, p.out - 0.2, p.out), p.y1, p.top, STONE);
  solid(P, F.q(p.s0, p.s0 + 0.2, 0, p.out), p.y1, p.top, STONE);
  solid(P, F.q(p.s1 - 0.2, p.s1, 0, p.out), p.y1, p.top, STONE);
  cap(P, F.q(p.s0 + 0.2, p.s1 - 0.2, 0, p.out - 0.2), p.y1 + 0.01, true, rgb('#9f9585')); // its floor
  // slits near the top of the parapet (photo), front and sides
  const slitY = [p.top - 0.42, p.top - 0.3];
  for (let s = p.s0 + 0.5; s + 0.3 < p.s1 - 0.3; s += 0.62) cquad(P, F.p(s, p.out + 0.012), F.p(s + 0.3, p.out + 0.012), F.nx, F.nz, ...slitY, rgb(DARK));
  for (let o = 0.6; o + 0.3 < p.out - 0.3; o += 0.62) {
    cquad(P, F.p(p.s0 - 0.012, o), F.p(p.s0 - 0.012, o + 0.3), -F.rx, -F.rz, ...slitY, rgb(DARK));
    cquad(P, F.p(p.s1 + 0.012, o), F.p(p.s1 + 0.012, o + 0.3), F.rx, F.rz, ...slitY, rgb(DARK));
  }
  // round columns
  for (const s of p.colS) {
    const [x, z] = F.p(s, p.colO);
    blob(P, new THREE.CylinderGeometry(p.colR, p.colR, p.y0, 24), x, p.y0 / 2, z, '#c3b5a1');
    blob(P, new THREE.CylinderGeometry(p.colR + 0.08, p.colR + 0.1, 0.18, 24), x, 0.09, z, '#a99c8a');
    colliders.push(circleRing(x, z, p.colR + 0.05, 12));
  }
  // lights in the soffit
  for (const s of [p.s0 + 3, p.s1 - 3]) {
    const [x, z] = F.p(s, p.out / 2);
    blob(P, new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), x, p.y0 - 0.03, z, '#fbf6e6');
  }
  ranged.push({ polygon: F.q(p.s0, p.s1, 0, p.out), minH: p.y0, h: p.top });
}

// Entrance under the porch: landing on the plinth, steps down to the drive, glass doors in a
// stone frame; paving between the steps and the drive.
function entrance(B, F, floors) {
  const { landing: L, doors, porch: p, ramp } = BHARTI;
  const P = bucket(B, 'parts');
  solid(P, F.q(L.s0, L.s1, 0, L.out), 0, PLINTH - 0.02, '#b7aa96');
  solid(P, F.q(L.steps[1], L.s1, L.out, ramp.o1), 0, PLINTH - 0.02, '#b7aa96');
  cap(P, F.q(L.s0, L.s1, 0, L.out), PLINTH, true, rgb('#8c847a'));
  cap(P, F.q(L.steps[1], L.s1, L.out - 0.01, ramp.o1), PLINTH, true, rgb('#8c847a'));
  floors.push({ polygon: F.q(L.s0, L.s1, 0, L.out), y: PLINTH });
  floors.push({ polygon: F.q(L.steps[1], L.s1, L.out, ramp.o1), y: PLINTH });
  [[0.45, L.out, L.out + 0.35], [0.3, L.out + 0.35, L.out + 0.7], [0.15, L.out + 0.7, L.out + 1.05]].forEach(([y, o0, o1]) => {
    solid(P, F.q(L.steps[0], L.steps[1], o0, o1), 0, y, '#a99d8b');
    floors.push({ polygon: F.q(L.steps[0], L.steps[1], o0, o1), y });
  });
  cap(bucket(B, 'paving'), F.q(p.s0, p.s1, L.out + 1.05, BHARTI.drive.o - BHARTI.drive.width / 2 + 0.02), 0.1, true, null, 2.4);
  cap(bucket(B, 'paving'), F.q(p.s0, L.steps[0], L.out, L.out + 1.05), 0.1, true, null, 2.4);
  // doors and their frame
  const [d0, d1] = doors;
  vquad(bucket(B, 'doors'), F.p(d0, 0.03), F.p(d1, 0.03), F.nx, F.nz, PLINTH, 3.5, 0, 1, 0, 1);
  solid(P, F.q(d0 - 0.25, d0, 0, 0.3), PLINTH, 3.8, '#a39684');
  solid(P, F.q(d1, d1 + 0.25, 0, 0.3), PLINTH, 3.8, '#a39684');
  solid(P, F.q(d0 - 0.25, d1 + 0.25, 0, 0.3), 3.5, 3.8, '#a39684');
}

// Open stair right of the tower (photo 18): two flights a floor (the outer one rises towards
// the tower, so from the front the flights zig-zag up with their stepped undersides), half
// landings at the far end, floor landings by the tower with doors, solid parapets, a roof slab
// and the tall pier at the end.
function stair(B, F, ranged) {
  const { stair: st } = BHARTI;
  const P = bucket(B, 'parts');
  const [f0, f1] = st.flight;
  const n = 13, t = (f1 - f0) / n, rise = FLOOR / 2 / n;
  const o1 = 1.2, o2 = 1.25, o3 = st.out - 0.15, o4 = st.out;
  const step = (s0, s1, oa, ob, top) => solid(P, F.q(s0, s1, oa, ob), top - 0.26, top, '#c2b4a0');
  const slab = (s0, s1, y) => {
    solid(P, F.q(s0, s1, 0, o3), y - 0.26, y, STONE);
    solid(P, F.q(s0, s1, o3, o4), y - 0.45, y + 1.0, STONE); // front parapet
  };
  for (let L = 0; L < 4; L++) {
    const yL = LEVELS[L], yM = yL + FLOOR / 2, yN = yL + FLOOR;
    for (let i = 0; i < n; i++) {
      step(f0 + i * t, f0 + (i + 1) * t, 0.1, o1, yL + (i + 1) * rise); // inner flight, rising away from the tower
      step(f1 - (i + 1) * t, f1 - i * t, o2, o3, yM + (i + 1) * rise); // outer flight, rising towards it
    }
    // half landing at the far end, with its parapet round the end
    slab(f1, st.s1, yM);
    solid(P, F.q(st.s1 - 0.15, st.s1, 0, o3), yM - 0.45, yM + 1.0, STONE);
    // slanted parapet along the outer flight
    const b = [at(F.p(f1, o3), yM - 0.45), at(F.p(f0, o3), yN - 0.45), at(F.p(f0, o4), yN - 0.45), at(F.p(f1, o4), yM - 0.45)];
    hexa(P, b, b.map((p) => [p[0], p[1] + 1.45, p[2]]), STONE);
    // floor landing by the tower
    slab(st.s0, f0, yN);
    solid(P, F.q(st.s0, st.s0 + 0.15, 0, o3), yN - 0.45, yN + 1.0, STONE);
  }
  // doors from the landings (and on the ground floor)
  for (let k = 0; k < 5; k++) cquad(P, F.p(st.s0 + 0.35, 0.02), F.p(f0 - 0.2, 0.02), F.nx, F.nz, LEVELS[k], LEVELS[k] + 2.5, rgb('#24201c'));
  solid(P, F.q(f0, st.s1, 0, o4), 0, PLINTH, STONE); // base
  solid(P, F.q(st.s0, st.pier[1], 0, o4 + 0.15), ROOF, TOP, STONE); // roof slab
  solid(P, F.q(st.pier[0], st.pier[1], 0, st.pierOut), 0, TOP, STONE); // the pier
  solid(P, F.q(st.pier[0] - 0.25, st.pier[1] + 0.25, 0, o4 + 0.25), TOP - 0.4, TOP + 0.6, STONE_LIGHT); // its cap
  ranged.push({ polygon: F.q(f0, st.s1, 0, o4), minH: 0, h: TOP });
  ranged.push({ polygon: F.q(st.pier[0], st.pier[1], 0, st.pierOut), minH: 0, h: TOP });
}

// Ramp in front of the stair (photo 18, right): rises from the drive to the landing, a stone
// side wall, steel railings with posts.
function ramp(B, F, floors, ranged) {
  const { ramp: r, landing: L } = BHARTI;
  const P = bucket(B, 'parts');
  const y = (s) => PLINTH * Math.min(1, Math.max(0, (r.s1 - s) / (r.s1 - r.s0)));
  const pt = (s, o, h) => at(F.p(s, o), h);
  // surface body: bottom flat, top sloping
  hexa(P, [pt(r.s0, r.o0, 0), pt(r.s1, r.o0, 0), pt(r.s1, r.o1 - 0.15, 0), pt(r.s0, r.o1 - 0.15, 0)],
    [pt(r.s0, r.o0, y(r.s0)), pt(r.s1, r.o0, 0.02), pt(r.s1, r.o1 - 0.15, 0.02), pt(r.s0, r.o1 - 0.15, y(r.s0))], '#9d958a');
  // side wall (a curb above the surface)
  hexa(P, [pt(r.s0, r.o1 - 0.15, 0), pt(r.s1, r.o1 - 0.15, 0), pt(r.s1, r.o1, 0), pt(r.s0, r.o1, 0)],
    [pt(r.s0, r.o1 - 0.15, y(r.s0) + 0.15), pt(r.s1, r.o1 - 0.15, 0.15), pt(r.s1, r.o1, 0.15), pt(r.s0, r.o1, y(r.s0) + 0.15)], '#bfb19c');
  // railing: posts, a top rail and two more
  const steel = '#b9bec1';
  const rail = (sA, sB, yA, yB, o) => {
    for (const h of [0.95, 0.62, 0.3]) rod(P, at(F.p(sA, o), yA + h), at(F.p(sB, o), yB + h), 0.022, steel);
    for (let s = sA; s <= sB + 1e-6; s += (sB - sA) / Math.max(1, Math.round((sB - sA) / 1.4))) {
      const ys = yA + ((yB - yA) * (s - sA)) / (sB - sA || 1);
      rod(P, at(F.p(s, o), ys), at(F.p(s, o), ys + 0.98), 0.028, steel);
    }
  };
  rail(r.s0 + 0.2, r.s1 - 0.3, y(r.s0 + 0.2) + 0.15, y(r.s1 - 0.3) + 0.15, r.o1 - 0.08);
  rail(L.steps[1] + 0.3, r.s0 + 0.2, PLINTH, y(r.s0 + 0.2) + 0.15, r.o1 - 0.08);
  floors.push({ polygon: F.q(r.s0, r.s1, r.o0 - 0.1, r.o1 - 0.1), at: (x, z) => y(F.sOf(x, z)) });
  ranged.push({ line: [F.p(L.steps[1] + 0.3, r.o1 - 0.05), F.p(r.s1 - 0.3, r.o1 - 0.05)], minH: 0, h: 1.75 });
}

// Kerb along a line (closed or open), centred on it: striped faces and top.
function kerbLine(B, pts, closed, h = 0.3, w = 0.22) {
  const K = bucket(B, 'kerb'), P = bucket(B, 'parts');
  let u = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.05) continue;
    const box = thinBox(a, c, w / 2);
    const nx = (box[0][0] - a[0]) / (w / 2), nz = (box[0][1] - a[1]) / (w / 2);
    vquad(K, box[0], box[1], nx, nz, 0, h, u, u + len, 0, 1);
    vquad(K, box[3], box[2], -nx, -nz, 0, h, u, u + len, 0, 1);
    tquad(K, at(box[0], h), at(box[1], h), at(box[2], h), at(box[3], h), [0, 1, 0], [u, 0], [u + len, 0], [u + len, 1], [u, 1]);
    // ends (grey) so joints don't show gaps
    cquad(P, box[0], box[3], -(c[0] - a[0]) / len, -(c[1] - a[1]) / len, 0, h, rgb('#7a7a76'));
    u += len;
  }
}

// A lamp post (photo 18): slender grey pole, white globe.
function lampPost(P, x, z, colliders) {
  solid(P, circleRing(x, z, 0.16, 8), 0, 0.3, '#8f9497');
  rod(P, [x, 0.3, z], [x, 4.2, z], 0.055, '#9aa0a4');
  blob(P, new THREE.CylinderGeometry(0.1, 0.07, 0.12, 12), x, 4.24, z, '#7c8286');
  blob(P, new THREE.SphereGeometry(0.28, 16, 12), x, 4.55, z, '#f5f4ee');
  colliders.push(circleRing(x, z, 0.18, 8));
}

// A cycas palm (photo 18): a short rough trunk, a crown of stiff arching dark fronds.
function cycas(P, x, z, rand, colliders) {
  blob(P, new THREE.CylinderGeometry(0.17, 0.22, 0.55, 9), x, 0.3, z, '#5b4a37', 0.12, rand);
  const greens = ['#1f3d16', '#26481b', '#2d5420', '#1b3513'];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + rand() * 0.2;
    const up = 0.35 + rand() * 0.5, L1 = 0.55 + rand() * 0.2, L2 = 0.5 + rand() * 0.25;
    const base = [x, 0.58, z];
    const mid = [x + Math.cos(a) * L1 * Math.cos(up), 0.58 + L1 * Math.sin(up), z + Math.sin(a) * L1 * Math.cos(up)];
    const tip = [mid[0] + Math.cos(a) * L2 * 0.95, mid[1] + L2 * (Math.sin(up) - 0.55), mid[2] + Math.sin(a) * L2 * 0.95];
    const side = [-Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17];
    const col = greens[Math.floor(rand() * greens.length)];
    for (const [p, q, w0, w1] of [[base, mid, 0.06, 1], [mid, tip, 1, 0.15]]) {
      const A = [p[0] - side[0] * w0, p[1], p[2] - side[2] * w0], Bq = [p[0] + side[0] * w0, p[1], p[2] + side[2] * w0];
      const C = [q[0] + side[0] * w1, q[1], q[2] + side[2] * w1], D = [q[0] - side[0] * w1, q[1], q[2] - side[2] * w1];
      pquad(P, A, Bq, C, D, [0, 1, 0], col);
      pquad(P, A, Bq, C, D, [0, -1, 0], col);
    }
  }
  colliders.push(circleRing(x, z, 0.35, 8));
}

// Shrubs: rounded clumps in a ring, n of them, sized r0..r1.
function shrubs(P, ring, n, r0, r1, rand, hexes) {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const inside = (x, z) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, zi] = ring[i], [xj, zj] = ring[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  let placed = 0;
  for (let tries = 0; placed < n && tries < n * 30; tries++) {
    const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0);
    if (!inside(x, z)) continue;
    const r = r0 + rand() * (r1 - r0);
    const geo = new THREE.IcosahedronGeometry(r, 1);
    geo.scale(1, 0.8, 1);
    blob(P, geo, x, r * 0.7, z, hexes[Math.floor(rand() * hexes.length)], 0.1, rand);
    placed++;
  }
}

// Beds: shrubs behind a low stone wall in front of the low block (photo 18, left), a hedge
// along the face east of the ramp.
function beds(B, F, polygon, rand, colliders) {
  const P = bucket(B, 'parts');
  const { low: lowBed, east } = bedRings(polygon);
  // low wall with a coping along the bed's front and its west end
  solid(P, F.q(3.0, 18.5, 3.95, 4.2), 0, 0.85, '#c5b7a1');
  solid(P, F.q(2.95, 18.55, 3.9, 4.25), 0.85, 0.93, '#d5c9b5');
  solid(P, F.q(3.0, 3.25, 0.05, 4.2), 0, 0.85, '#c5b7a1');
  cap(P, lowBed, 0.08, true, rgb('#4a3b2c'));
  shrubs(P, lowBed, 14, 0.55, 1.05, rand, ['#2f5a24', '#3a6a2b', '#2a4f20', '#46773a']);
  colliders.push(lowBed);
  // east bed: a kerb and a trimmed hedge
  solid(P, east, 0, 0.18, '#a99f92');
  cap(P, east, 0.19, true, rgb('#4a3b2c'));
  for (let s = 37.4; s < 60.0; s += 1.05) {
    const [x, z] = F.p(s, 1.1);
    const geo = new THREE.IcosahedronGeometry(0.62, 1);
    geo.scale(1, 0.85, 1);
    blob(P, geo, x, 0.55, z, ['#35632a', '#3d6e30', '#2f5a25'][Math.floor(rand() * 3)], 0.08, rand);
  }
  colliders.push(east);
}

// The sign (photo 16): a curved white board on a dark plinth, floodlights at its foot, in a
// raised bed of pink and white daisies.
function sign(B, polygon, rand, colliders) {
  const P = bucket(B, 'parts'), T = bucket(B, 'sign');
  const S = signFrame(polygon);
  const { width, height } = BHARTI.sign;
  const R = 6, th = Math.asin(width / 2 / R), N = 14, D = 0.32, y0 = 0.3, y1 = y0 + height;
  const v0 = -0.25;
  const arc = (rad, i) => {
    const ph = -th + (2 * th * i) / N;
    const u = rad * Math.sin(ph), v = rad * Math.cos(ph) - R * Math.cos(th) + v0;
    return { p: S.p(u, v), n: [S.a[0] * Math.sin(ph) + S.n[0] * Math.cos(ph), S.a[1] * Math.sin(ph) + S.n[1] * Math.cos(ph)] };
  };
  for (let i = 0; i < N; i++) {
    const f0 = arc(R, i), f1 = arc(R, i + 1), b0 = arc(R - D, i), b1 = arc(R - D, i + 1);
    const nm = [(f0.n[0] + f1.n[0]) / 2, 0, (f0.n[1] + f1.n[1]) / 2];
    tquad(T, at(f0.p, y0), at(f1.p, y0), at(f1.p, y1), at(f0.p, y1), nm, [i / N, 0], [(i + 1) / N, 0], [(i + 1) / N, 1], [i / N, 1]);
    pquad(P, at(b0.p, y0), at(b1.p, y0), at(b1.p, y1), at(b0.p, y1), [-nm[0], 0, -nm[2]], '#d3d7da');
    pquad(P, at(f0.p, y1), at(f1.p, y1), at(b1.p, y1), at(b0.p, y1), [0, 1, 0], '#c9cdd0');
    // plinth under it
    pquad(P, at(f0.p, 0.05), at(f1.p, 0.05), at(f1.p, y0), at(f0.p, y0), nm, '#4b4d50');
  }
  for (const i of [0, N]) {
    const f = arc(R, i), b = arc(R - D, i);
    const side = i === 0 ? [-S.a[0], 0, -S.a[1]] : [S.a[0], 0, S.a[1]];
    pquad(P, at(f.p, 0.05), at(b.p, 0.05), at(b.p, y1), at(f.p, y1), side, '#cfd3d6');
  }
  // floodlights at its foot
  for (const u of [-1.6, 1.5]) {
    const [x, z] = S.p(u, 0.75);
    blob(P, new THREE.BoxGeometry(0.28, 0.2, 0.24), x, 0.42, z, '#1d1e20');
  }
  // raised bed with flowers
  const bed = signBedRing(polygon);
  const ed = edgesOf(bed);
  const innerBed = offsetRing(bed, ed, -0.15);
  for (let i = 0; i < bed.length; i++) {
    const j = (i + 1) % bed.length;
    solid(P, [bed[i], bed[j], innerBed[j], innerBed[i]], 0, 0.32, '#8d877e');
  }
  cap(bucket(B, 'flowers'), innerBed, 0.28, true, null, 2.0);
  // 3D flower clumps in front of the sign
  for (let k = 0; k < 90; k++) {
    const u = (rand() - 0.5) * (width + 1.4), v = 0.35 + rand() * 1.45;
    const [x, z] = S.p(u, v);
    if (k % 3 === 0) {
      const leaf = new THREE.IcosahedronGeometry(0.1 + rand() * 0.05, 0);
      leaf.scale(1, 0.45, 1);
      blob(P, leaf, x + (rand() - 0.5) * 0.25, 0.32, z + (rand() - 0.5) * 0.25, '#5f8a42', 0.1, rand);
    }
    const geo = new THREE.CylinderGeometry(0.055 + rand() * 0.03, 0.03, 0.03, 10);
    blob(P, geo, x, 0.36 + rand() * 0.07, z, ['#e85fb0', '#f08ac8', '#c43f95', '#f4eef2'][Math.floor(rand() * 4)], 0.06, rand);
  }
  colliders.push(bed);
  return bed;
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(8131);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const F = frontFrame(b.polygon);
    lowBlock(B, F, colliders, ranged);
    porch(B, F, colliders, ranged);
    entrance(B, F, floors);
    stair(B, F, ranged);
    ramp(B, F, floors, ranged);
    beds(B, F, b.polygon, rand, colliders);
    const signBed = sign(B, b.polygon, rand, colliders);

    // Kerbs: round the lawn island, and along the outer side of the drive's turn (photo 18)
    const island = islandRing(b.polygon);
    kerbLine(B, offsetRing(island, edgesOf(island), -0.12), true);
    {
      const { turnS, r, o, width } = BHARTI.drive;
      const rr = r + width / 2 + 0.12, cs = turnS + r, co = o + r;
      const pts = [F.p(turnS - width / 2 - 0.12, 25.6)];
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * (Math.PI / 2);
        pts.push(F.p(cs - rr * Math.cos(a), co - rr * Math.sin(a)));
      }
      pts.push(F.p(BHARTI.porch.s0 - 0.3, o - width / 2 - 0.12));
      kerbLine(B, pts, false);
    }
    for (const [x, z] of lampSpots(b.polygon)) lampPost(P, x, z, colliders);
    cycas(P, ...cycasSpot(b.polygon), rand, colliders);

    // Roof plant: two stair rooms with tanks, AC units
    const { ring, edges } = outline(b.polygon);
    const inner = offsetRing(ring, edges, -0.3);
    roofSpots(inner, 4.0, 14, 4).forEach((s, i) => {
      const box = (hx, hz) => [[s.x - hx, s.z - hz], [s.x + hx, s.z - hz], [s.x + hx, s.z + hz], [s.x - hx, s.z + hz]];
      if (i < 2) {
        solid(P, box(2.6, 2.2), ROOF, ROOF + 3.0, '#cdbfa9');
        solid(P, box(2.75, 2.35), ROOF + 3.0, ROOF + 3.2, '#bfb19c');
        for (const dx of [-0.9, 0.9]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.3, 16), s.x + dx, ROOF + 3.85, s.z, '#2a2c2e', 0.02, rand);
      } else {
        for (let k = 0; k < 2; k++) {
          const x = s.x - 1.2 + k * 2.4;
          solid(P, [[x - 0.9, s.z - 0.8], [x + 0.9, s.z - 0.8], [x + 0.9, s.z + 0.8], [x - 0.9, s.z + 0.8]], ROOF, ROOF + 1.2, '#a3a7a9');
          blob(P, new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), x, ROOF + 1.23, s.z, '#3b3f42');
        }
      }
    });

    // Trees stay off the island, the beds, the porch, stair and ramp, the sign and the lawn
    // between it and Main Road (so it shows from the road)
    avoid.push(island, signBed, F.q(BHARTI.low.s0 - 4.5, BHARTI.ramp.s1 + 1, 0, BHARTI.porch.out + 1), signFrame(b.polygon).q(-5, 5, 0.5, 16));
  }
  const meshes = meshesOf(B, materials(), null, 'bharti-details');
  for (const m of meshes) scene.add(m);
  console.log(`Bharti: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const bharti = { shell, details };
