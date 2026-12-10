// Small building blocks for hand-made objects (gates, room furniture):
// coloured boxes and cylinders merged into one mesh (one draw call), and
// sign boards with text drawn on a canvas.
//
// Objects are built in a local frame (x, y, z) and placed with frameMatrix:
// local z points along `theta` (see frameMatrix), y stays up.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Local -> world: rotate by theta around y, then move to (ox, oz).
// With theta = atan2(dx, dz), local +z points along the world direction (dx, dz)
// and local +x along (dz, -dx).
export function frameMatrix(theta, ox, oz) {
  return new THREE.Matrix4().makeTranslation(ox, 0, oz).multiply(new THREE.Matrix4().makeRotationY(theta));
}

// Same as frameMatrix, for a 2D point [x, z] (used for colliders).
export function frameToWorld(theta, ox, oz) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return ([x, z]) => [ox + x * c + z * s, oz - x * s + z * c];
}

function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

// Box of size (w along x, h up, d along z) centred at (x, y, z), turned by rotY.
export function box(w, h, d, x, y, z, color, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return colored(g, color);
}

// Ceiling panel (w along x, d along z) at height y, seen from below. Its light comes
// from above like a floor's: lit as a face looking down, it would take the dark
// ground colour of the sky light and look almost black.
export function ceiling(w, d, x, y, z, color) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(Math.PI / 2); // face down
  g.translate(x, y, z);
  const normals = g.attributes.normal;
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  return colored(g, color);
}

// Upright cylinder centred at (x, y, z).
export function cylinder(rTop, rBottom, h, x, y, z, color, segments = 14) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, segments);
  g.translate(x, y, z);
  return colored(g, color);
}

const partsMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

// All parts in one mesh, moved from the local frame to the world by matrix.
export function mergeParts(parts, matrix, name) {
  const geo = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (matrix) geo.applyMatrix4(matrix);
  const mesh = new THREE.Mesh(geo, partsMaterial);
  mesh.name = name;
  return mesh;
}

// Canvas texture with a big first line and an optional smaller second line.
// A line too long for the board is drawn smaller so it fits.
export function signTexture(title, subtitle, { bg = '#16325c', fg = '#ffffff', border = '#d9b44a', width = 1024, height = 200 } = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, width, height);
  g.strokeStyle = border;
  g.lineWidth = height * 0.06;
  g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, width - g.lineWidth, height - g.lineWidth);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const line = (text, weight, size, y) => {
    g.font = `${weight} ${size}px system-ui, sans-serif`;
    const room = width - height * 0.4; // leave a margin inside the border
    const w = g.measureText(text).width;
    if (w > room) g.font = `${weight} ${Math.floor((size * room) / w)}px system-ui, sans-serif`;
    g.fillText(text, width / 2, y);
  };
  if (subtitle) {
    line(title, 800, Math.round(height * 0.44), height * 0.36);
    line(subtitle, 700, Math.round(height * 0.28), height * 0.76);
  } else {
    line(title, 800, Math.round(height * 0.58), height * 0.53);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Flat sign (w x h metres) facing local +z, centred at (x, y, z), turned by rotY.
// Unlit, so it reads the same in sun and shade.
export function signPlane(w, h, x, y, z, rotY = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

export function signMesh(texture, planes, matrix, name) {
  const geo = mergeGeometries(planes, false);
  planes.forEach((p) => p.dispose());
  if (matrix) geo.applyMatrix4(matrix);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture }));
  mesh.name = name;
  return mesh;
}
