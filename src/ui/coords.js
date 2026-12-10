// Player position, shown just below the minimap as (x, y, z) in game metres:
// x = east, y = height above the ground, z = south (same as campus.json and
// the Option+click card). Numbers only, 1 decimal. The text can be selected
// and copied, so the owner can send exact spots when asking for changes.

const GAP = 6; // px between the minimap and this box

// Rounds to 1 decimal and never shows "-0.0".
const fmt = (v) => (Math.round(v * 10) / 10 + 0).toFixed(1);

// "(x, y, z)": numbers only. Also used by the full map for the point under the mouse.
export const formatPosition = (x, y, z) => `(${fmt(x)}, ${fmt(y)}, ${fmt(z)})`;

export function createCoords(anchor) {
  const box = document.createElement('div');
  box.title = 'Your position (select to copy)';
  box.style.cssText =
    'position:fixed;right:12px;box-sizing:border-box;padding:4px 8px;border-radius:8px;' +
    'background:rgba(0,0,0,0.6);color:#fff;text-align:center;white-space:nowrap;' +
    'font:13px/1.4 ui-monospace,Menlo,monospace;box-shadow:0 2px 8px rgba(0,0,0,0.3);' +
    'user-select:text;cursor:text;z-index:10;';
  document.body.appendChild(box);

  // Sit right under the minimap, same width.
  function place() {
    const r = anchor.getBoundingClientRect();
    box.style.top = `${r.bottom + GAP}px`;
    box.style.width = `${r.width}px`;
  }
  place();
  window.addEventListener('resize', place);

  let last = '';
  function update(pos) {
    const text = formatPosition(pos.x, pos.y, pos.z);
    if (text !== last) box.textContent = last = text; // touch the page only when it changes
  }

  return { update, element: box };
}
