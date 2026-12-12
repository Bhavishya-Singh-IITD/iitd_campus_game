// Dronagiri and Saptagiri, from the owner's photos (12 Dec 2026): `images (40).jpeg` (Dronagiri)
// and `images (38).jpeg` (Saptagiri). Plans in giriLayout.js.
// - Eight storeys of orange-red brick in a cream concrete grid: a band at every floor and a
//   pilaster every two rooms (3D), windows of different sizes in the brick, some deep dark
//   balcony recesses, a thin cream sill line in the brick.
// - Cream stair cores with small square windows, a little taller than the brick.
// - Two-storey entrance blocks (brick in the cream frame; Dronagiri: the middle of the west wing,
//   between two cream towers; Saptagiri: in the entrance-face recess) with a two-storey glass
//   lobby that goes through to the courtyard; brick planters with shrubs either side of each
//   lobby door; the blue Hindi + English board over the main lobby.
// - Courtyards: paved paths round the edge and across from the lobby, lawns, young trees,
//   benches. Saptagiri's south courtyard (photo 38): the middle wing is a two-storey block whose
//   side is a curved colonnade (round columns, glazed wall behind, glass and brick upstairs,
//   brick fascia with a thin white grid) with grass terraces stepping down from it.
// - Flat roofs: parapets, black water tanks, solar panels on the low blocks.
// Storeys, which parts are low, the cores and the courtyards' layout are guesses (TODO owner).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { bucket, solid, blob, vquad, cquad, cap, rgb, snapshot, own, meshesOf, roofSpots, rod, thinBox, circleRing } from './hostelKit.js';
import {
  GIRI, level, TOP, CORE_TOP, LOW_TOP, HEIGHT, PLANS, giriGrid, giriWalls, runEnds, toWorld, toLocal as toLocalFrame, dirWorld, ringWorld,
  rectRing, mergedRects, courtLayout, planters, PLANTER, forecourt,
} from './giriLayout.js';

const { bay: BAY, frame: FR, roofIn: ROOF_IN, plinth: PLINTH } = GIRI;
const GRID_TILE = 4 * BAY; // brick texture: four rooms a copy
const LOW_TILE = 2 * BAY;
const CORE_TILE = 6.6;
const GLASS_TILE = 2.4;
const GLASS_TOP = level(2) + 0.2; // lobby glass up to here, fascia above
const DOOR_H = 2.7;
const BRICK = ['#c0613f', '#b85a3b', '#c86c48', '#b05337', '#c4663f', '#cf7550', '#b95e40', '#a95135'];
const CREAM = '#e3dacb';
const CREAM_DARK = '#cfc5b3';
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4', '#8fa6bf'];

// ---------- Textures ----------
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = '#d6c4b0';
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * sx)));
  const bw = W / n, ch = 0.075 * sy;
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      g.fillStyle = BRICK[Math.floor(rand() * BRICK.length)];
      g.fillRect(x + 0.6, y - ch + 0.9, bw - 1.2, ch - 1.5);
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 50000), 25, 150, 0.1);
  grain(g, rand, W, H, Math.round((W * H) / 90), 0.06);
}

// Dark shade under each cream band (the 3D band throws it).
function bandShade(g, P, W, y, depth = 0.45, a = 0.24) {
  const gr = g.createLinearGradient(0, P.Y(y), 0, P.Y(y - depth));
  gr.addColorStop(0, `rgba(50,24,12,${a})`);
  gr.addColorStop(1, 'rgba(50,24,12,0)');
  g.fillStyle = gr;
  g.fillRect(0, P.Y(y), W, P.Y(y - depth) - P.Y(y));
}

// A window in a dark grey frame, set back (shade at its top and left).
function win(P, g, rand, x0, x1, y0, y1) {
  P.box(x0 - 0.07, x1 + 0.07, y0 - 0.07, y1 + 0.07, '#8d8579');
  pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#3c3d3d', CURTAINS);
  const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 0.35));
  gr.addColorStop(0, 'rgba(15,10,8,0.45)');
  gr.addColorStop(1, 'rgba(15,10,8,0)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y1 - 0.35) - P.Y(y1));
  P.box(x0 - 0.12, x1 + 0.12, y0 - 0.1, y0, '#d9d0c0'); // sill
}

// A deep balcony recess: dark, a pale back wall with a door, a steel railing.
function recess(P, g, rand, x0, x1, y0, y1) {
  P.box(x0, x1, y0, y1, '#2b2522');
  P.box(x0 + 0.25, x1 - 0.25, y0, y1 - 0.25, '#6d625a');
  const dx = x0 + 0.35 + rand() * Math.max(0, x1 - x0 - 1.6);
  P.box(dx, dx + 0.9, y0, y0 + 2.1, rand() < 0.5 ? '#4a3a2e' : '#3b3f42');
  const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 1.2));
  gr.addColorStop(0, 'rgba(10,6,4,0.7)');
  gr.addColorStop(1, 'rgba(10,6,4,0.1)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1));
  if (rand() < 0.4) { // clothes drying
    const cx = x0 + 0.3 + rand() * (x1 - x0 - 0.9);
    P.box(cx, cx + 0.5, y0 + 1.0, y0 + 1.7, ['#3d5d8a', '#c9c2b0', '#8a3b34', '#e2dfd6'][Math.floor(rand() * 4)]);
  }
  P.box(x0, x1, y0 + 1.0, y0 + 1.06, '#b8bcbe'); // railing
  P.box(x0, x1, y0 + 0.5, y0 + 0.54, '#9da1a3');
  for (let x = x0 + 0.1; x < x1; x += 0.12) P.box(x, x + 0.025, y0, y0 + 1.0, 'rgba(170,175,178,0.75)');
}

