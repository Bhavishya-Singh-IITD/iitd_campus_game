// Every named thing on campus in one list, so the 3D labels, the minimap and the
// full map all show the same names:
// - landmarks from landmarks.json (hand-made, they win over OSM names)
// - named OSM buildings, grounds and points (shops, cafes, offices, ...)
// - roundabouts ("... Circle" roads)
// - rooms inside buildings (CCD, CSC), boards over lane openings (Security Office)
//   and the stones (overrides.js)
// Plus named roads (for road names on the maps and on the road surface).
// Only things inside the campus boundary are kept.

import { ROAD_NAME_ALIASES } from '../world/overrides.js';

const GROUP_DISTANCE = 80; // same name closer than this = one place
const CAMPUS_MARGIN = 20; // m outside the boundary still counted as campus

// ---------- Geometry helpers ----------
export function pointInPolygon(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToRing(p, x, z) {
  let best = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}

function polygonArea(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(a / 2);
}

// Area-weighted centre of one or more polygons.
export function centreOf(polygons) {
  let A = 0, X = 0, Z = 0;
  for (const p of polygons) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const f = p[j][0] * p[i][1] - p[i][0] * p[j][1];
      A += f;
      X += (p[j][0] + p[i][0]) * f;
      Z += (p[j][1] + p[i][1]) * f;
    }
  }
  if (Math.abs(A) < 1e-6) {
    const pts = polygons.flat();
    return [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
  }
  return [X / (3 * A), Z / (3 * A)];
}

// Box of a set of points along axis (ax, az): centre and lengths along / across it.
export function boxAlong(points, ax, az) {
  let mx = 0, mz = 0;
  for (const [x, z] of points) { mx += x; mz += z; }
  mx /= points.length;
  mz /= points.length;
  let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
  for (const [x, z] of points) {
    const a = (x - mx) * ax + (z - mz) * az;
    const b = (x - mx) * -az + (z - mz) * ax;
    minA = Math.min(minA, a); maxA = Math.max(maxA, a);
    minB = Math.min(minB, b); maxB = Math.max(maxB, b);
  }
  const ca = (minA + maxA) / 2, cb = (minB + maxB) / 2;
  return { cx: mx + ax * ca - az * cb, cz: mz + az * ca + ax * cb, ax, az, long: maxA - minA, short: maxB - minB };
}

// Box along the points' own long axis.
export function orientedBox(points) {
  let mx = 0, mz = 0;
  for (const [x, z] of points) { mx += x; mz += z; }
  mx /= points.length;
  mz /= points.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of points) {
    sxx += (x - mx) ** 2;
    szz += (z - mz) ** 2;
    sxz += (x - mx) * (z - mz);
  }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  return boxAlong(points, Math.cos(ang), Math.sin(ang));
}

function campusTest(data) {
  const ring = data.boundary?.polygon;
  if (!ring) return () => true;
  return (x, z) => pointInPolygon(ring, x, z) || distanceToRing(ring, x, z) <= CAMPUS_MARGIN;
}

const isCircleName = (n) => /\bcircle$/i.test(n);
export const roadDisplayName = (n) => ROAD_NAME_ALIASES[n] || n;

// ---------- Grounds: one label per name, with the box its name is painted into ----------
// A ground with another named ground inside it (Athletic Ground around Hockey Ground)
// gets its name in the free band at one end instead of on top of the inner one.
export function groundLabels(data) {
  const inCampus = campusTest(data);
  const groups = [];
  for (const g of data.grounds || []) {
    if (!g.name || isCircleName(g.name)) continue;
    const [cx, cz] = centreOf([g.polygon]);
    if (!inCampus(cx, cz)) continue;
    let grp = groups.find((x) => x.name === g.name && Math.hypot(x.cx - cx, x.cz - cz) < GROUP_DISTANCE);
    if (!grp) groups.push((grp = { name: g.name, ids: [], polygons: [], cx, cz }));
    grp.ids.push(g.id);
    grp.polygons.push(g.polygon);
    [grp.cx, grp.cz] = centreOf(grp.polygons);
  }
  const areaOf = (grp) => grp.polygons.reduce((a, p) => a + polygonArea(p), 0);
  for (const grp of groups) {
    const box = orientedBox(grp.polygons.flat());
    const inner = groups.filter(
      (o) => o !== grp && areaOf(o) < areaOf(grp) && grp.polygons.some((p) => pointInPolygon(p, o.cx, o.cz))
    );
    if (!inner.length) {
      grp.box = box;
      continue;
    }
    // Free band beyond the inner grounds, along the long axis.
    let lo = Infinity, hi = -Infinity;
    for (const [x, z] of inner.flatMap((o) => o.polygons.flat())) {
      const a = (x - box.cx) * box.ax + (z - box.cz) * box.az;
      lo = Math.min(lo, a);
      hi = Math.max(hi, a);
    }
    const bandLow = lo + box.long / 2, bandHigh = box.long / 2 - hi;
    const band = Math.max(bandLow, bandHigh);
    const at = bandHigh >= bandLow ? (hi + box.long / 2) / 2 : (lo - box.long / 2) / 2;
    grp.box = {
      cx: box.cx + box.ax * at,
      cz: box.cz + box.az * at,
      ax: -box.az, // text runs across the ground here
      az: box.ax,
      long: box.short * 0.75, // the ends are narrower than the middle
      short: band,
      band: true,
    };
  }
  return groups;
}

