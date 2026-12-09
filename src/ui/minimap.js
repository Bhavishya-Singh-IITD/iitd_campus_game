// Mini map (top right): top view around the player, north always up.
// The map slides as you move; the dark "headlight" cone turns with the camera.

const SIZE = 200; // px on screen
const VIEW = 260; // m shown across the map
const SCALE = 1; // px per metre in the pre-drawn campus picture
const MARGIN = 300; // m of extra map around the campus boundary

const COLORS = {
  background: '#9aa77a',
  grass: '#6aa84f',
  wood: '#3f7a3a',
  sports: '#4c9a45',
  water: '#3a7bd5',
  road: '#5a5a5a',
  footway: '#c9c9c9',
  cycleStand: '#7d8a96',
  buildings: { academic: '#b8c4d6', hostel: '#b5583c', housing: '#e3d3b0', sports: '#f5f5f5', food: '#e8a33d' },
};
const GROUND_STYLE = {
  grass: 'grass', park: 'grass', wood: 'wood', water: 'water',
  pitch: 'sports', track: 'sports', sports_centre: 'sports', stadium: 'sports',
};
const ROAD_WIDTH = { tertiary: 8, residential: 6, service: 4, footway: 2, path: 1.5 };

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
function drawCampus(data, b) {
  const c = document.createElement('canvas');
  c.width = Math.ceil((b.maxX - b.minX) * SCALE);
  c.height = Math.ceil((b.maxZ - b.minZ) * SCALE);
  const g = c.getContext('2d');
  const X = (x) => (x - b.minX) * SCALE;
  const Z = (z) => (z - b.minZ) * SCALE;
  const fillPoly = (poly, color) => {
    g.beginPath();
    poly.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  };

  g.fillStyle = COLORS.background;
  g.fillRect(0, 0, c.width, c.height);

  for (const gr of data.grounds || []) {
    const style = GROUND_STYLE[gr.type];
    if (style) fillPoly(gr.polygon, COLORS[style]);
  }

  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const pass of ['road', 'footway']) {
    for (const r of data.roads) {
      const isFoot = r.type === 'footway' || r.type === 'path';
      if ((pass === 'footway') !== isFoot) continue;
      g.beginPath();
      r.points.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.strokeStyle = COLORS[pass];
      g.lineWidth = (ROAD_WIDTH[r.type] || 4) * SCALE;
      g.stroke();
    }
  }

  for (const s of data.cycleStands || []) fillPoly(s.polygon, COLORS.cycleStand);
  for (const bld of data.buildings) fillPoly(bld.polygon, COLORS.buildings[bld.kind] || COLORS.buildings.academic);

  if (data.boundary) {
    g.beginPath();
    data.boundary.polygon.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.closePath();
    g.setLineDash([10 * SCALE, 8 * SCALE]);
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 2.5 * SCALE;
    g.stroke();
    g.setLineDash([]);
  }
  return c;
}

export function createMinimap(data, { horizontalFov = 75 } = {}) {
  const b = bounds(data);
  const campus = drawCampus(data, b);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const frame = document.createElement('div');
  frame.style.cssText =
    `position:fixed;top:12px;right:12px;width:${SIZE}px;height:${SIZE}px;border-radius:14px;overflow:hidden;` +
    'border:2px solid rgba(255,255,255,0.85);box-shadow:0 4px 16px rgba(0,0,0,0.35);' +
    `background:${COLORS.background};pointer-events:none;z-index:10;`;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  canvas.style.cssText = `width:${SIZE}px;height:${SIZE}px;display:block;`;
  frame.append(canvas);
  document.body.appendChild(frame);
  const g = canvas.getContext('2d');
  const half = (SIZE * dpr) / 2;
  let coneHalf = ((horizontalFov / 2) * Math.PI) / 180;

  function update(pos, cameraYaw) {
    const W = SIZE * dpr;
    g.fillStyle = COLORS.background;
    g.fillRect(0, 0, W, W);

    // Campus picture, centred on the player (north up, no rotation).
    const viewPx = VIEW * SCALE;
    const sx = (pos.x - b.minX) * SCALE - viewPx / 2;
    const sy = (pos.z - b.minZ) * SCALE - viewPx / 2;
    g.drawImage(campus, sx, sy, viewPx, viewPx, 0, 0, W, W);

    // "Headlight" view cone, pointing where the camera looks.
    const ang = Math.atan2(-Math.cos(cameraYaw), -Math.sin(cameraYaw)); // forward = (-sin, -cos) in x/z
    const R = 78 * dpr;
    const grad = g.createRadialGradient(half, half, 0, half, half, R);
    grad.addColorStop(0, 'rgba(0,0,0,0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.beginPath();
    g.moveTo(half, half);
    g.arc(half, half, R, ang - coneHalf, ang + coneHalf);
    g.closePath();
    g.fillStyle = grad;
    g.fill();

    // Player dot
    g.beginPath();
    g.arc(half, half, 5.5 * dpr, 0, Math.PI * 2);
    g.fillStyle = '#ff7a1a';
    g.fill();
    g.lineWidth = 2 * dpr;
    g.strokeStyle = '#ffffff';
    g.stroke();

    // North: red arrow + "N" at the top (only north is labelled)
    const top = 8 * dpr;
    g.beginPath();
    g.moveTo(half, top);
    g.lineTo(half - 7 * dpr, top + 12 * dpr);
    g.lineTo(half + 7 * dpr, top + 12 * dpr);
    g.closePath();
    g.fillStyle = '#e53935';
    g.fill();
    g.lineWidth = 1.5 * dpr;
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.stroke();
    g.font = `bold ${13 * dpr}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.lineWidth = 3 * dpr;
    g.strokeText('N', half, top + 14 * dpr);
    g.fillStyle = '#e53935';
    g.fillText('N', half, top + 14 * dpr);
  }

  return {
    update,
    element: frame,
    setFov: (deg) => (coneHalf = ((deg / 2) * Math.PI) / 180),
  };
}
