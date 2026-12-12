// Small shops built the simple way of the AMUL / Nescafe / Shiru kiosks by Central Library
// (owner, twenty-first session: "Amul, Nescafe, Shiru Cafe jaise ... us tarah se bana do"):
// one storey, light walls, a coloured band with the name board on top, a serving window
// with a counter, a rolled-up shutter and an awning (details in shopKiosks.js).
// - Mother Dairy: both OSM shops of that name (blue band, white letters, as in the owner's
//   photo `images (28).jpeg`).
// - SCOOPS: the three OSM shops near Central Library that overrides.js joins into one.
// Pure geometry, no three.js: overrides.js uses it for the body (a rectangle replacing the
// OSM outline), shopKiosks.js for the details.
//
// front = the two corners of the face with the window and the board (taken from the OSM
// outline, the face towards the nearest road or path); depth = how far the shop goes back.
// TODO (owner to verify): which face is the front, the SCOOPS colours, the sizes.

import { KIOSK } from './dograLayout.js';

export const SHOP_KIOSKS = [
  {
    // OSM way/1097553105, by Vaishali Apartments Road / JC Bose Marg (west side of campus)
    id: 'way/1097553105',
    name: 'Mother Dairy',
    board: 'MOTHER DAIRY',
    front: [[-994.83, -80.6], [-990.01, -77.97]],
    depth: 3.2,
    colors: { bg: '#1f5fb8', fg: '#ffffff', border: '#ffffff' },
  },
  {
    // OSM way/1097553106, on Central Avenue (east side of campus)
    id: 'way/1097553106',
    name: 'Mother Dairy',
    board: 'MOTHER DAIRY',
    front: [[741.03, 233.87], [730.32, 229.96]],
    depth: 9.3,
    colors: { bg: '#1f5fb8', fg: '#ffffff', border: '#ffffff' },
  },
  {
    // custom/scoops (overrides.js MERGED_BUILDINGS): the face towards the open area on its
    // north side, where its jump spot is. Colours are a guess (TODO owner).
    id: 'custom/scoops',
    name: 'SCOOPS',
    board: 'SCOOPS',
    front: [[-85.01, -41.98], [-72.4, -46.67]],
    depth: 6.8,
    colors: { bg: '#c2185b', fg: '#ffffff', border: '#f8e1ea' },
  },
];

// The shop's frame: u = along the front, n = out of the front (away from the middle of the
// outline, i.e. the road side). The front corners are swapped when needed so that
// (u, up, n) is never mirrored. The body rectangle gives the same answer as the OSM outline.
export function shopFrameFrom(k, outline) {
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length;
  const cz = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  let [a, b] = k.front;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
  let nx = -uz, nz = ux;
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
  if (ux * nz - nx * uz < 0) { [a, b] = [b, a]; ux = -ux; uz = -uz; }
  return { a, b, len, ux, uz, nx, nz };
}

const r2 = ([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100];

// The body (a rectangle): front corners, then the back corners `depth` behind them.
export function shopPolygon(f, depth) {
  const back = (p) => [p[0] - f.nx * depth, p[1] - f.nz * depth];
  return [f.a, f.b, back(f.b), back(f.a)].map(r2);
}

export const SHOP_HEIGHT = KIOSK.height;