// ---------- Roads: named roads grouped by shown name (roundabouts left out) ----------
export function roadGroups(data) {
  const inCampus = campusTest(data);
  const byName = new Map();
  for (const r of data.roads) {
    if (r.hidden || !r.name || isCircleName(r.name) || isCircleName(roadDisplayName(r.name))) continue;
    if (!r.points.some(([x, z]) => inCampus(x, z))) continue;
    const name = roadDisplayName(r.name);
    if (!byName.has(name)) byName.set(name, { name, lines: [] });
    byName.get(name).lines.push({ points: r.points, type: r.type });
  }
  return [...byName.values()];
}

// ---------- Category of a point of interest, from its OSM tag ----------
function poiCategory(type) {
  const [k, v] = type.split('=');
  if (['restaurant', 'fast_food', 'cafe', 'ice_cream', 'food_court', 'bar'].includes(v)) return 'food';
  if (k === 'shop') return 'shop';
  if (k === 'healthcare' || ['bank', 'post_office', 'hospital', 'clinic', 'pharmacy', 'doctors', 'dentist', 'fuel'].includes(v)) return 'services';
  if (v === 'hostel' || v === 'guest_house') return 'hostel';
  if (k === 'landuse' && v === 'residential') return 'housing';
  if (k === 'leisure' || v === 'recreation_ground') return 'sports';
  return 'academic';
}

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
// "Nalanda Hostel" inside the building "Nalanda": same place.
const overlaps = (a, b) => a.toLowerCase().includes(b.toLowerCase()) || b.toLowerCase().includes(a.toLowerCase());

