// Realistic walls and roofs for the buildings marked in overrides.js FACADES, made to
// look like the owner's photos of Main Building (10 Dec). Textures are drawn on
// canvases (no image files) and laid in world metres, so they never stretch.
// - 'slab': the tall Main Building. Long faces: on every floor a band of windows with AC
//   units between concrete columns (every 4 fins), concrete below it; thin fins stand in
//   front (3D, see mainBuilding.js); a tall glass ground floor. Short end faces: plain
//   concrete with a column of windows in the middle.
// - 'stone': the low front block (OSM "Admin Building"): pink-beige sandstone blocks,
//   a long band of windows on the upper floor and a low band on the ground floor.
// Walls on a building's original outline get its facade; walls cut inside it (Wind
// Tunnel, lanes, rooms) get plain concrete; roofs a roof texture; the undersides over
// passages a light ceiling.
// Sizes come from the photos, not from measurements (TODO: owner to verify).
//
// Data axes: x = east (m), z = south (m).

import * as THREE from 'three';

// ---------- Layout (m) ----------
const GROUND = 5; // tall ground floor (same height as the Wind Tunnel)
const FLOOR = 3.4; // floor to floor
const FLOORS = 9; // floors above the ground floor
const ROOF = GROUND + FLOOR * FLOORS; // 35.6 m
const SLAB_TOP = ROOF + 1; // 36.6 m, top of the parapet = Main Building's height (overrides.js)
const BAY = 1.05; // fin to fin (the fins stand half a bay off the column lines)
const COLS = 4; // a concrete column every 4 bays, between two fins
const SLAB_TILE = 32 * BAY; // m of long face in one texture copy
const END_TILE = 24; // m of end face in one texture copy (centred on each end)
const STONE_TOP = 11.5; // front block's height (overrides.js)
const STONE_TILE = 24; // m of sandstone wall in one texture copy
const STONE_H = 12; // m of height in the sandstone texture
export const LAYOUT = { GROUND, FLOOR, FLOORS, ROOF, SLAB_TOP, BAY, COLS, STONE_TOP };

export const CONCRETE = '#d9cfbd'; // light beige-grey concrete of the slab (photos): fins
const WALL = '#cbc0ab'; // the same concrete on the wall behind the fins, a little in shade

// Size in metres of one texture copy [along, up] for each material (flat ones: [x, z]).
const TILES = {
  slab: [SLAB_TILE, SLAB_TOP],
  end: [END_TILE, SLAB_TOP],
  stone: [STONE_TILE, STONE_H],
  inner: [4, 4],
  plain: [4, 4],
  ceiling: [4, 4],
  hedge: [2.5, 1.2],
  flowers: [2.5, 1.2],
  roof: [8, 8],
  penthouse: [12, 6.6],
};
const tileOf = (key) => TILES[key] || [4, 4];
// Lecture Hall Complex (lhc.js has its details). TODO (owner to verify): heights read off photos.
const LHC_TOP = 17.5; // OSM: 5 levels
const LHC_TILE = 16; // m of wall in one texture copy (4 bays of 4 m)
const LHC_PLINTH = 0.9; // floors inside are this high (steps at the front)
const LHC_FLOORS = [5.2, 9.0, 12.8]; // floor levels above the ground floor
export const LHC = { TOP: LHC_TOP, PLINTH: LHC_PLINTH, FLOORS: LHC_FLOORS };
TILES.lhc = [LHC_TILE, LHC_TOP];
TILES.lhcCourt = [12, LHC_TOP];

// ---------- Small helpers ----------
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const rgb = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d') };
}

export function toTexture(c, repeatV = false) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = repeatV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Soft dark and light patches, drawn three times across so the texture repeats without a seam.
export function patches(g, rand, W, H, n, rMin, rMax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = rMin + rand() * (rMax - rMin);
    const dark = rand() < 0.6;
    const a = alpha * (0.4 + rand() * 0.6);
    for (const ox of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      gr.addColorStop(0, dark ? `rgba(70,52,35,${a})` : `rgba(255,250,240,${a * 0.7})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox - r, y - r, r * 2, r * 2);
    }
  }
}

// Fine grain: tiny light and dark specks.
export function grain(g, rand, W, H, n, a = 0.08) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${a * rand()})` : `rgba(255,255,255,${a * rand()})`;
    g.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 2, 2);
  }
}

const CURTAINS = ['#e9e4d8', '#ded8cb', '#cdd9e2', '#e6d6b8', '#d7dde6', '#efe9dc', '#c9c3b5'];

// One window (x, y, w, h in px): dark frame; glass with the sky in it, curtains, blinds,
// or dark; a mullion and a transom.
export function pane(g, rand, x, y, w, h, frame = '#3b3a36', curtains = CURTAINS) {
  g.fillStyle = frame;
  g.fillRect(x, y, w, h);
  const f = Math.max(2, Math.round(Math.min(w, h) * 0.06));
  const ix = x + f, iy = y + f, iw = w - 2 * f, ih = h - 2 * f;
  const r = rand();
  if (r < 0.42) {
    const k = 0.75 + rand() * 0.5;
    const gr = g.createLinearGradient(0, iy, 0, iy + ih);
    gr.addColorStop(0, rgb(100 * k, 118 * k, 132 * k));
    gr.addColorStop(1, rgb(32 * k, 40 * k, 47 * k));
    g.fillStyle = gr;
    g.fillRect(ix, iy, iw, ih);
  } else if (r < 0.72) {
    g.fillStyle = pick(rand, curtains);
    g.fillRect(ix, iy, iw, ih);
    g.fillStyle = 'rgba(0,0,0,0.07)'; // folds
    for (let k = ix + 3; k < ix + iw - 2; k += 5 + rand() * 4) g.fillRect(k, iy, 2, ih);
  } else if (r < 0.85) {
    g.fillStyle = '#cfcdc6'; // blinds
    g.fillRect(ix, iy, iw, ih);
    g.fillStyle = 'rgba(0,0,0,0.13)';
    for (let k = iy + 2; k < iy + ih; k += 4) g.fillRect(ix, k, iw, 1);
  } else {
    g.fillStyle = '#171b1e';
    g.fillRect(ix, iy, iw, ih);
  }
  g.fillStyle = frame;
  g.fillRect(ix + iw / 2 - f / 2, iy, f, ih);
  g.fillRect(ix, iy + ih * 0.3, iw, Math.max(1, f * 0.8));
}

