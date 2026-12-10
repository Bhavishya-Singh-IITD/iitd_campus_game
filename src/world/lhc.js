// Lecture Hall Complex (LHC), from the owner's photos (11 Dec). Its walls and the glass
// round its courtyard come from facades.js ('lhc'); overrides.js cuts the way in (INTERIORS
// "LHC inside"). This file adds:
// - outside: the curved glass front, the entrance in a granite frame with "LECTURE HALL
//   COMPLEX" over it, a curved canopy on round columns, a raised porch with railings, the
//   front steps with a planter in the middle; on top, a taller middle block with a glass
//   strip and a white steel frame, and two light roof pavilions;
// - the lobby: polished granite floor with a pattern, steel-clad columns, a gallery round
//   three sides, wooden doors, a white ceiling with square lights and a skylight;
// - the courtyard: paving, two lawns, two trees, benches, boards over the hall doors;
// - one lecture hall: rows of maroon seats with wooden desks rising in curved tiers,
//   wooden walls with maroon fabric above, tiled ceiling with round lights, a screen and
//   boards in front, a lecturer's desk, a projection room at the back, speakers, a light
//   rail and TVs.
// Sizes and layout are read off photos, not the real plan. TODO (owner to verify): the
// heights, the lobby and the hall (which hall, its number and seat count), the courtyard.
// Returns colliders (glass, columns, railings, seats...), floors (heights for the player:
// steps, raised floors, tiers) and avoid (keep trees off the porch and the courtyard).
//
// Local frame = the interior's frame (overrides.js): x = a (into the building), z = s
// (sideways, + = west), y = up. Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import {
  facadeMaterials, makeCanvas, toTexture, random, texMaterial, bucket, bucketGeometry, prism,
  ringOf, insideRing, patches, grain, LHC,
} from './facades.js';
import { box, cylinder, ceiling, mergeParts, frameToWorld, signPlane, signMesh, signTexture } from './shapes.js';

const F = LHC.PLINTH; // floor height inside, on the porch and in the courtyard (0.9 m)
const TOP = LHC.TOP; // 17.5 m
const CANOPY = [8.5, 9.4]; // bottom and top of the curved canopy
const OUT = 4.2; // porch depth in front of the glass (m)
const STEPS = { a0: -6.2, a1: -4.2, s: 6.5, n: 5 }; // front steps (5 risers of 0.18 m)
const PORTAL = { s: 3.2, door: 2.4, a0: -0.3, a1: 1.2, top: F + 4.6 }; // granite entrance frame
const MID = { a: [4, 20], s: [-13, 13], top: 24.5 }; // taller middle block on the roof
// Lecture hall tiers: rows on arcs round a point in front of the hall.
const HALL = { ac: 23.5, R0: 30, D: 1.05, RISE: 0.3, N: 14, blocks: [[-11.5, -4.7], [-3.5, 3.5], [4.7, 11.5]] };

// ---------- Materials and textures ----------
function solid(color, glow = 0.2, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, ...extra });
}

function speckled(base, specks, seed, N = 512, n = 9000) {
  const { c, g } = makeCanvas(N, N);
  const rand = random(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, N, N);
  patches(g, rand, N, N, 10, 30, 120, 0.06);
  for (let i = 0; i < n; i++) {
    g.fillStyle = specks[Math.floor(rand() * specks.length)];
    g.fillRect(rand() * N, rand() * N, 2, 2);
  }
  return { c, g, rand };
}

// Pink sandstone / granite of the porch, steps and plinth (photos): 1 m slabs.
function porchTexture() {
  const N = 512;
  const { c, g } = speckled('#c79b8b', ['rgba(90,50,40,0.35)', 'rgba(240,215,205,0.35)'], 31, N);
  g.fillStyle = 'rgba(80,50,40,0.3)';
  for (let k = 0; k <= 2; k++) {
    g.fillRect((k * N) / 2, 0, 2, N);
    g.fillRect(0, (k * N) / 2, N, 2);
  }
  return toTexture(c, true);
}

// Lobby floor (photo): polished grey granite, a dark border, dark bands in a grid and
// big rings in the middle. One copy covers the whole lobby (u along a, v along s).
const LOBBY_UV = { a0: -1, a1: 21, s0: -12.5, s1: 12.5 };
function lobbyFloorTexture() {
  const N = 2048;
  const { c, g } = speckled('#b9bcbd', ['rgba(40,40,45,0.35)', 'rgba(255,255,255,0.4)', 'rgba(90,90,95,0.3)'], 41, N, 60000);
  const { a0, a1, s0, s1 } = LOBBY_UV;
  const U = (a) => ((a - a0) / (a1 - a0)) * N, V = (s) => ((s - s0) / (s1 - s0)) * N;
  const dark = '#5d6166';
  g.strokeStyle = dark;
  g.lineWidth = 0.35 * (N / 25);
  g.strokeRect(U(2.2), V(-11.3), U(19.8) - U(2.2), V(11.3) - V(-11.3)); // border band
  g.lineWidth = 0.12 * (N / 25);
  for (let a = 5; a < 19; a += 3) { g.beginPath(); g.moveTo(U(a), V(-11.3)); g.lineTo(U(a), V(11.3)); g.stroke(); }
  for (let s = -9; s <= 9; s += 3) { g.beginPath(); g.moveTo(U(2.2), V(s)); g.lineTo(U(19.8), V(s)); g.stroke(); }
  // Rings in the middle on a lighter disc
  const cx = U(11), cy = V(0), m = N / 25;
  g.fillStyle = '#cfd1d0';
  g.beginPath(); g.arc(cx, cy, 5 * m, 0, Math.PI * 2); g.fill();
  for (const [r, w, col] of [[5, 0.35, dark], [4, 0.2, '#7d8186'], [2.6, 0.3, dark], [1.2, 1.2, '#8e9296']]) {
    g.strokeStyle = col;
    g.lineWidth = w * m;
    g.beginPath(); g.arc(cx, cy, r * m, 0, Math.PI * 2); g.stroke();
  }
  // Soft shine
  const sh = g.createLinearGradient(0, 0, N, N);
  sh.addColorStop(0, 'rgba(255,255,255,0.08)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(255,255,255,0.06)');
  g.fillStyle = sh;
  g.fillRect(0, 0, N, N);
  const t = toTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}

