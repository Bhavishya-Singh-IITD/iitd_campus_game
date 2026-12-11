// Hostels built from the owner's photo of Jwalamukhi (11 Dec 2026): Jwalamukhi first, then
// Aravali, Karakoram and Nilgiri in the same design with their own names (hostelLayout.js
// has the layout and the list).
// - buildHostelShells (called by campus.js): walls and roofs. Red brick with cream bands
//   at every floor, window pairs with a cream pier and vent windows over them, a cream
//   parapet, drainpipes; laid in world metres, so nothing stretches. The front part has
//   two storeys like the photo, the wings four, with a step wall where they meet.
// - createHostels (called by main.js): cream sunshades over every window pair, the
//   entrance canopy on square columns with glass doors under it, the blue name board with
//   a floodlight, a brick planter with shrubs, potted plants, a notice board (and the
//   K.P. Photo Shop sign at Jwalamukhi, as in the photo), black water tanks on the roofs.
//   Returns colliders, floors (the canopy's floor) and avoid (no trees in front).
// Textures are drawn on canvases (no image files). Sizes are read off the photo, not
// measured (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import {
  HOSTELS, MODULE, WIN, CANOPY, BOARD, LOW_TOP, HIGH_TOP, LOW_FLOORS, HIGH_FLOORS, PLINTH, PARAPET_IN,
  floorLevel, hostelPlan, moduleLayout, wallEnds, insideRing,
} from './hostelLayout.js';

const TILE = 4 * MODULE.period; // m of wall in one copy of a window texture (4 modules)
const PLAIN_TILE = MODULE.period; // m of wall in one copy of a plain brick texture

// ---------- Colours (photo) ----------
const BRICKS = ['#a4482f', '#9a422b', '#ad5235', '#93402c', '#a84d34', '#b05a3c', '#8f3f2b', '#a3503a', '#984530', '#b4603f'];
const MORTAR = '#b7a596';
const CREAM = '#e8dcc3';
const FRAME = '#cfc9bd'; // window frames: off-white
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4', '#e3d2bd', '#8fa6bf', '#d9c7a3'];

// ---------- Textures ----------
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = MORTAR;
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * sx)));
  const bw = W / n, ch = 0.075 * sy; // brick length and course height (px); whole bricks per copy
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      g.fillStyle = BRICKS[Math.floor(rand() * BRICKS.length)];
      g.fillRect(x + 0.7, y - ch + 1, bw - 1.4, ch - 1.6);
      if (rand() < 0.25) {
        g.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,230,210,0.07)';
        g.fillRect(x + 0.7, y - ch + 1, bw - 1.4, ch - 1.6);
      }
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 60000), 20, 120, 0.12);
  grain(g, rand, W, H, Math.round((W * H) / 90), 0.07);
}

// Cream concrete from y0 to y1 (m) across the copy, with a soft shadow under it.
function creamBand(P, g, rand, W, y0, y1, shade = true) {
  P.band(y0, y1, CREAM);
  for (let i = 0; i < 6; i++) {
    const x = rand() * W, w = 40 + rand() * 200;
    g.fillStyle = `rgba(120,100,70,${0.03 + rand() * 0.05})`;
    g.fillRect(x, P.Y(y1), w, P.Y(y0) - P.Y(y1));
  }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(0, P.Y(y1), W, Math.max(1, P.sy * 0.03)); // light top edge
  if (shade) {
    const gr = g.createLinearGradient(0, P.Y(y0), 0, P.Y(y0 - 0.3));
    gr.addColorStop(0, 'rgba(40,20,10,0.35)');
    gr.addColorStop(1, 'rgba(40,20,10,0)');
    g.fillStyle = gr;
    g.fillRect(0, P.Y(y0), W, P.Y(y0 - 0.3) - P.Y(y0));
  }
}

