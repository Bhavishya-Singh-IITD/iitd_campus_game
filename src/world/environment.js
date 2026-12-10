// Trees, bushes and flower beds, placed by rules (no hand placing):
// - trees along both sides of every drivable road, a few metres off the edge, with
//   natural gaps (Main Road closest together, small service lanes furthest apart);
//   one kind of tree along most of a road, mixed with a few others;
// - trees around the edges of grass areas and spread out in wooded areas;
// - a few trees spread far apart over the open ground (not on lawns or grounds);
// - bushes in short runs along the road edges (plain green, trimmed hedges and
//   flowering bushes), with small flower beds in many colours in between.
// Jump-list spots, the camera's place behind them and the view ahead stay free of trees.
// Never on roads, footpaths, buildings, sports grounds or water, never outside the
// boundary, and kept clear of the gates, the flag, the stones and the rooms. No trees at
// all on the lawns in overrides.js NO_TREE_GROUNDS (BT Lawn and the lawn in front of Main Building).
//
// Everything is merged into one mesh per 200 m tile (one draw call per tile; tiles
// off screen are skipped). A soft round shadow lies under every tree and bush.
// Tree trunks block the player (returned as `trunks` for collision.js); bushes and
// flowers don't. Same random seed every time, so the campus looks the same on every visit.
// The tree kinds only look like common Indian campus trees; they are not real records.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPolygon } from '../game/places.js';
import { roadWidth } from './campus.js';
import { NO_TREE_GROUNDS } from './overrides.js';

const TILE = 200; // m
const SUN = { x: 600, y: 1000, z: 400 }; // same as the sun in main.js: shadows fall away from it
const SEED = 20261210;
const VARIANTS = 4; // different shapes made for each kind of tree / bush

// ---------- Random numbers (seeded) ----------
function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
function pickWeighted(rand, weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (const [k, w] of Object.entries(weights)) if ((r -= w) <= 0) return k;
  return Object.keys(weights)[0];
}

// Colours as linear RGB (what vertex colours expect).
const rgb = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- Shapes ----------
// A lumpy ball (leaves): radii rx, ry, rz, centre (cx, cy, cz). bumps = how lumpy.
function blob(rand, rx, ry, rz, cx, cy, cz, bumps = 0.22, detail = 1) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const waves = [0, 1, 2].map(() => ({
    x: rand() * 2 - 1, y: rand() * 2 - 1, z: rand() * 2 - 1, f: 1.5 + rand() * 2.5, ph: rand() * 6.28,
  }));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let k = 1 + (rand() - 0.5) * bumps * 0.4;
    for (const w of waves) k += (bumps / 3) * Math.sin((x * w.x + y * w.y + z * w.z) * w.f + w.ph);
    p.setXYZ(i, cx + x * rx * k, cy + y * ry * k, cz + z * rz * k);
  }
  return g;
}

// Trunk: tapered tube from the ground up to h, leaning a little.
function trunk(rand, h, rBottom, rTop) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, 7, 3, true);
  g.deleteAttribute('uv');
  g.translate(0, h / 2, 0);
  const lx = (rand() - 0.5) * 0.12, lz = (rand() - 0.5) * 0.12;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    p.setX(i, p.getX(i) + lx * t * t * h);
    p.setZ(i, p.getZ(i) + lz * t * t * h);
  }
  return g;
}

