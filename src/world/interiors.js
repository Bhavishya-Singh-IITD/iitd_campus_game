// Rooms inside buildings (overrides.js INTERIORS). overrides.js cuts the rooms and
// lanes out of the buildings; here each room gets its own lighter colours (walls,
// floor, ceiling), furniture, and a name board over its door:
// - CCD (cafe): counter with a coffee machine, small tables with chairs, cups of coffee
// - CSC (computer room): desks with computers, keyboards and chairs
// Furniture layout is a game choice, not the real rooms.
// Also the name boards over openings where a lane comes out of a building
// (data.signs, e.g. "Security Office" over the lane to BT Lawn).
//
// Local frame = the interior's frame: x = a (along), z = s (sideways, + = north), y = up.

import * as THREE from 'three';
import { box, ceiling, cylinder, mergeParts, frameMatrix, frameToWorld, signTexture, signPlane, signMesh } from './shapes.js';

const STYLE = {
  cafe: { wall: 0xf4e7d4, floor: 0xd6b48c, ceiling: 0xfbf6ee, sign: { bg: '#5a2d1a', fg: '#fff6e8', border: '#e8c79a' } },
  computers: { wall: 0xe6eef7, floor: 0xa3acb5, ceiling: 0xf6f8fb, sign: { bg: '#123a5c', fg: '#ffffff', border: '#9cc8ea' } },
};
// Boards over lane openings: same look as the gate name boards (navy, white text, gold border).
const EXIT_SIGN = { bg: '#16325c', fg: '#ffffff', border: '#d9b44a', width: 1400, height: 260 };
const LINING = 0.04; // m, thickness of the coloured wall / floor / ceiling layer
const SIGN_TEX = { width: 1024, height: 300 };

const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const overlap = (p, q) => Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 0.01;

// ---------- Room shell: coloured layer on the walls, floor and ceiling ----------
// Doors (door voids crossing a wall of the room) are left open, with a strip above them.
function shell(parts, v, doors, style) {
  const [a0, a1] = v.a, [s0, s1] = v.s, h = v.height;
  const t = LINING, i = 0.01 + LINING / 2; // layer centre, just in front of the wall
  parts.push(box(a1 - a0, t, s1 - s0, (a0 + a1) / 2, t / 2, (s0 + s1) / 2, style.floor));
  parts.push(ceiling(a1 - a0, s1 - s0, (a0 + a1) / 2, h - 0.02, (s0 + s1) / 2, style.ceiling));

  // Each wall: fixed coordinate on one axis, running along the other.
  const walls = [
    { axis: 'a', at: a0, inward: 1, span: [s0, s1] },
    { axis: 'a', at: a1, inward: -1, span: [s0, s1] },
    { axis: 's', at: s0, inward: 1, span: [a0, a1] },
    { axis: 's', at: s1, inward: -1, span: [a0, a1] },
  ];
  for (const w of walls) {
    const other = w.axis === 'a' ? 's' : 'a';
    const gaps = doors
      .filter((d) => d[w.axis][0] < w.at && w.at < d[w.axis][1] && overlap(d[other], w.span))
      .map((d) => ({ lo: Math.max(d[other][0], w.span[0]), hi: Math.min(d[other][1], w.span[1]), top: d.height }))
      .sort((p, q) => p.lo - q.lo);
    const piece = (lo, hi, y0, y1) => {
      if (hi - lo < 0.01 || y1 - y0 < 0.01) return;
      const c = w.at + w.inward * i, m = (lo + hi) / 2, y = (y0 + y1) / 2;
      parts.push(w.axis === 'a'
        ? box(t, y1 - y0, hi - lo, c, y, m, style.wall)
        : box(hi - lo, y1 - y0, t, m, y, c, style.wall));
    };
    let from = w.span[0];
    for (const g of gaps) {
      piece(from, g.lo, 0, h);
      piece(g.lo, g.hi, g.top, h); // above the door
      from = g.hi;
    }
    piece(from, w.span[1], 0, h);
  }
}

