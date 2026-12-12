// Mother Dairy (both) and SCOOPS, built like the AMUL / Nescafe / Shiru kiosks by Central
// Library (library.js buildKiosk): light walls, a coloured band with the name board, a
// serving window with a steel counter, a rolled-up shutter, an awning and a blue dustbin.
// The bodies are buildings (overrides.js), so they block the player, show on the maps and
// Option+click finds them. Shops and sizes: shopKioskLayout.js.
// Local frame of each: x = along the front, z = out of the front, y up; origin = back corner.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cylinder, signPlane, signMesh, signTexture } from './shapes.js';
import { SHOP_KIOSKS, SHOP_HEIGHT, shopFrameFrom } from './shopKioskLayout.js';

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

function buildShop(k, building, parts, scene) {
  const f = shopFrameFrom(k, building.polygon);
  const len = f.len, D = k.depth, H = SHOP_HEIGHT;
  const ox = f.a[0] - f.nx * D, oz = f.a[1] - f.nz * D;
  const m = new THREE.Matrix4().set(f.ux, 0, f.nx, ox, 0, 1, 0, 0, f.uz, 0, f.nz, oz, 0, 0, 0, 1);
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
  // A dustbin at one end
  local.push(cylinder(0.26, 0.22, 0.75, len + 0.45, 0.375, D - 0.4, 0x2f6fb5, 12));
  const geo = mergeGeometries(local, false);
  local.forEach((g) => g.dispose());
  geo.applyMatrix4(m);
  parts.push(geo);
  // Name board on the coloured band, facing out
  const tex = signTexture(k.board, null, { ...k.colors, width: 1024, height: 170 });
  scene.add(signMesh(tex, [signPlane(Math.min(len - 0.6, 5.5), 0.56, len / 2, H - 0.35, D + 0.065)], m, `${k.name} board`));
}

export function createShopKiosks(scene, data) {
  const parts = [];
  for (const k of SHOP_KIOSKS) {
    const b = data.buildings.find((x) => x.id === k.id);
    if (b) buildShop(k, b, parts, scene);
  }
  if (!parts.length) return;
  const geo = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, glowing());
  mesh.name = 'shop-kiosks';
  scene.add(mesh);
}