// One part of a template: positions, normals and colours. colorAt(x, y, z) -> [r, g, b].
function part(geo, colorAt) {
  geo.computeVertexNormals();
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.set(colorAt(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  const idx = geo.index ? Uint32Array.from(geo.index.array) : Uint32Array.from({ length: p.count }, (_, i) => i);
  const out = { pos: Float32Array.from(p.array), nor: Float32Array.from(geo.attributes.normal.array), col, idx };
  geo.dispose();
  return out;
}

function join(parts) {
  let nv = 0, ni = 0;
  for (const p of parts) {
    nv += p.pos.length / 3;
    ni += p.idx.length;
  }
  const t = { pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), col: new Float32Array(nv * 3), idx: new Uint32Array(ni), nv, ni };
  let vo = 0, io = 0;
  for (const p of parts) {
    t.pos.set(p.pos, vo * 3);
    t.nor.set(p.nor, vo * 3);
    t.col.set(p.col, vo * 3);
    for (let i = 0; i < p.idx.length; i++) t.idx[io + i] = p.idx[i] + vo;
    vo += p.pos.length / 3;
    io += p.idx.length;
  }
  return t;
}

// Leaf colour: darker underneath and inside, lighter on top, with small random changes.
// flowers: blossom colours, in clusters (smooth noise over the shape), more on top;
// flowerShare = about how much of the outside is in flower.
function leafColor(rand, palette, bottom, top, flowers = null, flowerShare = 0) {
  const base = pick(rand, palette).map((v) => v);
  const size = Math.max(0.5, top - bottom);
  const f = [0, 1, 2].map(() => ({ k: (2.2 + rand() * 1.5) / size, ph: rand() * 6.28 }));
  const bloom = flowers && pick(rand, flowers);
  return (x, y, z) => {
    const h = Math.max(0, Math.min(1, (y - bottom) / (top - bottom || 1)));
    if (bloom) {
      const n = Math.sin(x * f[0].k * 3 + f[0].ph) * Math.sin(y * f[1].k * 3 + f[1].ph) * Math.sin(z * f[2].k * 3 + f[2].ph);
      if (n + h * 0.6 > 1.15 - flowerShare * 1.6) return shade(rand() < 0.7 ? bloom : pick(rand, flowers), 0.85 + rand() * 0.3);
    }
    return shade(base, (0.62 + 0.5 * h) * (0.88 + rand() * 0.24));
  };
}
const barkColor = (rand, hex) => {
  const c = rgb(hex);
  return () => shade(c, 0.85 + rand() * 0.3);
};

// ---------- Tree kinds ----------
// Each returns { t: template, r: canopy radius, h: canopy centre height, trunk: trunk radius }.
const GREENS = ['#4a7a2c', '#3f6e2a', '#56853a', '#4d7f34', '#5b8b3c'].map(rgb);
const DARK_GREENS = ['#2f5a22', '#35632a', '#2a5320'].map(rgb);
const SAGE = ['#6b8a4a', '#7a9455', '#708c50'].map(rgb);
const BLOSSOM = ['#e8441a', '#f2662a', '#d9301c', '#ff7b2e'].map(rgb);

const TREES = {
  // Round leafy tree (neem-like)
  round(rand) {
    const th = 2.2 + rand() * 0.8, tr = 0.2 + rand() * 0.06;
    const R = 2.3 + rand() * 0.5, cy = th + R * 0.85;
    const blobs = [blob(rand, R, R * 0.8, R, 0, cy, 0)];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rand(), d = R * 0.6, r = R * (0.55 + rand() * 0.2);
      blobs.push(blob(rand, r, r * 0.85, r, Math.cos(a) * d, cy + (rand() - 0.5) * 1.0, Math.sin(a) * d));
    }
    const leaf = leafColor(rand, GREENS, cy - R, cy + R);
    return { t: join([part(trunk(rand, th + 1, tr * 1.3, tr * 0.7), barkColor(rand, '#5b4636')), ...blobs.map((b) => part(b, leaf))]), r: R * 1.3, h: cy, trunk: tr };
  },
  // Tall narrow tree (Ashoka-like): lines many Indian campus roads
  column(rand) {
    const tr = 0.14, ry = 4 + rand() * 0.8, R = 1.1 + rand() * 0.2, cy = 0.8 + R * ry * 0.95;
    const blobs = [blob(rand, R, R * ry, R, 0, cy, 0, 0.16)];
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2, r = 0.7 + rand() * 0.2;
      blobs.push(blob(rand, r, r * 2.6, r, Math.cos(a) * 0.45, cy + (rand() - 0.5) * 3, Math.sin(a) * 0.45, 0.16));
    }
    const leaf = leafColor(rand, DARK_GREENS, cy - R * ry, cy + R * ry);
    return { t: join([part(trunk(rand, 2, tr * 1.3, tr), barkColor(rand, '#4b3b2e')), ...blobs.map((b) => part(b, leaf))]), r: R * 1.2, h: cy, trunk: tr };
  },
  // Wide umbrella tree with orange-red blossoms (gulmohar-like)
  flame(rand) {
    const th = 2.6 + rand() * 0.6, tr = 0.24;
    const cy = th + 1.4, spread = 2.5 + rand() * 0.5;
    const blobs = [blob(rand, 2.3, 1.3, 2.3, 0, cy + 0.3, 0)];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.5, r = 1.6 + rand() * 0.6;
      blobs.push(blob(rand, r, r * 0.55, r, Math.cos(a) * spread, cy + (rand() - 0.5) * 0.6, Math.sin(a) * spread));
    }
    const leaf = leafColor(rand, GREENS, cy - 1.2, cy + 1.4, BLOSSOM, 0.45);
    return { t: join([part(trunk(rand, th + 0.8, tr * 1.4, tr * 0.7), barkColor(rand, '#5e4a3a')), ...blobs.map((b) => part(b, leaf))]), r: spread + 1.8, h: cy, trunk: tr };
  },
  // Tall thin pale tree with a small high top (eucalyptus-like)
  tall(rand) {
    const th = 6 + rand() * 2, tr = 0.17;
    const blobs = [];
    for (let i = 0; i < 4; i++) {
      const r = 1.1 + rand() * 0.5;
      blobs.push(blob(rand, r, r * 1.1, r, (rand() - 0.5) * 2, th + 0.5 + rand() * 2.5, (rand() - 0.5) * 2, 0.3));
    }
    const leaf = leafColor(rand, SAGE, th - 0.5, th + 4);
    return { t: join([part(trunk(rand, th + 2, tr * 1.3, tr * 0.6), barkColor(rand, '#cfc6b6')), ...blobs.map((b) => part(b, leaf))]), r: 2.2, h: th + 1.5, trunk: tr };
  },
  // Big old shade tree (peepal / banyan-like)
  big(rand) {
    const th = 2.6, tr = 0.45 + rand() * 0.1;
    const R = 3.3 + rand() * 0.6, cy = th + R * 0.75;
    const blobs = [blob(rand, R, R * 0.75, R, 0, cy, 0)];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rand() * 0.6, d = R * 0.8, r = R * (0.6 + rand() * 0.2);
      blobs.push(blob(rand, r, r * 0.8, r, Math.cos(a) * d, cy + (rand() - 0.5) * 1.4, Math.sin(a) * d));
    }
    const leaf = leafColor(rand, GREENS, cy - R, cy + R);
    return { t: join([part(trunk(rand, th + 1.5, tr * 1.4, tr * 0.6), barkColor(rand, '#6a5a4a')), ...blobs.map((b) => part(b, leaf))]), r: R * 1.6, h: cy, trunk: tr };
  },
};
// How often each kind lines a road / grows in open ground.
const ROAD_TREES = { round: 34, column: 30, tall: 14, flame: 12, big: 10 };
const GROUND_TREES = { round: 34, big: 30, flame: 16, tall: 12, column: 8 };

