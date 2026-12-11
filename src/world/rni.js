// RnI Park (Research & Innovation Park), from the owner's photo `images (20).jpeg` (11 Dec
// 2026); layout and guesses in rniLayout.js.
// - Shell (pickable, campus.js): blue-green glass walls on every face (six levels: a tall
//   ground floor with louvres, five floors), the flat roof with its parapet, and the thick
//   white bands that wrap the building: one per floor slab, mostly level, each jumping one
//   floor up or down in diagonals here and there (as in the photo), the top one level.
// - Details (main.js): the paved court with low planters, shrubs and young trees, the low
//   brown wall at the foot of the court's glass, the glass door in the court, the overhang
//   over the court's open end, the main entrance (glass doors, a white canopy, a board) where
//   the service road ends, and roof plant (stair rooms, AC units, tanks).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, grain, texMaterial, facadeMaterials } from './facades.js';
import { edgeFrame } from './hostelLayout.js';
import {
  bucket, tri, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod, thinBox,
} from './hostelKit.js';
import { RNI, courtRing, isCourtEdge, slotFrame, planters, overhang, entranceFrame } from './rniLayout.js';

const { plinth: PLINTH, levels: LEVELS, roof: ROOF, top: TOP } = RNI;
const FLOOR = 4.0; // a band's jump: one floor
const DEPTH = 1.0; // bands stand out this far from the glass
const LO = 0.95, HI = 0.65; // a band runs from its level - LO to level + HI (1.6 m)
const RAMP = 6.0; // length of a diagonal
const GLASS_TILE = 6, BAND_TILE = 4.8;
const PARAPET_IN = 1.0; // the roof lies this far below the parapet top
const ROOF_Y = TOP - PARAPET_IN;

// ---------- Textures ----------
// Glass walls, 6 m x TOP: a storey of blue-green glass per floor (lighter at the top where it
// shows the sky), aluminium mullions every 1.5 m, transoms, a dark slab line at each level;
// the ground floor darker, with horizontal louvres over the doors' height; a grey plinth.
function glassTexture() {
  const W = 1024, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7101);
  const sx = W / GLASS_TILE, sy = H / TOP;
  const X = (m) => m * sx, Y = (m) => (TOP - m) * sy;
  const storeys = [[PLINTH, LEVELS[0]], ...LEVELS.slice(0, 5).map((l, i) => [l, LEVELS[i + 1]]), [ROOF, TOP]];
  storeys.forEach(([y0, y1], k) => {
    for (let col = 0; col < 4; col++) {
      const x0 = X(col * 1.5), x1 = X((col + 1) * 1.5);
      const t = 0.85 + rand() * 0.3;
      const gr = g.createLinearGradient(0, Y(y1), 0, Y(y0));
      if (k === 0) {
        gr.addColorStop(0, `rgb(${58 * t},${82 * t},${92 * t})`);
        gr.addColorStop(1, `rgb(${26 * t},${40 * t},${46 * t})`);
      } else {
        gr.addColorStop(0, `rgb(${140 * t},${170 * t},${190 * t})`);
        gr.addColorStop(0.45, `rgb(${70 * t},${108 * t},${132 * t})`);
        gr.addColorStop(1, `rgb(${38 * t},${66 * t},${84 * t})`);
      }
      g.fillStyle = gr;
      g.fillRect(x0, Y(y1), x1 - x0, Y(y0) - Y(y1));
      // inside: blinds in some panes, ceiling lights
      if (k > 0 && rand() < 0.3) {
        g.fillStyle = 'rgba(214,214,206,0.55)';
        const bh = (0.4 + rand() * 1.2) * sy;
        g.fillRect(x0, Y(y1 - 0.55), x1 - x0, bh);
      }
      if (rand() < 0.5) {
        g.fillStyle = 'rgba(255,248,225,0.18)';
        g.fillRect(x0 + (x1 - x0) * 0.2, Y(y1 - 0.75), (x1 - x0) * 0.6, 0.12 * sy);
      }
    }
    // sky reflections: soft slanted streaks
    for (let i = 0; i < 3; i++) {
      g.fillStyle = `rgba(225,238,248,${0.05 + rand() * 0.07})`;
      const x = rand() * W;
      g.beginPath();
      g.moveTo(x, Y(y1));
      g.lineTo(x + 70, Y(y1));
      g.lineTo(x + 20, Y(y0));
      g.lineTo(x - 50, Y(y0));
      g.fill();
    }
    if (k > 0) {
      g.fillStyle = '#b9c0c3'; // transoms
      g.fillRect(0, Y(y0 + 0.12), W, 4);
      g.fillRect(0, Y(y1 - 1.0), W, 3);
    }
  });
  g.fillStyle = '#c3c9cc'; // mullions
  for (let col = 0; col <= 4; col++) g.fillRect(X(col * 1.5) - 3, Y(TOP), 6, Y(PLINTH) - Y(TOP));
  // ground floor louvres
  g.fillStyle = 'rgba(190,196,198,0.85)';
  for (let y = 3.2; y < LEVELS[0] - 0.95; y += 0.16) g.fillRect(0, Y(y), W, 0.055 * sy);
  // slab lines (mostly behind the bands; they show where a band has jumped away)
  for (const l of LEVELS) {
    g.fillStyle = '#2f3a41';
    g.fillRect(0, Y(l + 0.12), W, 0.4 * sy);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, Y(l + 0.12), W, 3);
  }
  g.fillStyle = '#e9e8e3'; // behind the top band
  g.fillRect(0, Y(TOP), W, Y(ROOF + 0.2) - Y(TOP));
  g.fillStyle = '#7d7a74'; // plinth
  g.fillRect(0, Y(PLINTH), W, Y(0) - Y(PLINTH));
  grain(g, rand, W, H, 5000, 0.03);
  return toTexture(c);
}