// One window pair centred at cx (m) on floor k.
function windowPair(P, g, rand, cx, k) {
  const f = floorLevel(k);
  const { width, win } = MODULE;
  const sill = f + (k === 0 ? WIN.sillGround : WIN.sill);
  const head = f + WIN.head, v0 = f + WIN.vent[0], v1 = f + WIN.vent[1];
  const x0 = cx - width / 2, x1 = cx + width / 2;
  // cream frame round both windows, the pier between them and the vents over the sunshade
  P.box(x0, x1, sill - 0.08, v1 + 0.09, CREAM);
  g.fillStyle = 'rgba(60,40,25,0.18)';
  g.fillRect(P.X(x1) - 3, P.Y(v1 + 0.09), 3, P.Y(sill - 0.08) - P.Y(v1 + 0.09)); // shade on one side
  for (const [a, b] of [[x0 + 0.1, x0 + 0.1 + win], [x1 - 0.1 - win, x1 - 0.1]]) {
    pane(g, rand, P.X(a), P.Y(head), P.X(b) - P.X(a), P.Y(sill) - P.Y(head), FRAME, CURTAINS);
    pane(g, rand, P.X(a), P.Y(v1), P.X(b) - P.X(a), P.Y(v0) - P.Y(v1), FRAME, CURTAINS);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(P.X(a), P.Y(sill), P.X(b) - P.X(a), Math.max(1, P.sy * 0.025)); // sill edge
  }
  // the 3D sunshade's shadow on the wall and windows below it
  const gr = g.createLinearGradient(0, P.Y(head), 0, P.Y(head - 0.55));
  gr.addColorStop(0, 'rgba(25,15,10,0.45)');
  gr.addColorStop(1, 'rgba(25,15,10,0)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0 - 0.12), P.Y(head), P.X(x1 + 0.12) - P.X(x0 - 0.12), P.Y(head - 0.55) - P.Y(head));
  P.box(x0 - 0.1, x1 + 0.1, head, f + WIN.hood[1], CREAM); // behind the sunshade
}

// Grey rainwater pipe from the plinth up to the parapet at x (m).
function drainpipe(P, g, x, top) {
  P.box(x - 0.05, x + 0.05, PLINTH, top - 0.25, '#8a8d8e');
  P.box(x + 0.02, x + 0.05, PLINTH, top - 0.25, 'rgba(0,0,0,0.25)');
  P.box(x + 0.05, x + 0.1, PLINTH, top - 0.25, 'rgba(0,0,0,0.12)');
  for (let y = PLINTH + 0.8; y < top - 0.5; y += 1.6) P.box(x - 0.08, x + 0.08, y, y + 0.05, '#6f7273');
  P.box(x - 0.12, x + 0.12, top - 0.45, top - 0.25, '#808384'); // hopper under the parapet
}

// Wall texture for a wall `floors` storeys tall (one copy: TILE m wide, top at the parapet).
// withWindows false: plain brick (short walls), PLAIN_TILE m wide.
function wallTexture(floors, withWindows, seed) {
  const top = floorLevel(floors) + 1.0;
  const tileW = withWindows ? TILE : PLAIN_TILE;
  const W = withWindows ? 2048 : 512, H = floors > 2 ? 2048 : 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, tileW, top);
  bricks(g, rand, W, H, P.sx, P.sy);
  // Rain stains under the bands
  for (let i = 0; i < (withWindows ? 26 : 6); i++) {
    const x = rand() * W, yk = 1 + Math.floor(rand() * floors);
    const y = Math.min(top - 1.35, floorLevel(yk) + WIN.band[0]);
    const len = (0.6 + rand() * 1.6) * P.sy;
    const gr = g.createLinearGradient(0, P.Y(y), 0, P.Y(y) + len);
    gr.addColorStop(0, 'rgba(30,20,15,0.22)');
    gr.addColorStop(1, 'rgba(30,20,15,0)');
    g.fillStyle = gr;
    g.fillRect(x, P.Y(y), 4 + rand() * 18, len);
  }
  // Plinth
  P.band(0, PLINTH, '#7c6d60');
  P.band(PLINTH - 0.04, PLINTH, '#9a8b7c');
  // Cream bands at the upper floors and the parapet
  for (let k = 1; k < floors; k++) creamBand(P, g, rand, W, floorLevel(k) + WIN.band[0], floorLevel(k) + WIN.band[1]);
  creamBand(P, g, rand, W, floorLevel(floors) + WIN.band[0], top);
  P.band(top - 0.07, top, '#cfc3aa'); // coping
  if (withWindows) {
    for (let m = 0; m < 4; m++) {
      const cx = (m + 0.5) * MODULE.period;
      for (let k = 0; k < floors; k++) windowPair(P, g, rand, cx, k);
    }
    drainpipe(P, g, MODULE.period + 0.55, top - 1.35);
    drainpipe(P, g, 3 * MODULE.period - 0.6, top - 1.35);
  }
  grain(g, rand, W, H, 8000, 0.04);
  return toTexture(c);
}