// ---------- Bushes and flower beds ----------
const BUSH_GREENS = ['#3d6e2b', '#4b7d33', '#2f5f25', '#5a8c3a', '#44772f'].map(rgb);
const BUSH_FLOWERS = ['#c2185b', '#e75480', '#d81b60', '#d32f2f', '#ff9ec7', '#f4c430', '#9c27b0'];
const BED_FLOWERS = ['#ff9f1a', '#ffd21f', '#e0282e', '#ff6fa8', '#8e44ad', '#f7f7f2', '#ff5a1f', '#b388ff'];

function bushTemplate(rand, kind, flower) {
  if (kind === 'hedge') {
    // Trimmed hedge piece, 1.6 m long (pieces touch to make a hedge)
    const g = blob(rand, 0.95, 0.45, 0.4, 0, 0.4, 0, 0.06);
    return { t: join([part(g, leafColor(rand, BUSH_GREENS, 0, 0.85))]), r: 0.9 };
  }
  const parts = [];
  const n = 1 + Math.floor(rand() * 3);
  const flowers = kind === 'flowering' ? [rgb(flower)] : null;
  for (let i = 0; i < n; i++) {
    const r = 0.45 + rand() * 0.3;
    const g = blob(rand, r, r * 0.8, r, (rand() - 0.5) * 0.7, r * 0.6, (rand() - 0.5) * 0.7, 0.28);
    parts.push(part(g, leafColor(rand, BUSH_GREENS, 0, r * 1.5, flowers, 0.42)));
  }
  return { t: join(parts), r: 0.85 };
}

