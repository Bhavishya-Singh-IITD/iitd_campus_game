// Satpura House, from the owner's photo `images (15).jpeg` (11 Dec 2026).
// - In the middle a lower block faced in cream sandstone: the entrance with a small blue
//   board over it, a long ribbon window on the first floor, four tall windows on the second,
//   the blue "सतपुड़ा हाउस / SATPURA HOUSE" board on the parapet, two aerials.
// - On its left a taller exposed-brick block with small windows and a painted mural at its
//   foot; on its right the brick wing with grey concrete jali between brick piers.
// - In front a forecourt of striped pavers (yellow, red, grey), a round lawn island with the
//   "SATPURA" sign, bicycles by the wing, potted plants, hedges, a bench, a lamp post.
// The sandstone block is cut out of OSM's outline as a notch on its south face (STYLED
// `centre`: the face point and the notch's ends and depth); OSM says two levels, the photo
// shows three (centre) and four (brick); storeys and the Hindi spelling are guesses
// (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod, faceNear,
} from './hostelKit.js';

const PLINTH = 0.45, FLOOR = 3.2;
const fl = (k) => PLINTH + k * FLOOR;
const TOP = fl(4) + 0.9; // 14.15 m: brick blocks
const MID = fl(3) + 1.35; // 11.4 m: sandstone block
// The entrance in the middle of the sandstone front is open: you walk in (satpuraInside.js).
export const DOOR = { half: 2.6, top: 3.0 };
export const SATPURA = { TOP, MID };
const PARAPET_IN = 0.8;
const MOD = 3.4, TILE = 4 * MOD;

const BRICK = ['#a9553e', '#b25d45', '#9f4e39', '#b8644a', '#a65840', '#ad5a42'];
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4'];

// ---------- Textures ----------
function bricks(g, rand, W, H, sx, sy) {
  g.fillStyle = '#c4b19f';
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
  patches(g, rand, W, H, Math.round((W * H) / 45000), 25, 160, 0.12);
}

// Brick with small deep windows in pairs (the block left of the sandstone).
function brickTexture(withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? TILE : MOD, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#857a70');
  P.band(TOP - 0.12, TOP, '#d9cdb8');
  if (withWindows) {
    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < 4; k++) {
        for (const dx of [0.75, 1.85]) {
          const x0 = m * MOD + dx, x1 = x0 + 0.8, y0 = fl(k) + 1.0, y1 = fl(k) + 2.2;
          P.box(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, '#4a3b33');
          pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#3d342e', CURTAINS);
          const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 0.4));
          gr.addColorStop(0, 'rgba(25,12,8,0.5)');
          gr.addColorStop(1, 'rgba(25,12,8,0)');
          g.fillStyle = gr;
          g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y1 - 0.4) - P.Y(y1));
          P.box(x0 - 0.1, x1 + 0.1, y0 - 0.13, y0 - 0.04, '#d6c9b3');
        }
      }
    }
  }
  grain(g, rand, W, H, 6000, 0.05);
  return toTexture(c);
}

// The wing: brick piers with grey concrete jali between them, a cream band at every floor.
function jaliTexture() {
  const W = 1024, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3707);
  const P = painter(g, W, H, TILE, TOP);
  bricks(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#857a70');
  for (let m = 0; m < 4; m++) {
    const x0 = m * MOD + 0.8, x1 = (m + 1) * MOD - 0.05;
    for (let k = 1; k < 4; k++) {
      const y0 = fl(k) + 0.15, y1 = fl(k + 1) - 0.25;
      P.box(x0, x1, y0, y1, '#3a3d3f');
      g.fillStyle = '#9a9d9e';
      const st = 0.16;
      for (let x = x0; x < x1 - 0.01; x += st) for (let y = y0; y < y1 - 0.01; y += st) {
        g.fillRect(P.X(x), P.Y(y + st), P.X(Math.min(x1, x + st)) - P.X(x) - 3, P.Y(y) - P.Y(y + st) - 3);
      }
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), 6);
    }
    // ground floor: a window
    const wx = m * MOD + 1.3, wy = fl(0) + 0.9;
    P.box(wx - 0.05, wx + 1.45, wy - 0.05, wy + 1.35, '#4a3b33');
    pane(g, rand, P.X(wx), P.Y(wy + 1.3), P.X(wx + 1.4) - P.X(wx), P.Y(wy) - P.Y(wy + 1.3), '#3d342e', CURTAINS);
  }
  for (let k = 1; k <= 4; k++) P.band(fl(k) - 0.06, fl(k) + 0.12, '#d9cdb8');
  P.band(TOP - 0.12, TOP, '#d9cdb8');
  grain(g, rand, W, H, 6000, 0.05);
  return toTexture(c);
}