// Split AC outdoor unit standing on a sill: w x h px, centred at cx, bottom edge at y.
function acUnit(g, rand, cx, y, w, h) {
  const x = cx - w / 2;
  g.fillStyle = 'rgba(30,25,20,0.25)';
  g.fillRect(x + w * 0.06, y, w, h * 0.22); // shadow on the wall below
  g.fillStyle = pick(rand, ['#efeee9', '#e6e4dd', '#f4f3ee', '#dcd9cf', '#ebe8de']);
  g.fillRect(x, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(x, y - h * 0.12, w, h * 0.12);
  const r = Math.min(w, h) * 0.34, fx = x + w * 0.38, fy = y - h / 2;
  g.fillStyle = '#4d5154';
  g.beginPath();
  g.arc(fx, fy, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(220,220,215,0.8)';
  g.lineWidth = Math.max(1, r * 0.12);
  g.beginPath();
  g.arc(fx, fy, r * 0.6, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x + w * 0.74, y - h * 0.8, w * 0.16, h * 0.6); // side vents
}

// Window AC unit in the lower part of a window: beige box with louvres.
function windowAC(g, rand, cx, y, w, h) {
  const x = cx - w / 2;
  g.fillStyle = pick(rand, ['#e2dccd', '#d8d1c0', '#ece7da']);
  g.fillRect(x, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let k = y - h + h * 0.18; k < y - h * 0.1; k += Math.max(2, h * 0.11)) g.fillRect(x + w * 0.08, k, w * 0.84, Math.max(1, h * 0.04));
}

// Drawing in metres: x across the copy, y up from the ground.
export function painter(g, W, H, tileW, tileH) {
  const sx = W / tileW, sy = H / tileH;
  const X = (m) => m * sx;
  const Y = (m) => (tileH - m) * sy; // canvas top = top of the texture
  return {
    sx, sy, X, Y,
    band: (y0, y1, color) => {
      g.fillStyle = color;
      g.fillRect(0, Y(y1), W, Y(y0) - Y(y1));
    },
    box: (x0, x1, y0, y1, color) => {
      g.fillStyle = color;
      g.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1));
    },
  };
}

// ---------- Textures ----------
// Dirt streak running down from a sill at x (m), y (m).
function streak(g, X, Y, sy, rand, x, y, a = 0.16) {
  const len = (0.4 + rand() * 1.3) * sy;
  const st = g.createLinearGradient(0, Y(y), 0, Y(y) + len);
  st.addColorStop(0, `rgba(70,55,40,${a})`);
  st.addColorStop(1, 'rgba(70,55,40,0)');
  g.fillStyle = st;
  g.fillRect(X(x), Y(y), 2 + rand() * 5, len);
}

