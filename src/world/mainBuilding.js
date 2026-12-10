// Details of Main Building on top of its textured walls (facades.js), made to look like
// the owner's photos (10 Dec):
// - thin, deep concrete fins over both long faces of the tall slab, rising to a point
//   above its roof line;
// - on its roof: a two-floor penthouse with a taller stair block, a lower penthouse with
//   three antenna masts and a dish, a round water tower, small blue water tanks, a
//   machine room and the square open-topped tower;
// - on the sandstone front block (OSM "Admin Building"), on its face towards BT Lawn:
//   the institute's name in Hindi and English with a round emblem above, the black
//   glass front, doors, the pink outside staircase, hedges, a pink bench; on its roof
//   two flags and a row of solar panels (seen in the owner's photo).
// Places and sizes are read off the photos, not measured. TODO (owner to verify): the
// roof structures' places; the emblem is a plain round seal, not the real logo; the
// second flag's design.
// Returns colliders (staircase, hedges, bench) and update(t) for the waving flags.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import {
  LAYOUT, CONCRETE, facadeMaterials, makeCanvas, toTexture, ringOf, edgesOf, insideRing,
  prism, addGeometry, bucketGeometry, slabFrame, random, texMaterial,
} from './facades.js';
import { tirangaTexture } from './props.js';

const { GROUND, SLAB_TOP, BAY, STONE_TOP } = LAYOUT;

// Name on the front block, as in the owner's photo (Hindi line above the English one).
const NAME_HI = 'भारतीय प्रौद्योगिकी संस्थान दिल्ली';
const NAME_EN = 'INDIAN INSTITUTE OF TECHNOLOGY DELHI';

// ---------- Materials ----------
function solid(color, glow = 0.22, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, ...extra });
}

let mats = null;
function materials() {
  if (mats) return mats;
  const fm = facadeMaterials();
  mats = {
    fin: solid(CONCRETE, 0.32),
    plain: fm.inner,
    penthouse: fm.penthouse,
    roof: fm.roof,
    dark: solid(0x2b2723, 0),
    white: solid(0xf1efe9, 0.25, { side: THREE.DoubleSide }),
    metal: solid(0xb4b8bc, 0.15),
    blue: solid(0x2f62b0, 0.15),
    pink: solid(0xe3b3a6, 0.3), // outside staircase
    black: solid(0x1c1c1c, 0),
    door: solid(0x5b3a26, 0.1),
    doorDark: solid(0x3a3330, 0.1),
    hedge: texMaterial(hedgeTexture(false), 0.15),
    flowers: texMaterial(hedgeTexture(true), 0.15),
    solar: new THREE.MeshLambertMaterial({ map: solarTexture(), emissive: 0x0b1424, side: THREE.DoubleSide }),
  };
  return mats;
}

// Trimmed hedge: leaves in three greens; the flowering one has yellow flowers (photo).
function hedgeTexture(flowers) {
  const W = 256, H = 128;
  const { c, g } = makeCanvas(W, H);
  const rand = random(flowers ? 811 : 812);
  g.fillStyle = '#3f6b2e';
  g.fillRect(0, 0, W, H);
  const dot = (x, y, r, color) => {
    g.fillStyle = color;
    for (const ox of [-W, 0, W]) {
      g.beginPath();
      g.arc(x + ox, y, r, 0, Math.PI * 2);
      g.fill();
    }
  };
  for (let i = 0; i < 900; i++) {
    const k = rand();
    dot(rand() * W, rand() * H, 2 + rand() * 5, k < 0.45 ? 'rgba(25,55,20,0.5)' : k < 0.85 ? 'rgba(95,140,60,0.45)' : 'rgba(140,175,90,0.4)');
  }
  if (flowers) for (let i = 0; i < 160; i++) dot(rand() * W, rand() * H * 0.8, 1.5 + rand() * 2.5, rand() < 0.8 ? '#f2c522' : '#f7e27a');
  return toTexture(c, true);
}

