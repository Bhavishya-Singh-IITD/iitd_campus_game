// The sports grounds in 3D (owner, 11 Dec 2026 evening): a fence with gates round every
// ground, and inside each one what makes it look real. Layout in groundsLayout.js (also
// used for the maps); the fence, nets and painted surfaces in groundKit.js; each ground in
// its own file: cricketGround.js, footballGround.js, athleticGround.js, courts.js (tennis,
// volleyball, basketball).
//
// Each ground becomes a few meshes: its painted surface(s), one mesh of coloured parts
// (posts, walls, goals, screens, benches...), one of chain-link and one of nets, and a board
// over its main gate. Returns { colliders, floors } for collision (and the trees keep clear
// of the colliders).

import { Parts, MeshQuads, buildFence } from './groundKit.js';
import { buildCricket } from './cricketGround.js';
import { buildFootball } from './footballGround.js';
import { buildAthletic } from './athleticGround.js';
import { buildTennis, buildVolleyball, buildBasketball } from './courts.js';

export function createSportsGrounds(scene, data) {
  const L = data.sports;
  const result = { colliders: [], floors: [] };
  if (!L) return result;
  let meshes = 0;
  const built = [];

  function ground(name, fence, build) {
    const out = { parts: new Parts(), chain: new MeshQuads('chain'), nets: new MeshQuads('net'), meshes: [], colliders: [], floors: [] };
    try {
      if (fence) {
        const f = buildFence(fence, out.parts, out.chain);
        out.colliders.push(...f.colliders);
        out.meshes.push(...f.boards);
      }
      build(out);
    } catch (err) {
      console.warn(`Sports ground ${name} not built:`, err);
      return;
    }
    const all = [...out.meshes, out.parts.mesh(`sports-${name}-parts`), out.chain.mesh(`sports-${name}-fence`), out.nets.mesh(`sports-${name}-nets`)].filter(Boolean);
    all.forEach((m) => scene.add(m));
    meshes += all.length;
    result.colliders.push(...out.colliders);
    result.floors.push(...out.floors);
    built.push(name);
  }

  if (L.cricket) ground('cricket', L.cricket.fence, (o) => buildCricket(L.cricket, o));
  if (L.football) ground('football', L.football.fence, (o) => buildFootball(L.football, o));
  if (L.athletic) ground('athletic', L.athletic.fence, (o) => buildAthletic(L.athletic, o));
  (L.tennis?.groups || []).forEach((g) => ground(`tennis-${g.surface}`, g.fence, (o) => buildTennis(g, o)));
  if (L.volleyball) ground('volleyball', L.volleyball.fence, (o) => buildVolleyball(L.volleyball, o));
  (L.basketball || []).forEach((b, i) => ground(`basketball-${i + 1}`, b.fence, (o) => buildBasketball(b, o)));

  console.log(`Sports grounds: ${built.join(', ')} | ${meshes} meshes, ${result.colliders.length} colliders, ${result.floors.length} floors`);
  return result;
}