// Long faces of the slab, as in the owner's photos: on each floor a band of windows
// (3 or 4 panes of different widths, curtains, AC units on the sill) between concrete
// columns every 4 bays, concrete below it. The 3D fins stand half a bay off the column
// lines (mainBuilding.js); this texture only has their soft shade.
function slabTexture() {
  const W = 2048, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(101);
  const { sx, sy, X, Y, band, box } = painter(g, W, H, SLAB_TILE, SLAB_TOP);
  const GROUPS = 32 / COLS; // window groups in one copy
  const colX = (j) => j * COLS * BAY; // column lines (0 and SLAB_TILE both drawn: no seam)

  g.fillStyle = WALL;
  g.fillRect(0, 0, W, H);
  for (let f = 0; f < FLOORS; f++) {
    const y0 = GROUND + f * FLOOR;
    band(y0, y0 + FLOOR, `rgba(${rand() < 0.5 ? '255,250,240' : '80,60,40'},${0.02 + rand() * 0.03})`);
  }
  patches(g, rand, W, H, 70, 30, 160, 0.09);

  // Ground floor: tinted glass with mullions, set back behind the columns
  const gr = g.createLinearGradient(0, Y(4.4), 0, Y(0.2));
  gr.addColorStop(0, '#61717c');
  gr.addColorStop(0.5, '#3a4750');
  gr.addColorStop(1, '#222a30');
  g.fillStyle = gr;
  g.fillRect(0, Y(4.4), W, Y(0.2) - Y(4.4));
  for (let i = 0; i < 60; i++) {
    const x = rand() * SLAB_TILE, w = 0.4 + rand() * 1.6, h = 0.6 + rand() * 1.8;
    box(x, x + w, 0.2, 0.2 + h, `rgba(${rand() < 0.5 ? '200,200,190' : '20,20,20'},${0.08 + rand() * 0.12})`);
  }
  for (let k = 0; k <= 64; k++) box((k * BAY) / 2 - 0.03, (k * BAY) / 2 + 0.03, 0.2, 4.4, '#2b2f33');
  box(0, SLAB_TILE, 2.95, 3.02, '#2b2f33');
  for (let j = 0; j <= GROUPS; j++) {
    box(colX(j) - 0.32, colX(j) + 0.32, 0, GROUND, '#d4cab6');
    box(colX(j) + 0.26, colX(j) + 0.32, 0, 4.4, 'rgba(0,0,0,0.15)');
  }
  band(4.4, GROUND, '#d3c9b5');
  band(4.33, 4.4, 'rgba(0,0,0,0.35)');
  band(0, 0.2, '#8e8571');

  // Floors 1 to 9
  for (let f = 0; f < FLOORS; f++) {
    const y0 = GROUND + f * FLOOR;
    const w0 = y0 + 1.75, w1 = y0 + 3.3; // window band
    band(y0, y0 + 0.12, 'rgba(70,55,40,0.12)'); // floor slab edge
    band(w0, w1, '#34322e');
    for (let j = 0; j < GROUPS; j++) {
      const l = colX(j) + 0.24, r = colX(j + 1) - 0.24;
      const n = rand() < 0.5 ? 3 : 4;
      const cuts = [0];
      for (let i = 1; i < n; i++) cuts.push(i / n + (rand() - 0.5) * 0.1);
      cuts.push(1);
      for (let i = 0; i < n; i++) {
        const a = l + (r - l) * cuts[i], b = l + (r - l) * cuts[i + 1];
        pane(g, rand, X(a), Y(w1), X(b) - X(a), Y(w0) - Y(w1));
        const ac = rand();
        if (ac < 0.26) acUnit(g, rand, X((a + b) / 2 + (rand() - 0.5) * 0.25), Y(w0 + 0.02), 0.76 * sx, 0.52 * sy);
        else if (ac < 0.32) windowAC(g, rand, X((a + b) / 2), Y(w0 + 0.1), 0.6 * sx, 0.45 * sy);
      }
    }
    band(w1 - 0.08, w1, 'rgba(0,0,0,0.3)'); // shade under the floor above
    band(w0 - 0.13, w0, '#ddd4c2'); // sill ledge
    band(w0 - 0.2, w0 - 0.13, 'rgba(60,45,30,0.25)');
    for (let i = 0; i < 16; i++) streak(g, X, Y, sy, rand, rand() * SLAB_TILE, w0 - 0.2);
    // Columns
    for (let j = 0; j <= GROUPS; j++) {
      const x = colX(j);
      box(x - 0.24, x + 0.24, y0, y0 + FLOOR, '#d0c6b1');
      box(x + 0.19, x + 0.24, y0, y0 + FLOOR, 'rgba(0,0,0,0.14)');
      box(x - 0.24, x - 0.2, y0, y0 + FLOOR, 'rgba(255,255,255,0.12)');
    }
  }

  // Parapet
  band(ROOF - 0.1, ROOF, 'rgba(60,45,30,0.15)');
  band(SLAB_TOP - 0.15, SLAB_TOP, '#e2d9c6');

  // Soft shade beside every fin (at the half-bay lines)
  for (let k = 0; k < 32; k++) {
    const x = X((k + 0.5) * BAY), w = 0.3 * sx;
    for (const dir of [-1, 1]) {
      const sh = g.createLinearGradient(x, 0, x + dir * w, 0);
      sh.addColorStop(0, 'rgba(40,30,20,0.2)');
      sh.addColorStop(1, 'rgba(40,30,20,0)');
      g.fillStyle = sh;
      g.fillRect(Math.min(x, x + dir * w), Y(ROOF), w, Y(GROUND) - Y(ROOF));
    }
  }
  grain(g, rand, W, H, 40000, 0.07);
  return toTexture(c);
}

// Short end faces of the slab: plain concrete with a column of paired windows in the
// middle (photo from BT Lawn) and a glass door below. One copy spans the whole end
// (centred on it, see wall()).
function endTexture() {
  const W = 1024, H = 2048;
  const { c, g } = makeCanvas(W, H);
  const rand = random(303);
  const { sx, sy, X, Y, band, box } = painter(g, W, H, END_TILE, SLAB_TOP);
  const M = END_TILE / 2;
  g.fillStyle = CONCRETE;
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 40, 30, 140, 0.11);
  band(0, 0.2, '#8e8571');
  // Glass door in the middle of the ground floor
  box(M - 1.5, M + 1.5, 0.2, 3.4, '#2b2f33');
  const gr = g.createLinearGradient(0, Y(3.3), 0, Y(0.3));
  gr.addColorStop(0, '#5c6b75');
  gr.addColorStop(1, '#222a30');
  g.fillStyle = gr;
  g.fillRect(X(M - 1.4), Y(3.3), X(2.8), Y(0.3) - Y(3.3));
  box(M - 0.03, M + 0.03, 0.3, 3.3, '#2b2f33');
  band(4.4, GROUND, '#d3c9b5');
  band(4.33, 4.4, 'rgba(0,0,0,0.3)');
  for (let f = 0; f < FLOORS; f++) {
    const y0 = GROUND + f * FLOOR;
    band(y0, y0 + 0.14, 'rgba(70,55,40,0.12)');
    box(M - 1.3, M + 1.3, y0 + 1.68, y0 + 1.76, 'rgba(60,45,30,0.22)');
    box(M - 1.3, M + 1.3, y0 + 1.76, y0 + 1.86, '#e2d9c6');
    for (const x0 of [M - 1.2, M + 0.05]) {
      pane(g, rand, X(x0), Y(y0 + 3.2), X(1.15), Y(y0 + 1.86) - Y(y0 + 3.2));
      if (rand() < 0.3) acUnit(g, rand, X(x0 + 0.58), Y(y0 + 1.86), 0.74 * sx, 0.5 * sy);
      streak(g, X, Y, sy, rand, x0 + rand() * 1.1, y0 + 1.68, 0.18);
    }
  }
  band(ROOF - 0.1, ROOF, 'rgba(60,45,30,0.15)');
  band(SLAB_TOP - 0.15, SLAB_TOP, '#e2d9c6');
  grain(g, rand, W, H, 16000, 0.07);
  return toTexture(c);
}

