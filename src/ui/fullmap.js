// Full campus map: opens over the game (click the minimap or press M).
// Scroll = zoom, drag = move around. Esc, M or the × button closes it.
// Shows every place and road name, the tiranga and where you are.
// Click a name to go there: onPick(target) moves the player and returns true, then the map closes.

import { MAP_COLORS, drawCampus, drawLabels, drawFlag, drawPlayer, drawNorth } from './mapDraw.js';
import { formatPosition } from './coords.js';

const PAD = 40; // px around the campus when the map first opens
const MAX_SCALE = 8; // px per metre, most zoomed in

export function createFullMap(data, { horizontalFov = 75, onPick = null } = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let places = [];
  let roads = [];
  let flag = null;
  let player = { x: 0, z: 0, yaw: 0 };
  let coneHalf = ((horizontalFov / 2) * Math.PI) / 180;
  let isOpen = false;
  let labels = []; // names drawn last time (screen rects), for clicking
  let hoverName = null;

  // View: (cx, cz) = world point at the canvas centre, scale = px per metre.
  const view = { cx: 0, cz: 0, scale: 1, fit: 1, ready: false };

  // ----- DOM -----
  const backdrop = document.createElement('div');
  backdrop.style.cssText =
    'position:fixed;inset:0;background:rgba(10,14,20,0.55);z-index:50;display:none;';
  const panel = document.createElement('div');
  panel.style.cssText =
    `position:absolute;inset:${PAD - 12}px;border-radius:16px;overflow:hidden;` +
    'border:2px solid rgba(255,255,255,0.85);box-shadow:0 8px 40px rgba(0,0,0,0.5);' +
    `background:${MAP_COLORS.background};`;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;touch-action:none;';
  const title = document.createElement('div');
  title.textContent = 'IIT Delhi campus map';
  title.style.cssText =
    'position:absolute;top:12px;left:14px;padding:5px 10px;border-radius:8px;background:rgba(20,24,32,0.8);' +
    'color:#fff;font:700 14px system-ui,sans-serif;pointer-events:none;';
  // Ground point under the mouse, (x, y, z) like the box under the minimap.
  const cursorPos = document.createElement('div');
  cursorPos.style.cssText =
    'position:absolute;top:48px;left:14px;padding:4px 9px;border-radius:8px;background:rgba(20,24,32,0.8);' +
    'color:#fff;font:13px/1.4 ui-monospace,Menlo,monospace;pointer-events:none;display:none;';
  const hint = document.createElement('div');
  hint.textContent = 'Click a name: go there · Scroll: zoom · Drag: move · M / Esc: close';
  hint.style.cssText =
    'position:absolute;bottom:12px;left:14px;padding:4px 9px;border-radius:8px;background:rgba(20,24,32,0.8);' +
    'color:#ddd;font:12px system-ui,sans-serif;pointer-events:none;';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.title = 'Close (Esc)';
  close.style.cssText =
    'position:absolute;top:10px;right:12px;width:34px;height:34px;border:none;border-radius:50%;cursor:pointer;' +
    'background:rgba(20,24,32,0.85);color:#fff;font:600 22px/34px system-ui,sans-serif;padding:0;';
  const meBtn = document.createElement('button');
  meBtn.type = 'button';
  meBtn.textContent = 'Show me';
  meBtn.style.cssText =
    'position:absolute;top:10px;right:54px;height:34px;padding:0 12px;border:none;border-radius:17px;cursor:pointer;' +
    'background:rgba(20,24,32,0.85);color:#fff;font:600 13px system-ui,sans-serif;';
  // Short message, e.g. when there is no open spot near a clicked name.
  const notice = document.createElement('div');
  notice.style.cssText =
    'position:absolute;bottom:12px;left:50%;transform:translateX(-50%);padding:6px 12px;border-radius:8px;' +
    'background:rgba(20,24,32,0.9);color:#fff;font:600 13px system-ui,sans-serif;pointer-events:none;display:none;';
  let noticeTimer = 0;
  function showNotice(text) {
    notice.textContent = text;
    notice.style.display = 'block';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.style.display = 'none'), 2500);
  }
  panel.append(canvas, title, cursorPos, hint, notice, close, meBtn);
  backdrop.append(panel);
  document.body.appendChild(backdrop);
  const g = canvas.getContext('2d');

  // ----- View helpers -----
  const size = () => ({ w: canvas.clientWidth, h: canvas.clientHeight });
  function fitCampus() {
    const pts = data.boundary?.polygon || data.buildings.flatMap((b) => b.polygon);
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const { w, h } = size();
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    view.fit = Math.min((w - 40) / (maxX - minX), (h - 40) / (maxZ - minZ));
    view.scale = view.fit;
    view.cx = (minX + maxX) / 2;
    view.cz = (minZ + maxZ) / 2;
    view.ready = true;
  }
  const project = (x, z) => {
    const { w, h } = size();
    return [w / 2 + (x - view.cx) * view.scale, h / 2 + (z - view.cz) * view.scale];
  };

  function resize() {
    const { w, h } = size();
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  // ----- Drawing -----
  let pending = false;
  function redraw() {
    if (!isOpen || pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      draw();
    });
  }
  function draw() {
    const { w, h } = size();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = MAP_COLORS.background;
    g.fillRect(0, 0, w, h);

    // Campus in world metres
    const s = view.scale * dpr;
    g.setTransform(s, 0, 0, s, dpr * (w / 2 - view.cx * view.scale), dpr * (h / 2 - view.cz * view.scale));
    drawCampus(g, data, view.scale);

    // Markers and names in screen pixels
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reserved = [
      { x: 0, y: 0, w: 260, h: 80 }, // title + mouse position
      { x: w - 170, y: 0, w: 170, h: 54 }, // buttons
      { x: w / 2 - 12, y: 6, w: 24, h: 36 }, // north arrow
    ];
    const [px, py] = project(player.x, player.z);
    reserved.push(drawPlayer(g, px, py, player.yaw, coneHalf, 60));
    if (flag) {
      const [fx, fy] = project(flag.x, flag.z);
      reserved.push(drawFlag(g, fx, fy, 1.1));
    }
    labels = drawLabels(g, { places, roads, project, width: w, height: h, reserved });
    const hovered = hoverName && labels.find((l) => l.name === hoverName);
    if (hovered) {
      // Box around the name under the mouse: it can be clicked.
      const r = hovered.rect;
      g.beginPath();
      g.roundRect(r.x - 4, r.y - 2, r.w + 8, r.h + 4, 5);
      g.lineWidth = 2;
      g.strokeStyle = '#ff7a1a';
      g.stroke();
    }
    drawNorth(g, w / 2, 10);
  }

  // Name under the canvas point (mx, my), or null. A little slack around each name.
  const labelAt = (mx, my) =>
    onPick
      ? labels.find(({ rect: r }) => mx >= r.x - 4 && mx <= r.x + r.w + 4 && my >= r.y - 3 && my <= r.y + r.h + 3) || null
      : null;
  function setHover(label) {
    const name = label ? label.name : null;
    if (!drag) canvas.style.cursor = label ? 'pointer' : 'grab';
    if (name === hoverName) return;
    hoverName = name;
    redraw();
  }

  // ----- Zoom and pan -----
  function zoomAt(mx, my, factor) {
    const { w, h } = size();
    const wx = view.cx + (mx - w / 2) / view.scale;
    const wz = view.cz + (my - h / 2) / view.scale;
    view.scale = Math.min(MAX_SCALE, Math.max(view.fit * 0.6, view.scale * factor));
    view.cx = wx - (mx - w / 2) / view.scale;
    view.cz = wz - (my - h / 2) / view.scale;
    redraw();
    showCursorPos();
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    },
    { passive: false }
  );
  let drag = null;
  let press = null; // where the button went down: a press that hardly moves is a click
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY };
    press = { x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  // World point under the mouse (y = 0: on the ground).
  let mouse = null;
  function showCursorPos() {
    if (!mouse) return;
    const { w, h } = size();
    const wx = view.cx + (mouse.x - w / 2) / view.scale;
    const wz = view.cz + (mouse.y - h / 2) / view.scale;
    cursorPos.textContent = formatPosition(wx, 0, wz);
    cursorPos.style.display = 'block';
  }
  canvas.addEventListener('pointerleave', () => {
    mouse = null;
    cursorPos.style.display = 'none';
    setHover(null);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    showCursorPos();
    if (!drag) {
      setHover(labelAt(mouse.x, mouse.y));
      return;
    }
    if (press) press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
    view.cx -= (e.clientX - drag.x) / view.scale;
    view.cz -= (e.clientY - drag.y) / view.scale;
    drag = { x: e.clientX, y: e.clientY };
    redraw();
  });
  const endDrag = () => {
    drag = null;
    press = null;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', (e) => {
    const click = press && press.moved < 5;
    endDrag();
    if (!click) return;
    const r = canvas.getBoundingClientRect();
    const label = labelAt(e.clientX - r.left, e.clientY - r.top);
    if (!label) return;
    if (onPick(label)) closeMap();
    else showNotice(`Can't go to ${label.name}: no open spot nearby`);
  });
  canvas.addEventListener('pointercancel', endDrag);

  // ----- Open / close -----
  function open() {
    if (isOpen) return;
    isOpen = true;
    if (document.pointerLockElement) document.exitPointerLock();
    backdrop.style.display = 'block';
    resize();
    if (!view.ready) fitCampus();
    draw();
  }
  function closeMap() {
    if (!isOpen) return;
    isOpen = false;
    hoverName = null;
    backdrop.style.display = 'none';
  }
  close.addEventListener('click', closeMap);
  meBtn.addEventListener('click', () => {
    view.cx = player.x;
    view.cz = player.z;
    view.scale = Math.max(view.scale, 2);
    redraw();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeMap(); // click outside the map
  });
  window.addEventListener('resize', () => {
    if (!isOpen) return;
    resize();
    draw();
  });

  return {
    open,
    close: closeMap,
    toggle: () => (isOpen ? closeMap() : open()),
    get isOpen() {
      return isOpen;
    },
    setPlayer: (pos, yaw) => {
      player = { x: pos.x, z: pos.z, yaw };
    },
    setPlaces: (p, r) => {
      places = p;
      roads = r;
      redraw();
    },
    setFlag: (pos) => (flag = pos),
    setFov: (deg) => (coneHalf = ((deg / 2) * Math.PI) / 180),
  };
}
