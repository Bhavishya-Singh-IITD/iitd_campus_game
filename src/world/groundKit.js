// Shared pieces for the sports grounds (sportsGrounds.js and the ground files): coloured
// parts merged into one mesh, chain-link fences with gates and name boards, nets, flat
// surfaces with a texture painted on a canvas in the ground's own frame (grass stripes,
// lines, courts), and thin colliders.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { frameMatrix, signTexture, signPlane, signMesh } from './shapes.js';

// ---------- Coloured parts ----------
const partsMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
const UP = new THREE.Vector3(0, 1, 0);

function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

// A bucket of coloured parts in world coordinates (or in a local frame, moved by `matrix`
// when added). mesh() merges them into one mesh: one draw call.
export class Parts {
  constructor() {
    this.geos = [];
    this.matrix = null;
  }
  push(geo, color) {
    if (this.matrix) geo.applyMatrix4(this.matrix);
    this.geos.push(colored(geo, color));
  }
  // Work in a local frame from now on (null = world)
  frame(frame) {
    this.matrix = frame ? frameMatrix(frame.theta, frame.ox, frame.oz) : null;
    return this;
  }
  // Box w (x) x h (y) x d (z) centred at (x, y, z), turned by rotY
  box(w, h, d, x, y, z, color, rotY = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    this.push(g, color);
  }
  // Box along the ground from a to b ([x, z]), from height y0 to y1, t thick
  beam(a, b, y0, y1, t, color) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 1e-4) return;
    const g = new THREE.BoxGeometry(t, y1 - y0, l);
    g.rotateY(Math.atan2(dx, dz));
    g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
    this.push(g, color);
  }
  // Round rod between two 3D points
  rod(p, q, r, color, seg = 6) {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q);
    const d = b.clone().sub(a);
    const l = d.length();
    if (l < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, l, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    this.push(g, color);
  }
  // Upright cylinder from y0 to y1 at (x, z)
  post(x, z, y0, y1, r, color, seg = 8) {
    const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg);
    g.translate(x, (y0 + y1) / 2, z);
    this.push(g, color);
  }
  // Flat disc (a circle on the ground) at height y
  disc(x, z, y, r, color, seg = 24) {
    const g = new THREE.CircleGeometry(r, seg);
    g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    this.push(g, color);
  }
  // Any geometry, already placed
  geometry(g, color) {
    this.push(g, color);
  }
  // layer > 0: drawn over the painted surfaces like a paint layer (for flat things lying on them)
  mesh(name, layer = 0) {
    if (!this.geos.length) return null;
    const geo = mergeGeometries(this.geos, false);
    this.geos.forEach((g) => g.dispose());
    this.geos = [];
    const mat = layer ? new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 2 }) : partsMaterial;
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    return m;
  }
}

// ---------- See-through meshes: chain-link and nets ----------
function meshTexture(kind) {
  const N = 64;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.strokeStyle = '#ffffff';
  g.lineCap = 'square';
  if (kind === 'chain') {
    // One diamond per copy: two diagonal wires (drawn 3 x 3 so it tiles)
    g.lineWidth = 7;
    for (const o of [-N, 0, N]) {
      g.beginPath(); g.moveTo(o, 0); g.lineTo(o + N, N); g.stroke();
      g.beginPath(); g.moveTo(o + N, 0); g.lineTo(o, N); g.stroke();
    }
  } else {
    // Square net: one square per copy
    g.lineWidth = 6;
    g.strokeRect(0, 0, N, N);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
const CHAIN_TILE = 0.07; // m: one diamond
const NET_TILE = { goal: 0.12, tennis: 0.045, sports: 0.1 };
let chainTex = null, netTex = null;
const seeThrough = (map, extra) => new THREE.MeshLambertMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, ...extra });

