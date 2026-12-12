// Zanskar House, from the owner's photo (12 Dec 2026). Plan and every size in zanskarLayout.js.
// - Four storeys of red brick with many pale bricks mixed in; a cream concrete band at the head
//   of every row of windows; square windows in pairs in grey concrete surrounds, a dark slot
//   cut into the band over each; stair bays with their windows half a floor up.
// - The inside corner of the L (the entrance): two brick piers, the lower stair block set back
//   between them, a porch in front (round grey columns, brick box with a cream beam, the navy
//   board, red LED sign over the dark glass door, four stone steps), one-storey brick blocks
//   with grilled windows either side, a ramp with a steel railing along the right wing, grass
//   beds with a green and white kerb, terracotta pots, palms, two lamp posts, a big creeper
//   over the porch and a tall one up the left wing, round exhaust grilles, AC units, cycles.
// - Roofs: parapets, black water tanks, a steel frame over the tanks near the corner, a
//   floodlight; the low dining hall's roof with ventilators. Courtyards: walks, lawns, trees.
// Guesses: see zanskarLayout.js (TODO owner).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { bucket, tri, solid, blob, vquad, cquad, cap, rgb, snapshot, own, meshesOf, rod, circleRing } from './hostelKit.js';
import {
  ZK, level, TOP, LINK_TOP, LOW_TOP, HALL_TOP, LD, TMID, toWorld, toLocal, dirWorld, ringWorld, rectRing, TO, T_DIR, O_DIR,
  blocks, wallRuns, collisionRects, porchRing, stepRings, landingRing, rampInfo, bedRings, forecourtRing, courtLayout, pointIn,
} from './zanskarLayout.js';

const { plinth: PLINTH, roofIn: ROOF_IN, room: ROOM } = ZK;
const WALL_TILE = 2 * ROOM; // two rooms a copy: a pair of windows in the middle
const STAIR_TILE = ZK.stairBay;
const BRICK_TILE = 3;
const LINK_W = LD - 2 * ZK.pier;
const LOW_W = ZK.low.front + TMID - ZK.porch.half; // front of a one-storey block, 3.2 m
const BAND = [2.42, 2.64]; // cream band over each floor's windows, from the floor
const WIN = { sill: 0.95, head: 2.15, w: 0.95, gap: 0.55 };
const BOX = { y0: level(1) - 0.25, beam: level(1) + 0.05, y1: level(1) + 1.45, top: level(1) + 1.55 }; // porch box
const RED = ['#ad5644', '#a24f3f', '#b65f4a', '#9c4a3b', '#b05a45', '#984838', '#ba654f', '#a75341'];
const PALE = ['#d6b7a3', '#dfc3ae', '#cca690', '#e3cdb9', '#d2ad98'];
const CREAM = '#ddd3c1';
const GREY = '#a6a196'; // window surrounds
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#9fb2c6', '#d9c3a3'];
const dropOf = (h) => (Math.abs(h - LOW_TOP) < 1e-6 ? 0.15 : Math.abs(h - HALL_TOP) < 1e-6 ? 0 : ROOF_IN);

// ---------- Textures ----------
// Red brick with pale bricks scattered through it (photo), stretcher courses.
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = '#bfac9c';
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * sx)));
  const bw = W / n, ch = 0.075 * sy;
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    const paleRow = rand() < 0.08; // a course with many pale headers
    for (let x = -off; x < W; x += bw) {
      const pale = rand() < (paleRow ? 0.55 : 0.2);
      const cols = pale ? PALE : RED;
      g.fillStyle = cols[Math.floor(rand() * cols.length)];
      if (pale && rand() < 0.5) { // a header: half a brick
        g.fillRect(x + 0.6, y - ch + 0.9, bw / 2 - 1.2, ch - 1.5);
        g.fillStyle = RED[Math.floor(rand() * RED.length)];
        g.fillRect(x + bw / 2 + 0.6, y - ch + 0.9, bw / 2 - 1.2, ch - 1.5);
      } else g.fillRect(x + 0.6, y - ch + 0.9, bw - 1.2, ch - 1.5);
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 50000), 25, 150, 0.08);
  grain(g, rand, W, H, Math.round((W * H) / 90), 0.06);
}

// Cream bands at every floor's window heads (shade under each), grey plinth, cream coping.
function bands(g, P, W, top, floors = ZK.floors) {
  P.band(0, PLINTH, '#9b958b');
  for (let k = 0; k < floors; k++) {
    const y0 = level(k) + BAND[0], y1 = level(k) + BAND[1];
    if (y1 > top - 0.1) continue;
    P.band(y0, y1, CREAM);
    const gr = g.createLinearGradient(0, P.Y(y0), 0, P.Y(y0 - 0.3));
    gr.addColorStop(0, 'rgba(50,24,12,0.2)');
    gr.addColorStop(1, 'rgba(50,24,12,0)');
    g.fillStyle = gr;
    g.fillRect(0, P.Y(y0), W, P.Y(y0 - 0.3) - P.Y(y0));
  }
  P.band(top - 0.14, top, CREAM);
}