// Lobby ceiling (photo): white, square recessed lights in a grid, two skylights.
function lobbyCeilingTexture() {
  const N = 1024;
  const { c, g } = makeCanvas(N, N);
  const { a0, a1, s0, s1 } = LOBBY_UV;
  const U = (a) => ((a - a0) / (a1 - a0)) * N, V = (s) => ((s - s0) / (s1 - s0)) * N;
  g.fillStyle = '#f4f3ef';
  g.fillRect(0, 0, N, N);
  const lamp = (a, s, w) => {
    g.fillStyle = '#d9d8d2';
    g.fillRect(U(a - w / 2 - 0.12), V(s - w / 2 - 0.12), U(a + w / 2 + 0.12) - U(a - w / 2 - 0.12), V(s + w / 2 + 0.12) - V(s - w / 2 - 0.12));
    g.fillStyle = '#fffdf3';
    g.fillRect(U(a - w / 2), V(s - w / 2), U(a + w / 2) - U(a - w / 2), V(s + w / 2) - V(s - w / 2));
  };
  for (let a = 3; a < 20; a += 3.4) for (let s = -10.5; s <= 10.6; s += 3.5) lamp(a, s, 0.9);
  for (const a of [7.5, 14.5]) {
    g.fillStyle = '#cfcfc8';
    g.fillRect(U(a - 2.2), V(-3.7), U(a + 2.2) - U(a - 2.2), V(3.7) - V(-3.7));
    g.fillStyle = '#ffffff';
    g.fillRect(U(a - 2), V(-3.5), U(a + 2) - U(a - 2), V(3.5) - V(-3.5));
    g.fillStyle = 'rgba(180,200,215,0.5)'; // glazing bars
    for (let k = -1.5; k <= 1.5; k += 1) g.fillRect(U(a + k), V(-3.5), 3, V(3.5) - V(-3.5));
  }
  const t = toTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}

// Steel cladding on round columns: bright and dark streaks round the column.
function steelTexture() {
  const { c, g } = makeCanvas(256, 16);
  const gr = g.createLinearGradient(0, 0, 256, 0);
  const stops = ['#6f7377', '#e9ecee', '#9a9fa3', '#f7f8f8', '#7b8085', '#c9cdd0', '#5f6367', '#dfe2e4', '#6f7377'];
  stops.forEach((col, i) => gr.addColorStop(i / (stops.length - 1), col));
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 16);
  return toTexture(c, true);
}

// Coffered underside of the canopy (photo): 2 m squares with a downlight each.
function cofferTexture() {
  const N = 256;
  const { c, g } = makeCanvas(N, N);
  g.fillStyle = '#e9e2d6';
  g.fillRect(0, 0, N, N);
  g.fillStyle = '#d6cdbd';
  g.fillRect(14, 14, N - 28, N - 28);
  g.fillStyle = '#efe9df';
  g.fillRect(30, 30, N - 60, N - 60);
  g.fillStyle = '#4a4a4a';
  g.beginPath(); g.arc(N / 2, N / 2, 12, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff6d8';
  g.beginPath(); g.arc(N / 2, N / 2, 7, 0, Math.PI * 2); g.fill();
  return toTexture(c, true);
}

function pavingTexture() {
  const N = 512;
  const { c, g } = speckled('#c9c5bc', ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.25)'], 51, N, 7000);
  g.fillStyle = 'rgba(80,75,65,0.35)';
  for (let k = 0; k <= 6; k++) {
    g.fillRect((k * N) / 6, 0, 2, N);
    g.fillRect(0, (k * N) / 6, N, 2);
  }
  return toTexture(c, true);
}

function grassTexture() {
  const N = 256;
  const { c } = speckled('#5c8f3e', ['rgba(30,60,20,0.4)', 'rgba(150,190,90,0.35)'], 61, N, 9000);
  return toTexture(c, true);
}

// Lecture hall walls (photo): light wooden slats in panels.
function woodTexture() {
  const W = 512, H = 512; // one copy = 2.4 x 2.4 m
  const { c, g } = makeCanvas(W, H);
  const rand = random(71);
  g.fillStyle = '#c99e68';
  g.fillRect(0, 0, W, H);
  const slat = W / 2.4 * 0.1; // 10 cm slats
  for (let x = 0; x < W; x += slat) {
    const k = (rand() - 0.5) * 0.12;
    g.fillStyle = k > 0 ? `rgba(255,240,210,${k})` : `rgba(90,55,25,${-k})`;
    g.fillRect(x, 0, slat, H);
    g.fillStyle = 'rgba(70,40,20,0.55)';
    g.fillRect(x + slat - 3, 0, 3, H);
  }
  for (let i = 0; i < 260; i++) { // grain
    g.fillStyle = `rgba(110,70,35,${0.05 + rand() * 0.08})`;
    g.fillRect(rand() * W, rand() * H, 1, 20 + rand() * 60);
  }
  g.fillStyle = 'rgba(60,35,15,0.6)'; // panel joints
  g.fillRect(0, 0, W, 4);
  g.fillRect(0, 0, 4, H);
  g.fillRect(W / 2, 0, 3, H);
  return toTexture(c, true);
}

function fabricTexture() {
  const N = 256;
  const { c, g } = speckled('#8d1f2e', ['rgba(0,0,0,0.12)', 'rgba(255,200,200,0.08)'], 81, N, 12000);
  g.fillStyle = 'rgba(40,0,5,0.35)';
  g.fillRect(0, 0, 3, N); // panel seam every 1.2 m
  return toTexture(c, true);
}

// Lecture hall ceiling (photo): white 0.6 m tiles, a round light every 2.4 m, a few vents.
function hallCeilingTexture() {
  const N = 512; // one copy = 4.8 m
  const { c, g } = makeCanvas(N, N);
  const rand = random(91);
  g.fillStyle = '#efefec';
  g.fillRect(0, 0, N, N);
  const t = N / 8;
  g.fillStyle = 'rgba(120,120,115,0.35)';
  for (let k = 0; k <= 8; k++) { g.fillRect(k * t, 0, 2, N); g.fillRect(0, k * t, N, 2); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    if (rand() < 0.08) {
      g.fillStyle = '#d2d3d0';
      g.fillRect(i * t + 8, j * t + 8, t - 16, t - 16);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let k = 14; k < t - 14; k += 6) g.fillRect(i * t + 12, j * t + k, t - 24, 2);
    }
  }
  for (const [x, y] of [[N / 4, N / 4], [(3 * N) / 4, N / 4], [N / 4, (3 * N) / 4], [(3 * N) / 4, (3 * N) / 4]]) {
    g.fillStyle = '#bdbdb8';
    g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffbe8';
    g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
  }
  return toTexture(c, true);
}

