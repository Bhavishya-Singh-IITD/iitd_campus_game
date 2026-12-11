// Athletic Ground (groundsLayout.js ATHLETIC): a six-lane track with lane lines, finish line,
// lane numbers and staggered 400 m starts; the hockey field inside with its lines and goals;
// shot put in the north end, high jump (fan, mat, uprights) in the south end, long jump
// along the west straight; a covered gallery on the east straight, a judges' stand at the
// finish, hurdles. The fence comes from sportsGrounds.js.
// TODO (owner to verify): track colour (synthetic red here), six lanes, where the field
// events and the gallery are, the gallery's size and roof.
//
// Data axes: x = east (m), z = south (m). Local frame: z along the straights (north to south).

import { paintTexture, surfaceMesh, seeded, grain, line, arc, paintText, lineCollider, boxCollider } from './groundKit.js';
import { goal } from './footballGround.js';

const Y = 0.06;

// A stadium shape as a canvas path (straights along z, half-length `half`)
function stadiumPath(g, half, r) {
  g.beginPath();
  g.moveTo(r, -half);
  g.lineTo(r, half);
  g.arc(0, half, r, 0, Math.PI);
  g.lineTo(-r, -half);
  g.arc(0, -half, r, Math.PI, 2 * Math.PI);
  g.closePath();
}