// Solar panels: dark blue cells in silver frames. One copy = 4 m x 2 m.
function solarTexture() {
  const W = 256, H = 128;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = '#1d2c4a';
  g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, 'rgba(120,150,200,0.25)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(200,210,225,0.5)';
  for (let x = 0; x <= W; x += 16) g.fillRect(x, 0, 1, H);
  for (let y = 0; y <= H; y += 16) g.fillRect(0, y, W, 1);
  g.fillStyle = '#c9ccd0';
  for (let x = 0; x <= W; x += 64) g.fillRect(x - 1, 0, 3, H);
  g.fillRect(0, 0, W, 3);
  g.fillRect(0, H - 3, W, 3);
  return toTexture(c, true);
}

// ---------- Small builders ----------
function cylinder(buckets, key, [x, z], r, y0, y1, seg = 20) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg);
  g.translate(x, (y0 + y1) / 2, z);
  addGeometry(buckets, key, g);
}

// Dish antenna on a pole standing at height y, facing up towards the south-east.
function dish(buckets, [x, z], y) {
  cylinder(buckets, 'metal', [x, z], 0.09, y, y + 2.6, 8);
  const g = new THREE.SphereGeometry(2.2, 18, 6, 0, Math.PI * 2, 0, 0.6);
  g.rotateX(Math.PI); // a bowl, open side up
  g.translate(0, 2.2, 0);
  g.rotateX(0.9);
  g.rotateY(0.6);
  g.translate(x, y + 2.4, z);
  addGeometry(buckets, 'white', g);
}

// Lattice antenna mast (a narrowing square pole), two platforms and three panel antennas.
function mast(buckets, [x, z], y, h) {
  const g = new THREE.CylinderGeometry(0.12, 0.32, h, 4);
  g.rotateY(Math.PI / 4);
  g.translate(x, y + h / 2, z);
  addGeometry(buckets, 'metal', g);
  for (const k of [0.55, 0.9]) {
    const p = new THREE.CylinderGeometry(0.6, 0.6, 0.08, 8);
    p.translate(x, y + h * k, z);
    addGeometry(buckets, 'metal', p);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const b = new THREE.BoxGeometry(0.32, 1.4, 0.12);
    b.rotateY(Math.PI / 2 - a);
    b.translate(x + Math.cos(a) * 0.45, y + h * 0.82, z + Math.sin(a) * 0.45);
    addGeometry(buckets, 'white', b);
  }
}

// ---------- Slab: fins ----------
// One fin: a thin upright blade standing out from the wall at (px, pz) on edge e, from
// `base` up; its front edge slopes back to a point above the roof line (photos).
const FIN_W = 0.14, FIN_D = 0.7;
function finGeometry(e, px, pz, base) {
  const top = SLAB_TOP + 0.6;
  const shape = new THREE.Shape([
    new THREE.Vector2(-0.05, base), new THREE.Vector2(FIN_D, base), new THREE.Vector2(FIN_D, SLAB_TOP - 0.3),
    new THREE.Vector2(0.12, top), new THREE.Vector2(-0.05, top),
  ]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: FIN_W, bevelEnabled: false });
  // local x = out from the wall, y = up, z = along the wall (s keeps the faces' winding)
  const s = Math.sign(e.nx * e.dz - e.nz * e.dx) || 1;
  const h = FIN_W / 2;
  g.applyMatrix4(new THREE.Matrix4().set(
    e.nx, 0, e.dx * s, px - e.dx * s * h,
    0, 1, 0, 0,
    e.nz, 0, e.dz * s, pz - e.dz * s * h,
    0, 0, 0, 1,
  ));
  return g;
}