// Blue name board (photo): Hindi and English on one line, white text, thin white border.
// All boards on one canvas, one row each (row = order in HOSTELS).
const BOARD_ROWS = 8;
function boardTexture(list) {
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * BOARD_ROWS);
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const latin = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
  list.forEach((h, row) => {
    const y0 = row * RH;
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2b52b6');
    gr.addColorStop(1, '#1d3f9c');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
    g.strokeStyle = '#f2f4f8';
    g.lineWidth = 9;
    g.strokeRect(14, y0 + 14, W - 28, RH - 28);
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.font = `700 150px ${deva}`;
    const wHi = g.measureText(h.hi).width;
    g.font = `800 132px ${latin}`;
    const wEn = g.measureText(h.en).width;
    const gap = 70, total = wHi + gap + wEn, room = W * 0.9;
    const k = Math.min(1, room / total);
    g.save();
    g.translate(W / 2 - (total * k) / 2, y0 + RH / 2 + 6);
    g.scale(k, 1);
    g.font = `700 150px ${deva}`;
    g.textAlign = 'left';
    g.fillText(h.hi, 0, 8);
    g.font = `800 132px ${latin}`;
    g.fillText(h.en, wHi + gap, 4);
    g.restore();
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Glass doors under the canopy (photo): dark wooden frames, four leaves, a transom.
function doorsTexture() {
  const W = 1024, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(77);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2a3034');
  gr.addColorStop(1, '#14181a');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(200,210,215,${0.03 + rand() * 0.05})`;
    const x = rand() * W;
    g.fillRect(x, 0, 20 + rand() * 60, H);
  }
  const wood = '#4a3426', m = 16;
  g.fillStyle = wood;
  g.fillRect(0, 0, W, m * 1.4);
  g.fillRect(0, H - m * 1.2, W, m * 1.2);
  g.fillRect(0, 0, m * 1.4, H);
  g.fillRect(W - m * 1.4, 0, m * 1.4, H);
  g.fillRect(0, H * 0.2, W, m); // transom
  for (let i = 1; i < 4; i++) g.fillRect((i * W) / 4 - m / 2, H * 0.2, m, H);
  for (let i = 0; i < 4; i++) g.fillRect((i * W) / 4, H * 0.62, W / 4, m * 0.8); // rails
  g.fillStyle = '#c9a54a';
  for (const x of [W / 4 - 26, W / 4 + 14, (3 * W) / 4 - 26, (3 * W) / 4 + 14]) g.fillRect(x, H * 0.5, 12, 70); // handles
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Notice board (left half) and the K.P. Photo Shop sign (right half) on one canvas.
function noticeTexture() {
  const W = 1024, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(91);
  // Notice board: white, thin frame, two blue labels near the bottom (photo)
  g.fillStyle = '#5b5f62';
  g.fillRect(0, 0, 512, H);
  g.fillStyle = '#f1f2ee';
  g.fillRect(10, 10, 492, H - 20);
  g.fillStyle = 'rgba(80,90,100,0.35)';
  for (let y = 60; y < 330; y += 22) g.fillRect(50 + rand() * 30, y, 300 + rand() * 110, 7);
  g.fillStyle = '#2f55a8';
  g.fillRect(60, 380, 170, 50);
  g.fillRect(282, 380, 170, 50);
  // K.P. Photo Shop sign (photo): white board, red and blue writing
  const x0 = 512;
  g.fillStyle = '#d8dad6';
  g.fillRect(x0, 0, 512, H);
  g.fillStyle = '#fbfbf8';
  g.fillRect(x0 + 8, 8, 496, H - 16);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#c3262e';
  g.font = '800 54px "Arial Black", Arial, sans-serif';
  g.fillText('K.P. PHOTO SHOP', x0 + 256, 70);
  g.fillStyle = '#1d3f8f';
  g.font = '800 72px "Arial Black", Arial, sans-serif';
  g.fillText('STATIONERY', x0 + 256, 160);
  g.fillStyle = 'rgba(60,60,70,0.55)';
  for (let y = 225; y < 360; y += 30) g.fillRect(x0 + 60 + rand() * 20, y, 350 + rand() * 40, 9);
  g.fillStyle = '#2f55a8';
  g.fillRect(x0 + 8, H - 110, 496, 102);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Inner side of the parapet, seen from above: plain cream concrete (4 m x 4 m per copy).
function parapetTexture() {
  const N = 256;
  const { c, g } = makeCanvas(N, N);
  const rand = random(2105);
  g.fillStyle = '#ddd2ba';
  g.fillRect(0, 0, N, N);
  patches(g, rand, N, N, 10, 10, 60, 0.12);
  grain(g, rand, N, N, 2500, 0.06);
  return toTexture(c, true);
}

// ---------- Materials ----------
let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    wallLow: texMaterial(wallTexture(LOW_FLOORS, true, 2101)),
    wallHigh: texMaterial(wallTexture(HIGH_FLOORS, true, 2102)),
    plainLow: texMaterial(wallTexture(LOW_FLOORS, false, 2103)),
    plainHigh: texMaterial(wallTexture(HIGH_FLOORS, false, 2104)),
    roof: facadeMaterials().roof,
    parapet: texMaterial(parapetTexture(), 0.2),
  };
  return mats;
}

// Vertex-coloured parts that glow a little in their own colour, like the textured walls.
let partsMat = null;
export function partsMaterial() {
  if (partsMat) return partsMat;
  partsMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  partsMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.3;'
    );
  };
  return partsMat;
}

// ---------- Geometry buckets ----------
export function bucket(B, key) {
  return (B[key] ||= { pos: [], nor: [], uv: [], col: [] });
}

export function tri(bk, a, b, c, n, ua, ub, uc) {
  bk.pos.push(...a, ...b, ...c);
  bk.nor.push(...n, ...n, ...n);
  bk.uv.push(...ua, ...ub, ...uc);
}

export function geometryOf(bk, withColor = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
  if (withColor) geo.setAttribute('color', new THREE.Float32BufferAttribute(bk.col, 3));
  else geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

// Wall quad from a to b, y0..y1, facing (nx, nz); u from uOf(s) (s = m from the left end).
function wallQuad(bk, a, b, nx, nz, y0, y1, top, uOf) {
  const { l, r, rx, rz } = wallEnds(a, b, nx, nz);
  const s = (p) => (p[0] - l[0]) * rx + (p[1] - l[1]) * rz;
  const ul = uOf(s(l)), ur = uOf(s(r));
  const n = [nx, 0, nz];
  const BL = [l[0], y0, l[1]], BR = [r[0], y0, r[1]], TR = [r[0], y1, r[1]], TL = [l[0], y1, l[1]];
  tri(bk, BL, BR, TR, n, [ul, y0 / top], [ur, y0 / top], [ur, y1 / top]);
  tri(bk, BL, TR, TL, n, [ul, y0 / top], [ur, y1 / top], [ul, y1 / top]);
}

// Flat roof over a convex polygon at height y.
function roofCap(bk, poly, y) {
  const P = (p) => [p[0], y, p[1]];
  const U = (p) => [p[0] / 8, p[1] / 8];
  for (let i = 1; i + 1 < poly.length; i++) {
    const a = poly[0];
    let b = poly[i], c = poly[i + 1];
    const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (ny <= 0) [b, c] = [c, b];
    tri(bk, P(a), P(b), P(c), [0, 1, 0], U(a), U(b), U(c));
  }
}

function triArea(a, b, c) {
  return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
}

// ---------- Shells: walls and roofs (campus.js) ----------
// Returns one mesh per material, with the picking data campus.js uses (Option+click).
export function buildHostelShells(buildings) {
  const B = {};
  const owners = {};
  for (const b of buildings) {
    const plan = hostelPlan(b.polygon, b.hostel);
    const before = Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v.pos.length]));
    const addWall = (w, y0) => {
      const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      const lay = moduleLayout(len);
      const high = w.top > LOW_TOP + 0.01;
      const key = (lay ? 'wall' : 'plain') + (high ? 'High' : 'Low');
      wallQuad(bucket(B, key), w.a, w.b, w.nx, w.nz, y0, w.top, w.top, lay ? lay.u : (s) => s / PLAIN_TILE);
    };
    for (const w of plan.walls) addWall(w, 0);
    for (const w of plan.steps) addWall(w, w.y0);
    // Inner side of the parapets, round each roof (the roofs lie PARAPET_IN lower)
    const inner = (w, nx, nz) => wallQuad(bucket(B, 'parapet'), w.a, w.b, nx, nz, w.top - PARAPET_IN, w.top, 4, (s) => s / 4);
    for (const w of plan.walls) inner(w, -w.nx, -w.nz);
    for (const w of plan.steps) inner(w, -w.nx, -w.nz);
    // Roof: the outline cut into triangles, each cut by the line between the two heights
    const tris = THREE.ShapeUtils.triangulateShape(plan.ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of tris) {
      const t = [plan.ring[i], plan.ring[j], plan.ring[k]];
      const lo = plan.clip(t, true), hi = plan.clip(t, false);
      if (lo) roofCap(bucket(B, 'roof'), lo, LOW_TOP - PARAPET_IN);
      if (hi) roofCap(bucket(B, 'roof'), hi, HIGH_TOP - PARAPET_IN);
    }
    for (const [k, v] of Object.entries(B)) {
      if (v.pos.length !== (before[k] || 0)) (owners[k] ||= []).push({ b, end: v.pos.length / 9 });
    }
  }
  const m = materials();
  const meshes = [];
  for (const [k, bk] of Object.entries(B)) {
    const mesh = new THREE.Mesh(geometryOf(bk), m[k]);
    mesh.name = `hostel-${k}`;
    const list = owners[k] || [];
    mesh.userData = { faceEnds: Uint32Array.from(list.map((o) => o.end)), buildings: list.map((o) => o.b) };
    meshes.push(mesh);
  }
  return { meshes };
}

// ---------- Details ----------
// Coloured solids, all in one mesh. Boxes are given by 4 corners [x, z] (any order round).
function colorArr(hex) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

export function solid(bk, ring, y0, y1, hex) {
  const col = colorArr(hex);
  const quad = (a, b, c, d, n) => {
    bk.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) {
      bk.nor.push(...n);
      bk.col.push(...col);
    }
  };
  // make the ring counter-clockwise seen from above (x right, z down on the map)
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  const R = area > 0 ? ring : [...ring].reverse();
  for (let i = 0; i < R.length; i++) {
    const p = R[i], q = R[(i + 1) % R.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const n = [(q[1] - p[1]) / len, 0, -(q[0] - p[0]) / len];
    quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], n);
  }
  for (let i = 1; i + 1 < R.length; i++) {
    const a = R[0], b = R[i], c = R[i + 1];
    bk.pos.push(a[0], y1, a[1], c[0], y1, c[1], b[0], y1, b[1]);
    bk.pos.push(a[0], y0, a[1], b[0], y0, b[1], c[0], y0, c[1]);
    for (let k = 0; k < 3; k++) { bk.nor.push(0, 1, 0); bk.col.push(...col); }
    for (let k = 0; k < 3; k++) { bk.nor.push(0, -1, 0); bk.col.push(...col); }
  }
}

// Any geometry, coloured, moved to (x, y, z).
export function blob(bk, geo, x, y, z, hex, jitter = 0, rand = Math.random) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  const base = new THREE.Color(hex);
  for (let i = 0; i < p.count; i += 3) {
    const c = base.clone().offsetHSL(0, 0, (rand() - 0.5) * jitter);
    for (let k = 0; k < 3; k++) {
      bk.pos.push(p.getX(i + k) + x, p.getY(i + k) + y, p.getZ(i + k) + z);
      bk.nor.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k));
      bk.col.push(c.r, c.g, c.b);
    }
  }
  if (g !== geo) g.dispose();
  geo.dispose();
}

// Textured flat panel facing (nx, nz): corners from the wall frame, uv rectangle given.
export function panel(bk, p0, p1, y0, y1, n, [u0, v0, u1, v1]) {
  const A = [p0[0], y0, p0[1]], Bp = [p1[0], y0, p1[1]], C = [p1[0], y1, p1[1]], D = [p0[0], y1, p0[1]];
  tri(bk, A, Bp, C, n, [u0, v0], [u1, v0], [u1, v1]);
  tri(bk, A, C, D, n, [u0, v0], [u1, v1], [u0, v1]);
}

// Window modules of a wall, as world positions: { x, z, width, s }.
function modulesOf(w) {
  const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const lay = moduleLayout(len);
  if (!lay) return [];
  const { l, rx, rz } = wallEnds(w.a, w.b, w.nx, w.nz);
  return lay.modules.map((m) => ({ x: l[0] + rx * m.s, z: l[1] + rz * m.s, width: m.width, s: m.s, rx, rz }));
}

export function createHostels(scene, data) {
  const list = data.buildings.filter((b) => b.hostel);
  if (!list.length) return { colliders: [], floors: [], avoid: [] };
  const order = Object.values(HOSTELS);
  const parts = {};
  const boards = {}, doors = {}, notices = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(4242);
  const hood = WIN.hood;

  for (const b of list) {
    const h = b.hostel;
    const plan = hostelPlan(b.polygon, h);
    const P = bucket(parts, 'p');
    const [ox, oz] = plan.out; // outward from the front
    const at = plan.at;
    const box = (t0, t1, d0, d1, y0, y1, hex) => solid(P, [at(t0, d0), at(t1, d0), at(t1, d1), at(t0, d1)], y0, y1, hex);
    const toBoard = plan.tBoard >= plan.tFront ? 1 : -1;
    const cw = CANOPY.width / 2;
    const underCanopy = (t) => Math.abs(t - plan.tFront) < cw + 0.4;

    // Sunshades over every window pair (3D), on every floor of every wall
    const shade = (m, nx, nz, k, frontWall) => {
      const f = floorLevel(k);
      if (k === 0 && frontWall && underCanopy(m.s)) return; // under the canopy
      const hw = m.width / 2 + 0.12, d = 0.5;
      const ring = [
        [m.x - m.rx * hw, m.z - m.rz * hw],
        [m.x + m.rx * hw, m.z + m.rz * hw],
        [m.x + m.rx * hw + nx * d, m.z + m.rz * hw + nz * d],
        [m.x - m.rx * hw + nx * d, m.z - m.rz * hw + nz * d],
      ];
      solid(P, ring, f + hood[0], f + hood[1], CREAM);
    };
    for (const w of plan.walls) {
      const floorsHere = w.top > LOW_TOP + 0.01 ? HIGH_FLOORS : LOW_FLOORS;
      const frontWall = Math.abs(w.nx - ox) < 1e-6 && Math.abs(w.nz - oz) < 1e-6 && Math.abs(plan.w(w.a)) < 0.01 && Math.abs(plan.w(w.b)) < 0.01;
      for (const m of modulesOf(w)) for (let k = 0; k < floorsHere; k++) shade(m, w.nx, w.nz, k, frontWall);
    }
    for (const w of plan.steps) for (const m of modulesOf(w)) for (let k = LOW_FLOORS; k < HIGH_FLOORS; k++) shade(m, w.nx, w.nz, k, false);

    // Entrance: canopy on two square columns, granite floor, glass doors
    const t0 = plan.tFront - cw, t1 = plan.tFront + cw, dep = CANOPY.depth, col = CANOPY.column;
    box(t0, t1, 0, dep, CANOPY.y0, CANOPY.y1, CREAM);
    box(t0 + 0.05, t1 - 0.05, 0, dep - 0.05, CANOPY.y0 - 0.02, CANOPY.y0, '#d9cfb8'); // underside
    for (const tc of [t0 + col / 2 + 0.05, t1 - col / 2 - 0.05]) {
      box(tc - col / 2, tc + col / 2, dep - col - 0.05, dep - 0.05, 0.12, CANOPY.y0, CREAM);
      colliders.push([at(tc - col / 2, dep - col - 0.05), at(tc + col / 2, dep - col - 0.05), at(tc + col / 2, dep - 0.05), at(tc - col / 2, dep - 0.05)]);
    }
    box(t0, t1, 0, dep, 0, 0.12, '#5e5a55');
    box(t0 + 0.4, t1 - 0.4, dep, dep + 0.35, 0, 0.06, '#6a6660'); // step
    floors.push({ polygon: [at(t0, 0), at(t1, 0), at(t1, dep), at(t0, dep)], y: 0.12 });
    panel(bucket(doors, 'd'), at(plan.tFront - 2.8, 0.04), at(plan.tFront + 2.8, 0.04), 0.12, 2.97, [ox, 0, oz], [0, 0, 1, 1]);
    // dark recess round the doors
    box(plan.tFront - 3.0, plan.tFront - 2.8, 0, 0.1, 0.12, 3.0, '#3a2f28');
    box(plan.tFront + 2.8, plan.tFront + 3.0, 0, 0.1, 0.12, 3.0, '#3a2f28');
    box(plan.tFront - 3.0, plan.tFront + 3.0, 0, 0.1, 2.97, 3.0, '#3a2f28');

    // Name board on the parapet, with a floodlight on top
    const row = Math.max(0, order.indexOf(h));
    const bw = BOARD.width / 2, by0 = BOARD.y0, by1 = BOARD.y0 + BOARD.height;
    box(plan.tBoard - bw, plan.tBoard + bw, 0, 0.1, by0, by1, '#1d3f9c');
    const v0 = 1 - (row + 1) / BOARD_ROWS, v1 = 1 - row / BOARD_ROWS;
    panel(bucket(boards, 'b'), at(plan.tBoard - bw + 0.01, 0.105), at(plan.tBoard + bw - 0.01, 0.105), by0 + 0.01, by1 - 0.01, [ox, 0, oz], [0, v0, 1, v1]);
    box(plan.tBoard - 0.04, plan.tBoard + 0.04, 0, 0.5, LOW_TOP - 0.05, LOW_TOP + 0.04, '#3c3c3c'); // arm
    box(plan.tBoard - 0.22, plan.tBoard + 0.22, 0.42, 0.62, LOW_TOP - 0.1, LOW_TOP + 0.18, '#2f3133'); // lamp

    // Planter along the front on the board's side, shrubs in it, green pots in front
    const pa = plan.tFront + toBoard * (cw + 0.7);
    const pb = toBoard > 0 ? Math.min(plan.frontLen - 1.2, plan.tBoard + 11) : Math.max(1.2, plan.tBoard - 11);
    const [p0, p1] = pa < pb ? [pa, pb] : [pb, pa];
    if (p1 - p0 > 2) {
      box(p0, p1, 0, 1.15, 0, 0.62, '#a24a33');
      box(p0 - 0.03, p1 + 0.03, -0.0, 1.18, 0.62, 0.68, '#86402c');
      box(p0 + 0.1, p1 - 0.1, 0.1, 1.05, 0.68, 0.7, '#4b3627');
      colliders.push([at(p0, 0), at(p1, 0), at(p1, 1.2), at(p0, 1.2)]);
      for (let t = p0 + 0.6; t < p1 - 0.4; t += 0.9 + rand() * 0.5) {
        const r = 0.32 + rand() * 0.3;
        const geo = new THREE.IcosahedronGeometry(r, 1);
        geo.scale(1, 0.75 + rand() * 0.5, 1);
        const [x, z] = at(t, 0.55 + (rand() - 0.5) * 0.3);
        blob(P, geo, x, 0.7 + r * 0.55, z, ['#3f6b2f', '#4d7a35', '#2f5a28', '#5a8a3c'][Math.floor(rand() * 4)], 0.08, rand);
      }
      for (let t = p0 + 1.2; t < p1 - 0.5; t += 3.4) {
        const [x, z] = at(t, 1.75);
        blob(P, new THREE.CylinderGeometry(0.27, 0.2, 0.46, 10), x, 0.23, z, '#2e5e3a', 0.05, rand);
        for (let k = 0; k < 7; k++) {
          const leaf = new THREE.ConeGeometry(0.08, 0.95, 4);
          leaf.translate(0, 0.47, 0);
          leaf.rotateZ(0.35 + rand() * 0.45);
          leaf.rotateY((k / 7) * Math.PI * 2 + rand() * 0.4);
          blob(P, leaf, x, 0.44, z, '#4a8a3a', 0.15, rand);
        }
      }
      avoid.push([at(p0, 0), at(p1, 0), at(p1, 2.2), at(p0, 2.2)]);
    }
    // Terracotta pots with flowers round the canopy's outer column (board side)
    const tcol = toBoard > 0 ? t1 - col / 2 - 0.05 : t0 + col / 2 + 0.05;
    for (let i = 0; i < 6; i++) {
      const [x, z] = at(tcol + toBoard * (0.5 + (i % 3) * 0.55), dep - 0.6 - Math.floor(i / 3) * 0.6);
      blob(P, new THREE.CylinderGeometry(0.2, 0.15, 0.32, 9), x, 0.28, z, '#b5643c', 0.06, rand);
      blob(P, new THREE.IcosahedronGeometry(0.22, 0), x, 0.6, z, '#3e7a33', 0.1, rand);
      blob(P, new THREE.IcosahedronGeometry(0.11, 0), x, 0.72, z, ['#d9568f', '#c8323a', '#f2f0ea', '#e07ab0'][i % 4], 0.05, rand);
    }

    // Notice board (and the K.P. Photo Shop sign at Jwalamukhi) on brick between windows
    const frontMods = moduleLayout(plan.frontLen);
    if (frontMods && frontMods.modules.length > 2) {
      const gaps = frontMods.modules.slice(1).map((m, i) => (m.s + frontMods.modules[i].s) / 2);
      const pickGap = (target) => gaps.reduce((best, g) => (Math.abs(g - target) < Math.abs(best - target) ? g : best), gaps[0]);
      const nb = pickGap(plan.tBoard + toBoard * 3);
      if (!underCanopy(nb)) panel(bucket(notices, 'n'), at(nb - 0.8, 0.03), at(nb + 0.8, 0.03), 1.25, 2.4, [ox, 0, oz], [0, 0, 0.5, 1]);
      if (h.shopSign) {
        const ks = pickGap(plan.tFront + toBoard * (cw + 2.5));
        if (!underCanopy(ks) && ks !== nb) panel(bucket(notices, 'n'), at(ks - 0.6, 0.06), at(ks + 0.6, 0.06), 1.05, 2.55, [ox, 0, oz], [0.5, 0, 1, 1]);
      }
    }

    // Side doors at the ends of the wings: walls 8-16 m long with outward corners at both
    // ends get a door in the brick between two window pairs, a small sunshade and a step.
    let area2 = 0;
    plan.ring.forEach((p, i) => {
      const q = plan.ring[(i + 1) % plan.ring.length];
      area2 += p[0] * q[1] - q[0] * p[1];
    });
    const E = plan.edges;
    let nDoors = 0;
    for (let i = 0; i < E.length && nDoors < 8; i++) {
      const e = E[i], pv = E[(i + E.length - 1) % E.length], nx = E[(i + 1) % E.length];
      if (e === plan.front || e.len < 8 || e.len > 16) continue;
      const turn = (d1, d2) => Math.sign(d1.dx * d2.dz - d1.dz * d2.dx) === Math.sign(area2);
      if (!turn(pv, e) || !turn(e, nx)) continue;
      const lay = moduleLayout(e.len);
      if (!lay || lay.modules.length < 2) continue;
      const gaps = lay.modules.slice(1).map((m, k) => (m.s + lay.modules[k].s) / 2);
      const sd = gaps.reduce((b, g) => (Math.abs(g - e.len / 2) < Math.abs(b - e.len / 2) ? g : b), gaps[0]);
      const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
      const W = (s, d) => [l[0] + rx * s + e.nx * d, l[1] + rz * s + e.nz * d];
      const sb = (s0, s1, d0, d1, y0, y1, hex) => solid(P, [W(s0, d0), W(s1, d0), W(s1, d1), W(s0, d1)], y0, y1, hex);
      panel(bucket(doors, 'd'), W(sd - 0.8, 0.04), W(sd + 0.8, 0.04), 0.15, 2.55, [e.nx, 0, e.nz], [0.25, 0, 0.75, 1]);
      sb(sd - 0.95, sd - 0.8, 0, 0.1, 0, 2.62, '#3a2f28');
      sb(sd + 0.8, sd + 0.95, 0, 0.1, 0, 2.62, '#3a2f28');
      sb(sd - 0.95, sd + 0.95, 0, 0.1, 2.55, 2.62, '#3a2f28');
      sb(sd - 1.25, sd + 1.25, 0, 1.0, 2.78, 2.95, CREAM); // sunshade
      sb(sd - 1.1, sd + 1.1, 0, 1.1, 0, 0.15, '#7a7570'); // step
      nDoors++;
    }

    // Roofs: stair rooms (with black water tanks on top) and tanks on stands, on the
    // biggest roof pieces of the four-floor wings; two tanks on a big two-floor roof.
    const tris = THREE.ShapeUtils.triangulateShape(plan.ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const roomy = (cx, cz, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]].every(([dx, dz]) => insideRing(plan.ring, cx + dx, cz + dz));
    const spotsOf = (keepLow, minArea) => {
      const out = [];
      for (const [i, j, k] of tris) {
        const piece = plan.clip([plan.ring[i], plan.ring[j], plan.ring[k]], keepLow);
        if (!piece) continue;
        const cx = piece.reduce((s, p) => s + p[0], 0) / piece.length, cz = piece.reduce((s, p) => s + p[1], 0) / piece.length;
        let area = 0;
        for (let q = 1; q + 1 < piece.length; q++) area += triArea(piece[0], piece[q], piece[q + 1]);
        if (area > minArea && roomy(cx, cz, 2.6) && plan.low([cx, cz]) === keepLow) out.push({ cx, cz, area });
      }
      return out.sort((p, q) => q.area - p.area);
    };
    const [rx, rz] = plan.right;
    const tankPair = (s, base) => {
      for (const a of [-0.8, 0.8]) {
        const x = s.cx + rx * a, z = s.cz + rz * a;
        blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), x, base + 0.62, z, '#1d1e1f', 0.02, rand);
        blob(P, new THREE.CylinderGeometry(0.25, 0.3, 0.12, 12), x, base + 1.31, z, '#2c2d2e', 0.02, rand);
      }
    };
    const used = [];
    const place = (list, max, fn) => {
      let n = 0;
      for (const s of list) {
        if (n >= max || used.some((u) => Math.hypot(u.cx - s.cx, u.cz - s.cz) < 16)) continue;
        used.push(s);
        fn(s, n++);
      }
    };
    place(spotsOf(false, 40), 6, (s, n) => {
      const r0 = HIGH_TOP - PARAPET_IN;
      const pt = (a, d) => [s.cx + rx * a + ox * d, s.cz + rz * a + oz * d];
      if (n < 2) {
        // stair room: brick walls, cream roof slab, a door, tanks on top
        solid(P, [pt(-2.2, -1.9), pt(2.2, -1.9), pt(2.2, 1.9), pt(-2.2, 1.9)], r0, r0 + 2.7, '#a3492f');
        solid(P, [pt(-2.4, -2.1), pt(2.4, -2.1), pt(2.4, 2.1), pt(-2.4, 2.1)], r0 + 2.7, r0 + 2.95, CREAM);
        solid(P, [pt(-0.5, 1.9), pt(0.5, 1.9), pt(0.5, 1.96), pt(-0.5, 1.96)], r0, r0 + 2.1, '#4a3426');
        tankPair(s, r0 + 2.95);
      } else {
        solid(P, [pt(-1.6, -0.9), pt(1.6, -0.9), pt(1.6, 0.9), pt(-1.6, 0.9)], r0, r0 + 0.45, '#8d8b86');
        tankPair(s, r0 + 0.45);
      }
    });
    place(spotsOf(true, 120), 2, (s) => {
      const r0 = LOW_TOP - PARAPET_IN;
      const pt = (a, d) => [s.cx + rx * a + ox * d, s.cz + rz * a + oz * d];
      solid(P, [pt(-1.6, -0.9), pt(1.6, -0.9), pt(1.6, 0.9), pt(-1.6, 0.9)], r0, r0 + 0.45, '#8d8b86');
      tankPair(s, r0 + 0.45);
    });

    // Keep trees off the front (the drive and the view of the face from the jump spot)
    avoid.push([at(0, 0), at(plan.frontLen, 0), at(plan.frontLen, 16), at(0, 16)]);
  }

  // Meshes
  const group = new THREE.Group();
  group.name = 'hostels';
  if (parts.p) {
    const mesh = new THREE.Mesh(geometryOf(parts.p, true), partsMaterial());
    mesh.name = 'hostel-parts';
    group.add(mesh);
  }
  if (boards.b) {
    const mesh = new THREE.Mesh(geometryOf(boards.b), new THREE.MeshBasicMaterial({ map: boardTexture(order) }));
    mesh.name = 'hostel-boards';
    group.add(mesh);
  }
  if (doors.d) {
    const mesh = new THREE.Mesh(geometryOf(doors.d), texMaterial(doorsTexture(), 0.2));
    mesh.name = 'hostel-doors';
    group.add(mesh);
  }
  if (notices.n) {
    const mesh = new THREE.Mesh(geometryOf(notices.n), texMaterial(noticeTexture(), 0.35));
    mesh.name = 'hostel-notices';
    group.add(mesh);
  }
  scene.add(group);
  console.log(`Hostels: ${list.length} built (${list.map((b) => b.hostel.key).join(', ')}), ${group.children.length} meshes, ${colliders.length} colliders`);
  return { colliders, floors, avoid };
}
