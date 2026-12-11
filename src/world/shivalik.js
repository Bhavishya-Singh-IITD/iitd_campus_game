// Shivalik House, from the owner's photos (11 Dec 2026): `images (13).jpeg` (the front) and
// a photo of the "SHIVALIK HOUSE" sign.
// - Main block (OSM "Shivalik Hostel"), front = its west face at the end of the hostel road:
//   on the left a tall wall of white stone mosaic over green tiles with the blue
//   "शिवालिक SHIVALIK" board on top; on the right a one-storey pale yellow block with a row
//   of windows, pots, a lamp post, and a door with a small canopy at the far end.
//   The part behind the mosaic is a double-height hall; every face is pale yellow.
// - The four wings round it (OSM West / East / North / South Wing): four storeys of
//   orange-red plaster with white-framed windows under thin white sunshades.
// - The sign the owner asked for: a dark granite slab standing on the ground (not on a
//   pole) with SHIVALIK / HOUSE in gold letters, where the hostel road leaves
//   M. Visvesvaraya Marg.
// Sizes are read off the photos, not measured (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { wallEnds } from './hostelLayout.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots,
} from './hostelKit.js';

const PLINTH = 0.45;
const LOW = PLINTH + 3.2 + 0.55; // one-storey yellow block, top of parapet (4.2 m)
const HALL = 7.5; // the tall part behind the mosaic
const MOSAIC_W = 15; // m of the front from its left (north) end
const WING_FLOOR = 3.2, WING_FLOORS = 4;
const wfl = (k) => PLINTH + k * WING_FLOOR;
const WING_TOP = wfl(WING_FLOORS) + 0.9; // 14.15 m
const PARAPET_IN = 0.6;
const YMOD = 2.6, YTILE = 4 * YMOD; // yellow block: one window per 2.6 m
const WMOD = 3.2, WTILE = 4 * WMOD; // wings: one window per 3.2 m

const YELLOW = '#e7db92';
const ORANGE = ['#c5583e', '#c25239', '#c95e43', '#bf5038'];
const CURTAINS = ['#e9e4d8', '#d9a35b', '#c8553f', '#e6d6b8', '#d7dde6', '#b9c7d4', '#e0b46a', '#8fa6bf'];

// ---------- Textures ----------
function plaster(g, rand, W, H, base, tones) {
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  if (tones) {
    for (let i = 0; i < 60; i++) {
      g.fillStyle = tones[Math.floor(rand() * tones.length)];
      g.globalAlpha = 0.25;
      g.fillRect(rand() * W, rand() * H, 60 + rand() * 260, 40 + rand() * 200);
    }
    g.globalAlpha = 1;
  }
  patches(g, rand, W, H, Math.round((W * H) / 40000), 30, 160, 0.12);
  grain(g, rand, W, H, Math.round((W * H) / 70), 0.06);
}

function stains(g, P, rand, W, ys, n) {
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = ys[Math.floor(rand() * ys.length)];
    const len = (0.5 + rand() * 1.4) * P.sy;
    const gr = g.createLinearGradient(0, P.Y(y), 0, P.Y(y) + len);
    gr.addColorStop(0, 'rgba(60,45,30,0.2)');
    gr.addColorStop(1, 'rgba(60,45,30,0)');
    g.fillStyle = gr;
    g.fillRect(x, P.Y(y), 4 + rand() * 16, len);
  }
}

