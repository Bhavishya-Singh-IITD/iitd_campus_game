// The way up to Dogra Hall (owner, 11 Dec; changed 11 Dec afternoon): see dograLayout.js for
// where everything goes. This file builds it in 3D, in the style of the owner's photos:
// - Central Library's stairs: from the ground up to the bridge's end at the library, on the
//   bridge's north side: a lower flight turned away from the library, a landing (the bend),
//   an upper flight along the library's east face, a top landing beside the bridge; grey
//   stone treads, solid pink sandstone sides that are also the parapets, a steel rail;
// - the bridge: open, pink parapets with a steel rail, on pink V-shaped supports; its north
//   parapet opens where the library stairs come up;
// - the landing in front of Dogra Hall's upper door, on round columns, pink parapets; its
//   north end opens onto the ramp tower;
// - the door: a granite frame, two open wooden leaves and a "DOGRA HALL" board over it;
// - the ramp tower ("Spiral Stairs"): a concrete ramp winding round a long central wall, a
//   rounded rectangle in plan, inside a curved wall that rises with it in bands (photos of
//   the real one), against the front block's wall north of the landing; a flat top over its
//   south end opens onto the landing.
// Returns ranged (walls that block only at their own heights), floors (heights for the
// player) and avoid (keep trees off). Sizes are guesses from photos (TODO owner).
//
// Local frames: the wall frame has x = -w (into the hall), z = t (along the wall), y up;
// the library frame has x = a (along its east face, south), z = s (into it, west), so the
// stairs outside it have z = -o.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cylinder, signPlane, signMesh, signTexture } from './shapes.js';
import {
  LEVEL, WALL, GATE, LANDING, BRIDGE, U, N, LIBRARY, LIB_AXES, libLocal, wallLocal, routeLayout,
  LIB_STAIRS, bridgeEdgeW, RAMP, RAMP_C, RAMP_OUT, RAMP_LOOP, RAMP_END, rampHeight, rampPoint,
  rampPieceStart, rampPieceLen, rampFloor, rampOutline,
} from './dograLayout.js';

const PINK = 0xd8a091; // pink sandstone of the library's stairs and the bridge (photos)
const PINK_DARK = 0xc48a7b;
const TREAD = 0xb9b3a9; // grey stone steps
const STEEL = 0xc9cdd1;
const CONCRETE = 0xcdb48f; // the ramp tower's sandy concrete (photo)
const CONCRETE_DARK = 0xa48d72; // undersides
const GRANITE = 0x6e4a3e;
const WOOD = 0x6b4328;
const RAIL = 0.6; // m added on top of every railing collider, so a jump can't clear it
const PH = 1.05; // parapet height above a deck
const PT = 0.16; // parapet thickness (bridge, landing)

// ---------- Material: vertex colours that glow a little (no bounce light in this scene) ----------
let mat = null;
function glowing() {
  if (mat) return mat;
  mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.3;'
    );
  };
  return mat;
}

// ---------- Hand-made triangles (position, normal, colour) ----------
function sheet() {
  return { pos: [], nor: [], col: [] };
}
// Quad p0..p3 ([x, y, z]) facing roughly along n.
function face(sh, q, n, color) {
  const c = new THREE.Color(color);
  const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]];
  const e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const order = g[0] * n[0] + g[1] * n[1] + g[2] * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  const l = Math.hypot(...n) || 1;
  for (const i of order) {
    sh.pos.push(...q[i]);
    sh.nor.push(n[0] / l, n[1] / l, n[2] / l);
    sh.col.push(c.r, c.g, c.b);
  }
}
function sheetGeometry(sh) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sh.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(sh.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(sh.col, 3));
  return g;
}

function colorize(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const cols = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

// A shape in the (x, y) plane, made solid from z0 to z1.
function slab(points, z0, z1, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  return colorize(g, color);
}

// A flat polygon ([x, z] points) made solid from y0 to y1.
function block(points, y0, y1, color) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return colorize(g, color);
}

