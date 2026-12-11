// Girnar House, from the owner's photo `images (14).jpeg` (11 Dec 2026); the owner said
// Udaigiri is similar. The web (collegedunia) says both have 8 floors.
// - Eight storeys: orange-red brick up to the sixth floor, cream plaster for the top two
//   floors and the parapet, a cream band over the ground floor, dark windows in white
//   frames, drainpipes.
// - In a paved court: a block with a two-storey glass wall (grey-blue glass in an aluminium
//   grid) and the blue "GIRNAR HOUSE" board at its top, a ramp down to a basement in front of
//   it between brick walls with round ends, the entrance door with steps in the corner, a
//   long low brick planter, a brick plinth with steel railings along the next block.
// - Flat roofs: a taller cream stair tower, stair rooms, black tanks, solar panels.
// Which faces get the board, the glass and the entrance is read off the photo against the
// OSM outline (TODO: owner to verify). Each hostel's STYLED entry says where each piece goes:
// [edge, s along the edge from its left end seen from outside, ...].
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, pane, painter, texMaterial, facadeMaterials } from './facades.js';
import { wallEnds } from './hostelLayout.js';
import {
  bucket, solid, blob, outline, offsetRing, vquad, cquad, ringFace, cap, alongRing, rgb,
  snapshot, own, meshesOf, roofSpots, rod,
} from './hostelKit.js';

const PLINTH = 0.45, FLOOR = 3.2, FLOORS = 8;
const fl = (k) => PLINTH + k * FLOOR;
const TOP = fl(FLOORS) + 1.1; // 27.15 m
const CREAM_FROM = fl(6) - 0.1; // top two floors cream
const PARAPET_IN = 0.9;
const MOD = 3.0, TILE = 4 * MOD;

const BRICK = ['#b0533c', '#a84d37', '#b95b42', '#a24733', '#b45740', '#bd6247', '#a9503a'];
const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#c9c3b5', '#b9c7d4', '#8fa6bf'];

// ---------- Textures ----------
function wallTexture(withWindows, seed) {
  const W = withWindows ? 1024 : 256, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(seed);
  const P = painter(g, W, H, withWindows ? TILE : MOD, TOP);
  g.fillStyle = '#9d9086';
  g.fillRect(0, 0, W, H);
  const n = Math.max(1, Math.round(W / (0.23 * P.sx)));
  const bw = W / n, ch = 0.075 * P.sy;
  let row = 0;
  for (let y = H; y > -ch; y -= ch, row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < W; x += bw) {
      g.fillStyle = BRICK[Math.floor(rand() * BRICK.length)];
      g.fillRect(x + 0.6, y - ch + 0.9, bw - 1.2, ch - 1.5);
    }
  }
  patches(g, rand, W, H, Math.round((W * H) / 45000), 25, 160, 0.12);
  // cream plaster: the top two floors and the parapet; a band over the ground floor
  P.band(CREAM_FROM, TOP, '#e2d3b4');
  patches(g, rand, W, P.Y(CREAM_FROM), 12, 30, 140, 0.1);
  P.band(fl(1) - 0.15, fl(1) + 0.25, '#e2d3b4');
  P.band(CREAM_FROM - 0.06, CREAM_FROM, 'rgba(90,60,40,0.35)');
  P.band(TOP - 0.1, TOP, '#cfc0a2');
  P.band(0, PLINTH, '#7f746a');
  if (withWindows) {
    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < FLOORS; k++) {
        const x0 = m * MOD + 0.95, x1 = x0 + 1.1, y0 = fl(k) + 0.95, y1 = fl(k) + 2.3;
        P.box(x0 - 0.07, x1 + 0.07, y0 - 0.07, y1 + 0.07, '#ece8df');
        pane(g, rand, P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1), '#ece8df', CURTAINS);
        const gr = g.createLinearGradient(0, P.Y(y1), 0, P.Y(y1 - 0.35));
        gr.addColorStop(0, 'rgba(20,12,8,0.4)');
        gr.addColorStop(1, 'rgba(20,12,8,0)');
        g.fillStyle = gr;
        g.fillRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y1 - 0.35) - P.Y(y1));
        if (k >= 6) P.box(x0 - 0.12, x1 + 0.12, y0 - 0.12, y0 - 0.05, '#d4c6a9'); // sills on the cream
      }
    }
    P.box(2 * MOD - 0.06, 2 * MOD + 0.06, PLINTH, TOP - 0.5, '#8d9091');
  }
  grain(g, rand, W, H, 8000, 0.04);
  return toTexture(c);
}