// Front block: pink-beige sandstone blocks in courses, a long band of windows with AC
// units on the upper floor, a low band of small windows on the ground floor.
const STONE_TONES = ['#d8ae8c', '#cfa07c', '#e0bb9a', '#d4a68a', '#c99a76', '#dcb594', '#e3c1a2', '#d1a385', '#d9b08f', '#cb9773'];
const STONE_CURTAINS = ['#e8e8e4', '#3f6fb0', '#dcdcd6', '#5d86c2', '#e9e4d8', '#cdd9e2'];

function stoneTexture() {
  const W = 2048, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(202);
  const { sx, sy, X, Y, band, box } = painter(g, W, H, STONE_TILE, STONE_H);
  g.fillStyle = '#d6ad8d';
  g.fillRect(0, 0, W, H);

  // Blocks: in each course the widths add up to the copy's width, so it repeats cleanly.
  const course = 0.6;
  for (let y = 0.3; y < STONE_TOP; y += course) {
    const widths = [];
    let sum = 0;
    while (sum < STONE_TILE) {
      const w = 0.85 + rand() * 0.75;
      widths.push(w);
      sum += w;
    }
    const k = STONE_TILE / sum;
    let x = rand() * 1.2;
    for (const w0 of widths) {
      const w = w0 * k;
      const tone = pick(rand, STONE_TONES);
      const lift = (rand() - 0.5) * 0.1;
      const stain = rand() < 0.3 ? { fx: rand(), fy: rand(), r: 0.25 + rand() * 0.5, a: 0.08 + rand() * 0.14 } : null;
      for (const ox of [0, -STONE_TILE]) {
        const bx = X(x + ox), by = Y(y + course), bw = X(w), bh = course * sy;
        g.fillStyle = tone;
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = lift > 0 ? `rgba(255,245,235,${lift})` : `rgba(70,40,25,${-lift})`;
        g.fillRect(bx, by, bw, bh);
        if (stain) {
          g.save();
          g.beginPath();
          g.rect(bx, by, bw, bh);
          g.clip();
          const cx = bx + stain.fx * bw, cy = by + stain.fy * bh, r = stain.r * sx;
          const sg = g.createRadialGradient(cx, cy, 0, cx, cy, r);
          sg.addColorStop(0, `rgba(110,70,45,${stain.a})`);
          sg.addColorStop(1, 'rgba(110,70,45,0)');
          g.fillStyle = sg;
          g.fillRect(cx - r, cy - r, r * 2, r * 2);
          g.restore();
        }
        g.fillStyle = 'rgba(240,226,212,0.75)'; // joints (light mortar)
        g.fillRect(bx, by, 2, bh);
        g.fillRect(bx, by, bw, 2);
        g.fillStyle = 'rgba(90,60,40,0.12)';
        g.fillRect(bx + 2, by + 2, bw - 2, 1);
      }
      x += w;
    }
  }
  patches(g, rand, W, H, 30, 40, 160, 0.08);

  // Plinth
  band(0, 0.3, '#b98c70');
  band(0.3, 0.34, 'rgba(60,40,25,0.35)');

  // A band of windows from y0 to y1, a frame every `step` m; AC units on the sill.
  const ribbon = (y0, y1, step, acShare) => {
    band(y0 - 0.16, y0, '#e7cbb0'); // sill
    band(y0 - 0.24, y0 - 0.16, 'rgba(60,40,25,0.25)');
    band(y0, y1, '#252627');
    for (let x = 0; x < STONE_TILE - 0.01; x += step) {
      pane(g, rand, X(x + 0.04), Y(y1 - 0.04), X(step - 0.08), (y1 - y0 - 0.08) * sy, '#262626', STONE_CURTAINS);
      if (rand() < acShare) acUnit(g, rand, X(x + step / 2 + (rand() - 0.5) * 0.3), Y(y0 + 0.02), 0.75 * sx, 0.5 * sy);
    }
    band(y1, y1 + 0.07, 'rgba(50,35,20,0.35)'); // shade under the stone above
  };
  ribbon(2.3, 3.05, 1.2, 0);
  ribbon(7.5, 9.1, 1.2, 0.3);

  // Coping at the top
  band(STONE_TOP - 0.26, STONE_TOP - 0.2, 'rgba(60,40,25,0.3)');
  band(STONE_TOP - 0.2, STONE_H, '#e9cfb6');
  grain(g, rand, W, H, 30000, 0.06);
  return toTexture(c);
}

// Central Library (owner's photo from the bridge, 11 Dec): three floors of pink-beige
// sandstone (ground, first, second), on each floor a long band of windows with light
// frames, a dark recessed band under each floor slab, a parapet of sandstone blocks with a
// coping on top. Heights as in dograLayout.js LIBRARY (first floor at 7 m, second at
// 10.6 m, roof 14.2 m, parapet to 15.2 m). TODO (owner to verify): heights read off the photo.
const LIB_TILE = 24; // m of wall in one texture copy
const LIB_H = 16; // m of height in the texture
TILES.library = [LIB_TILE, LIB_H];
const LIB_TONES = ['#d9b296', '#d2a689', '#e0bda1', '#d6ab90', '#cda083', '#ddb89c', '#e4c4aa', '#d4a88c'];
const LIB_CURTAINS = ['#e8e8e4', '#dcdcd6', '#cdd9e2', '#e9e4d8', '#d6dde4', '#c9c3b5'];

