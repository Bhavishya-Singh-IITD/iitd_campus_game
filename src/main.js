import * as THREE from 'three';
import { loadCampus, pickBuilding, highlightBuilding } from './world/campus.js';
import { createCollision } from './player/collision.js';
import { createPlayer, spawnAtGate } from './player/player.js';
import { createFollowCamera } from './player/camera.js';
import { createControlsHint, createSpeedControl } from './ui/hud.js';
import { createLandmarks } from './game/landmarks.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
camera.position.set(0, 300, 400);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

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

createControlsHint();
const followCam = createFollowCamera(camera, renderer.domElement);

// ---------- Load campus, then the player ----------
let campus = null;
let collision = null;
let player = null;
let landmarks = null;
const speedControl = createSpeedControl({ onChange: (v) => player?.setSpeedMultiplier(v) });

async function start() {
  campus = await loadCampus(scene);
  collision = createCollision(campus.data);
  player = await createPlayer(scene);
  player.setSpeedMultiplier(speedControl.value);

  const spawn = spawnAtGate(campus.data, collision);
  if (spawn) {
    player.place(spawn.x, spawn.z, spawn.yaw);
    console.log(`Spawned at ${spawn.gate.name} (x ${spawn.x.toFixed(1)}, z ${spawn.z.toFixed(1)})`);
  } else {
    console.warn('Main Gate not found in campus.json, spawning at the centre.');
    player.place(0, 0, 0);
  }
  followCam.setBehind(player.object.rotation.y);

  // Landmarks are extra: if they fail to load, the game still runs.
  try {
    landmarks = await createLandmarks(scene, campus.data);
    console.log(`Landmarks: ${landmarks.count}`);
  } catch (err) {
    console.warn('Landmarks not loaded:', err.message);
  }
}
start().catch((err) => console.error('Game failed to start:', err));

// ---------- Building inspector ----------
// Option+click a building to see its name and OSM ID (kept on purpose, so the
// owner can point at exact buildings when asking for changes).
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
  hint.textContent = 'Tell Claude the ID to change this building. Option+click empty ground to close.';
  info.append(hint);
  info.style.display = 'block';
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('click', (e) => {
  if (!e.altKey || !campus || document.pointerLockElement) return;
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const b = pickBuilding(campus, raycaster);
  highlightBuilding(campus, b);
  showInfo(b);
});

// ---------- Resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  landmarks?.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Game loop ----------
const timer = new THREE.Timer();
timer.connect(document); // pauses time while the tab is hidden
function animate() {
  requestAnimationFrame(animate);
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.05); // avoid huge jumps on a slow frame
  if (player) {
    player.update(dt, followCam.yaw, collision);
    followCam.update(dt, player.object.position, collision);
  }
  renderer.render(scene, camera);
  if (landmarks && player) {
    landmarks.update(player.object.position);
    landmarks.render(scene, camera);
  }
}
animate();