// White aluminium panels of the bands, 4.8 m x 1.6 m: panels 1.2 m wide, a joint in the
// middle, faint tone changes and a little dirt at the bottom.
function bandTexture() {
  const W = 512, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7103);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const t = 236 + Math.round((rand() - 0.5) * 8);
      g.fillStyle = `rgb(${t},${t - 1},${t - 5})`;
      g.fillRect((i * W) / 4, (j * H) / 2, W / 4, H / 2);
    }
  }
  const gr = g.createLinearGradient(0, H * 0.75, 0, H);
  gr.addColorStop(0, 'rgba(120,110,95,0)');
  gr.addColorStop(1, 'rgba(120,110,95,0.12)');
  g.fillStyle = gr;
  g.fillRect(0, H * 0.75, W, H * 0.25);
  g.fillStyle = 'rgba(80,80,78,0.32)';
  for (let i = 0; i <= 4; i++) g.fillRect((i * W) / 4 - 1.5, 0, 3, H);
  g.fillRect(0, H / 2 - 1, W, 2);
  g.fillRect(0, 0, W, 2);
  g.fillRect(0, H - 2, W, 2);
  grain(g, rand, W, H, 1500, 0.025);
  const tex = toTexture(c, true);
  return tex;
}

// Grey soffit panels (photo, the overhang at the top right): 2.4 m tiles with joints.
function soffitTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7107);
  g.fillStyle = '#c9c8c3';
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(60,60,58,0.35)';
  for (let i = 0; i <= 2; i++) {
    g.fillRect((i * W) / 2 - 1, 0, 2, H);
    g.fillRect(0, (i * H) / 2 - 1, W, 2);
  }
  grain(g, rand, W, H, 800, 0.03);
  return toTexture(c, true);
}

// Court paving (photo): large grey stone slabs with a pinkish tinge, 4.8 m per copy.
function pavingTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(7109);
  const n = 8, s = W / n; // 0.6 m slabs
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const t = 168 + Math.round((rand() - 0.5) * 22);
      g.fillStyle = `rgb(${t + 6},${t},${t - 4})`;
      g.fillRect(i * s, j * s, s, s);
      if (rand() < 0.25) {
        g.fillStyle = 'rgba(90,80,75,0.08)';
        g.fillRect(i * s + rand() * s * 0.5, j * s + rand() * s * 0.5, s * 0.4, s * 0.3);
      }
    }
  }
  g.fillStyle = 'rgba(70,65,62,0.45)';
  for (let k = 0; k <= n; k++) {
    g.fillRect(k * s - 1, 0, 2, H);
    g.fillRect(0, k * s - 1, W, 2);
  }
  grain(g, rand, W, H, 9000, 0.06);
  return toTexture(c, true);
}

