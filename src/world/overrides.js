// Manual changes on top of the OSM data (campus.json).
// Kept separate so re-running `npm run fetch-osm` never wipes them.
// Keys are building IDs, as shown by the click-to-inspect card.

import { LEVEL, LIBRARY_ID, LIBRARY, LIB_DOOR, LIB_SEMINAR, KIOSKS, KIOSK, kioskPolygon, WALL, GATE, HALL, routeLayout, walkwayShapes } from './dograLayout.js';
import { HOSTELS, STYLED, HIGH_TOP, DRIVE, hostelPlan, drivePoints, courtPolygon } from './hostelLayout.js';
import { sportsLayout, sportsShapes, allFences, tennisOutline, CRICKET, FOOTBALL, ATHLETIC } from './groundsLayout.js';
import { RNI, rniMapShapes } from './rniLayout.js';
import { BHARTI, bhartiMapShapes, drivePoints as bhartiDrive } from './bhartiLayout.js';
import { HOSPITAL, ANNEX, APOLLO, hospitalPolygon, apolloPolygon, islandRing as hospitalIsland, loopPoints as hospitalLoop, hospitalMapShapes } from './hospitalLayout.js';
import { RAJ, rajdhaniPolygon, rajdhaniMapShapes } from './rajdhaniLayout.js';
import { SAC, BLOCK as SAC_BLOCK, HALL as SAC_HALL, sacPolygons, sacMapShapes } from './sacLayout.js';
import { PLANS as GIRI_PLANS, CORE_TOP as GIRI_TOP, giriShape, giriMapShapes, serviceRoad } from './giriLayout.js';
import { POOL, poolMapShapes } from './poolLayout.js';
import { OAT, housePolygon as oatHouse, oatMapShapes } from './oatLayout.js';
import { DMS, HEIGHT as DMS_HEIGHT, dmsPolygon, dmsMapShapes } from './dmsLayout.js';
import { ZK, TOP as ZK_TOP, zanskarShape, zanskarMapShapes } from './zanskarLayout.js';
import { SHOP_KIOSKS, SHOP_HEIGHT, shopFrameFrom, shopPolygon } from './shopKioskLayout.js';

// Building heights in meters.
// TODO (owner to verify): both are read off the owner's photos, not measured.
export const HEIGHT_OVERRIDES = {
  'way/44408525': 36.6, // Main Building: 5 m ground floor + 9 floors of 3.4 m + 1 m parapet (facades.js)
  'way/358757485': 11.5, // Admin Building = the low sandstone front block of Main Building
  'way/1097550740': 2.8, // kiosk by Kumaon's entrance (OSM: no height; one storey)
  'way/1097550741': 2.8, // Tea Halt kiosk by Kumaon's entrance
  // Central Library: three floors (owner, 11 Dec afternoon), parapet included (dograLayout.js LIBRARY)
  [LIBRARY_ID]: LIBRARY.top,
};

// Buildings drawn with realistic walls from the owner's photos (facades.js, mainBuilding.js).
// 'slab': the tall Main Building with rows of windows between concrete fins.
// 'stone': the low pink-beige sandstone block around its south half (OSM "Admin Building"),
// with the institute's name on the face towards BT Lawn.
// 'lhc': Lecture Hall Complex (owner's photos, 11 Dec): light sandstone walls with rows of
// windows, glass walls round its courtyard (details in lhc.js).
// 'library': Central Library (owner's photo from the bridge, 11 Dec): three floors of
// sandstone with a band of windows on each, dark bands under the floor slabs, a parapet.
export const FACADES = {
  'way/44408525': 'slab',
  'way/358757485': 'stone',
  'relation/19120455': 'lhc',
  [LIBRARY_ID]: 'library',
};
// Walls of a facade building that are glass instead: the edges whose middle lies within
// radius m of point. LHC: its curved front (owner's photos).
export const FACADE_GLASS = {
  'relation/19120455': { point: [49.04, 186.37], radius: 15 },
};

// Names shown in the game instead of the OSM name (buildings and grounds), by ID.
export const NAME_OVERRIDES = {
  'way/272259459': 'IITD Hospital', // OSM: building=hospital, no name
  'way/1088202869': 'RnI Park', // OSM: "RnI Park, IIT Delhi" (the owner calls it RNI)
  'way/358701096': 'BT Lawn', // OSM: "Bio-Tech Lawns"
  'way/358765528': 'Athletic Ground', // OSM: "Athletics grounds track"
  'way/172078609': 'Hockey Ground', // OSM pitch, sport=field_hockey, no name
  'way/358705664': 'Cricket Ground', // OSM pitch, sport=cricket, no name
  'way/358705665': 'Football Ground', // OSM pitch, sport=soccer, no name
  'way/351814372': 'Sahyadri Hostel', // owner: "yeh Sahyadri Hostel hai" (OSM: no name)
  'way/1088204566': 'Staff Canteen/Naivedyam', // owner's note (Phase/rough.txt); OSM: no name
  'way/358870960': 'Jwalamukhi Hostel', // owner sent this ID (OSM: no name)
};

// Names replaced wherever they appear (buildings, grounds, places).
export const RENAMES = {
  'State Bank of India': 'SBI',
  'Cafe Coffee Day': 'CCD', // owner: call it CCD everywhere
  'Rakesh Cafeteria': 'Delhi 16', // owner: way/1097550738 (and its OSM point) is Delhi 16
};

// Road names shown on the maps / painted on roads instead of the OSM name.
export const ROAD_NAME_ALIASES = {
  'IIT Delhi Main Road': 'Main Road',
  'IIT Delhi Main road': 'Main Road',
  'S.S. Bhattnagar Circle': 'Jwala Circle',
  'North Ave': 'North Avenue',
};

// Buildings taken off the map.
export const REMOVED_BUILDINGS = [
  'way/1097564986', // "Nescafe" kiosk next to Central Library
  'way/1097564988', // OSM "Cafe Coffee Day" box inside Main Building: CCD is now a room off the Wind Tunnel (INTERIORS)
  'way/1097550742', // "Baqsa" near Kumaon / Vindhyachal (owner: remove it completely)
  'way/352448510', // house "2A/05" off West Avenue (owner: remove it everywhere)
  'way/1097564985', // "HPMC" box on Central Library's east face (owner, 11 Dec: remove it everywhere)
  'way/1097564977', // unnamed block between Central Library and Dogra Hall: the ramp tower ("Spiral
  // Stairs") and the landing in front of Dogra Hall's upper door stand there now (dograLayout.js, dograRoute.js)
];

// Buildings left out of the player's collision but still drawn and named. Dogra Hall and the
// Mathematics Department lie inside the front block in OSM (hidden in 3D); the hall inside
// (INTERIORS "Dogra Hall inside") is walkable now, so they must not block it.
export const NO_COLLIDE = ['way/1097568674', 'way/272259458'];
// Buildings the player can walk on top of: their walls block only below the roof.
// (Central Library's roof was walkable until its first floor was opened up, 11 Dec afternoon.)
export const WALK_ON_ROOF = [];

// Named points (shops etc.) taken off the maps and the 3D labels.
export const REMOVED_POIS = [
  'node/8252699196', // "Fabindia" shop point off Central Avenue (owner: remove it everywhere)
];

// Several OSM buildings joined into one. polygon = their combined outline.
export const MERGED_BUILDINGS = [
  {
    id: 'custom/scoops',
    name: 'SCOOPS',
    from: ['way/1097564983', 'way/1097564982', 'way/1097564981'], // three shops side by side
    polygon: [
      [-85.01, -41.98], [-80.71, -43.64], [-77.37, -44.68], [-72.4, -46.67],
      [-75.49, -53.14], [-80.03, -51.28], [-83.3, -49.96], [-87.5, -48.35],
    ],
  },
];

