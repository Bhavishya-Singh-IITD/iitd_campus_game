// Buildings with a design file of their own (owner's photos): the hostels listed in
// hostelLayout.js STYLED (kumaon.js, shivalik.js, himadri.js, girnar.js, vindhyachal.js,
// satpura.js), RnI Park (rni.js), Bharti School (bharti.js), IITD Hospital with the
// pharmacies next to it (hospital.js), Rajdhani (rajdhani.js), the Student Activity Centre
// (sac.js), the open-air theatre's stage building (oat.js, with the whole theatre in its
// details), Dronagiri and Saptagiri (giri.js) and the Department of Management Studies (dms.js),
// marked in overrides.js.
// Each design gives a shell (walls, roofs: pickable, added by campus.js) and details
// (porches, boards, plants, tanks: added here, from main.js), optionally with ranged walls
// and ceilings for collision.

import { kumaon } from './kumaon.js';
import { shivalik } from './shivalik.js';
import { himadri } from './himadri.js';
import { girnar } from './girnar.js';
import { vindhyachal } from './vindhyachal.js';
import { satpura } from './satpura.js';
import { rni } from './rni.js';
import { bharti } from './bharti.js';
import { hospital } from './hospital.js';
import { rajdhani } from './rajdhani.js';
import { sac } from './sac.js';
import { oat } from './oat.js';
import { giri } from './giri.js';
import { dms } from './dms.js';
import { zanskar } from './zanskar.js';

const DESIGNS = { kumaon, shivalik, himadri, girnar, vindhyachal, satpura, rni, bharti, hospital, rajdhani, sac, oat, giri, dms, zanskar };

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
  const out = { colliders: [], floors: [], avoid: [], ranged: [], ceilings: [] };
  const names = [];
  for (const [style, list] of byStyle(data.buildings)) {
    const r = DESIGNS[style].details(scene, list, data);
    out.colliders.push(...r.colliders);
    out.floors.push(...r.floors);
    out.avoid.push(...r.avoid);
    out.ranged.push(...(r.ranged || []));
    out.ceilings.push(...(r.ceilings || []));
    names.push(...list.map((b) => b.styled.key));
  }
  if (names.length) console.log(`Own-design buildings: ${names.join(', ')}`);
  return out;
}