// Box between two points in the x-z plane (local), w wide, from y0 to y1.
function wallBox(p, q, w, y0, y1, color) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return box(len, y1 - y0, w, (p[0] + q[0]) / 2, (y0 + y1) / 2, (p[1] + q[1]) / 2, color, -Math.atan2(q[1] - p[1], q[0] - p[0]));
}

// Upright wall along p -> q (x-z), w thick (centred on the line), from the ground (or base)
// up to top heights that change linearly from p to q.
function sideWall(p, q, w, topP, topQ, color, base = 0) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const g = slab([[0, base], [len, base], [len, topQ], [0, topP]], -w / 2, w / 2, color);
  g.rotateY(-Math.atan2(q[1] - p[1], q[0] - p[0]));
  g.translate(p[0], 0, p[1]);
  return g;
}

// Steel rail along 3D points.
function rail(points, out, color = STEEL) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...points[i]), b = new THREE.Vector3(...points[i + 1]);
    const len = a.distanceTo(b);
    if (len < 1e-3) continue;
    const g = new THREE.CylinderGeometry(0.035, 0.035, len, 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    out.push(colorize(g, color));
  }
}

const circle = (cx, cz, r, n = 12) =>
  Array.from({ length: n }, (_, k) => [cx + r * Math.cos((k / n) * Math.PI * 2), cz + r * Math.sin((k / n) * Math.PI * 2)]);

// Frame helpers: local [x, z] -> world [x, z], and the matrix for 3D parts.
function frame(origin, xAxis) {
  const theta = Math.atan2(-xAxis[1], xAxis[0]); // local +x -> xAxis
  const c = Math.cos(theta), s = Math.sin(theta);
  const toWorld = ([x, z]) => [origin[0] + x * c + z * s, origin[1] - x * s + z * c];
  const toLocal = ([x, z]) => {
    const dx = x - origin[0], dz = z - origin[1];
    return [dx * c - dz * s, dx * s + dz * c];
  };
  const matrix = new THREE.Matrix4().makeTranslation(origin[0], 0, origin[1]).multiply(new THREE.Matrix4().makeRotationY(theta));
  return { toWorld, toLocal, matrix };
}