function libraryTexture() {
  const W = 2048, H = 1365;
  const { c, g } = makeCanvas(W, H);
  const rand = random(909);
  const { sx, sy, X, Y, band } = painter(g, W, H, LIB_TILE, LIB_H);
  g.fillStyle = '#d8b094';
  g.fillRect(0, 0, W, H);
  // Sandstone blocks in courses (the widths in each course add up to the copy's width)
  const course = 0.6;
  for (let y = 0; y < LIB_H - 1e-3; y += course) {
    const widths = [];
    let sum = 0;
    while (sum < LIB_TILE) {
      const w = 0.9 + rand() * 0.8;
      widths.push(w);
      sum += w;
    }
    const k = LIB_TILE / sum;
    let x = rand() * 1.2;
    for (const w0 of widths) {
      const w = w0 * k;
      const tone = pick(rand, LIB_TONES);
      const lift = (rand() - 0.5) * 0.1;
      for (const ox of [0, -LIB_TILE]) {
        const bx = X(x + ox), by = Y(y + course), bw = X(w), bh = course * sy;
        g.fillStyle = tone;
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = lift > 0 ? `rgba(255,245,235,${lift})` : `rgba(70,40,25,${-lift})`;
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = 'rgba(240,226,212,0.7)'; // light mortar joints
        g.fillRect(bx, by, 2, bh);
        g.fillRect(bx, by, bw, 2);
      }
      x += w;
    }
  }
  patches(g, rand, W, H, 26, 40, 160, 0.07);

  // Plinth
  band(0, 0.35, '#b38a6f');
  band(0.35, 0.39, 'rgba(60,40,25,0.35)');
  // Dark recess under a floor slab (the photo's black bands), a light slab edge above it
  const recess = (y0, y1) => {
    band(y0, y1, '#2a2522');
    band(y0, y0 + 0.08, 'rgba(255,255,255,0.08)');
    band(y1, y1 + 0.12, '#e3c7ad');
    band(y1 + 0.12, y1 + 0.16, 'rgba(60,40,25,0.25)');
  };
  // A band of windows from y0 to y1, a light frame every `step` m, AC units on some sills
  const ribbon = (y0, y1, step, acShare) => {
    band(y0 - 0.14, y0, '#ecd5bd'); // sill
    band(y0 - 0.2, y0 - 0.14, 'rgba(60,40,25,0.25)');
    band(y0, y1, '#e9dccb'); // light frames
    for (let x = 0; x < LIB_TILE - 0.01; x += step) {
      pane(g, rand, X(x + 0.07), Y(y1 - 0.07), X(step - 0.14), (y1 - y0 - 0.14) * sy, '#3a3836', LIB_CURTAINS);
      if (rand() < acShare) acUnit(g, rand, X(x + step / 2 + (rand() - 0.5) * 0.3), Y(y0 + 0.02), 0.7 * sx, 0.48 * sy);
    }
    band(y1, y1 + 0.08, 'rgba(50,35,20,0.3)'); // shade under the stone above
  };
  ribbon(2.4, 4.4, 1.6, 0.15); // ground floor
  recess(6.25, 6.9);
  ribbon(7.85, 9.65, 1.6, 0); // first floor (the reading rooms)
  recess(9.85, 10.45);
  ribbon(11.3, 13.25, 1.6, 0.1); // second floor
  recess(13.55, 14.15);
  // Parapet coping
  band(15.2 - 0.26, 15.2 - 0.2, 'rgba(60,40,25,0.3)');
  band(15.2 - 0.2, LIB_H, '#ecd6c2');
  // Downpipes, two in each copy
  for (const x of [5.6, 17.6]) {
    g.fillStyle = 'rgba(60,55,50,0.5)';
    g.fillRect(X(x), Y(15), Math.max(3, X(0.1)), Y(0) - Y(15));
  }
  grain(g, rand, W, H, 30000, 0.06);
  return toTexture(c);
}

// Lecture Hall Complex walls (owner's photos, 11 Dec): light sandstone panels, a pink
// granite plinth, a row of windows on every floor (taller on the ground floor) in 4 m
// bays, a light band at each floor, a parapet with a coping.
const LHC_TONES = ['#e6d7c0', '#dfcfb6', '#e9dcc8', '#e2d2ba', '#ddcbb0', '#e8d9c3', '#e4d3b9'];
const LHC_CURTAINS = ['#e8e8e4', '#dcdcd6', '#cdd9e2', '#e9e4d8', '#d9d2c2'];

function graniteBand(g, rand, X, Y, y0, y1, W, base = '#a9786a') {
  g.fillStyle = base;
  g.fillRect(0, Y(y1), W, Y(y0) - Y(y1));
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(60,30,25,0.35)' : 'rgba(235,210,200,0.3)';
    g.fillRect(rand() * W, Y(y1) + rand() * (Y(y0) - Y(y1)), 2, 2);
  }
}