// Sandstone ashlar.
function ashlar(g, rand, W, H, sx, sy) {
  g.fillStyle = '#c9b38a';
  g.fillRect(0, 0, W, H);
  const bh = 0.6 * sy, bw = 1.2 * sx;
  let row = 0;
  for (let y = H; y > -bh; y -= bh, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      const v = rand();
      g.fillStyle = `rgb(${222 + v * 18},${200 + v * 18},${158 + v * 16})`;
      g.fillRect(x + 1.5, y - bh + 1.5, bw - 3, bh - 3);
    }
  }
  patches(g, rand, W, H, 14, 30, 150, 0.08);
}

// The sandstone block's front, one picture across the whole face (width w m).
function frontTexture(w) {
  const W = 2048, H = Math.round((2048 * MID) / w);
  const { c, g } = makeCanvas(W, H);
  const rand = random(3711);
  const P = painter(g, W, H, w, MID);
  ashlar(g, rand, W, H, P.sx, P.sy);
  P.band(0, PLINTH, '#9b8f80');
  const win = (x0, x1, y0, y1, n) => {
    P.box(x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, '#3c3a36');
    const pw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) pane(g, rand, P.X(x0 + i * pw + 0.04), P.Y(y1 - 0.04), P.X(pw - 0.08), P.Y(y0) - P.Y(y1 - 0.08), '#3c3a36', CURTAINS);
    const gr = g.createLinearGradient(0, P.Y(y1 + 0.1), 0, P.Y(y1 - 0.45));
    gr.addColorStop(0, 'rgba(40,25,10,0.45)');
    gr.addColorStop(1, 'rgba(40,25,10,0)');
    g.fillStyle = gr;
    g.fillRect(P.X(x0 - 0.1), P.Y(y1 + 0.1), P.X(x1 - x0 + 0.2), P.Y(y1 - 0.45) - P.Y(y1 + 0.1));
  };
  const mid = w / 2;
  // ground floor: entrance (dark, lit inside) and windows
  const ex0 = mid - 2.6, ex1 = mid + 2.6;
  P.box(ex0, ex1, 0.15, 3.0, '#1d1b19');
  const gr = g.createLinearGradient(0, P.Y(3.0), 0, P.Y(0.15));
  gr.addColorStop(0, 'rgba(255,220,160,0.05)');
  gr.addColorStop(1, 'rgba(255,220,160,0.18)');
  g.fillStyle = gr;
  g.fillRect(P.X(ex0), P.Y(3.0), P.X(ex1 - ex0), P.Y(0.15) - P.Y(3.0));
  for (const x of [1.4, 4.2, w - 5.6, w - 2.8]) win(x, x + 1.4, 1.0, 2.6, 2);
  P.band(fl(1) - 0.2, fl(1) + 0.15, '#e6d6b2'); // band over the ground floor
  // first floor: the ribbon window, single windows at the ends
  win(mid - 5.2, mid + 5.2, fl(1) + 0.75, fl(1) + 2.45, 7);
  win(1.4, 2.8, fl(1) + 0.8, fl(1) + 2.4, 1);
  win(w - 2.8, w - 1.4, fl(1) + 0.8, fl(1) + 2.4, 1);
  // second floor: four tall windows
  for (let i = 0; i < 4; i++) {
    const x = mid - 7.2 + i * 4.3;
    win(x, x + 1.5, fl(2) + 0.55, fl(2) + 2.65, 2);
  }
  P.band(fl(3) - 0.1, fl(3) + 0.1, '#e6d6b2');
  P.band(MID - 0.15, MID, '#e9dcbc');
  grain(g, rand, W, H, 7000, 0.04);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Boards: row 0 the big one (Hindi above English), row 1 the small one over the entrance.
