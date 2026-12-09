// Player collision on the ground plane (x/z), using building footprints and the
// campus boundary from campus.json. A grid makes each check look only at the
// walls near the player.

const CELL = 16; // grid cell size (m)
const MAX_STEP = 0.2; // move in small steps so fast movement can't skip a wall

const cellKey = (cx, cz) => (cx + 10000) * 20000 + (cz + 10000);

function pointInPolygon(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i];
    const [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function createCollision(data, { radius = 0.4 } = {}) {
  const grid = new Map(); // key -> { segs: [], polys: [] }
  const cell = (cx, cz) => {
    const k = cellKey(cx, cz);
    let c = grid.get(k);
    if (!c) grid.set(k, (c = { segs: [], polys: [] }));
    return c;
  };
  const forCells = (minX, minZ, maxX, maxZ, fn) => {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++)
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) fn(cell(cx, cz));
  };

  // Walls: every edge of a polygon, stored in each cell it (plus the player radius) touches.
  // h = wall height, used by the camera ray (boundary walls have h = 0: invisible).
  const addRing = (ring, h) => {
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i];
      const [bx, bz] = ring[(i + 1) % ring.length];
      const seg = { ax, az, bx, bz, h };
      forCells(
        Math.min(ax, bx) - radius, Math.min(az, bz) - radius,
        Math.max(ax, bx) + radius, Math.max(az, bz) + radius,
        (c) => c.segs.push(seg)
      );
    }
  };

  for (const b of data.buildings) {
    addRing(b.polygon, b.height);
    const xs = b.polygon.map((p) => p[0]);
    const zs = b.polygon.map((p) => p[1]);
    forCells(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (c) =>
      c.polys.push(b.polygon)
    );
  }

  const boundary = data.boundary?.polygon || null;
  if (boundary) addRing(boundary, 0);

  const cellAt = (x, z) => grid.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));

  // True if (x, z) is inside a building or outside the campus.
  function isBlocked(x, z) {
    if (boundary && !pointInPolygon(boundary, x, z)) return true;
    const c = cellAt(x, z);
    return !!c && c.polys.some((p) => pointInPolygon(p, x, z));
  }

  // Push a circle at p out of any wall it overlaps. Pushing straight out of the
  // wall is what makes the player slide along it instead of stopping dead.
  function pushOut(p) {
    for (let iter = 0; iter < 4; iter++) {
      const c = cellAt(p.x, p.z);
      if (!c) return;
      let moved = false;
      for (const s of c.segs) {
        const dx = s.bx - s.ax, dz = s.bz - s.az;
        const len2 = dx * dx + dz * dz || 1e-9;
        const t = Math.max(0, Math.min(1, ((p.x - s.ax) * dx + (p.z - s.az) * dz) / len2));
        const qx = s.ax + t * dx, qz = s.az + t * dz;
        let nx = p.x - qx, nz = p.z - qz;
        const d = Math.hypot(nx, nz);
        if (d >= radius) continue;
        if (d > 1e-6) {
          nx /= d; nz /= d;
        } else {
          const l = Math.sqrt(len2);
          nx = -dz / l; nz = dx / l;
        }
        p.x += nx * (radius - d);
        p.z += nz * (radius - d);
        moved = true;
      }
      if (!moved) return;
    }
  }

  // Move from pos by (dx, dz); returns the new position after sliding along walls.
  function move(pos, dx, dz) {
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(dist / MAX_STEP));
    const p = { x: pos.x, z: pos.z };
    for (let i = 0; i < steps; i++) {
      const next = { x: p.x + dx / steps, z: p.z + dz / steps };
      pushOut(next);
      if (isBlocked(next.x, next.z)) break; // never end up inside a building / outside campus
      p.x = next.x;
      p.z = next.z;
    }
    return p;
  }

  // Distance along a 3D ray (unit direction) to the first building wall, or maxDist.
  // Used to pull the camera in when a building is between it and the player.
  function raycastWalls(ox, oy, oz, dx, dy, dz, maxDist) {
    let best = maxDist;
    const ex = ox + dx * maxDist, ez = oz + dz * maxDist;
    const seen = new Set();
    forCellsExisting(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez), (c) => {
      for (const s of c.segs) {
        if (s.h <= 0 || seen.has(s)) continue;
        seen.add(s);
        // Solve o + d*t = a + (b - a)*u in x/z
        const sx = s.bx - s.ax, sz = s.bz - s.az;
        const den = dx * sz - dz * sx;
        if (Math.abs(den) < 1e-9) continue;
        const wx = s.ax - ox, wz = s.az - oz;
        const t = (wx * sz - wz * sx) / den;
        const u = (wx * dz - wz * dx) / den;
        if (t <= 0 || t >= best || u < 0 || u > 1) continue;
        if (oy + dy * t <= s.h) best = t;
      }
    });
    return best;
  }

  function forCellsExisting(minX, minZ, maxX, maxZ, fn) {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++)
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const c = grid.get(cellKey(cx, cz));
        if (c) fn(c);
      }
  }

  return { radius, move, isBlocked, raycastWalls, boundary };
}
