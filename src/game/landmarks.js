// Landmarks from public/data/landmarks.json:
// - a floating name label above each one, visible within 150 m, fading with distance
// - an info card (bottom left) when the player is within 15 m of the landmark
//   (measured to the building's walls, so big buildings work too)

import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const LABEL_RANGE = 150; // m, labels hidden beyond this
const LABEL_FULL = 60; // m, labels fully visible up to this, then fade out
const CARD_RANGE = 15; // m, card shows within this
const CARD_KEEP = 18; // m, card stays until you're this far (stops flicker at the edge)
const LABEL_LIFT = 4; // m above the roof (or the ground for gates)

const CATEGORY_COLORS = {
  gate: '#f5b942',
  academic: '#7fb3ff',
  hostel: '#ff8a65',
  sports: '#7ad67a',
  'student life': '#c58cff',
};

function pointInPolygon(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i];
    const [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToPolygon(p, x, z) {
  if (pointInPolygon(p, x, z)) return 0;
  let best = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j];
    const [bx, bz] = p[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}

function makeLabel(name, color) {
  const el = document.createElement('div');
  el.style.cssText =
    'display:flex;align-items:center;gap:6px;padding:3px 8px;border-radius:12px;white-space:nowrap;' +
    'background:rgba(20,24,32,0.72);color:#fff;font:600 13px/1.3 system-ui,sans-serif;' +
    'pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,0.6);';
  const dot = document.createElement('span');
  dot.style.cssText = `width:8px;height:8px;border-radius:50%;background:${color};flex:none;`;
  el.append(dot, name);
  return el;
}

function makeCard() {
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:12px;bottom:48px;max-width:320px;padding:12px 14px;border-radius:10px;' +
    'background:rgba(20,24,32,0.85);color:#fff;font:13px/1.5 system-ui,sans-serif;' +
    'box-shadow:0 4px 16px rgba(0,0,0,0.35);display:none;pointer-events:none;';
  document.body.appendChild(el);
  return el;
}

function fillCard(card, l) {
  card.replaceChildren();
  const title = document.createElement('div');
  title.style.cssText = 'font-weight:700;font-size:15px;';
  title.textContent = l.name;
  const cat = document.createElement('div');
  cat.style.cssText = `color:${CATEGORY_COLORS[l.category] || '#ccc'};font-size:12px;text-transform:capitalize;margin-bottom:6px;`;
  cat.textContent = l.category;
  card.append(title, cat);
  for (const line of l.info || []) {
    const p = document.createElement('div');
    p.textContent = line;
    card.append(p);
  }
  if (l.note) {
    const n = document.createElement('div');
    n.style.cssText = 'margin-top:6px;color:#aaa;font-size:11px;font-style:italic;';
    n.textContent = l.note;
    card.append(n);
  }
}

export async function createLandmarks(scene, campusData) {
  const url = `${import.meta.env.BASE_URL}data/landmarks.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);
  const { landmarks = [], quickTravel = [] } = await res.json();

  // Labels are HTML elements drawn on top of the 3D view.
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;';
  document.body.appendChild(labelRenderer.domElement);

  // id -> all shapes with that id (a building cut by a passage has several pieces)
  const shapes = new Map();
  for (const s of [...campusData.buildings, ...(campusData.grounds || [])]) {
    if (!s.id) continue;
    if (!shapes.has(s.id)) shapes.set(s.id, []);
    shapes.get(s.id).push(s);
  }

  const items = landmarks.map((l) => {
    const found = (l.osm || []).flatMap((id) => shapes.get(id) || []);
    const roof = found.reduce((h, s) => Math.max(h, s.height || 0), 0);
    const el = makeLabel(l.name, CATEGORY_COLORS[l.category] || '#ccc');
    const obj = new CSS2DObject(el);
    obj.position.set(l.position.x, l.labelHeight ?? roof + LABEL_LIFT, l.position.z);
    obj.visible = false;
    scene.add(obj);
    return { l, el, obj, polygons: found.map((s) => s.polygon) };
  });

  const card = makeCard();
  let active = null;

  // Distance from the player to the landmark: to its walls if it has a footprint,
  // otherwise to its point (gates).
  function distanceTo(item, x, z) {
    if (!item.polygons.length) return Math.hypot(item.l.position.x - x, item.l.position.z - z);
    return Math.min(...item.polygons.map((p) => distanceToPolygon(p, x, z)));
  }

  function update(playerPos) {
    const { x, z } = playerPos;
    let nearest = null;
    let nearestDist = Infinity;
    let activeDist = Infinity;

    for (const it of items) {
      // Label: visible within LABEL_RANGE of its anchor, fading after LABEL_FULL.
      const d = Math.hypot(it.l.position.x - x, it.l.position.z - z);
      it.obj.visible = d <= LABEL_RANGE;
      if (it.obj.visible) {
        const fade = d <= LABEL_FULL ? 1 : 1 - (d - LABEL_FULL) / (LABEL_RANGE - LABEL_FULL);
        it.el.style.opacity = fade.toFixed(2);
      }
      // Card: only check landmarks that could be close (cheap skip for far ones).
      if (d < LABEL_RANGE + 300) {
        const wd = distanceTo(it, x, z);
        if (wd < nearestDist) {
          nearestDist = wd;
          nearest = it;
        }
        if (it === active) activeDist = wd;
      }
    }

    let next = null;
    if (nearest && nearestDist <= CARD_RANGE) next = nearest;
    else if (active && activeDist <= CARD_KEEP) next = active;

    if (next !== active) {
      active = next;
      if (active) {
        fillCard(card, active.l);
        card.style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    }
  }

  // Jump list: entries name a landmark id, or give a position directly.
  // stand = where the player is put (facing the place); without it, the nearest open spot.
  const places = quickTravel
    .map((q) => {
      const l = q.landmark && landmarks.find((x) => x.id === q.landmark);
      const position = q.position || (l && l.position);
      if (!position) {
        console.warn(`Jump list: "${q.name}" has no position`);
        return null;
      }
      return { name: q.name, x: position.x, z: position.z, stand: q.stand || null, spawn: !!q.spawn };
    })
    .filter(Boolean);

  return {
    update,
    render: (scn, camera) => labelRenderer.render(scn, camera),
    setSize: (w, h) => labelRenderer.setSize(w, h),
    count: items.length,
    places,
  };
}
