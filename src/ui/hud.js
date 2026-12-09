// On-screen HUD. For now: one line of control hints at the bottom left.

export function createControlsHint() {
  const el = document.createElement('div');
  el.textContent =
    'Click: look around · Esc: free mouse · WASD: move · Shift: run · Scroll: zoom · Option+click: building info';
  el.style.cssText =
    'position:fixed;left:12px;bottom:12px;padding:6px 10px;border-radius:6px;' +
    'background:rgba(0,0,0,0.45);color:#fff;font:12px/1.4 system-ui,sans-serif;pointer-events:none;';
  document.body.appendChild(el);
  return el;
}
