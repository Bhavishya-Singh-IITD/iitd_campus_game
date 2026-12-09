// Jump list (top left): click a place name to go there straight away.

export function createQuickTravel(places, onGo) {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;top:12px;left:12px;width:190px;padding:10px;border-radius:10px;' +
    'background:rgba(20,24,32,0.88);backdrop-filter:blur(6px);color:#fff;font:13px/1.4 system-ui,sans-serif;' +
    'box-shadow:0 4px 16px rgba(0,0,0,0.3);user-select:none;z-index:10;';

  const title = document.createElement('div');
  title.textContent = 'Jump to';
  title.style.cssText = 'font-weight:700;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.7;margin:0 2px 6px;';
  box.append(title);

  for (const place of places) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = place.name;
    btn.style.cssText =
      'display:block;width:100%;margin:3px 0;padding:6px 9px;border:none;border-radius:6px;cursor:pointer;' +
      'background:rgba(255,255,255,0.08);color:#fff;font:600 13px system-ui,sans-serif;text-align:left;';
    btn.addEventListener('mouseenter', () => (btn.style.background = 'rgba(255,255,255,0.2)'));
    btn.addEventListener('mouseleave', () => (btn.style.background = 'rgba(255,255,255,0.08)'));
    btn.addEventListener('click', () => {
      btn.blur(); // so WASD goes back to the player
      onGo(place);
    });
    box.append(btn);
  }

  document.body.appendChild(box);
  return { element: box };
}