// Quads of mesh (chain-link or net): u, v in metres / tile. Coloured per quad.
export class MeshQuads {
  constructor(kind) {
    this.kind = kind; // 'chain' | 'net'
    this.pos = []; this.nor = []; this.uv = []; this.col = [];
    this.tf = null;
  }
  // Points given in a local frame from now on (null = world)
  frame(frame) {
    this.tf = frame;
    return this;
  }
  // Upright quad from a to b ([x, z]) between heights y0 and y1, u starting at u0 (m)
  wall(a, b, y0, y1, color, tile = CHAIN_TILE, u0 = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [-(b[1] - a[1]) / (l || 1), 0, (b[0] - a[0]) / (l || 1)];
    this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, [u0 / tile, y0 / tile], [(u0 + l) / tile, y1 / tile], color);
    return l;
  }
  // Any quad p0 p1 p2 p3 (in order round it) with uv from uvA (p0) to uvB (p2)
  quad(p0, p1, p2, p3, n, uvA, uvB, color) {
    if (this.tf) {
      const tf = this.tf;
      const w = (p) => {
        const [x, z] = tf.toWorld([p[0], p[2]]);
        return [x, p[1], z];
      };
      [p0, p1, p2, p3] = [p0, p1, p2, p3].map(w);
      const [nx, nz] = tf.dirWorld([n[0], n[2]]);
      n = [nx, n[1], nz];
    }
    const c = new THREE.Color(color);
    const add = (p, u, v) => {
      this.pos.push(...p);
      this.nor.push(...n);
      this.uv.push(u, v);
      this.col.push(c.r, c.g, c.b);
    };
    const [u0, v0] = uvA, [u1, v1] = uvB;
    add(p0, u0, v0); add(p1, u1, v0); add(p2, u1, v1);
    add(p0, u0, v0); add(p2, u1, v1); add(p3, u0, v1);
  }
  // A net stretched over a 3D quad (corners in order), tile in m
  sheet(p0, p1, p2, p3, color, tile) {
    const w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const h = Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nl = Math.hypot(...n) || 1;
    this.quad(p0, p1, p2, p3, n.map((v) => v / nl), [0, 0], [w / tile, h / tile], color);
  }
  mesh(name) {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    let mat;
    if (this.kind === 'chain') mat = seeThrough((chainTex ||= meshTexture('chain')), { vertexColors: true });
    else mat = seeThrough((netTex ||= meshTexture('net')), { vertexColors: true });
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.renderOrder = 2; // after the ground's own see-through bits
    return m;
  }
}
export { NET_TILE };

// ---------- Fences ----------
// Styles: 'ground' (big grounds: a low plastered wall with chain-link above, 2.4 m),
// 'tennis' (3.6 m chain-link, dark green, windscreens behind the courts' ends),
// 'court' (3 m chain-link, galvanised grey).
export const FENCE_STYLES = {
  ground: { wall: 0.6, top: 2.4, post: 0x2f4a35, mesh: 0x3a4a3e, wallColor: 0xe0d2b4, coping: 0x9c9384, spacing: 3.0 },
  tennis: { wall: 0, top: 3.6, post: 0x22402c, mesh: 0x29452f, screen: 0x2b5638, spacing: 3.0 },
  court: { wall: 0, top: 3.0, post: 0x8d9497, mesh: 0x6f787a, spacing: 2.8 },
};
const BOARD = { bg: '#174a2a', fg: '#ffffff', border: '#e8d9a8' };

// Points along a polyline at most `step` apart (keeps every corner)
function subdivide(points, step) {
  const out = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

// Thin collider along a line from a to b (t thick)
export function lineCollider(a, b, t = 0.3) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  const nx = (-dz / l) * (t / 2), nz = (dx / l) * (t / 2);
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}
// Collider for a box w x d centred at (x, z) in a frame (local) -> world polygon
export function boxCollider(frame, x, z, w, d) {
  return [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]].map(frame ? frame.toWorld : (p) => p);
}

