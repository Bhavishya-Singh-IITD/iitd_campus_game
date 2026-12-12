// The SAC swimming pool in 3D (layout, sources and guesses in poolLayout.js): blue water with
// lane lines and moving light patterns, an overflow grating, a tiled deck raised 0.15 m, lane
// ropes, starting blocks, backstroke flags, ladders, a lifeguard chair, a covered gallery on
// the east side, showers and benches by the SAC's door, floodlights, a fence with a gate and a
// board, and a path to the Main Road footpath. Returns { colliders, floors, ranged, avoid }
// for main.js (collision, and trees kept clear).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { Parts, MeshQuads, buildFence } from './groundKit.js';
import { makeCanvas, toTexture, random, grain } from './facades.js';
import { outline, offsetRing, ringFace } from './hostelKit.js';
import {
  POOL, P, AXES, rectWU, enclosure, laneMid, ropeW, galleryTiers, poolMapShapes,
} from './poolLayout.js';

const DECK_TILE = 1.2; // m per copy of the deck texture (4 x 4 tiles)

// ---------- Textures ----------
function deckTexture() {
  const N = 256, k = N / DECK_TILE;
  const { c, g } = makeCanvas(N, N);
  const rand = random(5101);
  g.fillStyle = '#d6d1c4';
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const t = rand() * 10 - 5;
    g.fillStyle = `rgb(${214 + t},${209 + t},${196 + t})`;
    g.fillRect(i * 0.3 * k + 1, j * 0.3 * k + 1, 0.3 * k - 2, 0.3 * k - 2);
  }
  grain(g, rand, N, N, 2600, 0.1);
  g.fillStyle = '#b3ac9c';
  for (let i = 0; i <= 4; i++) {
    g.fillRect(i * 0.3 * k - 1, 0, 2, N);
    g.fillRect(0, i * 0.3 * k - 1, N, 2);
  }
  const tex = toTexture(c, true);
  return tex;
}

