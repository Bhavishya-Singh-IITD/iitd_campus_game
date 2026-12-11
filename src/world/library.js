// Central Library outside (owner, 11 Dec afternoon; the walls with their three floors come
// from facades.js 'library'):
// - the first-floor entrance where the bridge from Dogra Hall comes in: a dark frame round
//   the opening, a step-over sill and the board "केन्द्रीय पुस्तकालय · CENTRAL LIBRARY"
//   over it, as in the owner's photo from the bridge;
// - on the roof: two cooling towers, two tilted solar panel frames and a stair room (photo);
// - the three kiosks against the north face (owner's screenshot): AMUL, Nescafe, Shiru
//   Cafe. Each gets light walls, a coloured band with its name board, a serving window with
//   a counter, a rolled-up shutter and an awning. (Their bodies are buildings in
//   overrides.js, so they block the player and Option+click finds them.)
// Returns floors (the sill in the door) for collision. Sizes are guesses (TODO owner).
//
// Local frame = the library frame (dograLayout.js): x = a along the east face (south),
// z = s into the library (west), y up.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cylinder, signPlane, signMesh, signTexture } from './shapes.js';
import { LEVEL, LIBRARY, LIB_DOOR, LIB_AXES, libPoint, KIOSK, KIOSKS } from './dograLayout.js';

let mat = null;
function glowing() {
  if (mat) return mat;
  mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.3;'
    );
  };
  return mat;
}

function libraryMatrix() {
  const [ux, uz] = LIB_AXES.U;
  const theta = Math.atan2(-uz, ux); // local +x -> along the east face, local +z -> into the library
  return new THREE.Matrix4().makeTranslation(LIBRARY.from[0], 0, LIBRARY.from[1]).multiply(new THREE.Matrix4().makeRotationY(theta));
}