function lhcTexture() {
  const W = 2048, H = 1024;
  const { c, g } = makeCanvas(W, H);
  const rand = random(909);
  const { sx, sy, X, Y, band } = painter(g, W, H, LHC_TILE, LHC_TOP);
  g.fillStyle = '#e3d4bd';
  g.fillRect(0, 0, W, H);
  // Stone panels 1.6 x 0.8 m, every other course shifted by half a panel
  for (let y = LHC_PLINTH, row = 0; y < LHC_TOP; y += 0.8, row++) {
    const off = (row % 2) * 0.8;
    for (let x = -off; x < LHC_TILE; x += 1.6) {
      const tone = pick(rand, LHC_TONES);
      for (const ox of [0, LHC_TILE]) {
        const bx = X(x + ox), by = Y(y + 0.8);
        g.fillStyle = tone;
        g.fillRect(bx, by, 1.6 * sx, 0.8 * sy);
        g.fillStyle = 'rgba(120,100,80,0.28)'; // joints
        g.fillRect(bx, by, 2, 0.8 * sy);
        g.fillRect(bx, by, 1.6 * sx, 2);
      }
    }
  }
  patches(g, rand, W, H, 26, 30, 140, 0.07);
  graniteBand(g, rand, X, Y, 0, LHC_PLINTH, W);
  band(LHC_PLINTH - 0.06, LHC_PLINTH, '#c99c8c');
  // Light band at each floor, a thin shadow under it
  for (const f of LHC_FLOORS) {
    band(f - 0.2, f + 0.15, '#efe4d3');
    band(f - 0.26, f - 0.2, 'rgba(70,55,40,0.22)');
  }
  // Windows: one per 4 m bay, centred
  const win = (y0, y1) => {
    for (let k = 0; k < LHC_TILE / 4; k++) {
      const x0 = k * 4 + 0.8, x1 = k * 4 + 3.2;
      g.fillStyle = 'rgba(60,45,30,0.35)'; // reveal: shade at the top and the left
      g.fillRect(X(x0) - 4, Y(y1) - 5, X(x1) - X(x0) + 8, Y(y0) - Y(y1) + 5);
      pane(g, rand, X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1), '#4b4a47', LHC_CURTAINS);
      g.fillStyle = '#efe6d8'; // sill
      g.fillRect(X(x0) - 6, Y(y0), X(x1) - X(x0) + 12, 0.1 * sy);
      streak(g, X, Y, sy, rand, x0 + 0.3 + rand() * 1.6, y0 - 0.1, 0.1);
    }
  };
  win(LHC_PLINTH + 0.8, LHC_PLINTH + 3.7); // ground floor
  for (const f of LHC_FLOORS) win(f + 0.9, f + 2.65);
  // Parapet and coping
  band(LHC_TOP - 0.9, LHC_TOP - 0.84, 'rgba(70,55,40,0.2)');
  band(LHC_TOP - 0.25, LHC_TOP, '#f1e8da');
  band(LHC_TOP - 0.31, LHC_TOP - 0.25, 'rgba(70,55,40,0.3)');
  grain(g, rand, W, H, 26000, 0.05);
  return toTexture(c);
}

// Glass walls (the courtyard, the curved front): two floors of glass between stone
// spandrels, thin dark mullions every 1.5 m, a stone pier every 6 m. The glass shows the
// sky and the trees in it, as in the photos.
function lhcGlassTexture() {
  const W = 1024, H = 1024, TW = 12;
  const { c, g } = makeCanvas(W, H);
  const rand = random(919);
  const { sx, sy, X, Y, band, box } = painter(g, W, H, TW, LHC_TOP);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#a9c4cf');
  sky.addColorStop(0.55, '#6f8f99');
  sky.addColorStop(1, '#2f454b');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // Trees reflected low down
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = Y(LHC_PLINTH + 1 + rand() * 5), r = (0.5 + rand() * 1.4) * sx;
    for (const ox of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      gr.addColorStop(0, 'rgba(25,45,30,0.5)');
      gr.addColorStop(1, 'rgba(25,45,30,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox - r, y - r, r * 2, r * 2);
    }
  }
  // Soft diagonal light
  g.save();
  g.globalAlpha = 0.12;
  g.fillStyle = '#ffffff';
  for (let k = 0; k < 5; k++) {
    const x = rand() * W;
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 140, H); g.lineTo(x - 200, H);
    g.fill();
  }
  g.restore();
  graniteBand(g, rand, X, Y, 0, LHC_PLINTH, W);
  // Spandrels at each floor, a dark transom over the ground floor doors
  for (const f of LHC_FLOORS) {
    band(f - 0.45, f + 0.45, '#ddcdb4');
    band(f - 0.5, f - 0.45, '#3a3532');
    band(f + 0.45, f + 0.5, '#3a3532');
  }
  band(LHC_PLINTH + 3, LHC_PLINTH + 3.08, '#3a3532');
  band(LHC_TOP - 1, LHC_TOP, '#e4d5bf'); // parapet
  band(LHC_TOP - 1.06, LHC_TOP - 1, '#3a3532');
  for (let x = 0; x < TW - 0.01; x += 1.5) box(x - 0.04, x + 0.04, LHC_PLINTH, LHC_TOP - 1, '#3a3532');
  for (let x = 0; x < TW - 0.01; x += 6) {
    for (const ox of [0, TW]) box(x + ox - 0.3, x + ox + 0.3, LHC_PLINTH, LHC_TOP - 1, '#cdb79c');
    box(x - 0.3, x - 0.24, LHC_PLINTH, LHC_TOP - 1, 'rgba(60,45,30,0.35)');
  }
  grain(g, rand, W, H, 9000, 0.04);
  return toTexture(c);
}

// Flat roofs: grey concrete tiles with stains.
function roofTexture() {
  const N = 512;
  const { c, g } = makeCanvas(N, N);
  const rand = random(404);
  g.fillStyle = '#9b968c';
  g.fillRect(0, 0, N, N);
  const step = N / 16;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 16; j++) {
      const k = (rand() - 0.5) * 0.12;
      g.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
      g.fillRect(i * step, j * step, step, step);
    }
  }
  g.fillStyle = 'rgba(60,55,50,0.35)';
  for (let k = 0; k <= 16; k++) {
    g.fillRect(k * step, 0, 1, N);
    g.fillRect(0, k * step, N, 1);
  }
  patches(g, rand, N, N, 18, 20, 90, 0.18);
  grain(g, rand, N, N, 9000, 0.1);
  return toTexture(c, true);
}

// Plain concrete (walls inside passages and lanes, ceilings): faint formwork lines.
function plainTexture(base, seed) {
  const N = 512;
  const { c, g } = makeCanvas(N, N);
  const rand = random(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, N, N);
  patches(g, rand, N, N, 14, 30, 110, 0.08);
  g.fillStyle = 'rgba(80,65,50,0.08)';
  for (let k = 0; k < 7; k++) g.fillRect(0, Math.round((k * N) / 6.67), N, 2);
  grain(g, rand, N, N, 7000, 0.06);
  return toTexture(c, true);
}

