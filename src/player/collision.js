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

// extraPolygons: more footprints to block (e.g. the flag's plinth), height 2 m.
// trunks: tree trunks (environment.js). They stop the player but not the camera.
// walls: [[a, b], ...] wall pieces along the boundary (gaps at the gates) and
// wallHeight: their height. They only stop the camera: the boundary line itself
// stops the player everywhere, gates included.
// floors: [{ polygon, y } or { polygon, at(x, z) }] places where the floor is higher than
// the ground (steps, raised floors, rows of seats); the first one containing a point wins.
export function createCollision(data, { radius = 0.4, extraPolygons = [], trunks = [], walls = [], wallHeight = 0, floors = [] } = {}) {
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
  // h / minH = wall top / bottom, used by the camera ray (boundary walls have h = 0: invisible).
  // walk = false: the wall starts above head height (roof over a passage), so the player
  // walks under it, but it still blocks the camera.
  const addSeg = ([ax, az], [bx, bz], h, minH = 0, walk = true) => {
    const seg = { ax, az, bx, bz, h, minH, walk };
    forCells(
      Math.min(ax, bx) - radius, Math.min(az, bz) - radius,
      Math.max(ax, bx) + radius, Math.max(az, bz) + radius,
      (c) => c.segs.push(seg)
    );
  };
  const addRing = (ring, h, minH = 0, walk = true) => {
    for (let i = 0; i < ring.length; i++) addSeg(ring[i], ring[(i + 1) % ring.length], h, minH, walk);
  };

  const addBlocker = (polygon, h) => {
    addRing(polygon, h);
    const xs = polygon.map((p) => p[0]);
    const zs = polygon.map((p) => p[1]);
    forCells(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (c) =>
      c.polys.push(polygon)
    );
  };
  const ceilings = []; // undersides of roofs over passages (few, checked directly)
  for (const b of data.buildings) {
    if (b.minHeight > 0) {
      addRing(b.polygon, b.height, b.minHeight, false);
      ceilings.push({ polygon: b.polygon, y: b.minHeight });
    } else addBlocker(b.polygon, b.height);
  }
  for (const p of extraPolygons) addBlocker(p, 2);
  for (const p of trunks) addBlocker(p, 0); // h = 0: the camera ray ignores them

  const boundary = data.boundary?.polygon || null;
  if (boundary) addRing(boundary, 0); // h = 0: the camera looks out through the gates
  for (const [a, b] of walls) addSeg(a, b, wallHeight, 0, false);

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
        if (!s.walk) continue;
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
        const y = oy + dy * t;
        if (y <= s.h && y >= s.minH) best = t;
      }
    });
    // Ray going up into the ceiling of a passage (camera would end up inside the roof).
    if (dy > 0) {
      for (const c of ceilings) {
        const t = (c.y - oy) / dy;
        if (t > 0 && t < best && pointInPolygon(c.polygon, ox + dx * t, oz + dz * t)) best = t;
      }
    }
    return best;
  }

  function forCellsExisting(minX, minZ, maxX, maxZ, fn) {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++)
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const c = grid.get(cellKey(cx, cz));
        if (c) fn(c);
      }
  }

  // Nearest open spot to (x, z), at least minDist away (rings of 16 points, 3 m apart).
  // Open = not inside anything, with 1.2 m of room around it.
  function findFreeSpot(x, z, minDist = 0) {
    const roomy = (px, pz) =>
      !isBlocked(px, pz) &&
      [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([ox, oz]) => !isBlocked(px + ox, pz + oz));
    for (let r = minDist; r <= minDist + 150; r += 3) {
      const steps = r === 0 ? 1 : 16;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (roomy(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  }

  // Height of the floor at (x, z): 0 on open ground.
  const floorList = floors.map((f) => {
    const xs = f.polygon.map((p) => p[0]), zs = f.polygon.map((p) => p[1]);
    return { ...f, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  function floorAt(x, z) {
    for (const f of floorList) {
      const [x0, z0, x1, z1] = f.box;
      if (x < x0 || x > x1 || z < z0 || z > z1 || !pointInPolygon(f.polygon, x, z)) continue;
      return f.at ? f.at(x, z) : f.y;
    }
    return 0;
  }

  return { radius, move, isBlocked, raycastWalls, findFreeSpot, floorAt, boundary };
}