// Buildings moved as a group by offset [x, z] in meters.
export const MOVED_BUILDINGS = [
  {
    // Himadri (the round core and its 4 wings), moved forward so it touches Kailash
    // (relation/5251101) on one side and Sahyadri (way/351814372) on the other (owner's request).
    name: 'Himadri',
    ids: ['way/351868136', 'way/351868215', 'way/351868277', 'way/351868265', 'way/351868273'],
    offset: [19.12, 27.12],
    kind: 'hostel', // all 5 parts in the hostel colour, so it stands apart from its neighbours
  },
];

// Several small OSM grounds joined into one big ground (owner's request).
// polygon = a rectangle around all of them, 3 m out, along the courts' own direction.
export const MERGED_GROUNDS = [
  {
    // 7 small unnamed courts north-west of SAC Circle (a row of 5 and 2 more south of it)
    id: 'custom/lawn-tennis-ground',
    name: 'Lawn Tennis Ground',
    type: 'pitch',
    from: [
      'way/358699048', 'way/1304043917', 'way/1304043918', 'way/1304043919',
      'way/1304043920', 'way/1304043921', 'way/1304043922',
    ],
    polygon: [[-725.3, -303.3], [-727.2, -236.4], [-820.5, -239.1], [-818.5, -306.0]],
  },
  {
    // 3 courts named "IIT Delhi Volleyball Ground" in OSM, north of the tennis courts
    id: 'custom/volleyball-ground',
    name: 'Volleyball Ground',
    type: 'pitch',
    from: ['way/358699049', 'way/1304043923', 'way/1304043924'],
    polygon: [[-710.5, -372.1], [-711.9, -347.0], [-771.1, -350.1], [-769.7, -375.2]],
  },
];

// New grounds that OSM doesn't have. type works like OSM grounds (grass, park, pitch, ...).
export const NEW_GROUNDS = [
  {
    // Small lawn between the U-shaped service road and Block 1 (owner's sketch).
    id: 'custom/mac-lawn',
    name: 'Mac Lawn', // TODO: owner to confirm spelling (sketch said "Mach Lawn")
    type: 'grass',
    polygon: [[21.97, -56.98], [31.2, -60.8], [23.6, -79.1], [14.37, -75.25]],
  },
  {
    // Owner: an open ground here instead of a building. Fills the triangle between
    // East Avenue, West Avenue and the road joining them, 4 m in from each road's centre line.
    id: 'custom/kalyana-mandapam',
    name: 'Kalyana Mandapam',
    type: 'grass',
    polygon: [
      [549.3, 426.6], [532.0, 470.7], [519.7, 497.9], [537.1, 505.2], [540.4, 506.2],
      [544.2, 506.4], [548.3, 505.6], [581.4, 496.0], [563.3, 456.0],
    ],
  },
];

// Grounds kept free of trees (owner, 10 Dec: "is ground mein se saare ped hata do"),
// so the Main Building is seen across open grass, like in the owner's photos.
// Only trees: bushes and flower beds along the roads stay.
export const NO_TREE_GROUNDS = [
  'way/358701096', // BT Lawn
  'way/1232285508', // lawn between BT Lawn's footpath and the Main Building's front block
];

// New footpaths that OSM doesn't have. Same fields as campus.json roads.
// OSM roads given new points. The little drop-off loop in front of the Lecture Hall
// Complex ran over its front steps (lhc.js); it now turns 2–3 m short of them.
export const ROAD_POINTS = {
  'way/577531956': [[55.36, 174.1], [55.44, 175.72], [54.9, 176.0], [45.26, 177.04], [13.76, 100.62]],
};

export const NEW_ROADS = [
  {
    // Along the passage through Block 2 to Block 6 (see CORRIDORS).
    id: 'custom/blocks-passage',
    name: null,
    type: 'footway',
    points: [[-98.49, -43.53], [-170.52, -232.74]],
  },
  {
    // OSM "IIT Delhi JNU Gate Road" stops 17 m short of the wall: carried on to Gate 5.
    id: 'custom/jnu-gate-road',
    name: null,
    type: 'service',
    points: [[-1279.3, -103.0], [-1296.1, -103.2]],
  },
  {
    // OSM "Doctors Residence Road" ends 35 m short of the wall: carried straight on to the
    // Jia Sarai Gate (owner's request).
    id: 'custom/jia-sarai-gate-road',
    name: null,
    type: 'service',
    points: [[-422.9, -159.9], [-391.9, -176.3]],
  },
];

// Big stones, kept together as one object. center [x, z] and size
// [length, height, width] in meters, angle in degrees. seed = shape of that stone.
export const STONES = [
  {
    name: 'Stones',
    // Inside the U-shaped service road near Main Building / Block 1 (owner's sketch)
    rocks: [
      { center: [11.6, -48.6], size: [3.8, 2.0, 3.0], angle: 20, seed: 1 },
      { center: [17.4, -50.6], size: [3.2, 1.7, 2.6], angle: -35, seed: 2 },
      { center: [14.6, -54.2], size: [1.7, 1.0, 1.3], angle: 60, seed: 3 },
      { center: [9.9, -52.3], size: [1.1, 0.7, 0.9], angle: 10, seed: 4 },
    ],
  },
];

// Buildings turned into an open cycle stand (roof on posts, walk-through).
export const CYCLE_STANDS = [
  { id: 'way/1097553100', name: 'Cycle Repair Shop' }, // next to OSM "Cycle Repair Shop"
];

// New buildings that OSM doesn't have as a shape: a polygon, or center [x, z] and size
// [length, width] in meters with angle in degrees.
export const NEW_BUILDINGS = [
  {
    // At OSM point "Rajdhani Chatkare Foods" (node/4993985109): the open food court from the
    // owner's photo (rajdhaniLayout.js, rajdhani.js), in the corner of Main Road and Boys Hostel
    // Road. Its outline is the roof's edge.
    id: RAJ.id,
    name: 'Rajdhani',
    kind: 'food',
    tags: { building: 'restaurant', amenity: 'restaurant' },
    polygon: rajdhaniPolygon(),
    height: RAJ.fascia[1],
  },
  // Kalyana Mandapam used to be a building here; it is now a ground (NEW_GROUNDS).
];

// Campus gates, with the owner's numbers and names. center [x, z] = where the road
// meets the boundary wall (the wall has an opening there); width = opening between the
// two pillars (m, game choice). osm = OSM gate point at the same spot.
export const GATES = [
  { id: 'gate-1', name: 'Gate 1', title: 'Main Gate', center: [382.0, -87.3], width: 12, osm: 'node/301037272' },
  { id: 'gate-2', name: 'Gate 2', title: 'IIT Market', center: [751.6, 247.7], width: 9, osm: 'node/3636401292' },
  { id: 'gate-3', name: 'Gate 3', title: null, center: [617.4, 608.4], width: 9, osm: 'node/10804284762' },
  { id: 'gate-4', name: 'Gate 4', title: 'MBA', center: [-1001.9, 301.0], width: 9, osm: 'node/10049590724' },
  { id: 'gate-5', name: 'Gate 5', title: 'JNU', center: [-1296.1, -103.2], width: 9, osm: 'node/5034101924' },
  { id: 'gate-6', name: 'Gate 6', title: 'RK Puram', center: [-747.5, -539.5], width: 9, osm: 'node/5246568790' },
  // Owner: at the end of Doctors Residence Road, carried on to the wall (NEW_ROADS). OSM's own
  // "IITD Jia Sarai Gate" point (node/9867248184) is 70 m south-east, where a footpath meets the wall.
  { id: 'gate-jia-sarai', name: 'Jia Sarai Gate', title: null, center: [-391.9, -176.3], width: 9, osm: null },
];