// Builds a fence (groundsLayout.js fenceOf) into parts, chain-link quads and boards.
// Returns { colliders, boards: [meshes] }.
export function buildFence(fence, parts, chain) {
  const st = FENCE_STYLES[fence.style] || FENCE_STYLES.ground;
  const colliders = [];
  const screenOn = (a, b) => {
    if (!st.screen || !fence.frame) return false;
    const [lx, lz] = fence.frame.toLocal(b).map((v, i) => v - fence.frame.toLocal(a)[i]);
    return Math.abs(lx) > Math.abs(lz) * 3; // a side running across the courts' ends
  };
  for (const run of fence.runs) {
    const pts = subdivide(run, st.spacing);
    let u = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (st.wall) {
        parts.beam(a, b, 0, st.wall, 0.24, st.wallColor);
        parts.beam(a, b, st.wall, st.wall + 0.06, 0.3, st.coping);
      }
      u += chain.wall(a, b, st.wall + 0.03, st.top - 0.04, st.mesh, CHAIN_TILE, u);
      parts.rod([a[0], st.top, a[1]], [b[0], st.top, b[1]], 0.025, st.post);
      if (!st.wall) parts.rod([a[0], 0.08, a[1]], [b[0], 0.08, b[1]], 0.018, st.post);
      if (st.top > 3) parts.rod([a[0], 2.4, a[1]], [b[0], 2.4, b[1]], 0.02, st.post);
      if (screenOn(a, b)) parts.beam(a, b, 0.05, 2.3, 0.025, st.screen);
    }
    for (const p of pts) parts.post(p[0], p[1], st.wall ? st.wall : 0, st.top + 0.06, 0.035, st.post);
    for (let i = 0; i < run.length - 1; i++) colliders.push(lineCollider(run[i], run[i + 1]));
  }
  const boards = [];
  for (const g of fence.gates) boards.push(...buildGate(g, st, parts, chain, colliders));
  return { colliders, boards };
}

// Gate: posts (or brick pillars with a board above for a main gate) and two open leaves.
function buildGate(g, st, parts, chain, colliders) {
  const { a, b, dir, out } = g;
  const inward = [-out[0], -out[1]];
  const out3 = [];
  if (g.board) {
    // Brick pillars, a beam over the opening and the name board (both faces)
    for (const p of [a, b]) {
      parts.box(0.5, 3.3, 0.5, p[0], 1.65, p[1], 0xb4654a, Math.atan2(dir[0], dir[1]));
      parts.box(0.6, 0.12, 0.6, p[0], 3.36, p[1], 0xeadfc8, Math.atan2(dir[0], dir[1]));
      colliders.push([[p[0] - 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] + 0.3], [p[0] - 0.3, p[1] + 0.3]]);
    }
    parts.beam(a, b, 3.2, 3.32, 0.18, 0x3b3f42);
    const w = g.width + 0.8, h = 0.95, y = 3.32 + h / 2 + 0.05;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    parts.beam([mx - dir[0] * (w / 2 + 0.05), mz - dir[1] * (w / 2 + 0.05)], [mx + dir[0] * (w / 2 + 0.05), mz + dir[1] * (w / 2 + 0.05)], y - h / 2 - 0.05, y + h / 2 + 0.05, 0.12, 0x2b2f31);
    const tex = signTexture(g.board.en, g.board.hi, { ...BOARD, width: 1024, height: Math.round((1024 * h) / w) });
    const r = Math.atan2(out[0], out[1]);
    const planes = [
      signPlane(w, h, mx + out[0] * 0.065, y, mz + out[1] * 0.065, r),
      signPlane(w, h, mx - out[0] * 0.065, y, mz - out[1] * 0.065, r + Math.PI),
    ];
    out3.push(signMesh(tex, planes, null, `sports-board-${g.board.en}`));
  } else {
    for (const p of [a, b]) parts.post(p[0], p[1], 0, st.top + 0.1, 0.05, st.post);
  }
  // Leaves, opened 70° into the ground from their hinges
  const leafW = g.width / 2 - 0.06, ang = (70 * Math.PI) / 180;
  const leafTop = Math.min(2.1, st.top - 0.1);
  for (const [hinge, sgn] of [[a, 1], [b, -1]]) {
    const d = [dir[0] * sgn, dir[1] * sgn]; // towards the middle of the opening
    const ld = [d[0] * Math.cos(ang) + inward[0] * Math.sin(ang), d[1] * Math.cos(ang) + inward[1] * Math.sin(ang)];
    const h0 = [hinge[0] + d[0] * 0.06, hinge[1] + d[1] * 0.06];
    const h1 = [h0[0] + ld[0] * leafW, h0[1] + ld[1] * leafW];
    for (const y of [0.08, leafTop]) parts.rod([h0[0], y, h0[1]], [h1[0], y, h1[1]], 0.025, st.post);
    for (const p of [h0, h1]) parts.post(p[0], p[1], 0.05, leafTop + 0.03, 0.025, st.post);
    chain.wall(h0, h1, 0.1, leafTop - 0.02, st.mesh);
  }
  return out3;
}

