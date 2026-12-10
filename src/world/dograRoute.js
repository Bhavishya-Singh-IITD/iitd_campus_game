// The way up to Dogra Hall (owner, 11 Dec): see dograLayout.js for where everything goes.
// This file builds it in 3D, in the style of the owner's photos:
// - Central Library's stairs: two straight flights with a landing between, up its north
//   face to the roof; grey stone treads, a solid pink side wall that is also the parapet;
// - the library roof: a low sandstone parapet round the edge (open at the stairs and the
//   bridge) and two cooling towers (photo from the library ramp);
// - the bridge: open, pink parapets with a steel rail, on pink V-shaped supports;
// - the landing in front of Dogra Hall's upper door, on round columns, pink parapets;
// - the door: a granite frame, two open wooden leaves and a "DOGRA HALL" board over it;
// - the spiral stairs: a concrete ramp winding 1.75 turns round a central column inside a
//   solid curved wall that rises with it, against the front block's wall (no gap), like the
//   rounded concrete spiral in the photo.
// Returns ranged (walls that block only at their own heights), floors (heights for the
// player) and avoid (keep trees off). Sizes are guesses from photos (TODO owner).
//
// Local frames: the wall frame has x = -w (into the hall), z = t (along the wall), y up;
// the stairs frame has x = l (along the library's north face, west), z = m (out, north).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cylinder, signPlane, signMesh, signTexture } from './shapes.js';
import {
  LEVEL, LIBRARY_ID, WALL, GATE, LANDING, BRIDGE, SPIRAL, STAIRS, U, N,
  routeLayout, stairHeight, stairEnds, SPIRAL_EXIT, spiralHeight,
} from './dograLayout.js';

const PINK = 0xd8a091; // pink sandstone of the library's stairs and the bridge (photos)
const PINK_DARK = 0xc48a7b;
const TREAD = 0xb9b3a9; // grey stone steps
const STEEL = 0xc9cdd1;
const CONCRETE = 0xcdb48f; // the spiral's sandy concrete (photo)
const CONCRETE_DARK = 0xa48d72; // undersides
const SANDSTONE = 0xc9a07e; // library roof parapet
const GRANITE = 0x6e4a3e;
const WOOD = 0x6b4328;
const RAIL = 0.6; // m added on top of every railing collider, so a jump can't clear it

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

// A shape in the (x, y) plane, made solid from z0 to z1.
function slab(points, z0, z1, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  const ng = g.index ? g.toNonIndexed() : g;
  if (ng !== g) g.dispose();
  ng.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const cols = new Float32Array(ng.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i);
  ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return ng;
}

// Box between two points in the x-z plane (local), w wide, from y0 to y1.
function wallBox(p, q, w, y0, y1, color) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return box(len, y1 - y0, w, (p[0] + q[0]) / 2, (y0 + y1) / 2, (p[1] + q[1]) / 2, color, -Math.atan2(q[1] - p[1], q[0] - p[0]));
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