function boardsTexture() {
  const W = 1024, RH = 256;
  const { c, g } = makeCanvas(W, RH * 2);
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  for (let row = 0; row < 2; row++) {
    const y0 = row * RH;
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2f63c6');
    gr.addColorStop(1, '#1d47a6');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
    g.strokeStyle = '#eef2f8';
    g.lineWidth = 7;
    g.strokeRect(9, y0 + 9, W - 18, RH - 18);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (row === 0) {
      g.font = `700 78px ${deva}`;
      g.fillText('सतपुड़ा हाउस', W / 2, y0 + 82);
      g.font = '800 92px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      const w = g.measureText('SATPURA HOUSE').width, k = Math.min(1, (W * 0.88) / w);
      g.save();
      g.translate(W / 2, y0 + 178);
      g.scale(k, 1);
      g.fillText('SATPURA HOUSE', 0, 0);
      g.restore();
    } else {
      g.font = `700 92px ${deva}`;
      const t = 'सतपुड़ा हाउस', w = g.measureText(t).width, k = Math.min(1, (W * 0.85) / w);
      g.save();
      g.translate(W / 2, y0 + RH / 2 + 6);
      g.scale(k, 1);
      g.fillText(t, 0, 0);
      g.restore();
    }
  }
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Striped pavers: diagonal bands of yellow, red and grey, small blocks in each.
function pavingTexture() {
  const W = 512, H = 512; // 6 m square
  const { c, g } = makeCanvas(W, H);
  const rand = random(3717);
  const cols = ['#d9b56a', '#c96a4f', '#d9b56a', '#aaa49a', '#d9b56a', '#c96a4f'];
  const bands = cols.length, bw = (W * 2) / bands;
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate(Math.PI / 4);
  for (let i = -bands; i < bands; i++) {
    g.fillStyle = cols[((i % bands) + bands) % bands];
    g.fillRect(i * bw * 0.5, -W, bw * 0.5, W * 2);
  }
  g.restore();
  g.fillStyle = 'rgba(60,40,30,0.18)'; // joints: 0.2 x 0.1 m blocks
  for (let y = 0; y < H; y += 8.5) g.fillRect(0, y, W, 1);
  for (let y = 0, r = 0; y < H; y += 8.5, r++) for (let x = (r % 2) * 8.5; x < W; x += 17) g.fillRect(x, y, 1, 8.5);
  patches(g, rand, W, H, 12, 20, 80, 0.08);
  grain(g, rand, W, H, 4000, 0.06);
  return toTexture(c, true);
}

// Painted mural at the foot of the brick block (people and shapes on a pale wall).
function muralTexture() {
  const W = 1024, H = 420;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3721);
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, '#e9dcae');
  gr.addColorStop(0.5, '#efe3bb');
  gr.addColorStop(1, '#d9cfa7');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(80,120,160,0.35)';
  g.beginPath();
  g.moveTo(0, H * 0.75);
  for (let x = 0; x <= W; x += 32) g.lineTo(x, H * 0.72 + Math.sin(x / 70) * 18);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  const person = (x, s, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, H * 0.3, 18 * s, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(x - 26 * s, H * 0.85);
    g.quadraticCurveTo(x - 30 * s, H * 0.4, x, H * 0.38);
    g.quadraticCurveTo(x + 30 * s, H * 0.4, x + 26 * s, H * 0.85);
    g.fill();
  };
  for (let i = 0; i < 7; i++) person(90 + i * 135 + rand() * 30, 1.1 + rand() * 0.6, ['#5b4636', '#3f5f7f', '#7a3d2c', '#4b5a3a'][i % 4]);
  g.strokeStyle = '#6b5a40';
  g.lineWidth = 10;
  g.strokeRect(5, 5, W - 10, H - 10);
  return toTexture(c);
}

function signTexture() {
  const W = 512, H = 128;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#2d5a33';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 92px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  g.fillText('SATPURA', W / 2, H / 2 + 4);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null, frontW = 20;
function materials() {
  if (mats) return mats;
  mats = {
    brick: texMaterial(brickTexture(true, 3701)),
    plain: texMaterial(brickTexture(false, 3702)),
    jali: texMaterial(jaliTexture()),
    front: texMaterial(frontTexture(frontW), 0.3),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(), 0.45),
    paving: Object.assign(texMaterial(pavingTexture(), 0.25), { polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }),
    mural: texMaterial(muralTexture(), 0.3),
    sign: texMaterial(signTexture(), 0.4),
  };
  return mats;
}

