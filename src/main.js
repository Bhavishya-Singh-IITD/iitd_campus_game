import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadCampus, pickBuilding, highlightBuilding } from './world/campus.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

// Campus is roughly 2 km x 1.7 km, so the camera needs a long view distance.
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 1, 8000);
camera.position.set(0, 700, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// Temporary fly-around camera, to check the campus
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go under the ground
controls.minDistance = 20;
controls.maxDistance = 3500;
controls.update();

// Light
scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x5a6b45, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(600, 1000, 400);
scene.add(sun);

// Base ground under the whole campus
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(5000, 5000),
  new THREE.MeshLambertMaterial({ color: 0x9aa77a })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

let campus = null;
loadCampus(scene)
  .then((c) => (campus = c))
  .catch((err) => console.error('Campus load failed:', err));

// Building inspector: click a building to see its name and OSM ID (kept on purpose,
// so the owner can point at exact buildings when asking for changes).
const info = document.createElement('div');
info.style.cssText =
  'position:fixed;top:12px;left:12px;max-width:340px;padding:10px 12px;' +
  'background:rgba(255,255,255,0.93);border-radius:8px;color:#222;' +
  'font:13px/1.5 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25);display:none;';
document.body.appendChild(info);

function showInfo(b) {
  info.replaceChildren();
  if (!b) {
    info.style.display = 'none';
    return;
  }
  let cx = 0, cz = 0;
  for (const [x, z] of b.polygon) { cx += x; cz += z; }
  const rows = [
    ['Name', b.name || '(no name in OSM)'],
    ['ID', b.id],
    ['Type', b.kind],
    ['Height', `${b.height} m`],
    ['OSM tag', `building=${b.tags.building}`],
    ['Position', `x ${Math.round(cx / b.polygon.length)}, z ${Math.round(cz / b.polygon.length)}`],
  ];
  for (const [label, value] of rows) {
    const row = document.createElement('div');
    const strong = document.createElement('b');
    strong.textContent = `${label}: `;
    row.append(strong, String(value));
    info.append(row);
  }
  const hint = document.createElement('div');
  hint.style.cssText = 'margin-top:6px;color:#666;font-size:12px;';
  hint.textContent = 'Tell Claude the ID to change this building. Click empty ground to close.';
  info.append(hint);
  info.style.display = 'block';
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!campus || Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return; // drag, not click
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const b = pickBuilding(campus, raycaster);
  highlightBuilding(campus, b);
  showInfo(b);
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
