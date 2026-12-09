// Downloads OpenStreetMap data for the IIT Delhi campus from the Overpass API
// and converts it into public/data/campus.json (local meters).
//
// Run: npm run fetch-osm
//
// Coordinates: x = east (m), z = south (m), origin at CENTER.
// Map data © OpenStreetMap contributors (ODbL).

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- Settings ----------
const BBOX = { south: 28.538, west: 77.181, north: 28.552, east: 77.202 };
// Gates are searched in a slightly bigger box: some (e.g. JNU Gate) sit on the
// campus boundary just outside BBOX.
const GATE_BBOX = { south: 28.535, west: 77.175, north: 28.556, east: 77.205 };
const CENTER = { lat: 28.545, lon: 77.1926 };

const HIGHWAY_TYPES = ['footway', 'path', 'service', 'residential', 'tertiary'];
const LEISURE_TYPES = ['pitch', 'track', 'park', 'sports_centre', 'stadium'];

// Name of the campus boundary area in OSM (amenity=university).
const CAMPUS_NAME = 'Indian Institute of Technology Delhi';

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_FILE = resolve(__dirname, '../public/data/campus.json');

// ---------- Overpass query ----------
function buildQuery() {
  const b = `(${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east})`;
  const hw = HIGHWAY_TYPES.join('|');
  const le = LEISURE_TYPES.join('|');
  return `
[out:json][timeout:180];
(
  way["building"]${b};
  relation["building"]${b};
  way["highway"~"^(${hw})$"]${b};
  way["leisure"~"^(${le})$"]${b};
  relation["leisure"~"^(${le})$"]${b};
  way["landuse"="grass"]${b};
  relation["landuse"="grass"]${b};
  way["natural"~"^(water|wood)$"]${b};
  relation["natural"~"^(water|wood)$"]${b};
  way["amenity"="university"]["name"~"${CAMPUS_NAME}"]${b};
  relation["amenity"="university"]["name"~"${CAMPUS_NAME}"]${b};
  node["barrier"~"^(gate|lift_gate|entrance)$"]["name"](${GATE_BBOX.south},${GATE_BBOX.west},${GATE_BBOX.north},${GATE_BBOX.east});
  node["name"]["amenity"]${b};
  node["name"]["shop"]${b};
  node["name"]["tourism"]${b};
  node["name"]["office"]${b};
  node["name"]["healthcare"]${b};
  node["name"]["building"]${b};
  node["name"]["historic"]${b};
  node["name"]["leisure"]${b};
  way["name"]["amenity"]${b};
  way["name"]["landuse"]${b};
  relation["name"]["landuse"]${b};
);
out geom;`;
}

// Named points of interest (shops, cafes, offices, ...) are kept with these tags;
// parking spots, ATMs, water coolers etc. are left out (they'd only clutter the map).
const POI_KEYS = ['amenity', 'shop', 'tourism', 'office', 'healthcare', 'historic', 'leisure', 'building', 'landuse'];
const SKIP_AMENITY = [
  'parking', 'bicycle_parking', 'motorcycle_parking', 'parking_entrance', 'drinking_water',
  'atm', 'bench', 'toilets', 'waste_basket', 'vending_machine',
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Tries each server; if all are busy, waits (15 s, 30 s, 60 s) and tries again.
async function fetchOverpass(query) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) {
      const s = 15 * 2 ** (attempt - 1);
      console.log(`All servers busy, retrying in ${s} s ...`);
      await wait(s * 1000);
    }
    for (const url of ENDPOINTS) {
      try {
        console.log(`Fetching from ${url} ...`);
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'iitd-campus-game/0.1 (osm fetch script)',
          },
          body: 'data=' + encodeURIComponent(query),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
        const text = await res.text();
        try {
          return JSON.parse(text);
        } catch {
          throw new Error('server did not return JSON (probably busy)');
        }
      } catch (err) {
        console.warn(`  failed: ${err.message}`);
        lastError = err;
      }
    }
  }
  throw lastError;
}

// ---------- Geometry helpers ----------
const R = 6378137; // Earth radius (m)
const DEG = Math.PI / 180;
const COS_LAT0 = Math.cos(CENTER.lat * DEG);

