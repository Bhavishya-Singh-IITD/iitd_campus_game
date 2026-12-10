// Small hand-made objects on top of the OSM campus:
// - the tall national flag (tiranga) at Himadri Circle
// - open cycle stands (roof on posts with bicycles), from overrides.js
// - big stones (one object per group, e.g. "Stones"), from overrides.js

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeShape } from './campus.js';

// ---------- Flag ----------
const FLAG_GROUND_ID = 'way/358707941'; // OSM "Himadri Circle" (grass in the roundabout)
const POLE_HEIGHT = 40; // m
const FLAG_WIDTH = 12; // m (3:2 like the real flag)
const FLAG_HEIGHT = 8;
const BASE_SIZE = 4; // m, square plinth the player can't walk through

export function tirangaTexture() {
  const w = 600, h = 400;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#FF9933';
  g.fillRect(0, 0, w, h / 3);
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, h / 3, w, h / 3);
  g.fillStyle = '#138808';
  g.fillRect(0, (2 * h) / 3, w, h / 3);
  // Ashoka Chakra: navy wheel with 24 spokes in the white band
  const cx = w / 2, cy = h / 2, r = (h / 3) * 0.42;
  g.strokeStyle = '#000080';
  g.fillStyle = '#000080';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 1.6;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function polygonCentre(p) {
  let x = 0, z = 0;
  for (const [px, pz] of p) { x += px; z += pz; }
  return [x / p.length, z / p.length];
}

function createFlag(scene, x, z) {
  const group = new THREE.Group();
  group.name = 'flag';
  group.position.set(x, 0, z);
  // Cloth flies toward north, so it's seen full width from the main road (east-west here).
  group.rotation.y = Math.PI / 2;

  const metal = new THREE.MeshLambertMaterial({ color: 0xd8d8d8 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(BASE_SIZE, 1.2, BASE_SIZE), new THREE.MeshLambertMaterial({ color: 0xbfb7a8 }));
  base.position.y = 0.6;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, POLE_HEIGHT, 16), metal);
  pole.position.y = POLE_HEIGHT / 2 + 1.2;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshLambertMaterial({ color: 0xd4af37 }));
  cap.position.y = POLE_HEIGHT + 1.4;
  group.add(base, pole, cap);

  // Flag cloth: plane whose left edge sits on the pole; vertices wave over time.
  const geo = new THREE.PlaneGeometry(FLAG_WIDTH, FLAG_HEIGHT, 24, 12);
  geo.translate(FLAG_WIDTH / 2, 0, 0);
  const rest = geo.attributes.position.array.slice();
  const tex = tirangaTexture();
  // A little self-glow keeps the colours bright on the shaded side too.
  const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
    map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, side: THREE.DoubleSide,
  }));
  cloth.position.set(0.3, POLE_HEIGHT + 1.2 - FLAG_HEIGHT / 2 - 0.3, 0);
  group.add(cloth);
  scene.add(group);

  const pos = geo.attributes.position;
  function update(t) {
    for (let i = 0; i < pos.count; i++) {
      const fx = rest[i * 3]; // 0 at the pole .. FLAG_WIDTH at the free end
      const k = fx / FLAG_WIDTH;
      pos.array[i * 3 + 2] = Math.sin(fx * 0.55 - t * 3.2) * 0.6 * k + Math.sin(fx * 0.9 - t * 4.1) * 0.15 * k;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  const h = BASE_SIZE / 2;
  const collider = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
  return { update, collider, position: { x, z } };
}

// ---------- Cycle stand ----------
const ROOF_HEIGHT = 2.6;

function createCycleStand(stand) {
  const roofGeos = [];
  const bikeGeos = [];
  const ring = stand.polygon;

  // Roof: the old building footprint as a thin slab on posts.
  const shape = makeShape(ring);
  if (shape) {
    const roof = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
    roof.rotateX(-Math.PI / 2);
    roof.translate(0, ROOF_HEIGHT, 0);
    roofGeos.push(roof); // ExtrudeGeometry is already non-indexed
  }
  for (const [px, pz] of ring) {
    const post = new THREE.CylinderGeometry(0.08, 0.08, ROOF_HEIGHT, 6);
    post.translate(px, ROOF_HEIGHT / 2, pz);
    roofGeos.push(post.toNonIndexed());
  }

  // A row of simple bicycles along the longest edge, inside the footprint.
  let longest = 0, a = ring[0], b = ring[1];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > longest) { longest = l; a = p; b = q; }
  }
  const [cx, cz] = polygonCentre(ring);
  const ux = (b[0] - a[0]) / longest, uz = (b[1] - a[1]) / longest;
  const angle = Math.atan2(uz, ux);
  const count = Math.max(2, Math.floor(longest / 0.9));
  for (let i = 0; i < count; i++) {
    const s = (i - (count - 1) / 2) * 0.9; // along the edge
    // One bike, built along its own z axis (front wheel at -z).
    const wheel1 = new THREE.TorusGeometry(0.33, 0.04, 6, 14);
    wheel1.rotateY(Math.PI / 2); // wheel stands in the bike's length direction
    wheel1.translate(0, 0.35, -0.5);
    const wheel2 = wheel1.clone();
    wheel2.translate(0, 0, 1.0);
    const frame = new THREE.BoxGeometry(0.06, 0.06, 1.0);
    frame.translate(0, 0.6, 0);
    const bar = new THREE.BoxGeometry(0.5, 0.05, 0.05);
    bar.translate(0, 0.9, -0.45);
    for (const g of [wheel1, wheel2, frame, bar]) {
      g.rotateY(-angle); // bikes stand side by side along the longest edge
      g.translate(cx + ux * s, 0, cz + uz * s);
      bikeGeos.push(g.index ? g.toNonIndexed() : g);
    }
  }
  return { roofGeos, bikeGeos };
}

