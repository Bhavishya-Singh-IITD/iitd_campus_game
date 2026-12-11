// Inside Satpura House (owner, 11 Dec: "if possible to interior bna dena hostel ke andr ka
// ... poora realistic lgna chahiye"): the ground floor of the sandstone block, entered
// through its open front entrance (satpura.js).
// - Lobby: kota-stone floor, cream walls with a darker oil-paint dado, the hostel office
//   counter with a register and a phone, a sofa, notice boards, a water cooler, a clock,
//   a plant, tube lights.
// - A corridor across the block with numbered room doors, a fire extinguisher, a dustbin.
// - One room open: a bed, a study table under the window with a chair, a lamp, books and a
//   laptop, a steel almirah, a wall shelf, a poster, a ceiling fan, a tube light, a bucket
//   and mug, a dustbin; its door stands open.
// - The common room: TV on the wall, plastic chairs, a table-tennis table, a carrom board,
//   newspapers.
// From the web: IIT Delhi rooms have beds, study tables, chairs, tube lights and windows,
// and each hostel has a common room (student pages); common rooms at IITs have a TV and
// carrom (other IITs' pages). The almirah, the layout, room numbers and sizes are game
// guesses (TODO: owner to verify).
// Returns ranged walls (they stop the camera too), floors and the ceiling for the camera.
//
// Local frame: s along the sandstone front from its left end (seen from outside), d into
// the block from the front face. Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { makeCanvas, toTexture, random, patches, grain, texMaterial } from './facades.js';
import { bucket, solid, blob, vquad, cap, rgb, meshesOf } from './hostelKit.js';
import { parts, DOOR, SATPURA } from './satpura.js';

const Y0 = 0.15; // floor (same as the entrance step)
const CEIL = 3.65;
const T = 0.15; // partition walls
const DOOR_H = 2.1, DOOR_W = 0.95;

// ---------- Textures ----------
function plasterTexture() {
  const W = 256, H = 512; // 2 m x 3.5 m
  const { c, g } = makeCanvas(W, H);
  const rand = random(3801);
  const py = (y) => H - ((y - Y0) / (CEIL - Y0)) * H;
  g.fillStyle = '#efe6cf';
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 8, 20, 90, 0.05);
  g.fillStyle = '#a9b59a'; // oil-paint dado
  g.fillRect(0, py(1.25), W, py(Y0) - py(1.25));
  g.fillStyle = '#7f8b70';
  g.fillRect(0, py(1.27), W, 4);
  g.fillStyle = '#8c8577'; // skirting
  g.fillRect(0, py(0.25), W, py(Y0) - py(0.25));
  grain(g, rand, W, H, 1500, 0.04);
  return toTexture(c, true);
}

function tileTexture() {
  const W = 512, H = 512; // 2.4 m square: 4 x 4 kota-stone tiles
  const { c, g } = makeCanvas(W, H);
  const rand = random(3803);
  const n = 4, t = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = rand();
    g.fillStyle = `rgb(${150 + v * 20},${160 + v * 18},${140 + v * 14})`;
    g.fillRect(i * t, j * t, t, t);
    for (let k = 0; k < 30; k++) {
      g.fillStyle = `rgba(${90 + rand() * 60},${100 + rand() * 50},${80 + rand() * 40},0.12)`;
      g.fillRect(i * t + rand() * t, j * t + rand() * t, 4 + rand() * 30, 2 + rand() * 6);
    }
    g.fillStyle = 'rgba(60,60,50,0.45)';
    g.fillRect(i * t, j * t, t, 2);
    g.fillRect(i * t, j * t, 2, t);
  }
  grain(g, rand, W, H, 4000, 0.05);
  return toTexture(c, true);
}