// ---------- All places ----------
// Each place: { name, x, z (label point), kind, category, polygons, height, priority, area, landmark }
// kind: landmark | building | ground | poi | circle. priority: lower = shown first on maps.
export function buildPlaces(data, landmarks = []) {
  const inCampus = campusTest(data);
  const places = [];
  const shapes = new Map(); // id -> buildings / grounds / cycle stands with that id
  for (const s of [...data.buildings, ...(data.grounds || []), ...(data.cycleStands || [])]) {
    if (!s.id) continue;
    if (!shapes.has(s.id)) shapes.set(s.id, []);
    shapes.get(s.id).push(s);
  }
  const covered = new Set();
  const near = (name, x, z, test = sameName) =>
    places.find((p) => test(p.name, name) && Math.hypot(p.x - x, p.z - z) < GROUP_DISTANCE);

  // Landmarks first: always shown, even outside the boundary.
  for (const l of landmarks) {
    const found = (l.osm || []).flatMap((id) => shapes.get(id) || []);
    (l.osm || []).forEach((id) => covered.add(id));
    places.push({
      name: l.name,
      x: l.position.x,
      z: l.position.z,
      kind: 'landmark',
      category: l.category,
      polygons: found.map((s) => s.polygon),
      height: found.reduce((h, s) => Math.max(h, s.height || 0), 0),
      labelHeight: l.labelHeight,
      priority: 0,
      area: found.reduce((a, s) => a + polygonArea(s.polygon), 0),
      landmark: l,
    });
  }

  // Named buildings (same name close together = one place; pieces of one building,
  // e.g. cut by a passage, always count as one place)
  const placeOfId = new Map();
  for (const b of data.buildings) {
    if (!b.name || covered.has(b.id)) continue;
    const [cx, cz] = centreOf([b.polygon]);
    if (!inCampus(cx, cz)) continue;
    const p = placeOfId.get(b.id) || near(b.name, cx, cz);
    if (p) {
      if (p.kind === 'building') {
        p.polygons.push(b.polygon);
        p.height = Math.max(p.height, b.height);
        p.area += polygonArea(b.polygon);
        [p.x, p.z] = centreOf(p.polygons);
      }
      continue;
    }
    places.push({
      name: b.name, x: cx, z: cz, kind: 'building', category: b.kind || 'academic',
      polygons: [b.polygon], height: b.height, priority: 2, area: polygonArea(b.polygon),
    });
    placeOfId.set(b.id, places[places.length - 1]);
  }

  // Named grounds
  for (const g of groundLabels(data)) {
    const lm = places.find((p) => p.kind === 'landmark' && (p.landmark.osm || []).some((id) => g.ids.includes(id)));
    if (lm) {
      // Landmark ground (e.g. Athletic Ground): map label goes where its name is painted.
      lm.labelX = g.box.cx;
      lm.labelZ = g.box.cz;
      continue;
    }
    if (near(g.name, g.cx, g.cz)) continue;
    places.push({
      name: g.name, x: g.cx, z: g.cz, labelX: g.box.cx, labelZ: g.box.cz, kind: 'ground', category: 'ground',
      polygons: g.polygons, height: 0, priority: 2, area: g.polygons.reduce((a, p) => a + polygonArea(p), 0),
    });
  }

  // Roundabouts
  const circles = new Map();
  for (const r of data.roads) {
    if (!r.name) continue;
    const name = roadDisplayName(r.name);
    if (!isCircleName(r.name) && !isCircleName(name)) continue;
    if (!circles.has(name)) circles.set(name, []);
    circles.get(name).push(...r.points);
  }
  for (const [name, pts] of circles) {
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const z = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (!inCampus(x, z)) continue;
    const same = near(name, x, z);
    if (same) {
      same.kind = same.kind === 'landmark' ? same.kind : 'circle';
      same.category = same.kind === 'landmark' ? same.category : 'circle';
      same.priority = Math.min(same.priority, 1);
      continue;
    }
    places.push({ name, x, z, kind: 'circle', category: 'circle', polygons: [], height: 0, priority: 1, area: 0 });
  }

  // Rooms inside buildings (overrides.js INTERIORS): label low, inside the room
  const ROOM_CATEGORY = { cafe: 'food', computers: 'services' };
  for (const r of data.rooms || []) {
    if (!r.name) continue; // e.g. the hall inside Dogra Hall: its name is the landmark's
    const [cx, cz] = centreOf([r.polygon]);
    places.push({
      name: r.name, x: cx, z: cz, kind: 'building', category: ROOM_CATEGORY[r.type] || 'academic',
      polygons: [r.polygon], height: 0, labelHeight: r.height - 0.8, priority: 2, area: polygonArea(r.polygon),
    });
  }

  // Boards over lane openings (e.g. Security Office): name just above the board
  for (const sg of data.signs || []) {
    places.push({
      name: sg.name, x: sg.x, z: sg.z, kind: 'poi', category: 'services',
      polygons: [], height: 0, labelHeight: sg.bottom + 1.8, priority: 3, area: 0,
      fixedLabel: true, // 3D label stays above the board, never comes down over it
    });
  }

  // The way up to Dogra Hall (overrides.js data.walkways): Library Stairs, Spiral Stairs,
  // Dogra Hall Entrance. Their 3D names stay above them.
  for (const w of data.walkways || []) {
    if (!w.name) continue;
    places.push({
      name: w.name, x: w.label[0], z: w.label[1], kind: 'poi', category: 'services',
      polygons: [], height: 0, labelHeight: w.labelHeight, priority: 3, area: 0, fixedLabel: true,
    });
  }

  // Stones (one name per group)
  for (const s of data.stones || []) {
    const x = s.rocks.reduce((t, r) => t + r.center[0], 0) / s.rocks.length;
    const z = s.rocks.reduce((t, r) => t + r.center[1], 0) / s.rocks.length;
    places.push({ name: s.name, x, z, kind: 'poi', category: 'stones', polygons: [], height: 2, priority: 3, area: 0 });
  }

  // Points of interest (shops, cafes, offices, ...)
  for (const poi of data.pois || []) {
    if (!inCampus(poi.x, poi.z)) continue;
    // On or next to a removed building (e.g. the Nescafe kiosk): hidden too.
    if ((data.removed || []).some((p) => pointInPolygon(p, poi.x, poi.z) || distanceToRing(p, poi.x, poi.z) < 8)) continue;
    if (near(poi.name, poi.x, poi.z)) continue;
    const host = data.buildings.find((b) => pointInPolygon(b.polygon, poi.x, poi.z));
    if (host && host.name && overlaps(host.name, poi.name)) continue;
    if (host && !host.name && !covered.has(host.id)) {
      // An unnamed building with a named shop inside: the building gets that name.
      host.name = poi.name;
      const [cx, cz] = centreOf([host.polygon]);
      places.push({
        name: poi.name, x: cx, z: cz, kind: 'building', category: poiCategory(poi.type),
        polygons: [host.polygon], height: host.height, priority: 2, area: polygonArea(host.polygon),
      });
      continue;
    }
    places.push({
      name: poi.name, x: poi.x, z: poi.z, kind: 'poi', category: poiCategory(poi.type),
      polygons: [], height: host ? host.height : 0, priority: 3, area: 0,
    });
  }

  for (const p of places) {
    if (p.labelX == null) { p.labelX = p.x; p.labelZ = p.z; }
  }
  return places;
}