const round2 = (v) => Math.round(v * 100) / 100;

function toLocal({ lat, lon }) {
  const x = (lon - CENTER.lon) * DEG * R * COS_LAT0;
  const z = -(lat - CENTER.lat) * DEG * R; // south is +z
  return [round2(x), round2(z)];
}

function samePoint(a, b) {
  return a.lat === b.lat && a.lon === b.lon;
}

// Turn a list of lat/lon into a local polygon (drops the repeated last point).
function toPolygon(latlons) {
  const pts = latlons.map(toLocal);
  if (pts.length > 1) {
    const [a, b] = [pts[0], pts[pts.length - 1]];
    if (a[0] === b[0] && a[1] === b[1]) pts.pop();
  }
  return pts.length >= 3 ? pts : null;
}

// Join relation member ways into closed rings (multipolygon assembly).
function assembleRings(ways) {
  const pending = ways.filter((w) => w && w.length >= 2).map((w) => [...w]);
  const rings = [];
  while (pending.length) {
    let ring = pending.shift();
    let guard = 0;
    while (!samePoint(ring[0], ring[ring.length - 1]) && guard++ < 10000) {
      const end = ring[ring.length - 1];
      const i = pending.findIndex(
        (w) => samePoint(w[0], end) || samePoint(w[w.length - 1], end)
      );
      if (i === -1) break; // open ring, give up on it
      let next = pending.splice(i, 1)[0];
      if (!samePoint(next[0], end)) next = next.reverse();
      ring = ring.concat(next.slice(1));
    }
    if (samePoint(ring[0], ring[ring.length - 1])) rings.push(ring);
  }
  return rings;
}

// Returns [{ polygon, holes }] for a way or relation element.
function areaShapes(el) {
  if (el.type === 'way') {
    if (!el.geometry || !samePoint(el.geometry[0], el.geometry[el.geometry.length - 1])) return [];
    const polygon = toPolygon(el.geometry);
    return polygon ? [{ polygon, holes: [] }] : [];
  }
  if (el.type === 'relation') {
    const members = (el.members || []).filter((m) => m.type === 'way' && m.geometry);
    const outer = assembleRings(members.filter((m) => m.role !== 'inner').map((m) => m.geometry));
    const inner = assembleRings(members.filter((m) => m.role === 'inner').map((m) => m.geometry));
    const holes = inner.map(toPolygon).filter(Boolean);
    return outer
      .map(toPolygon)
      .filter(Boolean)
      .map((polygon, i) => ({ polygon, holes: i === 0 ? holes : [] }));
  }
  return [];
}

function polygonArea(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(a / 2);
}

// Centre of mass of a polygon ([x, z] rounded to cm).
function polygonCentre(p) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const f = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += f;
    cx += (p[j][0] + p[i][0]) * f;
    cz += (p[j][1] + p[i][1]) * f;
  }
  if (!a) return [round2(p[0][0]), round2(p[0][1])];
  return [round2(cx / (3 * a)), round2(cz / (3 * a))];
}