// Pale yellow wall, `floors` rows of windows (brown frames, thin white sunshade over each).
function yellowTexture(top, floors, withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = top > 5 ? 1024 : 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? YTILE : YMOD, top);
  plaster(g, rand, W, H, YELLOW, ['#efe3a0', '#ddd088', '#e9df9e']);
  P.band(0, PLINTH, '#8e897d');
  P.band(top - 0.5, top, '#e1d48a');
  P.band(top - 0.06, top, '#cfc39a');
  const ys = [];
  if (withWindows) {
    for (let k = 0; k < floors; k++) {
      const f = PLINTH + k * 3.2;
      ys.push(f + 2.55);
      for (let m = 0; m < 4; m++) {
        const x0 = m * YMOD + 0.7, x1 = x0 + 1.2, y0 = f + 0.9, y1 = f + 2.35;
        P.box(x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06, '#6b4a2f');
        pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#6b4a2f', CURTAINS);
        P.box(x0 - 0.2, x1 + 0.2, y1 + 0.12, y1 + 0.24, '#f3efe2'); // sunshade
        const gr = g.createLinearGradient(0, P.Y(y1 + 0.12), 0, P.Y(y1 - 0.35));
        gr.addColorStop(0, 'rgba(60,45,20,0.35)');
        gr.addColorStop(1, 'rgba(60,45,20,0)');
        g.fillStyle = gr;
        g.fillRect(P.X(x0 - 0.2), P.Y(y1 + 0.12), P.X(x1 + 0.2) - P.X(x0 - 0.2), P.Y(y1 - 0.35) - P.Y(y1 + 0.12));
        P.box(x0 - 0.1, x1 + 0.1, y0 - 0.1, y0 - 0.03, '#d8cf9c'); // sill
      }
    }
  }
  stains(g, P, rand, W, [...ys, top - 0.5], withWindows ? 18 : 4);
  return toTexture(c);
}

// Orange-red plaster, four storeys, white-framed windows (wings).
function wingTexture(withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? WTILE : WMOD, WING_TOP);
  plaster(g, rand, W, H, '#c4573d', ORANGE);
  P.band(0, PLINTH, '#7d6f64');
  for (let k = 1; k < WING_FLOORS; k++) P.band(wfl(k) - 0.05, wfl(k) + 0.08, 'rgba(120,40,25,0.25)'); // slab lines
  P.band(WING_TOP - 0.9, WING_TOP, '#d9cdb5'); // parapet
  P.band(WING_TOP - 0.07, WING_TOP, '#c7bba3');
  const ys = [WING_TOP - 0.9];
  if (withWindows) {
    for (let k = 0; k < WING_FLOORS; k++) {
      const f = wfl(k);
      ys.push(f + 2.6);
      for (let m = 0; m < 4; m++) {
        const x0 = m * WMOD + 0.95, x1 = x0 + 1.3, y0 = f + 0.95, y1 = f + 2.3;
        P.box(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, '#f1eee6'); // white frame
        pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#f4f2ec', CURTAINS);
        P.box(x0 - 0.3, x1 + 0.3, y1 + 0.2, y1 + 0.32, '#f4f1e9'); // sunshade
        const gr = g.createLinearGradient(0, P.Y(y1 + 0.2), 0, P.Y(y1 - 0.4));
        gr.addColorStop(0, 'rgba(50,20,10,0.4)');
        gr.addColorStop(1, 'rgba(50,20,10,0)');
        g.fillStyle = gr;
        g.fillRect(P.X(x0 - 0.3), P.Y(y1 + 0.2), P.X(x1 + 0.3) - P.X(x0 - 0.3), P.Y(y1 - 0.4) - P.Y(y1 + 0.2));
      }
    }
    P.box(WMOD * 2 - 0.05, WMOD * 2 + 0.05, PLINTH, WING_TOP - 1.0, '#8a8d8e'); // drainpipe
  }
  stains(g, P, rand, W, ys, withWindows ? 30 : 6);
  return toTexture(c);
}