// ---------- Stones ----------
const STONE_TINTS = [0x8b8378, 0x7d776d, 0x958c7f, 0x86806f];

// Same numbers for the same seed every time, so a stone never changes shape.
function seeded(seed) {
  let t = seed * 9301 + 49297;
  return () => {
    t = (t * 9301 + 49297) % 233280;
    return t / 233280;
  };
}

// A rough rock: a round mesh pushed in and out in a few places, flat underneath,
// with flat faces so it looks chipped rather than smooth.
function rockGeometry({ center, size, angle = 0, seed = 1 }) {
  const rnd = seeded(seed);
  const waves = Array.from({ length: 4 }, () => ({
    fx: 1.5 + rnd() * 3, fy: 1.5 + rnd() * 3, fz: 1.5 + rnd() * 3,
    phase: rnd() * Math.PI * 2, amp: 0.06 + rnd() * 0.1,
  }));
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const [length, height, width] = size;
  const a = (angle * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const tint = new THREE.Color(STONE_TINTS[seed % STONE_TINTS.length]);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let r = 1;
    for (const w of waves) r += w.amp * Math.sin(x * w.fx + w.phase) * Math.sin(y * w.fy + w.phase * 0.7) * Math.sin(z * w.fz + w.phase * 1.3);
    x *= r; y *= r; z *= r;
    y = Math.max(y, -0.35) + 0.35; // flat base sitting on the ground
    const lx = (x * length) / 2, ly = (y * height) / 1.6 - 0.08, lz = (z * width) / 2; // sunk 8 cm into the ground
    pos.setXYZ(i, center[0] + lx * ca - lz * sa, ly, center[1] + lx * sa + lz * ca);
    const shade = 0.8 + 0.2 * Math.min(1, ly / height); // a bit darker near the ground
    colors.set([tint.r * shade, tint.g * shade, tint.b * shade], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  return geo;
}

// Footprint (rectangle, a little smaller than the stone) so the player walks around it.
function rockCollider({ center, size, angle = 0 }) {
  const a = (angle * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const hl = size[0] * 0.4, hw = size[2] * 0.4;
  return [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([x, z]) => [center[0] + x * ca - z * sa, center[1] + x * sa + z * ca]);
}

const stoneMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

function createStones(scene, group) {
  const mesh = new THREE.Mesh(mergeGeometries(group.rocks.map(rockGeometry), false), stoneMaterial);
  mesh.name = group.name;
  const obj = new THREE.Group();
  obj.name = group.name; // one object for all the stones of this group
  obj.add(mesh);
  scene.add(obj);
  return group.rocks.map(rockCollider);
}

// ---------- All props ----------
export function createProps(scene, data) {
  const colliders = [];
  const updaters = [];

  const ground = (data.grounds || []).find((g) => g.id === FLAG_GROUND_ID);
  let flag = null;
  if (ground) {
    const [fx, fz] = polygonCentre(ground.polygon);
    flag = createFlag(scene, fx, fz);
    colliders.push(flag.collider);
    updaters.push(flag.update);
  } else {
    console.warn('Himadri Circle not found in campus.json, flag skipped.');
  }

  const roofGeos = [], bikeGeos = [];
  for (const stand of data.cycleStands || []) {
    const parts = createCycleStand(stand);
    roofGeos.push(...parts.roofGeos);
    bikeGeos.push(...parts.bikeGeos);
  }
  if (roofGeos.length) {
    const roof = new THREE.Mesh(mergeGeometries(roofGeos, false), new THREE.MeshLambertMaterial({ color: 0x7d8a96 }));
    roof.name = 'cycle-stand-roofs';
    scene.add(roof);
  }
  if (bikeGeos.length) {
    const bikes = new THREE.Mesh(mergeGeometries(bikeGeos, false), new THREE.MeshLambertMaterial({ color: 0x2a6fb0 }));
    bikes.name = 'cycle-stand-bikes';
    scene.add(bikes);
  }

  for (const group of data.stones || []) colliders.push(...createStones(scene, group));

  return {
    colliders,
    flag: flag && flag.position,
    update: (t) => updaters.forEach((u) => u(t)),
  };
}