// ---------- The outline split: brick ring with a notch, and the sandstone block ----------
export function parts(b) {
  const { centre } = b.styled;
  const f = faceNear(b.polygon, ...centre.face);
  const { s0, s1, depth } = centre;
  const A = f.p(s0, 0), Bp = f.p(s1, 0), C = f.p(s1, -depth), D = f.p(s0, -depth);
  // Insert the notch into the ring where the face edge is.
  const ring = b.polygon.map((p) => [p[0], p[1]]);
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3;
  const i = ring.findIndex((p, k) => {
    const q = ring[(k + 1) % ring.length];
    return (same(p, f.e.a) && same(q, f.e.b)) || (same(p, f.e.b) && same(q, f.e.a));
  });
  const fromA = Math.hypot(ring[i][0] - A[0], ring[i][1] - A[1]) < Math.hypot(ring[i][0] - Bp[0], ring[i][1] - Bp[1]);
  const notch = fromA ? [A, D, C, Bp] : [Bp, C, D, A];
  const all = [...ring.slice(0, i + 1), ...notch, ...ring.slice(i + 1)];
  const brick = all.filter((p, k) => Math.hypot(p[0] - all[(k + 1) % all.length][0], p[1] - all[(k + 1) % all.length][1]) > 0.05);
  return { brick, mid: [A, Bp, C, D], f };
}

// ---------- Shell (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const { brick, mid, f } = parts(b);
    frontW = b.styled.centre.s1 - b.styled.centre.s0;
    const wingX = b.styled.wingFrom;
    {
      const { ring, edges } = outline(brick);
      alongRing(ring, edges, false, (a, c, nx, nz, len) => {
        const n = Math.round(len / MOD);
        const wing = (a[0] + c[0]) / 2 > wingX;
        if (len < 2.6 || n < 1) vquad(bucket(B, 'plain'), a, c, nx, nz, 0, TOP, 0, len / MOD, 0, 1);
        else vquad(bucket(B, wing ? 'jali' : 'brick'), a, c, nx, nz, 0, TOP, 0, n / 4, 0, 1);
      });
      const inner = offsetRing(ring, edges, -0.25);
      alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, TOP - PARAPET_IN, TOP, rgb('#a65840')));
      ringFace(bucket(B, 'parts'), inner, ring, TOP, true, rgb('#d9cdb8'));
      cap(bucket(B, 'roof'), inner, TOP - PARAPET_IN, true, null, 8);
    }
    {
      // sandstone block: only its front shows (the brick blocks hide the rest)
      // the front picture, with the entrance left open
      const { s0, s1 } = b.styled.centre, w = s1 - s0, cm = s0 + w / 2, u = (s) => (s - s0) / w;
      const e0 = cm - DOOR.half, e1 = cm + DOOR.half, bk = bucket(B, 'front');
      vquad(bk, f.p(s0, 0), f.p(e0, 0), f.e.nx, f.e.nz, 0, MID, 0, u(e0), 0, 1);
      vquad(bk, f.p(e1, 0), f.p(s1, 0), f.e.nx, f.e.nz, 0, MID, u(e1), 1, 0, 1);
      vquad(bk, f.p(e0, 0), f.p(e1, 0), f.e.nx, f.e.nz, DOOR.top, MID, u(e0), u(e1), DOOR.top / MID, 1);
      const { ring, edges } = outline(mid);
      const inner = offsetRing(ring, edges, -0.25);
      alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, MID - 1.0, MID, rgb('#d8c49b')));
      ringFace(bucket(B, 'parts'), inner, ring, MID, true, rgb('#e9dcbc'));
      cap(bucket(B, 'roof'), inner, MID - 1.0, true, null, 8);
    }
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'satpura');
}

// ---------- Details ----------
function bicycle(P, x, z, ang, col) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (u, y) => [x + ca * u, y, z + sa * u];
  for (const u of [-0.52, 0.52]) {
    const w = new THREE.TorusGeometry(0.33, 0.025, 5, 14);
    w.rotateY(-ang);
    blob(P, w, ...at(u, 0.35), '#1d1d1d');
  }
  const r = (p, q, c = col) => rod(P, p, q, 0.022, c);
  r(at(-0.52, 0.35), at(0, 0.38)); // chain stay
  r(at(0, 0.38), at(0.42, 0.78)); // down tube
  r(at(-0.3, 0.8), at(0.42, 0.8)); // top tube
  r(at(0, 0.38), at(-0.3, 0.8)); // seat tube
  r(at(-0.52, 0.35), at(-0.3, 0.8)); // seat stay
  r(at(0.42, 0.78), at(0.52, 0.35)); // fork
  r(at(0.42, 0.8), at(0.4, 1.0), '#2a2a2a');
  const hb = new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5);
  hb.rotateX(Math.PI / 2);
  hb.rotateY(-ang);
  blob(P, hb, ...at(0.4, 1.0), '#2a2a2a');
  blob(P, new THREE.BoxGeometry(0.22, 0.05, 0.1).rotateY(-ang), ...at(-0.32, 0.84), '#151515');
}

