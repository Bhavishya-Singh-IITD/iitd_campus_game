// Campus boundary in the 3D view:
// - insideCampus(data): only the buildings, grounds and roads inside the campus
//   boundary (roads are cut where they cross it). The 3D world is built from this;
//   the minimap and the full map still get the whole data.
// - createBoundaryWall(scene, data): a wall standing along the boundary, just
//   outside it, so nothing inside the campus is covered by it.
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPolygon } from '../game/places.js';

export const WALL_HEIGHT = 2.5; // m (game choice, not measured)
const WALL_THICKNESS = 0.4; // m
const WALL_COLOR = 0xd8c8a8; // light cream

// At least half of the shape's corners inside the boundary = inside.
function mostlyInside(ring, polygon) {
  const n = polygon.filter(([x, z]) => pointInPolygon(ring, x, z)).length;
  return n * 2 >= polygon.length;
}

// Where segment a-b crosses the boundary: list of t (0..1) along a-b.
function crossings(ring, a, b) {
  const ts = [];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    const ex = q[0] - p[0], ez = q[1] - p[1];
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const wx = p[0] - a[0], wz = p[1] - a[1];
    const t = (wx * ez - wz * ex) / den;
    const u = (wx * dz - wz * dx) / den;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
  }
  return ts.sort((m, n) => m - n);
}

// Cuts a road (polyline) to the parts inside the boundary. Returns a list of polylines.
function clipPolyline(ring, points) {
  const pieces = [];
  let current = null;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const cuts = [0, ...crossings(ring, a, b), 1];
    for (let k = 0; k < cuts.length - 1; k++) {
      const t0 = cuts[k], t1 = cuts[k + 1];
      const mid = lerp(a, b, (t0 + t1) / 2);
      if (pointInPolygon(ring, mid[0], mid[1])) {
        const p0 = t0 === 0 ? a : lerp(a, b, t0);
        const p1 = t1 === 1 ? b : lerp(a, b, t1);
        if (!current) pieces.push((current = [p0]));
        current.push(p1);
      } else {
        current = null;
      }
    }
  }
  return pieces.filter((p) => p.length >= 2);
}

export function insideCampus(data) {
  const ring = data.boundary?.polygon;
  if (!ring) return data;
  const roads = [];
  for (const r of data.roads) {
    for (const points of clipPolyline(ring, r.points)) roads.push({ ...r, points });
  }
  return {
    ...data,
    buildings: data.buildings.filter((b) => mostlyInside(ring, b.polygon)),
    grounds: (data.grounds || []).filter((g) => mostlyInside(ring, g.polygon)),
    roads,
  };
}

// One wall piece per boundary edge, on the outer side of the line. Each piece is a
// little longer than its edge so the corners close up. All merged into one mesh.
export function createBoundaryWall(scene, data) {
  const ring = data.boundary?.polygon;
  if (!ring) return null;
  const geos = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    // Sideways direction that points out of the campus.
    let nx = dz / len, nz = -dx / len;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (pointInPolygon(ring, mx + nx * 0.5, mz + nz * 0.5)) {
      nx = -nx;
      nz = -nz;
    }
    const geo = new THREE.BoxGeometry(len + WALL_THICKNESS * 2, WALL_HEIGHT, WALL_THICKNESS);
    geo.rotateY(-Math.atan2(dz, dx));
    geo.translate(mx + (nx * WALL_THICKNESS) / 2, WALL_HEIGHT / 2, mz + (nz * WALL_THICKNESS) / 2);
    geos.push(geo);
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshLambertMaterial({ color: WALL_COLOR }));
  mesh.name = 'boundary-wall';
  geos.forEach((g) => g.dispose());
  scene.add(mesh);
  return mesh;
}