// Penthouse on the slab's roof: two floors with long bands of windows.
function penthouseTexture() {
  const W = 1024, H = 512;
  const { c, g } = makeCanvas(W, H);
  const rand = random(505);
  const { X, Y, band } = painter(g, W, H, 12, 6.6);
  g.fillStyle = CONCRETE;
  g.fillRect(0, 0, W, H);
  patches(g, rand, W, H, 16, 20, 90, 0.1);
  for (let f = 0; f < 2; f++) {
    const y0 = f * 3.3;
    band(y0 + 0.92, y0 + 1.0, 'rgba(60,45,30,0.25)');
    band(y0 + 1.0, y0 + 2.5, '#3b3a36');
    for (let x = 0; x < 11.99; x += 1.2) pane(g, rand, X(x + 0.05), Y(y0 + 2.46), X(1.1), Y(y0 + 1.04) - Y(y0 + 2.46));
    band(y0 + 2.42, y0 + 2.5, 'rgba(0,0,0,0.3)');
  }
  const { box } = painter(g, W, H, 12, 6.6);
  for (let x = 0; x <= 12; x += 3) {
    box(x - 0.18, x + 0.18, 0, 6.45, '#d6ccb9');
    box(x + 0.13, x + 0.18, 0, 6.45, 'rgba(0,0,0,0.14)');
  }
  band(6.45, 6.6, '#e2d9c6');
  grain(g, rand, W, H, 6000, 0.06);
  return toTexture(c);
}

// ---------- Materials ----------
// This scene has no bounce light, so walls facing away from the sun come out very dark.
// A share of the texture as self-glow (emissive) keeps them close to the photos.
const GLOW = 0.32;
export function texMaterial(tex, glow = GLOW, extra = {}) {
  return new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow, ...extra });
}

let materials = null;
export function facadeMaterials() {
  if (materials) return materials;
  const inner = plainTexture('#d9cfbc', 606);
  materials = {
    slab: texMaterial(slabTexture()),
    end: texMaterial(endTexture()),
    stone: texMaterial(stoneTexture()),
    roof: texMaterial(roofTexture(), 0.12),
    inner: texMaterial(inner),
    ceiling: texMaterial(plainTexture('#e6e0d4', 707), 0.6),
    penthouse: texMaterial(penthouseTexture()),
    lhc: texMaterial(lhcTexture()),
    lhcCourt: texMaterial(lhcGlassTexture(), 0.25),
    library: texMaterial(libraryTexture()),
  };
  return materials;
}

// ---------- Geometry ----------
// Ring without a repeated closing point.
export function ringOf(polygon) {
  const out = [];
  for (const p of polygon) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 1e-4) out.push(p);
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-4) out.pop();
  return out;
}

export function insideRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function segDistance(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]);
}

// Edges of a ring with their length, direction and outward normal.
export function edgesOf(ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    let nx = dz, nz = -dx;
    if (insideRing(ring, (a[0] + b[0]) / 2 + nx * 0.02, (a[1] + b[1]) / 2 + nz * 0.02)) {
      nx = -nx;
      nz = -nz;
    }
    return { a, b, len, dx, dz, nx, nz };
  });
}

// Triangles waiting to be merged, one bucket per material.
export function bucket(buckets, key) {
  return (buckets[key] ||= { pos: [], nor: [], uv: [] });
}

function tri(bk, a, b, c, n, ua, ub, uc) {
  bk.pos.push(...a, ...b, ...c);
  bk.nor.push(...n, ...n, ...n);
  bk.uv.push(...ua, ...ub, ...uc);
}

// Wall from a to b ([x, z]), y0 to y1, facing outward (nx, nz). The texture runs to the
// right as seen from outside, or along `right` if given (the slab's long faces, so its
// bays stay in line across small bends). vOff: height where the texture starts.
// mid ([x, z]): the middle of the texture copy goes there (the slab's end faces).
function wall(bk, a, b, y0, y1, nx, nz, [tw, th], right = null, vOff = 0, mid = null) {
  const [l, r] = (b[0] - a[0]) * nz - (b[1] - a[1]) * nx >= 0 ? [a, b] : [b, a];
  const rx = right ? right[0] : nz, rz = right ? right[1] : -nx;
  const shift = mid ? (mid[0] * rx + mid[1] * rz) / tw - 0.5 : 0;
  const u = (p) => (p[0] * rx + p[1] * rz) / tw - shift;
  const v = (y) => (y - vOff) / th;
  const n = [nx, 0, nz];
  const BL = [l[0], y0, l[1]], BR = [r[0], y0, r[1]], TR = [r[0], y1, r[1]], TL = [l[0], y1, l[1]];
  tri(bk, BL, BR, TR, n, [u(l), v(y0)], [u(r), v(y0)], [u(r), v(y1)]);
  tri(bk, BL, TR, TL, n, [u(l), v(y0)], [u(r), v(y1)], [u(l), v(y1)]);
}

// Flat cap over a ring at height y, facing up (roof) or down (ceiling).
function cap(bk, ring, y, up, [tw, th]) {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const P = (p) => [p[0], y, p[1]];
  const U = (p) => [p[0] / tw, p[1] / th];
  for (const [i, j, k] of tris) {
    const a = ring[i];
    let b = ring[j], c = ring[k];
    const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (ny > 0 !== up) [b, c] = [c, b];
    tri(bk, P(a), P(b), P(c), [0, up ? 1 : -1, 0], U(a), U(b), U(c));
  }
}

