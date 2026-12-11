// Courts (groundsLayout.js): Lawn Tennis (four hard courts and four clay courts, nets,
// umpire chairs, benches, floodlights: OSM says lit=yes), Volleyball (three sand courts with
// nets, antennae, a referee stand and edging) and Basketball (concrete pads, painted courts,
// hoops at both ends). The fences come from sportsGrounds.js.
// TODO (owner to verify): court colours, where the floodlights, benches and chairs stand.
//
// Data axes: x = east (m), z = south (m). Local frames: z along the courts' length.

import * as THREE from 'three';
import { TENNIS } from './groundsLayout.js';
import { paintTexture, surfaceMesh, seeded, grain, line, arc, boxCollider, NET_TILE } from './groundKit.js';
import { bench } from './cricketGround.js';

const Y = 0.06;
const WHITE = 0xf2f2ee;

const boxOf = (ring) => {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
};

// ---------- Lawn tennis ----------
export function buildTennis(G, out) {
  const { parts, nets, meshes, colliders } = out;
  const F = G.frame;
  const hard = G.surface === 'hard';
  const ring = G.local;
  const box = boxOf(ring);
  const L = TENNIS.length / 2, Wd = TENNIS.width / 2, Ws = 8.23 / 2, SL = 6.4;

  const tex = paintTexture(...box, 20, (g, k) => {
    const rand = seeded(hard ? 91 : 97);
    g.fillStyle = hard ? '#3d7a52' : '#b65a33';
    g.fillRect(box[0], box[2], box[1] - box[0], box[3] - box[2]);
    grain(g, box, k, rand, hard ? { dark: 0.08, light: 0.05, blotches: 20, specks: 0.6 } : { dark: 0.16, light: 0.1, blotches: 50, specks: 1.2 });
    for (const c of G.courts) {
      if (hard) {
        g.fillStyle = '#2f5f8e';
        g.fillRect(c.x - Wd, c.z - L, 2 * Wd, 2 * L);
        g.save();
        g.beginPath(); g.rect(c.x - Wd, c.z - L, 2 * Wd, 2 * L); g.clip();
        grain(g, [c.x - Wd, c.x + Wd, c.z - L, c.z + L], k, rand, { dark: 0.07, light: 0.05, blotches: 6, specks: 0.6 });
        g.restore();
      } else {
        // Clay: scuffed behind the baselines and along the service line middle
        for (const s of [-1, 1]) {
          const grd = g.createRadialGradient(c.x, c.z + s * (L + 0.8), 0, c.x, c.z + s * (L + 0.8), 4);
          grd.addColorStop(0, 'rgba(90,40,20,0.28)');
          grd.addColorStop(1, 'rgba(90,40,20,0)');
          g.fillStyle = grd;
          g.fillRect(c.x - 5, c.z + s * (L + 0.8) - 4, 10, 8);
        }
      }
      const lc = hard ? '#f4f4ee' : '#efe9de';
      line(g, k, [[c.x - Wd, c.z - L], [c.x + Wd, c.z - L], [c.x + Wd, c.z + L], [c.x - Wd, c.z + L]], 0.05, lc, true);
      for (const s of [-1, 1]) {
        line(g, k, [[c.x - Wd, c.z + s * L], [c.x + Wd, c.z + s * L]], 0.1, lc); // baselines 10 cm
        line(g, k, [[c.x + s * Ws, c.z - L], [c.x + s * Ws, c.z + L]], 0.05, lc); // singles sidelines
        line(g, k, [[c.x - Ws, c.z + s * SL], [c.x + Ws, c.z + s * SL]], 0.05, lc); // service lines
        line(g, k, [[c.x, c.z + s * L], [c.x, c.z + s * (L - 0.1)]], 0.05, lc); // centre marks
      }
      line(g, k, [[c.x, c.z - SL], [c.x, c.z + SL]], 0.05, lc); // centre service line
    }
  });
  meshes.push(surfaceMesh(F, ring, tex, Y, 2, `sports-tennis-${G.surface}`));

  parts.frame(F);
  nets.frame(F);
  const W = (p) => F.toWorld(p);
  for (const [i, c] of G.courts.entries()) {
    // Net: posts 0.914 m outside the doubles lines, 1.07 m high, 0.914 m in the middle
    const px = Wd + 0.914;
    for (const s of [-1, 1]) {
      parts.post(c.x + s * px, c.z, 0, 1.07, 0.04, 0x1d3b2a, 8);
      colliders.push(boxCollider(F, c.x + s * px, c.z, 0.3, 0.3));
    }
    for (const s of [-1, 1]) {
      const a = [c.x + s * px, c.z], b = [c.x, c.z];
      nets.sheet([a[0], 0.03, a[1]], [b[0], 0.03, b[1]], [b[0], 0.914, b[1]], [a[0], 1.07, a[1]], 0x161616, NET_TILE.tennis);
      parts.rod([a[0], 1.045, a[1]], [b[0], 0.89, b[1]], 0.03, WHITE); // white headband along the top
    }
    parts.box(0.05, 0.9, 0.012, c.x, 0.46, c.z, WHITE); // centre strap
    // Bench and chairs beside the net post (side with room), umpire's chair on hard courts
    const side = i % 2 ? 1 : -1;
    const bx = c.x + side * (Wd + 2.3);
    bench(parts, colliders, F, bx, c.z + 2.6, side > 0 ? -Math.PI / 2 : Math.PI / 2, 1.8);
    if (hard) umpireChair(parts, colliders, F, c.x - side * (Wd + 1.6), c.z, side > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  // Floodlights on the fence lines behind the courts (OSM: lit=yes)
  // (only on the outer sides: where two rows meet there is no fence)
  G.rects.forEach((r, i) => {
    const xs = [r.x0 + 0.3, ...G.courts.filter((c) => c.z > r.z0 && c.z < r.z1).map((c) => c.x + Wd + TENNIS.side * 0.5), r.x1 - 0.3]
      .sort((a, b) => a - b)
      .filter((x, j, a) => !j || x - a[j - 1] > 4);
    const sides = [];
    if (i === 0) sides.push([r.z0 - 0.35, 1]);
    if (i === G.rects.length - 1) sides.push([r.z1 + 0.35, -1]);
    const gates = G.fence.gates.map((g) => F.toLocal(g.mid));
    for (const x of xs) for (const [z, dir] of sides) {
      if (gates.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 2.5)) continue; // keep the gate clear
      floodlight(parts, colliders, F, x, z, dir);
    }
  });
  parts.frame(null);
  nets.frame(null);
}

function umpireChair(parts, colliders, F, x, z, face) {
  const ox = Math.sin(face), oz = Math.cos(face), fx = Math.cos(face), fz = -Math.sin(face);
  const c = 0x1d3b2a;
  for (const a of [-0.35, 0.35]) for (const b of [-0.35, 0.35]) parts.rod([x + fx * a + ox * b, 0, z + fz * a + oz * b], [x + fx * a * 0.7 + ox * b * 0.7, 1.6, z + fz * a * 0.7 + oz * b * 0.7], 0.025, c);
  parts.box(0.6, 0.06, 0.6, x, 1.6, z, 0x2a5a3c, face);
  parts.box(0.6, 0.5, 0.05, x - ox * 0.28, 1.88, z - oz * 0.28, 0x2a5a3c, face);
  for (let i = 0; i < 4; i++) parts.box(0.5, 0.04, 0.04, x - ox * 0.4, 0.35 + i * 0.4, z - oz * 0.4, c, face);
  colliders.push(boxCollider(null, ...F.toWorld([x, z]), 0.9, 0.9));
}

// Floodlight pole on the fence line; lamps lean towards the courts (dir = +1: towards +z)
function floodlight(parts, colliders, F, x, z, dir) {
  const h = 9.5;
  parts.post(x, z, 0, h, 0.09, 0x6d7478, 10);
  parts.box(1.6, 0.08, 0.08, x, h, z, 0x6d7478);
  for (const s of [-0.55, 0.55]) {
    // lamp box tipped towards the courts, its glass underneath
    const g = new THREE.BoxGeometry(0.5, 0.18, 0.4);
    g.rotateX(dir * 0.55);
    g.translate(x + s, h - 0.12, z + dir * 0.18);
    parts.geometry(g, 0x3a3f42);
    const f = new THREE.BoxGeometry(0.44, 0.03, 0.34);
    f.rotateX(dir * 0.55);
    f.translate(x + s, h - 0.22, z + dir * 0.24);
    parts.geometry(f, 0xf6f2dc);
  }
  colliders.push(boxCollider(F, x, z, 0.3, 0.3));
}

// ---------- Volleyball ----------
export function buildVolleyball(V, out) {
  const { parts, nets, meshes, colliders } = out;
  const F = V.frame;
  const [x0, x1, z0, z1] = V.box;
  const ring = [[x0 - 0.5, z0 - 0.5], [x1 + 0.5, z0 - 0.5], [x1 + 0.5, z1 + 0.5], [x0 - 0.5, z1 + 0.5]];
  const box = boxOf(ring);
  const [cw, cl] = V.court, [pw, pl] = V.pit;

  const tex = paintTexture(...box, 20, (g, k) => {
    const rand = seeded(43);
    g.fillStyle = '#5f9a48';
    g.fillRect(box[0], box[2], box[1] - box[0], box[3] - box[2]);
    grain(g, box, k, rand, { dark: 0.16, light: 0.1, blotches: 30 });
    for (const c of V.courts) {
      g.fillStyle = '#dcc795';
      g.fillRect(c.x - pw / 2, c.z - pl / 2, pw, pl);
      g.save();
      g.beginPath(); g.rect(c.x - pw / 2, c.z - pl / 2, pw, pl); g.clip();
      grain(g, [c.x - pw / 2, c.x + pw / 2, c.z - pl / 2, c.z + pl / 2], k, rand, { dark: 0.2, light: 0.16, blotches: 25, specks: 2.5 });
      // footprints and ruts near the net
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(120,95,55,${0.1 + rand() * 0.15})`;
        g.beginPath();
        g.ellipse(c.x + (rand() - 0.5) * cw, c.z + (rand() - 0.5) * cl * 0.8, 0.12, 0.2, rand() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      line(g, k, [[c.x - cw / 2, c.z - cl / 2], [c.x + cw / 2, c.z - cl / 2], [c.x + cw / 2, c.z + cl / 2], [c.x - cw / 2, c.z + cl / 2]], 0.07, '#1f56a8', true);
    }
  });
  meshes.push(surfaceMesh(F, ring, tex, Y, 2, 'sports-volleyball'));

  parts.frame(F);
  nets.frame(F);
  for (const [i, c] of V.courts.entries()) {
    // Edging round the sand
    const a = [c.x - pw / 2, c.z - pl / 2], b = [c.x + pw / 2, c.z - pl / 2], d = [c.x + pw / 2, c.z + pl / 2], e = [c.x - pw / 2, c.z + pl / 2];
    for (const [p, q] of [[a, b], [b, d], [d, e], [e, a]]) parts.beam(p, q, 0, 0.14, 0.12, 0xb9b2a2);
    // Net across the middle: top at 2.43 m, 1 m deep, posts 0.75 m outside the sidelines
    const px = cw / 2 + 0.75;
    for (const s of [-1, 1]) {
      parts.post(c.x + s * px, c.z, 0, 2.6, 0.05, 0xd9d9d9, 8);
      parts.box(0.22, 1.8, 0.22, c.x + s * px, 0.95, c.z, 0x1f56a8);
      colliders.push(boxCollider(F, c.x + s * px, c.z, 0.35, 0.35));
    }
    nets.sheet([c.x - px, 1.43, c.z], [c.x + px, 1.43, c.z], [c.x + px, 2.43, c.z], [c.x - px, 2.43, c.z], 0x141414, NET_TILE.sports);
    parts.box(2 * px, 0.07, 0.02, c.x, 2.4, c.z, WHITE);
    parts.box(2 * px, 0.05, 0.02, c.x, 1.45, c.z, WHITE);
    // Antennae over the sidelines: red and white
    for (const s of [-1, 1]) for (let j = 0; j < 9; j++) parts.box(0.02, 0.2, 0.02, c.x + s * cw / 2, 1.53 + j * 0.2, c.z, j % 2 ? WHITE : 0xd2322d);
    // Referee stand at one post (first court only on the other side, for variety)
    const rs = i % 2 ? 1 : -1;
    const rx = c.x + rs * (px + 0.6);
    for (const dz of [-0.35, 0.35]) for (const dx of [-0.3, 0.3]) parts.post(rx + dx, c.z + dz, 0, 1.25, 0.025, 0xd9d9d9, 6);
    parts.box(0.75, 0.06, 0.85, rx, 1.25, c.z, 0x9aa0a4);
    parts.box(0.04, 0.6, 0.85, rx + rs * 0.37, 1.55, c.z, 0xd9d9d9);
    colliders.push(boxCollider(F, rx, c.z, 0.9, 1.0));
  }
  // Benches on the north and south ends, facing in
  const xs = V.courts.map((c) => c.x);
  for (const x of xs) {
    bench(parts, colliders, F, x, z0 + 0.9, 0, 2.0);
    bench(parts, colliders, F, x, z1 - 0.9, Math.PI, 2.0);
  }
  parts.frame(null);
  nets.frame(null);
}

// ---------- Basketball ----------
export function buildBasketball(B, out) {
  const { parts, nets, meshes, colliders } = out;
  const F = B.frame;
  const [hx, hz] = B.pad;
  const ring = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  const box = [-hx, hx, -hz, hz];

  const tex = paintTexture(...box, 22, (g, k) => {
    const rand = seeded(B.id.length * 13 + Math.round(hx * 10));
    g.fillStyle = '#aaa79f';
    g.fillRect(-hx, -hz, 2 * hx, 2 * hz);
    grain(g, box, k, rand, { dark: 0.16, light: 0.1, blotches: 30, specks: 0.9 });
    // Cracks and joints in the concrete
    g.strokeStyle = 'rgba(60,58,52,0.35)';
    g.lineWidth = 0.02;
    for (let x = -hx + 4; x < hx; x += 4) { g.beginPath(); g.moveTo(x, -hz); g.lineTo(x, hz); g.stroke(); }
    for (let z = -hz + 4; z < hz; z += 4) { g.beginPath(); g.moveTo(-hx, z); g.lineTo(hx, z); g.stroke(); }
    for (const c of B.courts) {
      const w = c.w / 2, l = c.l / 2, s = c.l / 28;
      const keyW = 4.9 * Math.min(1, c.w / 15) / 2, ft = 5.8 * s, bk = 1.575 * s;
      if (B.paint) {
        g.fillStyle = '#4c7d59';
        g.fillRect(c.x - w, c.z - l, 2 * w, 2 * l);
        g.fillStyle = '#a4543b';
        for (const e of [-1, 1]) g.fillRect(c.x - keyW, e < 0 ? c.z - l : c.z + l - ft, 2 * keyW, ft);
        g.beginPath(); g.arc(c.x, c.z, 1.8 * s, 0, Math.PI * 2); g.fill();
        g.save();
        g.beginPath(); g.rect(c.x - w, c.z - l, 2 * w, 2 * l); g.clip();
        grain(g, [c.x - w, c.x + w, c.z - l, c.z + l], k, rand, { dark: 0.1, light: 0.06, blotches: 12, specks: 0.6 });
        g.restore();
      }
      const lc = B.paint ? '#f4f4ee' : 'rgba(244,244,238,0.85)';
      const lw = 0.05;
      line(g, k, [[c.x - w, c.z - l], [c.x + w, c.z - l], [c.x + w, c.z + l], [c.x - w, c.z + l]], lw, lc, true);
      line(g, k, [[c.x - w, c.z], [c.x + w, c.z]], lw, lc);
      arc(g, k, c.x, c.z, 1.8 * s, 0, Math.PI * 2, lw, lc);
      for (const e of [-1, 1]) {
        const zb = c.z + e * l; // baseline
        const zf = zb - e * ft; // free-throw line
        line(g, k, [[c.x - keyW, zb], [c.x - keyW, zf], [c.x + keyW, zf], [c.x + keyW, zb]], lw, lc);
        arc(g, k, c.x, zf, 1.8 * s, e < 0 ? 0 : Math.PI, e < 0 ? Math.PI : 2 * Math.PI, lw, lc);
        // three-point line: 6.75 m from the basket, straight parts 0.9 m in from the sidelines
        const zc = zb - e * bk, r3 = Math.min(6.75 * s, w - 0.3), xs = Math.min(w - 0.9 * s, r3 - 0.01);
        const dz = Math.sqrt(r3 * r3 - xs * xs);
        line(g, k, [[c.x - xs, zb], [c.x - xs, zc - e * dz]], lw, lc);
        line(g, k, [[c.x + xs, zb], [c.x + xs, zc - e * dz]], lw, lc);
        const a = Math.atan2(-e * dz, xs);
        if (e < 0) arc(g, k, c.x, zc, r3, a, Math.PI - a, lw, lc);
        else arc(g, k, c.x, zc, r3, Math.PI - a, 2 * Math.PI + a, lw, lc);
        arc(g, k, c.x, zc, 1.25 * s, e < 0 ? 0 : Math.PI, e < 0 ? Math.PI : 2 * Math.PI, lw, lc);
      }
    }
  });
  meshes.push(surfaceMesh(F, ring, tex, Y, 2, `sports-${B.id.replace(/\W/g, '-')}`));

  parts.frame(F);
  nets.frame(F);
  for (const c of B.courts) {
    const s = c.l / 28, l = c.l / 2;
    for (const e of [-1, 1]) {
      const zBoard = c.z + e * (l - 1.2 * s);
      const zRim = c.z + e * (l - 1.575 * s);
      const zPole = c.z + e * Math.min(l + 0.9, hz - 0.25);
      hoop(parts, nets, c.x, zBoard, zRim, zPole, e, B.small);
      colliders.push(boxCollider(F, c.x, zPole, 0.4, 0.4));
    }
  }
  parts.frame(null);
  nets.frame(null);
}

// Hoop: pole behind the baseline, an arm to the backboard, the rim and a net (e = which end)
function hoop(parts, nets, x, zBoard, zRim, zPole, e, small) {
  const pole = 0x2b3a4a;
  const top = small ? 3.3 : 3.4;
  parts.box(0.14, top, 0.14, x, top / 2, zPole, pole);
  parts.box(0.3, 1.6, 0.3, x, 0.8, zPole, small ? 0x8a8f93 : 0x1f56a8); // padding
  parts.beam([x, zPole], [x, zBoard + e * 0.06], top - 0.2, top - 0.08, 0.1, pole);
  parts.rod([x, 2.0, zPole], [x, top - 0.25, zBoard + e * 0.3], 0.035, pole);
  // Backboard 1.8 m x 1.05 m, bottom at 2.9 m, with the painted rectangle over the rim
  parts.box(1.8, 1.05, 0.04, x, 2.9 + 0.525, zBoard, 0xf4f4f0);
  parts.box(1.8, 0.05, 0.05, x, 3.95, zBoard - e * 0.005, 0x222222);
  parts.box(1.8, 0.05, 0.05, x, 2.9, zBoard - e * 0.005, 0x222222);
  for (const s of [-0.9, 0.9]) parts.box(0.05, 1.05, 0.05, x + s, 3.425, zBoard - e * 0.005, 0x222222);
  const f = zBoard - e * 0.025;
  parts.box(0.59, 0.04, 0.012, x, 3.0, f, 0xd2322d);
  parts.box(0.59, 0.04, 0.012, x, 3.45, f, 0xd2322d);
  for (const s of [-0.295, 0.295]) parts.box(0.04, 0.45, 0.012, x + s, 3.225, f, 0xd2322d);
  // Rim (orange ring) and net
  const g = new THREE.TorusGeometry(0.225, 0.012, 6, 20);
  g.rotateX(Math.PI / 2);
  g.translate(x, 3.05, zRim);
  parts.geometry(g, 0xe8641e);
  parts.box(0.06, 0.03, Math.abs(zRim - zBoard), x, 3.05, (zRim + zBoard) / 2, 0xe8641e);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const P = (a, r, y) => [x + Math.cos(a) * r, y, zRim + Math.sin(a) * r];
    nets.sheet(P(a0, 0.22, 3.04), P(a1, 0.22, 3.04), P(a1, 0.13, 2.62), P(a0, 0.13, 2.62), 0xf6f6f6, 0.08);
  }
}