// A square window deep in a grey concrete surround, a dark slot over it cut into the band.
function win(P, g, rand, x0, x1, y0, y1, slot = true) {
  P.box(x0 - 0.13, x1 + 0.13, y0 - 0.12, y1 + 0.12, GREY);
  P.box(x0 - 0.16, x1 + 0.16, y0 - 0.15, y0 - 0.07, '#b9b4aa'); // sill
  pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#4a4a46', CURTAINS);
  // deep reveal: shade at the top and on the left
  const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 0.4));
  gr.addColorStop(0, 'rgba(15,10,8,0.5)');
  gr.addColorStop(1, 'rgba(15,10,8,0)');
  g.fillStyle = gr;
  g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y1 - 0.4) - P.Y(y1));
  const gl = g.createLinearGradient(P.X(x0), 0, P.X(x0 + 0.25), 0);
  gl.addColorStop(0, 'rgba(15,10,8,0.35)');
  gl.addColorStop(1, 'rgba(15,10,8,0)');
  g.fillStyle = gl;
  g.fillRect(P.X(x0), P.Y(y1), P.X(x0 + 0.25) - P.X(x0), P.Y(y0) - P.Y(y1));
  if (slot) {
    const s0 = y1 + 0.2, s1 = y1 + 0.55;
    P.box(x0 - 0.05, x1 + 0.05, s0 - 0.06, s1 + 0.06, '#9d988e');
    P.box(x0 + 0.02, x1 - 0.02, s0, s1, '#2c2622');
    const gs = g.createLinearGradient(0, P.Y(s1), 0, P.Y(s0));
    gs.addColorStop(0, 'rgba(0,0,0,0.5)');
    gs.addColorStop(1, 'rgba(60,50,45,0.2)');
    g.fillStyle = gs;
    g.fillRect(P.X(x0 + 0.02), P.Y(s1), P.X(x1 - 0.02) - P.X(x0 + 0.02), P.Y(s0) - P.Y(s1));
  }
  // a dirt streak under the sill now and then
  if (rand() < 0.35) {
    const x = x0 + rand() * (x1 - x0);
    const st = g.createLinearGradient(0, P.Y(y0 - 0.15), 0, P.Y(y0 - 1.1));
    st.addColorStop(0, 'rgba(60,45,35,0.2)');
    st.addColorStop(1, 'rgba(60,45,35,0)');
    g.fillStyle = st;
    g.fillRect(P.X(x), P.Y(y0 - 0.15), 3 + rand() * 4, P.Y(y0 - 1.1) - P.Y(y0 - 0.15));
  }
}

// The wings' faces: two rooms a copy, a pair of windows on every floor (now and then a single
// wide one), seeded so every copy is the same.
function wallTexture(seed) {
  const W = 1024, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, WALL_TILE, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  bands(g, P, W, TOP);
  const mid = WALL_TILE / 2;
  for (let k = 0; k < ZK.floors; k++) {
    const f = level(k), y0 = f + (k === 0 ? 0.85 : WIN.sill), y1 = f + WIN.head;
    if (rand() < 0.12) win(P, g, rand, mid - 0.7, mid + 0.7, y0, y1);
    else {
      win(P, g, rand, mid - WIN.gap / 2 - WIN.w, mid - WIN.gap / 2, y0, y1);
      win(P, g, rand, mid + WIN.gap / 2, mid + WIN.gap / 2 + WIN.w, y0, y1);
    }
  }
  grain(g, rand, W, H, 9000, 0.03);
  return toTexture(c);
}

// Stair bays: a pair of windows half a floor up from the wings' (photo), regular ones on the
// ground floor.
function stairTexture(seed) {
  const W = 512, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, STAIR_TILE, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  bands(g, P, W, TOP);
  const mid = STAIR_TILE / 2, w = 0.85, gap = 0.4;
  const pair = (y0, y1) => {
    win(P, g, rand, mid - gap / 2 - w, mid - gap / 2, y0, y1);
    win(P, g, rand, mid + gap / 2, mid + gap / 2 + w, y0, y1);
  };
  pair(level(0) + 0.85, level(0) + WIN.head);
  for (let k = 0; k < ZK.floors - 1; k++) {
    const m = (level(k) + level(k + 1)) / 2 + (WIN.sill + WIN.head) / 2;
    pair(m - 0.55, m + 0.55);
  }
  grain(g, rand, W, H, 4000, 0.03);
  return toTexture(c);
}

// Plain brick with the bands (piers, short walls, the porch box).
function brickTexture(seed, top) {
  const W = 256, H = top > 8 ? 2048 : 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, BRICK_TILE, top);
  bricks(g, rand, W, H, P.sx, P.sy);
  bands(g, P, W, top);
  return toTexture(c);
}

// The stair block's face (one copy across it): windows on the first and second floors; the
// door, LED sign and notice boards are 3D.
function linkTexture(seed) {
  const W = 512, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, LINK_W, LINK_TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  bands(g, P, W, LINK_TOP, 3);
  const mid = LINK_W / 2;
  for (const k of [1, 2]) {
    const y0 = level(k) + WIN.sill, y1 = level(k) + WIN.head;
    win(P, g, rand, mid - 0.25 - 0.9, mid - 0.25, y0, y1);
    win(P, g, rand, mid + 0.25, mid + 0.25 + 0.9, y0, y1);
  }
  // the door's surround (the door itself is 3D)
  P.box(mid - 1.15, mid + 1.15, PLINTH, PLINTH + 3.15, '#4d3a30');
  grain(g, rand, W, H, 4000, 0.03);
  return toTexture(c);
}

// The one-storey blocks' fronts: a grilled window, the band, a brick fascia, cream coping.
function lowTexture(seed) {
  const W = 512, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, LOW_W, LOW_TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  bands(g, P, W, LOW_TOP, 1);
  const x0 = LOW_W / 2 - 0.8, x1 = LOW_W / 2 + 0.8, y0 = 1.25, y1 = 2.85;
  win(P, g, rand, x0, x1, y0, y1, false);
  for (let x = x0 + 0.12; x < x1; x += 0.16) P.box(x, x + 0.025, y0, y1, 'rgba(25,25,25,0.85)'); // grille
  for (const y of [y0 + 0.5, y0 + 1.05]) P.box(x0, x1, y, y + 0.03, 'rgba(25,25,25,0.85)');
  return toTexture(c);
}