// Glass doors in light steel frames (photo: the court door; also the main entrance).
function doorTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#4b6670');
  gr.addColorStop(1, '#1d2a30');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,205,0.12)';
  g.fillRect(W * 0.15, H * 0.3, W * 0.7, H * 0.7);
  g.fillStyle = '#dfe3e4';
  const m = 16;
  g.fillRect(0, 0, W, m);
  g.fillRect(0, H - m, W, m);
  g.fillRect(0, 0, m, H);
  g.fillRect(W - m, 0, m, H);
  g.fillRect(W / 2 - m / 2, 0, m, H);
  g.fillStyle = '#9aa0a2'; // handles
  g.fillRect(W / 2 - 40, H * 0.45, 8, H * 0.18);
  g.fillRect(W / 2 + 32, H * 0.45, 8, H * 0.18);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Board standing on the front edge of the entrance canopy (10.7 m x 1.3 m): dark grey letters
// on white, the name on the first line, IIT DELHI under it.
const BOARD = { height: 1.3, depth: 0.16 };
function boardTexture() {
  const W = 2048, H = 256;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#f1f0eb';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c9c8c2';
  g.lineWidth = 6;
  g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = '#33373a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const line = (text, font, y, maxW) => {
    g.font = font;
    const w = g.measureText(text).width, k = Math.min(1, maxW / w);
    g.save();
    g.translate(W / 2, y);
    g.scale(k, 1);
    g.fillText(text, 0, 0);
    g.restore();
  };
  line('RESEARCH & INNOVATION PARK', '800 128px "Helvetica Neue", Arial, sans-serif', H * 0.38, W * 0.94);
  line('IIT DELHI', '700 70px "Helvetica Neue", Arial, sans-serif', H * 0.78, W * 0.5);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    glass: texMaterial(glassTexture(), 0.3),
    band: texMaterial(bandTexture(), 0.45),
    soffit: texMaterial(soffitTexture(), 0.55),
    paving: texMaterial(pavingTexture(), 0.3),
    doors: texMaterial(doorTexture(), 0.3),
    board: texMaterial(boardTexture(), 0.45),
    roof: facadeMaterials().roof,
  };
  return mats;
}

// ---------- Bands ----------
// A quad A-B-C-D (each [x, y, z]) facing `face` ([x, y, z], only its sign matters), lit as
// if facing `shade`; uvs given per corner.
function quad4(bk, A, B, C, D, face, shade, ua, ub, uc, ud) {
  const n = [
    (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]),
    (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]),
    (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]),
  ];
  if (n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0) {
    [B, D] = [D, B];
    [ub, ud] = [ud, ub];
  }
  tri(bk, A, B, C, shade, ua, ub, uc);
  tri(bk, A, C, D, shade, ua, uc, ud);
}

// The ring moved out by d with mitred corners, the mitre kept short at sharp corners.
function frontRing(ring, edges, d) {
  return ring.map((p, i) => {
    const a = edges[(i - 1 + ring.length) % ring.length], b = edges[i];
    const k = Math.min(d / Math.max(1 + a.nx * b.nx + a.nz * b.nz, 0.4), d * 2.5);
    return [p[0] + (a.nx + b.nx) * k, p[1] + (a.nz + b.nz) * k];
  });
}