// ---------- Library stairs ----------
function buildLibStairs(st, parts, out) {
  const fr = frame(LIBRARY.from, LIB_AXES.U); // local x = a, z = s (= -o)
  const L = ([a, o]) => [a, -o];
  const local = [];
  const { W, o0, o1, aN0, aN1, aT, a1, d, e, Q1, Q2, B1, B2, run, mid } = st;
  const { rise, tread, steps } = LIB_STAIRS;
  const SW = 0.18; // side wall thickness (inside the stairs' width)
  const TOP = 1.0; // parapet above the treads
  // Upper flight: steps along the face, a1 (foot, north) to aT (top)
  for (let k = 0; k < steps; k++) {
    const a = a1 + k * tread, h = mid + rise * (k + 1);
    const zc = -(o0 + (W - SW) / 2), wd = W - SW;
    local.push(box(tread, h - 0.05, wd, a + tread / 2, (h - 0.05) / 2, zc, PINK_DARK));
    local.push(box(tread + 0.03, 0.05, wd, a + tread / 2 - 0.015, h - 0.025, zc, TREAD));
  }
  // Top landing (its south edge follows the bridge's north edge) and the bend landing
  local.push(block(st.topPoly.map(L), 0, LEVEL - 0.05, PINK_DARK));
  local.push(block(st.topPoly.map(L), LEVEL - 0.05, LEVEL, TREAD));
  local.push(block(st.bendPoly.map(L), 0, mid - 0.05, PINK_DARK));
  local.push(block(st.bendPoly.map(L), mid - 0.05, mid, TREAD));
  // Lower flight: steps along d from the top edge (Q1-Q2) down to the foot
  const ang = -Math.atan2(-d[1], d[0]); // local direction of d is (d[0], -d[1])
  for (let k = 0; k < steps; k++) {
    const h = rise * (steps - k);
    const v = (k + 0.5) * tread;
    const c = [Q1[0] + d[0] * v + e[0] * (W / 2), Q1[1] + d[1] * v + e[1] * (W / 2)];
    const [x, z] = L(c);
    local.push(box(tread, h - 0.05, W - 2 * SW, x, (h - 0.05) / 2, z, PINK_DARK, ang));
    local.push(box(tread + 0.03, 0.05, W - 2 * SW, x, h - 0.025, z, TREAD, ang));
  }
  // Side walls = parapets: upper flight and top landing on the outer side (the library is the
  // inner side), the bend landing's outer edge, both sides of the lower flight
  const oW = o1 - SW / 2;
  const upperTop = (a) => (a >= aT ? LEVEL : mid + rise * Math.min(steps, Math.max(0, Math.floor((a - a1) / tread) + 1))) + TOP;
  const profile = [[a1, 0], [aN1, 0], [aN1, LEVEL + TOP], [aT, LEVEL + TOP], [a1, mid + TOP]];
  local.push(slab(profile, -o1, -(o1 - SW), PINK));
  // Bend landing's outer edge P2 -> Q2: nb = out of the landing; the wall stands just inside
  const P2 = [a1, o1];
  const bc = st.bendPoly.reduce((t, p) => [t[0] + p[0] / 4, t[1] + p[1] / 4], [0, 0]);
  const bl = Math.hypot(Q2[0] - P2[0], Q2[1] - P2[1]);
  let nb = [-(Q2[1] - P2[1]) / bl, (Q2[0] - P2[0]) / bl];
  if (nb[0] * (bc[0] - P2[0]) + nb[1] * (bc[1] - P2[1]) > 0) nb = [-nb[0], -nb[1]];
  const off = (p, n, k) => [p[0] - n[0] * k, p[1] - n[1] * k];
  local.push(sideWall(L(off(P2, nb, SW / 2)), L(off(Q2, nb, SW / 2)), SW, mid + TOP, mid + TOP, PINK));
  // lower flight sides
  const inA = [Q1[0] + e[0] * SW / 2, Q1[1] + e[1] * SW / 2], inB = [B1[0] + e[0] * SW / 2, B1[1] + e[1] * SW / 2];
  const ouA = [Q2[0] - e[0] * SW / 2, Q2[1] - e[1] * SW / 2], ouB = [B2[0] - e[0] * SW / 2, B2[1] - e[1] * SW / 2];
  local.push(sideWall(L(inA), L(inB), SW, mid + TOP, rise + TOP, PINK));
  local.push(sideWall(L(ouA), L(ouB), SW, mid + TOP, rise + TOP, PINK));
  // Steel handrails on the parapets
  const r3 = ([a, o], y) => [a, y + 0.05, -o];
  rail([r3([a1, oW], mid + TOP), r3([aT, oW], LEVEL + TOP), r3([aN1, oW], LEVEL + TOP)], local);
  rail([r3(off(P2, nb, SW / 2), mid + TOP), r3(off(Q2, nb, SW / 2), mid + TOP)], local);
  rail([r3(inA, mid + TOP), r3(inB, rise + TOP)], local);
  rail([r3(ouA, mid + TOP), r3(ouB, rise + TOP)], local);

  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(fr.matrix);
  parts.push(geo);

  // Collision: side walls in pieces as tall as the steps there (+ parapet); the foot stays open.
  const P = st.P;
  const pieces = (p, q, hAt) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(len / 1.5));
    for (let i = 0; i < n; i++) {
      const A = [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n];
      const B = [p[0] + ((q[0] - p[0]) * (i + 1)) / n, p[1] + ((q[1] - p[1]) * (i + 1)) / n];
      out.ranged.push({ line: [P(A), P(B)], minH: 0, h: Math.max(hAt(A), hAt(B)) + RAIL });
    }
  };
  pieces([a1, oW], [aN1 + 0.05, oW], ([a]) => upperTop(a));
  pieces(off(P2, nb, SW / 2), off(Q2, nb, SW / 2), () => mid + TOP);
  const lowerTop = ([a, o]) => st.lowerAt(a, o) + TOP;
  pieces(inA, inB, lowerTop);
  pieces(ouA, ouB, lowerTop);
  // The top landing's solid body under its open edge onto the bridge: blocks walkers on the
  // ground under the bridge, not those up on the deck
  out.ranged.push({ line: [P([aN0 + 0.05, -0.1]), P([aN1 + 0.05, o1 + 0.05])], minH: 0, h: LEVEL - 0.7 });
  const at = (fn) => (x, z) => {
    const [a, s] = libLocal([x, z]);
    return fn(a, -s);
  };
  out.floors.push({ polygon: st.topPoly.map(P), y: LEVEL });
  out.floors.push({ polygon: st.upperPoly.map(P), at: at((a) => st.upperAt(a)) });
  out.floors.push({ polygon: st.bendPoly.map(P), y: mid });
  out.floors.push({ polygon: st.lowerPoly.map(P), at: at((a, o) => st.lowerAt(a, o)) });
  // Keep trees off (a little round the stairs)
  out.avoid.push([[aN0 + 1, -0.5], [aN1 + 1, o1 + 1.2], [a1, o1 + 1.2], [Q2[0] + e[0], Q2[1] + e[1] + 1], [B2[0] - 1.2, B2[1] + 1.2], [B1[0] - 1.2, B1[1]], [B1[0] - 1.2, -0.5]].map(P));
}

