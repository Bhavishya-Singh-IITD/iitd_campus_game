// Names in the 3D view:
// - a floating label above every named place (landmarks from landmarks.json, plus
//   named OSM buildings, shops, roundabouts; see places.js). Grounds are left out:
//   their names are painted on the grass (world/groundText.js).
//   Landmark labels show within 150 m, other labels within 100 m, fading with distance.
// - an info card (bottom left) when the player is within 15 m of a landmark
//   (measured to the building's walls, so big buildings work too).
//   Switched off for now (SHOW_INFO_CARD); the code stays, set it to true to bring it back.
// Also reads the jump list from landmarks.json.

import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildPlaces, roadGroups, pointInPolygon } from './places.js';

const LANDMARK_RANGE = 150; // m, landmark labels hidden beyond this
const LANDMARK_FULL = 60; // m, fully visible up to this, then fade out
const OTHER_RANGE = 100; // m, same for the other names
const OTHER_FULL = 40;
const CARD_RANGE = 15; // m, card shows within this
const CARD_KEEP = 18; // m, card stays until you're this far (stops flicker at the edge)
const LABEL_LIFT = 4; // m above the roof (or the ground for points)
const SHOW_INFO_CARD = false; // owner: info card off for now, to be switched back on later

export const CATEGORY_COLORS = {
  gate: '#f5b942',
  academic: '#7fb3ff',
  hostel: '#ff8a65',
  sports: '#7ad67a',
  ground: '#7ad67a',
  'student life': '#c58cff',
  food: '#ffb74d',
  shop: '#f48fb1',
  services: '#4dd0e1',
  housing: '#e0c48c',
  circle: '#f5b942',
  stones: '#b5ada0',
};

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

function makeLabel(name, color, small) {
  const el = document.createElement('div');
  el.style.cssText =
    'display:flex;align-items:center;gap:6px;border-radius:12px;white-space:nowrap;color:#fff;' +
    'pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,0.6);' +
    (small
      ? 'padding:2px 7px;background:rgba(20,24,32,0.55);font:500 12px/1.3 system-ui,sans-serif;'
      : 'padding:3px 8px;background:rgba(20,24,32,0.72);font:600 13px/1.3 system-ui,sans-serif;');
  const dot = document.createElement('span');
  dot.style.cssText = `width:${small ? 6 : 8}px;height:${small ? 6 : 8}px;border-radius:50%;background:${color};flex:none;`;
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

  const places = buildPlaces(campusData, landmarks);
  const roads = roadGroups(campusData);

  // Labels are HTML elements drawn on top of the 3D view.
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;';
  document.body.appendChild(labelRenderer.domElement);

  // 3D labels only inside the campus boundary (gates sit on it, so they stay).
  // The maps still get every place.
  const ring = campusData.boundary?.polygon;
  const inCampus = (p) => !ring || p.category === 'gate' || pointInPolygon(ring, p.x, p.z);
  const items = places
    .filter((p) => p.kind !== 'ground' && inCampus(p))
    .map((p) => {
      const isLandmark = p.kind === 'landmark';
      const el = makeLabel(p.name, CATEGORY_COLORS[p.category] || '#ccc', !isLandmark);
      const obj = new CSS2DObject(el);
      obj.position.set(p.x, p.labelHeight ?? p.height + LABEL_LIFT, p.z);
      obj.visible = false;
      scene.add(obj);
      return {
        p, el, obj,
        top: obj.position.y,
        range: isLandmark ? LANDMARK_RANGE : OTHER_RANGE,
        full: isLandmark ? LANDMARK_FULL : OTHER_FULL,
        card: isLandmark,
        lower: p.category !== 'gate', // a gate's label stays above its name board
      };
    });

  const card = makeCard();
  let active = null;

  // Distance from the player to a landmark: to its walls if it has a footprint,
  // otherwise to its point (gates).
  function distanceTo(item, x, z) {
    if (!item.p.polygons.length) return Math.hypot(item.p.x - x, item.p.z - z);
    return Math.min(...item.p.polygons.map((poly) => distanceToPolygon(poly, x, z)));
  }

  function update(playerPos) {
    const { x, z } = playerPos;
    let nearest = null;
    let nearestDist = Infinity;
    let activeDist = Infinity;

    for (const it of items) {
      // Label: visible within its range, fading after `full`.
      const d = Math.hypot(it.p.x - x, it.p.z - z);
      it.obj.visible = d <= it.range;
      if (it.obj.visible) {
        const fade = d <= it.full ? 1 : 1 - (d - it.full) / (it.range - it.full);
        it.el.style.opacity = fade.toFixed(2);
        // Up close, a label above the roof would be off the top of the screen:
        // bring it down in front of the building (the normal camera tilt sees ~4 m + 0.17 m per metre away).
        if (it.lower) it.obj.position.y = Math.min(it.top, Math.max(3, 4 + 0.17 * d));
      }
      // Card: only landmarks that could be close (cheap skip for far ones).
      if (SHOW_INFO_CARD && it.card && d < LANDMARK_RANGE + 300) {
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
        fillCard(card, active.p.landmark);
        card.style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    }
  }

  // Jump list: entries name a landmark id, or give a position directly.
  // stand = where the player is put (facing the place); without it, the nearest open spot.
  // group = sub-list it belongs to (e.g. Hostels); lookUp = tilt the camera up on arrival.
  const jumps = quickTravel
    .map((q) => {
      const l = q.landmark && landmarks.find((x) => x.id === q.landmark);
      const position = q.position || (l && l.position);
      if (!position) {
        console.warn(`Jump list: "${q.name}" has no position`);
        return null;
      }
      return {
        name: q.name,
        landmark: q.landmark || null,
        x: position.x,
        z: position.z,
        stand: q.stand || null,
        spawn: !!q.spawn,
        group: q.group || null,
        lookUp: !!q.lookUp,
      };
    })
    .filter(Boolean);

  return {
    update,
    render: (scn, camera) => labelRenderer.render(scn, camera),
    setSize: (w, h) => labelRenderer.setSize(w, h),
    count: items.length,
    places, // every named place (for the maps)
    roads, // named roads (for the maps)
    jumps, // the jump list
  };
}