// "LECTURE HALL COMPLEX" in steel letters on the granite frame (photos).
function nameTexture() {
  const W = 2048, H = 256;
  const { c, g } = makeCanvas(W, H);
  const rand = random(97);
  g.fillStyle = '#7e5245';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30000; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(30,15,10,0.4)' : 'rgba(220,190,180,0.25)';
    g.fillRect(rand() * W, rand() * H, 2, 2);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 150px "Times New Roman", Georgia, serif';
  const text = 'LECTURE HALL COMPLEX';
  const w = g.measureText(text).width;
  if (w > W * 0.9) g.font = `700 ${Math.floor((150 * W * 0.9) / w)}px "Times New Roman", Georgia, serif`;
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillText(text, W / 2 + 5, H / 2 + 6);
  const gr = g.createLinearGradient(0, H * 0.2, 0, H * 0.8);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.5, '#c9cdd0');
  gr.addColorStop(1, '#f2f2f2');
  g.fillStyle = gr;
  g.fillText(text, W / 2, H / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Vertex-coloured parts that glow a little in their own colour, like the textured walls
// (texMaterial): this scene has no bounce light, so rooms and shaded faces go grey.
let partsMat = null;
function glowingParts(glow = 0.3) {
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

let mats = null;
function materials() {
  if (mats) return mats;
  const fm = facadeMaterials();
  const glassTex = fm.lhcCourt.map;
  mats = {
    lhc: fm.lhc,
    roof: fm.roof,
    // See-through glass on the front, so the lobby shows from outside and the porch from in.
    glass: new THREE.MeshLambertMaterial({ map: glassTex, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 0.25, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    glassSolid: fm.lhcCourt,
    porch: texMaterial(porchTexture(), 0.25),
    canopy: solid(0xe9e1d3, 0.3),
    coffer: texMaterial(cofferTexture(), 0.22, { color: 0x9a9a9a }),
    granite: solid(0x8a5c4d, 0.15),
    lobbyFloor: texMaterial(lobbyFloorTexture(), 0.3),
    lobbyCeiling: texMaterial(lobbyCeilingTexture(), 0.3, { color: 0x8f8f8f }),
    steel: texMaterial(steelTexture(), 0.35),
    courtFloor: texMaterial(pavingTexture(), 0.22),
    grass: texMaterial(grassTexture(), 0.12),
    wood: texMaterial(woodTexture(), 0.3),
    fabric: texMaterial(fabricTexture(), 0.25),
    hallCeiling: texMaterial(hallCeilingTexture(), 0.3, { color: 0x8a8a8a }),
    hallFloor: solid(0x9a9fa4, 0.25),
    tread: solid(0x5e5a57, 0.15),
  };
  return mats;
}

// ---------- Geometry helpers (local frame: [a, s] points) ----------
function tri(bk, A, B, C, n, ua, ub, uc) {
  bk.pos.push(...A, ...B, ...C);
  bk.nor.push(...n, ...n, ...n);
  bk.uv.push(...ua, ...ub, ...uc);
}

// Upright wall p -> q ([a, s]), y0..y1, facing n ([na, ns]). Texture: tile [tw, th] m,
// u along the wall from u0, v from the height (minus vOff).
function quad(bk, p, q, y0, y1, n, [tw, th], u0 = 0, vOff = 0) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 1e-4 || y1 - y0 < 1e-4) return;
  const da = (q[0] - p[0]) / len, ds = (q[1] - p[1]) / len;
  if (-ds * n[0] + da * n[1] < 0) [p, q] = [q, p]; // keep the front face towards n
  const N = [n[0], 0, n[1]];
  const A = [p[0], y0, p[1]], B = [q[0], y0, q[1]], C = [q[0], y1, q[1]], D = [p[0], y1, p[1]];
  const U0 = u0 / tw, U1 = (u0 + len) / tw, V0 = (y0 - vOff) / th, V1 = (y1 - vOff) / th;
  tri(bk, A, B, C, N, [U0, V0], [U1, V0], [U1, V1]);
  tri(bk, A, C, D, N, [U0, V0], [U1, V1], [U0, V1]);
}

// Flat surface over a ring at height y: a floor (up) or a ceiling seen from below. The
// normal points up either way: lit from above it stays light (see shapes.js ceiling).
function flat(bk, ring, y, up, uvOf) {
  const r = ringOf(ring);
  if (r.length < 3) return;
  const tris = THREE.ShapeUtils.triangulateShape(r.map(([a, s]) => new THREE.Vector2(a, s)), []);
  for (const [i, j, k] of tris) {
    const A = r[i];
    let B = r[j], C = r[k];
    const ny = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
    if (ny > 0 !== up) [B, C] = [C, B];
    tri(bk, [A[0], y, A[1]], [B[0], y, B[1]], [C[0], y, C[1]], [0, 1, 0], uvOf(A), uvOf(B), uvOf(C));
  }
}

const tileUV = (tw, th = tw) => ([a, s]) => [a / tw, s / th];
const rectRing = (a0, a1, s0, s1) => [[a0, s0], [a1, s0], [a1, s1], [a0, s1]];

// Sutherland–Hodgman clip of a ring to a rectangle (local).
function clipToRect(ring, a0, a1, s0, s1) {
  const half = (poly, f) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const fp = f(p), fq = f(q);
      if (fp >= 0) out.push(p);
      if ((fp >= 0) !== (fq >= 0)) {
        const t = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  let r = half(ring, (p) => p[0] - a0);
  r = half(r, (p) => a1 - p[0]);
  r = half(r, (p) => p[1] - s0);
  r = half(r, (p) => s1 - p[1]);
  return r;
}

// Thin collider along p -> q (local), t m thick.
function slabAlong(p, q, t = 0.2) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const na = (-(q[1] - p[1]) / len) * (t / 2), ns = ((q[0] - p[0]) / len) * (t / 2);
  return [[p[0] + na, p[1] + ns], [q[0] + na, q[1] + ns], [q[0] - na, q[1] - ns], [p[0] - na, p[1] - ns]];
}

const circleRing = (a, s, r, n = 8) =>
  Array.from({ length: n }, (_, k) => [a + r * Math.cos((k / n) * Math.PI * 2), s + r * Math.sin((k / n) * Math.PI * 2)]);

// ---------- Front: glass, entrance, canopy, porch, steps ----------
// The curved front = the outline's points within 16.5 m of the frame's origin, east to west.
function frontCurve(outline) {
  const pts = outline.filter(([a, s]) => Math.hypot(a, s) < 16.5 && a < 9).sort((p, q) => p[1] - q[1]);
  const curve = new THREE.SplineCurve(pts.map(([a, s]) => new THREE.Vector2(a, s)));
  const P = curve.getSpacedPoints(60).map((v) => [v.x, v.y]);
  // Outward normal (towards -a): left of the direction of travel (east -> west)
  const N = P.map((p, i) => {
    const q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)];
    const ta = q[0] - o[0], ts = q[1] - o[1], l = Math.hypot(ta, ts) || 1;
    return [-ts / l, ta / l];
  });
  const off = (d) => P.map((p, i) => [p[0] + N[i][0] * d, p[1] + N[i][1] * d]);
  return { P, N, off };
}

