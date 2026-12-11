// Vindhyachal, from the owner's photo `50459604371_c04e428227_z.jpg` (11 Dec 2026).
// - The hostel: coral-red plaster, white two-leaf windows with a cream hood over each and a
//   cream sill, grey drainpipes, AC units by the ground-floor windows, a cream cornice.
// - In front, by the road: a one-storey cream entrance block with big aluminium windows, a
//   deep fascia with the blue "विंध्याचल • VINDHYACHAL" board, the door under a small slab.
// - At the block's road end a tall rough-stone wall with a red and black mural, a floodlight
//   on top; a black lamp post, shrubs, a palm, potted marigolds.
// OSM has one outline; the part on the road side of STYLED `cut` (z) and west of `split` (x)
// is the entrance block, the rest the hostel; `front` is a point by the block's board face. Storeys (five, counted on the photo) and the block's extent are guesses
// (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod,
} from './hostelKit.js';
import { wallEnds } from './hostelLayout.js';

const PLINTH = 0.45, FLOOR = 3.2, FLOORS = 5;
const fl = (k) => PLINTH + k * FLOOR;
const TOP = fl(FLOORS) + 0.9; // 17.35 m
const PARAPET_IN = 0.8;
const MOD = 3.4, TILE = 4 * MOD;
const LOW = 4.4; // entrance block
const LOW_MOD = 2.4;
const STONE = { h: 6.4, depth: 3.0, out: 0.5 };

const PLASTER = ['#d9553f', '#d4503b', '#de5b44', '#cf4d39'];
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4'];

// ---------- Textures ----------
function plaster(g, rand, W, H, base, n) {
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) {
    g.fillStyle = PLASTER[Math.floor(rand() * PLASTER.length)] + '55';
    const r = 20 + rand() * 120;
    g.beginPath();
    g.arc(rand() * W, rand() * H, r, 0, Math.PI * 2);
    g.fill();
  }
  patches(g, rand, W, H, Math.round((W * H) / 50000), 30, 150, 0.08);
  grain(g, rand, W, H, Math.round((W * H) / 70), 0.06);
}

function wallTexture(withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = 1536;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? TILE : MOD, TOP);
  plaster(g, rand, W, H, '#d6523d', withWindows ? 260 : 60);
  P.band(0, PLINTH, '#8e8279');
  P.band(TOP - 0.45, TOP, '#e6dcc6');
  P.band(TOP - 0.55, TOP - 0.45, 'rgba(70,30,20,0.3)');
  if (withWindows) {
    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < FLOORS; k++) {
        const x0 = m * MOD + 1.0, x1 = x0 + 1.35, y0 = fl(k) + 0.95, y1 = fl(k) + 2.3;
        P.box(x0 - 0.08, x1 + 0.08, y0 - 0.08, y1 + 0.08, '#f4f2ec');
        pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#f4f2ec', CURTAINS);
        P.box(x0 - 0.3, x1 + 0.3, y1 + 0.18, y1 + 0.34, '#eadfc8'); // hood
        const gr = g.createLinearGradient(0, P.Y(y1 + 0.18), 0, P.Y(y1 - 0.25));
        gr.addColorStop(0, 'rgba(60,20,10,0.38)');
        gr.addColorStop(1, 'rgba(60,20,10,0)');
        g.fillStyle = gr;
        g.fillRect(P.X(x0 - 0.3), P.Y(y1 + 0.18), P.X(x1 + 0.3) - P.X(x0 - 0.3), P.Y(y1 - 0.25) - P.Y(y1 + 0.18));
        P.box(x0 - 0.15, x1 + 0.15, y0 - 0.16, y0 - 0.06, '#e3d8c0'); // sill
      }
    }
    P.box(2 * MOD - 0.06, 2 * MOD + 0.06, PLINTH, TOP - 0.5, '#8a8d8f'); // drainpipe
    for (let i = 0; i < 3; i++) { // AC units, most by the ground floor (photo)
      const m = Math.floor(rand() * 4), k = i === 2 ? 1 + Math.floor(rand() * 3) : 0;
      const x = m * MOD + 2.55, y = fl(k) + 2.0;
      P.box(x, x + 0.8, y, y + 0.55, '#ecebe6');
      g.fillStyle = '#9a9a96';
      g.beginPath();
      g.arc(P.X(x + 0.3), P.Y(y + 0.275), 0.2 * P.sx, 0, Math.PI * 2);
      g.fill();
    }
  }
  grain(g, rand, W, H, 6000, 0.04);
  return toTexture(c);
}