// Where each band jumps: knots [t, floors] along the outline (t = metres from point 0).
// Band 0 (first floor) only jumps up, the fifth-floor band only down, the others both ways;
// a band sometimes follows the one below it, so two diagonals run side by side.
function bandPatterns(P, seed) {
  const rand = random(seed);
  const out = [];
  for (let k = 0; k < 5; k++) {
    const allowed = k === 0 ? [1] : k === 4 ? [-1] : [1, -1];
    let knots = [[0, 0]];
    if (k > 0 && rand() < 0.4) {
      const shift = 2 + rand() * 5;
      const prev = out[k - 1];
      const ok = prev.every(([, s]) => s === 0 || allowed.includes(s));
      if (ok) knots = prev.map(([t, s]) => [Math.min(t + shift, P), s]);
    }
    if (knots.length === 1) {
      let t = 4 + rand() * 20;
      while (t + 2 * RAMP + 40 < P) {
        const s = allowed[Math.floor(rand() * allowed.length)];
        const hold = 5 + rand() * 13;
        knots.push([t, 0], [t + RAMP, s], [t + RAMP + hold, s], [t + 2 * RAMP + hold, 0]);
        t += 2 * RAMP + hold + 12 + rand() * 24;
      }
    }
    knots.push([P, 0]);
    out.push(knots);
  }
  return out;
}

const stateAt = (knots, t) => {
  for (let i = 1; i < knots.length; i++) {
    const [t0, s0] = knots[i - 1], [t1, s1] = knots[i];
    if (t <= t1) return t1 - t0 < 1e-6 ? s1 : s0 + ((s1 - s0) * (t - t0)) / (t1 - t0);
  }
  return 0;
};

// Undersides are lit as one wall facing away from the sun (a downward normal would take the
// dark ground colour; the photo shows them light grey-white, and one normal for all of them
// keeps the corners from changing shade).
const SOFFIT_SHADE = [-0.83, 0, -0.55];

// One band round the ring: y(t) = its centre line; each piece between corners and knots gets
// a front, a top and an underside.
function band(bk, ring, edges, front, cum, knots, level, k, extraTop = 0) {
  const eps = 0.02 * (k + 1);
  const P = cum[ring.length];
  const ts = new Set(knots.map(([t]) => t));
  for (const t of cum) ts.add(t);
  const stops = [...ts].filter((t) => t >= 0 && t <= P).sort((a, b) => a - b);
  for (let n = 0; n + 1 < stops.length; n++) {
    const t0 = stops[n], t1 = stops[n + 1];
    if (t1 - t0 < 1e-4) continue;
    const tm = (t0 + t1) / 2;
    let i = 0;
    while (i + 1 < ring.length && cum[i + 1] <= tm) i++;
    const e = edges[i], a = ring[i], b = ring[(i + 1) % ring.length];
    const fa = front[i], fb = front[(i + 1) % ring.length];
    const f0 = (t0 - cum[i]) / e.len, f1 = (t1 - cum[i]) / e.len;
    const W0 = [a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0], W1 = [a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1];
    const F0 = [fa[0] + (fb[0] - fa[0]) * f0, fa[1] + (fb[1] - fa[1]) * f0], F1 = [fa[0] + (fb[0] - fa[0]) * f1, fa[1] + (fb[1] - fa[1]) * f1];
    // front segment turned round (a short edge at a sharp corner): skip it
    if ((F1[0] - F0[0]) * (W1[0] - W0[0]) + (F1[1] - F0[1]) * (W1[1] - W0[1]) <= 0) continue;
    const c0 = level + FLOOR * stateAt(knots, t0), c1 = level + FLOOR * stateAt(knots, t1);
    const b0 = c0 - LO - eps, b1 = c1 - LO - eps, h0 = c0 + HI + eps + extraTop, h1 = c1 + HI + eps + extraTop;
    const out = [e.nx, 0, e.nz];
    const u0 = t0 / BAND_TILE, u1 = t1 / BAND_TILE;
    quad4(bk, [F0[0], b0, F0[1]], [F1[0], b1, F1[1]], [F1[0], h1, F1[1]], [F0[0], h0, F0[1]], out, out,
      [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    quad4(bk, [W0[0], h0, W0[1]], [W1[0], h1, W1[1]], [F1[0], h1, F1[1]], [F0[0], h0, F0[1]], [0, 1, 0], [0, 1, 0],
      [u0, 0.46], [u1, 0.46], [u1, 0.54], [u0, 0.54]);
    quad4(bk, [W0[0], b0, W0[1]], [F0[0], b0, F0[1]], [F1[0], b1, F1[1]], [W1[0], b1, W1[1]], [0, -1, 0], SOFFIT_SHADE,
      [u0, 0.46], [u0, 0.54], [u1, 0.54], [u1, 0.46]);
  }
}

// ---------- Shell (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const { ring, edges } = outline(b.polygon);
    // Glass walls from the ground to the parapet top (the bands stand in front)
    alongRing(ring, edges, false, (a, c, nx, nz, len) => vquad(bucket(B, 'glass'), a, c, nx, nz, 0, TOP, 0, len / GLASS_TILE, 0, 1));
    // Roof and the parapet's inner side
    const inner = offsetRing(ring, edges, -0.3);
    alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, ROOF_Y, TOP, rgb('#e4e3dd')));
    ringFace(bucket(B, 'parts'), inner, ring, TOP, true, rgb('#efeee9'));
    cap(bucket(B, 'roof'), inner, ROOF_Y, true, null, 8);
    // White bands: five that jump between floors, the top one level (the parapet's face)
    const cum = [0];
    for (const e of edges) cum.push(cum[cum.length - 1] + e.len);
    const front = frontRing(ring, edges, DEPTH);
    const patterns = bandPatterns(cum[ring.length], 7121);
    patterns.forEach((knots, k) => band(bucket(B, 'band'), ring, edges, front, cum, knots, LEVELS[k], k));
    const P = cum[ring.length];
    band(bucket(B, 'band'), ring, edges, front, cum, [[0, 0], [P, 0]], ROOF, 5, TOP - (ROOF + HI + 0.12));
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'rni');
}