// ---------- Library stairs and roof ----------
function buildStairs(lay, parts, out) {
  const fr = frame(lay.ne, lay.v); // x = l, z: the frame's +z must be lay.m (out of the library)
  const { l0, l1, l2, l3, l4 } = stairEnds();
  const { width: W, rise, tread, steps } = STAIRS;
  // z axis of this frame = (sin, cos) of theta; check it points out, otherwise mirror m
  const zw = fr.toWorld([0, 1]);
  const sign = (zw[0] - lay.ne[0]) * lay.m[0] + (zw[1] - lay.ne[1]) * lay.m[1] > 0 ? 1 : -1;
  const Z = (m) => m * sign;
  const local = [];
  const flight = (from, base) => {
    for (let k = 0; k < steps; k++) {
      const a = from + k * tread, h = base + rise * (k + 1);
      local.push(box(tread, h - 0.05, W - 0.18, a + tread / 2, (h - 0.05) / 2, Z((W - 0.18) / 2), PINK_DARK));
      local.push(box(tread + 0.03, 0.05, W - 0.18, a + tread / 2 - 0.015, h - 0.025, Z((W - 0.18) / 2), TREAD));
    }
  };
  flight(l0, 0);
  flight(l2, rise * steps);
  const landingBox = (a0, a1, h) => {
    local.push(box(a1 - a0, h - 0.05, W - 0.18, (a0 + a1) / 2, (h - 0.05) / 2, Z((W - 0.18) / 2), PINK_DARK));
    local.push(box(a1 - a0, 0.05, W - 0.18, (a0 + a1) / 2, h - 0.025, Z((W - 0.18) / 2), TREAD));
  };
  landingBox(l1, l2, rise * steps);
  landingBox(l3, l4 - 0.18, LEVEL);
  // Outer side wall = parapet: from the ground to 1 m over the steps (sloped along the flights)
  const top = 1.0;
  const side = [[l0, 0], [l4, 0], [l4, LEVEL + top], [l3, LEVEL + top], [l2, rise * steps + top], [l1, rise * steps + top], [l0, top]];
  const z0 = Math.min(Z(W - 0.18), Z(W)), z1 = Math.max(Z(W - 0.18), Z(W));
  local.push(slab(side, z0, z1, PINK));
  // End wall at the top
  local.push(box(0.18, LEVEL + top, W, l4 - 0.09, (LEVEL + top) / 2, Z(W / 2), PINK));
  // Steel handrail on the side wall's top
  const rail = [[l0, top + 0.05], [l1, rise * steps + top + 0.05], [l2, rise * steps + top + 0.05], [l3, LEVEL + top + 0.05], [l4, LEVEL + top + 0.05]];
  for (let i = 0; i < rail.length - 1; i++) {
    const [a0, y0] = rail[i], [a1, y1] = rail[i + 1];
    const len = Math.hypot(a1 - a0, y1 - y0);
    const g = new THREE.CylinderGeometry(0.035, 0.035, len, 8);
    g.rotateZ(-Math.PI / 2 + Math.atan2(y1 - y0, a1 - a0));
    g.translate((a0 + a1) / 2, (y0 + y1) / 2, Z(W - 0.09));
    const ng = g.toNonIndexed();
    g.dispose();
    ng.deleteAttribute('uv');
    const c = new THREE.Color(STEEL), cols = new Float32Array(ng.attributes.position.count * 3);
    for (let j = 0; j < cols.length; j += 3) cols.set([c.r, c.g, c.b], j);
    ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    local.push(ng);
  }
  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(fr.matrix);
  parts.push(geo);

  // Collision: the side wall in 1.5 m pieces as tall as the steps there (+ parapet), the top
  // end wall; the bottom stays open. Floor: the step heights.
  const P = (l, m) => lay.stairPoint(l, m);
  for (let a = l0; a < l4 - 1e-6; a += 1.5) {
    const b = Math.min(l4, a + 1.5);
    out.ranged.push({ line: [P(a, W - 0.09), P(b, W - 0.09)], minH: 0, h: stairHeight(b) + top + RAIL });
  }
  out.ranged.push({ line: [P(l4 - 0.09, 0), P(l4 - 0.09, W)], minH: 0, h: LEVEL + top + RAIL });
  const v = lay.v;
  out.floors.push({
    polygon: [P(l0, 0), P(l4, 0), P(l4, W), P(l0, W)],
    at: (x, z) => stairHeight((x - lay.ne[0]) * v[0] + (z - lay.ne[1]) * v[1]),
  });
  out.avoid.push([P(l0 - 1.5, -0.5), P(l4 + 1, -0.5), P(l4 + 1, W + 1), P(l0 - 1.5, W + 1)]);
  return { gap: [l3 + 0.1, l4 - 0.2] };
}

