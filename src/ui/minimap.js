// Mini map (top right): top view around the player, north always up.
// The map slides as you move; the dark "headlight" cone turns with the camera.
// Shows place and road names and the tiranga. Click it to open the full map.

import { MAP_COLORS, drawCampus, drawLabels, drawFlag, drawPlayer, drawNorth } from './mapDraw.js';

const SIZE = 200; // px on screen
const VIEW = 260; // m shown across the map
const SCALE = 1; // px per metre in the pre-drawn campus picture
const MARGIN = 300; // m of extra map around the campus boundary

function bounds(data) {
  const pts = data.boundary?.polygon || data.buildings.flatMap((b) => b.polygon);
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return {
    minX: Math.min(...xs) - MARGIN,
    maxX: Math.max(...xs) + MARGIN,
    minZ: Math.min(...zs) - MARGIN,
    maxZ: Math.max(...zs) + MARGIN,
  };
}

// Draws the whole campus once into an off-screen canvas.
function campusPicture(data, b) {
  const c = document.createElement('canvas');
  c.width = Math.ceil((b.maxX - b.minX) * SCALE);
  c.height = Math.ceil((b.maxZ - b.minZ) * SCALE);
  const g = c.getContext('2d');
  g.fillStyle = MAP_COLORS.background;
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(SCALE, 0, 0, SCALE, -b.minX * SCALE, -b.minZ * SCALE);
  drawCampus(g, data, SCALE);
  return c;
}

export function createMinimap(data, { horizontalFov = 75, onClick } = {}) {
  const b = bounds(data);
  const campus = campusPicture(data, b);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let places = [];
  let roads = [];
  let flag = null;

  const frame = document.createElement('div');
  frame.title = 'Click for the full map (M)';
  frame.style.cssText =
    `position:fixed;top:12px;right:12px;width:${SIZE}px;height:${SIZE}px;border-radius:14px;overflow:hidden;` +
    'border:2px solid rgba(255,255,255,0.85);box-shadow:0 4px 16px rgba(0,0,0,0.35);' +
    `background:${MAP_COLORS.background};z-index:10;cursor:pointer;`;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  canvas.style.cssText = `width:${SIZE}px;height:${SIZE}px;display:block;`;
  frame.append(canvas);
  document.body.appendChild(frame);
  if (onClick) frame.addEventListener('click', onClick);

  const g = canvas.getContext('2d');
  const half = SIZE / 2;
  const pxPerMetre = SIZE / VIEW;
  let coneHalf = ((horizontalFov / 2) * Math.PI) / 180;

  function update(pos, cameraYaw) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels
    g.fillStyle = MAP_COLORS.background;
    g.fillRect(0, 0, SIZE, SIZE);

    // Campus picture, centred on the player (north up, no rotation).
    const viewPx = VIEW * SCALE;
    const sx = (pos.x - b.minX) * SCALE - viewPx / 2;
    const sy = (pos.z - b.minZ) * SCALE - viewPx / 2;
    g.drawImage(campus, sx, sy, viewPx, viewPx, 0, 0, SIZE, SIZE);

    const project = (x, z) => [half + (x - pos.x) * pxPerMetre, half + (z - pos.z) * pxPerMetre];
    const reserved = [];
    reserved.push(drawPlayer(g, half, half, cameraYaw, coneHalf, 78));
    if (flag) {
      const [fx, fy] = project(flag.x, flag.z);
      if (fx > -20 && fy > -5 && fx < SIZE + 5 && fy < SIZE + 25) reserved.push(drawFlag(g, fx, fy, 0.85));
    }
    reserved.push({ x: half - 10, y: 6, w: 20, h: 32 }); // north arrow
    drawLabels(g, { places, roads, project, width: SIZE, height: SIZE, reserved, small: true });
    drawNorth(g, half, 8);
  }

  return {
    update,
    element: frame,
    setFov: (deg) => (coneHalf = ((deg / 2) * Math.PI) / 180),
    setPlaces: (p, r) => {
      places = p;
      roads = r;
    },
    setFlag: (pos) => (flag = pos),
  };
}
