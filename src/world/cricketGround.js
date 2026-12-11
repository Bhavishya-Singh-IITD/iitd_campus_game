// Cricket Ground (groundsLayout.js CRICKET): mown outfield with stripes, the square with its
// strips, the pitch with creases and stumps, the 30-yard circle, a boundary rope, two sight
// screens, a scoreboard, two dugouts for the teams, practice nets, a heavy roller and
// benches along the fence. The fence and its gates come from sportsGrounds.js.
// TODO (owner to verify): all of it is a guess (rope size, where the nets, dugouts and
// scoreboard stand, colours).
//
// Data axes: x = east (m), z = south (m). Local frame: z along the pitch (north to south).

import * as THREE from 'three';
import { bearing } from './groundsLayout.js';
import { Parts, paintTexture, surfaceMesh, seeded, grain, line, boxCollider, lineCollider, NET_TILE, boardMesh } from './groundKit.js';

const Y = 0.06; // ground surface (same as the other sports grounds)
const WHITE = 0xf2f2ee, STEEL = 0x8d9497, WOOD = 0xc9a46a, GREEN = 0x2f4a35;

export function buildCricket(C, out) {
  const { parts, nets, meshes, colliders } = out;
  const F = C.frame;
  const local = (ring) => ring.map(F.toLocal);
  const R = C.ropeR;
  // A point at a bearing and radius, in local coordinates (the frame is not turned: theta 0)
  const at = (deg, r) => {
    const d = bearing(deg);
    return F.toLocal([F.ox + d[0] * r, F.oz + d[1] * r]);
  };

  // ----- Outfield, square, 30-yard circle (one texture) -----
  const ring = local(C.ground);
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const box = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1];
  const discs = []; // 30-yard circle markers, laid as small white discs (sharper than paint)
  const field = paintTexture(...box, 10, (g, k) => {
    const rand = seeded(31);
    const [x0, x1, z0, z1] = box;
    g.fillStyle = '#4f9b3f';
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
    // Mowing stripes along the pitch, 6 m wide
    for (let x = Math.floor(x0 / 6) * 6, i = 0; x < x1; x += 6, i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,200,0.075)' : 'rgba(0,40,0,0.07)';
      g.fillRect(x, z0, 6, z1 - z0);
    }
    grain(g, box, k, rand, { dark: 0.16, light: 0.1, blotches: 60 });
    // Worn band just inside the rope (fielders run there)
    g.beginPath();
    g.arc(0, 0, R - 1.5, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(120,110,40,0.10)';
    g.lineWidth = 2.5;
    g.stroke();
    // The square: strips of 3.05 m side by side, some greener, some worn
    g.fillStyle = '#88a95b';
    g.fillRect(-12, -15, 24, 30);
    for (let i = -4; i < 4; i++) {
      g.fillStyle = ['#8fae60', '#7fa152', '#97b266', '#86a758'][(i + 4) % 4];
      g.fillRect(i * 3.05 + 1.525 - 3.05 / 2 - 1.525, -14.5, 3.05, 29);
    }
    grain(g, [-12, 12, -15, 15], k, rand, { dark: 0.18, light: 0.12, blotches: 12 });
    // 30-yard circle: white discs every 4.6 m round two half circles joined by straight lines
    const r30 = 27.43, hz = 10.06;
    const pts = [];
    const perim = 2 * Math.PI * r30 + 4 * hz;
    const n = Math.round(perim / 4.6);
    for (let i = 0; i < n; i++) {
      let s = (i / n) * perim;
      if (s < Math.PI * r30) { const a = s / r30; pts.push([r30 * Math.cos(a), hz + r30 * Math.sin(a)]); continue; }
      s -= Math.PI * r30;
      if (s < 2 * hz) { pts.push([-r30, hz - s]); continue; }
      s -= 2 * hz;
      if (s < Math.PI * r30) { const a = Math.PI + s / r30; pts.push([r30 * Math.cos(a), -hz + r30 * Math.sin(a)]); continue; }
      s -= Math.PI * r30;
      pts.push([r30, -hz + s]);
    }
    discs.push(...pts);
  });
  meshes.push(surfaceMesh(F, ring, field, Y, 2, 'sports-cricket-field'));

  // ----- The pitch: its own sharper texture -----
  const P = C.pitch;
  const pw = 4.4, pl = 26;
  const pitchTex = paintTexture(-pw / 2, pw / 2, -pl / 2, pl / 2, 48, (g, k) => {
    const rand = seeded(7);
    g.fillStyle = '#88a95b';
    g.fillRect(-pw / 2, -pl / 2, pw, pl);
    // Rolled clay, a little greener at the edges, darker where bowlers land and batters stand
    const grd = g.createLinearGradient(-P.width / 2, 0, P.width / 2, 0);
    grd.addColorStop(0, '#bfb37e');
    grd.addColorStop(0.15, '#d3c191');
    grd.addColorStop(0.85, '#d3c191');
    grd.addColorStop(1, '#bfb37e');
    g.fillStyle = grd;
    g.fillRect(-P.width / 2, -11.6, P.width, 23.2);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const x = (rand() - 0.5) * 1.8, z = s * (8.2 + rand() * 3.2), r = 0.15 + rand() * 0.35;
        g.fillStyle = `rgba(110,85,50,${0.12 + rand() * 0.15})`;
        g.beginPath();
        g.ellipse(x, z, r, r * 1.4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    grain(g, [-P.width / 2, P.width / 2, -11.6, 11.6], k, rand, { dark: 0.12, light: 0.1, blotches: 10, specks: 0.5 });
    // Hairline cracks
    g.strokeStyle = 'rgba(90,70,45,0.35)';
    g.lineWidth = 0.012;
    for (let i = 0; i < 40; i++) {
      let x = (rand() - 0.5) * 2.6, z = (rand() - 0.5) * 18;
      g.beginPath();
      g.moveTo(x, z);
      for (let j = 0; j < 4; j++) { x += (rand() - 0.5) * 0.3; z += (rand() - 0.5) * 0.35; g.lineTo(x, z); }
      g.stroke();
    }
    // Creases (white, 5 cm)
    const half = P.length / 2; // stumps
    for (const s of [-1, 1]) {
      line(g, k, [[-1.32, s * half], [1.32, s * half]], 0.05); // bowling crease
      line(g, k, [[-pw / 2, s * (half - 1.22)], [pw / 2, s * (half - 1.22)]], 0.05); // popping crease
      for (const x of [-1.32, 1.32]) line(g, k, [[x, s * (half - 1.22)], [x, s * (half + 1.3)]], 0.05); // return creases
      for (const x of [-0.89, 0.89]) line(g, k, [[x, s * (half - 1.22)], [x, s * (half - 1.62)]], 0.04); // wide guidelines
    }
  });
  meshes.push(surfaceMesh(F, [[-pw / 2, -pl / 2], [pw / 2, -pl / 2], [pw / 2, pl / 2], [-pw / 2, pl / 2]], pitchTex, Y + 0.012, 4, 'sports-cricket-pitch'));

  parts.frame(F);
  nets.frame(F);
  const marks = new Parts().frame(F); // 30-yard markers: flat discs, drawn over the grass like paint
  for (const [x, z] of discs) marks.disc(x, z, Y + 0.02, 0.22, 0xf4f4ee, 14);
  meshes.push(marks.mesh('sports-cricket-markers', 6));
  // ----- Stumps and bails -----
  for (const s of [-1, 1]) {
    const z = s * (P.length / 2);
    for (const x of [-0.0953, 0, 0.0953]) parts.post(x, z, 0, 0.711, 0.019, 0xe8dcc0, 6);
    for (const x of [-0.048, 0.048]) parts.box(0.1, 0.02, 0.025, x, 0.72, z, 0xe8dcc0);
  }

  // ----- Boundary rope (a padded white rope lying on the grass) -----
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 96 }, (_, i) => new THREE.Vector3(R * Math.cos((i / 96) * Math.PI * 2), Y + 0.06, R * Math.sin((i / 96) * Math.PI * 2))),
    true
  );
  parts.geometry(new THREE.TubeGeometry(curve, 240, 0.07, 6, true), WHITE);

  // ----- Sight screens behind both ends -----
  for (const deg of [0, 180]) {
    const r = Math.min(R + 4, C.radiusAt(deg) - 2.5);
    const [x, z] = at(deg, r);
    const face = Math.atan2(-x, -z); // facing the pitch
    const fx = Math.cos(face), fz = -Math.sin(face); // along the screen
    const W = 12, H = 4.6;
    parts.box(W, H, 0.12, x, 0.45 + H / 2, z, WHITE, face);
    parts.box(W + 0.1, 0.1, 0.16, x, 0.45 + H, z, 0xc8c8c4, face);
    // legs, braces behind, wheels
    const bx = -Math.sin(face) * 1.4, bz = -Math.cos(face) * 1.4; // behind
    for (let i = -2; i <= 2; i++) {
      const px = x + fx * i * 2.8, pz = z + fz * i * 2.8;
      parts.rod([px, 0.1, pz], [px, 0.45 + H, pz], 0.05, STEEL);
      parts.rod([px + bx, 0.1, pz + bz], [px, 0.45 + H * 0.8, pz], 0.04, STEEL);
      parts.rod([px + bx, 0.1, pz + bz], [px, 0.1, pz], 0.04, STEEL);
      parts.post(px, pz, 0, 0.2, 0.1, 0x222222, 8);
    }
    colliders.push(lineCollider(F.toWorld([x - fx * W / 2, z - fz * W / 2]), F.toWorld([x + fx * W / 2, z + fz * W / 2]), 0.5));
  }

  // ----- Scoreboard (north-west, facing the middle) -----
  {
    const deg = 318;
    const [x, z] = at(deg, C.radiusAt(deg) - 3);
    const face = Math.atan2(-x, -z);
    const fx = Math.cos(face), fz = -Math.sin(face);
    const W = 7, H = 3.2, y0 = 2.0;
    for (const s of [-1, 1]) parts.box(0.2, y0 + H + 0.3, 0.2, x + fx * s * (W / 2 - 0.4), (y0 + H + 0.3) / 2, z + fz * s * (W / 2 - 0.4), 0x3a3f44, face);
    parts.box(W + 0.3, H + 0.3, 0.25, x - Math.sin(face) * 0.05, y0 + H / 2, z - Math.cos(face) * 0.05, 0x1d2124, face);
    parts.box(W + 0.6, 0.15, 0.6, x, y0 + H + 0.25, z, 0x3a3f44, face);
    const tex = scoreTexture();
    meshes.push(boardMesh(tex, W, H, x + Math.sin(face) * 0.08, y0 + H / 2, z + Math.cos(face) * 0.08, face, 'sports-cricket-scoreboard', F));
    for (const s of [-1, 1]) colliders.push(boxCollider(null, ...F.toWorld([x + fx * s * (W / 2 - 0.4), z + fz * s * (W / 2 - 0.4)]), 0.4, 0.4));
  }

  // ----- Dugouts for the two teams (west side) -----
  for (const deg of [256, 284]) {
    const r = Math.min(R + 4.4, C.radiusAt(deg) - 1.6);
    const [x, z] = at(deg, r);
    dugout(parts, colliders, F, x, z, Math.atan2(-x, -z), 6.5);
  }

  // ----- Practice nets: three lanes along the fence, where there is room -----
  const netsAt = placeNets(C);
  if (netsAt) practiceNets(parts, nets, colliders, F, netsAt);

  // ----- Heavy roller, parked by the rope -----
  {
    const [x, z] = at(132, R + 2.6);
    const face = Math.atan2(-x, -z);
    const g = new THREE.CylinderGeometry(0.55, 0.55, 1.7, 18);
    g.rotateZ(Math.PI / 2);
    g.rotateY(face);
    g.translate(x, 0.6, z);
    parts.geometry(g, 0x4a5a4c);
    const fx = Math.cos(face), fz = -Math.sin(face), bx = Math.sin(face), bz = Math.cos(face);
    for (const s of [-1, 1]) parts.rod([x + fx * s * 0.9, 0.6, z + fz * s * 0.9], [x + fx * s * 0.6 + bx * 1.8, 0.95, z + fz * s * 0.6 + bz * 1.8], 0.03, 0x2b2f31);
    parts.rod([x + fx * 0.6 + bx * 1.8, 0.95, z + fz * 0.6 + bz * 1.8], [x - fx * 0.6 + bx * 1.8, 0.95, z - fz * 0.6 + bz * 1.8], 0.03, 0x2b2f31);
    colliders.push(boxCollider(null, ...F.toWorld([x, z]), 1.8, 1.8));
  }

  // ----- Benches along the fence (north-east and north-west), facing the middle -----
  const skip = [22, 92, 318, 256, 284, 0, 180];
  for (let deg = 30; deg < 360; deg += 7) {
    if (!((deg >= 30 && deg <= 84) || (deg >= 296 && deg <= 345))) continue;
    if (skip.some((s) => Math.abs(((deg - s + 540) % 360) - 180) < 5)) continue;
    const [x, z] = at(deg, C.radiusAt(deg) - 1.5);
    bench(parts, colliders, F, x, z, Math.atan2(-x, -z));
  }
  parts.frame(null);
  nets.frame(null);
}