// Parapet round the library roof, open where the stairs and the bridge come in.
function buildRoof(lay, library, parts, out, stairGap) {
  const ring = library.polygon;
  const inside = (x, z) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, zi] = ring[i], [xj, zj] = ring[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const inBridge = ([x, z]) => {
    const dx = x - WALL.from[0], dz = z - WALL.from[1];
    const t = dx * U[0] + dz * U[1];
    return Math.abs(t - GATE.t) < BRIDGE.half - 0.05;
  };
  const inStairs = ([x, z]) => {
    const l = (x - lay.ne[0]) * lay.v[0] + (z - lay.ne[1]) * lay.v[1];
    const m = (x - lay.ne[0]) * lay.m[0] + (z - lay.ne[1]) * lay.m[1];
    return Math.abs(m) < 0.3 && l > stairGap[0] && l < stairGap[1];
  };
  const H = 1.0, T = 0.25;
  const y0 = LEVEL;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    let nx = -uz, nz = ux; // towards the inside
    if (!inside(a[0] + ux * len * 0.5 + nx * 0.5, a[1] + uz * len * 0.5 + nz * 0.5)) { nx = -nx; nz = -nz; }
    const step = 0.1, n = Math.max(1, Math.round(len / step));
    let run = null;
    const flush = (end) => {
      if (run == null) return;
      const p = [a[0] + ux * run, a[1] + uz * run], q = [a[0] + ux * end, a[1] + uz * end];
      if (end - run > 0.2) {
        const off = (pt) => [pt[0] + nx * T / 2, pt[1] + nz * T / 2];
        parts.push(wallBox(off(p), off(q), T, y0, y0 + H, SANDSTONE));
        parts.push(wallBox(off(p), off(q), T + 0.08, y0 + H, y0 + H + 0.06, 0xd9b896)); // coping
        out.ranged.push({ line: [p, q], minH: y0 - 0.1, h: y0 + H + RAIL });
      }
      run = null;
    };
    for (let k = 0; k < n; k++) {
      const s = ((k + 0.5) / n) * len;
      const pt = [a[0] + ux * s, a[1] + uz * s];
      const open = (inBridge(pt) && Math.abs((pt[0] - WALL.from[0]) * N[0] + (pt[1] - WALL.from[1]) * N[1]) > LANDING.depth) || inStairs(pt);
      if (open) flush((k / n) * len);
      else if (run == null) run = (k / n) * len;
    }
    flush(len);
  }
  // Roof floor (upper: the ground under it is the library itself, but keep the rule)
  out.floors.push({ polygon: ring, y: LEVEL, upper: true });

  // Two cooling towers near the west end (photo from the library ramp)
  for (const [l, m] of [[30, -9], [36.5, -9]]) {
    const [x, z] = lay.stairPoint(l, m);
    if (!inside(x, z)) continue;
    parts.push(cylinder(1.7, 1.9, 2.6, x, LEVEL + 1.3, z, 0x8f9a8c, 16));
    parts.push(cylinder(1.75, 1.75, 0.25, x, LEVEL + 2.7, z, 0x6f7a6c, 16));
    parts.push(cylinder(1.2, 1.4, 1.0, x, LEVEL + 3.3, z, 0x9aa596, 16));
    parts.push(cylinder(0.9, 0.9, 0.1, x, LEVEL + 3.85, z, 0x3a3f3a, 16));
    for (const [ox, oz] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) parts.push(box(0.12, 0.6, 0.12, x + ox, LEVEL + 0.3, z + oz, 0x555a55));
    out.ranged.push({ polygon: circle(x, z, 2.0, 10), minH: LEVEL - 0.2, h: LEVEL + 4 });
  }
}