// Flower bed, 2.4 m long and 0.9 m wide, along local x: low leaves with flowers on top.
function bedTemplate(rand, colors) {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = blob(rand, 0.34, 0.2, 0.34, -1.0 + i * 0.5 + (rand() - 0.5) * 0.15, 0.1, (rand() - 0.5) * 0.25, 0.25, 0);
    parts.push(part(g, leafColor(rand, BUSH_GREENS, 0, 0.3)));
  }
  for (let i = 0; i < 44; i++) {
    let g = new THREE.OctahedronGeometry(1, 0);
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    g = mergeVertices(g);
    const r = 0.05 + rand() * 0.035;
    g.scale(r, r * 0.6, r);
    g.translate((rand() - 0.5) * 2.3, 0.2 + rand() * 0.14, (rand() - 0.5) * 0.7);
    const c = rgb(pick(rand, colors));
    parts.push(part(g, () => shade(c, 0.85 + rand() * 0.3)));
  }
  return { t: join(parts) };
}

// ---------- Geometry helpers ----------
function segDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}
function edgeDistance(poly, x, z) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segDistance(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1]));
  return d;
}
function polygonArea(poly) {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] - poly[i][0]) * (poly[j][1] + poly[i][1]);
  return Math.abs(a / 2);
}

// A road as a line: total length, and point / direction / half width at s m.
function lineOf(road) {
  const pts = road.points;
  const w = roadWidth(road);
  const widthAt = (i) => (Array.isArray(w) ? w[i] : w);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  let k = 0;
  return {
    total,
    at(s) {
      s = Math.max(0, Math.min(total, s));
      if (s < cum[k]) k = 0;
      while (k < pts.length - 2 && cum[k + 1] < s) k++;
      const len = cum[k + 1] - cum[k] || 1;
      const t = (s - cum[k]) / len;
      return {
        x: pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t,
        z: pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t,
        dx: (pts[k + 1][0] - pts[k][0]) / len,
        dz: (pts[k + 1][1] - pts[k][1]) / len,
        half: (widthAt(k) + (widthAt(k + 1) - widthAt(k)) * t) / 2,
      };
    },
  };
}

// Simple grid of things with a bounding box, to look only at what is near a point.
function makeGrid(cell) {
  const map = new Map();
  let stamp = 0;
  const key = (cx, cz) => cx * 100003 + cz;
  return {
    add(item, minX, minZ, maxX, maxZ) {
      for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx++)
        for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz++) {
          const k = key(cx, cz);
          if (!map.has(k)) map.set(k, []);
          map.get(k).push(item);
        }
    },
    // Calls fn(item) for every item near (x, z) (within r), each once; stops if fn returns true.
    some(x, z, r, fn) {
      stamp++;
      for (let cx = Math.floor((x - r) / cell); cx <= Math.floor((x + r) / cell); cx++)
        for (let cz = Math.floor((z - r) / cell); cz <= Math.floor((z + r) / cell); cz++) {
          const list = map.get(key(cx, cz));
          if (!list) continue;
          for (const it of list) {
            if (it._s === stamp) continue;
            it._s = stamp;
            if (fn(it)) return true;
          }
        }
      return false;
    },
  };
}
const bboxOf = (poly) => {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  return [minX, minZ, maxX, maxZ];
};