// The navy board on the porch: Hindi, "Zanskar House", "IIT Delhi", a round emblem each side
// (plain stand-ins, not the real logos).
function boardTexture() {
  const W = 1024, H = 320;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#1e2d4e';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c9ccd2';
  g.lineWidth = 8;
  g.strokeRect(6, 6, W - 12, H - 12);
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';
  for (const [x, col] of [[118, '#cfd3d6'], [W - 118, '#45b6dc']]) {
    g.beginPath();
    g.arc(x, H / 2, 92, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = '#1e2d4e';
    g.beginPath();
    g.arc(x, H / 2, 68, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(x, H / 2, 36, 0, Math.PI * 2);
    g.stroke();
    for (let a = 0; a < 8; a++) {
      g.beginPath();
      g.moveTo(x + Math.cos((a * Math.PI) / 4) * 38, H / 2 + Math.sin((a * Math.PI) / 4) * 38);
      g.lineTo(x + Math.cos((a * Math.PI) / 4) * 64, H / 2 + Math.sin((a * Math.PI) / 4) * 64);
      g.stroke();
    }
  }
  g.fillStyle = '#f1ead0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = (text, font, y, maxW) => {
    g.font = font;
    const w = g.measureText(text).width, k = Math.min(1, maxW / w);
    g.save();
    g.translate(W / 2, y);
    g.scale(k, 1);
    g.fillText(text, 0, 0);
    g.restore();
  };
  fit(ZK.hi, `700 88px ${deva}`, 80, 600);
  fit(ZK.en, `700 92px ${serif}`, 182, 600);
  fit(ZK.sub, `400 50px ${serif}`, 266, 400);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Red LED sign over the door (TODO owner: what it shows; the photo's is too small to read).
function ledTexture() {
  const W = 512, H = 96;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#120808';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#ff3b22';
  g.font = '700 70px "Courier New", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ZANSKAR', W / 2, H / 2 + 4);
  g.fillStyle = 'rgba(18,8,8,0.55)'; // dot matrix
  for (let x = 0; x < W; x += 6) g.fillRect(x, 0, 2, H);
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Plain concrete paving with joints, 6 m a copy.
function concreteTexture() {
  const W = 256, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(6611);
  g.fillStyle = '#c3bdb2';
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 18, 20, 90, 0.08);
  g.fillStyle = 'rgba(80,72,64,0.35)';
  for (const k of [0, 128]) {
    g.fillRect(k, 0, 2, H);
    g.fillRect(0, k, W, 2);
  }
  grain(g, rand, W, H, 4000, 0.07);
  return toTexture(c, true);
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    wall: texMaterial(wallTexture(7101)),
    wall2: texMaterial(wallTexture(7102)),
    stair: texMaterial(stairTexture(7103)),
    brick: texMaterial(brickTexture(7104, TOP)),
    brickLow: texMaterial(brickTexture(7105, LOW_TOP)),
    link: texMaterial(linkTexture(7106)),
    low: texMaterial(lowTexture(7107)),
    roof: facadeMaterials().roof,
    board: texMaterial(boardTexture(), 0.45),
    led: texMaterial(ledTexture(), 1.0),
    concrete: texMaterial(concreteTexture(), 0.28),
  };
  return mats;
}

// ---------- Helpers ----------
const W2 = (p) => toWorld(p[0], p[1]);
const WT = (t, o) => toWorld(...TO(t, o));
// Left and right end (seen from outside) of a wall from a to b facing (nx, nz), as vquad does.
function leftRight(a, b, nx, nz) {
  return (b[0] - a[0]) * nz - (b[1] - a[1]) * nx < 0 ? [b, a] : [a, b];
}

// Flat cap with holes, textured in world metres / s, facing up.
function capHoles(bk, ring, holes, y, s = 8) {
  const V = (p) => new THREE.Vector2(p[0], p[1]);
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(V), holes.map((h) => h.map(V)));
  const all = [...ring, ...holes.flat()];
  for (const [i, j, k] of tris) {
    const a = all[i];
    let b = all[j], c = all[k];
    const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (ny < 0) [b, c] = [c, b];
    tri(bk, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [0, 1, 0], [a[0] / s, a[1] / s], [b[0] / s, b[1] / s], [c[0] / s, c[1] / s]);
  }
}

// One coloured triangle / quad in the parts bucket, normal from its corners ([x, y, z]).
// `hint`: roughly the way the face should look (the triangle is turned to face it).
function ptri(bk, a, b, c, col, hint) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) {
    [b, c] = [c, b];
    nx = -nx; ny = -ny; nz = -nz;
  }
  bk.pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) {
    bk.nor.push(nx, ny, nz);
    bk.col.push(...col);
  }
}
function pquad(bk, a, b, c, d, col, hint) {
  ptri(bk, a, b, c, col, hint);
  ptri(bk, a, c, d, col, hint);
}

// Kerb round a ring (any shape): outward faces painted in alternating segments, a top strip.
function kerb(Pk, ring, h, cols, seg = 0.6) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.05) continue;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    let nx = dz, nz = -dx;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (pointIn(ring, mx + nx * 0.02, mz + nz * 0.02)) { nx = -nx; nz = -nz; }
    const n = Math.max(1, Math.round(len / seg));
    for (let k = 0; k < n; k++) {
      const p = [a[0] + dx * (len * k) / n, a[1] + dz * (len * k) / n], q = [a[0] + dx * (len * (k + 1)) / n, a[1] + dz * (len * (k + 1)) / n];
      cquad(Pk, p, q, nx, nz, 0, h, rgb(cols[k % cols.length]));
    }
  }
}

function shrub(Pk, x, z, y, rand, s = 1) {
  blob(Pk, new THREE.IcosahedronGeometry((0.32 + rand() * 0.18) * s, 1), x, y + 0.28 * s, z, rand() < 0.5 ? '#3d7a31' : '#4f8c3a', 0.2, rand);
}

// A terracotta pot with a plant.
function pot(Pk, x, z, y, rand, s = 1) {
  blob(Pk, new THREE.CylinderGeometry(0.24 * s, 0.17 * s, 0.4 * s, 12), x, y + 0.2 * s, z, '#b0553a', 0.06, rand);
  blob(Pk, new THREE.CylinderGeometry(0.26 * s, 0.26 * s, 0.05 * s, 12), x, y + 0.41 * s, z, '#9e4a33', 0, rand);
  const leafy = rand() < 0.5;
  if (leafy) blob(Pk, new THREE.IcosahedronGeometry(0.34 * s, 1), x, y + 0.72 * s, z, rand() < 0.5 ? '#3f7d32' : '#55913f', 0.22, rand);
  else for (let i = 0; i < 5; i++) { // a spiky plant
    const a = (i / 5) * Math.PI * 2 + rand();
    const geo = new THREE.ConeGeometry(0.06 * s, 0.7 * s, 5);
    geo.rotateZ(0.45);
    geo.rotateY(a);
    blob(Pk, geo, x + Math.cos(a) * 0.08, y + 0.75 * s, z - Math.sin(a) * 0.08, '#4b8a36', 0.15, rand);
  }
}