// ---------- Flat surfaces with a painted texture ----------
// A canvas covering the local box x0..x1, z0..z1 at ppm pixels per metre (capped at maxPx
// along the longer side). draw(g) paints in metres (the transform is set).
export function paintTexture(x0, x1, z0, z1, ppm, draw, maxPx = 2048) {
  const W = x1 - x0, H = z1 - z0;
  const k = Math.min(ppm, maxPx / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * k);
  c.height = Math.ceil(H * k);
  const g = c.getContext('2d');
  g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k);
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  draw(g, k);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, box: [x0, x1, z0, z1] };
}

// Flat mesh over a local ring (or rings with holes: { ring, holes }) at height y, with the
// texture laid on its box. layer: higher = drawn over lower (polygon offset).
export function surfaceMesh(frame, ring, { tex, box }, y, layer, name, holes = []) {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const [x0, x1, z0, z1] = box;
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - x0) / (x1 - x0);
    uv[i * 2 + 1] = 1 - (pos.getZ(i) - z0) / (z1 - z0);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.applyMatrix4(frameMatrix(frame.theta, frame.ox, frame.oz));
  geo.translate(0, y, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
    map: tex, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 2,
  }));
  mesh.name = name;
  return mesh;
}

// ---------- Painting helpers (metres) ----------
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
// Fine speckles and soft blotches over a box, for grass, clay, sand, concrete
export function grain(g, [x0, x1, z0, z1], k, rand, { dark = 0.12, light = 0.08, blotches = 30, specks = 1 } = {}) {
  const W = x1 - x0, H = z1 - z0;
  for (let i = 0; i < blotches; i++) {
    const x = x0 + rand() * W, z = z0 + rand() * H, r = 2 + rand() * Math.min(W, H) * 0.12;
    const grd = g.createRadialGradient(x, z, 0, x, z, r);
    grd.addColorStop(0, rand() < 0.5 ? `rgba(255,255,230,${light * 0.6})` : `rgba(40,30,0,${dark * 0.6})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  const n = Math.min(160000, Math.round(W * H * k * k * 0.06 * specks));
  const s = 1.3 / k;
  for (let i = 0; i < n; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${dark * rand()})` : `rgba(255,255,255,${light * rand()})`;
    g.fillRect(x0 + rand() * W, z0 + rand() * H, s, s);
  }
}
// White (or any) line through points, width in m (at least about one pixel)
export function line(g, k, pts, width, color = '#f4f4ee', close = false) {
  g.beginPath();
  pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
  if (close) g.closePath();
  g.strokeStyle = color;
  g.lineWidth = Math.max(width, 1.1 / k);
  g.stroke();
}
export function arc(g, k, x, z, r, a0, a1, width, color = '#f4f4ee') {
  g.beginPath();
  g.arc(x, z, r, a0, a1);
  g.strokeStyle = color;
  g.lineWidth = Math.max(width, 1.1 / k);
  g.stroke();
}
// Text painted flat, centred at (x, z), reading along local +x, `up` = towards local -z
export function paintText(g, text, x, z, size, color, rot = 0, weight = 800) {
  g.save();
  g.translate(x, z);
  g.rotate(rot);
  g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}

// Board on two legs (scoreboards etc.): text texture on its front
export function boardMesh(tex, w, h, x, y, z, rotY, name, frame = null) {
  return signMesh(tex, [signPlane(w, h, x, y, z, rotY)], frame ? frameMatrix(frame.theta, frame.ox, frame.oz) : null, name);
}

export { signTexture };