// Room doors, one picture per door with its number (TODO: numbers are made up).
const DOOR_NUMBERS = ['G-01', 'G-02', 'G-03', 'G-04', 'G-05', 'G-06', 'G-07', 'G-08'];
function doorsTexture() {
  const DW = 128, DH = 284, n = DOOR_NUMBERS.length;
  const { c, g } = makeCanvas(DW * n, DH);
  const rand = random(3805);
  DOOR_NUMBERS.forEach((num, i) => {
    const x = i * DW;
    g.fillStyle = '#6b4226';
    g.fillRect(x, 0, DW, DH);
    for (let k = 0; k < 14; k++) {
      g.fillStyle = `rgba(40,20,10,${0.05 + rand() * 0.08})`;
      g.fillRect(x + rand() * DW, 0, 1 + rand() * 3, DH);
    }
    g.strokeStyle = 'rgba(30,15,5,0.5)';
    g.lineWidth = 3;
    g.strokeRect(x + 14, 16, DW - 28, DH * 0.42);
    g.strokeRect(x + 14, DH * 0.5, DW - 28, DH * 0.44);
    g.fillStyle = '#f2efe6';
    g.fillRect(x + 34, 34, 60, 26);
    g.fillStyle = '#20262c';
    g.font = '700 19px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(num, x + 64, 48);
    g.fillStyle = '#c9b27a'; // handle and latch
    g.fillRect(x + DW - 26, DH * 0.5, 14, 6);
    g.fillRect(x + DW - 22, DH * 0.44, 6, 16);
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Window seen from inside: daylight, a tree, grill bars, a frame and curtains.
function windowTexture() {
  const W = 256, H = 288;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#cfe6f7');
  gr.addColorStop(1, '#f2f6f2');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(80,130,70,0.6)';
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.arc(30 + i * 26, H * 0.62 + Math.sin(i * 1.7) * 20, 34, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(70,70,70,0.75)';
  for (let x = 22; x < W; x += 30) g.fillRect(x, 0, 4, H);
  g.fillStyle = '#f4f2ec';
  g.fillRect(0, 0, W, 12);
  g.fillRect(0, H - 12, W, 12);
  g.fillRect(0, 0, 12, H);
  g.fillRect(W - 12, 0, 12, H);
  g.fillRect(W / 2 - 5, 0, 10, H);
  g.fillStyle = '#3f6a8a'; // curtains drawn to the sides
  g.fillRect(0, 0, 46, H);
  g.fillRect(W - 46, 0, 46, H);
  g.fillStyle = 'rgba(0,0,0,0.15)';
  for (let x = 4; x < 46; x += 9) {
    g.fillRect(x, 0, 3, H);
    g.fillRect(W - 46 + x, 0, 3, H);
  }
  return toTexture(c);
}

// Small pictures: notice board, TV, poster, two signs, clock (an atlas of six cells).
function bitsTexture() {
  const CW = 256, CH = 192, n = 6;
  const { c, g } = makeCanvas(CW * n, CH);
  const rand = random(3807);
  const cell = (i, fn) => { g.save(); g.translate(i * CW, 0); fn(); g.restore(); };
  cell(0, () => { // notice board: cork, papers
    g.fillStyle = '#5a3a22';
    g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#b98b55';
    g.fillRect(8, 8, CW - 16, CH - 16);
    for (let k = 0; k < 11; k++) {
      const x = 14 + rand() * (CW - 70), y = 14 + rand() * (CH - 80);
      g.fillStyle = ['#ffffff', '#fff7c2', '#ffd9e0', '#dff0ff'][k % 4];
      g.fillRect(x, y, 44 + rand() * 20, 56 + rand() * 14);
      g.fillStyle = 'rgba(40,40,40,0.5)';
      for (let l = 0; l < 6; l++) g.fillRect(x + 5, y + 8 + l * 8, 30 + rand() * 18, 2);
      g.fillStyle = '#c0392b';
      g.fillRect(x + 20, y + 2, 5, 5);
    }
  });
  cell(1, () => { // TV picture: a match on a green field
    g.fillStyle = '#101214';
    g.fillRect(0, 0, CW, CH);
    const gr = g.createLinearGradient(0, 12, 0, CH - 12);
    gr.addColorStop(0, '#6d9ccc');
    gr.addColorStop(0.45, '#9cc2e0');
    gr.addColorStop(0.46, '#3f8a3a');
    gr.addColorStop(1, '#2f6d2c');
    g.fillStyle = gr;
    g.fillRect(12, 12, CW - 24, CH - 24);
    g.fillStyle = '#c9b48a';
    g.fillRect(CW / 2 - 14, CH * 0.5, 28, 60);
    g.fillStyle = '#ffffff';
    g.fillRect(CW / 2 - 4, CH * 0.62, 8, 22);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(12, CH - 40, CW - 24, 18);
  });
  cell(2, () => { // poster: mountains
    const gr = g.createLinearGradient(0, 0, 0, CH);
    gr.addColorStop(0, '#f6c26b');
    gr.addColorStop(1, '#e0603a');
    g.fillStyle = gr;
    g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#4b2c4f';
    g.beginPath();
    g.moveTo(0, CH);
    g.lineTo(70, 70);
    g.lineTo(120, 120);
    g.lineTo(180, 50);
    g.lineTo(CW, CH);
    g.fill();
    g.fillStyle = '#fff4d0';
    g.beginPath();
    g.arc(200, 44, 20, 0, Math.PI * 2);
    g.fill();
  });
  const sign = (i, text) => cell(i, () => {
    g.fillStyle = '#1d47a6';
    g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#ffffff';
    g.font = '800 44px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const [a, b] = text;
    g.fillText(a, CW / 2, CH / 2 - (b ? 28 : 0));
    if (b) g.fillText(b, CW / 2, CH / 2 + 28);
  });
  sign(3, ['HOSTEL', 'OFFICE']);
  sign(4, ['COMMON', 'ROOM']);
  cell(5, () => { // clock face
    g.fillStyle = '#f5f3ec';
    g.fillRect(0, 0, CW, CH);
    g.strokeStyle = '#222';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(CW / 2, CH / 2, 84, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#222';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.fillRect(CW / 2 + Math.sin(a) * 70 - 3, CH / 2 - Math.cos(a) * 70 - 3, 6, 6);
    }
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(CW / 2, CH / 2);
    g.lineTo(CW / 2 + 40, CH / 2 - 20);
    g.moveTo(CW / 2, CH / 2);
    g.lineTo(CW / 2 - 8, CH / 2 - 62);
    g.stroke();
  });
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    plaster: texMaterial(plasterTexture(), 0.35),
    tiles: texMaterial(tileTexture(), 0.3),
    doors: texMaterial(doorsTexture(), 0.3),
    window: texMaterial(windowTexture(), 0.6),
    bits: texMaterial(bitsTexture(), 0.4),
  };
  return mats;
}

// ---------- Building it ----------
export function createSatpuraInside(scene, data) {
  const out = { ranged: [], floors: [], ceilings: [] };
  const b = data.buildings.find((x) => x.styled?.key === 'satpura');
  if (!b) return out;
  materials();
  const { brick, f } = parts(b);
  const { s0, s1, depth } = b.styled.centre;
  const w = s1 - s0, cm = s0 + w / 2;
  const S0 = s0 + 0.15, S1 = s1 - 0.15, DF = 0.3, DB = depth - 0.15;
  const L = (s, d) => f.p(s, -d);
  const n = [f.e.nx, f.e.nz], r = [f.rx, f.rz];
  const quad = (sa, sb, da, db) => [L(sa, da), L(sb, da), L(sb, db), L(sa, db)];
  const B = {};
  const P = bucket(B, 'parts');
  const rand = random(3833);
  const block = (sa, sb, da, db, h, minH = 0) => out.ranged.push({ polygon: quad(sa, sb, da, db), minH, h });

  // Outside shell: the brick around the notch, the sandstone front either side of the
  // entrance and above it (Satpura's own outline is left out of the collision: walkIn).
  out.ranged.push({ polygon: brick, minH: 0, h: SATPURA.TOP });
  block(s0, cm - DOOR.half, 0, DF, SATPURA.MID);
  block(cm + DOOR.half, s1, 0, DF, SATPURA.MID);
  block(cm - DOOR.half, cm + DOOR.half, 0, DF, SATPURA.MID, DOOR.top);
  out.floors.push({ polygon: quad(s0, s1, 0, depth), y: Y0 });
  out.ceilings.push({ polygon: quad(s0, s1, 0, depth), y: CEIL });

  // Floor and ceiling
  cap(bucket(B, 'tiles'), quad(s0, s1, 0, depth), Y0 + 0.002, true, null, 2.4);
  cap(P, quad(s0, s1, 0, depth), CEIL, false, rgb('#f3efe6'));

  // A wall face: from (sa, da) to (sb, db) facing normal [nx, nz], plaster, y0..y1
  const face = (pa, pb, nrm, y0 = Y0, y1 = CEIL) => {
    const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    vquad(bucket(B, 'plaster'), pa, pb, nrm[0], nrm[1], y0, y1, 0, len / 2, (y0 - Y0) / (CEIL - Y0), (y1 - Y0) / (CEIL - Y0));
  };
  const neg = (v) => [-v[0], -v[1]];
  // A partition wall box, s-range x d-range, y0..y1, all four sides plastered.
  const wallBox = (sa, sb, da, db, y0 = Y0, y1 = CEIL) => {
    face(L(sa, da), L(sb, da), n, y0, y1);
    face(L(sa, db), L(sb, db), neg(n), y0, y1);
    face(L(sa, da), L(sa, db), neg(r), y0, y1);
    face(L(sb, da), L(sb, db), r, y0, y1);
    if (y0 > Y0) cap(P, quad(sa, sb, da, db), y0, false, rgb('#ece4cf'));
    block(sa, sb, da, db, CEIL, y0 > Y0 ? y0 : 0); // over a door: stops the camera only
  };
  // Wall along s at depth d (thickness T) from sa to sb, with gaps [g0, g1] for doors.
  const wallS = (d, sa, sb, gaps = []) => {
    let at = sa;
    for (const [g0, g1] of gaps) {
      if (g0 > at) wallBox(at, g0, d - T / 2, d + T / 2);
      wallBox(g0, g1, d - T / 2, d + T / 2, Y0 + DOOR_H, CEIL); // over the door
      at = g1;
    }
    if (sb > at) wallBox(at, sb, d - T / 2, d + T / 2);
  };
  const wallD = (s, da, db) => wallBox(s - T / 2, s + T / 2, da, db);

  // Inner faces of the outside walls (the outside quads face out only)
  const e0 = cm - DOOR.half, e1 = cm + DOOR.half;
  face(L(S0, DF), L(e0, DF), neg(n));
  face(L(e1, DF), L(S1, DF), neg(n));
  face(L(e0, DF), L(e1, DF), neg(n), DOOR.top, CEIL);
  face(L(S0, DF), L(S0, DB), r);
  face(L(S1, DF), L(S1, DB), neg(r));
  face(L(S0, DB), L(S1, DB), n);
  // the entrance's sides and lintel
  face(L(e0, 0), L(e0, DF), r, Y0, DOOR.top);
  face(L(e1, 0), L(e1, DF), neg(r), Y0, DOOR.top);
  cap(P, quad(e0, e1, 0, DF), DOOR.top, false, rgb('#d8c49b'));
  // windows (the four ground-floor windows of the front picture)
  for (const x of [1.4, 4.2, w - 5.6, w - 2.8]) {
    vquad(bucket(B, 'window'), L(s0 + x, DF + 0.01), L(s0 + x + 1.4, DF + 0.01), -n[0], -n[1], 1.0, 2.6, 0, 1, 0, 1);
    solid(P, quad(s0 + x - 0.08, s0 + x + 1.48, DF - 0.02, DF + 0.12), 0.94, 1.0, '#d9cfbb'); // sill
  }

  // Layout
  const lobby = [cm - 4, cm + 4], corr = [6.5, 8.7];
  const roomA = [lobby[1] + T / 2, 30.6 - T / 2]; // the open room (front right)
  wallD(lobby[0], DF, corr[0]);
  wallD(lobby[1], DF, corr[0]);
  wallD(16.4, DF, corr[0]);
  wallD(30.6, DF, corr[0]);
  wallD(16.4, corr[1], DB);
  wallD(lobby[0], corr[1], DB);
  wallD(lobby[1], corr[1], DB);
  wallD(30.5, corr[1], DB);
  const doorsF = [[14.4, 14.4 + DOOR_W], [17.4, 17.4 + DOOR_W]];
  const doorA = [28.0, 28.0 + DOOR_W], doorB = [31.5, 31.5 + DOOR_W];
  const doorsB = [[14.6, 14.6 + DOOR_W], [17.6, 17.6 + DOOR_W], [28.3, 28.3 + DOOR_W], [31.6, 31.6 + DOOR_W]];
  const common = [cm - 0.8, cm + 0.8];
  wallS(corr[0], S0, lobby[0] - T / 2, doorsF);
  wallS(corr[0], lobby[1] + T / 2, S1, [doorA, doorB]);
  wallS(corr[1], S0, S1, [...doorsB.slice(0, 2), common, ...doorsB.slice(2)]);
  // Closed doors (corridor side) and the open one
  const doorQuad = (sa, d, k, toward) => {
    const u0 = k / DOOR_NUMBERS.length, u1 = (k + 1) / DOOR_NUMBERS.length;
    vquad(bucket(B, 'doors'), L(sa, d), L(sa + DOOR_W, d), toward[0], toward[1], Y0, Y0 + DOOR_H, u0, u1, 0, 1);
  };
  doorQuad(doorsF[0][0], corr[0] + T / 2 + 0.01, 0, neg(n));
  doorQuad(doorsF[1][0], corr[0] + T / 2 + 0.01, 1, neg(n));
  doorQuad(doorB[0], corr[0] + T / 2 + 0.01, 3, neg(n));
  doorsB.forEach(([sa], i) => doorQuad(sa, corr[1] - T / 2 - 0.01, 4 + i, n));
  {
    // room A's door stands open against the wall inside the room
    const ring = quad(doorA[0] + 0.02, doorA[0] + 0.07, corr[0] - T / 2 - DOOR_W, corr[0] - T / 2);
    solid(P, ring, Y0, Y0 + DOOR_H, '#6b4226');
    vquad(bucket(B, 'doors'), L(doorA[0] + 0.075, corr[0] - T / 2 - DOOR_W), L(doorA[0] + 0.075, corr[0] - T / 2), r[0], r[1], Y0, Y0 + DOOR_H, 2 / 8, 3 / 8, 0, 1);
    block(doorA[0], doorA[0] + 0.1, corr[0] - T / 2 - DOOR_W, corr[0] - T / 2, 2.3);
  }

  // Helpers for furniture
  const box = (sa, sb, da, db, y0, y1, col) => solid(P, quad(sa, sb, da, db), y0, y1, col);
  const at = (s, d, y) => { const [x, z] = L(s, d); return [x, y, z]; };
  const cyl = (s, d, y, rt, rb, h, col, seg = 12) => blob(P, new THREE.CylinderGeometry(rt, rb, h, seg), ...at(s, d, y + h / 2), col);
  const tube = (sa, sb, d, y, nrm) => { // tube light on a wall (fitting + glowing tube)
    const off = (k) => [nrm[0] * k, nrm[1] * k];
    const a = L(sa, d), c = L(sb, d), o1 = off(0.06), o2 = off(0.1);
    solid(P, [[a[0], a[1]], [c[0], c[1]], [c[0] + o1[0], c[1] + o1[1]], [a[0] + o1[0], a[1] + o1[1]]], y, y + 0.06, '#e8e8e2');
    solid(P, [[a[0] + o1[0], a[1] + o1[1]], [c[0] + o1[0], c[1] + o1[1]], [c[0] + o2[0], c[1] + o2[1]], [a[0] + o2[0], a[1] + o2[1]]], y + 0.01, y + 0.05, '#ffffff');
  };
  const ceilingTube = (s, d) => box(s - 0.6, s + 0.6, d - 0.05, d + 0.05, CEIL - 0.07, CEIL, '#ffffff');
  const picture = (k, pa, pb, nrm, y0, y1) => vquad(bucket(B, 'bits'), pa, pb, nrm[0], nrm[1], y0, y1, k / 6, (k + 1) / 6, 0, 1);

  // ---- Lobby ----
  const LS0 = lobby[0] + T / 2, LS1 = lobby[1] - T / 2;
  box(LS0 + 0.6, LS0 + 1.3, 3.6, 6.2, Y0, Y0 + 1.0, '#7a4b2a'); // office counter
  box(LS0 + 0.55, LS0 + 1.35, 3.55, 6.25, Y0 + 1.0, Y0 + 1.05, '#9a6a40');
  box(LS0 + 0.8, LS0 + 1.15, 4.2, 4.6, Y0 + 1.05, Y0 + 1.09, '#1f4f8f'); // register
  box(LS0 + 0.85, LS0 + 1.1, 5.4, 5.65, Y0 + 1.05, Y0 + 1.14, '#202020'); // phone
  block(LS0 + 0.55, LS0 + 1.35, 3.55, 6.25, 1.3);
  picture(3, L(LS0 + 0.01, 4.1), L(LS0 + 0.01, 5.7), r, 2.45, 2.95); // HOSTEL OFFICE sign
  picture(5, L(LS0 + 0.01, 2.0), L(LS0 + 0.01, 2.45), r, 2.55, 2.9); // clock
  // sofa against the left wall, facing the room
  box(LS0, LS0 + 0.8, 0.7, 2.7, Y0, Y0 + 0.42, '#6b2a24');
  box(LS0, LS0 + 0.2, 0.7, 2.7, Y0 + 0.42, Y0 + 0.9, '#5e231e');
  box(LS0, LS0 + 0.8, 0.6, 0.75, Y0, Y0 + 0.62, '#5e231e');
  box(LS0, LS0 + 0.8, 2.65, 2.8, Y0, Y0 + 0.62, '#5e231e');
  block(LS0, LS0 + 0.85, 0.6, 2.8, 1.0);
  // notice boards on the right wall
  picture(0, L(LS1 - 0.01, 1.0), L(LS1 - 0.01, 2.6), neg(r), 1.2, 2.3);
  picture(0, L(LS1 - 0.01, 3.2), L(LS1 - 0.01, 4.8), neg(r), 1.2, 2.3);
  // water cooler
  box(LS1 - 0.5, LS1, 5.5, 6.2, Y0, Y0 + 1.35, '#b9bdbf');
  box(LS1 - 0.52, LS1, 5.48, 6.22, Y0 + 1.35, Y0 + 1.4, '#9a9ea0');
  cyl(LS1 - 0.55, 5.7, Y0 + 0.85, 0.025, 0.025, 0.08, '#333333', 6);
  cyl(LS1 - 0.55, 6.0, Y0 + 0.85, 0.025, 0.025, 0.08, '#333333', 6);
  block(LS1 - 0.55, LS1, 5.45, 6.25, 1.5);
  // plant
  cyl(LS1 - 0.45, 0.75, Y0, 0.25, 0.2, 0.45, '#a8522f');
  blob(P, new THREE.IcosahedronGeometry(0.42, 1), ...at(LS1 - 0.45, 0.75, Y0 + 0.85), '#3f7f33', 0.2, rand);
  for (const d of [2.0, 4.6]) ceilingTube(cm, d);

  // ---- Corridor ----
  for (const s of [15.5, 19.5, 23.5, 27.5, 31.5]) ceilingTube(s, (corr[0] + corr[1]) / 2);
  {
    const d = corr[0] + T / 2 + 0.12;
    cyl(18.95, d, Y0 + 0.7, 0.09, 0.09, 0.55, '#c0281f');
    cyl(18.95, d, Y0 + 1.25, 0.03, 0.03, 0.08, '#222222', 6);
  }
  cyl(27.0, corr[1] - 0.35, Y0, 0.17, 0.14, 0.45, '#2f5f8f');
  picture(4, L(common[0], corr[1] - T / 2 - 0.01), L(common[1], corr[1] - T / 2 - 0.01), n, 2.3, 2.75);

  // ---- Room A (open) ----
  const [A0, A1] = roomA, AD0 = DF, AD1 = corr[0] - T / 2;
  // study table under the window, chair, lamp, laptop, books
  const tS = s0 + w - 5.6, tY = Y0 + 0.75;
  box(tS - 0.05, tS + 1.45, AD0 + 0.05, AD0 + 0.65, tY - 0.04, tY, '#8a5a34');
  for (const [s, d] of [[tS, AD0 + 0.1], [tS + 1.35, AD0 + 0.1], [tS, AD0 + 0.6], [tS + 1.35, AD0 + 0.6]]) box(s - 0.025, s + 0.025, d - 0.025, d + 0.025, Y0, tY - 0.04, '#6e4526');
  block(tS - 0.05, tS + 1.45, AD0, AD0 + 0.7, 1.0);
  box(tS + 0.35, tS + 0.75, AD0 + 0.2, AD0 + 0.45, tY, tY + 0.02, '#2a2d31'); // laptop
  {
    const a = L(tS + 0.35, AD0 + 0.2), c = L(tS + 0.75, AD0 + 0.2);
    solid(P, [a, c, [c[0] - n[0] * 0.02, c[1] - n[1] * 0.02], [a[0] - n[0] * 0.02, a[1] - n[1] * 0.02]], tY + 0.02, tY + 0.27, '#2a2d31');
    vquad(bucket(B, 'bits'), L(tS + 0.37, AD0 + 0.225), L(tS + 0.73, AD0 + 0.225), -n[0], -n[1], tY + 0.04, tY + 0.25, 1 / 6, 2 / 6, 0, 1);
  }
  [['#b03a2e', 0.06], ['#2e6fb0', 0.05], ['#e0b13a', 0.07], ['#3a8a4a', 0.05]].reduce((y, [col, h]) => { box(tS + 1.0, tS + 1.3, AD0 + 0.15, AD0 + 0.38, y, y + h, col); return y + h; }, tY);
  cyl(tS + 1.2, AD0 + 0.5, tY, 0.07, 0.08, 0.03, '#222222');
  cyl(tS + 1.2, AD0 + 0.5, tY + 0.03, 0.012, 0.012, 0.32, '#222222', 6);
  cyl(tS + 1.2, AD0 + 0.5, tY + 0.33, 0.06, 0.11, 0.12, '#e8e2c8');
  // chair
  const cS = tS + 0.55, cD = AD0 + 1.05;
  box(cS - 0.22, cS + 0.22, cD - 0.2, cD + 0.22, Y0 + 0.43, Y0 + 0.47, '#7a4b2a');
  box(cS - 0.22, cS + 0.22, cD + 0.18, cD + 0.22, Y0 + 0.47, Y0 + 0.92, '#7a4b2a');
  for (const [ds, dd] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.19], [0.19, 0.19]]) box(cS + ds - 0.02, cS + ds + 0.02, cD + dd - 0.02, cD + dd + 0.02, Y0, Y0 + 0.43, '#5e3a20');
  block(cS - 0.25, cS + 0.25, cD - 0.22, cD + 0.25, 0.9);
  // bed along the right wall: wooden cot, mattress, sheet, pillow
  const bS0 = A1 - 0.95, bD0 = 3.9, bD1 = 5.85;
  box(bS0, A1 - 0.02, bD0, bD1, Y0 + 0.3, Y0 + 0.42, '#6e4526');
  for (const [s, d] of [[bS0 + 0.03, bD0 + 0.03], [A1 - 0.06, bD0 + 0.03], [bS0 + 0.03, bD1 - 0.03], [A1 - 0.06, bD1 - 0.03]]) box(s - 0.03, s + 0.03, d - 0.03, d + 0.03, Y0, Y0 + 0.42, '#5e3a20');
  box(bS0 + 0.02, A1 - 0.04, bD0 + 0.02, bD1 - 0.02, Y0 + 0.42, Y0 + 0.56, '#3e6fa8');
  box(bS0 + 0.1, A1 - 0.12, bD1 - 0.5, bD1 - 0.1, Y0 + 0.56, Y0 + 0.66, '#f2f0ea');
  box(bS0 + 0.02, A1 - 0.04, bD0 + 0.3, bD0 + 0.8, Y0 + 0.56, Y0 + 0.6, '#d8c9a6'); // folded blanket
  box(bS0 + 0.1, bS0 + 0.6, bD0 + 0.2, bD0 + 0.7, Y0, Y0 + 0.2, '#2b2b2b'); // bag under the bed
  block(bS0, A1, bD0, bD1, 0.9);
  // steel almirah by the door, wall shelf with books, poster
  box(A0 + 0.02, A0 + 0.57, 4.4, 5.3, Y0, Y0 + 1.95, '#7d8b80');
  box(A0 + 0.57, A0 + 0.58, 4.84, 4.86, Y0 + 0.2, Y0 + 1.8, '#5f6a62');
  box(A0 + 0.57, A0 + 0.6, 4.95, 4.99, Y0 + 0.95, Y0 + 1.1, '#d0d0c8');
  block(A0, A0 + 0.6, 4.35, 5.35, 2.1);
  box(A0, A0 + 0.25, 0.7, 1.7, Y0 + 1.55, Y0 + 1.58, '#8a5a34');
  for (let i = 0; i < 9; i++) box(A0 + 0.03, A0 + 0.22, 0.75 + i * 0.1, 0.83 + i * 0.1, Y0 + 1.58, Y0 + 1.8 + (i % 3) * 0.03, ['#8e2b2b', '#2b4f8e', '#d8a43a', '#2f6f3f', '#5a3a6a'][i % 5]);
  picture(2, L(A0 + 0.01, 2.4), L(A0 + 0.01, 3.3), r, 1.45, 2.25);
  // ceiling fan, tube light, bucket and mug, dustbin, slippers
  {
    const fs = (A0 + A1) / 2, fd = 3.2;
    cyl(fs, fd, CEIL - 0.45, 0.015, 0.015, 0.45, '#e9e6dc', 6);
    cyl(fs, fd, CEIL - 0.55, 0.11, 0.11, 0.12, '#e9e6dc', 14);
    for (let k = 0; k < 3; k++) {
      const geo = new THREE.BoxGeometry(0.62, 0.012, 0.11);
      geo.translate(0.42, 0, 0);
      geo.rotateY((k / 3) * Math.PI * 2 + 0.3);
      blob(P, geo, ...at(fs, fd, CEIL - 0.5), '#e9e6dc');
    }
  }
  tube(A1 - 1.3, A1 - 0.1, AD1, 2.6, n);
  cyl(A1 - 0.3, AD0 + 0.35, Y0, 0.15, 0.12, 0.3, '#2f6fbf');
  cyl(A1 - 0.55, AD0 + 0.3, Y0, 0.06, 0.06, 0.12, '#d0382c');
  cyl(A0 + 0.25, AD0 + 1.3, Y0, 0.13, 0.11, 0.3, '#3a3a3a');
  box(bS0 - 0.4, bS0 - 0.28, bD0 + 0.4, bD0 + 0.68, Y0, Y0 + 0.03, '#1f1f1f');
  box(bS0 - 0.24, bS0 - 0.12, bD0 + 0.42, bD0 + 0.7, Y0, Y0 + 0.03, '#1f1f1f');
  // the room's other windows' rooms are closed; room A's light
  ceilingTube((A0 + A1) / 2, 1.6);

  // ---- Common room ----
  const C0 = lobby[0] + T / 2, C1 = lobby[1] - T / 2, CD0 = corr[1] + T / 2, CD1 = DB;
  const tv = [C1 - 2.4, C1 - 1.0];
  box(tv[0] - 0.3, tv[1] + 0.3, CD1 - 0.45, CD1, Y0, Y0 + 0.6, '#6e4526'); // TV cabinet
  block(tv[0] - 0.3, tv[1] + 0.3, CD1 - 0.45, CD1, 1.0);
  box(tv[0] - 0.04, tv[1] + 0.04, CD1 - 0.08, CD1, 1.46, 2.29, '#151617');
  picture(1, L(tv[0], CD1 - 0.085), L(tv[1], CD1 - 0.085), n, 1.5, 2.25);
  // plastic chairs facing the TV
  for (const d of [CD1 - 2.9, CD1 - 1.9]) for (let i = 0; i < 3; i++) {
    const s = tv[0] - 0.4 + i * 0.95, col = ['#f2f2ee', '#7a1f2b', '#f2f2ee'][i];
    box(s - 0.22, s + 0.22, d - 0.22, d + 0.22, Y0 + 0.42, Y0 + 0.46, col);
    box(s - 0.22, s + 0.22, d - 0.26, d - 0.22, Y0 + 0.46, Y0 + 0.9, col);
    for (const [ds, dd] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(s + ds - 0.02, s + ds + 0.02, d + dd - 0.02, d + dd + 0.02, Y0, Y0 + 0.42, col);
  }
  block(tv[0] - 0.7, tv[0] + 1.75, CD1 - 3.2, CD1 - 1.6, 0.95);
  // table-tennis table
  {
    const ts0 = C0 + 0.4, ts1 = ts0 + 2.74, td0 = CD0 + 1.0, td1 = td0 + 1.525, ty = Y0 + 0.76;
    box(ts0, ts1, td0, td1, ty - 0.03, ty, '#1f5a44');
    box(ts0, ts1, (td0 + td1) / 2 - 0.01, (td0 + td1) / 2 + 0.01, ty, ty + 0.002, '#f4f4f0');
    box((ts0 + ts1) / 2 - 0.01, (ts0 + ts1) / 2 + 0.01, td0 - 0.08, td1 + 0.08, ty, ty + 0.15, '#f0f0ea');
    for (const [s, d] of [[ts0 + 0.3, td0 + 0.2], [ts1 - 0.3, td0 + 0.2], [ts0 + 0.3, td1 - 0.2], [ts1 - 0.3, td1 - 0.2]]) box(s - 0.03, s + 0.03, d - 0.03, d + 0.03, Y0, ty - 0.03, '#2a2a2a');
    block(ts0, ts1, td0, td1, 1.0);
  }
  // carrom board on a stand
  {
    const cs = C0 + 1.2, cd = CD1 - 1.2, h = Y0 + 0.7;
    box(cs - 0.15, cs + 0.15, cd - 0.15, cd + 0.15, Y0, h - 0.05, '#4a2e1a');
    box(cs - 0.4, cs + 0.4, cd - 0.4, cd + 0.4, h - 0.05, h, '#3a2412');
    box(cs - 0.34, cs + 0.34, cd - 0.34, cd + 0.34, h, h + 0.006, '#e3c48c');
    for (const [ds, dd] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) cyl(cs + ds, cd + dd, h + 0.006, 0.035, 0.035, 0.002, '#111111', 10);
    block(cs - 0.42, cs + 0.42, cd - 0.42, cd + 0.42, 0.9);
  }
  // newspapers on a table by the door
  {
    const ns0 = C1 - 1.4, ns1 = C1 - 0.1, nd0 = CD0 + 0.3, nd1 = CD0 + 0.9, h = Y0 + 0.74;
    box(ns0, ns1, nd0, nd1, h - 0.04, h, '#8a5a34');
    for (const [s, d] of [[ns0 + 0.05, nd0 + 0.05], [ns1 - 0.05, nd0 + 0.05], [ns0 + 0.05, nd1 - 0.05], [ns1 - 0.05, nd1 - 0.05]]) box(s - 0.02, s + 0.02, d - 0.02, d + 0.02, Y0, h - 0.04, '#6e4526');
    for (let i = 0; i < 4; i++) box(ns0 + 0.1 + i * 0.3, ns0 + 0.38 + i * 0.3, nd0 + 0.1, nd0 + 0.5, h, h + 0.01 + i * 0.004, '#efece2');
    block(ns0, ns1, nd0, nd1, 1.0);
  }
  tube(C0 + 1.0, C0 + 2.2, CD1, 2.7, n);
  tube(C1 - 3.6, C1 - 2.4, CD1, 2.7, n);
  ceilingTube((C0 + C1) / 2, (CD0 + CD1) / 2);

  const meshes = meshesOf(B, materials(), null, 'satpura-inside');
  for (const m of meshes) scene.add(m);
  console.log('Satpura inside: lobby, corridor, a room, the common room');
  return out;
}