// ---------- Near Dogra Hall's wall: bridge, landing, door, spiral ----------
function buildNearWall(lay, parts, out, scene) {
  // Wall frame: x = -w, z = t
  const fr = frame(WALL.from, [-N[0], -N[1]]);
  const local = [];
  const W = (x, z) => fr.toWorld([x, z]);
  const T0 = GATE.t - BRIDGE.half, T1 = GATE.t + BRIDGE.half;
  const xB = -lay.bridgeEnd, xL = -LANDING.depth; // bridge from xB to xL; landing from xL to 0
  const DECK = 0.55, PH = 1.05, PT = 0.16; // deck thickness, parapet height and thickness

  // Bridge deck and parapets
  local.push(box(xL - xB + 0.3, DECK, T1 - T0, (xB - 0.3 + xL) / 2, LEVEL - DECK / 2, GATE.t, PINK_DARK));
  local.push(box(xL - xB + 0.3, 0.04, T1 - T0 - 2 * PT, (xB - 0.3 + xL) / 2, LEVEL + 0.02, GATE.t, TREAD));
  for (const z of [T0 + PT / 2, T1 - PT / 2]) {
    local.push(box(xL - xB, PH, PT, (xB + xL) / 2, LEVEL + PH / 2, z, PINK));
    local.push(box(xL - xB, 0.06, 0.08, (xB + xL) / 2, LEVEL + PH + 0.06, z, STEEL));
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
      const ng = g.toNonIndexed();
      g.dispose();
      ng.deleteAttribute('uv');
      const c = new THREE.Color(PINK), cols = new Float32Array(ng.attributes.position.count * 3);
      for (let j = 0; j < cols.length; j += 3) cols.set([c.r, c.g, c.b], j);
      ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      local.push(ng);
    }
    local.push(box(0.7, 0.3, 0.7, x, 0.15, GATE.t, PINK_DARK)); // foot
    local.push(box(0.5, 0.35, T1 - T0 - 0.2, x, hy - 0.17, GATE.t, PINK_DARK)); // beam under the deck
    out.ranged.push({ polygon: [W(x - 0.35, GATE.t - 0.75), W(x + 0.35, GATE.t - 0.75), W(x + 0.35, GATE.t + 0.75), W(x - 0.35, GATE.t + 0.75)], minH: 0, h: hy - 0.3 });
  }
  for (const z of [T0, T1]) out.ranged.push({ line: [W(xB - 0.3, z), W(xL, z)], minH: LEVEL - 0.1, h: LEVEL + PH + RAIL });
  out.floors.push({ polygon: [W(xB - 0.4, T0), W(xL, T0), W(xL, T1), W(xB - 0.4, T1)], y: LEVEL, upper: true });
  out.avoid.push([W(xB, T0 - 1.5), W(xL + 0.5, T0 - 1.5), W(xL + 0.5, T1 + 1.5), W(xB, T1 + 1.5)]);

  // Spiral exit gap on its round wall, and where that leaves the landing's south end open
  const { t: tc, w: wc } = lay.spiralLocal;
  const xc = -wc, zc = tc, R = SPIRAL.r;
  const dirL = (psi) => [-Math.cos(psi), Math.sin(psi)]; // local direction at angle psi (see dograLayout.js)
  const gapA = dirL(SPIRAL_EXIT - 0.35), gapB = dirL(SPIRAL_EXIT + 0.35);
  const gx = [xc + gapA[0] * R, xc + gapB[0] * R].sort((a, b) => a - b); // x range of the exit gap

  // Landing deck, columns, parapets
  const LZ0 = LANDING.t0, LZ1 = LANDING.t1;
  local.push(box(LANDING.depth, DECK, LZ1 + 0.25 - LZ0, xL / 2, LEVEL - DECK / 2, (LZ0 + LZ1 + 0.25) / 2, PINK_DARK));
  local.push(box(LANDING.depth - 0.02, 0.04, LZ1 + 0.25 - LZ0 - 0.1, xL / 2, LEVEL + 0.02, (LZ0 + LZ1 + 0.25) / 2, TREAD));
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
  parapet([0, LZ0 + PT / 2], [xL, LZ0 + PT / 2]);
  // South end: closed except where the spiral's exit opens onto it
  if (gx[1] < -0.3) parapet([gx[1] + 0.05, LZ1 + 0.05], [0, LZ1 + 0.05]);
  if (gx[0] > xL + 0.15) parapet([xL, LZ1 + 0.05], [gx[0] - 0.05, LZ1 + 0.05]);
  out.floors.push({ polygon: [W(xL, LZ0), W(0.05, LZ0), W(0.05, LZ1 + 0.3), W(xL, LZ1 + 0.3)], y: LEVEL, upper: true });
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

  // ----- Spiral stairs -----
  const sh = sheet();
  const rIn = SPIRAL.column, rW = R - SPIRAL.wall;
  const psiMax = SPIRAL_EXIT + 0.45;
  const at = (r, psi, y) => { const d = dirL(psi); return [xc + d[0] * r, y, zc + d[1] * r]; };
  const STEP = 0.07;
  const n = Math.ceil(psiMax / STEP);
  const UNDER = 0.32;
  for (let i = 0; i < n; i++) {
    const p0 = i * STEP, p1 = Math.min(psiMax, (i + 1) * STEP);
    const h0 = spiralHeight(p0), h1 = spiralHeight(p1);
    // Ramp: top, underside
    face(sh, [at(rIn, p0, h0), at(rW, p0, h0), at(rW, p1, h1), at(rIn, p1, h1)], [0, 1, 0], i % 2 ? 0xbfae95 : 0xc4b39a);
    if (h0 > 0.05) face(sh, [at(rIn, p0, h0 - UNDER), at(rW, p0, h0 - UNDER), at(rW, p1, h1 - UNDER), at(rIn, p1, h1 - UNDER)], [0, -1, 0], CONCRETE_DARK);
    // Round wall: open at the entrance (first 0.75 rad) and at the exit; solid to the ground
    // on the first turn, a band round the ramp after that
    const pm = (p0 + p1) / 2;
    if (pm < 0.75 || Math.abs(pm - SPIRAL_EXIT) < 0.35) continue;
    const b0 = pm < Math.PI * 2 ? 0 : h0 - UNDER, b1 = pm < Math.PI * 2 ? 0 : h1 - UNDER;
    const t0 = h0 + PH, t1 = h1 + PH;
    const dm = dirL(pm);
    face(sh, [at(R, p0, b0), at(R, p1, b1), at(R, p1, t1), at(R, p0, t0)], [dm[0], 0, dm[1]], CONCRETE);
    face(sh, [at(rW, p0, b0), at(rW, p1, b1), at(rW, p1, t1), at(rW, p0, t0)], [-dm[0], 0, -dm[1]], 0xd6c09c);
    face(sh, [at(rW, p0, t0), at(R, p0, t0), at(R, p1, t1), at(rW, p1, t1)], [0, 1, 0], 0xdcc7a4);
    if (b0 > 0.05) face(sh, [at(rW, p0, b0), at(R, p0, b0), at(R, p1, b1), at(rW, p1, b1)], [0, -1, 0], CONCRETE_DARK);
  }
  // End faces of the wall at the gaps
  for (const psi of [0.75, SPIRAL_EXIT - 0.35, SPIRAL_EXIT + 0.35]) {
    const h = spiralHeight(psi), b = psi < Math.PI * 2 ? 0 : h - UNDER, d = dirL(psi);
    const tn = [d[1], 0, -d[0]];
    face(sh, [at(rW, psi, b), at(R, psi, b), at(R, psi, h + PH), at(rW, psi, h + PH)], tn, CONCRETE);
    face(sh, [at(rW, psi, b), at(R, psi, b), at(R, psi, h + PH), at(rW, psi, h + PH)], tn.map((c) => -c), CONCRETE);
  }
  // Wall under the ramp's start (so nobody walks in under the higher turn) and the end wall at the top
  const radial = (psi, y0, y1, color) => {
    const d = dirL(psi), tn = [d[1], 0, -d[0]];
    for (const s of [1, -1]) face(sh, [at(rIn, psi, y0), at(R, psi, y0), at(R, psi, y1), at(rIn, psi, y1)], tn.map((c) => c * s), color);
  };
  const hUnder = spiralHeight(Math.PI * 2) - UNDER;
  radial(0, 0, hUnder, CONCRETE);
  radial(psiMax, LEVEL - UNDER, LEVEL + PH, CONCRETE);
  local.push(sheetGeometry(sh));
  local.push(cylinder(rIn, rIn, LEVEL + 1.3, xc, (LEVEL + 1.3) / 2, zc, 0xc2aa86, 20)); // central column
  local.push(cylinder(rIn + 0.1, rIn + 0.1, 0.15, xc, LEVEL + 1.35, zc, 0xd2bc98, 20));

  // Spiral collision: column, round wall in pieces (each at its own height), the two radial walls
  out.ranged.push({ polygon: circle(...W(xc, zc), rIn, 12), minH: 0, h: LEVEL + 1.6 });
  const Rc = R - SPIRAL.wall / 2;
  const cs = 0.13;
  for (let p = 0.75; p < psiMax - 1e-6; p += cs) {
    const q = Math.min(psiMax, p + cs), pm = (p + q) / 2;
    if (Math.abs(pm - SPIRAL_EXIT) < 0.35) continue;
    const h = spiralHeight(pm);
    const a = dirL(p), b = dirL(q);
    out.ranged.push({
      line: [W(xc + a[0] * Rc, zc + a[1] * Rc), W(xc + b[0] * Rc, zc + b[1] * Rc)],
      minH: pm < Math.PI * 2 ? 0 : h - 0.45,
      h: h + PH + RAIL,
    });
  }
  const d0 = dirL(0), dT = dirL(psiMax);
  out.ranged.push({ line: [W(xc + d0[0] * rIn, zc + d0[1] * rIn), W(xc + d0[0] * R, zc + d0[1] * R)], minH: 0, h: hUnder });
  out.ranged.push({ line: [W(xc + dT[0] * rIn, zc + dT[1] * rIn), W(xc + dT[0] * R, zc + dT[1] * R)], minH: spiralHeight(psiMax - Math.PI * 2) + 1.9, h: LEVEL + PH + RAIL });
  // Floor: the turn nearest to the player's height
  out.floors.push({
    polygon: circle(...W(xc, zc), R, 28),
    at: (x, z, y) => {
      const [lx, lz] = fr.toLocal([x, z]);
      let psi = Math.atan2(lz - zc, -(lx - xc));
      if (psi < 0) psi += Math.PI * 2;
      let best = spiralHeight(psi);
      if (psi + Math.PI * 2 <= psiMax) {
        const up = spiralHeight(psi + Math.PI * 2);
        if (Math.abs(up - y) < Math.abs(best - y)) best = up;
      }
      return best;
    },
  });
  out.avoid.push(circle(...W(xc, zc), R + 1.5, 16));

  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(fr.matrix);
  parts.push(geo);
}

// ---------- Main ----------
export function createDograRoute(scene, data) {
  const out = { ranged: [], floors: [], avoid: [] };
  const library = data.buildings.find((b) => b.id === LIBRARY_ID);
  if (!library) {
    console.warn('Dogra route: Central Library not found');
    return out;
  }
  const lay = routeLayout(library);
  const parts = [];
  const stairs = buildStairs(lay, parts, out);
  buildRoof(lay, library, parts, out, stairs.gap);
  buildNearWall(lay, parts, out, scene);
  const geo = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, glowing());
  mesh.name = 'dogra-route';
  scene.add(mesh);
  console.log(`Dogra route: bridge ${(lay.bridgeEnd - LANDING.depth).toFixed(1)} m, ${out.ranged.length} ranged walls, ${out.floors.length} floors`);
  return out;
}