function buildFront(B, parts, colliders, lobbyRing, fc) {
  const m = { glassTile: [12, TOP] };
  // Glass on the front edges of the lobby (where the lobby cut opened the outline),
  // except the entrance frame in the middle.
  const front = [];
  for (let i = 0; i < lobbyRing.length; i++) {
    const p = lobbyRing[i], q = lobbyRing[(i + 1) % lobbyRing.length];
    const onSide = (Math.abs(p[1] - q[1]) < 1e-6 && Math.abs(Math.abs(p[1]) - 12.5) < 1e-6) || (p[0] > 20.9 && q[0] > 20.9);
    if (!onSide) front.push([p, q]);
  }
  let u = 0;
  for (const [p, q] of front) {
    // split at the frame's sides
    const pieces = [];
    const cut = (x, y) => {
      const ss = [-PORTAL.s, PORTAL.s].filter((v) => (x[1] - v) * (y[1] - v) < 0);
      if (!ss.length) return [[x, y]];
      const pts = [x, ...ss.sort((v, w) => (y[1] > x[1] ? v - w : w - v)).map((v) => {
        const t = (v - x[1]) / (y[1] - x[1]);
        return [x[0] + (y[0] - x[0]) * t, v];
      }), y];
      return pts.slice(0, -1).map((pt, k) => [pt, pts[k + 1]]);
    };
    for (const [x, y] of cut(p, q)) {
      const mid = (x[1] + y[1]) / 2;
      if (Math.abs(mid) < PORTAL.s) continue;
      pieces.push([x, y]);
    }
    for (const [x, y] of pieces) {
      const len = Math.hypot(y[0] - x[0], y[1] - x[1]);
      quad(bucket(B, 'glass'), x, y, F, CANOPY[0] + 0.1, [-1, 0], m.glassTile, u);
      u += len;
      colliders.push(slabAlong(x, y, 0.25));
      // Mullion posts at the ends of each pane
      parts.push(box(0.12, CANOPY[0] - F, 0.12, x[0], (F + CANOPY[0]) / 2, x[1], 0x3a3532));
    }
  }

  // Entrance: granite frame, glass doors, name over them; glass above it
  const { s, door, a0, a1, top } = PORTAL;
  const am = (a0 + a1) / 2, d = a1 - a0;
  for (const side of [-1, 1]) {
    parts.push(box(d, top - F, s - door, am, (F + top) / 2, side * (s + door) / 2, 0x8a5c4d));
    colliders.push(rectRing(a0, a1, side > 0 ? door : -s, side > 0 ? s : -door));
    // Open glass door leaf, turned in against the frame
    parts.push(box(1.1, 3.2, 0.05, a1 + 0.55, F + 1.6, side * (door - 0.08), 0x6f8f99));
    parts.push(box(1.1, 0.06, 0.07, a1 + 0.55, F + 3.2, side * (door - 0.08), 0xb4b8bc));
  }
  parts.push(box(d, top - (F + 3.4), 2 * s, am, (F + 3.4 + top) / 2, 0, 0x8a5c4d)); // top band
  parts.push(box(0.08, 0.08, 2 * door, a0 + 0.2, F + 3.4, 0, 0xb4b8bc)); // door head
  quad(bucket(B, 'glass'), [am, -s], [am, s], top, CANOPY[0] + 0.1, [-1, 0], m.glassTile, 0);

  // Curved canopy on round columns, coffered underneath, railing on top
  const inner = fc.off(-0.05), outer = fc.off(OUT + 0.4);
  const canopyRing = [...inner, ...outer.slice().reverse()];
  prism(B, canopyRing, CANOPY[0], CANOPY[1], () => ({ key: 'canopy' }), 'canopy', null);
  flat(bucket(B, 'coffer'), canopyRing, CANOPY[0] - 0.01, false, tileUV(2));
  const rail = fc.off(OUT + 0.25);
  for (let i = 0; i < rail.length; i += 2) parts.push(cylinder(0.03, 0.03, 1.0, rail[i][0], CANOPY[1] + 0.5, rail[i][1], 0xb4b8bc, 6));
  for (let i = 0; i < rail.length - 1; i++) {
    const p = rail[i], q = rail[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const rot = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (const y of [CANOPY[1] + 1.0, CANOPY[1] + 0.5]) parts.push(box(l + 0.02, 0.05, 0.05, (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, 0xb4b8bc, rot));
  }
  const colAt = (sv) => {
    let best = 0;
    fc.P.forEach((p, i) => { if (Math.abs(p[1] - sv) < Math.abs(fc.P[best][1] - sv)) best = i; });
    return [fc.P[best][0] + fc.N[best][0] * (OUT - 0.7), fc.P[best][1] + fc.N[best][1] * (OUT - 0.7)];
  };
  for (const sv of [12.8, 8.8, 4.6, -4.6, -8.4, -11.2]) {
    const [ca, cs] = colAt(sv);
    parts.push(cylinder(0.55, 0.55, CANOPY[0] - F, ca, (F + CANOPY[0]) / 2, cs, 0xe7dfd2, 20));
    parts.push(cylinder(0.68, 0.68, 0.25, ca, F + 0.12, cs, 0xd9cfbf, 20)); // base
    colliders.push(circleRing(ca, cs, 0.6));
  }

  // Porch (raised 0.9 m, pink stone) between the glass and the canopy's edge, plus the
  // landing at the top of the steps
  const porchRing = [...fc.off(-0.4), ...fc.off(OUT).reverse()];
  prism(B, porchRing, 0, F, () => ({ key: 'porch' }), 'porch', null);
  const landing = rectRing(STEPS.a1, 1.5, -STEPS.s, STEPS.s);
  prism(B, landing, 0, F, () => ({ key: 'porch' }), 'porch', null);
  // Steps
  const { a0: sa0, a1: sa1, n } = STEPS;
  const tread = (sa1 - sa0) / n, rise = F / n;
  for (let k = 0; k < n; k++) {
    prism(B, rectRing(sa0 + k * tread, sa1, -STEPS.s, STEPS.s), 0, rise * (k + 1), () => ({ key: 'porch' }), 'porch', null);
  }
  // Planter in the middle of the steps, with potted plants (photo)
  parts.push(box(sa1 - sa0 + 2.2, F + 0.55, 1.8, (sa0 + sa1 + 2.2) / 2 - 0.0, (F + 0.55) / 2, 0, 0xd2b8a5));
  colliders.push(rectRing(sa0, sa1 + 2.2, -0.9, 0.9));
  for (const [pa, ps] of [[-5.6, -0.45], [-5.2, 0.4], [-4.6, -0.3], [-3.9, 0.35], [-3.3, -0.2]]) {
    parts.push(cylinder(0.22, 0.17, 0.35, pa, F + 0.72, ps, 0x9a5b3c, 10));
    parts.push(box(0.55, 0.5, 0.55, pa, F + 1.1, ps, 0x3f7a35, pa * 1.7));
    parts.push(box(0.4, 0.35, 0.4, pa + 0.05, F + 1.42, ps - 0.05, 0x56913f, 0.7));
  }
  // Cheek walls at the sides of the steps
  for (const side of [-1, 1]) {
    parts.push(box(sa1 - sa0, F + 0.1, 0.35, (sa0 + sa1) / 2, (F + 0.1) / 2, side * (STEPS.s + 0.17), 0xc79b8b));
    colliders.push(rectRing(sa0, sa1, side > 0 ? STEPS.s : -STEPS.s - 0.35, side > 0 ? STEPS.s + 0.35 : -STEPS.s));
  }
  // Steel railing along the porch's edge (not where the steps are)
  const edge = fc.off(OUT - 0.15).filter(([, sv]) => Math.abs(sv) > STEPS.s + 0.2);
  const runs = [edge.filter(([, sv]) => sv < 0), edge.filter(([, sv]) => sv > 0)];
  for (const run of runs) {
    if (run.length < 2) continue;
    // join the run to the landing's corner
    const end = run[0][1] > 0 ? run[0] : run[run.length - 1];
    const corner = [STEPS.a1, Math.sign(end[1]) * (STEPS.s + 0.17)];
    const pts = end === run[0] ? [corner, ...run] : [...run, corner];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const rot = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (const y of [F + 1.0, F + 0.55, F + 0.15]) parts.push(box(l + 0.02, 0.05, 0.05, (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, 0xc3c7ca, rot));
      if (i % 2 === 0) parts.push(cylinder(0.035, 0.035, 1.0, p[0], F + 0.5, p[1], 0xc3c7ca, 6));
      colliders.push(slabAlong(p, q, 0.3));
    }
  }
  // The name over the doors
  const name = signPlane(2 * s - 0.4, 0.62, a0 - 0.01, F + 4.0, 0, -Math.PI / 2);
  return { porchRing, landing, name };
}

// ---------- On the roof: taller middle block, steel frame, two pavilions ----------
function buildRoof(B, parts) {
  const [a0, a1] = MID.a, [s0, s1] = MID.s;
  prism(B, rectRing(a0, a1, s0, s1), TOP, MID.top, () => ({ key: 'lhc', vOff: TOP - 9.0 }), 'roof', null);
  parts.push(box(a1 - a0 + 0.3, 0.3, s1 - s0 + 0.3, (a0 + a1) / 2, MID.top + 0.15, 0, 0xefe5d6)); // coping
  // Glass strip down the middle of its front, in a stone frame
  quad(bucket(B, 'glassSolid'), [a0 - 0.25, -3.5], [a0 - 0.25, 3.5], TOP, MID.top - 0.4, [-1, 0], [12, TOP], 0, TOP - 10);
  for (const sv of [-3.8, 3.8]) parts.push(box(0.6, MID.top - TOP, 0.6, a0 - 0.1, (TOP + MID.top) / 2, sv, 0xd9c7ad));
  // White steel space frame over the middle block (aerial photo)
  const y = MID.top + 1.8, fa = [a0 + 2, a1 - 2], fs = [-9, 9];
  for (let a = fa[0]; a <= fa[1] + 0.01; a += 2) parts.push(box(0.12, 0.12, fs[1] - fs[0], a, y, 0, 0xf2f2ee));
  for (let sv = fs[0]; sv <= fs[1] + 0.01; sv += 2) parts.push(box(fa[1] - fa[0], 0.12, 0.12, (fa[0] + fa[1]) / 2, y, sv, 0xf2f2ee));
  for (let a = fa[0] + 1; a < fa[1]; a += 2) for (let sv = fs[0] + 1; sv < fs[1]; sv += 2) parts.push(box(0.08, 0.9, 0.08, a, y - 0.5, sv, 0xe6e6e0));
  for (const [a, sv] of [[fa[0], fs[0]], [fa[1], fs[0]], [fa[0], fs[1]], [fa[1], fs[1]]]) parts.push(box(0.25, 1.8, 0.25, a, MID.top + 0.9, sv, 0xf2f2ee));
  // Light pavilions on the wings' roofs: thin flat roof on slim columns
  for (const [pa0, pa1, ps0, ps1] of [[11, 21, 18, 32], [9, 19, -32, -18]]) {
    const h = 4.2;
    parts.push(box(pa1 - pa0 + 1.2, 0.35, ps1 - ps0 + 1.2, (pa0 + pa1) / 2, TOP + h, (ps0 + ps1) / 2, 0xf4f1ea));
    parts.push(box(pa1 - pa0 + 1.2, 0.5, 0.15, (pa0 + pa1) / 2, TOP + h + 0.1, ps0 - 0.6, 0xf4f1ea));
    for (let a = pa0; a <= pa1 + 0.01; a += (pa1 - pa0) / 2) for (const sv of [ps0, ps1]) parts.push(box(0.3, h, 0.3, a, TOP + h / 2, sv, 0xf4f1ea));
    for (let sv = ps0; sv <= ps1; sv += 2) parts.push(box(0.1, 0.1, 0.1, pa0, TOP + 1.0, sv, 0xb4b8bc));
    parts.push(box(0.05, 0.05, ps1 - ps0, pa0, TOP + 1.0, (ps0 + ps1) / 2, 0xb4b8bc));
  }
}

// ---------- Lobby ----------
function buildLobby(B, parts, colliders, lobbyRing) {
  const back = 21, W = 12.5, TOPL = 8.6;
  const uv = ([a, s]) => [(a - LOBBY_UV.a0) / (LOBBY_UV.a1 - LOBBY_UV.a0), (s - LOBBY_UV.s0) / (LOBBY_UV.s1 - LOBBY_UV.s0)];
  flat(bucket(B, 'lobbyFloor'), lobbyRing, F + 0.02, true, uv);
  flat(bucket(B, 'lobbyCeiling'), lobbyRing, TOPL - 0.02, false, uv);
  // Where the side walls meet the glass
  const frontAt = (side) => Math.min(...lobbyRing.filter((p) => Math.abs(p[1] - side * W) < 1e-6).map((p) => p[0]));
  const startE = frontAt(-1), startW = frontAt(1);
  const white = 0xf1eee8, t = 0.06;
  // Wall lining (white plaster), the back wall open over the courtyard doors
  parts.push(box(back - startE, TOPL - F, t, (startE + back) / 2, (F + TOPL) / 2, -W + t / 2 + 0.01, white));
  parts.push(box(back - startW, TOPL - F, t, (startW + back) / 2, (F + TOPL) / 2, W - t / 2 - 0.01, white));
  for (const side of [-1, 1]) parts.push(box(t, TOPL - F, W - 2.5, back - t / 2 - 0.01, (F + TOPL) / 2, side * (W + 2.5) / 2, white));
  parts.push(box(t, TOPL - 4.2, 5, back - t / 2 - 0.01, (4.2 + TOPL) / 2, 0, white));
  // Steel frame round the courtyard doors
  for (const side of [-1, 1]) parts.push(box(0.15, 4.2 - F, 0.15, back - 0.05, (F + 4.2) / 2, side * 2.45, 0x9da2a6));
  parts.push(box(0.15, 0.15, 5, back - 0.05, 4.15, 0, 0x9da2a6));
  // Skirting
  parts.push(box(back - startE, 0.12, 0.02, (startE + back) / 2, F + 0.06, -W + 0.1, 0x555555));
  parts.push(box(back - startW, 0.12, 0.02, (startW + back) / 2, F + 0.06, W - 0.1, 0x555555));

  // Gallery round three sides at the first floor (photo): slab, white parapet, steel rail
  const GY = 5.1, depth = 3.2;
  const gal = [
    { a: [Math.max(startE, 6.5), back], s: [-W, -W + depth], edge: 's', at: -W + depth },
    { a: [Math.max(startW, 6.5), back], s: [W - depth, W], edge: 's', at: W - depth },
    { a: [back - depth, back], s: [-W + depth, W - depth], edge: 'a', at: back - depth },
  ];
  for (const g of gal) {
    const [a0, a1] = g.a, [s0, s1] = g.s;
    parts.push(box(a1 - a0, 0.32, s1 - s0, (a0 + a1) / 2, GY + 0.16, (s0 + s1) / 2, 0xeeebe4));
    parts.push(ceiling(a1 - a0, s1 - s0, (a0 + a1) / 2, GY - 0.01, (s0 + s1) / 2, 0xf3f1ec));
    if (g.edge === 's') {
      parts.push(box(a1 - a0, 1.0, 0.15, (a0 + a1) / 2, GY + 0.32 + 0.5, g.at, 0xf6f4ef));
      parts.push(box(a1 - a0, 0.05, 0.08, (a0 + a1) / 2, GY + 1.42, g.at, 0xc3c7ca));
      // gallery front end
      parts.push(box(0.15, 1.0, s1 - s0, a0, GY + 0.82, (s0 + s1) / 2, 0xf6f4ef));
    } else {
      parts.push(box(0.15, 1.0, s1 - s0, g.at, GY + 0.82, 0, 0xf6f4ef));
      parts.push(box(0.08, 0.05, s1 - s0, g.at, GY + 1.42, 0, 0xc3c7ca));
    }
  }
  // Wooden doors and wall lights on both side walls, on both floors
  for (const side of [-1, 1]) {
    const sv = side * (W - 0.05);
    for (const a of [10, 16]) {
      parts.push(box(1.9, 2.5, 0.06, a, F + 1.25, sv, 0x7a4a2b));
      parts.push(box(0.06, 2.5, 0.07, a, F + 1.25, sv, 0x4f2f1b));
      parts.push(box(1.9, 2.4, 0.06, a, GY + 0.32 + 1.2, sv, 0x7a4a2b));
      parts.push(box(1.2, 0.3, 0.05, a, F + 3.2, sv, 0x2c6e3f)); // room board
    }
  }
  // Steel-clad columns in two rows (photo)
  const cols = [];
  for (const sv of [-6.5, 6.5]) for (const a of [5, 11, 17]) cols.push([a, sv]);
  for (const [a, sv] of cols) {
    const g = new THREE.CylinderGeometry(0.42, 0.42, TOPL - F, 24, 1, true);
    g.translate(a, (F + TOPL) / 2, sv);
    addGeo(B, 'steel', g);
    parts.push(cylinder(0.5, 0.5, 0.1, a, F + 0.05, sv, 0x6c7074, 24));
    colliders.push(circleRing(a, sv, 0.48));
  }
}

function addGeo(B, key, geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const bk = bucket(B, key);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    bk.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    bk.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    bk.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
  }
}

// ---------- Courtyard ----------
function buildCourt(B, parts, colliders, court, scene, matrix) {
  const { ac, sc, r, ring } = court;
  // Two lawns either side of the path across
  const lawnR = 0.55 * r, path = 1.6;
  for (const side of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * Math.PI;
      const sv = sc + side * Math.max(path, lawnR * Math.sin(t));
      pts.push([ac + lawnR * Math.cos(t), sv]);
    }
    flat(bucket(B, 'grass'), pts, F + 0.04, true, tileUV(2));
    // kerb
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k], q = pts[k + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      parts.push(box(l + 0.02, 0.12, 0.12, (p[0] + q[0]) / 2, F + 0.06, (p[1] + q[1]) / 2, 0xbdb5a8, -Math.atan2(q[1] - p[1], q[0] - p[0])));
    }
    // A tree in each lawn
    const ta = ac + 0.5, ts = sc + side * lawnR * 0.55;
    parts.push(cylinder(0.16, 0.24, 3.4, ta, F + 1.7, ts, 0x6b4f36, 8));
    const crown = new THREE.IcosahedronGeometry(2.2, 1);
    crown.scale(1, 0.85, 1);
    crown.translate(ta, F + 4.6, ts);
    parts.push(colorize(crown, 0x4a7f34));
    const crown2 = new THREE.IcosahedronGeometry(1.5, 1);
    crown2.translate(ta + 0.8, F + 5.4, ts - side * 0.5);
    parts.push(colorize(crown2, 0x5b9140));
    colliders.push(circleRing(ta, ts, 0.3, 6));
    // Benches on the paving, facing the lawn
    for (const ang of [0.9, 2.25]) {
      const rr = r - 1.6, ba = ac + rr * Math.cos(ang), bs = sc + side * rr * Math.sin(ang);
      const rot = -Math.atan2(bs - sc, ba - ac) + Math.PI / 2;
      parts.push(box(1.8, 0.08, 0.45, ba, F + 0.45, bs, 0x8a5a3a, rot));
      parts.push(box(1.6, 0.45, 0.35, ba, F + 0.22, bs, 0x9b9b95, rot));
      colliders.push(rotRect(ba, bs, 0.95, 0.3, rot));
    }
  }
  // Boards over the two hall doors, on the courtyard wall (the door number is not known)
  // TODO (owner): the hall's real number (e.g. "LH 108") for these boards.
  const tex = signTexture('LECTURE HALL', null, { bg: '#5a3826', fg: '#fff7ea', border: '#d7b98f', width: 1024, height: 300 });
  const planes = [];
  for (const sv of [-7.75, 7.75]) {
    // On the round wall above the door, 0.5 m in from it (the OSM circle is not perfect)
    const na = Math.sqrt(Math.max(0, r * r - (sv - sc) ** 2)) / r, ns = (sv - sc) / r;
    const rot = Math.atan2(-na, -ns); // plane faces +z: turn it to face the centre
    planes.push(signPlane(2.6, 0.76, ac + na * (r - 0.5), 3.4 + 0.6, sc + ns * (r - 0.5), rot));
  }
  scene.add(signMesh(tex, planes, matrix, 'Lecture Hall boards'));
}