// Entrance block: cream plaster, big aluminium windows, a deep fascia.
function lowTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3611);
  const P = painter(g, W, H, LOW_MOD * 2, LOW);
  g.fillStyle = '#e8dfca';
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 10, 20, 90, 0.08);
  P.band(0, 0.3, '#9b9086');
  P.band(LOW - 1.45, LOW - 1.38, 'rgba(90,70,50,0.35)');
  for (let m = 0; m < 2; m++) {
    const x0 = m * LOW_MOD + 0.25, x1 = x0 + LOW_MOD - 0.5;
    P.box(x0 - 0.06, x1 + 0.06, 0.55, 2.75, '#b9bcbd');
    for (let j = 0; j < 2; j++) {
      const a = x0 + j * ((x1 - x0) / 2) + 0.05, b = a + (x1 - x0) / 2 - 0.1;
      pane(g, rand, P.X(a), P.Y(2.7), P.X(b) - P.X(a), P.Y(0.6) - P.Y(2.7), '#b9bcbd', ['#f1efe9', '#e6e3db', '#dfe4e8']);
    }
  }
  grain(g, rand, W, H, 3000, 0.04);
  return toTexture(c);
}

// Rough stone (random rubble), optionally with the red and black mural.
function stoneTexture(mural, wM, hM) {
  const W = mural ? 1024 : 512, H = mural ? Math.round((1024 * hM) / wM) : 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(mural ? 3621 : 3622);
  g.fillStyle = '#4c463f';
  g.fillRect(0, 0, W, H);
  const s = W / (mural ? wM : 4); // px per m
  for (let y = 0; y < H; y += 0.28 * s) {
    for (let x = -rand() * 0.3 * s; x < W; ) {
      const w = (0.25 + rand() * 0.35) * s, h = (0.18 + rand() * 0.12) * s;
      const v = 105 + rand() * 60;
      g.fillStyle = `rgb(${v + 12},${v + 4},${v - 8})`;
      g.beginPath();
      g.moveTo(x + rand() * 6, y + rand() * 6);
      g.lineTo(x + w - rand() * 6, y + rand() * 5);
      g.lineTo(x + w - rand() * 4, y + h - rand() * 6);
      g.lineTo(x + rand() * 5, y + h - rand() * 4);
      g.closePath();
      g.fill();
      x += w + 0.03 * s;
    }
  }
  patches(g, rand, W, H, 18, 30, 140, 0.12);
  if (mural) {
    // Sweeping wing / flame shapes: black bands with red edges (photo, left of the board)
    const cx = W * 0.58, cy = H * 0.6;
    const petal = (ang, len, wid, col) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(ang);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(len * 0.45, -wid, len, -wid * 0.15);
      g.quadraticCurveTo(len * 0.55, wid * 0.35, 0, 0);
      g.fill();
      g.restore();
    };
    const L = W * 0.5;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.62 + i * 0.36, k = 1 - Math.abs(i - 3.5) * 0.08;
      petal(a, L * k, L * 0.24, '#b3221e');
      petal(a + 0.06, L * k * 0.9, L * 0.18, '#141212');
    }
    g.fillStyle = '#141212';
    g.beginPath();
    g.arc(cx, cy, W * 0.05, 0, Math.PI * 2);
    g.fill();
  }
  grain(g, rand, W, H, 5000, 0.05);
  return toTexture(c, !mural);
}