// A fin on every bay line of both long faces, half a bay off the texture's column lines
// (facades.js), so the columns show between two fins as in the photos. Over the front
// block they start on its roof.
function addFins(buckets, slab, stoneRings) {
  const fr = slabFrame(slab.outline);
  const long = edgesOf(ringOf(slab.outline)).filter((e) => Math.abs(e.dx * fr.ax + e.dz * fr.az) > 0.7);
  let count = 0;
  for (const side of [1, -1]) {
    const face = long
      .filter((e) => Math.sign(e.nx * fr.nx + e.nz * fr.nz) === side)
      .map((e) => ({ ...e, ta: e.a[0] * fr.ax + e.a[1] * fr.az, tb: e.b[0] * fr.ax + e.b[1] * fr.az }));
    if (!face.length) continue;
    const ts = face.flatMap((e) => [e.ta, e.tb]);
    const lo = Math.min(...ts) + 0.7, hi = Math.max(...ts) - 0.7;
    for (let k = Math.floor(lo / BAY); (k + 0.5) * BAY <= hi; k++) {
      const T = (k + 0.5) * BAY;
      if (T < lo) continue;
      const e = face.find((f) => (f.ta - T) * (f.tb - T) <= 0);
      if (!e) continue;
      const f = (T - e.ta) / (e.tb - e.ta || 1);
      const px = e.a[0] + (e.b[0] - e.a[0]) * f, pz = e.a[1] + (e.b[1] - e.a[1]) * f;
      const base = stoneRings.some((r) => insideRing(r, px + e.nx * 1.2, pz + e.nz * 1.2)) ? STONE_TOP : GROUND;
      addGeometry(buckets, 'fin', finGeometry(e, px, pz, base));
      count++;
    }
  }
  return { fr, count };
}

// ---------- Slab: roof structures ----------
// t = metres from the north end (the slab is about 114 m long), n = metres across (+ = east).
// Places read off the photos from BT Lawn, Red Square and the overall view, with their
// perspective taken out (TODO: owner to verify).
function addRoof(buckets, fr) {
  const R = (t0, t1, n0, n1) => [fr.toWorld(t0, n0), fr.toWorld(t1, n0), fr.toWorld(t1, n1), fr.toWorld(t0, n1)];
  const block = (ring, y0, y1, key, roofKey = 'roof', vOff = y0) => prism(buckets, ring, y0, y1, () => ({ key, vOff }), roofKey, null);
  const top = SLAB_TOP;
  // Two-floor penthouse over the south part, a taller stair block at its south end
  block(R(80, 106, -8.5, 8.5), top, top + 6.6, 'penthouse');
  block(R(97, 104, -3.5, 4.5), top + 6.6, top + 10.4, 'plain');
  // Lower penthouse in the middle (one floor: the upper half of the penthouse texture)
  block(R(53, 73, -7, 7), top, top + 4.4, 'penthouse', 'roof', top - 2.2);
  // Machine room near the north end
  block(R(8, 20, -5, 5), top, top + 3, 'plain');
  // Square tower, open at the top: solid lower part, four corner posts, a ring beam on
  // top; dark inside, seen through the openings
  const [tA, tB] = [36, 43];
  block(R(tA, tB, -3.5, 3.5), top, top + 9, 'plain');
  for (const [t0, n0] of [[tA, -3.5], [tB - 1.1, -3.5], [tA, 2.4], [tB - 1.1, 2.4]]) block(R(t0, t0 + 1.1, n0, n0 + 1.1), top + 9, top + 13.4, 'plain');
  block(R(tA + 0.5, tB - 0.5, -3, 3), top + 9, top + 13.4, 'dark', 'dark');
  for (const ring of [R(tA, tB, -3.5, -2.7), R(tA, tB, 2.7, 3.5), R(tA, tA + 0.8, -2.7, 2.7), R(tB - 0.8, tB, -2.7, 2.7)]) {
    block(ring, top + 13.4, top + 14.2, 'plain');
  }
  // Round water tower between the two penthouses
  cylinder(buckets, 'plain', fr.toWorld(76.5, 2.5), 2.6, top, top + 8.6, 28);
  // Small blue water tanks on the penthouse
  cylinder(buckets, 'blue', fr.toWorld(88, 2.5), 0.8, top + 6.6, top + 8, 14);
  cylinder(buckets, 'blue', fr.toWorld(91, -3), 0.7, top + 6.6, top + 7.8, 14);
  // Dish and three antenna masts on the lower penthouse
  dish(buckets, fr.toWorld(69.5, -2), top + 4.4);
  mast(buckets, fr.toWorld(57, 3.2), top + 4.4, 9);
  mast(buckets, fr.toWorld(61, -3.5), top + 4.4, 10.5);
  mast(buckets, fr.toWorld(65, 2.6), top + 4.4, 8);
}