// Glass wall: two storeys of grey-blue glass, aluminium grid, a spandrel between.
function glassTexture() {
  const W = 1024, H = 512; // 12 m x (fl(2) - PLINTH) m
  const { c, g } = makeCanvas(W, H);
  const rand = random(3505);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#7f97a6');
  gr.addColorStop(0.5, '#4e6573');
  gr.addColorStop(1, '#33454f');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(220,235,245,${0.04 + rand() * 0.07})`;
    const x = rand() * W;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 60, 0);
    g.lineTo(x - 40, H);
    g.lineTo(x - 100, H);
    g.fill();
  }
  g.fillStyle = 'rgba(255,230,180,0.08)'; // lights inside
  for (let i = 0; i < 6; i++) g.fillRect(rand() * W, H * 0.55 + rand() * H * 0.3, 60, 20);
  const al = '#b9bdbf';
  g.fillStyle = al;
  for (let x = 0; x <= W; x += W / 8) g.fillRect(x - 5, 0, 10, H);
  g.fillRect(0, 0, W, 12);
  g.fillRect(0, H - 12, W, 12);
  g.fillStyle = '#d9ccae'; // spandrel at the first floor
  g.fillRect(0, H / 2 - 18, W, 36);
  return toTexture(c);
}

function boardsTexture(list) {
  const W = 2048, RH = 256;
  const { c, g } = makeCanvas(W, RH * Math.max(1, list.length));
  list.forEach((h, row) => {
    const y0 = row * RH;
    const gr = g.createLinearGradient(0, y0, 0, y0 + RH);
    gr.addColorStop(0, '#2a55bd');
    gr.addColorStop(1, '#183f9f');
    g.fillStyle = gr;
    g.fillRect(0, y0, W, RH);
    g.strokeStyle = '#f2f4f8';
    g.lineWidth = 10;
    g.strokeRect(16, y0 + 16, W - 32, RH - 32);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 150px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    const text = `${h.en} HOUSE`;
    const w = g.measureText(text).width, k = Math.min(1, (W * 0.88) / w);
    g.save();
    g.translate(W / 2, y0 + RH / 2 + 6);
    g.scale(k, 1);
    g.fillText(text, 0, 0);
    g.restore();
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

function doorsTexture() {
  const W = 1024, H = 768;
  const { c, g } = makeCanvas(W, H);
  const rand = random(3509);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#3a4a54');
  gr.addColorStop(1, '#182024');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,226,170,0.12)';
  g.fillRect(W * 0.2, H * 0.25, W * 0.6, H * 0.75);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(210,222,230,${0.04 + rand() * 0.05})`;
    g.fillRect(rand() * W, 0, 25 + rand() * 50, H);
  }
  g.fillStyle = '#b9bdbf';
  const m = 14;
  g.fillRect(0, 0, W, m * 1.4);
  g.fillRect(0, H - m * 1.3, W, m * 1.3);
  g.fillRect(0, 0, m * 1.4, H);
  g.fillRect(W - m * 1.4, 0, m * 1.4, H);
  g.fillRect(0, H * 0.22, W, m);
  for (const x of [W * 0.25, W * 0.5, W * 0.75]) g.fillRect(x - m / 2, 0, m, H);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null, boardRows = [];
