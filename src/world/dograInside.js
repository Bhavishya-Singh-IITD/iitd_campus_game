// Inside Dogra Hall (owner, 11 Dec: "the big hall with lots of seats and a projector in
// front is inside Dogra Hall"), from the owner's photos of the hall. You come in through
// the upper door on the west wall (dograRoute.js) onto the top landing at the back, and
// the whole hall opens up below:
// - rows of seats on curved tiers round a half-round stage at the east wall: a lower part
//   with orange seats (yellow-green at the back), a cross aisle with a dark wooden front
//   wall, then a steeper upper part with mustard-yellow seats up to the landing;
// - aisles down from the landing (one right in front of the door), steps in the aisles;
// - a wooden stage with steps, a podium and a desk, a wooden sound canopy over it, a big
//   screen on the wall behind, a projector hanging from the ceiling with a faint beam;
// - walls of brown wooden slats, grey above, a dark ceiling grid with small lights, exit
//   doors and speakers.
// Seat count and layout are a game guess from photos, not the real hall (TODO owner).
// Returns colliders (seat blocks, furniture), ranged (the stage edge) and floors.
//
// Local frame = the wall frame (dograLayout.js): x = depth into the hall from the west
// wall (d), z = t along it, y = up. Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeCanvas, toTexture, random, texMaterial } from './facades.js';
import { box, cylinder } from './shapes.js';
import { LEVEL, WALL, GATE, HALL, N } from './dograLayout.js';

const X0 = HALL.d0, X1 = HALL.d1, Z0 = HALL.t0, Z1 = HALL.t1, TOP = HALL.top - 0.05;
const ZC = (Z0 + Z1) / 2; // stage centre on the east wall
const STAGE = { r: 7, h: 1.0 };
const FRONT = 10; // front floor, from the stage to the first row
const LOWER = { rows: 11, depth: 1.0, rise: 0.18 };
const CROSS = 1.6; // cross aisle
const UPPER = { rows: 8, depth: 1.025, rise: 0.6 };
const AISLES = [-58, -22, 22, 58].map((d) => (d * Math.PI) / 180); // radial aisles (angle from the back)
const AISLE_HALF = 0.75; // m
const SIDE = 1.3; // m, aisle along each side wall
const WOOD_TOP = 7.5; // wooden slats up to here, grey above (photos)

// Rings of the floor: [r0, r1, height, kind]
const RINGS = (() => {
  const out = [[0, FRONT, 0.05, 'front']];
  let r = FRONT;
  for (let k = 0; k < LOWER.rows; k++, r += LOWER.depth) out.push([r, r + LOWER.depth, LOWER.rise * (k + 1), 'lower']);
  const hc = LOWER.rise * LOWER.rows + 0.12;
  out.push([r, r + CROSS, hc, 'cross']);
  r += CROSS;
  for (let j = 0; j < UPPER.rows; j++, r += UPPER.depth) out.push([r, r + UPPER.depth, hc + UPPER.rise * (j + 1), 'upper']);
  out.push([r, 50, LEVEL, 'landing']);
  return out;
})();
const UPPER_R0 = RINGS.find((g) => g[3] === 'upper')[0];
const LANDING_R = RINGS[RINGS.length - 1][0];

function floorAt(x, z) {
  const r = Math.hypot(x - X1, z - ZC);
  if (r < STAGE.r) return STAGE.h;
  for (const [r0, r1, h] of RINGS) if (r >= r0 && r < r1) return h;
  return LEVEL;
}
const polar = (r, th) => [X1 - r * Math.cos(th), ZC + r * Math.sin(th)];