// Brick faces of the tall parts: four rooms a copy, every floor different (seeded).
function gridTexture(seed) {
  const W = 1024, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, GRID_TILE, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#8f857a');
  // ground floor: tall dark windows in every room
  for (let m = 0; m < 4; m++) {
    const x0 = m * BAY + 0.55 + rand() * 0.4;
    win(P, g, rand, x0, x0 + 1.5, PLINTH + 0.6, PLINTH + 3.1);
  }
  for (let k = 1; k < GIRI.floors; k++) {
    const f = level(k);
    for (let m = 0; m < 4; m++) {
      const b0 = m * BAY + 0.32, b1 = (m + 1) * BAY - 0.32; // clear of the pilaster
      const r = rand();
      // thin cream sill line in the brick (photos)
      P.box(m * BAY, (m + 1) * BAY, f + 0.82, f + 0.88, '#e8e0d2');
      if (r < 0.16) {
        const w = 1.5 + rand() * 0.5, x0 = b0 + rand() * (b1 - b0 - w);
        recess(P, g, rand, x0, x0 + w, f + 0.12, f + GIRI.floor - 0.35);
      } else if (r < 0.48) {
        const w = 1.25 + rand() * 0.45, x0 = b0 + rand() * (b1 - b0 - w);
        win(P, g, rand, x0, x0 + w, f + 0.88, f + 2.45);
        if (rand() < 0.5) {
          const sx = x0 + w + 0.35 < b1 - 0.6 ? x0 + w + 0.35 : x0 - 0.95;
          win(P, g, rand, sx, sx + 0.6, f + 1.85, f + 2.45);
        }
      } else if (r < 0.72) {
        const x0 = b0 + rand() * 0.5;
        win(P, g, rand, x0, x0 + 0.72, f + 0.88, f + 2.5);
        win(P, g, rand, x0 + 1.1, x0 + 1.82, f + 0.88, f + 2.5);
      } else {
        const w = 2.0 + rand() * 0.4, x0 = b0 + rand() * (b1 - b0 - w);
        win(P, g, rand, x0, x0 + w, f + 0.88, f + 2.3);
      }
    }
  }
  for (let k = 1; k <= GIRI.floors; k++) {
    P.band(level(k) - 0.15, level(k) + 0.15, CREAM);
    bandShade(g, P, W, level(k) - 0.15);
  }
  P.band(TOP - 0.16, TOP, CREAM);
  for (let x = 0; x <= GRID_TILE + 0.01; x += 2 * BAY) P.box(x - 0.25, x + 0.25, PLINTH, TOP, CREAM); // under the 3D pilasters
  grain(g, rand, W, H, 9000, 0.035);
  return toTexture(c);
}

// Plain brick (short walls), with the bands.
function brickTexture(seed, top) {
  const W = 256, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, 3, top);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#8f857a');
  const n = top > LOW_TOP + 1 ? GIRI.floors : GIRI.lowFloors;
  for (let k = 1; k <= n; k++) {
    P.band(level(k) - 0.15, level(k) + 0.15, CREAM);
    bandShade(g, P, W, level(k) - 0.15);
  }
  P.band(top - 0.16, top, CREAM);
  return toTexture(c);
}

// The two-storey blocks: big aluminium windows on the ground floor, smaller upstairs, a brick
// fascia with a thin white grid (photo 38).
function lowTexture(seed) {
  const W = 1024, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, LOW_TILE, LOW_TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#8f857a');
  for (let m = 0; m < 2; m++) {
    const x0 = m * BAY + 0.5;
    win(P, g, rand, x0, x0 + 2.3, PLINTH + 0.7, PLINTH + 3.2);
    win(P, g, rand, x0 + 0.15, x0 + 2.15, level(1) + 0.9, level(1) + 2.4);
  }
  for (const k of [1, 2]) {
    P.band(level(k) - 0.15, level(k) + 0.15, CREAM);
    bandShade(g, P, W, level(k) - 0.15);
  }
  // fascia grid
  const f0 = level(2) + 0.15, f1 = LOW_TOP - 0.16;
  for (let x = 0; x <= LOW_TILE + 0.01; x += BAY / 3) P.box(x - 0.025, x + 0.025, f0, f1, '#ece6da');
  P.box(0, LOW_TILE, (f0 + f1) / 2 - 0.025, (f0 + f1) / 2 + 0.025, '#ece6da');
  P.band(LOW_TOP - 0.16, LOW_TOP, CREAM);
  for (let x = 0; x <= LOW_TILE + 0.01; x += 2 * BAY) P.box(x - 0.25, x + 0.25, PLINTH, level(2), CREAM);
  grain(g, rand, W, H, 4000, 0.035);
  return toTexture(c);
}