// ---------- Main ----------
// avoid: extra footprints to keep clear of (flag plinth, stones, gate parts, room furniture).
// keepClear: [{ ax, az, bx, bz, r }] strips with no trees (views from the jump-list spots).
export function createVegetation(scene, data, { avoid = [], keepClear = [] } = {}) {
  const started = performance.now();
  const rand = makeRandom(SEED);
  const ring = data.boundary?.polygon;

  // ----- What plants must keep away from -----
  const roads = makeGrid(16); // visible roads and footpaths: { ax, az, bx, bz, half }
  let maxHalf = 1;
  for (const r of data.roads) {
    if (r.hidden) continue;
    const w = roadWidth(r);
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i], [bx, bz] = r.points[i + 1];
      const half = (Array.isArray(w) ? Math.max(w[i], w[i + 1]) : w) / 2;
      maxHalf = Math.max(maxHalf, half);
      roads.add({ ax, az, bx, bz, half }, Math.min(ax, bx) - half, Math.min(az, bz) - half, Math.max(ax, bx) + half, Math.max(az, bz) + half);
    }
  }
  const blocks = makeGrid(16); // footprints: buildings, cycle stands, rooms, sports grounds, water, avoid list
  const addPoly = (poly, kind) => blocks.add({ poly, kind }, ...bboxOf(poly));
  for (const b of data.buildings) addPoly(b.polygon, 'building');
  for (const s of data.cycleStands || []) addPoly(s.polygon, 'building');
  for (const r of data.rooms || []) addPoly(r.polygon, 'building');
  for (const g of data.grounds || []) {
    if (['pitch', 'track', 'sports_centre', 'stadium', 'water'].includes(g.type)) addPoly(g.polygon, 'nogrow');
  }
  for (const p of avoid) addPoly(p, 'avoid');
  if (ring) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j], [bx, bz] = ring[i];
      blocks.add({ wall: [ax, az, bx, bz] }, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
    }
  }
  const gates = (data.gateways || []).map((g) => [g.x, g.z]);
  // Lawns with no trees at all (overrides.js NO_TREE_GROUNDS)
  const treeless = (data.grounds || []).filter((g) => NO_TREE_GROUNDS.includes(g.id) && g.polygon?.length > 2).map((g) => g.polygon);

  // m of room needed from each kind of thing (road = from the road's edge).
  function clear(x, z, room) {
    if (ring && !pointInPolygon(ring, x, z)) return false;
    if (gates.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < room.gate)) return false;
    if (roads.some(x, z, room.road + maxHalf, (s) => segDistance(x, z, s.ax, s.az, s.bx, s.bz) < s.half + room.road)) return false;
    const far = Math.max(room.building, room.wall, room.avoid, room.nogrow);
    return !blocks.some(x, z, far, (it) => {
      if (it.wall) return segDistance(x, z, ...it.wall) < room.wall;
      const m = room[it.kind];
      return pointInPolygon(it.poly, x, z) || edgeDistance(it.poly, x, z) < m;
    });
  }

  // ----- Templates -----
  const treeKinds = {};
  for (const k of Object.keys(TREES)) treeKinds[k] = Array.from({ length: VARIANTS }, () => TREES[k](rand));
  const bushKinds = {
    green: Array.from({ length: VARIANTS }, () => bushTemplate(rand, 'green')),
    hedge: Array.from({ length: 2 }, () => bushTemplate(rand, 'hedge')),
    flowering: BUSH_FLOWERS.map((c) => bushTemplate(rand, 'flowering', c)),
  };
  const beds = Array.from({ length: 10 }, () => {
    const a = pick(rand, BED_FLOWERS);
    const colors = rand() < 0.4 ? [a, pick(rand, BED_FLOWERS)] : [a];
    return { ...bedTemplate(rand, colors), color: colors[0] };
  });

  // ----- Placing -----
  const placed = []; // { t, x, z, rot, s, tint }
  const shadows = []; // { x, z, r, a }
  const trunks = [];
  const map = { trees: [], bushes: [], beds: [] };
  const treeGrid = makeGrid(16);
  const bushGrid = makeGrid(8);

  const tintOf = (r) => {
    const k = 0.88 + r() * 0.22;
    return [k * (0.97 + r() * 0.06), k, k * (0.95 + r() * 0.08)];
  };
  const shadowAt = (x, z, height, radius, alpha) => {
    const f = height * 0.8;
    shadows.push({ x: x - (SUN.x / SUN.y) * f, z: z - (SUN.z / SUN.y) * f, r: radius, a: alpha });
  };

  const TREE_ROOM = { gate: 12, road: 1.4, building: 2, nogrow: 1.5, avoid: 2.5, wall: 2.5 };
  function tryTree(x, z, kind, r, more = {}) {
    if (keepClear.some((c) => segDistance(x, z, c.ax, c.az, c.bx, c.bz) < c.r)) return false;
    const v = pick(r, treeKinds[kind]);
    const s = 0.85 + r() * 0.3;
    const room = { ...TREE_ROOM, building: Math.max(2, v.r * s * 0.55), road: TREE_ROOM.road + v.trunk, ...more };
    const gap = kind === 'column' ? 4 : Math.max(5, v.r * s * 0.9);
    if (treeGrid.some(x, z, 8, (t) => Math.hypot(t.x - x, t.z - z) < Math.max(gap, t.gap))) return false;
    if (treeless.some((poly) => pointInPolygon(poly, x, z))) return false;
    if (!clear(x, z, room)) return false;
    const rot = r() * Math.PI * 2;
    placed.push({ t: v.t, x, z, rot, s, tint: tintOf(r) });
    treeGrid.add({ x, z, gap }, x, z, x, z);
    shadowAt(x, z, v.h * s, v.r * s * 0.85, 0.42);
    const tr = v.trunk * s * 1.3 + 0.05;
    trunks.push(Array.from({ length: 6 }, (_, i) => [x + Math.cos((i / 6) * Math.PI * 2) * tr, z + Math.sin((i / 6) * Math.PI * 2) * tr]));
    map.trees.push({ x, z, r: v.r * s * 0.8, kind });
    return true;
  }

  const BUSH_ROOM = { gate: 8, road: 0.75, building: 0.8, nogrow: 0.6, avoid: 1.5, wall: 1.2 };
  function tryBush(x, z, kind, flowerIndex, rot, r) {
    if (treeGrid.some(x, z, 2, (t) => Math.hypot(t.x - x, t.z - z) < 1.2)) return false;
    if (!clear(x, z, BUSH_ROOM)) return false;
    const v = kind === 'flowering' ? bushKinds.flowering[flowerIndex] : pick(r, bushKinds[kind]);
    const s = kind === 'hedge' ? 1 : 0.8 + r() * 0.45;
    placed.push({ t: v.t, x, z, rot, s, tint: tintOf(r) });
    bushGrid.add({ x, z }, x, z, x, z);
    shadowAt(x, z, 0.6 * s, v.r * s * (kind === 'hedge' ? 1.2 : 1), 0.32);
    map.bushes.push({ x, z, r: v.r * s * 0.7, color: kind === 'flowering' ? BUSH_FLOWERS[flowerIndex] : null });
    return true;
  }

  const BED_ROOM = { gate: 8, road: 0.6, building: 0.8, nogrow: 0.6, avoid: 1.5, wall: 1.2 };
  function tryBed(x, z, rot, r) {
    // Check the bed's middle and both ends
    const c = Math.cos(rot), sn = Math.sin(rot);
    for (const k of [-1.2, 0, 1.2]) if (!clear(x + c * k, z - sn * k, BED_ROOM)) return false;
    if (treeGrid.some(x, z, 3, (t) => Math.hypot(t.x - x, t.z - z) < 1.8)) return false;
    const bed = pick(r, beds);
    placed.push({ t: bed.t, x, z, rot, s: 1, tint: [1, 1, 1] });
    map.beds.push({ x, z, rot, color: bed.color });
    return true;
  }

  // Along roads
  const drivable = data.roads.filter((r) => !r.hidden && r.type !== 'footway' && r.type !== 'path' && r.points.length > 1);
  for (const road of drivable) {
    const line = lineOf(road);
    const big = road.markings || road.type === 'tertiary' || road.type === 'residential';
    if (line.total < (big ? 10 : 30)) continue;
    const r = makeRandom(hashString(`${road.id}|${road.points[0]}`));
    const spacing = road.markings ? 13 : big ? 17 : 24;
    const withBushes = big || r() < 0.3;
    for (const side of [1, -1]) {
      // Trees: mostly one kind along this side of the road
      const kind = pickWeighted(r, ROAD_TREES);
      for (let s = r() * spacing; s < line.total; s += spacing * (0.8 + r() * 0.4)) {
        if (r() < 0.14) continue; // natural gaps
        const p = line.at(s);
        const off = p.half + 3 + r() * 1.6;
        const along = (r() - 0.5) * 2;
        tryTree(p.x - p.dz * off * side + p.dx * along, p.z + p.dx * off * side + p.dz * along, r() < 0.75 ? kind : pickWeighted(r, ROAD_TREES), r);
      }
      if (!withBushes) continue;
      // Bushes in runs, flower beds in some of the gaps
      let s = r() * 10;
      while (s < line.total) {
        const runLen = 5 + r() * 10;
        const kind = pickWeighted(r, { green: 45, hedge: 25, flowering: 30 });
        const flowerIndex = Math.floor(r() * BUSH_FLOWERS.length);
        const step = kind === 'hedge' ? 1.55 : 1.7 + r() * 0.8;
        for (let t = s; t < Math.min(s + runLen, line.total); t += step) {
          const p = line.at(t);
          const off = p.half + 1.3 + (kind === 'hedge' ? 0 : r() * 0.35);
          const rot = kind === 'hedge' ? Math.atan2(-p.dz, p.dx) : r() * Math.PI * 2;
          tryBush(p.x - p.dz * off * side, p.z + p.dx * off * side, kind, flowerIndex, rot, r);
        }
        const gapLen = 7 + r() * 16;
        if (r() < (big ? 0.55 : 0.2)) {
          const p = line.at(s + runLen + gapLen / 2);
          const off = p.half + 1.25;
          tryBed(p.x - p.dz * off * side, p.z + p.dx * off * side, Math.atan2(-p.dz, p.dx), r);
        }
        s += runLen + gapLen;
      }
    }
  }

  // Grass areas: trees around the edge. Wooded areas: trees spread inside.
  for (const g of data.grounds || []) {
    const poly = g.polygon;
    if (!poly || poly.length < 3) continue;
    const r = makeRandom(hashString(`${g.id}|ground`));
    const area = polygonArea(poly);
    if ((g.type === 'grass' || g.type === 'park') && area > 500) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ax, az] = poly[j], [bx, bz] = poly[i];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1) continue;
        const dx = (bx - ax) / len, dz = (bz - az) / len;
        for (let s = r() * 15; s < len; s += 13 + r() * 6) {
          if (r() < 0.35) continue;
          const x = ax + dx * s, z = az + dz * s;
          // 3.5 m inside the edge (whichever side is inside)
          let ix = x - dz * 3.5, iz = z + dx * 3.5;
          if (!pointInPolygon(poly, ix, iz)) { ix = x + dz * 3.5; iz = z - dx * 3.5; }
          if (pointInPolygon(poly, ix, iz)) tryTree(ix, iz, pickWeighted(r, GROUND_TREES), r);
        }
      }
    } else if (g.type === 'wood') {
      const [minX, minZ, maxX, maxZ] = bboxOf(poly);
      const tries = Math.min(400, Math.round(area / 45));
      for (let i = 0; i < tries; i++) {
        const x = minX + r() * (maxX - minX), z = minZ + r() * (maxZ - minZ);
        if (pointInPolygon(poly, x, z)) tryTree(x, z, pickWeighted(r, { round: 40, big: 30, tall: 30 }), r);
      }
    }
  }

  // Open ground: a few trees spread far apart (never inside lawns, grounds or water).
  if (ring) {
    const grounds = makeGrid(32);
    for (const g of data.grounds || []) if (g.polygon?.length > 2) grounds.add({ poly: g.polygon }, ...bboxOf(g.polygon));
    const [minX, minZ, maxX, maxZ] = bboxOf(ring);
    const r = makeRandom(SEED + 1);
    const tries = Math.round(((maxX - minX) * (maxZ - minZ)) / 1600);
    for (let i = 0; i < tries; i++) {
      const x = minX + r() * (maxX - minX), z = minZ + r() * (maxZ - minZ);
      if (grounds.some(x, z, 0, (it) => pointInPolygon(it.poly, x, z))) continue;
      if (treeGrid.some(x, z, 16, (t) => Math.hypot(t.x - x, t.z - z) < 14)) continue;
      tryTree(x, z, pickWeighted(r, GROUND_TREES), r, { building: 3.5, road: 2.5 });
    }
  }

  // ----- Meshes: one per tile -----
  const tiles = new Map();
  for (const it of placed) {
    const k = `${Math.floor(it.x / TILE)},${Math.floor(it.z / TILE)}`;
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k).push(it);
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const group = new THREE.Group();
  group.name = 'vegetation';
  let vertices = 0;
  for (const items of tiles.values()) {
    let nv = 0, ni = 0;
    for (const it of items) {
      nv += it.t.nv;
      ni += it.t.ni;
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const idx = new Uint32Array(ni);
    let vo = 0, io = 0;
    for (const { t, x, z, rot, s, tint } of items) {
      const c = Math.cos(rot), sn = Math.sin(rot);
      for (let i = 0; i < t.nv; i++) {
        const i3 = i * 3, o = (vo + i) * 3;
        const px = t.pos[i3] * s, py = t.pos[i3 + 1] * s, pz = t.pos[i3 + 2] * s;
        pos[o] = x + px * c + pz * sn;
        pos[o + 1] = py;
        pos[o + 2] = z - px * sn + pz * c;
        const nx = t.nor[i3], nz = t.nor[i3 + 2];
        nor[o] = nx * c + nz * sn;
        nor[o + 1] = t.nor[i3 + 1];
        nor[o + 2] = -nx * sn + nz * c;
        col[o] = t.col[i3] * tint[0];
        col[o + 1] = t.col[i3 + 1] * tint[1];
        col[o + 2] = t.col[i3 + 2] * tint[2];
      }
      for (let i = 0; i < t.ni; i++) idx[io + i] = t.idx[i] + vo;
      vo += t.nv;
      io += t.ni;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    group.add(new THREE.Mesh(geo, material));
    vertices += nv;
  }
  scene.add(group);

  // ----- Soft shadows: one flat mesh of round dark spots -----
  if (shadows.length) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const pos = new Float32Array(shadows.length * 12);
    const uv = new Float32Array(shadows.length * 8);
    const alpha = new Float32Array(shadows.length * 4);
    const idx = new Uint32Array(shadows.length * 6);
    shadows.forEach((sh, i) => {
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      corners.forEach(([u, v], k) => {
        pos.set([sh.x + u * sh.r, 0.19, sh.z + v * sh.r], i * 12 + k * 3);
        uv.set([(u + 1) / 2, (v + 1) / 2], i * 8 + k * 2);
        alpha[i * 4 + k] = sh.a;
      });
      const b = i * 4;
      idx.set([b, b + 2, b + 1, b, b + 3, b + 2], i * 6); // faces point up
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('shade', new THREE.BufferAttribute(alpha, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x000000,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -10,
      polygonOffsetUnits: -20,
    });
    // Per-spot darkness from the 'shade' attribute (trees darker than bushes).
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float shade;\nvarying float vShade;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vShade;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = texture2D( map, vMapUv ).a * vShade;');
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'vegetation-shadows';
    mesh.renderOrder = 2;
    scene.add(mesh);
  }

  console.log(
    `Vegetation: ${map.trees.length} trees, ${map.bushes.length} bushes, ${map.beds.length} flower beds | ` +
      `${tiles.size} tiles, ${vertices} vertices | ${Math.round(performance.now() - started)} ms`
  );
  data.vegetation = map; // drawn on the minimap and the full map (mapDraw.js)
  return { group, trunks, map };
}