// The board over the entrance: one line, Hindi and English, white on near-black (photo).
function entranceTexture() {
  const W = 1600, H = 180;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#1d1c1b';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#5a5651';
  g.lineWidth = 8;
  g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = '#f4f1ea';
  g.textBaseline = 'middle';
  g.textAlign = 'right';
  g.font = '600 92px "Kohinoor Devanagari", "Noto Sans Devanagari", system-ui, sans-serif';
  g.fillText('केन्द्रीय पुस्तकालय', W / 2 - 60, H / 2 + 6);
  g.beginPath();
  g.arc(W / 2, H / 2, 22, 0, Math.PI * 2);
  g.fill();
  g.textAlign = 'left';
  g.font = '700 88px system-ui, sans-serif';
  g.fillText('CENTRAL LIBRARY', W / 2 + 60, H / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- Entrance on the first floor ----------
function buildEntrance(parts, signs, out) {
  const a0 = LIB_DOOR.a - LIB_DOOR.half, a1 = LIB_DOOR.a + LIB_DOOR.half, top = LIB_DOOR.top;
  const FRAME = 0x3a3633;
  // Frame on the face round the opening (sides and top), just proud of the wall
  parts.push(box(0.28, top + 0.3 - LEVEL, 0.12, a0 - 0.14, (LEVEL + top + 0.3) / 2, -0.06, FRAME));
  parts.push(box(0.28, top + 0.3 - LEVEL, 0.12, a1 + 0.14, (LEVEL + top + 0.3) / 2, -0.06, FRAME));
  parts.push(box(a1 - a0 + 0.56, 0.3, 0.12, LIB_DOOR.a, top + 0.15, -0.06, FRAME));
  // Sill through the wall (grey granite), flush with the bridge deck
  parts.push(box(a1 - a0, 0.06, LIBRARY.wall + 0.5, LIB_DOOR.a, LEVEL + 0.01, (LIBRARY.wall - 0.5) / 2 + 0.05, 0x8d8a86));
  // Board over the door, on the dark band under the second floor
  const bw = 6.2, bh = 0.7, by = top + 0.3 + 0.08 + bh / 2;
  parts.push(box(bw + 0.12, bh + 0.12, 0.06, LIB_DOOR.a, by, -0.05, 0x111111));
  signs.push(signPlane(bw, bh, LIB_DOOR.a, by, -0.09, Math.PI)); // facing out (-z)
  // Floor through the door (the bridge's floor reaches the wall; the room's starts inside)
  out.floors.push({
    polygon: [[a0, -0.45], [a1, -0.45], [a1, LIBRARY.wall + 0.15], [a0, LIBRARY.wall + 0.15]].map(([a, s]) => libPoint(a, s)),
    y: LEVEL,
    upper: true,
  });
}

// ---------- Roof ----------
function buildRoof(parts) {
  const y = LIBRARY.top;
  // Two cooling towers near the north-east corner (photo: on the left, seen from the bridge)
  for (const [a, s] of [[6, 7], [6, 12.5]]) {
    parts.push(cylinder(1.7, 1.9, 2.6, a, y + 1.3, s, 0x8f9a8c, 16));
    parts.push(cylinder(1.75, 1.75, 0.25, a, y + 2.7, s, 0x6f7a6c, 16));
    parts.push(cylinder(1.2, 1.4, 1.0, a, y + 3.3, s, 0x9aa596, 16));
    parts.push(cylinder(0.9, 0.9, 0.1, a, y + 3.85, s, 0x3a3f3a, 16));
    for (const [oa, os] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) parts.push(box(0.12, 0.6, 0.12, a + oa, y + 0.3, s + os, 0x555a55));
  }
  // Two tilted solar panel frames (photo: big panels on steel legs), facing south
  for (const s of [20, 30]) {
    const a = 22, w = 8, d = 3.4, tilt = 0.45;
    const g = new THREE.BoxGeometry(d, 0.08, w);
    g.rotateZ(-tilt);
    g.translate(a, y + 1.6, s);
    const panel = g.toNonIndexed();
    g.dispose();
    panel.deleteAttribute('uv');
    const c = new THREE.Color(0x26354f), cols = new Float32Array(panel.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i);
    panel.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    parts.push(panel);
    for (const ds of [-w / 2 + 0.3, 0, w / 2 - 0.3]) {
      parts.push(box(0.1, 2.2, 0.1, a + d * 0.42, y + 1.1, s + ds, 0x7d8288));
      parts.push(box(0.1, 0.9, 0.1, a - d * 0.42, y + 0.45, s + ds, 0x7d8288));
    }
  }
  // Stair room
  parts.push(box(5, 3, 4, 36, y + 1.5, 10, 0xd3b497));
  parts.push(box(5.3, 0.15, 4.3, 36, y + 3.07, 10, 0xe6ccb3));
}

// ---------- Kiosks ----------
// Local frame of each: x = along the face (s), z = out from the face (north), y up.
function buildKiosk(k, parts, scene) {
  const len = k.s[1] - k.s[0], D = KIOSK.depth, H = KIOSK.height;
  const p0 = libPoint(0, k.s[0]), p1 = libPoint(0, k.s[1]);
  const ux = (p1[0] - p0[0]) / len, uz = (p1[1] - p0[1]) / len; // along the face
  const nx = -LIB_AXES.U[0], nz = -LIB_AXES.U[1]; // out of the north face
  const m = new THREE.Matrix4().set(ux, 0, nx, p0[0], 0, 1, 0, 0, uz, 0, nz, p0[1], 0, 0, 0, 1);
  const local = [];
  const col = new THREE.Color(k.colors.bg).getHex();
  const WALLC = 0xeee7d8;
  // Light walls (just outside the building's own box), a coloured band at the top, a plinth
  local.push(box(len + 0.04, H - 0.7, D + 0.02, len / 2, (H - 0.7) / 2, D / 2, WALLC));
  local.push(box(len + 0.1, 0.7, D + 0.08, len / 2, H - 0.35, D / 2 + 0.02, col));
  local.push(box(len + 0.06, 0.25, D + 0.04, len / 2, 0.125, D / 2, 0x8f8a82));
  local.push(box(len + 0.2, 0.08, D + 0.2, len / 2, H + 0.04, D / 2, 0xd9d4ca)); // roof edge
  // Serving window: dark opening, steel counter, rolled-up shutter, awning
  const w0 = 0.7, w1 = len - 0.7;
  local.push(box(w1 - w0, 1.25, 0.04, (w0 + w1) / 2, 1.05 + 0.625, D + 0.02, 0x2b2f33));
  local.push(box(w1 - w0 + 0.1, 0.05, 0.45, (w0 + w1) / 2, 1.05, D + 0.22, 0xb9bec4)); // counter top
  local.push(box(w1 - w0 + 0.1, 1.0, 0.06, (w0 + w1) / 2, 0.5, D + 0.03, 0xd6cfc0)); // counter front
  local.push(box(w1 - w0 + 0.1, 0.22, 0.2, (w0 + w1) / 2, 2.42, D + 0.1, 0x9a9fa5)); // shutter box
  const aw = new THREE.BoxGeometry(w1 - w0 + 0.4, 0.06, 1.0);
  aw.rotateX(0.32);
  aw.translate((w0 + w1) / 2, 2.62, D + 0.5);
  const awn = aw.toNonIndexed();
  aw.dispose();
  awn.deleteAttribute('uv');
  const c = new THREE.Color(col), cols = new Float32Array(awn.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set([c.r, c.g, c.b], i);
  awn.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  local.push(awn);
  // A dustbin at one end (blue, like the ones by the library in the photo)
  local.push(cylinder(0.26, 0.22, 0.75, len + 0.45, 0.375, D - 0.4, 0x2f6fb5, 12));
  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(m);
  parts.push(geo);
  // Name board on the coloured band, facing out
  const tex = signTexture(k.board, null, { ...k.colors, width: 1024, height: 170 });
  scene.add(signMesh(tex, [signPlane(Math.min(len - 0.6, 5.5), 0.56, len / 2, H - 0.35, D + 0.065)], m, `${k.name} board`));
}

// ---------- Main ----------
export function createLibrary(scene) {
  const out = { floors: [] };
  const matrix = libraryMatrix();
  const parts = [], signs = [];
  buildEntrance(parts, signs, out);
  buildRoof(parts);
  const geo = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  geo.applyMatrix4(matrix);
  const mesh = new THREE.Mesh(geo, glowing());
  mesh.name = 'library-outside';
  scene.add(mesh);
  scene.add(signMesh(entranceTexture(), signs, matrix, 'Central Library board'));
  const kparts = [];
  for (const k of KIOSKS) buildKiosk(k, kparts, scene);
  const kg = mergeGeometries(kparts, false);
  kparts.forEach((g) => g.dispose());
  const kmesh = new THREE.Mesh(kg, glowing());
  kmesh.name = 'library-kiosks';
  scene.add(kmesh);
  return out;
}