// ---------- Front block: the face towards BT Lawn ----------
// Its longest wall facing east. Frame: u = metres from its north end along the wall,
// w = metres out from the wall (towards BT Lawn).
function frontFace(stone) {
  const e = edgesOf(ringOf(stone.outline))
    .filter((f) => f.nx > 0.3)
    .reduce((m, f) => (f.len > m.len ? f : m));
  const [a, b] = e.a[1] < e.b[1] ? [e.a, e.b] : [e.b, e.a];
  const ux = (b[0] - a[0]) / e.len, uz = (b[1] - a[1]) / e.len;
  return {
    len: e.len, a, ux, uz, ox: e.nx, oz: e.nz,
    at: (u, w) => [a[0] + ux * u + e.nx * w, a[1] + uz * u + e.nz * w],
  };
}

// A wall shaped like pts [[u, y], ...] (drawn in the face's plane), from w0 to w1 out from it.
function profile(buckets, key, F, pts, w0, w1) {
  const shape = new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: w1 - w0, bevelEnabled: false });
  // local x = u, y = up, z = depth, laid from w1 back to w0 (keeps the faces' winding)
  g.applyMatrix4(new THREE.Matrix4().set(
    F.ux, 0, -F.ox, F.a[0] + F.ox * w1,
    0, 1, 0, 0,
    F.uz, 0, -F.oz, F.a[1] + F.oz * w1,
    0, 0, 0, 1,
  ));
  addGeometry(buckets, key, g);
}

// Flat picture on the face: u0..u1 along it, y0..y1 up, w out from the wall.
function facePlane(F, u0, u1, y0, y1, w, material, name) {
  const g = new THREE.PlaneGeometry(Math.abs(u1 - u0), y1 - y0);
  g.rotateY(Math.atan2(F.ox, F.oz)); // faces out of the wall; its left is towards u1 (south)
  const [x, z] = F.at((u0 + u1) / 2, w);
  g.translate(x, (y0 + y1) / 2, z);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  return mesh;
}

// Black glass front with white mullions and a blue strip at the foot (14 panels).
function glassFrontTexture() {
  const W = 1024, H = 180;
  const { c, g } = makeCanvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#323b43');
  gr.addColorStop(0.35, '#161b20');
  gr.addColorStop(1, '#0b0e11');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 7; i++) {
    const x = (i * 157) % W;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 40, 0);
    g.lineTo(x - 30, H);
    g.lineTo(x - 70, H);
    g.fill();
  }
  g.fillStyle = '#e8e8e4';
  const n = 14;
  for (let k = 0; k <= n; k++) g.fillRect(Math.round((k * (W - 6)) / n), 0, 6, H);
  g.fillRect(0, 0, W, 6);
  g.fillStyle = '#3b86c4';
  g.fillRect(0, H - 9, W, 9);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Text drawn at x (centre), y (baseline), squeezed sideways if wider than maxW.