// ---------- Furniture ----------
function chair(parts, x, z, backDir, color) {
  // backDir: [dx, dz] from the seat centre towards the backrest
  parts.push(box(0.42, 0.05, 0.42, x, 0.46, z, color));
  for (const [ox, oz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    parts.push(box(0.04, 0.44, 0.04, x + ox, 0.22, z + oz, 0x3a3a3a));
  }
  const bx = x + backDir[0] * 0.19, bz = z + backDir[1] * 0.19;
  parts.push(backDir[0] ? box(0.05, 0.45, 0.42, bx, 0.72, bz, color) : box(0.42, 0.45, 0.05, bx, 0.72, bz, color));
}

function coffeeCup(parts, x, y, z) {
  parts.push(cylinder(0.075, 0.075, 0.012, x, y + 0.006, z, 0xf7f3ec, 16)); // saucer
  parts.push(cylinder(0.045, 0.038, 0.085, x, y + 0.055, z, 0xfafafa, 14)); // cup
  parts.push(cylinder(0.04, 0.04, 0.005, x, y + 0.097, z, 0x5a3418, 14)); // coffee
}

function cafeTable(parts, colliders, x, z) {
  parts.push(cylinder(0.45, 0.45, 0.04, x, 0.76, z, 0x5c3a24, 20));
  parts.push(cylinder(0.05, 0.05, 0.72, x, 0.38, z, 0x333333, 8));
  parts.push(cylinder(0.25, 0.25, 0.03, x, 0.015, z, 0x333333, 16));
  chair(parts, x - 0.75, z, [-1, 0], 0x8a5a3a);
  chair(parts, x + 0.75, z, [1, 0], 0x8a5a3a);
  coffeeCup(parts, x - 0.18, 0.78, z + 0.08);
  coffeeCup(parts, x + 0.2, 0.78, z - 0.1);
  colliders.push(rect(x - 0.5, x + 0.5, z - 0.5, z + 0.5));
}

// CCD: counter along the back wall, three small tables.
function cafe(parts, colliders, v) {
  const [, a1] = v.a, [, s1] = v.s;
  const c0 = a1 - 5.8, c1 = a1 - 0.5; // counter ends
  const cz = s1 - 0.9;
  parts.push(box(c1 - c0, 1.0, 0.8, (c0 + c1) / 2, 0.5, cz, 0x6b3e26));
  parts.push(box(c1 - c0 + 0.1, 0.06, 0.95, (c0 + c1) / 2, 1.03, cz, 0xe9e2d6));
  parts.push(box(0.7, 0.55, 0.5, c1 - 0.8, 1.06 + 0.275, cz + 0.05, 0x3a3a3a)); // coffee machine
  parts.push(box(0.5, 0.06, 0.3, c1 - 0.8, 1.06 + 0.03, cz - 0.2, 0x9a9a9a)); // its drip tray
  for (let k = 0; k < 3; k++) coffeeCup(parts, c0 + 0.8 + k * 0.3, 1.06, cz - 0.2);
  colliders.push(rect(c0 - 0.05, c1 + 0.05, cz - 0.48, cz + 0.48));

  const [a0] = v.a, [s0] = v.s;
  cafeTable(parts, colliders, a0 + 1.5, s0 + 2.2);
  cafeTable(parts, colliders, a0 + 1.5, s1 - 1.8);
  cafeTable(parts, colliders, a1 - 1.8, s0 + 2.2);
}

// One computer on a desk at height y, the screen facing `face` (+1 / -1 along x).
function computer(parts, x, y, z, face) {
  const back = x - face * 0.08;
  parts.push(box(0.18, 0.015, 0.22, back, y + 0.008, z, 0x2a2a2a)); // stand base
  parts.push(box(0.04, 0.14, 0.04, back, y + 0.08, z, 0x2a2a2a)); // stand
  parts.push(box(0.05, 0.38, 0.6, back, y + 0.33, z, 0x1f1f1f)); // monitor
  parts.push(box(0.01, 0.32, 0.53, back + face * 0.03, y + 0.33, z, 0x5aaee8)); // screen
  parts.push(box(0.16, 0.02, 0.45, x + face * 0.22, y + 0.01, z, 0x2d2d2d)); // keyboard
}

function officeChair(parts, x, z, backDir) {
  parts.push(cylinder(0.26, 0.26, 0.04, x, 0.04, z, 0x222222, 10));
  parts.push(cylinder(0.03, 0.03, 0.42, x, 0.25, z, 0x444444, 6));
  parts.push(box(0.46, 0.07, 0.46, x, 0.48, z, 0x1f3a5f));
  parts.push(box(0.06, 0.5, 0.44, x + backDir * 0.22, 0.8, z, 0x1f3a5f));
}

function desk(parts, colliders, x0, x1, z0, z1) {
  const y = 0.74;
  parts.push(box(x1 - x0, 0.04, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, 0xd8d2c4));
  const n = Math.max(2, Math.round((z1 - z0) / 3) + 1);
  for (let k = 0; k < n; k++) {
    const z = z0 + 0.03 + ((z1 - z0 - 0.06) * k) / (n - 1);
    parts.push(box(x1 - x0 - 0.05, y - 0.02, 0.04, (x0 + x1) / 2, (y - 0.02) / 2, z, 0xbdb6a6)); // side panel
  }
  colliders.push(rect(x0, x1, z0, z1));
  return y + 0.02;
}

// CSC: a long desk along the west wall and a two-sided desk in the middle.
function computerRoom(parts, colliders, v) {
  const [a0, a1] = v.a, [s0, s1] = v.s;
  // Wall desk: users sit on its east side, screens face east (-x)
  const wx0 = a1 - 0.85, wx1 = a1 - 0.05;
  const top = desk(parts, colliders, wx0, wx1, s0 + 0.4, s1 - 0.4);
  for (let z = s0 + 1.5; z < s1 - 0.6; z += 2.2) {
    computer(parts, (wx0 + wx1) / 2 + 0.1, top, z, -1);
    parts.push(box(0.2, 0.42, 0.42, wx1 - 0.2, 0.21, z + 0.5, 0x2a2a2a)); // computer box under the desk
    officeChair(parts, wx0 - 0.55, z, -1);
  }
  // Middle desk, both sides
  const mx0 = a0 + 1.8, mx1 = mx0 + 1.4, mz0 = s0 + 1.0, mz1 = s0 + 8.5;
  const mtop = desk(parts, colliders, mx0, mx1, mz0, mz1);
  parts.push(box(0.04, 0.35, mz1 - mz0, (mx0 + mx1) / 2, mtop + 0.175, (mz0 + mz1) / 2, 0x8fa3b5)); // divider
  for (let z = mz0 + 1.0; z < mz1 - 0.5; z += 2.4) {
    computer(parts, mx0 + 0.32, mtop, z, -1);
    computer(parts, mx1 - 0.32, mtop, z, 1);
    officeChair(parts, mx0 - 0.5, z, -1);
    officeChair(parts, mx1 + 0.5, z, 1);
  }
}

// ---------- Name board over the door, on the lane / passage side ----------
function doorSign(v, doors, style) {
  const door = doors.find((d) => {
    for (const [axis, other] of [['a', 's'], ['s', 'a']]) {
      for (const at of v[axis]) if (d[axis][0] < at && at < d[axis][1] && overlap(d[other], v[other])) return true;
    }
    return false;
  });
  if (!door) return null;
  const tex = signTexture(v.room.name, null, { ...style.sign, ...SIGN_TEX });
  const w = 2.2, h = w * (SIGN_TEX.height / SIGN_TEX.width), y = door.height + 0.55;
  // Outer face of the door's wall = the door end that lies outside the room.
  if (door.s[0] < v.s[0] && v.s[0] < door.s[1]) return { tex, plane: signPlane(w, h, (door.a[0] + door.a[1]) / 2, y, door.s[0] + 0.1 - 0.03, Math.PI) };
  if (door.s[0] < v.s[1] && v.s[1] < door.s[1]) return { tex, plane: signPlane(w, h, (door.a[0] + door.a[1]) / 2, y, door.s[1] - 0.1 + 0.03) };
  if (door.a[0] < v.a[0] && v.a[0] < door.a[1]) return { tex, plane: signPlane(w, h, door.a[0] + 0.1 - 0.03, y, (door.s[0] + door.s[1]) / 2, -Math.PI / 2) };
  return { tex, plane: signPlane(w, h, door.a[1] - 0.1 + 0.03, y, (door.s[0] + door.s[1]) / 2, Math.PI / 2) };
}

export function createInteriors(scene, data) {
  const parts = [];
  const colliders = [];
  for (const it of data.interiors || []) {
    const matrix = frameMatrix(it.theta, it.from[0], it.from[1]);
    const toWorld = frameToWorld(it.theta, it.from[0], it.from[1]);
    const doors = it.voids.filter((v) => v.door);
    const mine = [];
    const local = [];
    for (const v of it.voids) {
      if (!v.room) continue;
      const style = STYLE[v.room.type];
      if (!style) continue; // e.g. the lecture hall: built by lhc.js
      shell(mine, v, doors, style);
      if (v.room.type === 'cafe') cafe(mine, local, v);
      if (v.room.type === 'computers') computerRoom(mine, local, v);
      const sign = doorSign(v, doors, style);
      if (sign) scene.add(signMesh(sign.tex, [sign.plane], matrix, `${v.room.name} board`));
    }
    mine.forEach((p) => p.applyMatrix4(matrix));
    parts.push(...mine);
    colliders.push(...local.map((poly) => poly.map(toWorld)));
  }
  if (parts.length) scene.add(mergeParts(parts, null, 'rooms'));

  // Boards over lane openings, flat on the outside wall (see overrides.js exitSign).
  for (const sg of data.signs || []) {
    const tex = signTexture(sg.name, null, EXIT_SIGN);
    const h = sg.width * (EXIT_SIGN.height / EXIT_SIGN.width);
    const plane = signPlane(sg.width, h, 0, sg.bottom + h / 2, 0);
    const matrix = new THREE.Matrix4()
      .makeTranslation(sg.x, 0, sg.z)
      .multiply(new THREE.Matrix4().makeRotationY(Math.atan2(sg.nx, sg.nz)));
    scene.add(signMesh(tex, [plane], matrix, `${sg.name} board`));
  }
  return { colliders };
}
