// Football Ground (groundsLayout.js FOOTBALL): grass with mowing stripes across the field,
// all the white lines of a 100 m x 64 m field, two goals with nets, corner flags, two team
// dugouts on the west touchline and benches on the east. The fence comes from sportsGrounds.js.
// TODO (owner to verify): field size, which side the dugouts are on, colours.
//
// Data axes: x = east (m), z = south (m). Local frame: z along the field (north to south).

import { paintTexture, surfaceMesh, seeded, grain, line, arc, lineCollider, NET_TILE } from './groundKit.js';
import { dugout, bench } from './cricketGround.js';

const Y = 0.06;
const WHITE = 0xf4f4f0;

export function buildFootball(Fb, out) {
  const { parts, nets, meshes, colliders } = out;
  const F = Fb.frame;
  const [hx, hz] = Fb.half;
  const [fw, fl] = Fb.field; // 64 x 100
  const X = fw / 2, Z = fl / 2;
  const box = [-hx, hx, -hz, hz];

  const tex = paintTexture(...box, 12, (g, k) => {
    const rand = seeded(53);
    g.fillStyle = '#4c9a3e';
    g.fillRect(-hx, -hz, 2 * hx, 2 * hz);
    // Stripes across the field, 5 m apart, from the halfway line
    for (let z = -Math.ceil(hz / 5) * 5, i = 0; z < hz; z += 5, i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,200,0.08)' : 'rgba(0,40,0,0.07)';
      g.fillRect(-X, z, fw, 5);
    }
    grain(g, box, k, rand, { dark: 0.16, light: 0.1, blotches: 50 });
    // Worn goalmouths and centre spot
    for (const [x, z, r] of [[0, -Z + 3, 5], [0, Z - 3, 5], [0, 0, 4]]) {
      const grd = g.createRadialGradient(x, z, 0, x, z, r);
      grd.addColorStop(0, 'rgba(140,115,60,0.45)');
      grd.addColorStop(1, 'rgba(140,115,60,0)');
      g.fillStyle = grd;
      g.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    const W = 0.12;
    line(g, k, [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], W, undefined, true); // touchlines, goal lines
    line(g, k, [[-X, 0], [X, 0]], W); // halfway line
    arc(g, k, 0, 0, 9.15, 0, Math.PI * 2, W); // centre circle
    g.fillStyle = '#f4f4ee';
    for (const s of [-1, 1]) {
      const zl = s * Z; // goal line
      // penalty area 16.5 m x 40.32 m, goal area 5.5 m x 18.32 m
      line(g, k, [[-20.16, zl], [-20.16, zl - s * 16.5], [20.16, zl - s * 16.5], [20.16, zl]], W);
      line(g, k, [[-9.16, zl], [-9.16, zl - s * 5.5], [9.16, zl - s * 5.5], [9.16, zl]], W);
      // penalty spot and the arc outside the box
      const ps = zl - s * 11;
      g.beginPath(); g.arc(0, ps, 0.11, 0, Math.PI * 2); g.fill();
      const a = Math.acos(5.5 / 9.15); // where the arc meets the box line
      if (s < 0) arc(g, k, 0, ps, 9.15, Math.PI / 2 - a, Math.PI / 2 + a, W);
      else arc(g, k, 0, ps, 9.15, -Math.PI / 2 - a, -Math.PI / 2 + a, W);
      // corner arcs
      for (const cx of [-X, X]) {
        const a0 = s < 0 ? (cx < 0 ? 0 : Math.PI / 2) : cx < 0 ? -Math.PI / 2 : Math.PI;
        arc(g, k, cx, zl, 1, a0, a0 + Math.PI / 2, W);
      }
    }
    g.beginPath(); g.arc(0, 0, 0.11, 0, Math.PI * 2); g.fill();
  });
  meshes.push(surfaceMesh(F, [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], tex, Y, 2, 'sports-football-field'));

  parts.frame(F);
  nets.frame(F);
  // ----- Goals: 7.32 m x 2.44 m, nets 2 m deep at the ground, 1 m at the top -----
  for (const s of [-1, 1]) {
    const zl = s * Z;
    goal(parts, nets, colliders, F, zl, s, { w: 7.32, h: 2.44, top: 1.0, base: 2.0, r: 0.06 });
  }
  // ----- Corner flags -----
  for (const x of [-X, X]) for (const z of [-Z, Z]) {
    parts.post(x, z, 0, 1.55, 0.018, 0xf2f2f2, 6);
    parts.box(0.02, 0.32, 0.42, x, 1.38, z + Math.sign(-z) * 0.21, (x < 0) === (z < 0) ? 0xf2c014 : 0xd2322d);
  }
  // ----- Dugouts on the west touchline, facing the field -----
  for (const z of [-9, 9]) dugout(parts, colliders, F, -(X + 3.4), z, Math.PI / 2, 6.5);
  // ----- Benches along the east side -----
  for (let z = -42; z <= 42; z += 10.5) {
    if (Math.abs(z) < 3) continue; // the side gate
    bench(parts, colliders, F, Fb.fenceHalf[0] - 1.3, z, -Math.PI / 2);
  }
  parts.frame(null);
  nets.frame(null);
}

// Goal on the goal line at local z = zl, net behind it (s = +1: behind is +z).
// Used for football (full size) and hockey (3.66 x 2.14 with boards).
export function goal(parts, nets, colliders, F, zl, s, { w, h, top, base, r, boards = false }) {
  const net = 0xf6f6f6;
  const x = w / 2;
  for (const px of [-x, x]) parts.post(px, zl, 0, h, r, WHITE, 10);
  parts.rod([-x - r, h, zl], [x + r, h, zl], r, WHITE, 10);
  // back frame: top bar back from each post, a slanting rod down, a ground bar
  const zt = zl + s * top, zb = zl + s * base;
  for (const px of [-x, x]) {
    parts.rod([px, h, zl], [px, h, zt], 0.025, 0xd9d9d9);
    parts.rod([px, h, zt], [px, 0.02, zb], 0.025, 0xd9d9d9);
    parts.rod([px, 0.02, zl], [px, 0.02, zb], 0.025, 0xd9d9d9);
  }
  parts.rod([-x, 0.02, zb], [x, 0.02, zb], 0.025, 0xd9d9d9);
  parts.rod([-x, h, zt], [x, h, zt], 0.025, 0xd9d9d9);
  const tile = boards ? NET_TILE.sports : NET_TILE.goal;
  nets.sheet([-x, h, zl], [x, h, zl], [x, h, zt], [-x, h, zt], net, tile); // roof
  nets.sheet([-x, 0, zb], [x, 0, zb], [x, h, zt], [-x, h, zt], net, tile); // back
  for (const px of [-x, x]) {
    // side: a four-cornered sheet from the post back to the slanting rod
    nets.sheet([px, 0, zl], [px, 0, zb], [px, h, zt], [px, h, zl], net, tile);
  }
  if (boards) {
    // Hockey: backboard and side boards, 0.46 m high
    parts.box(w, 0.46, 0.05, 0, 0.23, zb, 0x1f2a36);
    for (const px of [-x, x]) parts.box(0.05, 0.46, base, px, 0.23, zl + (s * base) / 2, 0x1f2a36);
  }
  const W = (p) => F.toWorld(p);
  colliders.push(lineCollider(W([-x, zb]), W([x, zb]), 0.25));
  for (const px of [-x, x]) colliders.push(lineCollider(W([px, zl]), W([px, zb]), 0.25));
}
