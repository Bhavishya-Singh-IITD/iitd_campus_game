// White lane markings on Main Road (roads with `markings` from overrides.js MAIN_ROAD):
// - a dashed line down the middle (3 m paint, 4.5 m gap)
// - a solid line along both edges, broken where another road or footpath joins.
// The dashes leave a gap where "MAIN ROAD" is painted (groundText.js textSpots).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { roadWidth } from './campus.js';

const Y = 0.17; // above roads (0.12) and footpaths (0.15), under the road text (0.2)
const DASH = 3; // m of paint
const GAP = 4.5; // m between dashes
const CENTRE_WIDTH = 0.18; // m
const EDGE_WIDTH = 0.15; // m
const EDGE_INSET = 0.35; // m from the road edge
const EDGE_PIECE = 1; // m: edge lines are built from short pieces, so junctions can be left open
const END_CLEAR = 6; // m without dashes at both ends of a road (roundabouts, joins)

// A road as a walkable line: total length and the point, direction and half width at s m.
function lineOf(road) {
  const pts = road.points;
  const w = roadWidth(road);
  const widthAt = (i) => (Array.isArray(w) ? w[i] : w);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  let k = 0;
  function at(s) {
    s = Math.max(0, Math.min(total, s));
    if (s < cum[k]) k = 0;
    while (k < pts.length - 2 && cum[k + 1] < s) k++;
    const len = cum[k + 1] - cum[k] || 1;
    const t = (s - cum[k]) / len;
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
    return {
      x: ax + (bx - ax) * t,
      z: az + (bz - az) * t,
      dx: (bx - ax) / len,
      dz: (bz - az) / len,
      half: (widthAt(k) + (widthAt(k + 1) - widthAt(k)) * t) / 2,
    };
  }
  return { total, at };
}

function segDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

export function createRoadMarkings(scene, data, { avoid = [] } = {}) {
  const marked = data.roads.filter((r) => r.markings && !r.hidden && r.points.length > 1);
  if (!marked.length) return null;

  // Other roads and footpaths, in a grid, to find junctions along the edge lines.
  const CELL = 20;
  const grid = new Map();
  const keyOf = (cx, cz) => `${cx},${cz}`;
  for (const r of data.roads) {
    if (r.hidden || r.markings) continue;
    const w = roadWidth(r);
    const half = (Array.isArray(w) ? Math.max(...w) : w) / 2;
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i], [bx, bz] = r.points[i + 1];
      const seg = { ax, az, bx, bz, half };
      for (let cx = Math.floor((Math.min(ax, bx) - half) / CELL); cx <= Math.floor((Math.max(ax, bx) + half) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - half) / CELL); cz <= Math.floor((Math.max(az, bz) + half) / CELL); cz++) {
          const k = keyOf(cx, cz);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(seg);
        }
    }
  }
  // A road or footpath joining at (x, z). Ones running alongside (nearly parallel to
  // direction dx, dz) don't count: they don't cross the edge line.
  const onOtherRoad = (x, z, dx, dz) =>
    (grid.get(keyOf(Math.floor(x / CELL), Math.floor(z / CELL))) || []).some((s) => {
      if (segDistance(x, z, s.ax, s.az, s.bx, s.bz) >= s.half + 0.6) return false;
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
      return Math.abs(((s.bx - s.ax) * dx + (s.bz - s.az) * dz) / len) < 0.85;
    });
  // Inside a "MAIN ROAD" text (a little bigger than the text).
  const underText = (x, z) =>
    avoid.some((t) => {
      const rx = x - t.x, rz = z - t.z;
      const along = rx * t.dx + rz * t.dz, across = -rx * t.dz + rz * t.dx;
      return Math.abs(along) < t.halfLength + 0.8 && Math.abs(across) < t.halfWidth + 0.4;
    });

  const pos = [];
  const idx = [];
  // One painted strip from s0 to s1, `offset` m to the left of the middle line (- = right).
  function strip(line, s0, s1, offset, width, edge) {
    const n = Math.max(1, Math.ceil((s1 - s0) / 1.5));
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = line.at(s0 + ((s1 - s0) * i) / n);
      const nx = -p.dz, nz = p.dx; // left of the direction of travel
      const o = edge ? Math.sign(offset) * (p.half - EDGE_INSET) : offset;
      const cx = p.x + nx * o, cz = p.z + nz * o;
      pos.push(cx + nx * width / 2, Y, cz + nz * width / 2, cx - nx * width / 2, Y, cz - nz * width / 2);
    }
    for (let i = 0; i < n; i++) {
      const a = base + 2 * i;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  let dashes = 0, edges = 0;
  for (const road of marked) {
    const line = lineOf(road);
    // Middle: dashes
    for (let s = END_CLEAR; s + DASH <= line.total - END_CLEAR; s += DASH + GAP) {
      const mid = line.at(s + DASH / 2);
      if (underText(mid.x, mid.z)) continue;
      strip(line, s, s + DASH, 0, CENTRE_WIDTH, false);
      dashes++;
    }
    // Edges: solid, broken at junctions
    for (const side of [1, -1]) {
      let runStart = null;
      const flush = (end) => {
        if (runStart != null && end - runStart > 0.5) {
          strip(line, runStart, end, side, EDGE_WIDTH, true);
          edges++;
        }
        runStart = null;
      };
      for (let s = 0; s < line.total; s += EDGE_PIECE) {
        const e = Math.min(line.total, s + EDGE_PIECE);
        const p = line.at((s + e) / 2);
        const o = side * (p.half - EDGE_INSET);
        const free = !onOtherRoad(p.x - p.dz * o, p.z + p.dx * o, p.dx, p.dz);
        if (free && runStart == null) runStart = s;
        if (!free) flush(s);
      }
      flush(line.total);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({
      color: 0xf4f4f0,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -12,
    })
  );
  mesh.name = 'road-markings';
  scene.add(mesh);
  console.log(`Road markings: ${dashes} dashes, ${edges} edge lines on ${marked.length} road pieces`);
  return mesh;
}