// Cream stair cores: plaster with faint panel joints, small square windows (photo 40).
function coreTexture(seed) {
  const W = 512, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, CORE_TILE, CORE_TOP);
  g.fillStyle = '#e6ddcd';
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 30, 30, 140, 0.08);
  for (let x = 1.1; x < CORE_TILE; x += 1.1) P.box(x - 0.012, x + 0.012, 0, CORE_TOP, 'rgba(120,105,90,0.18)');
  for (let k = 1; k <= GIRI.floors; k++) P.box(0, CORE_TILE, level(k) - 0.012, level(k) + 0.012, 'rgba(120,105,90,0.16)');
  P.band(0, PLINTH, '#9a9085');
  const cols = [1.2 + rand() * 0.6, 4.0 + rand() * 0.8];
  for (let k = 0; k < GIRI.floors; k++) {
    const y = level(k) + (k === 0 ? 1.9 : 1.5) + (k % 2) * 0.55;
    for (const [i, x] of cols.entries()) {
      if ((k + i) % 3 === 2) continue;
      P.box(x - 0.36, x + 0.36, y - 0.36, y + 0.36, '#bdb3a2');
      pane(g, rand, P.X(x - 0.3), P.Y(y + 0.3), P.X(x + 0.3) - P.X(x - 0.3), P.Y(y - 0.3) - P.Y(y + 0.3), '#3c3d3d', CURTAINS);
      const st = g.createLinearGradient(0, P.Y(y - 0.36), 0, P.Y(y - 1.6));
      st.addColorStop(0, 'rgba(90,75,60,0.16)');
      st.addColorStop(1, 'rgba(90,75,60,0)');
      g.fillStyle = st;
      g.fillRect(P.X(x - 0.3), P.Y(y - 0.36), P.X(x + 0.3) - P.X(x - 0.3), P.Y(y - 1.6) - P.Y(y - 0.36));
    }
  }
  P.band(CORE_TOP - 0.16, CORE_TOP, '#d4cab8');
  grain(g, rand, W, H, 6000, 0.04);
  return toTexture(c);
}