function pot(P, x, z, rand, big) {
  const r = big ? 0.32 : 0.22;
  blob(P, new THREE.CylinderGeometry(r, r * 0.75, r * 1.6, 10), x, r * 0.8, z, '#a8522f');
  blob(P, new THREE.IcosahedronGeometry(r * 1.5, 1), x, r * 1.6 + r * 0.9, z, rand() < 0.5 ? '#3d7a31' : '#4f8f3c', 0.2, rand);
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3733);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const h = b.styled;
    const { brick, f } = parts(b);
    const { s0, s1 } = h.centre;
    const w = s1 - s0, cm = s0 + w / 2;
    // Roofs: tanks and stair rooms on the brick, two aerials on the sandstone block
    roofSpots(brick, 3.2, 14, 5).forEach((s, i) => {
      const top = TOP - PARAPET_IN;
      const box = (hx, hz) => [[s.x - hx, s.z - hz], [s.x + hx, s.z - hz], [s.x + hx, s.z + hz], [s.x - hx, s.z + hz]];
      if (i % 2 === 0) {
        solid(P, box(2.0, 1.6), top, top + 2.7, '#a9553e');
        solid(P, box(2.2, 1.8), top + 2.7, top + 2.95, '#d9cdb8');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 3.57, s.z, '#1d1e1f', 0.02, rand);
      } else {
        solid(P, box(1.6, 0.9), top, top + 0.45, '#8d8b86');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 1.07, s.z, '#1d1e1f', 0.02, rand);
      }
    });
    for (const s of [cm - 3, cm + 2]) {
      const [x, z] = f.p(s, -4);
      rod(P, [x, MID - 1.0, z], [x, MID + 3.2, z], 0.035, '#9a9a96');
      rod(P, [x - 0.4, MID + 2.6, z], [x + 0.4, MID + 2.6, z], 0.015, '#9a9a96');
    }
    // Boards: the big one on the parapet, the small one over the entrance
    const q = f.q;
    solid(P, q(cm - 3.1, cm + 3.1, 0, 0.1), MID - 1.25, MID - 0.05, '#1d47a6');
    vquad(bucket(B, 'boards'), f.p(cm - 3.1, 0.105), f.p(cm + 3.1, 0.105), f.e.nx, f.e.nz, MID - 1.25, MID - 0.05, 0, 1, 0.5, 1);
    solid(P, q(cm - 2.0, cm + 2.0, 0, 0.08), 3.08, 3.6, '#1d47a6');
    vquad(bucket(B, 'boards'), f.p(cm - 2.0, 0.085), f.p(cm + 2.0, 0.085), f.e.nx, f.e.nz, 3.08, 3.6, 0, 1, 0, 0.5);
    solid(P, q(cm - 2.9, cm + 2.9, 0, 1.4), 3.0, 3.08, '#e6d6b2'); // slim slab over the entrance
    solid(P, q(cm - 2.8, cm + 2.8, 0, 1.2), 0, 0.15, '#b8ae9c');
    floors.push({ polygon: q(cm - 2.8, cm + 2.8, 0, 1.2), y: 0.15 });
    // Mural at the foot of the brick block, left of the sandstone
    vquad(bucket(B, 'mural'), f.p(s0 - 7.4, 0.05), f.p(s0 - 0.6, 0.05), f.e.nx, f.e.nz, 0.5, 3.3, 0, 1, 0, 1);
    // Forecourt of striped pavers (lifted and offset like the grass layer: the big base
    // ground plane wins over anything closer to it when seen from low down)
    cap(bucket(B, 'paving'), h.court, 0.045, true, null, 6);
    avoid.push(h.court);
    // Lawn island with the SATPURA sign
    {
      const [x, z] = h.island;
      blob(P, new THREE.CylinderGeometry(2.7, 2.75, 0.32, 28), x, 0.16, z, '#b9705a');
      blob(P, new THREE.CylinderGeometry(2.55, 2.55, 0.06, 28), x, 0.33, z, '#5f9a45', 0.05, rand);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        blob(P, new THREE.IcosahedronGeometry(0.32, 0), x + Math.cos(a) * 1.9, 0.55, z + Math.sin(a) * 1.9, '#3f7f33', 0.2, rand);
      }
      const dx = -f.e.nx, dz = -f.e.nz; // sign faces the court's open side (away from the face)
      const rx = f.rx, rz = f.rz;
      const c0 = [x - dx * 2.0 - rx * 1.3, z - dz * 2.0 - rz * 1.3], c1 = [x - dx * 2.0 + rx * 1.3, z - dz * 2.0 + rz * 1.3];
      solid(P, [c0, c1, [c1[0] + dx * 0.12, c1[1] + dz * 0.12], [c0[0] + dx * 0.12, c0[1] + dz * 0.12]], 0.3, 0.95, '#2d5a33');
      vquad(bucket(B, 'sign'), [c0[0] - dx * 0.005, c0[1] - dz * 0.005], [c1[0] - dx * 0.005, c1[1] - dz * 0.005], f.e.nx, f.e.nz, 0.32, 0.93, 0, 1, 0, 1);
      const ring = [];
      for (let i = 0; i < 12; i++) ring.push([x + Math.cos((i / 12) * Math.PI * 2) * 2.8, z + Math.sin((i / 12) * Math.PI * 2) * 2.8]);
      colliders.push(ring);
    }
    // Bicycles along the wing
    const wf = faceNear(b.polygon, ...h.wing);
    for (let i = 0; i < 7; i++) {
      const s = 2 + i * 0.9 + rand() * 0.2;
      const [x, z] = wf.p(s, 1.3);
      bicycle(P, x, z, Math.atan2(wf.e.nz, wf.e.nx) + (rand() - 0.5) * 0.2, ['#1f3f8a', '#8a1f1f', '#1d1d1d', '#2f6f3f', '#5a5a5a'][i % 5]);
    }
    colliders.push(wf.q(1.4, 8.6, 0.4, 2.3));
    // Pots, hedges, a bench, a lamp post
    for (let s = 1.0; s < s0 - 8; s += 1.6) pot(P, ...f.p(s, 0.8), rand, false);
    for (const s of [s0 + 0.9, s0 + 2.0, s1 - 2.0, s1 - 0.9]) pot(P, ...f.p(s, 1.6), rand, true);
    for (let s = s0 - 7.6; s < s0 - 0.5; s += 0.9) {
      const [x, z] = f.p(s, 0.9);
      blob(P, new THREE.BoxGeometry(0.9, 0.7, 0.8).rotateY(-Math.atan2(f.rz, f.rx)), x, 0.35, z, '#3c7a30', 0.15, rand);
    }
    {
      const [x, z] = f.p(s0 - 10, 4.5);
      const ang = Math.atan2(f.rz, f.rx);
      const seat = new THREE.BoxGeometry(1.8, 0.06, 0.45).rotateY(-ang);
      blob(P, seat, x, 0.45, z, '#3d6e3a');
      const back = new THREE.BoxGeometry(1.8, 0.4, 0.05).rotateY(-ang);
      blob(P, back, x - f.e.nx * 0.22, 0.75, z - f.e.nz * 0.22, '#3d6e3a');
      for (const u of [-0.8, 0.8]) blob(P, new THREE.BoxGeometry(0.06, 0.45, 0.4).rotateY(-ang), x + f.rx * u, 0.22, z + f.rz * u, '#2a2a2a');
      const c = (u, o) => [x + f.rx * u + f.e.nx * o, z + f.rz * u + f.e.nz * o];
      colliders.push([c(-0.95, -0.35), c(0.95, -0.35), c(0.95, 0.3), c(-0.95, 0.3)]);
    }
    {
      const [x, z] = h.lamp;
      blob(P, new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), x, 2.3, z, '#5b5f61');
      blob(P, new THREE.SphereGeometry(0.22, 10, 8), x, 4.75, z, '#f3efdc');
      colliders.push([[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]]);
    }
  }
  const meshes = meshesOf(B, materials(), null, 'satpura-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const satpura = { shell, details };