// Covered team bench: back and side walls, a sloping roof, a long bench and chairs in front.
export function dugout(parts, colliders, F, x, z, face, W) {
  const fx = Math.cos(face), fz = -Math.sin(face); // along
  const ox = Math.sin(face), oz = Math.cos(face); // towards the field
  const P = (a, b) => [x + fx * a + ox * b, z + fz * a + oz * b];
  const D = 2.2;
  const wall = 0xd8d4c8, roof = 0x2c5d8a;
  parts.beam(P(-W / 2, -D / 2), P(W / 2, -D / 2), 0, 2.4, 0.15, wall);
  for (const s of [-1, 1]) parts.beam(P(s * W / 2, -D / 2), P(s * W / 2, D / 2 - 0.3), 0, 2.4, 0.12, wall);
  // roof: a thin slab, a little higher at the back
  const g = new THREE.BoxGeometry(W + 0.4, 0.08, D + 0.5);
  g.rotateX(-0.08);
  g.rotateY(face);
  const [rx, rz] = P(0, 0.15);
  g.translate(rx, 2.5, rz);
  parts.geometry(g, roof);
  // bench along the back wall, chairs in a row
  const [bx, bz] = P(0, -D / 2 + 0.45);
  parts.box(W - 0.6, 0.06, 0.45, bx, 0.45, bz, 0xb98a4f, face);
  for (const s of [-1, 1]) { const [lx, lz] = P(s * (W / 2 - 0.6), -D / 2 + 0.45); parts.box(0.08, 0.45, 0.4, lx, 0.22, lz, 0x555555, face); }
  for (let i = 0; i < 5; i++) {
    const a = -W / 2 + 0.9 + (i * (W - 1.8)) / 4;
    const [cx, cz] = P(a, D / 2 + 0.5);
    chair(parts, cx, cz, face, i % 2 ? 0x2f5fa8 : 0xc0392b);
  }
  colliders.push(lineCollider(...[P(-W / 2, -D / 2), P(W / 2, -D / 2)].map((p) => F.toWorld(p)), 0.4));
  for (const s of [-1, 1]) colliders.push(lineCollider(F.toWorld(P(s * W / 2, -D / 2)), F.toWorld(P(s * W / 2, D / 2 - 0.3)), 0.35));
}