// Two-storey glass curtain wall of the lobbies: blue-grey glass in an aluminium grid, a lit
// ceiling glimpsed inside.
function glassTexture(seed) {
  const W = 512, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, GLASS_TILE, GLASS_TOP);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#9fb7c4');
  gr.addColorStop(0.45, '#5d7a8a');
  gr.addColorStop(1, '#2e3f48');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(230,240,245,${0.04 + rand() * 0.06})`;
    const x = rand() * W;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 60 + rand() * 80, 0);
    g.lineTo(x - 80 + rand() * 40, H);
    g.lineTo(x - 140, H);
    g.fill();
  }
  // inside: the first-floor slab edge and lights
  P.box(0, GLASS_TILE, level(1) - 0.35, level(1) + 0.05, 'rgba(40,44,46,0.55)');
  for (const x of [0.6, 1.8]) P.box(x - 0.25, x + 0.25, level(1) - 0.45, level(1) - 0.38, 'rgba(255,248,225,0.7)');
  const al = '#b9bec1';
  P.box(0, GLASS_TILE, 0, PLINTH + 0.08, al);
  for (const y of [PLINTH + DOOR_H, level(1), level(1) + 1.6, GLASS_TOP - 0.1]) P.box(0, GLASS_TILE, y - 0.05, y + 0.05, al);
  for (const x of [0, GLASS_TILE / 2, GLASS_TILE]) P.box(x - 0.045, x + 0.045, 0, GLASS_TOP, al);
  return toTexture(c);
}

// Blue board with the Hindi and English names, one row per hostel.
function boardsTexture() {
  const list = Object.values(PLANS);
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * list.length);
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const latin = '"Helvetica Neue", Arial, sans-serif';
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
    g.font = `700 150px ${deva}`;
    const wHi = g.measureText(h.hi).width;
    g.font = `700 138px ${latin}`;
    const wEn = g.measureText(h.en).width;
    const gap = 150, total = wHi + gap + wEn, k = Math.min(1, (W * 0.88) / total);
    g.save();
    g.translate(W / 2 - (total * k) / 2, y0 + RH / 2 + 6);
    g.scale(k, 1);
    g.font = `700 150px ${deva}`;
    g.fillText(h.hi, 0, 8);
    g.font = `700 138px ${latin}`;
    g.fillText(h.en, wHi + gap, 4);
    g.restore();
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Light grey stone paving, 2.4 m a copy.
function pavingTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(8811);
  const n = 4, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t = 186 + Math.round((rand() - 0.5) * 18);
    g.fillStyle = `rgb(${t + 3},${t},${t - 6})`;
    g.fillRect(i * s, j * s, s, s);
  }
  g.fillStyle = 'rgba(90,82,72,0.38)';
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
    grid: texMaterial(gridTexture(5101)),
    grid2: texMaterial(gridTexture(5102)),
    brick: texMaterial(brickTexture(5103, TOP)),
    brickLow: texMaterial(brickTexture(5104, LOW_TOP)),
    low: texMaterial(lowTexture(5105)),
    core: texMaterial(coreTexture(5106)),
    glass: texMaterial(glassTexture(5107), 0.3),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(), 0.45),
    paving: texMaterial(pavingTexture(), 0.28),
  };
  return mats;
}

// ---------- Helpers ----------
// Left and right end (seen from outside) of a wall from a to b facing (nx, nz), as vquad does.
function leftRight(a, b, nx, nz) {
  return (b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0 ? [b, a] : [a, b];
}
const along = (l, r, s, o, nx, nz) => {
  const len = Math.hypot(r[0] - l[0], r[1] - l[1]) || 1;
  return [l[0] + ((r[0] - l[0]) / len) * s + nx * o, l[1] + ((r[1] - l[1]) / len) * s + nz * o];
};
// A box standing out from a wall: s0..s1 along it, out from o0 to o1, y0..y1.
function wallBox(Pk, l, r, nx, nz, s0, s1, o0, o1, y0, y1, hex) {
  solid(Pk, [along(l, r, s0, o0, nx, nz), along(l, r, s1, o0, nx, nz), along(l, r, s1, o1, nx, nz), along(l, r, s0, o1, nx, nz)], y0, y1, hex);
}

// World walls of a hostel: each run with its ends, normal and left/right ends.
function worldRuns(P, G) {
  return giriWalls(P, G).map((w) => {
    const { A, B, n } = runEnds(w);
    const a = toWorld(P, ...A), b = toWorld(P, ...B);
    const [nx, nz] = dirWorld(P, ...n);
    const [l, r] = leftRight(a, b, nx, nz);
    return { ...w, a, b, nx, nz, l, r };
  });
}

// ---------- Shell (pickable): walls, cream grid, parapets, roofs ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const P = PLANS[b.styled.key];
    if (!P) continue;
    const before = snapshot(B);
    const G = giriGrid(P);
    const runs = worldRuns(P, G);
    const Pk = bucket(B, 'parts');
    let flip = 0;
    for (const w of runs) {
      const { a, b: bb, nx, nz, l, r, len, y0, y1, kind } = w;
      if (kind === 'lobby') { // glass, with the door opening (from the ground) left open
        if (w.facing === 'step') continue;
        const mid = len / 2, h = GIRI.lobby.door / 2;
        const gl = bucket(B, 'glass');
        const seg = (s0, s1, ya, yb) => vquad(gl, along(l, r, s0, 0, nx, nz), along(l, r, s1, 0, nx, nz), nx, nz, ya, yb, s0 / GLASS_TILE, s1 / GLASS_TILE, ya / GLASS_TOP, yb / GLASS_TOP);
        seg(0, mid - h, 0, GLASS_TOP);
        seg(mid + h, len, 0, GLASS_TOP);
        seg(mid - h, mid + h, PLINTH + DOOR_H, GLASS_TOP);
        // fascia over the glass, and the frame round it
        wallBox(Pk, l, r, nx, nz, -0.3, len + 0.3, -0.1, 0.25, GLASS_TOP, LOW_TOP, CREAM);
        wallBox(Pk, l, r, nx, nz, -0.3, 0.15, -0.1, 0.25, 0, GLASS_TOP, CREAM);
        wallBox(Pk, l, r, nx, nz, len - 0.15, len + 0.3, -0.1, 0.25, 0, GLASS_TOP, CREAM);
        continue;
      }
      let key, tileW, top, n = 1;
      if (kind === 'core') { key = 'core'; tileW = CORE_TILE; top = CORE_TOP; }
      else if (kind === 'tall') {
        n = Math.max(1, Math.round(len / BAY));
        if (len < 2.6) { key = 'brick'; tileW = 3; top = TOP; }
        else { key = flip++ % 2 ? 'grid2' : 'grid'; tileW = (len / n) * 4; top = TOP; }
      } else { // low, mid
        n = Math.max(1, Math.round(len / BAY));
        if (len < 2.6) { key = 'brickLow'; tileW = 3; top = LOW_TOP; }
        else { key = 'low'; tileW = (len / n) * 2; top = LOW_TOP; }
      }
      vquad(bucket(B, key), a, bb, nx, nz, y0, y1, 0, len / tileW, y0 / top, y1 / top);
      // cream grid in 3D on brick faces: bands at the floors, pilasters every two rooms
      if (kind !== 'core' && len >= 2.6) {
        const nTop = kind === 'tall' ? GIRI.floors : GIRI.lowFloors;
        for (let k = 1; k <= nTop; k++) {
          const y = level(k);
          if (y - 0.15 < y0 + 0.05 || y + 0.15 > y1) continue;
          wallBox(Pk, l, r, nx, nz, -FR, len + FR, 0, FR, y - 0.15, y + 0.15, CREAM);
        }
        const bw = len / n;
        for (let k = 0; k <= n; k += 2) {
          const s = Math.min(len, k * bw);
          wallBox(Pk, l, r, nx, nz, Math.max(-FR, s - 0.25), Math.min(len + FR, s + 0.25), 0, FR, Math.max(y0, PLINTH), y1 - 0.05, CREAM);
        }
        if (n % 2) wallBox(Pk, l, r, nx, nz, len - 0.25, len + FR, 0, FR, Math.max(y0, PLINTH), y1 - 0.05, CREAM);
      }
      // parapet: inner face, coping on top
      const ia = [a[0] - nx * 0.25, a[1] - nz * 0.25], ib = [bb[0] - nx * 0.25, bb[1] - nz * 0.25];
      const inCol = kind === 'core' ? rgb('#d9cfbe') : rgb('#b8644a');
      cquad(Pk, ia, ib, -nx, -nz, y1 - ROOF_IN, y1, inCol);
      cap(Pk, [a, bb, ib, ia], y1 + 0.004, true, rgb(kind === 'core' ? '#d4cab8' : CREAM));
    }
    // Roofs
    for (const rc of mergedRects(G, ['tall', 'core', 'low', 'lobby', 'mid'])) {
      cap(bucket(B, 'roof'), ringWorld(P, rectRing(rc)), HEIGHT[rc.kind] - ROOF_IN, true, null, 8);
    }
    if (G.curve) curveShell(B, P, G.curve);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'giri');
}

// Saptagiri's curved side (photo 38): columns stand on the arc (details), the glazed wall 2.5 m
// behind; upstairs glass over a brick spandrel, a brick fascia with a white grid, the roof.
function curveShell(B, P, cv) {
  const Pk = bucket(B, 'parts');
  const { r, rg, arc, lens, v0, v1 } = cv;
  const W = (p) => toWorld(P, ...p);
  const y1 = level(1), yTop = LOW_TOP;
  const out = arc(r, v0, v1, 24).map(W), inner = arc(rg, v0, v1, 24).map(W);
  const C = W(cv.C);
  const nrm = (p) => { const dx = C[0] - p[0], dz = C[1] - p[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  let u = 0;
  for (let i = 0; i + 1 < out.length; i++) {
    const p = out[i], q = out[i + 1];
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const [nx, nz] = nrm(m);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // upstairs: brick spandrel, glass band, cream band, brick fascia
    cquad(Pk, p, q, nx, nz, y1 - 0.15, y1 + 0.95, rgb('#bf6343'));
    vquad(bucket(B, 'glass'), p, q, nx, nz, y1 + 0.95, level(2) - 0.15, u / GLASS_TILE, (u + len) / GLASS_TILE, 0.12, 0.6);
    cquad(Pk, p, q, nx, nz, level(2) - 0.15, level(2) + 0.15, rgb(CREAM));
    vquad(bucket(B, 'low'), p, q, nx, nz, level(2) + 0.15, yTop, u / LOW_TILE, (u + len) / LOW_TILE, (level(2) + 0.15) / LOW_TOP, 1);
    // ground floor glazed wall behind the columns
    const pi = inner[i], qi = inner[i + 1];
    vquad(bucket(B, 'glass'), pi, qi, nx, nz, cv.platform, y1, u / GLASS_TILE, (u + len) / GLASS_TILE, cv.platform / GLASS_TOP, y1 / GLASS_TOP);
    // soffit of the colonnade
    cap(Pk, [p, q, qi, pi], y1 - 0.15, false, rgb('#ece6da'));
    // coping and inner parapet
    const pp = [p[0] + nx * -0.25, p[1] + nz * -0.25], qq = [q[0] + nx * -0.25, q[1] + nz * -0.25];
    cquad(Pk, pp, qq, -nx, -nz, yTop - ROOF_IN, yTop, rgb('#b8644a'));
    cap(Pk, [p, q, qq, pp], yTop + 0.004, true, rgb(CREAM));
    u += len;
  }
  // ends of the colonnade: walls across it, facing in
  for (const [v, sgn] of [[v0, 1], [v1, -1]]) {
    const a = W(cv.at(rg, v)), b = W(cv.at(r, v));
    const [nx, nz] = dirWorld(P, ...cv.vDir(sgn));
    vquad(bucket(B, 'low'), a, b, nx, nz, 0, y1, 0, Math.hypot(b[0] - a[0], b[1] - a[1]) / LOW_TILE, 0, y1 / LOW_TOP);
  }
  cap(bucket(B, 'roof'), lens.map(W), yTop - ROOF_IN, true, null, 8);
}

// ---------- Details ----------
function shrub(Pk, x, z, y, rand, s = 1) {
  blob(Pk, new THREE.IcosahedronGeometry((0.38 + rand() * 0.2) * s, 1), x, y + 0.3 * s, z, rand() < 0.5 ? '#3d7a31' : '#4f8c3a', 0.2, rand);
}

function youngTree(Pk, x, z, rand) {
  rod(Pk, [x, 0, z], [x, 2.4, z], 0.07, '#6b5440');
  for (const [dx, dy, dz, rr] of [[0, 3.0, 0, 1.1], [0.5, 2.6, 0.3, 0.75], [-0.45, 2.7, -0.3, 0.8], [0.1, 3.6, -0.2, 0.7]]) {
    blob(Pk, new THREE.IcosahedronGeometry(rr, 1), x + dx, dy, z + dz, rand() < 0.5 ? '#3f7c34' : '#4a8a3c', 0.18, rand);
  }
}

// A bench along s at (s, d), its back towards +d.
function bench(Pk, P, s, d, colliders) {
  const q = (s0, s1, d0, d1) => ringWorld(P, rectRing({ s0: s + s0, s1: s + s1, d0: d + d0, d1: d + d1 }));
  solid(Pk, q(-0.9, 0.9, -0.22, 0.22), 0.42, 0.48, '#8a5a3a');
  solid(Pk, q(-0.9, 0.9, 0.18, 0.26), 0.48, 0.9, '#8a5a3a');
  for (const e of [-0.8, 0.8]) solid(Pk, q(e - 0.05, e + 0.05, -0.2, 0.22), 0, 0.42, '#3f4244');
  colliders.push(q(-0.95, 0.95, -0.3, 0.3));
}

function lamp(Pk, x, z, rand) {
  rod(Pk, [x, 0, z], [x, 4.2, z], 0.06, '#2f3133');
  blob(Pk, new THREE.SphereGeometry(0.22, 12, 8), x, 4.35, z, '#f4f1e6', 0, rand);
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(5151);
  const Pk = bucket(B, 'parts');
  const pave = bucket(B, 'paving');
  const boardRow = (key) => Object.keys(PLANS).indexOf(key);
  const nBoards = Object.keys(PLANS).length;
  for (const b of list) {
    const P = PLANS[b.styled.key];
    if (!P) continue;
    const G = giriGrid(P);
    const W = (s, d) => toWorld(P, s, d);
    const WR = (ring) => ringWorld(P, ring);
    const rr = (s0, s1, d0, d1) => WR(rectRing({ s0, s1, d0, d1 }));
    // ---- the building as blockers (full height, so they stop the camera too)
    for (const rc of mergedRects(G, ['tall', 'core', 'low'])) ranged.push({ polygon: WR(rectRing(rc)), minH: 0, h: HEIGHT[rc.kind] });
    // ---- lobbies: glass with the door opening, floor, ceiling, door leaves, inside
    for (const lb of P.lobbies) {
      const lo = P.low[lb.low], w = GIRI.lobby.width / 2, h = GIRI.lobby.door / 2;
      const s0 = lb.s - w, s1 = lb.s + w;
      for (const d of [lo.d0, lo.d1]) {
        colliders.push(thinBox(W(s0, d), W(lb.s - h, d), 0.08));
        colliders.push(thinBox(W(lb.s + h, d), W(s1, d), 0.08));
        // glass door leaves, open against the glass inside
        for (const sg of [-1, 1]) {
          const x0 = lb.s + sg * h, x1 = lb.s + sg * (h - 0.05);
          const din = d === lo.d0 ? 0.08 : -0.08;
          solid(Pk, [W(x0, d + din), W(x1, d + din), W(x1, d + din + (d === lo.d0 ? 1.1 : -1.1)), W(x0, d + din + (d === lo.d0 ? 1.1 : -1.1))], PLINTH, PLINTH + DOOR_H - 0.05, '#4c5d66');
        }
        // step and mat outside the door
        const out = d === lo.d0 ? -1 : 1;
        solid(Pk, rr(lb.s - h - 0.4, lb.s + h + 0.4, Math.min(d, d + out * 0.9), Math.max(d, d + out * 0.9)), 0, 0.08, '#9b968e');
      }
      floors.push({ polygon: rr(s0, s1, lo.d0, lo.d1), y: GIRI.lobby.floor });
      ceilings.push({ polygon: rr(s0, s1, lo.d0, lo.d1), y: GLASS_TOP - 0.3 });
      solid(Pk, rr(s0, s1, lo.d0 + 0.05, lo.d1 - 0.05), 0, GIRI.lobby.floor, '#8e8a84'); // granite floor
      cap(Pk, rr(s0, s1, lo.d0, lo.d1), GLASS_TOP - 0.25, false, rgb('#efeae0')); // ceiling
      for (const s of [s0, s1]) { // side walls inside
        const sg = s === s0 ? 1 : -1;
        const [nx, nz] = dirWorld(P, sg, 0);
        cquad(Pk, W(s, lo.d0), W(s, lo.d1), nx, nz, 0, GLASS_TOP - 0.25, rgb('#e9e1d2'));
      }
      // inside: a reception desk and a notice board on one side, a sofa and a plant on the other
      const desk = rr(s0 + 0.4, s0 + 1.2, lo.d0 + 1.2, lo.d1 - 1.2);
      solid(Pk, desk, GIRI.lobby.floor, 1.05, '#7a5a3e');
      colliders.push(desk);
      const [bx, bz] = dirWorld(P, -1, 0);
      cquad(Pk, W(s1 - 0.03, lo.d0 + 1.4), W(s1 - 0.03, lo.d1 - 1.4), bx, bz, 1.2, 2.3, rgb('#5f7f9a'));
      const sofa = rr(s1 - 1.0, s1 - 0.2, lo.d0 + 1.5, lo.d0 + 3.3);
      solid(Pk, sofa, GIRI.lobby.floor, 0.6, '#6d3b33');
      colliders.push(sofa);
      const [px, pz] = W(s1 - 0.7, lo.d1 - 0.8);
      blob(Pk, new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), px, GIRI.lobby.floor + 0.25, pz, '#e8e4dc', 0, rand);
      blob(Pk, new THREE.IcosahedronGeometry(0.45, 1), px, GIRI.lobby.floor + 0.95, pz, '#3f7c34', 0.2, rand);
      // the board over the main lobby (front fascia)
      if (lb.board) {
        const [nx, nz] = dirWorld(P, 0, -1);
        const hb = 3.3, d = lo.d0 - 0.27;
        solid(Pk, rr(lb.s - hb - 0.08, lb.s + hb + 0.08, d - 0.04, d + 0.06), level(2) + 0.25, LOW_TOP - 0.1, '#1c3a8f');
        const row = boardRow(P.key);
        vquad(bucket(B, 'boards'), W(lb.s - hb, d - 0.05), W(lb.s + hb, d - 0.05), nx, nz, level(2) + 0.32, LOW_TOP - 0.17, 0, 1, 1 - (row + 1) / nBoards, 1 - row / nBoards);
        for (const s of [lb.s - 2, lb.s + 2]) { // floodlights on arms over the board
          const [x0, z0] = W(s, d + 0.1), [x, z] = W(s, d - 0.9);
          rod(Pk, [x0, LOW_TOP - 0.05, z0], [x, LOW_TOP + 0.3, z], 0.03, '#2f3133');
          blob(Pk, new THREE.BoxGeometry(0.35, 0.18, 0.25), x, LOW_TOP + 0.3, z, '#3a3c3e', 0, rand);
        }
      }
    }
    // ---- planters (brick, soil, shrubs)
    for (const pl of planters(P)) {
      const ring = WR(pl.ring);
      solid(Pk, ring, 0, PLANTER.h, '#b45a3c');
      const s0 = pl.ring[0][0], s1 = pl.ring[1][0], d0 = pl.ring[0][1], d1 = pl.ring[2][1];
      solid(Pk, rr(s0 + 0.12, s1 - 0.12, d0 + 0.12, d1 - 0.12), PLANTER.h - 0.02, PLANTER.h + 0.01, '#4a3a2c');
      for (let s = s0 + 0.5; s < s1 - 0.3; s += 0.8) shrub(Pk, ...W(s, (d0 + d1) / 2 + (rand() - 0.5) * 0.3), PLANTER.h, rand);
      colliders.push(ring);
    }
    // ---- forecourt paving, lamp posts, a strip of paving round the outside
    cap(pave, WR(forecourt(P)), 0.05, true, null, 2.4);
    const lo0 = P.low[0], lo1 = P.low[P.low.length - 1];
    const gaps = P.low.slice(1).map((lo, i) => (P.low[i].s1 + lo.s0) / 2); // between low blocks
    const lamps = [lo0.s0 + 1.0, ...gaps, lo1.s1 - 1.0]
      .filter((s) => P.lobbies.every((lb) => Math.abs(s - lb.s) > GIRI.lobby.width / 2 + 1));
    for (const s of lamps) {
      lamp(Pk, ...W(s, -3.6), rand);
      colliders.push(circleRing(...W(s, -3.6), 0.15, 8));
    }
    avoid.push(rr(lo0.s0 - 6, lo1.s1 + 6, -26, 2));
    // ---- courtyards
    P.courts.forEach((c, ci) => {
      const L = courtLayout(P, ci);
      for (const ring of L.paved) cap(pave, WR(ring), 0.05, true, null, 2.4);
      avoid.push(WR(rectRing(c)));
      if (L.kind === 'lawn') {
        // young trees and benches on the lawns
        for (const [k, l] of L.lawns.entries()) {
          const s0 = l[0][0], s1 = l[1][0], d0 = l[0][1], d1 = l[2][1];
          const ts = k === 0 ? s0 + 2.2 : s1 - 2.2, td = (d0 + d1) / 2 + (k === 0 ? 2.5 : -2.5);
          youngTree(Pk, ...W(ts, td), rand);
          colliders.push(circleRing(...W(ts, td), 0.25, 8));
          bench(Pk, P, (s0 + s1) / 2, d1 + 0.6, colliders);
        }
      } else courtTerraces(Pk, P, G.curve, floors, ranged, colliders, ceilings, rand);
    });
    // ---- roof: tanks on the tall roofs, solar panels on the low ones
    const tallRects = mergedRects(G, ['tall']).filter((rc) => (rc.s1 - rc.s0) * (rc.d1 - rc.d0) > 30);
    let nTanks = 0;
    for (const rc of tallRects) {
      if (nTanks >= 6) break;
      for (const sp of roofSpots(WR(rectRing(rc)), 1.6, 9, 2)) {
        const y = TOP - ROOF_IN;
        const [ls, ld] = toLocalFrame(P, sp.x, sp.z);
        solid(Pk, rr(ls - 1.7, ls + 1.7, ld - 0.9, ld + 0.9), y, y + 0.4, '#8d8b86');
        for (const dx of [-0.75, 0.75]) blob(Pk, new THREE.CylinderGeometry(0.6, 0.64, 1.3, 16), sp.x + dx * P.R[0], y + 1.05, sp.z + dx * P.R[1], '#1d1e1f', 0.02, rand);
        nTanks++;
      }
    }
    for (const rc of mergedRects(G, ['low'])) {
      const len = rc.s1 - rc.s0;
      if (len < 5) continue;
      for (let s = rc.s0 + 1; s + 1.8 < rc.s1 - 0.6; s += 2.2) {
        const dm = (rc.d0 + rc.d1) / 2;
        const ring = rr(s, s + 1.8, dm - 1.0, dm + 1.0);
        solid(Pk, ring, LOW_TOP - ROOF_IN, LOW_TOP - ROOF_IN + 0.5, '#2c3e5a');
      }
    }
  }
  const meshes = meshesOf(B, materials(), null, 'giri-details');
  for (const m of meshes) scene.add(m);
  console.log(`Dronagiri/Saptagiri: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