function boardTexture() {
  const W = 2048, H = 240;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2b4fb3');
  gr.addColorStop(1, '#1b3b93');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8ecf4';
  g.lineWidth = 8;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  const hi = 'विंध्याचल', en = 'VINDHYACHAL';
  g.font = `700 165px ${deva}`;
  const wHi = g.measureText(hi).width;
  g.font = '800 120px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  const wEn = g.measureText(en).width;
  const gap = 150, total = wHi + gap + wEn, k = Math.min(1, (W * 0.9) / total);
  g.save();
  g.translate(W / 2 - (total * k) / 2, H / 2 + 8);
  g.scale(k, 1);
  g.font = `700 165px ${deva}`;
  g.fillText(hi, 0, 6);
  g.beginPath();
  g.arc(wHi + gap / 2, 0, 16, 0, Math.PI * 2);
  g.fill();
  g.font = '800 120px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  g.fillText(en, wHi + gap, 4);
  g.restore();
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

function doorTexture() {
  const W = 512, H = 512;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2b2a28');
  gr.addColorStop(1, '#121110');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,225,170,0.12)';
  g.fillRect(W * 0.3, H * 0.2, W * 0.4, H * 0.8);
  g.fillStyle = '#b9bcbd';
  g.fillRect(0, 0, W, 16);
  g.fillRect(0, 0, 16, H);
  g.fillRect(W - 16, 0, 16, H);
  g.fillRect(W / 2 - 6, 16, 12, H);
  g.fillStyle = '#f2efe6';
  g.fillRect(W * 0.62, H * 0.38, 70, 90); // notice
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    wall: texMaterial(wallTexture(true, 3601)),
    plain: texMaterial(wallTexture(false, 3602)),
    low: texMaterial(lowTexture()),
    stone: texMaterial(stoneTexture(false), 0.25),
    mural: texMaterial(stoneTexture(true, 7.6, STONE.h), 0.25),
    board: texMaterial(boardTexture(), 0.45),
    door: texMaterial(doorTexture(), 0.3),
    roof: facadeMaterials().roof,
  };
  return mats;
}

// ---------- Splitting the outline ----------
// Keep the part of a ring where sign * (p[axis] - v) >= 0 for every plane (Sutherland-Hodgman).
function clipRing(ring, planes) {
  let out = ring;
  for (const [axis, v, sign] of planes) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      const da = sign * (a[axis] - v), db = sign * (b[axis] - v);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  let pts = out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01;
  });
  for (let again = true; again && pts.length > 3; ) { // drop straight-through points and spikes
    again = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], p = pts[i], c = pts[(i + 1) % pts.length];
      if (Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) < 0.01) {
        pts.splice(i, 1);
        again = true;
        break;
      }
    }
  }
  return pts;
}

function area(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(s / 2);
}

// The entrance block (z beyond the cut, x up to the split) and the hostel (the rest).
function parts(b) {
  const { cut, split } = b.styled;
  const low = clipRing(b.polygon, [[1, cut, 1], [0, split, -1]]);
  const high = [clipRing(b.polygon, [[1, cut, -1]]), clipRing(b.polygon, [[1, cut, 1], [0, split, 1]])].filter((r) => r.length > 2 && area(r) > 2);
  return { low, high };
}

// The edge of an outline whose middle is nearest to [x, z], with its frame.
function faceNear(polygon, x, z) {
  const { edges } = outline(polygon);
  let best = edges[0], d = Infinity;
  for (const e of edges) {
    const m = Math.hypot((e.a[0] + e.b[0]) / 2 - x, (e.a[1] + e.b[1]) / 2 - z);
    if (m < d) [best, d] = [e, m];
  }
  const { l, rx, rz } = wallEnds(best.a, best.b, best.nx, best.nz);
  const p = (s, o) => [l[0] + rx * s + best.nx * o, l[1] + rz * s + best.nz * o];
  return { e: best, len: best.len, rx, rz, p, q: (a0, a1, o0, o1) => [p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1)] };
}