// Rooms and lanes inside buildings: open at ground level up to `height`, the
// building continues above (like the Wind Tunnel). Each void is a rectangle in the
// frame of the line from -> to (the Wind Tunnel line):
//   a = metres along it (0 = Main Building's east face, 24.4 = its west face)
//   s = metres sideways (+ = north). The Wind Tunnel's passages are s = 1..6 (left,
//   coming from the west side) and s = -6..-1 (right).
// Every void cuts all the listed buildings: OSM's "Admin Building" outline wraps around
// the south half of Main Building, so the lanes run through both, out to open ground.
// room = a room with furniture and a name; door = opening between a room and a lane.
// sign = name board on the outside wall, over the opening where the lane comes out
// (at its a0 end); see data.signs in applyOverrides.
export const INTERIORS = [
  {
    name: 'Main Building inside',
    buildings: ['way/44408525', 'way/358757485'],
    from: [-12.51, -31.98],
    to: [-35.32, -23.32],
    voids: [
      // CCD: small cafe off the left passage, near its west end (owner's sketch)
      { a: [14, 23.4], s: [6.8, 13.8], height: 3.6, room: { id: 'custom/ccd', name: 'CCD', type: 'cafe' } },
      { a: [16.5, 19], s: [5.9, 6.9], height: 2.8, door: true },
      // Narrow lane from the right passage, straight on through the south end (towards LHC)
      { a: [13.5, 16.5], s: [-75, -5.9], height: 4 },
      // Lane on its left, out through the east side, opening towards BT Lawn. Owner: it
      // comes out 15% along the outside wall (Admin Building's east face, s -69.5 .. -9.6)
      // from its left end as seen from BT Lawn (the south end): centre s = -60.5.
      // Owner: "Security Office" written over this opening, seen from BT Lawn.
      { a: [-30, 13.6], s: [-62, -59], height: 4, sign: 'Security Office' },
      // CSC: computer room a little further on, on the right of the lane
      { a: [17.3, 23.4], s: [-34, -18], height: 3.6, room: { id: 'custom/csc', name: 'CSC', type: 'computers' } },
      { a: [16.4, 17.4], s: [-23.5, -21], height: 2.8, door: true },
    ],
    // Footpaths along the lanes ([a, s] points), so the maps show them too
    paths: [
      [[15, -3.5], [15, -66]], // meets the OSM footpath that goes on south (way/1097564980)
      [[15, -60.5], [-24, -60.5]],
    ],
  },
  {
    // Lecture Hall Complex (owner's photos, 11 Dec): in through the curved glass front, a
    // tall lobby, straight on across the round courtyard (OSM's hole in the building),
    // then a lecture hall. a = m from the front point of the glass front (OSM node, a = 0)
    // towards the courtyard's centre, s = sideways (+ = west, on the right going in).
    // Floors are 0.9 m up (steps at the front); heights here are from the ground.
    // TODO (owner to verify): the lobby, the hall and their sizes are a game layout read
    // off photos, not the real plan.
    name: 'LHC inside',
    buildings: ['relation/19120455'],
    from: [49.04, 186.37],
    to: [56.45, 219.5],
    splitAtCourt: true, // cut in two along the line through the courtyard, keeping it open
    voids: [
      // Lobby: open at the glass front (lhc.js puts glass and the doors there)
      { a: [-8, 21], s: [-12.5, 12.5], height: 8.6 },
      // Glass doors from the lobby out into the courtyard
      { a: [19, 25.5], s: [-2.5, 2.5], height: 4.2 },
      // Two doors from the courtyard into the hall's front corners
      { a: [39.5, 48.5], s: [6, 9.5], height: 3.4 },
      { a: [39.5, 48.5], s: [-9.5, -6], height: 3.4 },
      { a: [48, 73.5], s: [-13, 13], height: 10.5, room: { id: 'custom/lhc-hall', name: 'Lecture Hall', type: 'lecture' } },
    ],
    paths: [
      [[-12, 0], [-6.2, 0], [33.9, 0]], // up the steps, through the lobby, into the courtyard
    ],
  },
  {
    // Dogra Hall (owner, 11 Dec, with photos of the hall): the big hall inside, reached only
    // through the upper door on the west wall, from the landing that the library bridge and
    // the spiral stairs lead to (dograLayout.js has the sizes). a = t along the wall from the
    // hall's north-west corner, s = out of the wall (+ = west). dograInside.js builds the
    // seats, stage and screen. bottom = the opening starts that high (the wall stays below).
    name: 'Dogra Hall inside',
    buildings: ['way/358757485'],
    from: WALL.from,
    to: WALL.to,
    voids: [
      { a: [HALL.t0, HALL.t1], s: [-HALL.d1, -HALL.d0], height: HALL.top, room: { id: 'custom/dogra-hall-inside', name: null, type: 'auditorium' } },
      { a: [GATE.t - GATE.half, GATE.t + GATE.half], s: [-0.7, 0.3], bottom: LEVEL, height: GATE.top },
    ],
  },
  {
    // Central Library's first floor (owner, 11 Dec afternoon, with photos of the reading
    // room, the book stacks and a seminar room): the bridge from Dogra Hall comes in through
    // a door in the east face. a = metres along the east face from the north-east corner
    // (south), s = metres in from it (west). libraryInside.js builds the room; no `room`
    // entry, so the maps keep showing the library itself. bottom = the first floor's height.
    name: 'Library inside',
    buildings: [LIBRARY_ID],
    from: LIBRARY.from,
    to: LIBRARY.to,
    voids: [
      { a: [LIBRARY.wall, LIBRARY.length - LIBRARY.wall], s: [LIBRARY.wall, LIBRARY.depth - LIBRARY.wall], bottom: LEVEL, height: LIBRARY.ceiling },
      { a: [LIB_DOOR.a - LIB_DOOR.half, LIB_DOOR.a + LIB_DOOR.half], s: [-0.3, LIBRARY.wall + 0.3], bottom: LEVEL, height: LIB_DOOR.top },
    ],
    // On the maps only (no carving): the first floor, and the seminar room in it
    rooms: [
      { a: [LIBRARY.wall, LIBRARY.length - LIBRARY.wall], s: [LIBRARY.wall, LIBRARY.depth - LIBRARY.wall], height: LIBRARY.ceiling, room: { id: 'custom/library-first-floor', name: null, type: 'library' } },
      { ...LIB_SEMINAR, height: LIBRARY.ceiling, room: { id: 'custom/library-seminar-room', name: 'Library Seminar Room', type: 'lecture' } },
    ],
  },
];

// Passages through buildings: open at ground level, the building continues above.
// The cut runs along the line from -> to (and past it, right through the building).
// openings = sideways offsets (m) of each opening's centre from that line.
export const PASSAGES = [
  {
    // Wind Tunnel (WindT), along OSM way/662293434 "Wind Tunnel" (tunnel=building_passage)
    name: 'Wind Tunnel',
    building: 'way/44408525',
    from: [-12.51, -31.98],
    to: [-35.32, -23.32],
    openings: [-3.5, 3.5], // two gates side by side with a 2 m pillar between
    width: 5,
    height: 5,
  },
];

// Straight walk-through passages that cut through every building on the way.
// The passage runs from -> to (meters), open at ground level up to height,
// buildings continue above it (like the Wind Tunnel).
export const CORRIDORS = [
  {
    // From the footpath door in Block 2 straight through Block 3, 4, 5 and 6
    // (at right angles to the blocks), to the road behind Block 6. Owner's request.
    name: 'Blocks passage',
    from: [-98.49, -43.53],
    to: [-170.52, -232.74],
    width: 4,
    height: 4,
  },
];

// Sky bridges between two buildings. By default the bridge runs between the
// closest points of the two buildings; fromPoint / toPoint ([x, z] in meters)
// pin the exact ends instead. floor = height of the bridge floor above ground (m).
// The old covered bridge from Central Library to the block east of it (3.5 m up) was
// replaced on 11 Dec by the open bridge from the library roof to Dogra Hall (dograRoute.js).
export const BRIDGES = [];

