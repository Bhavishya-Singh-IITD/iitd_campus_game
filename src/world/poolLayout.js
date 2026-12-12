// Layout of the SAC swimming pool: OSM way/358768496 (leisure=swimming_pool, operator IIT
// Delhi), a 50.1 m x 23.6 m rectangle east of the Student Activity Centre's main block. No
// photo: built as a competition pool.
// Web: IIT Delhi's faculty facilities page lists "an Olympic size swimming pool" in the SAC
// (home.iitd.ac.in/for-faculty-benefits-facilities-sports.php); the DMS student life page says
// the SAC has a swimming pool (dms.iitd.ac.in/student-life). A web search summary of IIT Delhi's
// campus tour mentions a 10-lane competition pool (the page itself could not be opened), and 10
// lanes of 2.355 m fill OSM's width exactly.
// TODO (owner to verify): the 10 lanes, everything round the water (the deck, the fence and its
// gate with the board, the door from the SAC, the covered gallery on the east side, the starting
// blocks at the north end, backstroke flags, ladders, the lifeguard chair, showers, benches,
// floodlights), the water's colours and markings, the path to the Main Road footpath.
// Pure geometry, shared by overrides.js (maps) and pool.js (3D); no three.js here.
//
// Frame: P(w, u) with u = metres along the pool from its middle going south, w = metres across
// from its middle going east. Data axes: x = east (m), z = south (m).

const WATER = [[-644.49, -124.99], [-620.94, -124.91], [-621.11, -74.77], [-644.66, -74.85]]; // OSM: NW NE SE SW
const O = [WATER.reduce((s, p) => s + p[0], 0) / 4, WATER.reduce((s, p) => s + p[1], 0) / 4];
const AL = (() => { // unit vector along the pool (south)
  const dx = (WATER[3][0] + WATER[2][0] - WATER[0][0] - WATER[1][0]) / 2;
  const dz = (WATER[3][1] + WATER[2][1] - WATER[0][1] - WATER[1][1]) / 2;
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
})();
const AC = [AL[1], -AL[0]]; // unit vector across (east)
const LEN = Math.hypot(WATER[3][0] - WATER[0][0], WATER[3][1] - WATER[0][1]);
const WID = Math.hypot(WATER[1][0] - WATER[0][0], WATER[1][1] - WATER[0][1]);

export const POOL = {
  id: 'way/358768496',
  water: WATER,
  halfL: LEN / 2, // 25.07
  halfW: WID / 2, // 11.78
  lanes: 10,
  deckY: 0.15, // the deck is raised a little (a step at the gate and the door)
  waterY: 0.11,
  gutter: 0.3, // overflow grating round the water
  // The enclosure: the SAC main block's north-east corner, north along a fence, east along
  // the north fence, a corner cut off along the Main Road footpath (way/1097550748), south
  // along the east fence, west to the hall's north-east corner, then the main block's east
  // face back to the start (no fence there).
  fence: [[-653.52, -83.86], [-653.6, -128.5], [-620.96, -128.5], [-615.0, -125.5], [-615.0, -70.41], [-650.42, -70.41]],
  sacWall: [[-650.42, -70.41], [-652.12, -70.39], [-653.52, -83.86]],
  gate: { at: [-649.0, -128.5], width: 2.0 }, // in the north fence, near its west end
  path: [[-649.0, -128.5], [-649.0, -145.2]], // to the Main Road footpath, 2 m wide
  doorAt: [-652.82, -77.12], // the SAC main block's east face (sacLayout.js poolDoorBay)
  gallery: { u0: -17, u1: 21, w0: 14.6, tread: 0.9, tiers: 3, rise: 0.4 },
  blocksAt: 'north', // starting blocks
  flags: 5, // backstroke flags 5 m from each end
  ladders: [[-1, -22], [1, -22], [-1, 22], [1, 22]], // [side, u]
  chair: [-14.2, 1.5], // lifeguard chair (w, u)
  showers: [[-652.3, -88.6], [-652.3, -91.0], [-652.3, -93.4]],
  benches: [[-650.3, -100], [-650.3, -107], [-650.3, -114]],
  lights: [[-652.4, -127.3], [-618.4, -125.6], [-616.2, -71.6], [-648.8, -71.6]],
};

// World point at (w, u) in the pool frame, and back.
export const P = (w, u) => [O[0] + AC[0] * w + AL[0] * u, O[1] + AC[1] * w + AL[1] * u];
export const wOf = (x, z) => (x - O[0]) * AC[0] + (z - O[1]) * AC[1];
export const uOf = (x, z) => (x - O[0]) * AL[0] + (z - O[1]) * AL[1];
export const AXES = { along: AL, across: AC, centre: O };

// A rectangle in the frame: w0..w1 across, u0..u1 along.
export const rectWU = (w0, w1, u0, u1) => [P(w0, u0), P(w1, u0), P(w1, u1), P(w0, u1)];

export const enclosure = () => [...POOL.fence, ...POOL.sacWall.slice(1, -1)];
export const laneW = () => (2 * POOL.halfW) / POOL.lanes;
// Lane k's middle (0 = west), and the line between lanes k-1 and k (the ropes: k = 1..9).
export const laneMid = (k) => -POOL.halfW + laneW() * (k + 0.5);
export const ropeW = (k) => -POOL.halfW + laneW() * k;

// The gallery's tiers, front to back: { ring, y }.
export function galleryTiers() {
  const g = POOL.gallery;
  return Array.from({ length: g.tiers }, (_, k) => ({
    ring: rectWU(g.w0 + k * g.tread, g.w0 + (k + 1) * g.tread, g.u0, g.u1),
    y: POOL.deckY + (k + 1) * g.rise,
  }));
}

// Shapes for the maps: the deck (paved) and the water.
export function poolMapShapes() {
  const [a, b] = POOL.path;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
  const path = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
  return [
    { type: 'paved', polygon: enclosure() },
    { type: 'paved', polygon: path },
  ];
}

// Jump spot: on the deck at the north-west corner, looking along the lanes.
export function poolSpots() {
  return { stand: P(-16.5, -21.5), look: P(2, 2) };
}
