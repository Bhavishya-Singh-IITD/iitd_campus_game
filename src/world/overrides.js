// Manual changes on top of the OSM data (campus.json).
// Kept separate so re-running `npm run fetch-osm` never wipes them.
// Keys are building IDs, as shown by the click-to-inspect card.

// Building heights in meters.
export const HEIGHT_OVERRIDES = {
  'way/44408525': 20, // Main Building
};

// Sky bridges between two buildings. By default the bridge runs between the
// closest points of the two buildings; fromPoint / toPoint ([x, z] in meters)
// pin the exact ends instead. floor = height of the bridge floor above ground (m).
export const BRIDGES = [
  // Central Library (edge behind HPMC) <-> unnamed building to its east
  {
    from: 'way/272259457',
    to: 'way/1097564977',
    fromPoint: [-96.88, 30.0],
    toPoint: [-79.5, 23.66],
    floor: 3.5,
    height: 3,
    width: 3.5,
  },
];

export function applyOverrides(data) {
  for (const b of data.buildings) {
    const h = HEIGHT_OVERRIDES[b.id];
    if (h != null) b.height = h;
  }
}