// Main Road (owner's request, 10 Dec): one wide dark road with white lane markings.
// OSM has it as two one-way halves (one each way) on both sides of Himadri Circle;
// each pair becomes one road down the middle, as wide as both halves together.
// The OSM halves stay in the data but are hidden (not drawn), so the "MAIN ROAD"
// route in groundText.js still finds its way. The single parts of Main Road get
// `width` m and the same markings.
// a / b: OSM ways in order along the road ('-' = use that way backwards).
// hide: more OSM pieces to hide. extendTo: the merged road goes on to the start of this way.
export const MAIN_ROAD = {
  name: /^IIT Delhi Main Road$/i,
  width: 8, // m, single parts (game choice)
  extra: 5, // m added to the gap between the two halves (their outer edges, plus a little)
  pairs: [
    // From the west end (where the halves meet) to Himadri Circle
    { id: 'custom/main-road-west', a: ['way/511884635'], b: ['-way/511884636'] },
    // From Himadri Circle towards the Main Gate (the small loop at the end is left out)
    {
      id: 'custom/main-road-east',
      a: ['-way/511884638'],
      b: ['way/578978302', 'way/511884639'],
      hide: ['way/1161667494', 'way/1161667495', 'way/1161667496', 'way/1161667497'],
      extendTo: 'way/511884637',
    },
  ],
};

// ---------- Helpers ----------
function rectangle([cx, cz], [length, width], angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(a), uz = Math.sin(a); // along length
  const vx = -uz, vz = ux; // along width
  const hl = length / 2, hw = width / 2;
  return [
    [cx - ux * hl - vx * hw, cz - uz * hl - vz * hw],
    [cx + ux * hl - vx * hw, cz + uz * hl - vz * hw],
    [cx + ux * hl + vx * hw, cz + uz * hl + vz * hw],
    [cx - ux * hl + vx * hw, cz - uz * hl + vz * hw],
  ].map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
}

// Keep the part of polygon where f(point) >= 0 (Sutherland–Hodgman, one edge).
function clipHalf(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

function area(poly) {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  return Math.abs(a / 2);
}

// Splits building b into ground-level pieces (between openings) and roof pieces
// (above each opening, starting at passage height).
function splitForPassage(b, p) {
  const len = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
  const ux = (p.to[0] - p.from[0]) / len, uz = (p.to[1] - p.from[1]) / len;
  const side = (pt) => (pt[0] - p.from[0]) * -uz + (pt[1] - p.from[1]) * ux; // sideways offset
  const band = (lo, hi) => {
    let poly = b.polygon;
    if (lo !== -Infinity) poly = clipHalf(poly, (pt) => side(pt) - lo);
    if (hi !== Infinity) poly = clipHalf(poly, (pt) => hi - side(pt));
    return poly.length >= 3 && area(poly) > 0.5 ? poly : null;
  };
  const gaps = p.openings.map((o) => [o - p.width / 2, o + p.width / 2]).sort((a, c) => a[0] - c[0]);
  const pieces = [];
  let start = -Infinity;
  for (const [lo, hi] of gaps) {
    const solid = band(start, lo);
    if (solid) pieces.push({ ...b, polygon: solid });
    const roof = band(lo, hi);
    if (roof) pieces.push({ ...b, polygon: roof, minHeight: p.height });
    start = hi;
  }
  const last = band(start, Infinity);
  if (last) pieces.push({ ...b, polygon: last });
  delete b.holes;
  return pieces.map((piece) => ({ ...piece, passage: p.name }));
}

// True if polygon b overlaps the rectangle of corridor c (from -> to, given width).
function touchesCorridor(b, c) {
  const len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]);
  const ux = (c.to[0] - c.from[0]) / len, uz = (c.to[1] - c.from[1]) / len;
  let poly = b.polygon;
  poly = clipHalf(poly, (pt) => (pt[0] - c.from[0]) * ux + (pt[1] - c.from[1]) * uz); // past `from`
  poly = clipHalf(poly, (pt) => len - ((pt[0] - c.from[0]) * ux + (pt[1] - c.from[1]) * uz)); // before `to`
  const side = (pt) => (pt[0] - c.from[0]) * -uz + (pt[1] - c.from[1]) * ux;
  poly = clipHalf(poly, (pt) => side(pt) + c.width / 2);
  poly = clipHalf(poly, (pt) => c.width / 2 - side(pt));
  return poly.length >= 3 && area(poly) > 0.5;
}

// ---------- Interiors ----------
const round2 = (v) => Math.round(v * 100) / 100;

// Frame of a line: toLocal([x, z]) -> [a, s] (along, sideways) and back.
// Sideways is the same direction as in splitForPassage.
function frameOf(from, to) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const ux = (to[0] - from[0]) / len, uz = (to[1] - from[1]) / len;
  return {
    ux, uz,
    toLocal: ([x, z]) => [(x - from[0]) * ux + (z - from[1]) * uz, (x - from[0]) * -uz + (z - from[1]) * ux],
    toWorld: ([a, s]) => [round2(from[0] + a * ux - s * uz), round2(from[1] + a * uz + s * ux)],
  };
}

// Part of polygon inside the frame rectangle a0..a1 x s0..s1 (±Infinity = no limit).
function clipRect(poly, fr, [a0, a1], [s0, s1]) {
  const A = (p) => fr.toLocal(p)[0], S = (p) => fr.toLocal(p)[1];
  if (a0 > -Infinity) poly = clipHalf(poly, (p) => A(p) - a0);
  if (a1 < Infinity) poly = clipHalf(poly, (p) => a1 - A(p));
  if (s0 > -Infinity) poly = clipHalf(poly, (p) => S(p) - s0);
  if (s1 < Infinity) poly = clipHalf(poly, (p) => s1 - S(p));
  return poly.length >= 3 && area(poly) > 0.05 ? poly : null;
}

// Cuts the voids out of building b at ground level. Returns solid pieces (ground up)
// and roof pieces over each void (from the void's height up). The voids' edges make a
// grid; in each grid column, cells of the same kind next to each other become one piece.
function carve(b, fr, voids, name) {
  const hits = voids.filter((v) => clipRect(b.polygon, fr, v.a, v.s));
  if (!hits.length) return [b];
  const bands = (key) => {
    const xs = [...new Set(hits.flatMap((v) => v[key]))].sort((m, n) => m - n);
    return [-Infinity, ...xs].map((x, i) => [x, i < xs.length ? xs[i] : Infinity]);
  };
  const mid = ([lo, hi]) => (lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2);
  const pieces = [];
  for (const ca of bands('a')) {
    const am = mid(ca);
    let run = null;
    const flush = () => {
      if (!run) return;
      const poly = clipRect(b.polygon, fr, ca, [run.s0, run.s1]);
      if (poly) {
        if (!run.h) pieces.push({ ...b, polygon: poly });
        else {
          // Wall left under an opening that starts above the ground (walkable on top of it)
          if (run.lo > 0) pieces.push({ ...b, polygon: poly, height: run.lo, ranged: true });
          if (run.h < b.height) pieces.push({ ...b, polygon: poly, minHeight: run.h });
        }
      }
      run = null;
    };
    for (const cs of bands('s')) {
      const sm = mid(cs);
      const over = hits.filter((v) => v.a[0] < am && am < v.a[1] && v.s[0] < sm && sm < v.s[1]);
      const h = over.length ? Math.max(...over.map((v) => v.height)) : 0;
      const lo = over.length ? Math.min(...over.map((v) => v.bottom || 0)) : 0;
      if (run && run.h === h && run.lo === lo) run.s1 = cs[1];
      else {
        flush();
        run = { s0: cs[0], s1: cs[1], h, lo };
      }
    }
    flush();
  }
  return pieces.map((piece) => {
    const out = { ...piece, interior: name };
    delete out.holes;
    return out;
  });
}