// A small palm: a slim trunk, fronds all round.
function palm(Pk, x, z, y, rand, h = 2.2) {
  rod(Pk, [x, y, z], [x + 0.1, y + h, z + 0.05], 0.08, '#7b6a52');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.4;
    const geo = new THREE.SphereGeometry(1, 8, 4);
    geo.scale(0.75, 0.05, 0.16);
    geo.translate(0.7, 0, 0);
    geo.rotateZ(-0.35 - rand() * 0.35);
    geo.rotateY(a);
    blob(Pk, geo, x + 0.1, y + h, z + 0.05, rand() < 0.5 ? '#3f7b2f' : '#4d8a37', 0.15, rand);
  }
}

function youngTree(Pk, x, z, rand) {
  rod(Pk, [x, 0, z], [x, 2.6, z], 0.08, '#6b5440');
  for (const [dx, dy, dz, rr] of [[0, 3.2, 0, 1.3], [0.6, 2.8, 0.3, 0.9], [-0.55, 2.9, -0.35, 0.95], [0.1, 3.9, -0.2, 0.8]]) {
    blob(Pk, new THREE.IcosahedronGeometry(rr, 1), x + dx, dy, z + dz, rand() < 0.5 ? '#3f7c34' : '#4a8a3c', 0.18, rand);
  }
}

// A bench along u-direction `dir` (world) at (x, z).
function bench(Pk, x, z, dir) {
  const [ax, az] = dir, px = -az, pz = ax;
  const q = (s0, s1, w0, w1) => [[x + ax * s0 + px * w0, z + az * s0 + pz * w0], [x + ax * s1 + px * w0, z + az * s1 + pz * w0], [x + ax * s1 + px * w1, z + az * s1 + pz * w1], [x + ax * s0 + px * w1, z + az * s0 + pz * w1]];
  solid(Pk, q(-0.9, 0.9, -0.22, 0.22), 0.42, 0.48, '#8a5a3a');
  solid(Pk, q(-0.9, 0.9, 0.18, 0.26), 0.48, 0.9, '#8a5a3a');
  for (const e of [-0.8, 0.8]) solid(Pk, q(e - 0.05, e + 0.05, -0.2, 0.22), 0, 0.42, '#3f4244');
}

// A lamp post like the photo's: slim grey pole, a white lantern with a dark cap.
function lampPost(Pk, x, z, rand) {
  rod(Pk, [x, 0, z], [x, 4.4, z], 0.055, '#8f9398');
  blob(Pk, new THREE.CylinderGeometry(0.1, 0.12, 0.25, 10), x, 0.12, z, '#7d8186', 0, rand);
  blob(Pk, new THREE.CylinderGeometry(0.14, 0.11, 0.38, 10), x, 4.62, z, '#f1efe6', 0, rand);
  blob(Pk, new THREE.ConeGeometry(0.2, 0.18, 10), x, 4.9, z, '#3a3d40', 0, rand);
}

// A bicycle standing along (ax, az).
function bike(Pk, x, z, ax, az, rand) {
  const ang = Math.atan2(az, ax);
  for (const s of [-0.5, 0.5]) {
    const geo = new THREE.TorusGeometry(0.33, 0.035, 6, 16);
    geo.rotateY(-ang);
    blob(Pk, geo, x + ax * s, 0.35, z + az * s, '#1e1f21', 0, rand);
  }
  const col = rand() < 0.5 ? '#2f4f8f' : '#c2c83a';
  rod(Pk, [x - ax * 0.5, 0.35, z - az * 0.5], [x + ax * 0.1, 0.75, z + az * 0.1], 0.025, col);
  rod(Pk, [x + ax * 0.1, 0.75, z + az * 0.1], [x + ax * 0.5, 0.35, z + az * 0.5], 0.025, col);
  rod(Pk, [x - ax * 0.15, 0.35, z - az * 0.15], [x + ax * 0.45, 0.85, z + az * 0.45], 0.025, col);
  rod(Pk, [x + ax * 0.45, 0.95, z + az * 0.45 - 0.25], [x + ax * 0.45, 0.95, z + az * 0.45 + 0.25], 0.02, '#2a2b2d');
}

// ---------- Shell (pickable): walls, parapets, roofs ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const Pk = bucket(B, 'parts');
    let flip = 0;
    for (const w of wallRuns()) {
      const a = W2(w.a), bb = W2(w.b);
      const [nx, nz] = dirWorld(...w.n);
      const len = w.len;
      const y0 = w.facing === 'step' ? Math.max(0, w.y0 - dropOf(w.y0)) : w.y0;
      const y1 = w.y1;
      let key = 'brick', tileW = BRICK_TILE, top = TOP;
      if (w.kind === 'tall') {
        if (w.stair) { // one copy across the whole bay, even when the bay is cut in pieces
          const [sl] = leftRight(W2(w.stair[0]), W2(w.stair[1]), nx, nz), [l, r] = leftRight(a, bb, nx, nz);
          const u0 = Math.hypot(l[0] - sl[0], l[1] - sl[1]) / STAIR_TILE, u1 = Math.hypot(r[0] - sl[0], r[1] - sl[1]) / STAIR_TILE;
          vquad(bucket(B, 'stair'), a, bb, nx, nz, y0, y1, u0, u1, y0 / TOP, y1 / TOP);
          key = null;
        }
        else if (len >= ROOM) { key = flip++ % 2 ? 'wall2' : 'wall'; tileW = len / Math.max(1, Math.round(len / WALL_TILE)); }
      } else if (w.kind === 'link' && w.facing === 'out' && Math.abs(len - LINK_W) < 0.1) {
        key = 'link'; tileW = len; top = LINK_TOP;
      } else if (w.kind === 'low') {
        if (w.facing === 'out' && Math.abs(len - LOW_W) < 0.1) { key = 'low'; tileW = len; } else key = 'brickLow';
        top = LOW_TOP;
      }
      if (key) vquad(bucket(B, key), a, bb, nx, nz, y0, y1, 0, len / tileW, y0 / top, y1 / top);
      // parapet: inner face, coping
      const inset = 0.25, drop = w.kind === 'low' ? 0.15 : ROOF_IN;
      const ia = [a[0] - nx * inset, a[1] - nz * inset], ib = [bb[0] - nx * inset, bb[1] - nz * inset];
      if (w.kind !== 'hall') cquad(Pk, ia, ib, -nx, -nz, y1 - drop, y1, rgb('#a8553d'));
      cap(Pk, [a, bb, ib, ia], y1 + 0.004, true, rgb(CREAM));
    }
    // roofs
    const R = bucket(B, 'roof');
    for (const bl of blocks()) {
      const ring = ringWorld(bl.ring), holes = bl.holes.map(ringWorld);
      const y = bl.h - (bl.kind === 'low' ? 0.15 : bl.kind === 'hall' ? 0 : ROOF_IN);
      capHoles(R, ring, holes, y);
    }
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'zanskar');
}