// ---------- Details ----------
// A young tree (photo): a thin leaning trunk, a few thin branches, small sparse leaf clusters.
function youngTree(P, x, z, rand, base = 0.25) {
  const h = 3.4 + rand() * 1.4, lean = (rand() - 0.5) * 0.3, dir = rand() * Math.PI * 2;
  const top = [x + Math.cos(dir) * lean, base + h, z + Math.sin(dir) * lean];
  rod(P, [x, base, z], top, 0.05, '#5d4a3a');
  const greens = ['#6f9a45', '#7fa852', '#86ad58', '#5f8c3c'];
  for (let i = 0; i < 6; i++) {
    const a = dir + i * 1.05 + rand() * 0.5, f = 0.5 + rand() * 0.4, r = 0.5 + rand() * 0.7;
    const from = [x + (top[0] - x) * f, base + h * f, z + (top[2] - z) * f];
    const to = [from[0] + Math.cos(a) * r, from[1] + 0.4 + rand() * 0.6, from[2] + Math.sin(a) * r];
    rod(P, from, to, 0.02, '#5d4a3a');
    for (let k = 0; k < 2; k++) {
      const s = 0.16 + rand() * 0.14;
      blob(P, new THREE.IcosahedronGeometry(s, 0), to[0] + (rand() - 0.5) * 0.4, to[1] + (rand() - 0.3) * 0.4, to[2] + (rand() - 0.5) * 0.4, greens[Math.floor(rand() * 4)], 0.1, rand);
    }
  }
  for (let k = 0; k < 3; k++) blob(P, new THREE.IcosahedronGeometry(0.2 + rand() * 0.12, 0), top[0] + (rand() - 0.5) * 0.5, top[1] + rand() * 0.3, top[2] + (rand() - 0.5) * 0.5, greens[k], 0.1, rand);
}