// Plastic chair facing `face`
export function chair(parts, x, z, face, color) {
  const fx = Math.cos(face), fz = -Math.sin(face), ox = Math.sin(face), oz = Math.cos(face);
  parts.box(0.44, 0.05, 0.42, x, 0.44, z, color, face);
  parts.box(0.44, 0.42, 0.05, x - ox * 0.2, 0.68, z - oz * 0.2, color, face);
  for (const a of [-0.18, 0.18]) for (const b of [-0.16, 0.16]) parts.post(x + fx * a + ox * b, z + fz * a + oz * b, 0, 0.44, 0.015, 0x888888, 5);
}

// Concrete bench: a slab on two legs
export function bench(parts, colliders, F, x, z, face, W = 2.2) {
  const fx = Math.cos(face), fz = -Math.sin(face);
  parts.box(W, 0.08, 0.45, x, 0.44, z, 0xc9c3b6, face);
  for (const s of [-1, 1]) parts.box(0.12, 0.42, 0.38, x + fx * s * (W / 2 - 0.25), 0.21, z + fz * s * (W / 2 - 0.25), 0xa8a294, face);
  colliders.push(lineCollider(F.toWorld([x - fx * W / 2, z - fz * W / 2]), F.toWorld([x + fx * W / 2, z + fz * W / 2]), 0.5));
}