function colorize(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) cols.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

function rotRect(a, s, ha, hs, rot) {
  const c = Math.cos(rot), sn = Math.sin(rot);
  // box rotated by rotY: local x -> (cos, -sin) in (a, s)
  return [[-ha, -hs], [ha, -hs], [ha, hs], [-ha, hs]].map(([x, z]) => [a + x * c + z * sn, s - x * sn + z * c]);
}

// ---------- Lecture hall ----------
// Floor height in the hall at (a, s): front floor, then one step per row, then the top landing.
function hallFloor(a, s) {
  const r = Math.hypot(a - HALL.ac, s);
  if (r < HALL.R0) return F;
  const k = Math.floor((r - HALL.R0) / HALL.D);
  return k < HALL.N ? F + (k + 1) * HALL.RISE : F + (HALL.N + 1) * HALL.RISE;
}

function arc(R, s0, s1, step = 1) {
  const pts = [];
  const n = Math.max(2, Math.ceil((s1 - s0) / step));
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    pts.push([HALL.ac + Math.sqrt(R * R - s * s), s]);
  }
  return pts;
}

function buildHall(B, parts, colliders, v, scene, matrix) {
  const [a0, a1] = v.a, [s0, s1] = v.s, top = v.height;
  const { R0, D, RISE, N, blocks } = HALL;
  flat(bucket(B, 'hallFloor'), rectRing(a0, a1, s0, s1), F + 0.02, true, tileUV(4));
  flat(bucket(B, 'hallCeiling'), rectRing(a0, a1, s0, s1), top - 0.02, false, tileUV(4.8));
  // Tiers: one solid step per row, then the landing at the back
  for (let k = 0; k <= N; k++) {
    const Ri = R0 + k * D, Ro = R0 + (k + 1) * D;
    const inner = arc(Ri, s0, s1);
    const outer = k < N ? arc(Ro, s0, s1).reverse() : [[a1, s1], [a1, s0]];
    const y = F + (k + 1) * RISE;
    prism(B, [...inner, ...outer], F, y, () => ({ key: 'riser' }), 'tread', null);
  }
  // Rows: a wooden desk at the front of each step, maroon seats behind it
  const SEAT = 0.6;
  const rand = random(123);
  for (let k = 0; k < N; k++) {
    const Ri = R0 + k * D, y = F + (k + 1) * RISE;
    for (const [b0, b1] of blocks) {
      const R = Ri + 0.7;
      const f0 = Math.asin(b0 / R), f1 = Math.asin(b1 / R);
      const n = Math.max(1, Math.floor(((f1 - f0) * R) / SEAT));
      const df = (f1 - f0) / n;
      for (let i = 0; i < n; i++) {
        const f = f0 + (i + 0.5) * df, ca = Math.cos(f), sa = Math.sin(f), rot = Math.PI / 2 - f;
        const at = (rr) => [HALL.ac + rr * ca, rr * sa];
        const wDesk = df * (Ri + 0.25) + 0.01;
        let [x, z] = at(Ri + 0.04);
        parts.push(box(wDesk, 0.78, 0.04, x, y + 0.39, z, 0xc9a26e, rot)); // desk front
        [x, z] = at(Ri + 0.22);
        parts.push(box(wDesk, 0.04, 0.34, x, y + 0.78, z, 0xd8b483, rot)); // desk top
        const seat = 0x7a1c2b + Math.floor(rand() * 3) * 0x020000;
        [x, z] = at(R);
        parts.push(box(0.5, 0.09, 0.42, x, y + 0.46, z, seat, rot)); // cushion
        parts.push(box(0.12, 0.4, 0.12, x, y + 0.2, z, 0x2b2b2b, rot)); // stem
        [x, z] = at(Ri + 0.95);
        parts.push(box(0.5, 0.55, 0.08, x, y + 0.82, z, seat, rot)); // back
      }
      // Collider over this block of the row (aisles stay open)
      const ring = [...arc(Ri, b0, b1, 0.8), ...arc(Ri + D - 0.02, b0, b1, 0.8).reverse()];
      colliders.push(ring);
    }
  }

  // Walls: wooden panels below, maroon fabric above; the front wall white over the boards
  const WOOD_TOP = 7.0, i = 0.03;
  const doors = [[6, 9.5], [-9.5, -6]];
  const W = (key, p, q, y0, y1, n) => quad(bucket(B, key), p, q, y0, y1, n, key === 'wood' ? [2.4, 2.4] : [1.2, 2], 0);
  for (const [sv, n] of [[s0 + i, [0, 1]], [s1 - i, [0, -1]]]) {
    W('wood', [a0, sv], [a1, sv], F, WOOD_TOP, n);
    W('fabric', [a0, sv], [a1, sv], WOOD_TOP, top, n);
  }
  W('wood', [a1 - i, s0], [a1 - i, s1], F, WOOD_TOP, [-1, 0]);
  W('fabric', [a1 - i, s0], [a1 - i, s1], WOOD_TOP, top, [-1, 0]);
  // Front wall, with the two doors
  let from = s0;
  for (const [d0, d1] of doors.slice().sort((p, q) => p[0] - q[0])) {
    W('wood', [a0 + i, from], [a0 + i, d0], F, 3.4, [1, 0]);
    from = d1;
  }
  W('wood', [a0 + i, from], [a0 + i, s1], F, 3.4, [1, 0]);
  parts.push(box(0.04, top - 3.4, s1 - s0, a0 + i, (3.4 + top) / 2, (s0 + s1) / 2, 0xeeebe4));
  for (const [d0, d1] of doors) {
    parts.push(box(0.12, 0.12, d1 - d0, a0 + 0.05, 3.4, (d0 + d1) / 2, 0x6b4a2e)); // door head
    parts.push(box(0.05, 0.22, 0.6, a0 + 0.06, 3.75, (d0 + d1) / 2, 0x1f9a4a)); // exit sign
  }
  // Screen and green boards in front, the lecturer's desk
  parts.push(box(0.05, 4.2, 8, a0 + 0.07, 6.3, 0, 0xfafaf8));
  parts.push(box(0.04, 0.12, 8.2, a0 + 0.07, 8.45, 0, 0x2d2d2d));
  for (const sv of [-3, 3]) {
    parts.push(box(0.05, 1.4, 5, a0 + 0.08, F + 1.75, sv * 1.1, 0x24443a));
    parts.push(box(0.12, 0.05, 5, a0 + 0.12, F + 1.0, sv * 1.1, 0xb9b3a8));
  }
  parts.push(box(0.9, 0.95, 2.6, a0 + 3.2, F + 0.48, -4.5, 0x8a5a36));
  parts.push(box(0.95, 0.05, 2.7, a0 + 3.2, F + 0.97, -4.5, 0xd8b483));
  parts.push(box(0.5, 1.15, 0.6, a0 + 3.2, F + 0.58, 3.5, 0x6e4528)); // podium
  colliders.push(rectRing(a0 + 2.7, a0 + 3.7, -5.85, -3.15), rectRing(a0 + 2.9, a0 + 3.5, 3.15, 3.85));
  // Projection room at the back, high up, dark windows (photo)
  const pr = { a0: a1 - 2.4, s0: 1.5, s1: 8.5, y0: 7.7, y1: 10.0 };
  parts.push(box(a1 - pr.a0, pr.y1 - pr.y0, pr.s1 - pr.s0, (pr.a0 + a1) / 2, (pr.y0 + pr.y1) / 2, (pr.s0 + pr.s1) / 2, 0xc49a63));
  parts.push(box(0.04, 0.9, pr.s1 - pr.s0 - 0.8, pr.a0 - 0.02, 9.0, (pr.s0 + pr.s1) / 2, 0x1d2226));
  parts.push(ceiling(a1 - pr.a0, pr.s1 - pr.s0, (pr.a0 + a1) / 2, pr.y0 - 0.01, (pr.s0 + pr.s1) / 2, 0xb38a55));
  // Speakers, a light rail with spotlights, TVs on the side walls
  for (const sv of [s0 + 0.8, s1 - 0.8]) {
    parts.push(box(0.5, 0.9, 0.5, a0 + 1.2, top - 1.4, sv, 0x1e1e1e));
    parts.push(box(1.0, 0.6, 0.06, 60, 6.4, sv > 0 ? s1 - 0.08 : s0 + 0.08, 0x111111));
  }
  parts.push(box(16, 0.12, 0.12, 60, top - 0.9, s1 - 1.2, 0x2a2a2a));
  for (let a = 53; a <= 67; a += 2) {
    parts.push(box(0.05, 0.5, 0.05, a, top - 0.65, s1 - 1.2, 0x2a2a2a));
    parts.push(cylinder(0.13, 0.11, 0.35, a, top - 1.15, s1 - 1.3, 0x222222, 10));
  }
}