// A building with a courtyard (its first hole) -> two halves with no hole, cut along the
// frame's line through the courtyard's centre. Each half has a round notch where the
// courtyard is, so the courtyard stays open after carve() (which drops holes).
function splitAtCourt(b, fr) {
  const hole = b.holes[0];
  const sc = hole.reduce((t, p) => t + fr.toLocal(p)[1], 0) / hole.length;
  const S = (p) => fr.toLocal(p)[1] - sc;
  const on = (p) => Math.abs(S(p)) < 1e-6;
  const halves = [];
  for (const sign of [1, -1]) {
    const outer = clipHalf(b.polygon, (p) => sign * S(p));
    const inner = clipHalf(hole, (p) => sign * S(p));
    if (outer.length < 3) continue;
    const j = inner.findIndex((p, k) => on(p) && on(inner[(k + 1) % inner.length]));
    if (j === -1) return [b]; // the line misses the courtyard: leave the building whole
    // Arc of the courtyard on this side, from one end on the line to the other
    let arc = [...inner.slice(j + 1), ...inner.slice(0, j + 1)];
    const A = (p) => fr.toLocal(p)[0];
    const [lo, hi] = [Math.min(A(arc[0]), A(arc[arc.length - 1])), Math.max(A(arc[0]), A(arc[arc.length - 1]))];
    // The cut edge of the outer half that the courtyard sits on
    const i = outer.findIndex((p, k) => {
      const q = outer[(k + 1) % outer.length];
      return on(p) && on(q) && Math.min(A(p), A(q)) <= lo + 1e-6 && Math.max(A(p), A(q)) >= hi - 1e-6;
    });
    if (i === -1) return [b];
    const P = outer[i];
    if (Math.hypot(arc[0][0] - P[0], arc[0][1] - P[1]) > Math.hypot(arc[arc.length - 1][0] - P[0], arc[arc.length - 1][1] - P[1])) arc = arc.reverse();
    const ring = [...outer.slice(0, i + 1), ...arc, ...outer.slice(i + 1)].map(([x, z]) => [round2(x), round2(z)]);
    const piece = { ...b, polygon: ring };
    delete piece.holes;
    halves.push(piece);
  }
  return halves.length === 2 ? halves : [b];
}

// Board over the opening where a lane (void v) comes out of the building at its a0 end.
// Walks along the lane's middle line from the inside outwards; the last point under the
// building is the outside wall. The board lies flat on that wall, just in front of it.
// Returns { name, x, z (board centre on the ground), nx, nz (facing), width, bottom }.
function exitSign(pieces, fr, v) {
  const s = (v.s[0] + v.s[1]) / 2;
  const under = ([x, z]) => pieces.some((b) => insideRing(b.polygon, x, z));
  let last = null;
  for (let a = v.a[1]; a >= v.a[0]; a -= 0.05) {
    if (under(fr.toWorld([a, s]))) last = a;
    else if (last != null) break;
  }
  if (last == null) return null;
  const [px, pz] = fr.toWorld([last - 0.025, s]);
  // The wall edge nearest that point gives the board's direction.
  let best = null;
  for (const b of pieces) {
    const ring = b.polygon;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
      if (len2 < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
      const d = Math.hypot(ax + dx * t - px, az + dz * t - pz);
      if (!best || d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, dx, dz, len: Math.sqrt(len2) };
    }
  }
  let nx = -best.dz / best.len, nz = best.dx / best.len;
  if (under([best.x + nx * 0.3, best.z + nz * 0.3])) { nx = -nx; nz = -nz; } // point away from the building
  const out = 0.12; // m in front of the wall
  return {
    name: v.sign,
    x: round2(best.x + nx * out), z: round2(best.z + nz * out),
    nx: Math.round(nx * 1e4) / 1e4, nz: Math.round(nz * 1e4) / 1e4,
    width: v.s[1] - v.s[0] + 1.2,
    bottom: v.height + 0.3,
  };
}

// ---------- Gates ----------
// ----- Main Road: two halves -> one road down the middle -----
function chainWays(data, ids) {
  let pts = [];
  for (const s of ids) {
    const back = s.startsWith('-');
    const r = data.roads.find((x) => x.id === (back ? s.slice(1) : s));
    if (!r) return null;
    const p = back ? r.points.slice().reverse() : r.points.slice();
    pts = pts.concat(pts.length ? p.slice(1) : p);
  }
  return pts;
}

function nearestOnLine(pts, x, z) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(px - x, pz - z);
    if (!best || d < best.d) best = { d, p: [px, pz] };
  }
  return best;
}

// Points every `step` m along a polyline (both ends included).
function resample(pts, step) {
  const out = [pts[0]];
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    let s = step - carry;
    while (s < len) {
      out.push([ax + ((bx - ax) * s) / len, az + ((bz - az) * s) / len]);
      s += step;
    }
    carry = len - (s - step);
  }
  const last = pts[pts.length - 1];
  if (Math.hypot(last[0] - out[out.length - 1][0], last[1] - out[out.length - 1][1]) < step * 0.4) out.pop();
  out.push(last);
  return out;
}

function mergeHalves(data, pair) {
  const a = chainWays(data, pair.a), b = chainWays(data, pair.b);
  if (!a || !b) return null;
  let points = [], widths = [];
  for (const p of resample(a, 5)) {
    const q = nearestOnLine(b, p[0], p[1]);
    points.push([(p[0] + q.p[0]) / 2, (p[1] + q.p[1]) / 2]);
    widths.push(Math.max(MAIN_ROAD.width, Math.min(18, q.d + MAIN_ROAD.extra)));
  }
  // Light smoothing: the middle line jumps a little at the bends of the halves.
  points = points.map((p, i) =>
    i === 0 || i === points.length - 1
      ? p
      : [(points[i - 1][0] + 2 * p[0] + points[i + 1][0]) / 4, (points[i - 1][1] + 2 * p[1] + points[i + 1][1]) / 4]
  );
  widths = widths.map((w, i) => (i === 0 || i === widths.length - 1 ? w : (widths[i - 1] + 2 * w + widths[i + 1]) / 4));
  if (pair.extendTo) {
    const r = data.roads.find((x) => x.id === pair.extendTo);
    if (r) {
      points.push([...r.points[0]]);
      widths.push(MAIN_ROAD.width);
    }
  }
  const round = (v) => Math.round(v * 100) / 100;
  return {
    id: pair.id,
    name: 'IIT Delhi Main Road',
    type: 'service',
    points: points.map(([x, z]) => [round(x), round(z)]),
    widths: widths.map(round),
    markings: true,
  };
}

function applyMainRoad(data) {
  const merged = [];
  for (const pair of MAIN_ROAD.pairs) {
    const road = mergeHalves(data, pair);
    if (!road) continue;
    const hide = [...pair.a, ...pair.b].map((s) => s.replace(/^-/, '')).concat(pair.hide || []);
    for (const r of data.roads) if (hide.includes(r.id)) r.hidden = true;
    merged.push(road);
  }
  for (const r of data.roads) {
    if (r.hidden || !MAIN_ROAD.name.test(r.name || '')) continue;
    r.width = MAIN_ROAD.width;
    r.markings = true;
  }
  data.roads.push(...merged);
}

function insideRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// Gate on the nearest boundary edge: its centre on the wall line, the wall direction
// (wx, wz) and the direction into the campus (nx, nz). theta turns a local frame so
// that local +z points into the campus (see shapes.js frameMatrix).
function placeGate(g, ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz;
    if (len2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((g.center[0] - a[0]) * dx + (g.center[1] - a[1]) * dz) / len2));
    const x = a[0] + dx * t, z = a[1] + dz * t;
    const d = Math.hypot(x - g.center[0], z - g.center[1]);
    if (!best || d < best.d) best = { d, x, z, wx: dx / Math.sqrt(len2), wz: dz / Math.sqrt(len2) };
  }
  let nx = -best.wz, nz = best.wx;
  if (!insideRing(ring, best.x + nx, best.z + nz)) { nx = -nx; nz = -nz; }
  return { ...g, x: round2(best.x), z: round2(best.z), wx: nz, wz: -nx, nx, nz, theta: Math.atan2(nx, nz) };
}

