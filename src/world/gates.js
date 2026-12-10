// Gates on the campus wall (data.gateways, from overrides.js GATES). Each gate:
// two pillars on the wall line, a beam across the top with a name board on both
// sides ("GATE 1" + its name), iron gates swung open into the campus along the
// sides of the road, and a small guard cabin. The wall has an opening between the
// pillars (boundary.js). Sizes and colours are a game choice, not measured.
//
// Local frame of a gate: x = along the wall, z = into the campus, y = up.

import { box, mergeParts, frameMatrix, frameToWorld, signTexture, signPlane, signMesh } from './shapes.js';
import { pointInPolygon } from '../game/places.js';

const PILLAR = 1.4; // m, square pillar
const PILLAR_H = 6.6;
const BEAM_H = 1.2;
const LEAF_H = 2.2; // iron gate height
const WALL_T = 0.4; // wall thickness (boundary.js): the pillars stand on the wall's centre line
const BOARD_H = 1.0; // name board, 1024 x 200 px texture
const BOARD_W = BOARD_H * (1024 / 200);
const CABIN = { w: 2.4, h: 2.6, d: 2.4 };

const COLORS = {
  pillar: 0xb4654a, // red sandstone look
  trim: 0xeadfc8,
  iron: 0x2f3438,
  cabin: 0xf1ede4,
  roof: 0x7b4a36,
  glass: 0x3a4652,
  door: 0x6b4a32,
};

const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Iron gate leaf standing along local z (from z0 to z1) at x: rails and thin bars.
function leaf(parts, x, z0, z1) {
  const len = z1 - z0;
  for (const y of [0.25, LEAF_H * 0.55, LEAF_H]) parts.push(box(0.07, 0.08, len, x, y, (z0 + z1) / 2, COLORS.iron));
  for (const z of [z0 + 0.04, z1 - 0.04]) parts.push(box(0.09, LEAF_H, 0.09, x, LEAF_H / 2 + 0.05, z, COLORS.iron));
  const barH = LEAF_H - 0.25;
  for (let z = z0 + 0.18; z < z1 - 0.1; z += 0.16) {
    parts.push(box(0.03, barH, 0.03, x, 0.25 + barH / 2, z, COLORS.iron));
  }
}

// Guard cabin centred at (cx, cz); `toRoad` = -1 or 1, the side (along x) facing the road.
function cabin(parts, cx, cz, toRoad) {
  const { w, h, d } = CABIN;
  parts.push(box(w, h, d, cx, h / 2, cz, COLORS.cabin));
  parts.push(box(w + 0.6, 0.18, d + 0.6, cx, h + 0.09, cz, COLORS.roof));
  parts.push(box(0.04, 0.9, 1.3, cx + toRoad * (w / 2 + 0.01), 1.55, cz, COLORS.glass)); // window to the road
  parts.push(box(0.9, 2.0, 0.04, cx, 1.0, cz + d / 2 + 0.01, COLORS.door)); // door, campus side
}

export function createGates(scene, data) {
  const parts = [];
  const colliders = [];
  const ring = data.boundary?.polygon;
  const buildings = data.buildings.filter((b) => !b.minHeight);

  for (const g of data.gateways || []) {
    const matrix = frameMatrix(g.theta, g.x, g.z);
    const toWorld = frameToWorld(g.theta, g.x, g.z);
    const half = g.width / 2;
    const zc = -WALL_T / 2; // the wall stands just outside the boundary line
    const mine = [];

    for (const side of [-1, 1]) {
      const px = side * (half + PILLAR / 2);
      mine.push(box(PILLAR, PILLAR_H, PILLAR, px, PILLAR_H / 2, zc, COLORS.pillar));
      mine.push(box(PILLAR + 0.3, 0.35, PILLAR + 0.3, px, PILLAR_H + 0.17, zc, COLORS.trim)); // cap
      mine.push(box(PILLAR + 0.2, 0.4, PILLAR + 0.2, px, 0.2, zc, COLORS.trim)); // plinth
      colliders.push(rect(px - PILLAR / 2, px + PILLAR / 2, zc - PILLAR / 2, zc + PILLAR / 2).map(toWorld));

      // Gate leaf, open: hinged at the pillar, lying along the side of the road
      const lx = side * (half - 0.1);
      const z0 = zc + PILLAR / 2, z1 = z0 + half - 0.2;
      leaf(mine, lx, z0, z1);
      colliders.push(rect(lx - 0.08, lx + 0.08, z0, z1).map(toWorld));
    }

    // Beam with a trim on top
    const beamY = PILLAR_H - 0.1 - BEAM_H / 2;
    mine.push(box(g.width + 2 * PILLAR, BEAM_H, 1.0, 0, beamY, zc, COLORS.pillar));
    mine.push(box(g.width + 2 * PILLAR, 0.15, 1.1, 0, beamY + BEAM_H / 2 + 0.07, zc, COLORS.trim));

    // Guard cabin beside a pillar on the campus side, where it doesn't run into a building.
    const cx = half + PILLAR + 0.3 + CABIN.w / 2, cz = CABIN.d / 2 + 1.2;
    for (const side of [1, -1]) {
      const foot = rect(side * cx - CABIN.w / 2, side * cx + CABIN.w / 2, cz - CABIN.d / 2, cz + CABIN.d / 2).map(toWorld);
      const free = foot.every(([x, z]) =>
        (!ring || pointInPolygon(ring, x, z)) && !buildings.some((b) => pointInPolygon(b.polygon, x, z))
      );
      if (!free) continue;
      cabin(mine, side * cx, cz, -side);
      colliders.push(foot);
      break;
    }

    mine.forEach((p) => p.applyMatrix4(matrix));
    parts.push(...mine);

    // Name board on both faces of the beam (outside and inside), one mesh per gate
    const tex = signTexture(g.name.toUpperCase(), g.title ? g.title.toUpperCase() : null);
    const front = signPlane(BOARD_W, BOARD_H, 0, beamY, zc - 0.52, Math.PI); // faces out of the campus
    const back = signPlane(BOARD_W, BOARD_H, 0, beamY, zc + 0.52); // faces into the campus
    scene.add(signMesh(tex, [front, back], matrix, `${g.name} board`));
  }

  if (parts.length) scene.add(mergeParts(parts, null, 'gates'));
  return { colliders };
}