// ---------- Shell (pickable) ----------
function shell(list) {
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const { low, high } = parts(b);
    for (const ringIn of high) {
      const { ring, edges } = outline(ringIn);
      alongRing(ring, edges, false, (a, c, nx, nz, len) => {
        const n = Math.round(len / MOD);
        if (len < 2.6 || n < 1) vquad(bucket(B, 'plain'), a, c, nx, nz, 0, TOP, 0, len / MOD, 0, 1);
        else vquad(bucket(B, 'wall'), a, c, nx, nz, 0, TOP, 0, n / 4, 0, 1);
      });
      const inner = offsetRing(ring, edges, -0.25);
      alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, TOP - PARAPET_IN, TOP, rgb('#c9583f')));
      ringFace(bucket(B, 'parts'), inner, ring, TOP, true, rgb('#e6dcc6'));
      cap(bucket(B, 'roof'), inner, TOP - PARAPET_IN, true, null, 8);
    }
    if (low.length > 2) {
      const { ring, edges } = outline(low);
      alongRing(ring, edges, false, (a, c, nx, nz, len) => {
        vquad(bucket(B, 'low'), a, c, nx, nz, 0, LOW, 0, Math.max(0.5, Math.round(len / LOW_MOD)) / 2, 0, 1);
      });
      const inner = offsetRing(ring, edges, -0.2);
      alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, LOW - 0.5, LOW, rgb('#d9cfb8')));
      ringFace(bucket(B, 'parts'), inner, ring, LOW, true, rgb('#efe7d4'));
      cap(bucket(B, 'roof'), inner, LOW - 0.5, true, null, 8);
    }
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'vindhyachal');
}

// ---------- Details ----------
function shrub(P, x, z, rand, r = 0.5) {
  blob(P, new THREE.IcosahedronGeometry(r + rand() * 0.2, 1), x, r * 0.8, z, rand() < 0.5 ? '#3a7a30' : '#4a8a38', 0.2, rand);
}