// ---------- Textures ----------
function slatTexture() {
  const W = 512, H = 512; // one copy = 2 m x 2 m
  const { c, g } = makeCanvas(W, H);
  const rand = random(4101);
  g.fillStyle = '#5b3a22';
  g.fillRect(0, 0, W, H);
  const slat = W / 2 * 0.08; // 8 cm slats
  for (let x = 0; x < W; x += slat) {
    const k = (rand() - 0.5) * 0.18;
    g.fillStyle = k > 0 ? `rgba(200,150,100,${k})` : `rgba(20,10,5,${-k})`;
    g.fillRect(x, 0, slat, H);
    g.fillStyle = 'rgba(15,8,4,0.7)';
    g.fillRect(x + slat - 3, 0, 3, H);
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(30,15,8,${0.06 + rand() * 0.1})`;
    g.fillRect(rand() * W, rand() * H, 1, 20 + rand() * 80);
  }
  return toTexture(c, true);
}

function plasterTexture() {
  const N0 = 256;
  const { c, g } = makeCanvas(N0, N0);
  const rand = random(4102);
  g.fillStyle = '#8d8a85';
  g.fillRect(0, 0, N0, N0);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
    g.fillRect(rand() * N0, rand() * N0, 2, 2);
  }
  return toTexture(c, true);
}

// Dark ceiling: a grid of deep beams, small bright lights in clusters (photo). One copy = 6 m.
function ceilingTexture() {
  const N0 = 512;
  const { c, g } = makeCanvas(N0, N0);
  const rand = random(4103);
  g.fillStyle = '#1f2024';
  g.fillRect(0, 0, N0, N0);
  const cell = N0 / 2;
  g.fillStyle = '#0c0c0e';
  for (let k = 0; k <= 2; k++) {
    g.fillRect(k * cell - 10, 0, 20, N0);
    g.fillRect(0, k * cell - 10, N0, 20);
  }
  g.strokeStyle = 'rgba(80,80,90,0.5)';
  g.lineWidth = 2;
  for (let k = 0; k < 2; k++) g.strokeRect(k * cell + 30, k * cell + 30, cell - 60, cell - 60);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      if (rand() < 0.25) continue;
      const cx = i * cell + cell * (0.3 + rand() * 0.4), cy = j * cell + cell * (0.3 + rand() * 0.4);
      for (let k = 0; k < 3; k++) {
        const x = cx + (rand() - 0.5) * 40, y = cy + (rand() - 0.5) * 40;
        const gr = g.createRadialGradient(x, y, 0, x, y, 14);
        gr.addColorStop(0, '#fffbe6');
        gr.addColorStop(0.4, 'rgba(255,240,200,0.9)');
        gr.addColorStop(1, 'rgba(255,230,180,0)');
        g.fillStyle = gr;
        g.fillRect(x - 14, y - 14, 28, 28);
      }
    }
  }
  return toTexture(c, true);
}

// What the projector shows: a plain welcome slide (no facts about the hall).
function screenTexture() {
  const W = 1024, H = 560;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#f4f7fb');
  gr.addColorStop(1, '#dfe8f2');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d3a63';
  g.fillRect(0, 0, W, 70);
  g.fillRect(0, H - 40, W, 40);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#1d3a63';
  g.font = '800 120px system-ui, sans-serif';
  g.fillText('DOGRA HALL', W / 2, H * 0.45);
  g.font = '600 46px system-ui, sans-serif';
  g.fillStyle = '#4a5f7d';
  g.fillText('IIT Delhi', W / 2, H * 0.66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- Geometry helpers ----------
let partsMat = null;
function glowing(glow = 0.32) {
  if (partsMat) return partsMat;
  partsMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  partsMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(2)};`
    );
  };
  return partsMat;
}

function sheet() {
  return { pos: [], nor: [], col: [], uv: [] };
}
function pushTri(sh, a, b, c, n, color, uvs) {
  const col = new THREE.Color(color);
  sh.pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) {
    sh.nor.push(...n);
    sh.col.push(col.r, col.g, col.b);
  }
  sh.uv.push(...(uvs || [0, 0, 0, 0, 0, 0]));
}
// Flat polygon ([x, z] points, convex) at height y, facing up.
function flatPoly(sh, poly, y, color) {
  for (let i = 1; i < poly.length - 1; i++) {
    const a = poly[0], b = poly[i], c = poly[i + 1];
    const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const [B, C] = cr < 0 ? [b, c] : [c, b]; // counter-clockwise seen from above
    pushTri(sh, [a[0], y, a[1]], [B[0], y, B[1]], [C[0], y, C[1]], [0, 1, 0], color);
  }
}
// Upright quad p -> q from y0 to y1, facing n ([x, z]). uv in metres / tile.
function upright(sh, p, q, y0, y1, n, color, tile = null) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 1e-4 || y1 - y0 < 1e-4) return;
  const dx = (q[0] - p[0]) / len, dz = (q[1] - p[1]) / len;
  if (dz * n[0] - dx * n[1] > 0) [p, q] = [q, p];
  const N3 = [n[0], 0, n[1]];
  const A = [p[0], y0, p[1]], B = [q[0], y0, q[1]], C = [q[0], y1, q[1]], D = [p[0], y1, p[1]];
  const U = (pt) => (tile ? ((pt[0] - p[0]) * dx + (pt[2] - p[1]) * dz) / tile : 0);
  const V = (y) => (tile ? y / tile : 0);
  const uvs = (P, Q, R) => [U(P), V(P[1]), U(Q), V(Q[1]), U(R), V(R[1])];
  pushTri(sh, A, B, C, N3, color, tile && uvs(A, B, C));
  pushTri(sh, A, C, D, N3, color, tile && uvs(A, C, D));
}
function sheetGeometry(sh, withUV = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sh.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(sh.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(sh.col, 3));
  if (withUV) g.setAttribute('uv', new THREE.Float32BufferAttribute(sh.uv, 2));
  return g;
}

