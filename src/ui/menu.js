// Jump list (top left): click a place name to go there straight away.
// Places with a `group` (e.g. Hostels) sit in a sub-list that opens and closes;
// its open/closed state is remembered. A long list scrolls.

const STORAGE_KEY = 'iitd-campus-game.open-groups';

function loadOpenGroups() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY)) || []);
  } catch {
    return new Set();
  }
}

export function createQuickTravel(places, onGo) {
  const openGroups = loadOpenGroups();
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;top:12px;left:12px;width:190px;padding:10px;border-radius:10px;' +
    'background:rgba(20,24,32,0.88);backdrop-filter:blur(6px);color:#fff;font:13px/1.4 system-ui,sans-serif;' +
    'box-shadow:0 4px 16px rgba(0,0,0,0.3);user-select:none;z-index:10;' +
    'max-height:calc(100vh - 260px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.3) transparent;';

  const title = document.createElement('div');
  title.textContent = 'Jump to';
  title.style.cssText = 'font-weight:700;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.7;margin:0 2px 6px;';
  box.append(title);

  const button = (place) => {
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
    return btn;
  };

  // Places without a group first, then each group as a sub-list.
  for (const place of places.filter((p) => !p.group)) box.append(button(place));

  const groups = [...new Set(places.filter((p) => p.group).map((p) => p.group))];
  for (const name of groups) {
    const members = places.filter((p) => p.group === name);
    const head = document.createElement('button');
    head.type = 'button';
    head.style.cssText =
      'display:flex;justify-content:space-between;width:100%;margin:8px 0 3px;padding:6px 9px;border:none;' +
      'border-radius:6px;cursor:pointer;background:rgba(255,255,255,0.16);color:#fff;' +
      'font:700 13px system-ui,sans-serif;text-align:left;';
    const list = document.createElement('div');
    list.style.cssText = 'padding-left:8px;border-left:2px solid rgba(255,255,255,0.15);margin-left:4px;';
    members.forEach((p) => list.append(button(p)));
    const render = () => {
      const open = openGroups.has(name);
      head.textContent = '';
      const label = document.createElement('span');
      label.textContent = `${name} (${members.length})`;
      const arrow = document.createElement('span');
      arrow.textContent = open ? '▾' : '▸';
      head.append(label, arrow);
      list.style.display = open ? 'block' : 'none';
    };
    head.addEventListener('click', () => {
      head.blur();
      if (openGroups.has(name)) openGroups.delete(name);
      else openGroups.add(name);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...openGroups]));
      render();
    });
    render();
    box.append(head, list);
  }

  document.body.appendChild(box);
  return { element: box };
}