function palm(P, x, z, rand) {
  rod(P, [x, 0, z], [x + 0.2, 2.6, z + 0.1], 0.12, '#7a6650');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.3, len = 1.4 + rand() * 0.5;
    const geo = new THREE.BoxGeometry(len, 0.04, 0.32);
    geo.translate(len / 2, 0, 0);
    geo.rotateZ(-0.35 - rand() * 0.35);
    geo.rotateY(a);
    blob(P, geo, x + 0.2, 2.6, z + 0.1, '#4f8a35', 0.15, rand);
  }
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3633);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const h = b.styled;
    const { low, high } = parts(b);
    // Roofs: stair rooms and black tanks
    for (const ring of high) {
      const top = TOP - PARAPET_IN;
      roofSpots(ring, 3.2, 15, 4).forEach((s, i) => {
        const box = (hx, hz) => [[s.x - hx, s.z - hz], [s.x + hx, s.z - hz], [s.x + hx, s.z + hz], [s.x - hx, s.z + hz]];
        if (i % 2 === 0) {
          solid(P, box(2.0, 1.6), top, top + 2.7, '#d4503b');
          solid(P, box(2.2, 1.8), top + 2.7, top + 2.95, '#e6dcc6');
          for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 3.57, s.z, '#1d1e1f', 0.02, rand);
        } else {
          solid(P, box(1.6, 0.9), top, top + 0.45, '#8d8b86');
          for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + 1.07, s.z, '#1d1e1f', 0.02, rand);
        }
      });
    }
    if (low.length < 3) continue;
    const f = faceNear(low, ...h.front); // the entrance block's face with the board
    const { e } = f;
    // Stone wall with the mural at the road end (s = 0 is the road end of the face)
    {
      const { h: sh, depth, out } = STONE;
      const ring = [f.p(-out, out), f.p(depth, out), f.p(depth, -6.8), f.p(-out, -6.8)];
      // walls: the road face (mural), the rest plain stone
      const { ring: r, edges } = outline(ring);
      alongRing(r, edges, false, (a, c, nx, nz, len) => {
        const roadFace = nx * -f.rx + nz * -f.rz > 0.7;
        if (roadFace) vquad(bucket(B, 'mural'), a, c, nx, nz, 0, sh, 0, 1, 0, 1);
        else vquad(bucket(B, 'stone'), a, c, nx, nz, 0, sh, 0, len / 4, 0, sh / 4);
      });
      cap(P, r, sh, true, rgb('#6f675d'));
      colliders.push(ring);
      // floodlight on top, at the corner by the board
      const [x, z] = f.p(depth - 0.3, out - 0.2);
      blob(P, new THREE.BoxGeometry(0.5, 0.35, 0.3), x, sh + 0.35, z, '#3a3d40');
      blob(P, new THREE.BoxGeometry(0.42, 0.28, 0.05), x + f.e.nx * 0.16, sh + 0.35, z + f.e.nz * 0.16, '#f4f1e2');
    }
    // Board on the fascia
    const s0 = STONE.depth + 0.4, s1 = Math.min(f.len - 0.6, s0 + 8.6);
    solid(P, f.q(s0, s1, 0, 0.08), LOW - 1.3, LOW - 0.25, '#183a8f');
    vquad(bucket(B, 'board'), f.p(s0, 0.085), f.p(s1, 0.085), e.nx, e.nz, LOW - 1.3, LOW - 0.25, 0, 1, 0, 1);
    // Door under a small slab near the far end
    const dAt = Math.min(f.len - 1.6, s1 - 0.6);
    vquad(bucket(B, 'door'), f.p(dAt - 1.1, 0.04), f.p(dAt + 1.1, 0.04), e.nx, e.nz, 0, 2.5, 0, 1, 0, 1);
    solid(P, f.q(dAt - 1.4, dAt + 1.4, 0, 1.3), 2.7, 2.85, '#eee7d6');
    solid(P, f.q(dAt - 1.5, dAt + 1.5, 0, 1.6), 0, 0.12, '#a39d94');
    floors.push({ polygon: f.q(dAt - 1.5, dAt + 1.5, 0, 1.6), y: 0.12 });
    // Lamp post in front of the board
    {
      const [x, z] = f.p(s0 + 3.2, 2.4);
      blob(P, new THREE.CylinderGeometry(0.07, 0.09, 4.8, 8), x, 2.4, z, '#1a1a1a');
      blob(P, new THREE.CylinderGeometry(0.22, 0.14, 0.45, 8), x, 5.0, z, '#1a1a1a');
      blob(P, new THREE.CylinderGeometry(0.16, 0.16, 0.25, 8), x, 4.7, z, '#f3efdc');
      colliders.push([[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]]);
    }
    // Shrubs along the face, a palm by the door, marigold pots by the hostel wall
    for (let s = s0 + 0.6; s < dAt - 1.6; s += 1.1) shrub(P, ...f.p(s, 0.9 + rand() * 0.3), rand, 0.45);
    palm(P, ...f.p(dAt + 1.9, 1.3), rand);
    for (let i = 0; i < 6; i++) {
      const [x, z] = f.p(f.len + 1.0 + i * 0.9, 1.0);
      blob(P, new THREE.CylinderGeometry(0.22, 0.17, 0.4, 10), x, 0.2, z, '#8b4a2b');
      for (let k = 0; k < 3; k++) blob(P, new THREE.IcosahedronGeometry(0.12, 0), x + (rand() - 0.5) * 0.25, 0.5 + rand() * 0.1, z + (rand() - 0.5) * 0.25, rand() < 0.7 ? '#f29a1d' : '#3f7a2f', 0.1, rand);
    }
    avoid.push(f.q(-3, f.len + 8, 0, 9));
  }
  const meshes = meshesOf(B, materials(), null, 'vindhyachal-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const vindhyachal = { shell, details };