function materials() {
  if (mats) return mats;
  mats = {
    wall: texMaterial(wallTexture(true, 3501)),
    plain: texMaterial(wallTexture(false, 3502)),
    glass: texMaterial(glassTexture(), 0.25),
    roof: facadeMaterials().roof,
    boards: texMaterial(boardsTexture(boardRows), 0.45),
    doors: texMaterial(doorsTexture(), 0.3),
  };
  return mats;
}

// ---------- Shell (pickable) ----------
function shell(list) {
  boardRows = list.map((b) => b.styled);
  const B = {}, owners = {};
  for (const b of list) {
    const before = snapshot(B);
    const { ring, edges } = outline(b.polygon);
    alongRing(ring, edges, false, (a, c, nx, nz, len) => {
      const n = Math.round(len / MOD);
      if (len < 2.4 || n < 1) vquad(bucket(B, 'plain'), a, c, nx, nz, 0, TOP, 0, len / MOD, 0, 1);
      else vquad(bucket(B, 'wall'), a, c, nx, nz, 0, TOP, 0, n / 4, 0, 1);
    });
    const inner = offsetRing(ring, edges, -0.25);
    alongRing(inner, edges, true, (a, c, nx, nz) => cquad(bucket(B, 'parts'), a, c, nx, nz, TOP - PARAPET_IN, TOP, rgb('#d6c8aa')));
    ringFace(bucket(B, 'parts'), inner, ring, TOP, true, rgb('#e2d3b4'));
    cap(bucket(B, 'roof'), inner, TOP - PARAPET_IN, true, null, 8);
    own(B, before, owners, b);
  }
  return meshesOf(B, materials(), owners, 'girnar');
}

// ---------- Details ----------
function frame(b, i) {
  const { edges } = outline(b.polygon);
  const e = edges[i];
  const { l, rx, rz } = wallEnds(e.a, e.b, e.nx, e.nz);
  const p = (s, o) => [l[0] + rx * s + e.nx * o, l[1] + rz * s + e.nz * o];
  return { e, len: e.len, p, q: (a0, a1, o0, o1) => [p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1)] };
}

// Low brick wall from a to c with round ends; returns its collider.
function lowWall(P, a, c, h, w) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  const px = ((-(c[1] - a[1]) / l) * w) / 2, pz = (((c[0] - a[0]) / l) * w) / 2;
  const ring = [[a[0] + px, a[1] + pz], [c[0] + px, c[1] + pz], [c[0] - px, c[1] - pz], [a[0] - px, a[1] - pz]];
  solid(P, ring, 0, h, '#ad5039');
  solid(P, ring, h, h + 0.06, '#c9bfae');
  for (const q of [a, c]) {
    blob(P, new THREE.CylinderGeometry(w / 2, w / 2, h, 14), q[0], h / 2, q[1], '#ad5039');
    blob(P, new THREE.CylinderGeometry(w / 2 + 0.02, w / 2 + 0.02, 0.06, 14), q[0], h + 0.03, q[1], '#c9bfae');
  }
  const k = 1 + 0.5 / w; // round ends: a little longer and wider
  const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
  const ex = ((c[0] - a[0]) / 2) * (1 + w / l), ez = ((c[1] - a[1]) / 2) * (1 + w / l);
  return [[mx - ex + px * k, mz - ez + pz * k], [mx + ex + px * k, mz + ez + pz * k], [mx + ex - px * k, mz + ez - pz * k], [mx - ex - px * k, mz - ez - pz * k]];
}