// ---------- Details ----------
function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [], ranged = [], ceilings = [];
  const rand = random(7171);
  const Pk = bucket(B, 'parts');
  if (!list.length) return { colliders, floors, avoid, ranged, ceilings };
  const pl = TMID - ZK.porch.half, pr = TMID + ZK.porch.half, pf = ZK.porch.front, rc = ZK.recess;
  const [tnx, tnz] = dirWorld(...T_DIR), [onx, onz] = dirWorld(...O_DIR);

  // ---- the building as blockers (full height, so they stop the camera too)
  for (const r of collisionRects()) ranged.push({ polygon: ringWorld(rectRing(r)), minH: 0, h: TOP });
  for (const bl of blocks()) if (bl.kind !== 'tall' && bl.kind !== 'hall') ranged.push({ polygon: ringWorld(bl.ring), minH: 0, h: bl.h });

  // ---- porch: stone platform, steps, columns, the brick box, board, door, LED sign
  const porch = ringWorld(porchRing());
  solid(Pk, porch, 0, PLINTH, '#a29d94');
  floors.push({ polygon: porch, y: PLINTH });
  const landing = ringWorld(landingRing());
  solid(Pk, landing, 0, PLINTH, '#a29d94');
  floors.push({ polygon: landing, y: PLINTH });
  for (const s of stepRings()) {
    const ring = ringWorld(s.ring);
    solid(Pk, ring, 0, s.y, '#9a958c');
    floors.push({ polygon: ring, y: s.y });
  }
  // the porch's left side drops 0.6 m to the bed: too high to step down onto from below
  ranged.push({ line: [WT(pl, ZK.low.front), WT(pl, pf)], minH: 0, h: PLINTH });
  const colY0 = PLINTH, colY1 = BOX.y0;
  for (const t of [pl + 0.45, pr - 0.45]) {
    const [x, z] = WT(t, pf - 0.4);
    blob(Pk, new THREE.CylinderGeometry(0.26, 0.27, colY1 - colY0, 16), x, (colY0 + colY1) / 2, z, '#8c867d', 0.04, rand);
    blob(Pk, new THREE.CylinderGeometry(0.33, 0.33, 0.12, 16), x, colY0 + 0.06, z, '#7f7a72', 0, rand);
    colliders.push(circleRing(x, z, 0.3, 10));
  }
  // box over the porch: cream beam, brick, coping; soffit with a light
  const boxRing = [TO(pl, -rc), TO(pr, -rc), TO(pr, pf), TO(pl, pf)].map(W2);
  solid(Pk, [TO(pl, 0), TO(pr, 0), TO(pr, pf), TO(pl, pf)].map(W2), BOX.y0, BOX.beam, CREAM);
  cap(Pk, boxRing, BOX.y0 - 0.002, false, rgb('#e4ddcf'));
  cap(Pk, boxRing, BOX.top, true, rgb('#b8b0a2'));
  solid(Pk, [TO(pl - 0.04, 0), TO(pr + 0.04, 0), TO(pr + 0.04, pf + 0.04), TO(pl - 0.04, pf + 0.04)].map(W2), BOX.y1, BOX.top, '#cfc6b5');
  const bk = bucket(B, 'brick');
  const face = (p, q, nx, nz) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    vquad(bk, p, q, nx, nz, BOX.beam, BOX.y1, 0, len / BRICK_TILE, BOX.beam / TOP, BOX.y1 / TOP);
  };
  face(WT(pl, pf), WT(pr, pf), onx, onz);
  face(WT(pl, 0), WT(pl, pf), -tnx, -tnz);
  face(WT(pr, 0), WT(pr, pf), tnx, tnz);
  {
    const [x, z] = WT(TMID, 1.2);
    blob(Pk, new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), x, BOX.y0 - 0.03, z, '#fffbe8', 0, rand);
  }
  ceilings.push({ polygon: boxRing, y: BOX.y0 - 0.05 });
  // board
  {
    const o = pf + 0.03, hw = 1.3, yb0 = BOX.beam + 0.32, yb1 = BOX.y1 - 0.15;
    solid(Pk, [TO(TMID - hw - 0.05, pf), TO(TMID + hw + 0.05, pf), TO(TMID + hw + 0.05, o), TO(TMID - hw - 0.05, o)].map(W2), yb0 - 0.05, yb1 + 0.05, '#c9ccd2');
    vquad(bucket(B, 'board'), WT(TMID - hw, o + 0.005), WT(TMID + hw, o + 0.005), onx, onz, yb0, yb1, 0, 1, 0, 1);
    // a small lamp over it
    const [x, z] = WT(TMID, pf + 0.25);
    blob(Pk, new THREE.BoxGeometry(0.3, 0.08, 0.12), x, yb1 + 0.12, z, '#3a3c3e', 0, rand);
  }
  // door: dark glass double door in a dark frame; LED sign over it; notice boards either side
  {
    const o = -rc, y0 = PLINTH, y1 = PLINTH + 2.6, hw = 0.95;
    solid(Pk, [TO(TMID - hw, o), TO(TMID + hw, o), TO(TMID + hw, o + 0.06), TO(TMID - hw, o + 0.06)].map(W2), y0, y1, '#26292b');
    for (const [s0, s1] of [[-hw + 0.08, -0.03], [0.03, hw - 0.08]]) {
      cquad(Pk, WT(TMID + s0, o + 0.065), WT(TMID + s1, o + 0.065), onx, onz, y0 + 0.08, y1 - 0.1, rgb('#1d262c'));
      cquad(Pk, WT(TMID + s0, o + 0.07), WT(TMID + s1, o + 0.07), onx, onz, y0 + 1.0, y0 + 1.05, rgb('#5d6366'));
    }
    solid(Pk, [TO(TMID - 0.95, o), TO(TMID + 0.95, o), TO(TMID + 0.95, o + 0.1), TO(TMID - 0.95, o + 0.1)].map(W2), y1 + 0.1, y1 + 0.5, '#151515');
    vquad(bucket(B, 'led'), WT(TMID - 0.88, o + 0.105), WT(TMID + 0.88, o + 0.105), onx, onz, y1 + 0.15, y1 + 0.45, 0, 1, 0, 1);
    for (const sg of [-1, 1]) {
      const t0 = TMID + sg * 1.25, t1 = TMID + sg * 1.95;
      solid(Pk, [TO(Math.min(t0, t1), o), TO(Math.max(t0, t1), o), TO(Math.max(t0, t1), o + 0.04), TO(Math.min(t0, t1), o + 0.04)].map(W2), 1.5, 2.45, '#e9e7e1');
    }
    // floor mat
    solid(Pk, [TO(TMID - 0.8, o + 0.1), TO(TMID + 0.8, o + 0.1), TO(TMID + 0.8, o + 1.1), TO(TMID - 0.8, o + 1.1)].map(W2), PLINTH, PLINTH + 0.015, '#5a3b2c');
  }

  // ---- ramp along the Main Road wing, with its railing
  {
    const R = rampInfo();
    const P3 = (u, v, y) => { const [x, z] = toWorld(u, v); return [x, y, z]; };
    const top = PLINTH, col = rgb('#a29d94'), side = rgb('#8f8a81');
    const [ox, oz] = dirWorld(1, 0);
    pquad(Pk, P3(R.u0, R.v0, top), P3(R.u0, R.v1, 0.02), P3(R.u1, R.v1, 0.02), P3(R.u1, R.v0, top), col, [0, 1, 0]);
    pquad(Pk, P3(R.u1, R.v0, 0), P3(R.u1, R.v0, top), P3(R.u1, R.v1, 0.02), P3(R.u1, R.v1, 0), side, [ox, 0, oz]);
    const ramp = ringWorld(R.ring);
    floors.push({ polygon: ramp, at: (x, z) => R.yAt(toLocal(x, z)[1]) });
    // railing: from the porch's corner along the landing to the ramp's bottom
    const line = [[...TO(pr, pf), PLINTH], [R.u1, R.v0, PLINTH], [R.u1, R.v1, 0]];
    for (let i = 0; i + 1 < line.length; i++) {
      const p = line[i], q = line[i + 1];
      const [px, pz] = toWorld(p[0], p[1]), [qx, qz] = toWorld(q[0], q[1]);
      const fixY = (y, x, z) => [x, y, z];
      rod(Pk, fixY(p[2] + 0.95, px, pz), fixY(q[2] + 0.95, qx, qz), 0.025, '#b7bbbd');
      rod(Pk, fixY(p[2] + 0.5, px, pz), fixY(q[2] + 0.5, qx, qz), 0.018, '#a9adaf');
      const len = Math.hypot(qx - px, qz - pz), n = Math.max(1, Math.round(len / 1.2));
      for (let k = 0; k <= n; k++) {
        const f = k / n, x = px + (qx - px) * f, z = pz + (qz - pz) * f, y = p[2] + (q[2] - p[2]) * f;
        rod(Pk, [x, y, z], [x, y + 0.95, z], 0.022, '#9fa3a6');
      }
    }
    ranged.push({ line: line.map((p) => toWorld(p[0], p[1])), minH: 0, h: 1.6 });
  }

  // ---- beds: kerb (green and white), grass, shrubs, pots, palms
  const beds = bedRings();
  const KERB = 0.16;
  for (const [name, uvRing] of Object.entries(beds)) {
    const ring = ringWorld(uvRing);
    kerb(Pk, ring, KERB, ['#2e8a4c', '#e6e6df']);
    cap(Pk, ring, KERB + 0.005, true, rgb('#5f9a45'));
    avoid.push(ring);
    if (name === 'right') {
      const R = rampInfo();
      for (let v = R.v0 + 1.2; v < R.v1 + 3.8; v += 1.1) shrub(Pk, ...toWorld(R.u1 + 0.9 + rand() * 0.6, v), KERB, rand, 0.9);
      for (let v = R.v0 + 0.9; v < R.v1 + 4.0; v += 2.3) pot(Pk, ...toWorld(R.u1 + 2.15, v), KERB, rand);
    } else {
      for (let u = 43.5; u < 55.5; u += 1.3) shrub(Pk, ...toWorld(u, 37.6 + rand() * 0.6), KERB, rand, 0.85);
      for (let u = 44.2; u < 55.5; u += 2.4) pot(Pk, ...toWorld(u, 38.75), KERB, rand);
      palm(Pk, ...WT(-0.4, 2.4), KERB, rand, 1.8);
      palm(Pk, ...toWorld(45.3, 37.8), KERB, rand, 2.3);
      colliders.push(circleRing(...WT(-0.4, 2.4), 0.2, 6));
      for (const [t, o] of [[0.2, 2.9], [0.9, 2.3]]) pot(Pk, ...WT(t, o), KERB, rand, 1.05);
    }
  }
  // pots at the ends of the steps and on the porch by the columns
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 3; i++) pot(Pk, ...WT(TMID + sg * (ZK.porch.stepHalf + 0.35), pf + 0.2 + i * 0.5), 0, rand);
    pot(Pk, ...WT(TMID + sg * (ZK.porch.half - 0.95), pf - 0.35), PLINTH, rand, 0.95);
  }
  // lamp posts either side
  for (const p of [WT(-0.6, 2.75), toWorld(36.1, 47.2)]) {
    lampPost(Pk, ...p, rand);
    colliders.push(circleRing(...p, 0.12, 6));
  }

  // ---- creepers: one from the right bed over the porch and up the stair block, one up the
  // east wing
  {
    const leaf = (x, y, z, r, flat = 1) => {
      const geo = new THREE.IcosahedronGeometry(r, 1);
      geo.scale(1, 0.8, flat);
      blob(Pk, geo, x, y, z, ['#356f2a', '#3f7b30', '#2f6326', '#4a8636', '#5a9440'][Math.floor(rand() * 5)], 0.1, rand);
    };
    const root = toWorld(36.5, 46.7), mid1 = WT(7.4, 2.6), mid2 = WT(5.6, 0.8);
    rod(Pk, [root[0], KERB, root[1]], [mid1[0], 2.6, mid1[1]], 0.09, '#5d4b3a');
    rod(Pk, [mid1[0], 2.6, mid1[1]], [mid2[0], BOX.top + 0.2, mid2[1]], 0.08, '#5d4b3a');
    for (let i = 0; i < 26; i++) { // over the box
      const [x, z] = WT(pl - 0.3 + rand() * (pr - pl + 0.6), -1.0 + rand() * (pf + 0.4));
      leaf(x, BOX.top + 0.25 + rand() * 0.7, z, 0.45 + rand() * 0.45);
    }
    for (let i = 0; i < 26; i++) { // up the stair block's face
      const t = ZK.pier + 0.2 + rand() * (LINK_W - 0.4), y = BOX.top + 0.4 + rand() * (level(2) + 1.8 - BOX.top);
      if (y > level(2) + 0.6 && Math.abs(t - TMID) < 1.3 && rand() < 0.7) continue; // keep the windows mostly clear
      const [x, z] = WT(t, -rc + 0.35);
      leaf(x, y, z, 0.4 + rand() * 0.35, 0.55);
    }
    for (let i = 0; i < 14; i++) { // spilling down the left of the box to the bed
      const f = rand(), [x, z] = WT(pl - 0.2 - rand() * 0.6, 1.2 + rand() * 1.8);
      leaf(x, BOX.y1 - f * 3.6, z, 0.35 + rand() * 0.3, 0.7);
    }
    for (let i = 0; i < 8; i++) { // on the right block's roof
      const [x, z] = WT(pr + 0.2 + rand() * 2.0, 0.3 + rand() * 1.2);
      leaf(x, LOW_TOP + 0.2 + rand() * 0.5, z, 0.4 + rand() * 0.3);
    }
    // the tall one up the east wing (photo: left)
    const cu = 53.5;
    const [sx, sz] = toWorld(cu, ZK.inner[1] + 0.25), [ex, ez] = toWorld(cu + 0.2, ZK.inner[1] + 0.25);
    rod(Pk, [sx, KERB, sz], [ex, TOP - 0.6, ez], 0.06, '#5d4b3a');
    for (let y = 0.5; y < TOP - 0.2; y += 0.3) {
      const w = 0.7 + 0.7 * Math.min(1, y / 4);
      for (let k = 0; k < 3; k++) {
        const [x, z] = toWorld(cu - w / 2 + rand() * w, ZK.inner[1] + 0.22 + rand() * 0.2);
        leaf(x, y + rand() * 0.25, z, 0.22 + rand() * 0.16, 0.45);
      }
    }
  }

  // ---- on the walls: round exhaust grilles, AC units, downpipes
  {
    const onWall = (u, v, nu, nv) => ({ p: toWorld(u, v), n: dirWorld(nu, nv), r: dirWorld(nv, -nu) });
    const grille = (w, y) => {
      const { p, n, r } = w, s = 0.43;
      const at = (a, o) => [p[0] + r[0] * a + n[0] * o, p[1] + r[1] * a + n[1] * o];
      solid(Pk, [at(-s, 0), at(s, 0), at(s, 0.06), at(-s, 0.06)], y - s, y + s, '#7d8a86');
      const geo = new THREE.CylinderGeometry(0.31, 0.31, 0.06, 20);
      geo.rotateX(Math.PI / 2);
      geo.rotateY(Math.atan2(n[0], n[1]));
      const [cx, cz] = at(0, 0.08);
      blob(Pk, geo, cx, y, cz, '#3f6f94', 0, rand);
      for (let k = -3; k <= 3; k++) {
        const hw = Math.sqrt(Math.max(0, 0.29 * 0.29 - (k * 0.075) ** 2));
        solid(Pk, [at(-hw, 0.11), at(hw, 0.11), at(hw, 0.13), at(-hw, 0.13)], y + k * 0.075 - 0.012, y + k * 0.075 + 0.012, '#24384a');
      }
    };
    const [iu, iv] = ZK.inner;
    grille(onWall(iu, 53.4, 1, 0), level(1) - 0.7);
    grille(onWall(iu, 54.5, 1, 0), level(1) - 0.7);
    grille(onWall(49.2, iv, 0, 1), level(1) - 0.7);
    const ac = (w, y) => {
      const { p, n, r } = w;
      const at = (a, o) => [p[0] + r[0] * a + n[0] * o, p[1] + r[1] * a + n[1] * o];
      solid(Pk, [at(-0.42, 0), at(0.42, 0), at(0.42, 0.3), at(-0.42, 0.3)], y, y + 0.6, '#e8e8e3');
      const geo = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16);
      geo.rotateX(Math.PI / 2);
      geo.rotateY(Math.atan2(n[0], n[1]));
      const [cx, cz] = at(-0.1, 0.31);
      blob(Pk, geo, cx, y + 0.3, cz, '#55595c', 0, rand);
      solid(Pk, [at(-0.38, 0.3), at(-0.3, 0.3), at(-0.3, 0.45), at(-0.38, 0.45)], y - 0.05, y, '#9a9a96');
      solid(Pk, [at(0.3, 0.3), at(0.38, 0.3), at(0.38, 0.45), at(0.3, 0.45)], y - 0.05, y, '#9a9a96');
    };
    ac(onWall(iu, 49.8, 1, 0), 1.35);
    for (const [u, v] of [[iu + 0.12, 63.0], [66.0, iv + 0.12], [-0.12, 60.0], [60.0, -0.12]]) {
      const [x, z] = toWorld(u, v);
      rod(Pk, [x, 0.1, z], [x, TOP - 0.3, z], 0.055, '#55595b');
    }
  }

  // ---- forecourt paving, cycles
  const fore = ringWorld(forecourtRing());
  capFlat(bucket(B, 'concrete'), fore, 0.035, 6);
  avoid.push(fore);
  {
    const [ax, az] = dirWorld(1, 0);
    for (let i = 0; i < 3; i++) bike(Pk, ...toWorld(36.4, 59.2 + i * 0.75), ax, az, rand);
    colliders.push(ringWorld(rectRing({ u0: 35.8, u1: 37.0, v0: 58.8, v1: 61.0 })));
  }

  // ---- courtyards: walks, lawns, young trees, benches
  for (const c of ZK.courts) {
    const L = courtLayout(c);
    for (const p of L.paved) capFlat(bucket(B, 'concrete'), ringWorld(p), 0.035, 6);
    cap(Pk, ringWorld(L.lawn), 0.04, true, rgb('#5e9846'));
    avoid.push(ringWorld(rectRing(c)));
    const long = c.v1 - c.v0 > c.u1 - c.u0;
    const mu = (c.u0 + c.u1) / 2, mv = (c.v0 + c.v1) / 2;
    const spots = long ? [[mu, c.v0 + 8], [mu, c.v1 - 8]] : [[c.u0 + 8, mv], [c.u1 - 8, mv]];
    for (const [u, v] of spots) youngTree(Pk, ...toWorld(u, v), rand);
    const dir = long ? dirWorld(0, 1) : dirWorld(1, 0);
    const bs = long ? [[c.u0 + 2.6, mv], [c.u1 - 2.6, mv]] : [[mu, c.v0 + 2.6], [mu, c.v1 - 2.6]];
    for (const [u, v] of bs) bench(Pk, ...toWorld(u, v), dir);
  }

  // ---- roofs: water tanks, the steel frame near the corner with a floodlight, the hall's
  // ventilators
  {
    const yR = TOP - ROOF_IN;
    const tank = (u, v, n = 2) => {
      const [dux, duz] = dirWorld(1, 0);
      solid(Pk, ringWorld(rectRing({ u0: u - 1.0 * n, u1: u + 1.0 * n, v0: v - 0.9, v1: v + 0.9 })), yR, yR + 0.4, '#8d8b86');
      for (let k = 0; k < n; k++) {
        const s = (k - (n - 1) / 2) * 1.6;
        const [x, z] = toWorld(u, v);
        blob(Pk, new THREE.CylinderGeometry(0.62, 0.66, 1.35, 16), x + dux * s, yR + 1.07, z + duz * s, '#1d1e1f', 0.02, rand);
      }
    };
    for (const [u, v] of [[3.8, 60], [3.8, 20], [60, 3.8], [76.7, 18], [55, 31.6], [16, 77.7]]) tank(u, v);
    // steel frame over the tanks on the Main Road wing by the corner (photo: right wing)
    const F = { u0: 23.5, u1: 31.6, v0: 40.6, v1: 47.0 }, hF = 3.4, steel = '#8c949a';
    tank((F.u0 + F.u1) / 2, (F.v0 + F.v1) / 2, 3);
    const corners = [[F.u0, F.v0], [F.u1, F.v0], [F.u1, F.v1], [F.u0, F.v1]];
    const P3 = ([u, v], y) => { const [x, z] = toWorld(u, v); return [x, y, z]; };
    for (const c of [...corners, [(F.u0 + F.u1) / 2, F.v0], [(F.u0 + F.u1) / 2, F.v1]]) rod(Pk, P3(c, yR), P3(c, yR + hF), 0.07, steel);
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      rod(Pk, P3(a, yR + hF), P3(b, yR + hF), 0.06, steel);
      rod(Pk, P3(a, yR + 0.3), P3(b, yR + hF), 0.035, steel); // braces
      rod(Pk, P3(b, yR + 0.3), P3(a, yR + hF), 0.035, steel);
    }
    for (let u = F.u0 + 1.35; u < F.u1 - 0.2; u += 1.35) rod(Pk, P3([u, F.v0], yR + hF), P3([u, F.v1], yR + hF), 0.04, steel);
    solid(Pk, ringWorld(rectRing({ u0: F.u0 - 0.2, u1: F.u1 + 0.2, v0: F.v0 - 0.2, v1: F.v1 + 0.2 })), yR + hF + 0.05, yR + hF + 0.1, '#4a5560');
    // floodlight on the parapet at the corner of the frame
    const [fx, fz] = toWorld(ZK.inner[0] - 0.3, F.v0 + 0.6);
    rod(Pk, [fx, TOP, fz], [fx, TOP + 0.6, fz], 0.03, '#2f3133');
    blob(Pk, new THREE.BoxGeometry(0.4, 0.3, 0.25), fx, TOP + 0.7, fz, '#3a3c3e', 0, rand);
    // the hall's roof: ventilators
    const h = ZK.hall;
    for (const [u, v] of [[h.u0 + 4, h.v0 + 5], [h.u1 - 4, h.v0 + 5], [h.u0 + 4, h.v1 - 5], [h.u1 - 4, h.v1 - 5]]) {
      const [x, z] = toWorld(u, v);
      blob(Pk, new THREE.CylinderGeometry(0.25, 0.25, 0.6, 10), x, HALL_TOP + 0.3, z, '#9da2a5', 0, rand);
      blob(Pk, new THREE.SphereGeometry(0.34, 10, 6), x, HALL_TOP + 0.75, z, '#b9bec1', 0, rand);
    }
  }

  const meshes = meshesOf(B, materials(), null, 'zanskar-details');
  for (const m of meshes) scene.add(m);
  console.log(`Zanskar: ${colliders.length} colliders, ${floors.length} floors, ${ranged.length} ranged`);
  return { colliders, floors, avoid, ranged, ceilings };
}

// Flat textured cap (world metres / s), any simple ring.
function capFlat(bk, ring, y, s) {
  capHoles(bk, ring, [], y, s);
}

export const zanskar = { shell, details };