// A curved band between two matching arcs, as one convex block per segment (solid() fills a
// ring from its first corner, which is wrong for a curved, concave ring).
function bandSolids(Pk, A, Bq, y0, y1, hex) {
  for (let i = 0; i + 1 < A.length; i++) solid(Pk, [A[i], A[i + 1], Bq[i + 1], Bq[i]], y0, y1, hex);
}

// Saptagiri's south courtyard (photo 38): round columns on the arc, the raised colonnade
// floor, grass terraces with concrete edges stepping down into the court.
function courtTerraces(Pk, P, cv, floors, ranged, colliders, ceilings, rand) {
  if (!cv) return;
  const W = (p) => toWorld(P, ...p);
  const { r, terraces, platform, v0, v1, U } = cv;
  // the solid part of the middle wing (the colonnade in front of it is open)
  ranged.push({ polygon: cv.block.map(W), minH: 0, h: LOW_TOP });
  ranged.push({ line: cv.arc(r, v0, v1, 24).map(W), minH: level(1) - 0.15, h: LOW_TOP }); // upstairs face: camera
  ceilings.push({ polygon: cv.colonnade.map(W), y: level(1) - 0.2 });
  // colonnade floor
  const plat = cv.colonnade.map(W);
  bandSolids(Pk, cv.arc(r, v0, v1, 24).map(W), cv.arc(cv.rg, v0, v1, 24).map(W), 0, platform, '#b9b2a6');
  floors.push({ polygon: plat, y: platform });
  // its sides where the paths along the court pass (too high to step up)
  for (const [vA, vB] of [[v0, cv.dA], [cv.dB, v1]]) {
    const line = cv.arc(r, vA, vB, 4).map(W);
    ranged.push({ line, minH: 0, h: platform });
  }
  // columns on the arc, every ~3 m
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const v = v0 + 0.8 + ((v1 - v0 - 1.6) * i) / n;
    const [x, z] = W(cv.at(r + 0.35, v));
    blob(Pk, new THREE.CylinderGeometry(0.28, 0.28, level(1) - platform, 14), x, (platform + level(1)) / 2, z, '#ece6da', 0, rand);
    blob(Pk, new THREE.CylinderGeometry(0.24, 0.24, level(2) + 0.15 - level(1), 12), x, (level(1) + level(2) + 0.15) / 2, z, '#ece6da', 0, rand);
    colliders.push(circleRing(x, z, 0.3, 8));
  }
  // terraces
  for (const t of terraces) {
    const ring = t.ring.map(W);
    bandSolids(Pk, cv.arc(t.r1, cv.dA, cv.dB, 16).map(W), cv.arc(t.r0, cv.dA, cv.dB, 16).map(W), 0, t.y, '#c9c3b8');
    const grass = [...cv.arc(t.r1 - 0.02, cv.dA + 0.02, cv.dB - 0.02, 16), ...cv.arc(t.r0 + 0.32, cv.dB - 0.02, cv.dA + 0.02, 16)].map(W);
    cap(Pk, grass, t.y + 0.02, true, rgb('#5f9a45'));
    floors.push({ polygon: ring, y: t.y });
    // the terrace's ends at the paths: too high to step up for all but the lowest
    for (const v of [cv.dA, cv.dB]) ranged.push({ line: [W(cv.at(t.r0, v)), W(cv.at(t.r1, v))], minH: 0, h: t.y });
  }
  // raised beds along the entrance block, stone edge (photo's right foreground), either side of
  // the lobby door
  const lb = P.lobbies.find((l) => l.s > v0 && l.s < v1);
  const gap = lb ? [lb.s - GIRI.lobby.width / 2 - 0.6, lb.s + GIRI.lobby.width / 2 + 0.6] : [(v0 + v1) / 2, (v0 + v1) / 2];
  for (const [va, vb] of [[v0 + 3, gap[0]], [gap[1], v1 - 3]]) {
    if (vb - va < 1.5) continue;
    const bed = ringWorld(P, rectRing(cv.rectUV(U - 2.2, U, va, vb)));
    solid(Pk, bed, 0, 0.5, '#a8a196');
    cap(Pk, ringWorld(P, rectRing(cv.rectUV(U - 2.0, U - 0.1, va + 0.2, vb - 0.2))), 0.505, true, rgb('#4a3a2c'));
    for (let v = va + 0.6; v < vb - 0.4; v += 1.0) shrub(Pk, ...toWorld(P, ...cv.toSD([U - 1.1, v])), 0.5, rand, 0.9);
    colliders.push(bed);
  }
}

export const giri = { shell, details };