// Clip a polygon to the hall rectangle (shrunk by m) - Sutherland–Hodgman.
function clipHall(poly, m = 0, x1 = X1) {
  const half = (pts, f) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const fp = f(p), fq = f(q);
      if (fp >= 0) out.push(p);
      if ((fp >= 0) !== (fq >= 0)) {
        const t = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  let r = half(poly, (p) => p[0] - (X0 + m));
  r = half(r, (p) => x1 - m - p[0]);
  r = half(r, (p) => p[1] - (Z0 + m));
  r = half(r, (p) => Z1 - m - p[1]);
  return r;
}
// Part of segment p-q inside the hall rectangle, or null (Liang–Barsky).
function clipSeg(p, q) {
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dz = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - X0], [dx, X1 - p[0]], [-dz, p[1] - Z0], [dz, Z1 - p[1]]]) {
    if (Math.abs(pp) < 1e-12) { if (qq < 0) return null; continue; }
    const t = qq / pp;
    if (pp < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [[p[0] + dx * t0, p[1] + dz * t0], [p[0] + dx * t1, p[1] + dz * t1]];
}

const inAisle = (r, th) => AISLES.some((a) => Math.abs(th - a) * r < AISLE_HALF);

// ---------- Floor: tiers, risers, aisle steps ----------
function buildFloor(sh) {
  const NT = 120;
  for (let gi = 0; gi < RINGS.length; gi++) {
    const [r0, r1, h, kind] = RINGS[gi];
    for (let i = 0; i < NT; i++) {
      const a = -Math.PI / 2 + (i / NT) * Math.PI, b = -Math.PI / 2 + ((i + 1) / NT) * Math.PI;
      // the front floor in tiles, coarser cells
      const cell = clipHall([polar(r0, a), polar(r1, a), polar(r1, b), polar(r0, b)]);
      if (cell.length < 3) continue;
      let color;
      if (kind === 'front') color = (i >> 2) % 2 ? 0xcdbf9a : 0xb3bcae;
      else if (kind === 'lower') color = 0x8f877c;
      else if (kind === 'cross') color = 0xb6aa8f;
      else if (kind === 'upper') color = 0x857e75;
      else color = 0x9c9385;
      flatPoly(sh, cell, h, color);
    }
    // Riser at r0, from the ring inside up to this one
    if (gi === 0) continue;
    const hPrev = RINGS[gi - 1][2];
    for (let i = 0; i < NT; i++) {
      const a = -Math.PI / 2 + (i / NT) * Math.PI, b = -Math.PI / 2 + ((i + 1) / NT) * Math.PI;
      const seg = clipSeg(polar(r0, a), polar(r0, b));
      if (!seg) continue;
      const m = (a + b) / 2;
      upright(sh, seg[0], seg[1], hPrev, h, [Math.cos(m), -Math.sin(m)], kind === 'upper' || kind === 'landing' ? 0x4a3526 : 0x5d554e);
    }
  }
}

function aisleSteps(parts) {
  const hc = RINGS.find((g) => g[3] === 'cross')[2];
  // On the back half of each lower tread (cross aisle, then each upper row but the last), a
  // half-height step in every aisle
  const treads = RINGS.filter((g) => g[3] === 'cross' || g[3] === 'upper').slice(0, -1);
  for (const [, r1, h] of treads) {
    for (const a of AISLES) {
      const rm = r1 - 0.25;
      const [x, z] = polar(rm, a);
      if (clipHall([[x, z]], 0.5).length === 0) continue;
      parts.push(box(0.5, UPPER.rise / 2, AISLE_HALF * 2 - 0.1, x, h + UPPER.rise / 4, z, 0x7d766d, a));
    }
  }
  return hc;
}

// ---------- Seats ----------
function chairGeometry() {
  const parts = [
    box(0.48, 0.09, 0.44, 0, 0.45, 0.02, 0xffffff), // cushion
    box(0.05, 0.42, 0.4, 0.22, 0.22, 0.02, 0x2a2a2a), // side frames
    box(0.05, 0.42, 0.4, -0.22, 0.22, 0.02, 0x2a2a2a),
    box(0.05, 0.04, 0.4, 0.265, 0.64, 0.04, 0x3a2416), // arm rests
    box(0.05, 0.04, 0.4, -0.265, 0.64, 0.04, 0x3a2416),
  ];
  const back = box(0.48, 0.5, 0.07, 0, 0.0, 0, 0xffffff);
  back.rotateX(-0.15);
  back.translate(0, 0.78, -0.22);
  parts.push(back);
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
}

function buildSeats(group, matrix, colliders) {
  const seats = [];
  const rand = random(4104);
  const ORANGE = [0xe2762d, 0xdc6d27, 0xe67f35], LIME = [0xcfd43a, 0xd8d846], YELLOW = [0xe6b02a, 0xdfa823, 0xeabb36];
  const rows = RINGS.filter((g) => g[3] === 'lower' || g[3] === 'upper');
  rows.forEach(([r0, , h, kind], k) => {
    const r = r0 + 0.62;
    const n = Math.floor((Math.PI * r) / 0.56);
    const palette = kind === 'upper' ? YELLOW : k >= LOWER.rows - 3 ? LIME : ORANGE;
    for (let i = 0; i < n; i++) {
      const th = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI;
      if (inAisle(r, th)) continue;
      const [x, z] = polar(r, th);
      if (x < X0 + 0.6 || x > X1 - 0.6 || z < Z0 + SIDE + 0.3 || z > Z1 - SIDE - 0.3) continue;
      seats.push({ x, z, y: h, yaw: Math.atan2(Math.cos(th), -Math.sin(th)), color: palette[Math.floor(rand() * palette.length)] });
    }
  });
  const geo = chairGeometry();
  const mesh = new THREE.InstancedMesh(geo, glowing(), seats.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s1 = new THREE.Vector3(1, 1, 1);
  seats.forEach((s, i) => {
    q.setFromAxisAngle(up, s.yaw);
    m4.compose(new THREE.Vector3(s.x, s.y, s.z), q, s1);
    m4.premultiply(matrix);
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, new THREE.Color(s.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.name = 'dogra-hall-seats';
  group.add(mesh);

  // One collider per block of seats between two aisles (the aisles stay open)
  const edges = [-Math.PI / 2, ...AISLES, Math.PI / 2];
  const sections = [
    [FRONT + 0.15, FRONT + LOWER.rows * LOWER.depth - 0.05],
    [UPPER_R0 + 0.15, LANDING_R - 0.05],
  ];
  for (const [ri, ro] of sections) {
    for (let k = 0; k < edges.length - 1; k++) {
      const lo = (r) => edges[k] + (k > 0 ? AISLE_HALF / r : 0), hi = (r) => edges[k + 1] - (k < edges.length - 2 ? AISLE_HALF / r : 0);
      const arc = (r, rev) => {
        const pts = [];
        const a = lo(r), b = hi(r), n = Math.max(2, Math.ceil(((b - a) * r) / 1.2));
        for (let i = 0; i <= n; i++) pts.push(polar(r, a + ((b - a) * i) / n));
        return rev ? pts.reverse() : pts;
      };
      const poly = clipHall([...arc(ri, false), ...arc(ro, true)], 0);
      // keep the side aisles open
      const cut = poly.length ? clipSide(poly) : [];
      if (cut.length >= 3) colliders.push(cut);
    }
  }
  return seats.length;
}
function clipSide(poly) {
  const half = (pts, f) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const fp = f(p), fq = f(q);
      if (fp >= 0) out.push(p);
      if ((fp >= 0) !== (fq >= 0)) {
        const t = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  return half(half(poly, (p) => p[1] - (Z0 + SIDE)), (p) => Z1 - SIDE - p[1]);
}

// ---------- Walls, ceiling ----------
function buildWalls(wood, plaster) {
  const i = 0.04;
  const W = (p, q, n, y0, y1) => {
    upright(wood, p, q, y0, Math.min(y1, WOOD_TOP), n, 0xffffff, 2);
    if (y1 > WOOD_TOP) upright(plaster, p, q, Math.max(y0, WOOD_TOP), y1, n, 0xffffff, 3);
  };
  const G0 = GATE.t - GATE.half, G1 = GATE.t + GATE.half;
  // Back wall with the door
  W([X0 + i, Z0], [X0 + i, G0], [1, 0], 0, TOP);
  W([X0 + i, G1], [X0 + i, Z1], [1, 0], 0, TOP);
  W([X0 + i, G0], [X0 + i, G1], [1, 0], 0, LEVEL);
  W([X0 + i, G0], [X0 + i, G1], [1, 0], GATE.top, TOP);
  // Door reveals through the wall
  for (const [z, n] of [[G0, [0, 1]], [G1, [0, -1]]]) upright(plaster, [-0.05, z], [X0 + i, z], LEVEL, GATE.top, n, 0xffffff, 3);
  // Sides and the wall behind the stage
  W([X0, Z0 + i], [X1, Z0 + i], [0, 1], 0, TOP);
  W([X0, Z1 - i], [X1, Z1 - i], [0, -1], 0, TOP);
  W([X1 - i, Z0], [X1 - i, Z1], [-1, 0], 0, TOP);
}

// ---------- Stage, screen, projector, canopy ----------
function buildStage(parts, stageSh, colliders, ranged, toWorld) {
  const n = 48;
  const ring = [];
  for (let i = 0; i <= n; i++) ring.push(polar(STAGE.r, -Math.PI / 2 + (i / n) * Math.PI));
  flatPoly(stageSh, [[X1, ZC], ...ring].slice(0), STAGE.h, 0xc08a4e); // fan from the centre
  for (let i = 0; i < n; i++) {
    const m = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI;
    upright(stageSh, ring[i], ring[i + 1], 0.05, STAGE.h, [Math.cos(m), -Math.sin(m)], 0x6b4126);
    const a = polar(STAGE.r + 0.02, -Math.PI / 2 + (i / n) * Math.PI), b = polar(STAGE.r + 0.02, -Math.PI / 2 + ((i + 1) / n) * Math.PI);
    upright(stageSh, a, b, STAGE.h - 0.08, STAGE.h, [Math.cos(m), -Math.sin(m)], 0xd8a868); // nosing
  }
  // Steps up at both front corners, and the stage edge (blocks from the floor, not from the stage)
  const STEP_TH = 0.95;
  const stepGap = (th) => Math.abs(Math.abs(th) - STEP_TH) * STAGE.r < 1.0;
  for (const side of [-1, 1]) {
    const th = side * STEP_TH;
    for (const [rr, hh] of [[STAGE.r + 0.75, 0.33], [STAGE.r + 0.35, 0.66]]) {
      const [x, z] = polar(rr, th);
      parts.push(box(0.4, hh, 1.8, x, hh / 2, z, 0x7a4b2c, th));
    }
  }
  const edge = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI, b = -Math.PI / 2 + ((i + 1) / n) * Math.PI;
    if (stepGap((a + b) / 2)) {
      if (edge.length > 1) ranged.push({ line: edge.map(toWorld), minH: 0, h: STAGE.h });
      edge.length = 0;
      continue;
    }
    if (!edge.length) edge.push(polar(STAGE.r + 0.05, a));
    edge.push(polar(STAGE.r + 0.05, b));
  }
  if (edge.length > 1) ranged.push({ line: edge.map(toWorld), minH: 0, h: STAGE.h });

  // Podium and desk on the stage, speakers beside it
  parts.push(box(0.6, 1.15, 0.6, X1 - 4.5, STAGE.h + 0.58, ZC - 3.5, 0xb07a42));
  parts.push(box(0.7, 0.06, 0.7, X1 - 4.5, STAGE.h + 1.18, ZC - 3.5, 0x8a5a30));
  parts.push(box(0.8, 0.75, 1.8, X1 - 3.4, STAGE.h + 0.375, ZC + 2.5, 0x7a4a26));
  parts.push(box(0.9, 0.05, 1.9, X1 - 3.4, STAGE.h + 0.77, ZC + 2.5, 0x9a6234));
  colliders.push([[X1 - 4.85, ZC - 3.85], [X1 - 4.15, ZC - 3.85], [X1 - 4.15, ZC - 3.15], [X1 - 4.85, ZC - 3.15]]);
  colliders.push([[X1 - 3.85, ZC + 1.55], [X1 - 2.95, ZC + 1.55], [X1 - 2.95, ZC + 3.45], [X1 - 3.85, ZC + 3.45]]);
  for (const side of [-1, 1]) {
    const z = ZC + side * (STAGE.r + 1.8), x = X1 - 1.2;
    parts.push(box(0.9, 1.6, 0.9, x, 0.85, z, 0x1c1c1c));
    parts.push(box(0.8, 0.9, 0.8, x, 2.1, z, 0x222222));
    colliders.push([[x - 0.5, z - 0.5], [x + 0.5, z - 0.5], [x + 0.5, z + 0.5], [x - 0.5, z + 0.5]]);
  }
  // Screen frame on the wall behind the stage
  parts.push(box(0.12, 6.4, 11.4, X1 - 0.08, 6.0, ZC, 0x1a1a1a));
  // Wooden sound canopy over the stage, hung from the ceiling (photo)
  const can = new THREE.CylinderGeometry(1, 1, 0.25, 40);
  can.scale(2.4, 1, 6.2);
  can.rotateZ(0.12);
  can.translate(X1 - 5, 8.6, ZC);
  const cg = can.toNonIndexed();
  can.dispose();
  cg.deleteAttribute('uv');
  const cc = new THREE.Color(0x9a6234), cols = new Float32Array(cg.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set([cc.r, cc.g, cc.b], i);
  cg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  parts.push(cg);
  for (const [dx, dz] of [[-1.5, -4], [-1.5, 4], [1.5, -4], [1.5, 4]]) parts.push(box(0.03, TOP - 8.7, 0.03, X1 - 5 + dx, (8.7 + TOP) / 2, ZC + dz, 0x333333));
  // Projector on a rod from the ceiling, at the back of the lower seats
  const px = 12, py = TOP - 1.0;
  parts.push(box(0.05, TOP - py, 0.05, px, (TOP + py) / 2, ZC, 0x333333));
  parts.push(box(0.6, 0.28, 0.55, px, py - 0.14, ZC, 0x2b2d30));
  parts.push(cylinder(0.09, 0.09, 0.1, px + 0.33, py - 0.14, ZC, 0x0e0e10, 12));
  // Exit doors (photo: dark doors in the wooden walls) with green signs
  for (const z of [Z0 + 0.06, Z1 - 0.06]) {
    for (const x of [X1 - 11, X1 - 20]) {
      parts.push(box(1.8, 2.4, 0.08, x, floorAt(x, z + (z < ZC ? 1 : -1)) + 1.2, z, 0x2a1a10));
      parts.push(box(0.6, 0.22, 0.06, x, floorAt(x, z + (z < ZC ? 1 : -1)) + 2.7, z, 0x1f9a4a));
    }
  }
  return { projector: [px + 0.38, py - 0.14, ZC] };
}

// ---------- Main ----------
export function createDograInside(scene, data) {
  const out = { colliders: [], ranged: [], floors: [] };
  const it = (data.interiors || []).find((x) => x.name === 'Dogra Hall inside');
  if (!it) return out;
  // Wall frame: local +x = into the hall (-N), +z along the wall
  const theta = Math.atan2(N[1], -N[0]);
  const c = Math.cos(theta), s = Math.sin(theta);
  const [ox, oz] = WALL.from;
  const toWorld = ([x, z]) => [ox + x * c + z * s, oz - x * s + z * c];
  const toLocal = ([x, z]) => {
    const dx = x - ox, dz = z - oz;
    return [dx * c - dz * s, dx * s + dz * c];
  };
  const matrix = new THREE.Matrix4().makeTranslation(ox, 0, oz).multiply(new THREE.Matrix4().makeRotationY(theta));

  const group = new THREE.Group();
  group.name = 'dogra-hall-inside';
  const floorSh = sheet(), stageSh = sheet(), wood = sheet(), plaster = sheet();
  const parts = [];
  const local = [];
  buildFloor(floorSh);
  aisleSteps(parts);
  // Dark wooden front wall of the upper seats (the "balcony" front in the photos), open at the aisles
  const hc = RINGS.find((g) => g[3] === 'cross')[2];
  const nb = 90;
  for (let i = 0; i < nb; i++) {
    const a = -Math.PI / 2 + (i / nb) * Math.PI, b = -Math.PI / 2 + ((i + 1) / nb) * Math.PI;
    if (inAisle(UPPER_R0, (a + b) / 2)) continue;
    const seg = clipSeg(polar(UPPER_R0 + 0.06, a), polar(UPPER_R0 + 0.06, b));
    if (!seg || seg[0][1] < Z0 + SIDE || seg[1][1] > Z1 - SIDE || seg[0][1] > Z1 - SIDE || seg[1][1] < Z0 + SIDE) continue;
    const m = (a + b) / 2;
    upright(stageSh, seg[0], seg[1], hc, hc + UPPER.rise + 0.85, [Math.cos(m), -Math.sin(m)], 0x4f321d);
  }
  const seatCount = buildSeats(group, matrix, local);
  buildWalls(wood, plaster);
  const ranged = [];
  const stage = buildStage(parts, stageSh, local, ranged, toWorld);

  // Meshes in the local frame, moved by the matrix
  const add = (geo, material, name) => {
    geo.applyMatrix4(matrix);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
  };
  add(sheetGeometry(floorSh), glowing(), 'dogra-hall-floor');
  add(sheetGeometry(stageSh), glowing(), 'dogra-hall-stage');
  add(sheetGeometry(wood, true), texMaterial(slatTexture(), 0.3), 'dogra-hall-wood');
  add(sheetGeometry(plaster, true), texMaterial(plasterTexture(), 0.3), 'dogra-hall-plaster');
  const pg = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  add(pg, glowing(), 'dogra-hall-parts');
  // Ceiling: one dark panel facing down, lit as if from above so the lights read
  const ceil = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0);
  ceil.rotateX(Math.PI / 2);
  ceil.translate((X0 + X1) / 2, TOP, (Z0 + Z1) / 2);
  const uv = ceil.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (X1 - X0)) / 6, (uv.getY(i) * (Z1 - Z0)) / 6);
  for (let i = 0; i < ceil.attributes.normal.count; i++) ceil.attributes.normal.setXYZ(i, 0, 1, 0);
  add(ceil, texMaterial(ceilingTexture(), 0.55), 'dogra-hall-ceiling');
  // Screen (what the projector shows) and the projector's faint beam
  const scr = new THREE.PlaneGeometry(11, 6);
  scr.rotateY(-Math.PI / 2);
  scr.translate(X1 - 0.15, 6.0, ZC);
  add(scr, new THREE.MeshBasicMaterial({ map: screenTexture() }), 'dogra-hall-screen');
  const [px, py, pz] = stage.projector;
  const beam = new THREE.BufferGeometry();
  const corners = [[X1 - 0.2, 3.0, ZC - 5.5], [X1 - 0.2, 3.0, ZC + 5.5], [X1 - 0.2, 9.0, ZC + 5.5], [X1 - 0.2, 9.0, ZC - 5.5]];
  const bp = [];
  for (let i = 0; i < 4; i++) bp.push(px, py, pz, ...corners[i], ...corners[(i + 1) % 4]);
  beam.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  add(beam, beamMat, 'dogra-hall-beam');
  group.children[group.children.length - 1].renderOrder = 3;
  scene.add(group);

  out.colliders = local.map((p) => p.map(toWorld));
  out.ranged = ranged;
  out.floors.push({
    polygon: [[X0 - 0.05, Z0], [X1, Z0], [X1, Z1], [X0 - 0.05, Z1]].map(toWorld),
    at: (x, z) => {
      const [lx, lz] = toLocal([x, z]);
      return floorAt(lx, lz);
    },
  });
  console.log(`Dogra Hall inside: ${seatCount} seats, ${out.colliders.length} colliders`);
  return out;
}