// Practice nets: where three 3 m lanes, 24 m long, fit between the rope and the fence.
function placeNets(C) {
  const W = 9.2, Lh = 12; // across (radial), half length (along the fence)
  for (let deg = 222; deg <= 250; deg += 2) {
    for (let r = C.ropeR + 1.5 + W / 2; r < C.ropeR + 10; r += 0.5) {
      const corners = [[-W / 2, -Lh], [W / 2, -Lh], [W / 2, Lh], [-W / 2, Lh]].map(([u, v]) => [r + u, v]);
      const ok = corners.every(([rr, v]) => {
        const dist = Math.hypot(rr, v);
        const ang = deg + (Math.atan2(v, rr) * 180) / Math.PI;
        return dist < C.radiusAt(ang) - 1.2 && dist > C.ropeR + 1;
      });
      if (ok) return { deg, r, W, Lh };
    }
  }
  return null;
}

function practiceNets(parts, nets, colliders, F, { deg, r }) {
  const d = bearing(deg);
  const t = [-d[1], d[0]]; // along the fence
  const [cx, cz] = [d[0] * r, d[1] * r]; // local = world offset (theta 0)
  const P = (u, v) => [cx + d[0] * u + t[0] * v, cz + d[1] * u + t[1] * v];
  const H = 3.4, lanes = [-3.1, 0, 3.1];
  const net = 0x2a2a2a;
  const face = Math.atan2(t[0], t[1]);
  for (const u of lanes) {
    // green mat with a crease and stumps at the batting end (v = -11)
    const [mx, mz] = P(u, 0);
    parts.box(2.6, 0.03, 22, mx, 0.075, mz, 0x3d7f46, face);
    const [kx, kz] = P(u, -8.8);
    parts.box(2.6, 0.035, 0.06, kx, 0.078, kz, WHITE, face);
    for (const s of [-0.0953, 0, 0.0953]) { const [sx, sz] = P(u + s, -10.06); parts.post(sx, sz, 0, 0.711, 0.019, 0xe8dcc0, 6); }
  }
  // Poles and nets: lane sides at u = ±1.55 around each lane, back end at v = -12
  const sides = [-4.65, -1.55, 1.55, 4.65];
  for (const u of sides) {
    for (let v = -12; v <= 12; v += 4) {
      const [px, pz] = P(u, v);
      parts.post(px, pz, 0, H, 0.04, STEEL, 6);
    }
    const a = P(u, -12), b = P(u, 12);
    parts.rod([a[0], H, a[1]], [b[0], H, b[1]], 0.02, STEEL);
    nets.sheet([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], net, NET_TILE.sports);
    colliders.push(lineCollider(F.toWorld(a), F.toWorld(b), 0.3));
  }
  const a = P(-4.65, -12), b = P(4.65, -12);
  parts.rod([a[0], H, a[1]], [b[0], H, b[1]], 0.02, STEEL);
  nets.sheet([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], net, NET_TILE.sports);
  colliders.push(lineCollider(F.toWorld(a), F.toWorld(b), 0.3));
}

// Scoreboard face: black board with the headings and a score
function scoreTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 468;
  const g = c.getContext('2d');
  g.fillStyle = '#111416';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#e8e2d0';
  g.lineWidth = 8;
  g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#e8e2d0';
  g.font = '700 54px system-ui, sans-serif';
  const cols = [165, 385, 625, 870];
  ['TOTAL', 'WKTS', 'OVERS', 'TARGET'].forEach((t, i) => g.fillText(t, cols[i], 80));
  g.fillStyle = '#ffd34d';
  g.font = '700 118px ui-monospace, Menlo, monospace';
  ['142', '4', '17.3', '186'].forEach((t, i) => g.fillText(t, cols[i], 225));
  g.fillStyle = '#e8e2d0';
  g.font = '700 44px system-ui, sans-serif';
  g.fillText('BATTER  58*        BATTER  21        LAST WKT  96', 512, 380);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