function parseMeters(value) {
  if (value == null) return null;
  const n = parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function buildingHeight(tags) {
  const h = parseMeters(tags.height);
  if (h) return round2(h);
  const levels = parseMeters(tags['building:levels']);
  if (levels) return round2(levels * 3.5);
  return 10;
}

// ---------- Main ----------
async function main() {
  const data = await fetchOverpass(buildQuery());
  const elements = data.elements || [];
  console.log(`Received ${elements.length} OSM elements.`);

  const buildings = [];
  const roads = [];
  const grounds = [];
  const gates = [];
  const pois = [];
  let boundary = null;

  for (const el of elements) {
    const tags = el.tags || {};

    // Campus boundary: keep the biggest outline of the university area.
    if (tags.amenity === 'university' && new RegExp(CAMPUS_NAME).test(tags.name || '')) {
      for (const { polygon } of areaShapes(el)) {
        const area = polygonArea(polygon);
        if (!boundary || area > boundary.area) {
          boundary = { id: `${el.type}/${el.id}`, name: tags.name, area: Math.round(area), polygon };
        }
      }
      continue;
    }

    // Named gates (nodes).
    if (el.type === 'node' && tags.barrier && tags.name) {
      const [x, z] = toLocal(el);
      gates.push({ id: `node/${el.id}`, name: tags.name, ref: tags.ref || null, x, z });
      continue;
    }

    if (tags.building) {
      for (const { polygon, holes } of areaShapes(el)) {
        const b = {
          id: `${el.type}/${el.id}`,
          name: tags.name || null,
          tags,
          height: buildingHeight(tags),
          polygon,
        };
        if (holes.length) b.holes = holes;
        buildings.push(b);
      }
      continue;
    }

    if (tags.highway && HIGHWAY_TYPES.includes(tags.highway) && el.type === 'way' && el.geometry) {
      const points = el.geometry.map(toLocal);
      if (points.length >= 2) {
        roads.push({ id: `way/${el.id}`, name: tags.name || null, type: tags.highway, points });
      }
      continue;
    }

    let type = null;
    if (tags.leisure && LEISURE_TYPES.includes(tags.leisure)) type = tags.leisure;
    else if (tags.landuse === 'grass') type = 'grass';
    else if (tags.natural === 'water' || tags.natural === 'wood') type = tags.natural;

    if (type) {
      for (const { polygon, holes } of areaShapes(el)) {
        const g = { id: `${el.type}/${el.id}`, name: tags.name || null, type, polygon };
        if (holes.length) g.holes = holes;
        grounds.push(g);
      }
      continue;
    }

    // Everything else that has a name: a point of interest (areas give their centre).
    const key = POI_KEYS.find((k) => tags[k]);
    if (tags.name && key && !tags.place && !SKIP_AMENITY.includes(tags.amenity)) {
      let x, z;
      if (el.type === 'node') [x, z] = toLocal(el);
      else {
        const shapes = areaShapes(el).sort((a, b) => polygonArea(b.polygon) - polygonArea(a.polygon));
        if (!shapes.length) continue;
        [x, z] = polygonCentre(shapes[0].polygon);
      }
      pois.push({ id: `${el.type}/${el.id}`, name: tags.name, type: `${key}=${tags[key]}`, x, z });
    }
  }

  const out = {
    meta: {
      source: 'OpenStreetMap via Overpass API',
      attribution: '© OpenStreetMap contributors (ODbL)',
      generated: new Date().toISOString(),
      bbox: BBOX,
      center: CENTER,
      axes: 'x = east (m), z = south (m)',
    },
    boundary,
    gates,
    buildings,
    roads,
    grounds,
    pois,
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(out));

  // ---------- Report ----------
  console.log(`\nSaved ${OUT_FILE}`);
  console.log(`Buildings: ${buildings.length}`);
  console.log(`Roads:     ${roads.length}`);
  console.log(`Grounds:   ${grounds.length}`);
  console.log(`Places:    ${pois.length} named points (shops, cafes, offices, ...)`);
  console.log(
    boundary
      ? `Boundary:  ${boundary.name} (${boundary.id}), ${boundary.polygon.length} points, ${(boundary.area / 1e6).toFixed(2)} km²`
      : 'Boundary:  NOT FOUND'
  );
  console.log(`Gates (${gates.length}):`);
  for (const g of gates) console.log(`  - ${g.name}${g.ref ? ` (ref ${g.ref})` : ''} at x ${g.x}, z ${g.z}`);

  const named = [...new Set(buildings.filter((b) => b.name).map((b) => b.name))].sort();
  console.log(`\nNamed buildings (${named.length}):`);
  for (const n of named) console.log(`  - ${n}`);

  const checks = {
    'LHC / Lecture Hall': /\bLHC\b|lecture hall/i,
    'Dogra Hall': /dogra/i,
    Library: /librar/i,
    'SAC / Student Activity': /\bSAC\b|student.?s?.? activit/i,
    Hostels: /hostel|\bhouse\b/i,
  };
  console.log('\nChecklist:');
  for (const [label, re] of Object.entries(checks)) {
    const hits = named.filter((n) => re.test(n));
    console.log(`  ${hits.length ? 'FOUND  ' : 'MISSING'} ${label}${hits.length ? ': ' + hits.join(', ') : ''}`);
  }
}

main().catch((err) => {
  console.error('fetch-osm failed:', err);
  process.exit(1);
});