// The mosaic wall (one image for its 15 m x 7.5 m): white stones on grey, a dark figure,
// green tiles along the bottom.
function mosaicTexture() {
  const W = 2048, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3301);
  const sx = W / MOSAIC_W, sy = H / HALL;
  const Y = (m) => (HALL - m) * sy;
  g.fillStyle = '#8c8e8d';
  g.fillRect(0, 0, W, H);
  // dark figure: a big rounded shape, like the photo's
  const inFigure = (x, y) => {
    const fx = (x / W - 0.58) / 0.2, fy = (y / H - 0.55) / 0.26;
    const head = ((x / W - 0.43) / 0.07) ** 2 + ((y / H - 0.36) / 0.12) ** 2 < 1;
    return fx * fx + fy * fy < 1 || head;
  };
  for (let i = 0; i < 2600; i++) {
    const x = rand() * W, y = rand() * Y(1.6);
    const r = (0.12 + rand() * 0.22) * sx;
    const dark = inFigure(x, y) ? rand() < 0.85 : rand() < 0.06;
    const tone = dark ? 55 + rand() * 45 : 205 + rand() * 45;
    g.fillStyle = 'rgba(112,114,113,0.9)'; // mortar round each stone
    g.beginPath();
    g.arc(x, y, r * 1.25, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgb(${tone | 0},${(tone * 0.99) | 0},${(tone * 0.96) | 0})`;
    g.beginPath();
    const n = 5 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rand() * 0.5, rr = r * (0.6 + rand() * 0.5);
      const px = x + Math.cos(a) * rr * 1.2, py = y + Math.sin(a) * rr;
      if (k === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }
  // green glazed tiles at the bottom
  g.fillStyle = '#1f5d36';
  g.fillRect(0, Y(1.6), W, 1.6 * sy);
  for (let x = 0; x < W; x += 0.3 * sx) {
    for (let y = Y(1.6); y < H; y += 0.3 * sy) {
      g.fillStyle = rand() < 0.5 ? '#2a7344' : '#185030';
      g.fillRect(x + 2, y + 2, 0.3 * sx - 4, 0.3 * sy - 4);
      if (rand() < 0.3) {
        g.fillStyle = 'rgba(190,230,200,0.25)';
        g.fillRect(x + 4, y + 4, 0.3 * sx * 0.4, 3);
      }
    }
  }
  g.fillStyle = '#bdbab2'; // coping and the line over the tiles
  g.fillRect(0, 0, W, 0.12 * sy);
  g.fillRect(0, Y(1.66), W, 0.06 * sy);
  grain(g, rand, W, H, 9000, 0.06);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Boards: row 0 the blue Hindi + English board, row 1 the small sign over the door.
function boardsTexture() {
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * 2);
  const blue = (y0) => {
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2a55bd');
    gr.addColorStop(1, '#183f9f');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
    g.strokeStyle = '#f2f4f8';
    g.lineWidth = 9;
    g.strokeRect(14, y0 + 14, W - 28, RH - 28);
  };
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const latin = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
  const line = (y0, hi, en) => {
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `700 150px ${deva}`;
    const wHi = hi ? g.measureText(hi).width : 0;
    g.font = `800 132px ${latin}`;
    const wEn = g.measureText(en).width;
    const gap = hi ? 70 : 0, total = wHi + gap + wEn;
    const k = Math.min(1, (W * 0.9) / total);
    g.save();
    g.translate(W / 2 - (total * k) / 2, y0 + RH / 2 + 6);
    g.scale(k, 1);
    if (hi) {
      g.font = `700 150px ${deva}`;
      g.fillText(hi, 0, 8);
    }
    g.font = `800 132px ${latin}`;
    g.fillText(en, wHi + gap, 4);
    g.restore();
  };
  blue(0);
  line(0, 'शिवालिक', 'SHIVALIK');
  blue(RH);
  line(RH, null, 'SHIVALIK HOUSE');
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// The standing sign: polished dark granite, SHIVALIK / HOUSE in raised gold letters.
function graniteTexture() {
  const W = 1024, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3303);
  g.fillStyle = '#2c2e31';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    const t = rand();
    g.fillStyle = t < 0.5 ? 'rgba(90,92,96,0.5)' : t < 0.8 ? 'rgba(20,20,22,0.6)' : 'rgba(160,160,165,0.35)';
    g.fillRect(rand() * W, rand() * H, 2 + rand() * 3, 2 + rand() * 3);
  }
  const sheen = g.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.08)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 190px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const gold = g.createLinearGradient(0, 0, 0, H);
  gold.addColorStop(0, '#f3dc8c');
  gold.addColorStop(0.3, '#c9a043');
  gold.addColorStop(0.55, '#f0d483');
  gold.addColorStop(0.8, '#b48a34');
  gold.addColorStop(1, '#e6c66f');
  const word = (text, y) => {
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillText(text, W / 2 + 7, y + 8);
    g.fillStyle = gold;
    g.fillText(text, W / 2, y);
  };
  word('SHIVALIK', H * 0.3);
  word('HOUSE', H * 0.72);
  return toTexture(c);
}

// Door with a glass top under the small canopy.
function doorTexture() {
  const W = 256, H = 320;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#1a1d1f';
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,225,170,0.12)';
  g.fillRect(W * 0.2, H * 0.25, W * 0.6, H * 0.75);
  g.fillStyle = '#5a3c29';
  g.fillRect(0, 0, W, 14);
  g.fillRect(0, 0, 14, H);
  g.fillRect(W - 14, 0, 14, H);
  g.fillRect(W / 2 - 6, 0, 12, H);
  g.fillRect(0, H * 0.55, W, 12);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    yellowLow: texMaterial(yellowTexture(LOW, 1, true, 3311)),
    yellowHall: texMaterial(yellowTexture(HALL, 2, true, 3312)),
    yellowPlainLow: texMaterial(yellowTexture(LOW, 1, false, 3313)),
    yellowPlainHall: texMaterial(yellowTexture(HALL, 2, false, 3314)),
    wing: texMaterial(wingTexture(true, 3315)),
    wingPlain: texMaterial(wingTexture(false, 3316)),
    mosaic: texMaterial(mosaicTexture()),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(), 0.45),
    granite: texMaterial(graniteTexture(), 0.4),
    door: texMaterial(doorTexture(), 0.3),
  };
  return mats;
}

// ---------- Layout ----------
// Keep the part of a ring where f(p) <= 0 (one straight cut).
function clipHalf(ring, f) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out.length >= 3 ? out : null;
}

// Front frame of the main block: s from the left (north) end of the front, o outward.
function frontOf(b) {
  const { ring, edges } = outline(b.polygon);
  const e = edges[b.styled.front];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  return {
    ring, edges, e, len: e.len,
    p: (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o],
    s: (pt) => (pt[0] - l[0]) * rx + (pt[1] - l[1]) * rz,
    o: (pt) => (pt[0] - l[0]) * e.nx + (pt[1] - l[1]) * e.nz,
  };
}

// Walls, parapet insides and roof of one piece (ring) of height top.
function box(B, ring, top, wallKey, plainKey, tile, minLen, skip, from = () => 0) {
  const edges = outline(ring).edges;
  alongRing(ring, edges, false, (a, c, nx, nz, len) => {
    if (skip && skip(a, c)) return;
    const y0 = from(a, c);
    const n = Math.round(len / (tile / 4));
    const key = len < minLen || n < 1 ? plainKey : wallKey;
    const u1 = key === plainKey ? len / (tile / 4) : n / 4;
    vquad(bucket(B, key), a, c, nx, nz, y0, top, 0, u1, y0 / top, 1);
  });
  const inner = offsetRing(ring, edges, -0.2);
  alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, top - PARAPET_IN, top, rgb('#d8cfb4')));
  ringFace(bucket(B, 'parts'), inner, ring, top, true, rgb('#cfc6ab'));
  cap(bucket(B, 'roof'), inner, top - PARAPET_IN, true, null, 8);
  return inner;
}

// ---------- Shell (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    if (b.styled.role === 'wing') {
      box(B, outline(b.polygon).ring, WING_TOP, 'wing', 'wingPlain', WTILE, 2.5);
    } else {
      const F = frontOf(b);
      const tall = clipHalf(F.ring, (pt) => F.s(pt) - MOSAIC_W);
      const low = clipHalf(F.ring, (pt) => MOSAIC_W - F.s(pt));
      const onCut = (a, c) => Math.abs(F.s(a) - MOSAIC_W) < 0.01 && Math.abs(F.s(c) - MOSAIC_W) < 0.01;
      const onFront = (a, c) => Math.abs(F.o(a)) < 0.05 && Math.abs(F.o(c)) < 0.05;
      // tall hall: the mosaic on its front, yellow elsewhere; the cut side only above the low roof
      box(B, tall, HALL, 'yellowHall', 'yellowPlainHall', YTILE, 2.0, onFront, (a, c) => (onCut(a, c) ? LOW : 0));
      vquad(bucket(B, 'mosaic'), F.p(0, 0), F.p(MOSAIC_W, 0), F.e.nx, F.e.nz, 0, HALL, 0, 1, 0, 1);
      box(B, low, LOW, 'yellowLow', 'yellowPlainLow', YTILE, 2.0, onCut);
    }
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'shivalik');
}

// ---------- Details ----------
function pot(P, x, z, rand) {
  const r = 0.17 + rand() * 0.07, h = 0.3 + rand() * 0.1;
  blob(P, new THREE.CylinderGeometry(r, r * 0.75, h, 12), x, h / 2, z, rand() < 0.3 ? '#2f6a48' : '#a5532f', 0.05, rand);
  blob(P, new THREE.IcosahedronGeometry(r * 1.4, 0), x, h + r * 0.9, z, rand() < 0.5 ? '#3f7d33' : '#4f8a3a', 0.2, rand);
}

// A parked motorbike, nose towards (fx, fz).
function motorbike(P, x, z, fx, fz, rand) {
  const col = ['#1c1c1e', '#8b1d1d', '#1d2f5a', '#3a3a3c'][Math.floor(rand() * 4)];
  const at = (a, w) => [x + fx * a - fz * w, z + fz * a + fx * w];
  const boxAt = (a0, a1, w, y0, y1, hex) => solid(P, [at(a0, -w), at(a1, -w), at(a1, w), at(a0, w)], y0, y1, hex);
  for (const a of [-0.65, 0.65]) {
    const geo = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 14);
    geo.rotateX(Math.PI / 2);
    geo.rotateY(Math.atan2(fx, fz) + Math.PI / 2);
    const [wx, wz] = at(a, 0);
    blob(P, geo, wx, 0.31, wz, '#141414');
  }
  boxAt(-0.55, 0.45, 0.13, 0.35, 0.72, col); // engine and body
  boxAt(-0.7, 0.05, 0.15, 0.72, 0.84, '#111111'); // seat
  boxAt(0.25, 0.6, 0.12, 0.72, 0.95, col); // tank and front
  boxAt(0.55, 0.62, 0.38, 1.05, 1.09, '#2a2a2a'); // handlebar
  boxAt(0.55, 0.62, 0.03, 0.4, 1.06, '#555555'); // fork
}

function details(scene, list) {
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3333);
  const P = bucket(B, 'parts');
  for (const b of list) {
    if (b.styled.role === 'wing') {
      for (const s of roofSpots(outline(b.polygon).ring, 2.2, 14, 2)) {
        solid(P, [[s.x - 1.6, s.z - 0.9], [s.x + 1.6, s.z - 0.9], [s.x + 1.6, s.z + 0.9], [s.x - 1.6, s.z + 0.9]], WING_TOP - PARAPET_IN, WING_TOP - PARAPET_IN + 0.45, '#8d8b86');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, WING_TOP - PARAPET_IN + 1.07, s.z, '#1d1e1f', 0.02, rand);
      }
      continue;
    }
    const F = frontOf(b);
    const { e, p } = F;
    // Blue board on top of the mosaic wall (its frame, then the face)
    solid(P, [p(0.5, 0.0), p(9.5, 0.0), p(9.5, 0.1), p(0.5, 0.1)], HALL - 1.25, HALL - 0.15, '#1c3a8f');
    vquad(bucket(B, 'boards'), p(0.5, 0.105), p(9.5, 0.105), e.nx, e.nz, HALL - 1.25, HALL - 0.15, 0, 1, 0.5, 1);
    // Door with a small canopy and its sign at the far (south) end of the yellow block
    const d0 = F.len - 4.2, d1 = F.len - 2.2;
    vquad(bucket(B, 'door'), p(d0, 0.03), p(d1, 0.03), e.nx, e.nz, PLINTH, 2.75, 0, 1, 0, 1);
    solid(P, [p(d0 - 0.7, 0), p(d1 + 0.7, 0), p(d1 + 0.7, 1.4), p(d0 - 0.7, 1.4)], 2.95, 3.12, '#efe9d6');
    vquad(bucket(B, 'boards'), p(d0 - 0.7, 1.41), p(d1 + 0.7, 1.41), e.nx, e.nz, 3.12, 3.5, 0, 1, 0, 0.5);
    solid(P, [p(d0 - 0.5, 0), p(d1 + 0.5, 0), p(d1 + 0.5, 1.2), p(d0 - 0.5, 1.2)], 0, 0.15, '#9a948a');
    floors.push({ polygon: [p(d0 - 0.5, 0), p(d1 + 0.5, 0), p(d1 + 0.5, 1.2), p(d0 - 0.5, 1.2)], y: 0.15 });
    // Paving in front, pots along the yellow wall, a hedge, the lamp post
    cap(P, [p(-1, 0.02), p(F.len + 1, 0.02), p(F.len + 1, 9), p(-1, 9)], 0.015, true, rgb('#b8b0a2'));
    for (let s = MOSAIC_W + 0.6; s < d0 - 0.8; s += 0.7 + rand() * 0.3) pot(P, ...p(s, 0.45 + rand() * 0.2), rand);
    for (let s = MOSAIC_W + 3; s < F.len - 0.5; s += 0.55) {
      const [x, z] = p(s, 9.6);
      blob(P, new THREE.IcosahedronGeometry(0.5 + rand() * 0.12, 0), x, 0.42, z, rand() < 0.5 ? '#2f6b2a' : '#3a7a30', 0.2, rand);
    }
    {
      const [x, z] = p(MOSAIC_W + 2.5, 5.2);
      blob(P, new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), x, 2.1, z, '#1b1c1d');
      blob(P, new THREE.CylinderGeometry(0.16, 0.12, 0.25, 8), x, 4.25, z, '#1b1c1d');
      blob(P, new THREE.CylinderGeometry(0.2, 0.16, 0.45, 8), x, 4.6, z, '#f4f1e2');
      blob(P, new THREE.ConeGeometry(0.28, 0.25, 8), x, 4.95, z, '#1b1c1d');
      colliders.push([[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]]);
    }
    // Motorbikes parked in front of the mosaic, noses to the wall
    for (const s of [2.2, 3.4, 4.6, 7.8]) motorbike(P, ...p(s + (rand() - 0.5) * 0.3, 2.2), -e.nx, -e.nz, rand);
    // Tanks on the hall roof
    for (const s of roofSpots(clipHalf(F.ring, (pt) => F.s(pt) - MOSAIC_W), 2.2, 10, 1)) {
      for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, HALL - PARAPET_IN + 0.62, s.z, '#1d1e1f', 0.02, rand);
    }
    avoid.push([p(-1, 0), p(F.len + 1, 0), p(F.len + 1, 12), p(-1, 12)]);
    // The standing "SHIVALIK HOUSE" sign by the road (b.styled.sign), facing b.styled.signFaces
    const [sx, sz] = b.styled.sign, [tx, tz] = b.styled.signFaces;
    let fx = tx - sx, fz = tz - sz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const at = (w, d) => [sx + fz * w + fx * d, sz - fx * w + fz * d];
    solid(P, [at(-1.6, -0.35), at(1.6, -0.35), at(1.6, 0.35), at(-1.6, 0.35)], 0, 0.3, '#9c9890'); // plinth
    solid(P, [at(-1.4, -0.18), at(1.4, -0.18), at(1.4, 0.18), at(-1.4, 0.18)], 0.3, 1.68, '#2c2e31'); // granite slab
    vquad(bucket(B, 'granite'), at(-1.4, 0.185), at(1.4, 0.185), fx, fz, 0.3, 1.68, 0, 1, 0, 1);
    for (let w = -1.5; w <= 1.5; w += 0.3) {
      const [x, z] = at(w, 0.75);
      blob(P, new THREE.IcosahedronGeometry(0.22, 0), x, 0.12, z, '#4a8a36', 0.2, rand); // low plants in front
    }
    colliders.push([at(-1.6, -0.35), at(1.6, -0.35), at(1.6, 0.35), at(-1.6, 0.35)]);
    avoid.push([at(-3, -2), at(3, -2), at(3, 3), at(-3, 3)]);
  }
  const meshes = meshesOf(B, materials(), null, 'shivalik-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const shivalik = { shell, details };