export function applyOverrides(data) {
  for (const b of data.buildings) {
    const h = HEIGHT_OVERRIDES[b.id];
    if (h != null) b.height = h;
  }

  // Names (b.name only: tags stay as in OSM, so building colours don't change)
  for (const s of [...data.buildings, ...(data.grounds || []), ...(data.pois || [])]) {
    if (NAME_OVERRIDES[s.id]) s.name = NAME_OVERRIDES[s.id];
    if (s.name && RENAMES[s.name]) s.name = RENAMES[s.name];
  }

  data.pois = (data.pois || []).filter((p) => !REMOVED_POIS.includes(p.id));

  for (const b of data.buildings) {
    if (NO_COLLIDE.includes(b.id)) b.noCollide = true;
    if (WALK_ON_ROOF.includes(b.id)) b.ranged = true;
  }

  // Removed buildings: keep their outlines so places inside them can be hidden too.
  data.removed = data.buildings.filter((b) => REMOVED_BUILDINGS.includes(b.id)).map((b) => b.polygon);
  data.buildings = data.buildings.filter((b) => !REMOVED_BUILDINGS.includes(b.id));

  for (const m of MERGED_BUILDINGS) {
    const parts = data.buildings.filter((b) => m.from.includes(b.id));
    if (!parts.length) continue;
    data.buildings = data.buildings.filter((b) => !m.from.includes(b.id));
    data.buildings.push({
      id: m.id,
      name: m.name,
      tags: { ...parts[0].tags, name: m.name, merged_from: m.from.join(';') },
      height: Math.max(...parts.map((b) => b.height)),
      polygon: m.polygon,
    });
  }

  data.cycleStands = [];
  for (const cs of CYCLE_STANDS) {
    const b = data.buildings.find((x) => x.id === cs.id);
    if (!b) continue;
    data.cycleStands.push({ id: cs.id, name: cs.name, polygon: b.polygon });
    data.buildings = data.buildings.filter((x) => x !== b);
  }

  for (const nb of NEW_BUILDINGS) {
    data.buildings.push({
      id: nb.id,
      name: nb.name,
      kind: nb.kind,
      tags: nb.tags,
      height: nb.height,
      polygon: nb.polygon ? nb.polygon.map(([x, z]) => [round2(x), round2(z)]) : rectangle(nb.center, nb.size, nb.angle),
    });
  }
  // Kiosks against Central Library's north face (owner's screenshot): AMUL, Nescafe, Shiru Cafe.
  // Same names as the OSM points nearby, so each shows one name (library.js adds the details).
  for (const k of KIOSKS) {
    data.buildings.push({
      id: k.id,
      name: k.name,
      kind: 'food',
      tags: { building: 'kiosk', amenity: 'cafe', name: k.name },
      height: KIOSK.height,
      polygon: kioskPolygon(k),
    });
  }
  // Mother Dairy (both) and SCOOPS: one-storey kiosks like the ones above (owner, twenty-first
  // session). The body becomes a rectangle behind the front face; shopKiosks.js adds the details.
  for (const k of SHOP_KIOSKS) {
    const b = data.buildings.find((x) => x.id === k.id);
    if (!b) continue;
    b.polygon = shopPolygon(shopFrameFrom(k, b.polygon), k.depth);
    delete b.holes;
    b.height = SHOP_HEIGHT;
    b.kind = 'food';
  }

  for (const m of MOVED_BUILDINGS) {
    const [ox, oz] = m.offset;
    const move = (ring) => ring.map(([x, z]) => [Math.round((x + ox) * 100) / 100, Math.round((z + oz) * 100) / 100]);
    for (const b of data.buildings) {
      if (!m.ids.includes(b.id)) continue;
      b.polygon = move(b.polygon);
      if (b.holes) b.holes = b.holes.map(move);
      if (m.kind) b.kind = m.kind;
    }
  }

  data.grounds = [...(data.grounds || []), ...NEW_GROUNDS.map((g) => ({ ...g, polygon: g.polygon.map((p) => [...p]) }))];
  data.mergedFrom = {}; // OSM shapes of the merged courts (groundsLayout.js lays the courts on them)
  for (const m of MERGED_GROUNDS) {
    for (const g of data.grounds) if (m.from.includes(g.id)) data.mergedFrom[g.id] = g.polygon;
    data.grounds = data.grounds.filter((g) => !m.from.includes(g.id));
    data.grounds.push({ id: m.id, name: m.name, type: m.type, polygon: m.polygon.map((p) => [...p]) });
  }
  data.roads = [...data.roads, ...NEW_ROADS.map((r) => ({ ...r, points: r.points.map((p) => [...p]) }))];
  for (const r of data.roads) if (ROAD_POINTS[r.id]) r.points = ROAD_POINTS[r.id].map((p) => [...p]);
  applyMainRoad(data);
  data.stones = STONES;

  // Facades: marked before the cuts below, so every piece keeps the facade kind and the
  // building's whole outline (walls on it get the facade, walls cut inside it don't).
  for (const b of data.buildings) {
    if (!FACADES[b.id]) continue;
    b.facade = FACADES[b.id];
    b.outline = b.polygon.map((p) => [...p]);
    if (b.holes) b.courts = b.holes.map((h) => h.map((p) => [...p])); // courtyard walls (lhc)
    if (FACADE_GLASS[b.id]) b.glassNear = FACADE_GLASS[b.id];
  }

  // Hostels in the design of the owner's Jwalamukhi photo (hostelLayout.js, hostels.js):
  // their own walls and roofs, the hostel colour on the maps, a paved drive along the front.
  for (const b of data.buildings) {
    const h = HOSTELS[b.id];
    if (!h) continue;
    b.hostel = h;
    b.kind = 'hostel';
    b.height = HIGH_TOP;
    data.roads.push({ id: `custom/hostel-drive-${h.key}`, name: null, type: 'service', width: DRIVE.width, points: drivePoints(hostelPlan(b.polygon, h)) });
  }
  // Hostels with a design file of their own (STYLED: kumaon.js, ...)
  for (const b of data.buildings) {
    const s = STYLED[b.id];
    if (!s) continue;
    b.styled = s;
    b.kind = 'hostel';
    b.height = s.height;
    if (s.walkIn) b.noCollide = true; // walls of its own instead (satpuraInside.js)
    // Paved entrance courts (Girnar design) on the maps; girnar.js draws them in 3D.
    if (s.style === 'girnar') {
      s.court.forEach((c, n) => {
        const polygon = courtPolygon(b.polygon, c).map(([x, z]) => [round2(x), round2(z)]);
        data.grounds.push({ id: `custom/hostel-court-${s.key}-${n + 1}`, name: null, type: 'paved', polygon });
      });
    }
  }
  // Dronagiri and Saptagiri (giriLayout.js, giri.js; owner's photos): OSM's rough site ways
  // with the names are dropped; the "construction" multipolygons become the hostels, with their
  // outlines straightened and the courtyards as holes. Walk-in: giri.js gives the walls as
  // blockers (the courtyards and lobbies are open). Also dropped: an old staff block that stood
  // where Saptagiri is (way/351840830) and the old lane through it (way/423820879, hidden).
  for (const P of Object.values(GIRI_PLANS)) {
    data.buildings = data.buildings.filter((b) => b.id !== P.site && b.id !== 'way/351840830');
    const b = data.buildings.find((x) => x.id === P.id);
    if (!b) continue;
    const sh = giriShape(P.key);
    b.polygon = sh.polygon;
    b.holes = sh.holes;
    b.name = P.name;
    b.tags = { ...b.tags, building: 'hostel', 'building:levels': '8', name: P.name };
    b.kind = 'hostel';
    b.height = GIRI_TOP;
    b.noCollide = true;
    b.styled = { style: 'giri', key: P.key };
    giriMapShapes(P.key).forEach((m, n) => {
      data.grounds.push({ id: `custom/giri-${P.key}-${m.type}-${n + 1}`, name: null, type: m.type, polygon: m.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  for (const r of data.roads) if (r.id === 'way/423820879') r.hidden = true;
  // Zanskar (zanskarLayout.js, zanskar.js; owner's photo, 12 Dec 2026): OSM's L with its two
  // courtyards, the entrance in the L's inside corner (piers, the lower stair block, the porch
  // and the one-storey blocks either side added to the outline). Walk-in: zanskar.js gives the
  // walls as blockers. Forecourt, porch, ramp, beds and the courtyards on the maps.
  const zk = data.buildings.find((b) => b.id === ZK.id);
  if (zk) {
    const sh = zanskarShape();
    zk.polygon = sh.polygon;
    zk.holes = sh.holes;
    zk.tags = { ...zk.tags, 'building:levels': '4' };
    zk.kind = 'hostel';
    zk.height = ZK_TOP;
    zk.noCollide = true;
    zk.styled = { style: 'zanskar', key: 'zanskar' };
    zanskarMapShapes().forEach((m, n) => {
      data.grounds.push({ id: `custom/zanskar-${m.type}-${n + 1}`, name: null, type: m.type, polygon: m.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  // the service road in front of both entrances, moved off Saptagiri's forecourt (giriLayout.js)
  const giriRoad = data.roads.find((r) => r.id === 'way/1187549179');
  if (giriRoad && giriRoad.points.length === 3) giriRoad.points = serviceRoad(giriRoad.points).map(([x, z]) => [round2(x), round2(z)]);
  // RnI Park (rniLayout.js, rni.js; owner's photo): its own walls, bands and roof (built
  // through styledHostels.js like the own-design hostels, but keeps its academic colour), the
  // paved court and its planters on the maps.
  const rni = data.buildings.find((b) => b.id === RNI.id);
  if (rni) {
    rni.styled = { style: 'rni', key: 'rni' };
    rni.height = RNI.top;
    rniMapShapes(rni.polygon).forEach((sh, n) => {
      data.grounds.push({ id: `custom/rni-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  // Bharti School (bhartiLayout.js, bharti.js; owner's photos): its own sandstone walls with
  // ribbon windows, built through styledHostels.js like RnI Park (keeps its academic colour);
  // the drive (OSM way/1097550750) reshaped to pass under the entrance porch; the lawns, beds
  // and the paved porch and ramp on the maps.
  const bharti = data.buildings.find((b) => b.id === BHARTI.id);
  if (bharti) {
    bharti.styled = { style: 'bharti', key: 'bharti' };
    bharti.height = BHARTI.top;
    const drive = data.roads.find((r) => r.id === 'way/1097550750');
    if (drive) drive.points = bhartiDrive(bharti.polygon).map(([x, z]) => [round2(x), round2(z)]);
    bhartiMapShapes(bharti.polygon).forEach((sh, n) => {
      data.grounds.push({ id: `custom/bharti-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  // IITD Hospital (hospitalLayout.js, hospital.js; owner's photos): its own red walls under a
  // peach fascia, built through styledHostels.js like Bharti (keeps its colour); OSM's 0.8 m slot
  // in its front dropped; the round lawn in the drop-off loop out to the road; the paving on
  // the maps. The pharmacy block on its front gets the same look. Apollo Pharmacy: OSM's
  // 2.6 m x 2.2 m box made shop-sized (4.5 m x 3.7 m), with the photo's shop front.
  const hosp = data.buildings.find((b) => b.id === HOSPITAL.id);
  if (hosp) {
    hosp.polygon = hospitalPolygon(hosp.polygon);
    hosp.styled = { style: 'hospital', key: 'hospital' };
    hosp.height = HOSPITAL.top;
    hospitalMapShapes(hosp.polygon).forEach((sh, n) => {
      data.grounds.push({ id: `custom/hospital-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
    const lawn = data.grounds.find((g) => g.id === 'way/1097565524');
    if (lawn) lawn.polygon = hospitalIsland().map(([x, z]) => [round2(x), round2(z)]);
    const loop = data.roads.find((r) => r.id === 'way/1097550745');
    if (loop) loop.points = hospitalLoop().map(([x, z]) => [round2(x), round2(z)]);
  }
  const annex = data.buildings.find((b) => b.id === ANNEX.id);
  if (annex) {
    annex.styled = { style: 'hospital', key: 'annex' };
    annex.height = ANNEX.top;
  }
  const apollo = data.buildings.find((b) => b.id === APOLLO.id);
  if (apollo) {
    apollo.polygon = apolloPolygon().map(([x, z]) => [round2(x), round2(z)]);
    apollo.styled = { style: 'hospital', key: 'apollo' };
    apollo.height = APOLLO.top;
  }
  // Rajdhani (rajdhaniLayout.js, rajdhani.js; owner's photo): an open food court under a flat
  // roof, built through styledHostels.js (keeps its food colour). Walk-in: rajdhani.js gives the
  // columns, railing, tables and kitchen as colliders instead of the outline. Pavers on the maps.
  const raj = data.buildings.find((b) => b.id === RAJ.id);
  if (raj) {
    raj.styled = { style: 'rajdhani', key: 'rajdhani' };
    raj.noCollide = true;
    rajdhaniMapShapes().forEach((sh, n) => {
      data.grounds.push({ id: `custom/rajdhani-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  // Student Activity Centre (sacLayout.js, sac.js; owner's photo): the main block, the hall
  // south of it and the block joined to its west end, built through styledHostels.js (they keep
  // their academic colour). The hall's north side is moved onto the main block's south wall
  // (OSM leaves a 1 m slot). The paving on the maps.
  const sacMain = data.buildings.find((b) => b.id === SAC.main);
  const sacHall = data.buildings.find((b) => b.id === SAC.hall);
  const sacWest = data.buildings.find((b) => b.id === SAC.west);
  if (sacMain && sacHall && sacWest) {
    const fixed = sacPolygons(sacMain.polygon, sacHall.polygon);
    sacMain.polygon = fixed.main;
    sacHall.polygon = fixed.hall;
    sacMain.styled = { style: 'sac', key: 'main' };
    sacMain.height = SAC_BLOCK.top;
    sacHall.styled = { style: 'sac', key: 'hall' };
    sacHall.height = SAC_HALL.top;
    sacWest.styled = { style: 'sac', key: 'west' };
    sacWest.height = SAC_BLOCK.top;
    sacMapShapes(sacMain.polygon, sacHall.polygon).forEach((sh, n) => {
      data.grounds.push({ id: `custom/sac-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon });
    });
  }
  // Department of Management Studies (dmsLayout.js, dms.js; owner's photo `images (36).jpeg`):
  // OSM's "Vishwakarma Bhawan" (way/351840835); the owner calls it the MBA building and asked for
  // the name "Department of Management Studies" everywhere (12 Dec 2026). Its own cream stone
  // walls, built through styledHostels.js (keeps its academic colour), the photo's front on the
  // west face towards Gate 4 (owner's choice). The open porch under the drum is cut out of the
  // outline; dms.js gives the walls as blockers. Forecourt, path and planters on the maps.
  const dmsB = data.buildings.find((b) => b.id === DMS.id);
  if (dmsB) {
    dmsB.name = DMS.name;
    dmsB.polygon = dmsPolygon().map(([x, z]) => [round2(x), round2(z)]);
    dmsB.height = DMS_HEIGHT;
    dmsB.noCollide = true;
    dmsB.styled = { style: 'dms', key: 'dms' };
    dmsMapShapes().forEach((sh, n) => {
      data.grounds.push({ id: `custom/dms-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
    });
  }
  // The SAC's swimming pool (poolLayout.js, pool.js; OSM way/358768496, not in campus.json):
  // the deck and the path on the maps, then the water (drawn in 3D by pool.js, so `sport3d`).
  poolMapShapes().forEach((sh, n) => {
    data.grounds.push({ id: `custom/pool-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
  });
  data.grounds.push({ id: POOL.id, name: null, type: 'water', polygon: POOL.water, sport3d: true });
  // The open-air theatre by the SAC (oatLayout.js, oat.js; OSM way/1385723579, not in
  // campus.json): the stage building as a building with its own design, the seats, orchestra,
  // stair and paths on the maps.
  data.buildings.push({
    id: OAT.stageId,
    name: 'Open Air Theatre (OAT)',
    kind: 'academic',
    tags: { building: 'yes', amenity: 'theatre' },
    height: OAT.house.high + 0.5,
    polygon: oatHouse().map(([x, z]) => [round2(x), round2(z)]),
    styled: { style: 'oat', key: 'stage' },
  });
  oatMapShapes().forEach((sh, n) => {
    data.grounds.push({ id: sh.id || `custom/oat-${sh.type}-${n + 1}`, name: null, type: sh.type, polygon: sh.polygon.map(([x, z]) => [round2(x), round2(z)]) });
  });
  // Himadri was moved onto the service road between it and Sahyadri (MOVED_BUILDINGS): end
  // that road north of Himadri, hide the stub into its south wing (which now has the
  // entrance porch), and start West Avenue's west half and North Ave a little further east,
  // clear of the porch.
  const roadById = (id) => data.roads.find((r) => r.id === id);
  const northRoad = roadById('way/423820920');
  if (northRoad) northRoad.points = [[470.13, -28.0], ...northRoad.points.filter((p) => p[1] < -28)];
  const stub = roadById('way/543283380');
  if (stub) stub.hidden = true;
  for (const id of ['way/518509855', 'way/523568267']) {
    const r = roadById(id);
    if (r) r.points = r.points.map((p) => (Math.hypot(p[0] - 472.7, p[1] - 12) < 0.5 ? [481.5, 14.8] : p));
  }

  for (const p of PASSAGES) {
    const i = data.buildings.findIndex((b) => b.id === p.building);
    if (i === -1) continue;
    data.buildings.splice(i, 1, ...splitForPassage(data.buildings[i], p));
  }

  // Rooms and lanes inside buildings (after the passages, so the pieces next to the
  // Wind Tunnel are cut too; roof pieces are left alone).
  data.interiors = [];
  data.rooms = [];
  data.signs = [];
  for (const it of INTERIORS) {
    const fr = frameOf(it.from, it.to);
    if (it.splitAtCourt) {
      for (const b of data.buildings.filter((x) => it.buildings.includes(x.id) && x.holes?.length)) {
        // Round lawn in the middle of the courtyard (maps; lhc.js draws it in 3D)
        const h = b.holes[0];
        const cx = h.reduce((t, p) => t + p[0], 0) / h.length, cz = h.reduce((t, p) => t + p[1], 0) / h.length;
        const r = 0.55 * (h.reduce((t, p) => t + Math.hypot(p[0] - cx, p[1] - cz), 0) / h.length);
        const polygon = Array.from({ length: 32 }, (_, k) => [round2(cx + r * Math.cos((k / 32) * Math.PI * 2)), round2(cz + r * Math.sin((k / 32) * Math.PI * 2))]);
        data.grounds.push({ id: `custom/court-lawn-${b.id}`, name: null, type: 'grass', polygon });
      }
      data.buildings = data.buildings.flatMap((b) => (it.buildings.includes(b.id) && b.holes?.length ? splitAtCourt(b, fr) : [b]));
    }
    data.buildings = data.buildings.flatMap((b) =>
      it.buildings.includes(b.id) && !b.minHeight ? carve(b, fr, it.voids, it.name) : [b]
    );
    const rect = (v) => [[v.a[0], v.s[0]], [v.a[1], v.s[0]], [v.a[1], v.s[1]], [v.a[0], v.s[1]]].map(fr.toWorld);
    for (const v of it.voids) {
      if (v.room) data.rooms.push({ ...v.room, height: v.height, polygon: rect(v) });
      if (v.sign) {
        const sign = exitSign(data.buildings.filter((b) => it.buildings.includes(b.id)), fr, v);
        if (sign) data.signs.push(sign);
      }
    }
    for (const r of it.rooms || []) data.rooms.push({ ...r.room, height: r.height, polygon: rect(r) });
    (it.paths || []).forEach((pts, i) =>
      data.roads.push({ id: `custom/inside-path-${i + 1}`, name: null, type: 'footway', points: pts.map(fr.toWorld) })
    );
    data.interiors.push({ ...it, theta: Math.atan2(-fr.uz, fr.ux) });
  }

  // The way up to Dogra Hall (dograLayout.js): shapes and names for the maps, and the OSM
  // footpath from the library now ends at the ramp tower's entrance, not in the wall.
  const lay = routeLayout();
  data.walkways = walkwayShapes(lay);
  const fp = data.roads.find((r) => r.id === 'way/1097564978');
  if (fp) fp.points = [lay.entrance, fp.points[fp.points.length - 1]];

  // Gates on the boundary wall
  data.gateways = data.boundary ? GATES.map((g) => placeGate(g, data.boundary.polygon)) : [];

  // Corridors: every building (piece) on the way gets the same cut as a passage.
  for (const c of CORRIDORS) {
    const cut = { ...c, openings: [0] };
    const next = [];
    for (const b of data.buildings) {
      if (!b.minHeight && touchesCorridor(b, c)) next.push(...splitForPassage(b, { ...cut, name: c.name }));
      else next.push(b);
    }
    data.buildings = next;
  }

  applySports(data);
}

// Sports grounds (groundsLayout.js; 3D in sportsGrounds.js): the grounds get the outline of
// their fence, the surfaces inside them (track, courts, sand, the cricket square) are added
// as unnamed grounds for the maps, and data.fences holds the fence lines. Grounds marked
// sport3d are drawn by sportsGrounds.js instead of campus.js, and get no painted name (the
// boards over their gates carry it).
function applySports(data) {
  const L = sportsLayout(data);
  data.sports = L;
  const byId = (id) => data.grounds.find((g) => g.id === id);
  const set = (id, polygon) => {
    const g = byId(id);
    if (g && polygon) g.polygon = polygon.map(([x, z]) => [round2(x), round2(z)]);
    if (g) g.sport3d = true;
    return g;
  };
  set(CRICKET.id, L.cricket?.ground);
  set(FOOTBALL.id, L.football?.ground);
  set(ATHLETIC.id, L.athletic?.ground);
  set(ATHLETIC.hockeyId, L.athletic?.hockeyGround);
  set('custom/volleyball-ground', L.volleyball?.ground);
  // Lawn Tennis Ground: round both fenced groups of courts (the eighth court included)
  set('custom/lawn-tennis-ground', tennisOutline(L));
  // Basketball: the OSM pads become one ground per fenced pad (named), or stay (Jwalamukhi)
  const drop = new Set(['way/358699047']);
  for (const b of L.basketball || []) {
    if (b.name) {
      b.from.forEach((id) => drop.add(id));
      data.grounds.push({ id: b.id, name: b.name, type: 'pitch', polygon: b.ground.map(([x, z]) => [round2(x), round2(z)]), sport3d: true });
    } else set(b.id, null);
  }
  data.grounds = data.grounds.filter((g) => !drop.has(g.id));
  // Drawing order on the maps: the sports grounds after the others, the Athletic Ground
  // before the hockey field on it, then the surfaces.
  const order = (g) => (!g.sport3d ? 0 : g.id === ATHLETIC.id ? 1 : 2);
  data.grounds.sort((a, b) => order(a) - order(b));
  sportsShapes(L).forEach((sh, i) => data.grounds.push({ id: `custom/sport-surface-${i + 1}`, name: null, sport3d: true, ...sh }));
  data.fences = allFences(L).map((f) => ({ runs: f.runs, style: f.style }));
}
