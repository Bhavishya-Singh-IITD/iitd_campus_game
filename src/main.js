import * as THREE from 'three';
import { loadCampus, pickBuilding, highlightBuilding } from './world/campus.js';
import { createCollision } from './player/collision.js';
import { createPlayer, spawnAtGate } from './player/player.js';
import { createFollowCamera } from './player/camera.js';
import { createControlsHint, createSpeedControl } from './ui/hud.js';
import { createLandmarks } from './game/landmarks.js';
import { createProps } from './world/props.js';
import { createGroundText } from './world/groundText.js';
import { createQuickTravel } from './ui/menu.js';
import { createMinimap } from './ui/minimap.js';
import { createFullMap } from './ui/fullmap.js';
import { createCoords } from './ui/coords.js';
import { createBoundaryWall, WALL_HEIGHT } from './world/boundary.js';
import { createGates } from './world/gates.js';
import { createInteriors } from './world/interiors.js';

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
let props = null;
let minimap = null;
let coords = null;
let fullMap = null;
const speedControl = createSpeedControl({ onChange: (v) => player?.setSpeedMultiplier(v) });

// Horizontal field of view of the camera, for the minimap's view cone.
const horizontalFov = () =>
  (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) * 180) / Math.PI;

// Jump to a place from the list: nearest open spot, facing the place.
// Returns true if the player was moved.
function goTo(place) {
  if (!player || !collision) return false;
  let spot;
  if (place.spawn) spot = spawnAtGate(campus.data, collision);
  else {
    const s = place.stand;
    spot = s && !collision.isBlocked(s.x, s.z) ? { x: s.x, z: s.z } : collision.findFreeSpot(place.x, place.z);
    if (spot) {
      const dx = place.x - spot.x, dz = place.z - spot.z;
      spot.yaw = Math.hypot(dx, dz) > 0.5 ? Math.atan2(dx, dz) : player.object.rotation.y;
    }
  }
  if (!spot) {
    console.warn(`No open spot found near ${place.name}`);
    return false;
  }
  player.place(spot.x, spot.z, spot.yaw);
  followCam.setBehind(spot.yaw);
  if (place.lookUp) followCam.lookUp(); // e.g. the tall flag at Himadri Circle
  else followCam.setPitch(0.2); // a bit flatter than normal, so the building and its name fit
  return true;
}

// A name clicked on the full map (see mapDraw.js drawLabels).
// Places in the jump list go to the same spot as the list; other places to the nearest
// open spot; a road name puts the player on that road, facing along it.
function goToMapName(label) {
  if (!player || !collision) return false;
  const p = label.place;
  if (!p) {
    const spot = collision.findFreeSpot(label.x, label.z);
    if (!spot) return false;
    player.place(spot.x, spot.z, label.yaw);
    followCam.setBehind(label.yaw);
    followCam.setPitch(0.2);
    return true;
  }
  const jump = (landmarks?.jumps || []).find(
    (j) =>
      !j.spawn &&
      ((p.landmark && j.landmark === p.landmark.id) || (j.name === p.name && Math.hypot(j.x - p.x, j.z - p.z) < 80))
  );
  return goTo(jump || { name: p.name, x: p.x, z: p.z });
}

async function start() {
  campus = await loadCampus(scene);
  const wall = createBoundaryWall(scene, campus.data);
  const gates = createGates(scene, campus.data);
  const rooms = createInteriors(scene, campus.data);
  props = createProps(scene, campus.data);
  createGroundText(scene, campus.data);
  collision = createCollision(campus.data, {
    extraPolygons: [...props.colliders, ...gates.colliders, ...rooms.colliders],
    walls: wall?.segments || [],
    wallHeight: WALL_HEIGHT,
  });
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

  fullMap = createFullMap(campus.data, { horizontalFov: horizontalFov(), onPick: goToMapName });
  minimap = createMinimap(campus.data, { horizontalFov: horizontalFov(), onClick: () => fullMap.open() });
  coords = createCoords(minimap.element);
  if (props.flag) {
    minimap.setFlag(props.flag);
    fullMap.setFlag(props.flag);
  }

  // Landmarks are extra: if they fail to load, the game still runs.
  try {
    landmarks = await createLandmarks(scene, campus.data);
    console.log(`Landmarks: ${landmarks.count}`);
    minimap.setPlaces(landmarks.places, landmarks.roads);
    fullMap.setPlaces(landmarks.places, landmarks.roads);
    if (landmarks.jumps.length) {
      const menu = createQuickTravel(landmarks.jumps, goTo);
      // Building inspector card goes below the jump list (which grows when a group opens).
      const placeInfo = () => (info.style.top = `${menu.element.getBoundingClientRect().bottom + 10}px`);
      placeInfo();
      new ResizeObserver(placeInfo).observe(menu.element);
    }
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

// ---------- Full map keys: M opens / closes, Esc closes ----------
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || !fullMap) return;
  if (e.code === 'KeyM' && !e.repeat) fullMap.toggle();
  else if (e.code === 'Escape') fullMap.close();
});

// ---------- Resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  landmarks?.setSize(window.innerWidth, window.innerHeight);
  minimap?.setFov(horizontalFov());
  fullMap?.setFov(horizontalFov());
});

// ---------- Game loop ----------
const timer = new THREE.Timer();
timer.connect(document); // pauses time while the tab is hidden
function animate() {
  requestAnimationFrame(animate);
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.05); // avoid huge jumps on a slow frame
  if (player) {
    if (!fullMap?.isOpen) {
      // The game pauses while the full map is open.
      player.update(dt, followCam.yaw, collision);
      followCam.update(dt, player.object.position, collision);
    }
    minimap?.update(player.object.position, followCam.yaw);
    coords?.update(player.object.position);
    fullMap?.setPlayer(player.object.position, followCam.yaw);
  }
  props?.update(timer.getElapsed());
  renderer.render(scene, camera);
  if (landmarks && player) {
    landmarks.update(player.object.position);
    landmarks.render(scene, camera);
  }
}
animate();