export function buildAthletic(A, out) {
  const { parts, nets, meshes, colliders, floors } = out;
  const F = A.frame;
  const H = A.half, rIn = A.rIn, rOut = A.rOut, rf = A.rOut + A.fenceOut;
  const [hw, hl] = A.hockey; // 55 x 91.4
  const HX = hw / 2, HZ = hl / 2;
  const ring = A.ground.map(F.toLocal);
  const box = [-(rf + 1), rf + 1, -(H + rf + 1), H + rf + 1];
  const laneR = (n) => rIn + 0.05 + (n - 0.5) * A.lane; // middle of lane n (1..6)
  // Long jump (west side, outside the track), high jump (south end), shot put (north end)
  const LJ = { x: -(rOut + 3.2), z0: 32, board: -10, pit: [-11, -20], w: 1.22, pw: 2.75 };
  const HJ = { z: H + 28.2, front: H + 26.2 };
  const SP = { z: -(H + 16) };

  const tex = paintTexture(...box, 11, (g, k) => {
    const rand = seeded(71);
    const [x0, x1, z0, z1] = box;
    // Apron: plain grass
    g.fillStyle = '#5a9d47';
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
    grain(g, box, k, rand, { dark: 0.15, light: 0.1, blotches: 40 });
    // Track: synthetic red
    stadiumPath(g, H, rOut);
    g.fillStyle = '#b44c34';
    g.fill();
    g.save();
    stadiumPath(g, H, rOut);
    g.clip();
    grain(g, box, k, rand, { dark: 0.14, light: 0.06, blotches: 30 });
    g.restore();
    // Infield: grass with stripes across
    g.save();
    stadiumPath(g, H, rIn);
    g.clip();
    g.fillStyle = '#4d9a3e';
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
    for (let z = -Math.ceil((H + rIn) / 5) * 5, i = 0; z < H + rIn; z += 5, i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,200,0.08)' : 'rgba(0,40,0,0.07)';
      g.fillRect(x0, z, x1 - x0, 5);
    }
    grain(g, box, k, rand, { dark: 0.15, light: 0.1, blotches: 40 });
    // High jump fan (red, like the track) at the south end
    g.beginPath();
    g.moveTo(0, HJ.front);
    g.arc(0, HJ.front, 17, -Math.PI / 2 - 1.15, -Math.PI / 2 + 1.15);
    g.closePath();
    g.fillStyle = '#b44c34';
    g.fill();
    // Shot put: concrete circle and its landing sector lines (north end)
    g.fillStyle = '#b9b5ab';
    g.beginPath(); g.arc(0, SP.z, 1.35, 0, Math.PI * 2); g.fill();
    arc(g, k, 0, SP.z, 1.0675, 0, Math.PI * 2, 0.05);
    for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * ((34.92 / 2) * Math.PI) / 180;
      line(g, k, [[Math.cos(a) * 1.07, SP.z + Math.sin(a) * 1.07], [Math.cos(a) * 14, SP.z + Math.sin(a) * 14]], 0.05);
    }
    g.restore();
    // Lane lines (the innermost one thicker, by the kerb)
    for (let n = 0; n <= A.lanes; n++) {
      stadiumPath(g, H, rIn + 0.05 + n * A.lane);
      g.strokeStyle = '#f4f4ee';
      g.lineWidth = Math.max(n === 0 ? 0.1 : 0.05, 1.1 / k);
      g.stroke();
    }
    // Finish line across the east straight, lane numbers past it
    line(g, k, [[rIn, -36], [rOut, -36]], 0.08);
    for (let n = 1; n <= A.lanes; n++) paintText(g, String(n), laneR(n), -37.4, 0.9, '#f4f4ee');
    // Staggered 400 m starts: lane n starts 2π x 1.22 x (n-1) ahead, round the north bend
    for (let n = 2; n <= A.lanes; n++) {
      const s = 2 * Math.PI * A.lane * (n - 1) - 5.8; // 5.8 m of straight to the bend
      const r = laneR(n), a = 2 * Math.PI - s / r;
      const c = Math.cos(a), sn = Math.sin(a);
      line(g, k, [[c * (r - 0.6), -H + sn * (r - 0.6)], [c * (r + 0.6), -H + sn * (r + 0.6)]], 0.05);
    }
    // Hockey field lines (7.5 cm)
    const W = 0.075;
    line(g, k, [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]], W, undefined, true);
    line(g, k, [[-HX, 0], [HX, 0]], W);
    for (const s of [-1, 1]) {
      const zl = s * HZ;
      line(g, k, [[-HX, zl - s * 22.9], [HX, zl - s * 22.9]], W); // 23 m line
      // shooting circle: quarter circles of 14.63 m round each post, joined by a straight line
      const zr = zl - s * 14.63;
      if (s < 0) {
        arc(g, k, -1.83, zl, 14.63, Math.PI / 2, Math.PI, W);
        arc(g, k, 1.83, zl, 14.63, 0, Math.PI / 2, W);
      } else {
        arc(g, k, -1.83, zl, 14.63, Math.PI, 1.5 * Math.PI, W);
        arc(g, k, 1.83, zl, 14.63, 1.5 * Math.PI, 2 * Math.PI, W);
      }
      line(g, k, [[-1.83, zr], [1.83, zr]], W);
      // broken circle 5 m further out
      g.save();
      g.setLineDash([0.3, 2.7]);
      if (s < 0) {
        arc(g, k, -1.83, zl, 19.63, Math.PI / 2, Math.PI, W);
        arc(g, k, 1.83, zl, 19.63, 0, Math.PI / 2, W);
      } else {
        arc(g, k, -1.83, zl, 19.63, Math.PI, 1.5 * Math.PI, W);
        arc(g, k, 1.83, zl, 19.63, 1.5 * Math.PI, 2 * Math.PI, W);
      }
      line(g, k, [[-1.83, zl - s * 19.63], [1.83, zl - s * 19.63]], W);
      g.restore();
      g.fillStyle = '#f4f4ee';
      g.beginPath(); g.arc(0, zl - s * 6.475, 0.08, 0, Math.PI * 2); g.fill();
    }
    // Long jump: runway, take-off board, sand pit
    g.fillStyle = '#b44c34';
    g.fillRect(LJ.x - LJ.w / 2, LJ.board, LJ.w, LJ.z0 - LJ.board);
    line(g, k, [[LJ.x - LJ.w / 2, LJ.z0], [LJ.x - LJ.w / 2, LJ.board]], 0.05);
    line(g, k, [[LJ.x + LJ.w / 2, LJ.z0], [LJ.x + LJ.w / 2, LJ.board]], 0.05);
    g.fillStyle = '#f2f2ec';
    g.fillRect(LJ.x - LJ.w / 2, LJ.board - 0.2, LJ.w, 0.2);
    g.fillStyle = '#d9c391';
    g.fillRect(LJ.x - LJ.pw / 2, LJ.pit[1], LJ.pw, LJ.pit[0] - LJ.pit[1]);
    g.save();
    g.beginPath();
    g.rect(LJ.x - LJ.pw / 2, LJ.pit[1], LJ.pw, LJ.pit[0] - LJ.pit[1]);
    g.clip();
    grain(g, [LJ.x - 2, LJ.x + 2, LJ.pit[1], LJ.pit[0]], k, rand, { dark: 0.2, light: 0.15, blotches: 6, specks: 3 });
    g.restore();
  }, 2048);
  meshes.push(surfaceMesh(F, ring, tex, Y, 2, 'sports-athletic-ground'));

  parts.frame(F);
  nets.frame(F);
  const W = (p) => F.toWorld(p);

  // ----- Kerb: a low white edge along the inside of lane 1 -----
  const kerb = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; kerb.push([rIn * Math.cos(a), H + rIn * Math.sin(a)]); }
  for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; kerb.push([rIn * Math.cos(a), -H + rIn * Math.sin(a)]); }
  kerb.push(kerb[0]);
  for (let i = 0; i < kerb.length - 1; i++) parts.beam(kerb[i], kerb[i + 1], Y, Y + 0.05, 0.05, 0xe9e9e4);

  // ----- Hockey goals and corner flags -----
  for (const s of [-1, 1]) goal(parts, nets, colliders, F, s * HZ, s, { w: 3.66, h: 2.14, top: 0.9, base: 1.2, r: 0.05, boards: true });
  for (const x of [-HX, HX]) for (const z of [-HZ, HZ]) {
    parts.post(x, z, 0, 1.4, 0.016, 0xf2f2f2, 6);
    parts.box(0.02, 0.3, 0.4, x, 1.25, z + Math.sign(-z) * 0.2, 0xf2c014);
  }

  // ----- Covered gallery on the east straight -----
  {
    const gx0 = rOut + 1.4, gx1 = rf - 0.45, gz = 25, steps = 5, rise = 0.42;
    const dx = (gx1 - gx0 - 0.9) / steps;
    for (let i = 0; i < steps; i++) {
      const xa = gx0 + i * dx, top = (i + 1) * rise;
      parts.box(i === steps - 1 ? gx1 - xa : dx, top, 2 * gz, xa + (i === steps - 1 ? gx1 - xa : dx) / 2, top / 2, 0, i % 2 ? 0xcfc6b2 : 0xdcd4c0);
      parts.box(0.06, 0.04, 2 * gz, xa + 0.03, top + 0.02, 0, 0xf0ece2); // nosing
    }
    const top = steps * rise;
    parts.box(0.25, 1.0, 2 * gz, gx1 - 0.125, top + 0.5, 0, 0xcfc6b2); // back parapet
    for (const s of [-1, 1]) {
      parts.box(gx1 - gx0, top + 1.0, 0.25, (gx0 + gx1) / 2, (top + 1.0) / 2, s * (gz + 0.125), 0xc4bba6);
      colliders.push(lineCollider(W([gx0, s * (gz + 0.12)]), W([gx1, s * (gz + 0.12)]), 0.3));
    }
    colliders.push(lineCollider(W([gx1 - 0.12, -gz]), W([gx1 - 0.12, gz]), 0.3));
    // Roof on columns along the back, sloping down towards the track
    for (let z = -gz; z <= gz + 0.01; z += 10) {
      parts.post(gx1 - 0.15, z, top, 5.65, 0.11, 0x6f777c, 10);
      parts.rod([gx1 - 0.15, 5.6, z], [gx0 - 0.6, 4.9, z], 0.06, 0x6f777c);
    }
    const rx0 = gx0 - 0.8, rx1 = gx1 + 0.25;
    for (let i = 0; i < 8; i++) {
      const a = i / 8, b = (i + 1) / 8;
      const xa = rx1 + (rx0 - rx1) * a, xb = rx1 + (rx0 - rx1) * b;
      const ya = 5.7 + (4.98 - 5.7) * a, yb = 5.7 + (4.98 - 5.7) * b;
      parts.box(Math.abs(xb - xa) + 0.02, 0.08, 2 * gz + 1, (xa + xb) / 2, (ya + yb) / 2, 0, 0xb7c1c7);
    }
    // Steps are floors: walk up them
    const poly = [[gx0, -gz], [gx1, -gz], [gx1, gz], [gx0, gz]].map(W);
    floors.push({
      polygon: poly,
      at: (x, z) => {
        const lx = F.toLocal([x, z])[0];
        const i = Math.min(steps - 1, Math.floor((lx - gx0) / dx));
        return (Math.max(0, i) + 1) * rise;
      },
    });
  }

  // ----- Judges' stand at the finish line -----
  {
    const x = rOut + 2.4, z = -36;
    for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) parts.post(x + a, z + b, 0, 1.7, 0.04, 0x6f777c, 6);
    parts.box(1.9, 0.1, 1.9, x, 1.7, z, 0xe6e6e0);
    for (const b of [-0.95, 0.95]) parts.box(1.9, 0.9, 0.04, x, 2.2, z + b, 0xf2f2ee);
    parts.box(0.04, 0.9, 1.9, x + 0.95, 2.2, z, 0xf2f2ee);
    for (let i = 0; i < 5; i++) parts.box(0.6, 0.05, 0.25, x + 1.25 + i * 0.25, 1.6 - i * 0.34, z + 0.6, 0x9a9a95);
    colliders.push(boxCollider(F, x, z, 2, 2));
  }

  // ----- Long jump pit edging -----
  {
    const xa = LJ.x - LJ.pw / 2 - 0.08, xb = LJ.x + LJ.pw / 2 + 0.08, za = LJ.pit[1] - 0.08, zb = LJ.pit[0] + 0.08;
    parts.beam([xa, za], [xb, za], 0, 0.12, 0.15, 0xbfb8a8);
    parts.beam([xa, zb], [xb, zb], 0, 0.1, 0.15, 0xbfb8a8);
    parts.beam([xa, za], [xa, zb], 0, 0.12, 0.15, 0xbfb8a8);
    parts.beam([xb, za], [xb, zb], 0, 0.12, 0.15, 0xbfb8a8);
  }

  // ----- High jump: mat, uprights, crossbar -----
  {
    const z = HJ.z;
    parts.box(6, 0.62, 4, 0, 0.31, z, 0x1f4fa8);
    parts.box(6.02, 0.06, 4.02, 0, 0.65, z, 0x173d85);
    for (const s of [-1, 1]) {
      parts.box(0.4, 0.04, 0.4, s * 2.3, 0.08, HJ.front - 0.3, 0x555a5e);
      parts.post(s * 2.3, HJ.front - 0.3, 0, 2.5, 0.025, 0xdedede, 6);
    }
    parts.rod([-2.3, 1.9, HJ.front - 0.3], [2.3, 1.9, HJ.front - 0.3], 0.015, 0xf2d43a, 6);
    floors.push({ polygon: [[-3, z - 2], [3, z - 2], [3, z + 2], [-3, z + 2]].map(W), y: 0.68 });
  }

  // ----- Shot put stop board -----
  {
    const r = 1.0675 + 0.06;
    let prev = null;
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI / 2 + (-0.55 + (1.1 * i) / 6);
      const p = [Math.cos(a) * r, SP.z + Math.sin(a) * r];
      if (prev) parts.beam(prev, p, 0, 0.1, 0.11, 0xf2f2ee);
      prev = p;
    }
  }

  // ----- Hurdles beside the west straight, past the long jump runway -----
  for (let i = 0; i < 6; i++) {
    const z = 34.5 + i * 0.9, x = LJ.x;
    for (const s of [-0.55, 0.55]) {
      parts.box(0.04, 0.03, 0.7, x + s, 0.015, z, 0x2b2b2b);
      parts.post(x + s, z, 0, 0.84, 0.015, 0xdedede, 5);
    }
    parts.box(1.18, 0.07, 0.02, x, 0.8, z, 0xf4f4f0);
    for (const s of [-0.3, 0.3]) parts.box(0.18, 0.072, 0.022, x + s, 0.8, z, 0x111111);
  }
  colliders.push(boxCollider(F, LJ.x, 36.75, 1.4, 5.4));

  parts.frame(null);
  nets.frame(null);
}