// ---------- Near Dogra Hall's wall: bridge, landing, door, ramp tower ----------
function buildNearWall(lay, parts, out, scene) {
  // Wall frame: x = -w, z = t
  const fr = frame(WALL.from, [-N[0], -N[1]]);
  const local = [];
  const W = (x, z) => fr.toWorld([x, z]);
  const T0 = GATE.t - BRIDGE.half, T1 = GATE.t + BRIDGE.half;
  const xB = -lay.bridgeEnd, xL = -LANDING.depth; // bridge from xB to xL; landing from xL to 0
  const DECK = 0.55;

  // Bridge deck and parapets; the north parapet stops where the library stairs' top landing
  // joins the bridge (its outer edge: LIB_STAIRS width out from the library's face)
  const xCut = -bridgeEdgeW(-1, LIB_STAIRS.gap + LIB_STAIRS.width);
  local.push(box(xL - xB + 0.3, DECK, T1 - T0, (xB - 0.3 + xL) / 2, LEVEL - DECK / 2, GATE.t, PINK_DARK));
  local.push(box(xL - xB + 0.3, 0.04, T1 - T0 - 2 * PT, (xB - 0.3 + xL) / 2, LEVEL + 0.02, GATE.t, TREAD));
  for (const [z, x0] of [[T0 + PT / 2, xCut], [T1 - PT / 2, xB]]) {
    local.push(box(xL - x0, PH, PT, (x0 + xL) / 2, LEVEL + PH / 2, z, PINK));
    local.push(box(xL - x0, 0.06, 0.08, (x0 + xL) / 2, LEVEL + PH + 0.06, z, STEEL));
  }
  // V-shaped supports (photos): two legs from one foot up to the deck's edges
  const legs = [xB + (xL - xB) * 0.32, xB + (xL - xB) * 0.7];
  const spread = BRIDGE.half - 0.35, hy = LEVEL - DECK;
  for (const x of legs) {
    const len = Math.hypot(hy, spread), ang = Math.atan2(spread, hy);
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.45, len, 0.38);
      g.rotateX(side * ang);
      g.translate(x, hy / 2, GATE.t + (side * spread) / 2);
      local.push(colorize(g, PINK));
    }
    local.push(box(0.7, 0.3, 0.7, x, 0.15, GATE.t, PINK_DARK)); // foot
    local.push(box(0.5, 0.35, T1 - T0 - 0.2, x, hy - 0.17, GATE.t, PINK_DARK)); // beam under the deck
    out.ranged.push({ polygon: [W(x - 0.35, GATE.t - 0.75), W(x + 0.35, GATE.t - 0.75), W(x + 0.35, GATE.t + 0.75), W(x - 0.35, GATE.t + 0.75)], minH: 0, h: hy - 0.3 });
  }
  out.ranged.push({ line: [W(xCut - 0.05, T0), W(xL, T0)], minH: LEVEL - 0.1, h: LEVEL + PH + RAIL });
  out.ranged.push({ line: [W(xB - 0.3, T1), W(xL, T1)], minH: LEVEL - 0.1, h: LEVEL + PH + RAIL });
  out.floors.push({ polygon: [W(xB - 0.4, T0), W(xL, T0), W(xL, T1), W(xB - 0.4, T1)], y: LEVEL, upper: true });
  out.avoid.push([W(xB, T0 - 1.5), W(xL + 0.5, T0 - 1.5), W(xL + 0.5, T1 + 1.5), W(xB, T1 + 1.5)]);

  // Landing deck, columns, parapets
  const LZ0 = LANDING.t0, LZ1 = LANDING.t1;
  const wc = RAMP_C.w;
  local.push(box(LANDING.depth, DECK, LZ1 + 0.05 - LZ0, xL / 2, LEVEL - DECK / 2, (LZ0 + LZ1 + 0.05) / 2, PINK_DARK));
  local.push(box(LANDING.depth - 0.02, 0.04, LZ1 + 0.05 - LZ0 - 0.1, xL / 2, LEVEL + 0.02, (LZ0 + LZ1 + 0.05) / 2, TREAD));
  for (const z of [LZ0 + 0.5, GATE.t, LZ1 - 0.45]) {
    local.push(cylinder(0.3, 0.3, LEVEL - DECK, xL + 0.45, (LEVEL - DECK) / 2, z, PINK, 14));
    out.ranged.push({ polygon: circle(...W(xL + 0.45, z), 0.36, 8), minH: 0, h: LEVEL - DECK - 0.3 });
  }
  const parapet = (p, q) => {
    local.push(wallBox(p, q, PT, LEVEL, LEVEL + PH, PINK));
    local.push(wallBox(p, q, 0.08, LEVEL + PH, LEVEL + PH + 0.06, STEEL));
    out.ranged.push({ line: [W(...p), W(...q)], minH: LEVEL - 0.1, h: LEVEL + PH + RAIL });
  };
  const xe = xL + PT / 2;
  parapet([xe, LZ0], [xe, T0]);
  parapet([xe, T1], [xe, LZ1]);
  // North end: open from the wall to the tower's core line (the ramp tower's flat top comes
  // in there); the tower's own top wall covers the next 0.6 m; a parapet from there out.
  parapet([-(wc + RAMP.b), LZ0 + PT / 2], [xL, LZ0 + PT / 2]);
  // South end: closed now (the spiral used to come in there)
  parapet([0, LZ1 + 0.05 - PT / 2], [xL, LZ1 + 0.05 - PT / 2]);
  out.floors.push({ polygon: [W(xL, LZ0), W(0.05, LZ0), W(0.05, LZ1 + 0.05), W(xL, LZ1 + 0.05)], y: LEVEL, upper: true });
  // Threshold through the wall into the hall
  out.floors.push({ polygon: [W(-0.05, GATE.t - GATE.half), W(0.9, GATE.t - GATE.half), W(0.9, GATE.t + GATE.half), W(-0.05, GATE.t + GATE.half)], y: LEVEL, upper: true });
  out.avoid.push([W(xL - 1, LZ0 - 1), W(0, LZ0 - 1), W(0, LZ1 + 1), W(xL - 1, LZ1 + 1)]);

  // Door: granite frame on the wall face, two open wooden leaves, a step-over sill
  const G0 = GATE.t - GATE.half, G1 = GATE.t + GATE.half, GT = GATE.top;
  local.push(box(0.16, GT + 0.45 - LEVEL, 0.45, -0.06, (LEVEL + GT + 0.45) / 2, G0 - 0.225, GRANITE));
  local.push(box(0.16, GT + 0.45 - LEVEL, 0.45, -0.06, (LEVEL + GT + 0.45) / 2, G1 + 0.225, GRANITE));
  local.push(box(0.16, 0.45, G1 - G0 + 0.9, -0.06, GT + 0.225, GATE.t, GRANITE));
  local.push(box(0.9, 0.04, G1 - G0, 0.4, LEVEL + 0.02, GATE.t, 0x8a6a55)); // sill inside the opening
  // Leaves open into the hall, against the opening's sides
  const leafW = GATE.half, leafH = GT - LEVEL - 0.1;
  local.push(box(leafW, leafH, 0.07, 0.55 + leafW / 2, LEVEL + leafH / 2, G0 + 0.05, WOOD));
  local.push(box(leafW, leafH, 0.07, 0.55 + leafW / 2, LEVEL + leafH / 2, G1 - 0.05, WOOD));
  for (const z of [G0 + 0.09, G1 - 0.09]) local.push(box(0.05, 0.3, 0.05, 0.55 + leafW - 0.2, LEVEL + 1.1, z, 0xc9a54a)); // handles
  out.ranged.push({ line: [W(0.5, G0 + 0.05), W(0.55 + leafW, G0 + 0.05)], minH: LEVEL - 0.1, h: GT });
  out.ranged.push({ line: [W(0.5, G1 - 0.05), W(0.55 + leafW, G1 - 0.05)], minH: LEVEL - 0.1, h: GT });
  // "DOGRA HALL" board over the door, outside (and the same inside, over the door)
  const tex = signTexture('DOGRA HALL', null, { width: 1024, height: 170 });
  const bw = 4.6, bh = 0.76, by = GT + 0.45 + 0.08 + bh / 2;
  scene.add(signMesh(tex, [signPlane(bw, bh, -0.17, by, GATE.t, -Math.PI / 2), signPlane(bw - 1.2, 0.48, 0.56, GT + 0.27, GATE.t, Math.PI / 2)], fr.matrix, 'Dogra Hall door board'));
  local.push(box(0.05, bh + 0.1, bw + 0.1, -0.14, by, GATE.t, 0x16325c)); // board backing

  buildRampTower(local, out, W);

  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(fr.matrix);
  parts.push(geo);
}