function details(scene, list) {
  materials();
  const B = {};
  const colliders = [], floors = [], avoid = [];
  const rand = random(3533);
  const P = bucket(B, 'parts');
  for (const b of list) {
    const h = b.styled;
    const ring = outline(b.polygon).ring;
    const top = TOP - PARAPET_IN;
    // Roof: a taller cream stair tower (photo), stair rooms, tanks, solar panels
    roofSpots(ring, 4, 16, 4).forEach((s, i) => {
      const box = (hx, hz) => [[s.x - hx, s.z - hz], [s.x + hx, s.z - hz], [s.x + hx, s.z + hz], [s.x - hx, s.z + hz]];
      if (i < 2) {
        const hgt = i === 0 ? 6.2 : 2.8;
        solid(P, box(2.4, 2.0), top, top + hgt, '#e2d3b4');
        solid(P, box(2.55, 2.15), top + hgt, top + hgt + 0.25, '#d2c3a4');
        if (i === 0) for (const dz of [-2.02, 2.02]) solid(P, [[s.x - 0.5, s.z + dz - 0.01], [s.x + 0.5, s.z + dz - 0.01], [s.x + 0.5, s.z + dz + 0.01], [s.x - 0.5, s.z + dz + 0.01]], top + 3.6, top + 5.0, '#3b3431');
        for (const dx of [-0.8, 0.8]) blob(P, new THREE.CylinderGeometry(0.62, 0.66, 1.25, 16), s.x + dx, top + hgt + 0.87, s.z, '#1d1e1f', 0.02, rand);
      } else {
        for (let r = -1; r <= 1; r++) {
          const geo = new THREE.BoxGeometry(5.0, 0.06, 1.1);
          geo.rotateX(-0.35);
          blob(P, geo, s.x, top + 0.75, s.z + r * 1.9, '#24365a');
          solid(P, [[s.x - 2.4, s.z + r * 1.9 + 0.3], [s.x + 2.4, s.z + r * 1.9 + 0.3], [s.x + 2.4, s.z + r * 1.9 + 0.36], [s.x - 2.4, s.z + r * 1.9 + 0.36]], top, top + 0.55, '#8f9294');
        }
      }
    });
    // Board at the top of the glass block
    {
      const [i, at] = h.board, f = frame(b, i), hw = 3.4;
      const row = Math.max(0, boardRows.findIndex((r) => r.key === h.key));
      const v0 = 1 - (row + 1) / boardRows.length, v1 = 1 - row / boardRows.length;
      solid(P, f.q(at - hw, at + hw, 0, 0.1), fl(8) - 0.75, fl(8) + 0.35, '#1c3a8f');
      vquad(bucket(B, 'boards'), f.p(at - hw, 0.105), f.p(at + hw, 0.105), f.e.nx, f.e.nz, fl(8) - 0.75, fl(8) + 0.35, 0, 1, v0, v1);
    }
    // Two-storey glass wall with a cream band over it
    {
      const [i, s0, s1] = h.glass, f = frame(b, i);
      vquad(bucket(B, 'glass'), f.p(s0, 0.06), f.p(s1, 0.06), f.e.nx, f.e.nz, PLINTH, fl(2) - 0.1, 0, (s1 - s0) / 12, 0, 1);
      solid(P, f.q(s0 - 0.2, s1 + 0.2, 0, 0.45), fl(2) - 0.1, fl(2) + 0.15, '#d9ccae');
    }
    // Paved court
    for (const [i, s0, s1, depth] of h.court) cap(P, frame(b, i).q(s0, s1, 0.02, depth), 0.015, true, rgb('#b8b1a5'));
    // Ramp down to the basement: a dark opening under the glass, brick walls with round ends
    if (h.ramp) {
      const [i, at] = h.ramp, f = frame(b, i), w = 5.4, s0 = at - w / 2, s1 = at + w / 2;
      cquad(P, f.p(s0 + 0.2, 0.09), f.p(s1 - 0.2, 0.09), f.e.nx, f.e.nz, 0, 1.75, rgb('#141414'));
      solid(P, f.q(s0, s1, 0, 0.4), 1.75, 2.05, '#d4cab8');
      const [cx, cz] = f.p(at, 0.6);
      blob(P, new THREE.BoxGeometry(0.4, 1.75, 0.4), cx, 0.875, cz, '#cfc6b5');
      colliders.push(lowWall(P, f.p(s0, 0.25), f.p(s0, 8), 1.0, 0.35));
      colliders.push(lowWall(P, f.p(s1, 0.25), f.p(s1, 10), 1.0, 0.35));
      [['#77736d', 0, 2.5], ['#8b8780', 2.5, 5], ['#9d9890', 5, 7.5]].forEach(([c, o0, o1]) => cap(P, f.q(s0 + 0.2, s1 - 0.2, o0, o1), 0.025, true, rgb(c)));
      colliders.push(f.q(s0 + 0.2, s1 - 0.2, 0, 2.5)); // the steep end, by the opening
    }
    // Entrance: glass doors in a cream frame, a landing and two steps
    {
      const [i, at] = h.door, f = frame(b, i);
      solid(P, f.q(at - 1.75, at + 1.75, 0, 0.12), 0.3, 3.15, '#e2d3b4');
      vquad(bucket(B, 'doors'), f.p(at - 1.4, 0.13), f.p(at + 1.4, 0.13), f.e.nx, f.e.nz, 0.3, 2.95, 0, 1, 0, 1);
      solid(P, f.q(at - 1.9, at + 1.9, 0, 1.1), 3.15, 3.3, '#d9ccae'); // sunshade
      solid(P, f.q(at - 1.9, at + 1.9, 0, 1.3), 0, 0.3, '#9b968e');
      floors.push({ polygon: f.q(at - 1.9, at + 1.9, 0, 1.3), y: 0.3 });
      solid(P, f.q(at - 1.9, at + 1.9, 1.3, 1.65), 0, 0.15, '#a7a198');
      floors.push({ polygon: f.q(at - 1.9, at + 1.9, 1.3, 1.65), y: 0.15 });
      const [lx, lz] = f.p(at, 0.25);
      blob(P, new THREE.BoxGeometry(0.5, 0.08, 0.3), lx, 3.08, lz, '#f6f6ef'); // light
    }
    // Long low planter with shrubs
    if (h.planter) {
      const [i, s0, s1, o] = h.planter, f = frame(b, i);
      colliders.push(lowWall(P, f.p(s0, o), f.p(s1, o), 0.55, 1.3));
      for (let s = s0 + 0.3; s <= s1 - 0.3; s += 0.75) {
        const [x, z] = f.p(s, o + (rand() - 0.5) * 0.4);
        blob(P, new THREE.IcosahedronGeometry(0.36 + rand() * 0.12, 0), x, 0.85, z, rand() < 0.5 ? '#3e7a31' : '#4c8a3a', 0.2, rand);
      }
    }
    // Brick plinth with steel railings along a block
    if (h.rail) {
      const [i, s0, s1] = h.rail, f = frame(b, i), d = 2.2, y = 0.45;
      solid(P, f.q(s0, s1, 0, d), 0, y, '#ad5039');
      solid(P, f.q(s0 - 0.05, s1 + 0.05, d - 0.15, d + 0.05), y, y + 0.05, '#c9bfae');
      colliders.push(f.q(s0, s1, 0, d + 0.1));
      const a = f.p(s0, d - 0.05), c = f.p(s1, d - 0.05);
      for (const hy of [0.5, 0.95]) rod(P, [a[0], y + hy, a[1]], [c[0], y + hy, c[1]], 0.025, '#b9bdbf');
      for (let s = s0; s <= s1 + 0.01; s += 1.5) {
        const [x, z] = f.p(s, d - 0.05);
        rod(P, [x, y, z], [x, y + 0.95, z], 0.022, '#b9bdbf');
      }
    }
    for (const [i, s0, s1, depth] of h.court) avoid.push(frame(b, i).q(s0 - 2, s1 + 2, 0, depth + 6));
  }
  const meshes = meshesOf(B, materials(), null, 'girnar-details');
  for (const m of meshes) scene.add(m);
  return { colliders, floors, avoid };
}

export const girnar = { shell, details };