// The water over the whole pool: canvas x = across (west -> east), y = along (north -> south).
function waterTexture() {
  const W = 512, H = Math.round((W * POOL.halfL) / POOL.halfW);
  const k = W / (2 * POOL.halfW);
  const { c, g } = makeCanvas(W, H);
  const rand = random(5202);
  const grd = g.createLinearGradient(0, 0, W, 0);
  grd.addColorStop(0, '#3fb2dc');
  grd.addColorStop(0.5, '#2fa2d4');
  grd.addColorStop(1, '#3fb2dc');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { // soft lighter and darker patches
    const x = rand() * W, y = rand() * H, r = 20 + rand() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() < 0.5;
    gr.addColorStop(0, light ? 'rgba(170,235,250,0.10)' : 'rgba(10,60,110,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // lane lines on the floor (seen through the water: soft edges)
  g.filter = 'blur(1.5px)';
  g.fillStyle = 'rgba(20,52,120,0.85)';
  const X = (w) => (w + POOL.halfW) * k, Y = (u) => (u + POOL.halfL) * k;
  for (let i = 0; i < POOL.lanes; i++) {
    const w = laneMid(i);
    g.fillRect(X(w) - 0.13 * k, Y(-POOL.halfL + 2), 0.26 * k, (2 * POOL.halfL - 4) * k);
    for (const u of [-POOL.halfL + 2, POOL.halfL - 2]) g.fillRect(X(w) - 0.5 * k, Y(u) - 0.13 * k, 1.0 * k, 0.26 * k);
  }
  // targets on the end walls, seen just under the surface
  for (let i = 0; i < POOL.lanes; i++) {
    const w = laneMid(i);
    for (const u of [-POOL.halfL + 0.02, POOL.halfL - 0.32]) g.fillRect(X(w) - 0.13 * k, Y(u), 0.26 * k, 0.3 * k);
  }
  g.filter = 'none';
  // the edge: a darker band just inside the walls
  g.strokeStyle = 'rgba(10,70,120,0.35)';
  g.lineWidth = 0.35 * k;
  g.strokeRect(0, 0, W, H);
  const tex = toTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

// Light patterns on the water (tiling, white lines on black: added on top).
function causticTexture() {
  const N = 256;
  const { c, g } = makeCanvas(N, N);
  const rand = random(5303);
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineCap = 'round';
  // cells of a jittered grid, their edges drawn as wobbly lines (drawn 3 x 3 so it tiles)
  const n = 6, pts = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([((i + 0.2 + rand() * 0.6) / n) * N, ((j + 0.2 + rand() * 0.6) / n) * N]);
  const at = (i, j) => { const p = pts[((i + n) % n) * n + ((j + n) % n)]; return [p[0] + Math.floor(i / n) * N, p[1] + Math.floor(j / n) * N]; };
  for (const [ox, oy] of [[-N, -N], [0, -N], [N, -N], [-N, 0], [0, 0], [N, 0], [-N, N], [0, N], [N, N]]) {
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) {
      const a = at(i, j);
      for (const b of [at(i + 1, j), at(i, j + 1)]) {
        g.lineWidth = 1.5 + rand() * 2.5;
        g.beginPath();
        g.moveTo(a[0] + ox, a[1] + oy);
        const mx = (a[0] + b[0]) / 2 + (rand() - 0.5) * 14, my = (a[1] + b[1]) / 2 + (rand() - 0.5) * 14;
        g.quadraticCurveTo(mx + ox, my + oy, b[0] + ox, b[1] + oy);
        g.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ---------- Small geometry helpers ----------
// A textured mesh from triangles [[x, y, z] x 3] with uv from a function of the point.
function meshOf(tris, uvOf, material, name) {
  const pos = [], uv = [], nor = [];
  for (const t of tris) for (const p of t) {
    pos.push(...p);
    uv.push(...uvOf(p));
    nor.push(0, 1, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  return m;
}

// Flat triangles over a ring with holes at height y (facing up).
function capTris(ring, holes, y) {
  const v2 = (r) => r.map(([x, z]) => new THREE.Vector2(x, z));
  const all = [...ring, ...holes.flat()];
  const tris = THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2));
  return tris.map(([i, j, k]) => {
    let [a, b, c] = [all[i], all[j], all[k]];
    const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (ny < 0) [b, c] = [c, b];
    return [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]];
  });
}

// A flat quad seen from both sides (3D corners in order).
function sheet(parts, a, b, c, d, color) {
  const g = new THREE.BufferGeometry();
  const p = [...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  parts.geometry(g, color);
}

// A box with its long side along the pool frame (w, u in metres, angle from the frame).
const ROT = Math.atan2(AXES.along[0], AXES.along[1]); // the frame's turn about y
function boxWU(parts, w, u, sw, su, y0, y1, color) {
  const [x, z] = P(w, u);
  parts.box(sw, y1 - y0, su, x, (y0 + y1) / 2, z, color, ROT);
}

// ---------- The pool ----------
export function createPool(scene, data) {
  const out = { colliders: [], floors: [], ranged: [], avoid: [] };
  if (!data.grounds?.some((g) => g.id === POOL.id)) return out; // overrides.js adds it
  const parts = new Parts();
  const chain = new MeshQuads('chain');
  const hw = POOL.halfW, hl = POOL.halfL, dy = POOL.deckY, wy = POOL.waterY;
  const water = rectWU(-hw, hw, -hl, hl);
  const gut = rectWU(-hw - POOL.gutter, hw + POOL.gutter, -hl - POOL.gutter, hl + POOL.gutter);
  const encl = enclosure();

  // Deck: a low plinth with tiles on top (a hole for the water and the grating)
  const deckTex = deckTexture();
  const deckMat = new THREE.MeshLambertMaterial({ map: deckTex });
  const tileUV = ([x, , z]) => [x / DECK_TILE, -z / DECK_TILE];
  scene.add(meshOf(capTris(encl, [gut], dy), tileUV, deckMat, 'pool-deck'));
  const { ring: er, edges: ee } = outline(encl);
  er.forEach((a, i) => { // the plinth's sides (under the fence's wall, seen at the gate)
    const b = er[(i + 1) % er.length];
    parts.beam(a, b, 0, dy, 0.04, 0xa8a196);
  });
  // Grating round the water, and the wall's top just above the water
  const G = { pos: [], nor: [], uv: [], col: [] };
  ringFace(G, gut, water, dy - 0.004, true, [0.35, 0.38, 0.4]);
  const gratingGeo = new THREE.BufferGeometry();
  gratingGeo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
  gratingGeo.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
  parts.geometry(gratingGeo, 0x5d6468);
  water.forEach((a, i) => {
    const b = water[(i + 1) % 4];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], wy - 0.05, a[1], b[0], wy - 0.05, b[1], b[0], dy - 0.004, b[1], a[0], wy - 0.05, a[1], b[0], dy - 0.004, b[1], a[0], dy - 0.004, a[1]], 3));
    g.computeVertexNormals();
    parts.geometry(g, 0xe9eef0);
  });
  // grating slats (thin dark lines across it)
  for (const [a, b] of [[water[0], water[1]], [water[1], water[2]], [water[2], water[3]], [water[3], water[0]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / 0.25);
    const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; // outward (the water ring runs clockwise on the map)
    for (let i = 1; i < n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      parts.beam([x, z], [x + nx * POOL.gutter, z + nz * POOL.gutter], dy - 0.004, dy + 0.002, 0.03, 0x3f4549);
    }
  }

  // Water, and the moving light pattern on it
  const wTex = waterTexture();
  const wMat = new THREE.MeshPhongMaterial({ map: wTex, shininess: 70, specular: 0x557788, emissive: 0x0a3550, emissiveIntensity: 0.25 });
  const toUV = ([x, , z]) => {
    const w = (x - AXES.centre[0]) * AXES.across[0] + (z - AXES.centre[1]) * AXES.across[1];
    const u = (x - AXES.centre[0]) * AXES.along[0] + (z - AXES.centre[1]) * AXES.along[1];
    return [(w + hw) / (2 * hw), 1 - (u + hl) / (2 * hl)];
  };
  scene.add(meshOf(capTris(water, [], wy), toUV, wMat, 'pool-water'));
  const cTex = causticTexture();
  const cMat = new THREE.MeshBasicMaterial({
    map: cTex, color: 0x6fc3dd, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const caustics = meshOf(capTris(water, [], wy + 0.003), ([x, , z]) => [x / 2.6, -z / 2.6], cMat, 'pool-light');
  caustics.renderOrder = 1;
  caustics.onBeforeRender = () => {
    const t = performance.now() / 1000;
    cTex.offset.set(t * 0.035, Math.sin(t * 0.21) * 0.08 + t * 0.012);
  };
  scene.add(caustics);
  out.ranged.push({ polygon: water, minH: 0, h: 1.0 });

  // Lane ropes: floats in the lane colours, red for the last 5 m at each end
  const ropeColor = (k) => (k === 1 || k === 9 ? 0x2f9e4f : k >= 4 && k <= 6 ? 0xf2c230 : 0x2c62c4);
  for (let k = 1; k < POOL.lanes; k++) {
    const w = ropeW(k), base = ropeColor(k);
    for (let u = -hl + 0.1; u < hl - 0.1; u += 0.5) {
      const u1 = Math.min(u + 0.5, hl - 0.1);
      const red = u < -hl + 5 || u1 > hl - 5;
      const shade = Math.round((u + hl) / 0.5) % 2 ? 1 : 0.8;
      const col = new THREE.Color(red ? 0xd8322a : base).multiplyScalar(shade).getHex();
      const [x0, z0] = P(w, u), [x1, z1] = P(w, u1);
      parts.rod([x0, wy + 0.03, z0], [x1, wy + 0.03, z1], 0.065, col, 6);
    }
  }

  // Starting blocks at the north end, one per lane
  for (let i = 0; i < POOL.lanes; i++) {
    const w = laneMid(i), u = -hl - POOL.gutter - 0.42;
    boxWU(parts, w, u, 0.5, 0.55, dy, dy + 0.5, 0xd9dcde);
    const [x, z] = P(w, u - 0.02);
    const top = new THREE.BoxGeometry(0.52, 0.06, 0.62);
    top.rotateX(0.14); // sloping down towards the water (south)
    top.rotateY(ROT);
    top.translate(x, dy + 0.66, z);
    parts.geometry(top, 0x2b5aa8);
    // a backstroke bar under the front edge
    const [bx0, bz0] = P(w - 0.22, u + 0.3), [bx1, bz1] = P(w + 0.22, u + 0.3);
    parts.rod([bx0, dy + 0.42, bz0], [bx1, dy + 0.42, bz1], 0.02, 0xb9bcbe);
    out.colliders.push(rectWU(w - 0.27, w + 0.27, u - 0.3, u + 0.3));
  }

  // Backstroke flags 5 m from each end: posts on the deck, a line of pennants across
  const flagCols = [0xd8322a, 0xf4f4f0, 0x2c62c4];
  for (const u of [-hl + POOL.flags, hl - POOL.flags]) {
    const ends = [P(-hw - 1.0, u), P(hw + 1.0, u)];
    for (const [x, z] of ends) {
      parts.post(x, z, dy, dy + 2.0, 0.035, 0xe6e6e2);
      parts.disc(x, z, dy + 0.005, 0.18, 0x9a9da0);
      out.colliders.push([[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]]);
    }
    const y = dy + 1.95;
    parts.rod([ends[0][0], y, ends[0][1]], [ends[1][0], y, ends[1][1]], 0.008, 0x444444, 4);
    const n = Math.floor((2 * hw + 2) / 0.32);
    for (let i = 0; i < n; i++) {
      const w0 = -hw - 1.0 + i * 0.32 + 0.03, w1 = w0 + 0.26;
      const [ax, az] = P(w0, u), [bx, bz] = P(w1, u), [cx, cz] = P((w0 + w1) / 2, u);
      sheet(parts, [ax, y, az], [bx, y, bz], [cx, y - 0.3, cz], [cx, y - 0.3, cz], flagCols[i % 3]);
    }
  }

  // Ladders: two rails curving over the edge into the water
  for (const [side, u] of POOL.ladders) {
    const w = side * hw;
    for (const du of [-0.28, 0.28]) {
      const pts = [[side * 0.55, dy], [side * 0.55, dy + 0.75], [side * 0.3, dy + 0.98], [side * 0.05, dy + 0.85], [-side * 0.08, wy - 0.4]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [xa, za] = P(w + pts[i][0], u + du), [xb, zb] = P(w + pts[i + 1][0], u + du);
        parts.rod([xa, pts[i][1], za], [xb, pts[i + 1][1], zb], 0.022, 0xc8ccd0, 8);
      }
    }
  }

  // Lifeguard chair on the west deck
  {
    const [cw, cu] = POOL.chair;
    for (const [dw, du] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
      const [x0, z0] = P(cw + dw * 1.4, cu + du * 1.4), [x1, z1] = P(cw + dw, cu + du);
      parts.rod([x0, dy, z0], [x1, dy + 1.75, z1], 0.035, 0xf2f2ee);
    }
    boxWU(parts, cw, cu, 0.85, 0.85, dy + 1.75, dy + 1.82, 0xf2f2ee);
    boxWU(parts, cw, cu, 0.6, 0.5, dy + 1.82, dy + 1.9, 0xc0392b);
    boxWU(parts, cw - 0.33, cu, 0.06, 0.6, dy + 1.82, dy + 2.45, 0xc0392b); // back, facing the water
    for (let s = 0; s < 5; s++) { // rungs
      const y = dy + 0.3 + s * 0.3;
      const [x0, z0] = P(cw + 0.35 + (1.75 - (y - dy)) * 0.2, cu - 0.32), [x1, z1] = P(cw + 0.35 + (1.75 - (y - dy)) * 0.2, cu + 0.32);
      parts.rod([x0, y, z0], [x1, y, z1], 0.02, 0xd9d9d4);
    }
    out.colliders.push(rectWU(cw - 0.55, cw + 0.55, cu - 0.55, cu + 0.55));
  }

  // Gallery on the east side: three tiers under a sloping sheet roof
  const tiers = galleryTiers();
  tiers.forEach((t, k) => {
    const ring = t.ring;
    const geo = new THREE.BufferGeometry();
    // the tier block from the deck up (front face and top seen; back hidden by the next)
    const cs = [];
    const push = (...p) => cs.push(...p.flat());
    const [a, b, c, d] = ring; // rectWU order: [w0,u0], [w1,u0], [w1,u1], [w0,u1]; w0 = front
    const y0 = dy, y1 = t.y;
    push([a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [a[0], y0, a[1]], [d[0], y1, d[1]], [a[0], y1, a[1]]); // front
    push([a[0], y1, a[1]], [d[0], y1, d[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [c[0], y1, c[1]], [b[0], y1, b[1]]); // top
    push([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]); // ends
    push([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y0, d[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(cs, 3));
    geo.computeVertexNormals();
    parts.geometry(geo, k % 2 ? 0xbdb7ac : 0xc7c1b6);
    out.floors.push({ polygon: ring, y: t.y });
  });
  {
    const g = POOL.gallery, wb = g.w0 + g.tiers * g.tread + 0.15, wf = g.w0 - 0.6;
    const yb = 4.2, yf = 3.4;
    for (let u = g.u0; u <= g.u1 + 0.01; u += (g.u1 - g.u0) / 6) {
      const [x, z] = P(wb, u);
      parts.post(x, z, dy, yb, 0.08, 0x4a5a52);
      const [fx, fz] = P(wf, u);
      parts.rod([x, yb - 0.05, z], [fx, yf - 0.05, fz], 0.05, 0x4a5a52);
      parts.rod([x, yb - 1.1, z], [fx, yf - 0.08, fz], 0.035, 0x4a5a52); // brace
      out.colliders.push([[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]]);
    }
    const c3 = (w, u, y) => { const [x, z] = P(w, u); return [x, y, z]; };
    sheet(parts, c3(wf - 0.3, g.u0 - 0.8, yf), c3(wb + 0.2, g.u0 - 0.8, yb + 0.05), c3(wb + 0.2, g.u1 + 0.8, yb + 0.05), c3(wf - 0.3, g.u1 + 0.8, yf), 0x8a9a9c);
    for (let u = g.u0 - 0.8; u < g.u1 + 0.8; u += 0.9) { // ribs on the sheet
      parts.rod(c3(wf - 0.3, u, yf + 0.02), c3(wb + 0.2, u, yb + 0.07), 0.018, 0x7b8a8c, 4);
    }
    out.ranged.push({ polygon: rectWU(wf - 0.3, wb + 0.2, g.u0 - 0.8, g.u1 + 0.8), minH: yf - 0.1, h: yb + 0.1 });
  }

  // Showers by the SAC's door: a steel post with an arm and a head, a drain
  for (const [x, z] of POOL.showers) {
    parts.post(x, z, dy, dy + 2.3, 0.03, 0xc8ccd0);
    parts.rod([x, dy + 2.25, z], [x + 0.45, dy + 2.25, z], 0.022, 0xc8ccd0);
    parts.post(x + 0.45, z, dy + 2.12, dy + 2.2, 0.09, 0xb9bec2);
    parts.disc(x + 0.45, z, dy + 0.004, 0.12, 0x6b7175);
    out.colliders.push([[x - 0.1, z - 0.1], [x + 0.1, z - 0.1], [x + 0.1, z + 0.1], [x - 0.1, z + 0.1]]);
  }
  // Benches on the west deck, facing the water
  for (const [x, z] of POOL.benches) {
    for (const dz of [-0.85, 0.85]) parts.box(0.45, 0.42, 0.06, x, dy + 0.21, z + dz, 0x6e7376);
    for (let s = 0; s < 3; s++) parts.box(0.12, 0.04, 1.9, x - 0.15 + s * 0.15, dy + 0.44, z, 0x9a6b43);
    out.colliders.push([[x - 0.3, z - 1.0], [x + 0.3, z - 1.0], [x + 0.3, z + 1.0], [x - 0.3, z + 1.0]]);
  }
  // Floodlights at the corners, aimed at the middle of the water
  for (const [x, z] of POOL.lights) {
    parts.post(x, z, dy, 10.0, 0.11, 0x8d9497, 10);
    parts.post(x, z, dy, 0.9, 0.2, 0x8d9497, 10);
    const a = Math.atan2(AXES.centre[0] - x, AXES.centre[1] - z);
    for (const [dxl, yl] of [[-0.45, 10.2], [0.45, 10.2], [-0.45, 10.8], [0.45, 10.8]]) {
      const lx = x + Math.cos(a) * dxl, lz = z - Math.sin(a) * dxl;
      parts.box(0.6, 0.45, 0.16, lx, yl, lz, 0x3b3f42, a);
      parts.box(0.5, 0.36, 0.02, lx + Math.sin(a) * 0.09, yl, lz + Math.cos(a) * 0.09, 0xfff6d8, a);
    }
    parts.box(1.3, 0.06, 0.06, x, 9.95, z, 0x6b7175, a);
    out.colliders.push([[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]]);
  }

  // Fence with a gate (brick pillars and a board) in the north side, near the SAC
  const f = POOL.fence, gt = POOL.gate;
  const ga = [gt.at[0] - gt.width / 2, gt.at[1]], gb = [gt.at[0] + gt.width / 2, gt.at[1]];
  const fence = {
    style: 'ground',
    runs: [[f[0], f[1], ga], [gb, f[2], f[3], f[4], f[5]]],
    gates: [{ a: ga, b: gb, mid: gt.at, dir: [1, 0], out: [0, -1], width: gt.width, board: { en: 'SWIMMING POOL', hi: 'तरण ताल' } }],
  };
  const built = buildFence(fence, parts, chain);
  out.colliders.push(...built.colliders);
  for (const m of built.boards) scene.add(m);

  // Path from the gate to the Main Road footpath (the deck's edge is a step up at the gate)
  const path = poolMapShapes()[1].polygon;
  scene.add(meshOf(capTris(path, [], 0.03), tileUV, deckMat, 'pool-path'));

  // Floors (the gallery's tiers come first), trees kept away
  out.floors.push({ polygon: encl, y: dy });
  out.avoid.push(offsetRing(er, ee, 3), path);

  const pm = parts.mesh('pool-parts');
  if (pm) scene.add(pm);
  const cm = chain.mesh('pool-fence');
  if (cm) scene.add(cm);
  console.log(`Pool: ${out.colliders.length} colliders, ${out.floors.length} floors`);
  return out;
}