// ---------- Ramp tower ----------
// Built in the wall frame's local coordinates (x = -w, z = t); W(x, z) -> world.
function buildRampTower(local, out, W) {
  const { t: tc, w: wc } = RAMP_C;
  const A = RAMP.a, Bc = RAMP.b, RW = RAMP.width, RO = RAMP_OUT;
  const UNDER = 0.32; // ramp slab thickness
  const L2 = RAMP_LOOP * 2;
  const P6 = RAMP_LOOP + rampPieceStart(6); // the flat top's wall starts here (after the exit)
  const T = (s, r, y) => {
    const { p } = rampPoint(s, r);
    return [-p[1], y, p[0]];
  };
  const nrm = (s) => {
    const { n } = rampPoint(s, 0);
    return [-n[1], 0, n[0]];
  };
  // Sample points along s: every `ds` plus every piece boundary and the given breaks
  const samples = (s0, s1, ds, breaks = []) => {
    const set = new Set([s0, s1]);
    for (let s = s0; s < s1; s += ds) set.add(+s.toFixed(4));
    for (let k = 0; k * RAMP_LOOP <= s1; k++) for (let i = 0; i < 8; i++) {
      const b = k * RAMP_LOOP + rampPieceStart(i);
      if (b > s0 && b < s1) set.add(b);
    }
    for (const b of breaks) if (b > s0 && b < s1) set.add(b);
    return [...set].sort((p, q) => p - q);
  };
  const sh = sheet();
  // Ramp: top and underside, from the foot to the end of the inner side one loop up
  const rs = samples(0, RAMP_END, 0.3, [RAMP_END - RAMP.flat]);
  for (let i = 0; i < rs.length - 1; i++) {
    const p = rs[i], q = rs[i + 1];
    const h0 = rampHeight(p), h1 = rampHeight(q);
    face(sh, [T(p, 0, h0), T(p, RW, h0), T(q, RW, h1), T(q, 0, h1)], [0, 1, 0], i % 2 ? 0xbfae95 : 0xc4b39a);
    if (h0 > 0.05) face(sh, [T(p, 0, h0 - UNDER), T(p, RW, h0 - UNDER), T(q, RW, h1 - UNDER), T(q, 0, h1 - UNDER)], [0, -1, 0], CONCRETE_DARK);
  }
  // Flat top over the south end (pieces 6 and 7 one loop up) ...
  const ts = samples(P6, L2, 0.3);
  for (let i = 0; i < ts.length - 1; i++) {
    const p = ts[i], q = ts[i + 1];
    face(sh, [T(p, 0, LEVEL), T(p, RO, LEVEL), T(q, RO, LEVEL), T(q, 0, LEVEL)], [0, 1, 0], 0xc4b39a);
    face(sh, [T(p, 0, LEVEL - UNDER), T(p, RO, LEVEL - UNDER), T(q, RO, LEVEL - UNDER), T(q, 0, LEVEL - UNDER)], [0, -1, 0], CONCRETE_DARK);
  }
  // ... and the square deck where the inner side runs straight on to the landing (exit)
  const ex0 = tc + A, ex1 = LANDING.t0 + 0.02, ew0 = RAMP.gap, ew1 = wc - Bc;
  local.push(box(ew1 - ew0, UNDER, ex1 - ex0, -(ew0 + ew1) / 2, LEVEL - UNDER / 2, (ex0 + ex1) / 2, 0xbfae95));
  local.push(box(ew1 - ew0, 0.03, ex1 - ex0, -(ew0 + ew1) / 2, LEVEL + 0.015, (ex0 + ex1) / 2, 0xc4b39a));

  // Outer wall: solid to the ground on the first loop (open at the foot), then a band that
  // rises with the ramp, then the flat top's wall; open at the exit.
  const PHT = PH; // wall top above the ramp
  const wallSpan = (s) => {
    if (s < RAMP.entry) return null;
    if (s < RAMP_LOOP) return [0, rampHeight(s) + PHT];
    if (s <= RAMP_END) return [rampHeight(s) - UNDER, rampHeight(s) + PHT];
    if (s < P6) return null;
    return [LEVEL - UNDER, LEVEL + PHT];
  };
  const ws = samples(0, L2, 0.3, [RAMP.entry, RAMP_LOOP, RAMP_END, P6, RAMP_END - RAMP.flat]);
  let prev = null;
  for (let i = 0; i < ws.length - 1; i++) {
    const p = ws[i], q = ws[i + 1], m = (p + q) / 2;
    const span = wallSpan(m);
    if (!span) { prev = null; continue; }
    const sp = wallSpan(Math.min(p + 1e-4, m)), sq = wallSpan(Math.max(q - 1e-4, m));
    const [b0, t0] = sp, [b1, t1] = sq;
    const n0 = nrm(m), ni = [-n0[0], 0, -n0[2]];
    face(sh, [T(p, RO, b0), T(q, RO, b1), T(q, RO, t1), T(p, RO, t0)], n0, CONCRETE);
    face(sh, [T(p, RW, b0), T(q, RW, b1), T(q, RW, t1), T(p, RW, t0)], ni, 0xd6c09c);
    face(sh, [T(p, RW, t0), T(p, RO, t0), T(q, RO, t1), T(q, RW, t1)], [0, 1, 0], 0xdcc7a4);
    if (b0 > 0.05) face(sh, [T(p, RW, b0), T(p, RO, b0), T(q, RO, b1), T(q, RW, b1)], [0, -1, 0], CONCRETE_DARK);
    // End faces where the wall starts or stops
    const endFace = (s, b, t) => {
      const d = rampPoint(s, 0).p, d2 = rampPoint(s + 0.01, 0).p;
      const tn = [-(d2[1] - d[1]), 0, d2[0] - d[0]];
      face(sh, [T(s, RW, b), T(s, RO, b), T(s, RO, t), T(s, RW, t)], tn, CONCRETE);
      face(sh, [T(s, RW, b), T(s, RO, b), T(s, RO, t), T(s, RW, t)], tn.map((c) => -c), CONCRETE);
    };
    if (!prev) endFace(p, b0, t0);
    const next = i + 2 < ws.length ? wallSpan((ws[i + 1] + ws[i + 2]) / 2) : null;
    if (!next || Math.abs(next[0] - b1) > 0.5) endFace(q, b1, t1);
    prev = span;
    // Collision piece at the wall's middle
    const rc = RW + RAMP.wall / 2;
    const a = T(p, rc, 0), b = T(q, rc, 0);
    out.ranged.push({ line: [W(a[0], a[2]), W(b[0], b[2])], minH: b0 < 0.05 ? 0 : Math.min(b0, b1) - 0.15, h: Math.max(t0, t1) + RAIL });
  }
  // Core: the long wall the ramp winds round, up past the top
  const coreH = LEVEL + PH + 0.15;
  local.push(box(2 * Bc, coreH, 2 * A, -wc, coreH / 2, tc, 0xc2aa86));
  local.push(box(2 * Bc + 0.12, 0.12, 2 * A + 0.12, -wc, coreH + 0.06, tc, 0xd2bc98));
  out.ranged.push({ polygon: [W(-(wc - Bc), tc - A), W(-(wc + Bc), tc - A), W(-(wc + Bc), tc + A), W(-(wc - Bc), tc + A)], minH: 0, h: coreH + 0.4 });
  // Wall under the ramp's foot (nobody walks in under the turn above it), and the end wall of
  // the flat top over the foot (the ramp is one loop lower there)
  const radial = (s, y0, y1) => {
    const d = rampPoint(s, 0).p, d2 = rampPoint(s + 0.01, 0).p;
    const tn = [-(d2[1] - d[1]), 0, d2[0] - d[0]];
    for (const k of [1, -1]) face(sh, [T(s, 0, y0), T(s, RO, y0), T(s, RO, y1), T(s, 0, y1)], tn.map((c) => c * k), CONCRETE);
  };
  const hUnder = rampHeight(RAMP_LOOP) - UNDER;
  radial(0, 0, hUnder);
  radial(L2 - 1e-3, LEVEL - UNDER, LEVEL + PHT);
  const f0 = T(0, 0, 0), f1 = T(0, RO, 0), g0 = T(L2 - 1e-3, 0, 0), g1 = T(L2 - 1e-3, RO, 0);
  out.ranged.push({ line: [W(f0[0], f0[2]), W(f1[0], f1[2])], minH: 0, h: hUnder });
  out.ranged.push({ line: [W(g0[0], g0[2]), W(g1[0], g1[2])], minH: LEVEL - 0.5, h: LEVEL + PHT + RAIL });
  local.push(sheetGeometry(sh));

  // Floor: the turn nearest the player's height (rampFloor); the outline at the wall's outer
  // face, with the exit corner squared off to the landing.
  const poly = [];
  for (let i = 0; i < 8; i++) {
    if (i === 5) {
      poly.push([tc + A, RAMP.gap], [LANDING.t0 + 0.05, RAMP.gap], [LANDING.t0 + 0.05, wc - Bc]);
      continue;
    }
    const steps = i % 2 ? 8 : 1;
    for (let k = 0; k < steps; k++) poly.push(rampPoint(rampPieceStart(i) + (rampPieceLen(i) * k) / steps, RO).p);
  }
  out.floors.push({
    polygon: poly.map(([t, w]) => W(-w, t)),
    at: (x, z, y) => {
      const [t, w] = wallLocal([x, z]);
      return rampFloor(t, w, y);
    },
  });
  out.avoid.push(rampOutline(RO + 1.5, 4).map(([t, w]) => W(-w, t)));
}

// ---------- Main ----------
export function createDograRoute(scene) {
  const out = { ranged: [], floors: [], avoid: [] };
  const lay = routeLayout();
  const parts = [];
  buildLibStairs(lay.stairs, parts, out);
  buildNearWall(lay, parts, out, scene);
  const geo = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, glowing());
  mesh.name = 'dogra-route';
  scene.add(mesh);
  console.log(`Dogra route: bridge ${(lay.bridgeEnd - LANDING.depth).toFixed(1)} m, ramp ${RAMP_END.toFixed(1)} m, ${out.ranged.length} ranged walls, ${out.floors.length} floors`);
  return out;
}
