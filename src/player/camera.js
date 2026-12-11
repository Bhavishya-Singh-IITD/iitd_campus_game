// Third-person camera: follows behind and above the player.
// Click = mouse look (pointer lock), Esc = release, scroll = zoom (4–15 m).
// Pulls in when a building is between the camera and the player.

const MIN_DIST = 4;
const MAX_DIST = 15;
const MOUSE_SENSITIVITY = 0.0025;
const MIN_PITCH = -0.15; // slightly below the player's head
const MAX_PITCH = 1.25; // almost straight down
const PIVOT_HEIGHT = 1.5; // look at the player's head, not their feet
const WALL_GAP = 0.3; // keep the camera this far in front of a wall

export function createFollowCamera(camera, dom) {
  let yaw = 0; // camera sits at (sin yaw, cos yaw) behind the player
  let pitch = 0.35;
  let distance = 8; // wanted distance (scroll)
  let current = distance; // actual distance after wall check

  const locked = () => document.pointerLockElement === dom;

  dom.addEventListener('click', (e) => {
    if (e.altKey || locked()) return; // Option+click is the building inspector
    const p = dom.requestPointerLock();
    if (p && p.catch) p.catch(() => {}); // e.g. clicked again right after Esc
  });

  document.addEventListener('mousemove', (e) => {
    if (!locked()) return;
    yaw -= e.movementX * MOUSE_SENSITIVITY;
    pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, pitch + e.movementY * MOUSE_SENSITIVITY));
  });

  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      distance = Math.min(MAX_DIST, Math.max(MIN_DIST, distance * Math.exp(e.deltaY * 0.001)));
    },
    { passive: false }
  );

  function update(dt, target, collision) {
    const px = target.x, py = target.y + PIVOT_HEIGHT, pz = target.z;
    const dx = Math.sin(yaw) * Math.cos(pitch);
    const dy = Math.sin(pitch);
    const dz = Math.cos(yaw) * Math.cos(pitch);

    // Pull in if a building is in the way; ease back out when it's clear.
    let allowed = distance;
    if (collision) {
      const hit = collision.raycastWalls(px, py, pz, dx, dy, dz, distance + WALL_GAP);
      allowed = Math.max(0.5, Math.min(distance, hit - WALL_GAP));
      // Floor rising behind the player (walking down long stairs): pull in before the
      // line to the camera dips under the steps.
      for (let d = 0.5; d < allowed; d += 0.5) {
        if (py + dy * d < collision.floorAt(px + dx * d, pz + dz * d, target.y) + 0.4) {
          allowed = Math.max(0.5, d - 0.5);
          break;
        }
      }
    }
    if (allowed < current) current = allowed;
    else current += (allowed - current) * (1 - Math.exp(-4 * dt));

    const cx = px + dx * current, cz = pz + dz * current;
    let cy = Math.max(0.3, py + dy * current);
    // Stay above the floor under the camera (long stairs: walking down, the camera behind
    // would otherwise sink into the steps).
    if (collision) cy = Math.max(cy, collision.floorAt(cx, cz, target.y) + 0.5);
    camera.position.set(cx, cy, cz);
    camera.lookAt(px, py, pz);
  }

  return {
    update,
    get yaw() {
      return yaw;
    },
    // How far behind the player the camera is right now (after the wall check).
    get distanceNow() {
      return current;
    },
    // Put the camera behind a player who faces `playerYaw`.
    setBehind(playerYaw) {
      yaw = playerYaw + Math.PI;
    },
    // Tilt the camera as far up as it goes (e.g. to see the tall flag).
    lookUp() {
      pitch = MIN_PITCH;
    },
    // Set the tilt (0 = level, bigger = looking more down).
    setPitch(p) {
      pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, p));
    },
  };
}