function fitText(g, text, font, x, y, maxW) {
  g.font = font;
  const w = g.measureText(text).width;
  g.save();
  g.translate(x, y);
  if (w > maxW) g.scale(maxW / w, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

// A plain round seal (rings and ticks). Not the real logo: TODO for the owner.
function seal(g, cx, cy, r) {
  g.fillStyle = '#dcdad3';
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#2a2a2a';
  g.lineWidth = r * 0.11;
  g.beginPath();
  g.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = r * 0.04;
  g.beginPath();
  g.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = r * 0.035;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74);
    g.lineTo(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84);
    g.stroke();
  }
  g.fillStyle = '#2a2a2a';
  g.beginPath();
  g.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  g.fill();
  g.fillRect(cx - r * 0.45, cy + r * 0.3, r * 0.9, r * 0.07);
}

// The name (Hindi above English) and the seal above it, on a clear background. Sizes
// and heights read off the owner's photo: English capitals about 0.6 m tall over 10.6 m,
// the Hindi line about as wide above it, the seal under the band of windows.
// The picture covers 14 m x 4.2 m of wall, from 3 m to 7.2 m up.
const NAME_W = 14, NAME_Y0 = 3.0, NAME_Y1 = 7.2;
const GLASS = [16.3, 29.8]; // the black glass front: metres from the face's north end
const NAME_U = (GLASS[0] + GLASS[1]) / 2 + 0.15;
function nameTexture() {
  const W = 2048, s = W / NAME_W, H = Math.round((NAME_Y1 - NAME_Y0) * s);
  const { c, g } = makeCanvas(W, H);
  const Y = (m) => (NAME_Y1 - m) * s;
  g.fillStyle = '#161616';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const deva = '"Kohinoor Devanagari", "Devanagari Sangam MN", "ITF Devanagari", "Noto Sans Devanagari", "Nirmala UI", Mangal, sans-serif';
  fitText(g, NAME_HI, `600 ${Math.round(1.3 * s)}px ${deva}`, W / 2, Y(4.4), 10.2 * s);
  fitText(g, NAME_EN, `700 ${Math.round(0.86 * s)}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`, W / 2, Y(3.36), 10.6 * s);
  seal(g, W / 2 + 0.37 * s, Y(6.35), 0.68 * s);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Round opening in the staircase's side wall: dark inside, lighter rim.
function holeTexture() {
  const N = 128;
  const { c, g } = makeCanvas(N, N);
  const gr = g.createRadialGradient(N * 0.56, N * 0.56, 0, N / 2, N / 2, N / 2);
  gr.addColorStop(0, '#3c302c');
  gr.addColorStop(0.8, '#584541');
  gr.addColorStop(0.9, '#c9988d');
  gr.addColorStop(1, '#d9a99d');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(N / 2, N / 2, N / 2 - 1, 0, Math.PI * 2);
  g.fill();
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Pink outside staircase up to a first-floor door (owner's photos): the lower flight runs
// along the wall from a landing at its south end down to the ground at its north end;
// the upper flight, behind it against the wall, climbs north from that landing to the top
// landing at the door. The upper flight's side wall is solid, with a round opening; along
// the top landing only its upper part stays (open below, where the ground-floor door
// is), with an open rail at the north end. Returns its footprint.
function addStair(scene, buckets, F) {
  const box = (u0, u1, w0, w1, y0, y1, key) => {
    const ring = [F.at(u0, w0), F.at(u1, w0), F.at(u1, w1), F.at(u0, w1)];
    prism(buckets, ring, y0, y1, () => ({ key }), key, key);
  };
  const uN = 5.0, uFoot = 8.7, uMid = 13.2, uS = 16; // north end, foot of the flights, mid landing, south end
  const wIn = 1.95, wOut = 3.5; // upper flight against the wall | lower flight in front
  const hMid = 1.8, hTop = 3.6; // mid landing, top landing
  const n = 11, rise = hMid / n, tread = (uMid - uFoot) / n;

  // Lower flight, with a thick sloping rail on thin black posts
  for (let i = 0; i < n; i++) box(uFoot + i * tread, uFoot + (i + 1) * tread, wIn, wOut, 0, (i + 1) * rise, 'pink');
  const railLo = (u) => 0.5 + ((u - uFoot + 0.25) / (uMid - uFoot + 0.25)) * (hMid + 0.1);
  profile(buckets, 'pink', F, [[uFoot - 0.25, 0.5], [uMid, hMid + 0.6], [uMid, hMid + 1.05], [uFoot - 0.25, 0.95]], wOut - 0.18, wOut);
  for (const u of [uFoot + 0.7, uFoot + 2.2, uFoot + 3.7]) {
    const step = Math.min(hMid, Math.ceil((u + 0.05 - uFoot) / tread) * rise);
    box(u, u + 0.05, wOut - 0.12, wOut - 0.07, step, railLo(u + 0.025), 'black');
  }
  // Mid landing (open below) with a thick rail on black posts on its outer and south sides
  box(uMid, uS, 0, wOut, hMid - 0.25, hMid, 'pink');
  box(uMid, uS, wOut - 0.22, wOut, hMid + 0.55, hMid + 1.05, 'pink');
  box(uS - 0.22, uS, 0, wOut - 0.22, hMid + 0.55, hMid + 1.05, 'pink');
  for (let u = uMid + 0.3; u < uS - 0.2; u += 0.75) box(u, u + 0.05, wOut - 0.14, wOut - 0.09, hMid, hMid + 0.55, 'black');
  for (let w = 0.3; w < wOut - 0.3; w += 0.75) box(uS - 0.14, uS - 0.09, w, w + 0.05, hMid, hMid + 0.55, 'black');
  // Upper flight, back north
  for (let i = 0; i < n; i++) box(uMid - (i + 1) * tread, uMid - i * tread, 0.06, wIn - 0.2, 0, hMid + (i + 1) * rise, 'pink');
  // Top landing in front of the door (open below)
  box(uN, uFoot, 0.06, wIn, hTop - 0.25, hTop, 'pink');
  // Side wall: down to the ground south of uOpen, only its upper part from uBlock to uOpen
  const uOpen = 8.2, uBlock = 6.0;
  profile(buckets, 'pink', F, [[uOpen, 0], [uMid, 0], [uMid, hMid + 1.05], [uFoot, hTop + 1.05], [uBlock, hTop + 1.05], [uBlock, hTop - 1.0], [uOpen, hTop - 1.0]], wIn - 0.2, wIn);
  // Open rail along the rest of the top landing and at its north end
  box(uN, uBlock, wIn - 0.2, wIn, hTop + 0.85, hTop + 1.05, 'pink');
  box(uN, uN + 0.2, 0.06, wIn - 0.2, hTop + 0.85, hTop + 1.05, 'pink');
  box(uN, uN + 0.2, wIn - 0.2, wIn, hTop, hTop + 0.85, 'pink');
  for (let u = uN + 0.45; u < uBlock - 0.1; u += 0.4) box(u, u + 0.04, wIn - 0.12, wIn - 0.08, hTop, hTop + 0.85, 'black');
  for (let w = 0.4; w < wIn - 0.3; w += 0.4) box(uN + 0.08, uN + 0.12, w, w + 0.04, hTop, hTop + 0.85, 'black');
  const hole = new THREE.MeshLambertMaterial({ map: holeTexture(), transparent: true, alphaTest: 0.4 });
  scene.add(facePlane(F, 10.4 - 0.75, 10.4 + 0.75, 2.1 - 0.75, 2.1 + 0.75, wIn + 0.01, hole, 'staircase opening'));
  // Doors: first floor at the top landing (a small hood above), the ground-floor one
  // under the top landing, a small board beside it
  box(5.4, 6.6, -0.05, 0.05, hTop, hTop + 2.15, 'door');
  box(5.2, 6.8, -0.05, 0.45, hTop + 2.25, hTop + 2.37, 'plain');
  box(5.7, 7.5, -0.05, 0.05, 0, 2.4, 'doorDark');
  box(4.45, 5.05, -0.05, 0.06, 1.5, 1.85, 'white');
  return [F.at(uN - 0.2, 0), F.at(uS, 0), F.at(uS, wOut), F.at(uN - 0.2, wOut)];
}

// Solar panels on the front block's roof near its south-east corner (top left of the
// owner's photo), in rows tilted towards the south, on thin legs. TODO: owner to verify
// how many and where exactly.
function addSolar(buckets, F, stoneRing) {
  const D = 2.2, TILT = 0.38, w0 = -15, w1 = -3.5;
  const c = Math.cos(TILT), s = Math.sin(TILT), du = c * D, dy = s * D;
  const yLow = STONE_TOP + 1.1;
  const X = [F.ox, 0, F.oz]; // along the row
  const Yv = [-F.ux * c, s, -F.uz * c]; // up the panel, towards the north
  const N = [X[1] * Yv[2] - X[2] * Yv[1], X[2] * Yv[0] - X[0] * Yv[2], X[0] * Yv[1] - X[1] * Yv[0]];
  const leg = (u0, w, y1) => {
    const ring = [F.at(u0, w - 0.04), F.at(u0 + 0.08, w - 0.04), F.at(u0 + 0.08, w + 0.04), F.at(u0, w + 0.04)];
    prism(buckets, ring, STONE_TOP, y1, () => ({ key: 'metal' }), 'metal', null);
  };
  let rows = 0;
  for (let u = 44; u + du <= 57.5; u += 3.3) {
    const corners = [F.at(u - 0.3, w0), F.at(u + du + 0.3, w0), F.at(u + du + 0.3, w1), F.at(u - 0.3, w1)];
    if (!corners.every(([x, z]) => insideRing(stoneRing, x, z))) continue;
    const g = new THREE.PlaneGeometry(w1 - w0, D);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (w1 - w0)) / 4, (uv.getY(i) * D) / 2);
    const [cx, cz] = F.at(u + du / 2, (w0 + w1) / 2);
    g.applyMatrix4(new THREE.Matrix4().set(
      X[0], Yv[0], N[0], cx,
      X[1], Yv[1], N[1], yLow + dy / 2,
      X[2], Yv[2], N[2], cz,
      0, 0, 0, 1,
    ));
    addGeometry(buckets, 'solar', g);
    for (const w of [w0 + 0.4, (w0 + w1) / 2, w1 - 0.4]) {
      leg(u, w, yLow + dy); // north (high) edge
      leg(u + du - 0.08, w, yLow); // south (low) edge
    }
    rows++;
  }
  return rows;
}

function addFront(scene, buckets, stone) {
  const F = frontFace(stone);
  const colliders = [];
  // Black glass front under the name, south of the staircase
  const glass = new THREE.MeshLambertMaterial({ map: glassFrontTexture(), emissive: 0x0a0d10 });
  scene.add(facePlane(F, GLASS[0], GLASS[1], 0, 2.75, 0.05, glass, 'glass front'));
  // Name and seal, centred over the glass
  const name = new THREE.MeshLambertMaterial({ map: nameTexture(), transparent: true, alphaTest: 0.35, emissive: 0xffffff, emissiveIntensity: 0.25 });
  name.emissiveMap = name.map;
  scene.add(facePlane(F, NAME_U - NAME_W / 2, NAME_U + NAME_W / 2, NAME_Y0, NAME_Y1, 0.06, name, 'institute name'));
  colliders.push(addStair(scene, buckets, F));
  // Hedges (photos): a low flowering one along the glass, trimmed ones further south and
  // in front of the staircase; a gap at the Security Office lane (u 48..54)
  const hedge = (u0, u1, w0, w1, h, key) => {
    if (u1 - u0 < 1) return;
    const ring = [F.at(u0, w0), F.at(u1, w0), F.at(u1, w1), F.at(u0, w1)];
    prism(buckets, ring, 0, h, () => ({ key }), key, null);
    colliders.push(ring);
  };
  hedge(GLASS[0] + 0.1, GLASS[1] + 0.6, 0.3, 1.3, 0.7, 'flowers');
  hedge(GLASS[1] + 0.6, 47.8, 0.6, 1.6, 0.85, 'hedge');
  hedge(54.2, F.len - 0.8, 0.6, 1.6, 0.85, 'hedge');
  hedge(7.6, 16.6, 3.75, 4.65, 0.95, 'hedge');
  // Long pink bench along the wall north of the staircase
  const bench = (u0, u1, w0, w1, y0, y1) => {
    const ring = [F.at(u0, w0), F.at(u1, w0), F.at(u1, w1), F.at(u0, w1)];
    prism(buckets, ring, y0, y1, () => ({ key: 'pink' }), 'pink', 'pink');
    return ring;
  };
  colliders.push(bench(0.9, 4.3, 0.1, 0.6, 0.4, 0.5));
  for (const u of [0.95, 2.5, 4.05]) bench(u, u + 0.2, 0.15, 0.55, 0, 0.4);
  addSolar(buckets, F, ringOf(stone.outline));
  return { F, colliders };
}

// ---------- Flags on the front block's roof ----------
function flagTexture(color) {
  const { c, g } = makeCanvas(300, 200);
  g.fillStyle = color;
  g.fillRect(0, 0, 300, 200);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addFlags(scene, buckets, F) {
  const W = 1.5, H = 1.0, POLE = 4.5;
  // Second flag: plain orange-red, as it looks in the photo (TODO: owner to tell its design)
  const list = [{ u: 10.5, tex: tirangaTexture() }, { u: 13.5, tex: flagTexture('#d4471f') }];
  const cloths = [];
  for (const f of list) {
    const [x, z] = F.at(f.u, -3);
    cylinder(buckets, 'metal', [x, z], 0.05, STONE_TOP, STONE_TOP + POLE, 8);
    const geo = new THREE.PlaneGeometry(W, H, 12, 8);
    geo.translate(W / 2, 0, 0);
    const rest = geo.attributes.position.array.slice();
    const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
      map: f.tex, emissive: 0xffffff, emissiveMap: f.tex, emissiveIntensity: 0.45, side: THREE.DoubleSide,
    }));
    cloth.position.set(x, STONE_TOP + POLE - H / 2 - 0.1, z);
    cloth.rotation.y = Math.atan2(-F.uz, F.ux); // flies towards the south
    cloth.name = 'flag';
    scene.add(cloth);
    cloths.push({ geo, rest, phase: f.u });
  }
  return (t) => {
    for (const { geo, rest, phase } of cloths) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const fx = rest[i * 3];
        const k = fx / W;
        pos.array[i * 3 + 2] = Math.sin(fx * 2.4 - t * 4 + phase) * 0.12 * k + Math.sin(fx * 4.1 - t * 5.3) * 0.04 * k;
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
}

// ---------- Main ----------
export function createMainBuilding(scene, data) {
  const slab = data.buildings.find((b) => b.facade === 'slab');
  const stone = data.buildings.find((b) => b.facade === 'stone');
  if (!slab) return { colliders: [], update: () => {} };
  const m = materials();
  const buckets = {};
  const stoneRings = stone ? [ringOf(stone.outline)] : [];
  const { fr, count } = addFins(buckets, slab, stoneRings);
  addRoof(buckets, fr);
  let colliders = [];
  let update = () => {};
  if (stone) {
    const front = addFront(scene, buckets, stone);
    colliders = front.colliders;
    update = addFlags(scene, buckets, front.F);
  }
  const group = new THREE.Group();
  group.name = 'main-building-details';
  for (const [key, bk] of Object.entries(buckets)) {
    const mesh = new THREE.Mesh(bucketGeometry(bk), m[key]);
    mesh.name = `main-building-${key}`;
    group.add(mesh);
  }
  scene.add(group);
  console.log(`Main Building: ${count} fins, ${group.children.length} detail meshes`);
  return { colliders, update };
}