// An upright block over a ring, y0 to y1: walls sorted into materials by
// kindOf(edge) -> { key, right, vOff, mid }, a cap on top and, when it starts above the
// ground, one underneath (ceilKey null = none).
export function prism(buckets, polygon, y0, y1, kindOf, roofKey = 'roof', ceilKey = 'ceiling') {
  const ring = ringOf(polygon);
  if (ring.length < 3 || y1 - y0 < 1e-3) return;
  for (const e of edgesOf(ring)) {
    if (e.len < 1e-3) continue;
    const k = kindOf(e);
    wall(bucket(buckets, k.key), e.a, e.b, y0, y1, e.nx, e.nz, tileOf(k.key), k.right, k.vOff || 0, k.mid);
  }
  if (roofKey) cap(bucket(buckets, roofKey), ring, y1, true, tileOf(roofKey));
  if (y0 > 0.01 && ceilKey) cap(bucket(buckets, ceilKey), ring, y0, false, tileOf(ceilKey));
}

// Any three.js geometry into a bucket (made non-indexed; uv added if missing).
export function addGeometry(buckets, key, geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const bk = bucket(buckets, key);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    bk.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    bk.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    bk.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
  }
  if (g !== geo) g.dispose();
  geo.dispose();
}

export function bucketGeometry(bk) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

// Frame of the slab: t along its length (0 = north end), n across (0 = middle, + = east).
export function slabFrame(outline) {
  const edges = edgesOf(ringOf(outline));
  const longest = edges.reduce((m, e) => (e.len > m.len ? e : m));
  let sx = 0, sz = 0;
  for (const e of edges) {
    const d = e.dx * longest.dx + e.dz * longest.dz;
    if (Math.abs(d) > 0.9) {
      sx += e.dx * e.len * Math.sign(d);
      sz += e.dz * e.len * Math.sign(d);
    }
  }
  const l = Math.hypot(sx, sz);
  let ax = sx / l, az = sz / l;
  if (az < 0) {
    ax = -ax;
    az = -az;
  }
  const nx = az, nz = -ax; // across, pointing east
  const ts = outline.map(([x, z]) => x * ax + z * az), ns = outline.map(([x, z]) => x * nx + z * nz);
  const t0 = Math.min(...ts), t1 = Math.max(...ts), n0 = Math.min(...ns), n1 = Math.max(...ns);
  const nc = (n0 + n1) / 2;
  return {
    ax, az, nx, nz, t0, length: t1 - t0, width: n1 - n0, edges,
    toWorld: (t, n) => [ax * (t0 + t) + nx * (nc + n), az * (t0 + t) + nz * (nc + n)],
  };
}

// Wall kinds of a facade building, from its original outline.
function outlineInfo(b) {
  const ring = ringOf(b.outline);
  const edges = edgesOf(ring);
  if (b.facade === 'slab') {
    const fr = slabFrame(ring);
    for (const e of edges) {
      e.long = Math.abs(e.dx * fr.ax + e.dz * fr.az) > 0.7;
      // To the right as seen from outside: north on the east face, south on the west face.
      e.right = e.nx * fr.nx + e.nz * fr.nz > 0 ? [-fr.ax, -fr.az] : [fr.ax, fr.az];
    }
  }
  return edges;
}

// ---------- Walls and roofs of facade buildings (called by campus.js) ----------
// buildings: the pieces of facade buildings (cut by passages and lanes in overrides.js).
// Returns one mesh per material, with the same picking data as campus.js meshes.
export function buildFacades(buildings) {
  const mats = facadeMaterials();
  const buckets = {};
  const owners = {};
  const infos = new Map();
  const courts = new Map(); // courtyard walls of the Lecture Hall Complex
  const onEdge = (w) => (o) => segDistance(w.a, o.a, o.b) < 0.05 && segDistance(w.b, o.a, o.b) < 0.05;
  for (const b of buildings) {
    if (!infos.has(b.id)) infos.set(b.id, outlineInfo(b));
    if (!courts.has(b.id)) courts.set(b.id, (b.courts || []).flatMap((h) => edgesOf(ringOf(h))));
    const edges = infos.get(b.id);
    const before = Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, v.pos.length]));
    prism(buckets, b.polygon, b.minHeight || 0, b.height, (w) => {
      const e = edges.find((o) => segDistance(w.a, o.a, o.b) < 0.05 && segDistance(w.b, o.a, o.b) < 0.05);
      if (!e) return courts.get(b.id).some(onEdge(w)) ? { key: 'lhcCourt' } : { key: 'inner' };
      if (b.facade === 'lhc') {
        const g = b.glassNear;
        const near = g && Math.hypot((e.a[0] + e.b[0]) / 2 - g.point[0], (e.a[1] + e.b[1]) / 2 - g.point[1]) < g.radius;
        return { key: near ? 'lhcCourt' : 'lhc' };
      }
      // End faces: the texture centred on the whole end (also where a lane cuts it)
      if (b.facade === 'slab') return e.long ? { key: 'slab', right: e.right } : { key: 'end', mid: [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2] };
      if (b.facade === 'library') return { key: 'library' };
      return { key: 'stone' };
    });
    for (const [k, v] of Object.entries(buckets)) {
      if (v.pos.length !== (before[k] || 0)) (owners[k] ||= []).push({ b, end: v.pos.length / 9 });
    }
  }
  const meshes = [];
  for (const [k, bk] of Object.entries(buckets)) {
    const mesh = new THREE.Mesh(bucketGeometry(bk), mats[k]);
    mesh.name = `facade-${k}`;
    const list = owners[k] || [];
    // Which triangles belong to which building piece (Option+click, campus.js pickBuilding)
    mesh.userData = { faceEnds: Uint32Array.from(list.map((o) => o.end)), buildings: list.map((o) => o.b) };
    meshes.push(mesh);
  }
  return { meshes };
}