// A planter: dark stone kerb round grass, low shrubs and young trees. Returns its outline.
function planter(P, ringPts, trees, rand) {
  const H = 0.3;
  for (let i = 0; i < ringPts.length; i++) solid(P, thinBox(ringPts[i], ringPts[(i + 1) % ringPts.length], 0.09), 0, H, '#55534f');
  cap(P, ringPts, H - 0.06, true, rgb('#4f7a36'));
  const [x0, z0] = ringPts[0];
  let minX = x0, maxX = x0, minZ = z0, maxZ = z0;
  for (const [x, z] of ringPts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const inside = (x, z) => {
    let c = false;
    for (let i = 0, j = ringPts.length - 1; i < ringPts.length; j = i++) {
      const [xi, zi] = ringPts[i], [xj, zj] = ringPts[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  for (let n = 0; n < 34; n++) {
    const x = minX + rand() * (maxX - minX), z = minZ + rand() * (maxZ - minZ);
    if (!inside(x, z)) continue;
    const r = 0.14 + rand() * 0.2;
    const geo = new THREE.IcosahedronGeometry(r, 1);
    geo.scale(1, 0.7, 1);
    blob(P, geo, x, H - 0.04 + r * 0.35, z, ['#4f8034', '#5f9040', '#6b9a48'][Math.floor(rand() * 3)], 0.08, rand);
  }
  for (const [x, z] of trees) youngTree(P, x, z, rand, H - 0.05);
  return ringPts;
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(7133);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const { ring, edges } = outline(b.polygon);
    const court = courtRing(b.polygon);
    const S = slotFrame(b.polygon);
    // Bands stop the camera (not the player: they start 3.8 m up)
    const front = frontRing(ring, edges, DEPTH);
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length;
      ranged.push({ polygon: [p, ring[j], front[j], front[i]], minH: LEVELS[0] - LO - 0.1, h: TOP + 0.15 });
    });

    // Paved court
    cap(bucket(B, 'paving'), court, 0.03, true, null, 4.8);
    avoid.push(court);

    // Court door (photo: a glass door in a steel frame on the right, near the camera)
    const df = edgeFrame(b.polygon, RNI.door.edge);
    const toS = (pt) => (pt[0] - df.p(0, 0)[0]) * (df.p(1, 0)[0] - df.p(0, 0)[0]) + (pt[1] - df.p(0, 0)[1]) * (df.p(1, 0)[1] - df.p(0, 0)[1]);
    const ds = Math.max(1.6, Math.min(df.len - 1.6, toS(S.p(RNI.door.at, 0))));
    vquad(bucket(B, 'doors'), df.p(ds - 0.95, 0.06), df.p(ds + 0.95, 0.06), df.e.nx, df.e.nz, 0.05, 2.65, 0, 1, 0, 1);
    solid(P, df.q(ds - 1.1, ds + 1.1, 0, 0.1), 2.65, 2.8, '#dfe3e4');
    for (const s of [ds - 1.05, ds + 1.05]) solid(P, df.q(s - 0.05, s + 0.05, 0, 0.1), 0, 2.8, '#dfe3e4');

    // Low brown wall at the foot of the court's glass (photo), not in front of the door
    alongRing(ring, edges, false, (a, c, nx, nz, len, i) => {
      if (!isCourtEdge(i) || len < 0.8) return;
      const f = edgeFrame(b.polygon, i);
      const spans = i === RNI.door.edge ? [[0, ds - 1.7], [ds + 1.7, len]] : [[0, len]];
      for (const [s0, s1] of spans) {
        if (s1 - s0 < 0.6) continue;
        solid(P, f.q(s0, s1, 0, 0.32), 0, 1.15, '#6d5446');
        solid(P, f.q(s0, s1, -0.02, 0.36), 1.15, 1.21, '#8c7668');
        colliders.push(f.q(s0, s1, 0, 0.32));
      }
    });

    // Overhang over the court's open end (photo, top right): white, grey panels underneath
    {
      const oh = overhang(b.polygon), y0 = LEVELS[4] - LO, y1 = LEVELS[4] + HI;
      solid(P, oh, y0 + 0.01, y1, '#efeee9');
      cap(bucket(B, 'soffit'), oh, y0, false, null, 2.4);
      ceilings.push({ polygon: oh, y: y0 });
    }

    // Planters with shrubs and young trees
    for (const p of planters(b.polygon)) colliders.push(planter(P, p.ring, p.trees, rand));

    // Main entrance where the service road ends: glass doors, a landing, a white canopy on
    // two steel columns, the board on its front
    {
      const E = entranceFrame(b.polygon), L = E.len;
      const face = [E.n[0], E.n[1]];
      vquad(bucket(B, 'doors'), E.p(1.0, 0.08), E.p(L / 2, 0.08), face[0], face[1], 0.15, 3.0, 0, 1, 0, 1);
      vquad(bucket(B, 'doors'), E.p(L / 2, 0.08), E.p(L - 1.0, 0.08), face[0], face[1], 0.15, 3.0, 0, 1, 0, 1);
      solid(P, E.q(0.8, L - 0.8, 0, 0.12), 3.0, 3.2, '#dfe3e4');
      solid(P, E.q(-0.6, L + 0.6, 0, 3.2), 0, 0.15, '#8e8c86');
      floors.push({ polygon: E.q(-0.6, L + 0.6, 0, 3.2), y: 0.15 });
      const c0 = 3.3, c1 = 3.75, out0 = 0, out1 = 5.2;
      solid(P, E.q(-1.6, L + 1.6, out0, out1), c0 + 0.01, c1, '#efeee9');
      cap(bucket(B, 'soffit'), E.q(-1.6, L + 1.6, out0, out1), c0, false, null, 2.4);
      // the board on the canopy's front edge (owner, 11 Dec: make it bigger)
      solid(P, E.q(-1.6, L + 1.6, out1 - BOARD.depth, out1), c1 - 0.01, c1 + BOARD.height, '#e4e3dd');
      vquad(bucket(B, 'board'), E.p(-1.55, out1 + 0.005), E.p(L + 1.55, out1 + 0.005), face[0], face[1], c1 + 0.03, c1 + BOARD.height - 0.03, 0, 1, 0, 1);
      for (const s of [-1.1, L + 1.1]) {
        const [x, z] = E.p(s, out1 - 0.45);
        blob(P, new THREE.CylinderGeometry(0.11, 0.11, c0, 12), x, c0 / 2, z, '#b9bdbf');
        colliders.push(thinBox(E.p(s, out1 - 0.6), E.p(s, out1 - 0.3), 0.15));
      }
      for (const s of [L * 0.3, L * 0.7]) {
        const [x, z] = E.p(s, 2.5);
        blob(P, new THREE.BoxGeometry(0.9, 0.05, 0.25), x, c0 - 0.03, z, '#f8f6ee');
      }
      avoid.push(E.q(-4, L + 4, 0, 12));
    }

    // Roof plant: stair and lift rooms, AC units, tanks
    roofSpots(ring, 4.5, 16, 6).forEach((s, i) => {
      const box = (hx, hz) => [[s.x - hx, s.z - hz], [s.x + hx, s.z - hz], [s.x + hx, s.z + hz], [s.x - hx, s.z + hz]];
      if (i < 2) {
        solid(P, box(3.2, 2.4), ROOF_Y, ROOF_Y + 3.4, '#e6e5df');
        solid(P, box(3.35, 2.55), ROOF_Y + 3.4, ROOF_Y + 3.6, '#d5d4ce');
        solid(P, [[s.x - 0.5, s.z + 2.4], [s.x + 0.5, s.z + 2.4], [s.x + 0.5, s.z + 2.42], [s.x - 0.5, s.z + 2.42]], ROOF_Y, ROOF_Y + 2.2, '#5d6266');
        for (const dx of [-1.0, 1.0]) blob(P, new THREE.CylinderGeometry(0.7, 0.74, 1.4, 16), s.x + dx, ROOF_Y + 4.3, s.z, '#2a2c2e', 0.02, rand);
      } else {
        for (let r = 0; r < 3; r++) {
          const x = s.x - 2.6 + r * 2.6;
          solid(P, [[x - 1.1, s.z - 1.0], [x + 1.1, s.z - 1.0], [x + 1.1, s.z + 1.0], [x - 1.1, s.z + 1.0]], ROOF_Y, ROOF_Y + 1.5, '#9a9fa2');
          for (const dz of [-0.48, 0.48]) {
            blob(P, new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), x, ROOF_Y + 1.53, s.z + dz, '#3b3f42');
            blob(P, new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), x, ROOF_Y + 1.56, s.z + dz, '#7a7f82');
          }
        }
      }
    });
  }
  const meshes = meshesOf(B, materials(), null, 'rni-details');
  for (const m of meshes) scene.add(m);
  console.log(`RnI Park: ${colliders.length} colliders, ${ranged.length} band walls`);
  return { colliders, floors, avoid, ranged, ceilings };
}

export const rni = { shell, details };
