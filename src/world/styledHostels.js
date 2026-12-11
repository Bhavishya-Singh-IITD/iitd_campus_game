// Hostels with a design file of their own (owner's photos), listed in hostelLayout.js
// STYLED: kumaon.js, shivalik.js, himadri.js, girnar.js, vindhyachal.js, satpura.js. Each design gives a shell (walls, roofs: pickable, added by
// campus.js) and details (porches, boards, plants, tanks: added here, from main.js).

import { kumaon } from './kumaon.js';
import { shivalik } from './shivalik.js';
import { himadri } from './himadri.js';
import { girnar } from './girnar.js';
import { vindhyachal } from './vindhyachal.js';
import { satpura } from './satpura.js';

const DESIGNS = { kumaon, shivalik, himadri, girnar, vindhyachal, satpura };

function byStyle(buildings) {
  const out = new Map();
  for (const b of buildings) {
    if (!b.styled || !DESIGNS[b.styled.style]) continue;
    const list = out.get(b.styled.style) || [];
    list.push(b);
    out.set(b.styled.style, list);
  }
  return out;
}

export function buildStyledShells(buildings) {
  const meshes = [];
  for (const [style, list] of byStyle(buildings)) meshes.push(...DESIGNS[style].shell(list));
  return { meshes };
}

export function createStyledHostels(scene, data) {
  const out = { colliders: [], floors: [], avoid: [] };
  const names = [];
  for (const [style, list] of byStyle(data.buildings)) {
    const r = DESIGNS[style].details(scene, list, data);
    out.colliders.push(...r.colliders);
    out.floors.push(...r.floors);
    out.avoid.push(...r.avoid);
    names.push(...list.map((b) => b.styled.key));
  }
  if (names.length) console.log(`Own-design hostels: ${names.join(', ')}`);
  return out;
}