// ---------- Main ----------
export function createLHC(scene, data) {
  const it = (data.interiors || []).find((x) => x.name === 'LHC inside');
  const b = data.buildings.find((x) => x.facade === 'lhc');
  if (!it || !b) return { colliders: [], floors: [], avoid: [] };
  const theta = it.theta, [ox, oz] = it.from;
  const ux = Math.cos(theta), uz = -Math.sin(theta);
  const toLocal = ([x, z]) => [(x - ox) * ux + (z - oz) * uz, -(x - ox) * uz + (z - oz) * ux];
  const toWorld = frameToWorld(theta, ox, oz);
  const matrix = new THREE.Matrix4().makeTranslation(ox, 0, oz).multiply(new THREE.Matrix4().makeRotationY(theta));

  const outline = ringOf(b.outline).map(toLocal);
  const courtRing = ringOf(b.courts[0]).map(toLocal);
  const ac = courtRing.reduce((t, p) => t + p[0], 0) / courtRing.length;
  const sc = courtRing.reduce((t, p) => t + p[1], 0) / courtRing.length;
  const court = { ac, sc, r: courtRing.reduce((t, p) => t + Math.hypot(p[0] - ac, p[1] - sc), 0) / courtRing.length, ring: courtRing };
  const lobbyV = it.voids[0], hallV = it.voids[it.voids.length - 1];
  const lobbyRing = clipToRect(outline, lobbyV.a[0], lobbyV.a[1], lobbyV.s[0], lobbyV.s[1]);

  const m = materials();
  const B = {};
  const parts = [];
  const local = []; // colliders in the local frame

  // Raised floor over the whole building (0.9 m: the porch and steps lead up to it)
  flat(bucket(B, 'courtFloor'), outline, F, true, tileUV(3));
  const fc = frontCurve(outline);
  const front = buildFront(B, parts, local, lobbyRing, fc);
  buildRoof(B, parts);
  buildLobby(B, parts, local, lobbyRing);
  buildCourt(B, parts, local, court, scene, matrix);
  buildHall(B, parts, local, hallV, scene, matrix);

  const group = new THREE.Group();
  group.name = 'lhc';
  group.matrixAutoUpdate = false;
  group.matrix.copy(matrix);
  const keyMat = { riser: m.wood };
  for (const [key, bk] of Object.entries(B)) {
    const mesh = new THREE.Mesh(bucketGeometry(bk), keyMat[key] || m[key]);
    mesh.name = `lhc-${key}`;
    if (key === 'glass') mesh.renderOrder = 2;
    group.add(mesh);
  }
  const partsMesh = mergeParts(parts, null, 'lhc-parts');
  partsMesh.material = glowingParts();
  group.add(partsMesh);
  scene.add(group);
  scene.add(signMesh(nameTexture(), [front.name], matrix, 'LHC name'));

  // Floors for the player (world polygons), most specific first
  const W = (ring) => ring.map(toWorld);
  const { a0, a1, s: ss, n } = STEPS;
  const floors = [
    {
      polygon: W(rectRing(hallV.a[0], hallV.a[1], hallV.s[0], hallV.s[1])),
      at: (x, z) => { const [a, s] = toLocal([x, z]); return hallFloor(a, s); },
    },
    {
      polygon: W(rectRing(a0, a1, -ss, ss)),
      at: (x, z) => { const [a] = toLocal([x, z]); return (F / n) * Math.min(n, Math.max(0, Math.floor((a - a0) / ((a1 - a0) / n)) + 1)); },
    },
    { polygon: W(front.landing), y: F },
    { polygon: W(front.porchRing), y: F },
    { polygon: W(outline), y: F },
  ];
  const colliders = local.map(W);
  const avoid = [W(front.porchRing), W(rectRing(a0 - 1.5, a1, -ss - 1, ss + 1)), W(courtRing)];
  console.log(`LHC: ${group.children.length} meshes, ${colliders.length} colliders`);
  return { colliders, floors, avoid };
}
