# PROGRESS: IIT Delhi 3D Campus Game

Updated on the evening of 10 Dec 2026, after commit `efa864a`, at the end of the second session that day. HANDOFF.md has been deleted; this file is the only handoff.
Deadline: **Friday 11 Dec 2026, 12:00 noon IST**.
Repo: https://github.com/Bhavishya-Singh-IITD/iitd_campus_game (branch `main`, everything pushed, no uncommitted changes).

The owner does not write code. Claude writes all of it and explains changes in short, plain Hinglish (see CLAUDE.md).

---

## 1. Status by phase

The phase prompts are in `Phase/Phase0.txt` to `Phase/Phase7.txt`. CLAUDE.md does not contain them. `Phase/` is gitignored, so it exists only on the owner's laptop. A short copy of every phase is in section 7 of this file.

| Phase | What it is | Status |
|---|---|---|
| 0 | Vite + Three.js setup, CLAUDE.md, folders, GitHub | **Done** (`9d0b9ed`) |
| 1 | OSM fetch script + 3D campus | **Done** (`69cceb2`, overrides `49745d7`) |
| 2 | Third-person player, camera, collision, boundary, spawn at Main Gate | **Done** (`f7444d0`) |
| 3 | landmarks.json, floating labels, info card | **Done** (`dca1a94`). The prompt also listed a "Sports Complex"; only "Mittal Sports Complex" exists as a landmark. |
| 4 | Missions, HUD, minimap, big map, start menu, pause menu, style.css | **In progress: only the minimap and the big map (M) are built.** |
| 5 | Sky, shadows, fog, trees, window texture, loading screen, stats.js | **Started 10 Dec night:** Main Road as one wide road with lane markings, asphalt and paving textures, trees, bushes, flower beds, soft tree shadows. Sky, real shadows, fog, window texture, loading screen and stats.js not done. |
| 6 | Build check, Vercel deploy steps, phone message, credits | Not started. The owner said on 10 Dec: **don't deploy yet; build everything first** (see section 8). |
| 7 | README.md | Not started (README.md is 2 lines) |

**Where Phase 4 stopped:** the minimap (`src/ui/minimap.js`) and the full map (`src/ui/fullmap.js`, opened with M or by clicking the minimap) are finished and go beyond the prompt. After that, the owner switched to editing the campus and asked for many extra features (listed below), so nothing else from Phase 4 has been started:
- `src/game/missions.js` is an empty file.
- `src/ui/style.css` is an empty file.
- There is no start menu, pause menu or mission HUD.
- `src/ui/menu.js` currently holds the "Jump to" list, not the start menu.

**Commits from the two sessions on 10 Dec** (all owner requests, no phase work):
- `ffcc89e`, `e0b10fe`: coordinates box, boundary wall, Himadri move, Mac Lawn, stones, Blocks passage, 6 gates, CCD and CSC rooms.
- `29ec581`: this file.
- `eba5029`: click a name on the full map to go there, Space jump, Kalyana Mandapam as a ground, bigger see-through jump list, BT Lawn lane moved, Delhi 16, Staff Canteen/Naivedyam.
- `efa864a`: Jwalamukhi, Main Building jump spot, new info card with ×, "Security Office" board, Lawn Tennis and Volleyball Grounds, Jia Sarai Gate, Baqsa / 2A/05 / Fabindia removed.

**Extra features built at the owner's request (not part of any phase):**
- Option+click building inspector: shows name, OSM ID (with a Copy button), height, OSM tag and position in the info card. The owner uses it to send building IDs.
- Speed slider (bottom right): minimum 1x, no maximum; double-click to type a value; `[` and `]` keys change it.
- Wind Tunnel: two walk-through openings across Main Building.
- Sky bridge at Central Library.
- Rajdhani building, SCOOPS (3 shops merged into one), cycle stand at Cycle Repair Shop.
- 40 m waving Tiranga at Himadri Circle.
- Text painted on the ground: "MAIN ROAD", ground names and road names.
- Jump list (top left), see-through (no blur, text shadow), 55 entries:
  - Groups "Hostels (17)", "Gates (7)" and "Blocks (6)" come first, then 25 single places: the owner's list of main places, the other landmarks, BT Lawn and Delhi 16.
  - The old "Gate 1 (Main Gate)" line at the top was removed by the owner; Gate 1 is still under Gates.
  - Main Building's jump spot is the owner's spot on BT Lawn (63.3, -23.2).
  - The list ends above the info card (max-height `calc(100vh - 300px)`).
- Every name appears in 3D, on the minimap and on the full map.
- Player coordinates shown under the minimap.
- Full map shows the mouse position (top left).
- Everything outside the campus boundary is removed from 3D, and a 3.5 m boundary wall stands along the boundary.
- Sahyadri Hostel named. Himadri moved so it touches Kailash and Sahyadri.
- Mac Lawn added, plus a group of 4 stones.
- Walk-through passage from Block 2 to Block 6.
- 7 gates with openings in the wall: Gates 1–6 and Jia Sarai Gate.
- CCD room off the Wind Tunnel's left passage.
- Lane from the right passage through Main Building (and the Admin Building outline) to the south, with a side lane towards BT Lawn and a CSC computer room. The BT Lawn lane comes out 15% along the outside wall from its left (south) end as seen from BT Lawn (owner's choice, 10 Dec).
- Kalyana Mandapam: first a building, now an open grass ground filling the road triangle (owner's request).
- Full map: click any name (place or road) to go there; the name under the mouse gets an orange box. If there is no open spot, a notice says so.
- Space: a small jump (0.7 m, plays the model's Jump pose).
- Landmark info card switched off for now (`SHOW_INFO_CARD = false` in `landmarks.js`); the owner will turn it back on at the end. The code is kept, not deleted.
- Info cards (`src/ui/card.js`): dark rounded card at the bottom left with a coloured top line, type tag, × button and a Copy button for building IDs. Used by the Option+click inspector (× also clears the highlight) and by the landmark card (× hides it until you walk away from that landmark and come back).
- "Security Office" navy name board over the BT Lawn lane opening, on Admin Building's east face (`sign` on the void in `INTERIORS`; `exitSign` in overrides.js finds the wall; drawn in interiors.js; name on the maps and in 3D).
- Jwalamukhi Hostel = way/358870960 (owner's ID); landmark and in the Hostels list.
- Lawn Tennis Ground (7 small OSM courts merged) and Volleyball Ground (3 courts merged, OSM called them "IIT Delhi Volleyball Ground"), north-west of SAC Circle (`MERGED_GROUNDS`). Each is one flat green pitch with its name on the ground; there are no court lines.
- Jia Sarai Gate (7th gate): Doctors Residence Road carried on 35 m to the wall, gate at its end (owner's spot, not OSM's "IITD Jia Sarai Gate" point 70 m away).
- Removed everywhere (3D, minimap, full map, labels): "Baqsa" (way/1097550742), house "2A/05" (way/352448510), "Fabindia" shop point (node/8252699196, `REMOVED_POIS`).
- Renamed: "Rakesh Cafeteria" → "Delhi 16" (way/1097550738 and its OSM point); way/1088204566 → "Staff Canteen/Naivedyam". Both came from `Phase/rough.txt`.

---

## 2. How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # makes dist/ (gitignored). Should finish with "built"; a >500 kB chunk warning is normal.
npm run preview    # serves the built dist/ locally
npm run fetch-osm  # re-downloads OSM data into public/data/campus.json
```

- `fetch-osm` tries 3 Overpass servers with retries. `overpass-api.de` and kumi are often busy or return 502; the mail.ru server usually works.
- Re-fetching is safe: all manual changes live in `src/world/overrides.js`, not in campus.json.
- The built site is small: `dist/` is 1.6 MB (campus.json 282 kB, landmarks.json 24 kB, character.glb 464 kB, plus the JS bundle).

**Controls:**
- Click: look around with the mouse (pointer lock). Esc: free the mouse.
- WASD: move. Shift: run. Space: jump.
- Scroll: camera zoom. `[` and `]`: speed.
- M: full map (Esc, M or × closes it). Click a name on the full map to go there.
- Option+click a building: building info.

**How testing was done:** the real project has no test hooks. Testing used a copy of the project in the session scratchpad (`/private/tmp/claude-501/s/823905851862/scratchpad/`). The scratchpad is temporary, so expect to recreate all of this:
- `tools/sync.sh` rsyncs the project into `game/` (node_modules symlinked) and adds hooks:
  - in `main.js`, `window.__g` with player, collision, fullMap, landmarks, campus, followCam, camera, goTo and goToMapName, plus `window.__camOverride`;
  - in `fullmap.js`, `window.__fm = { view, draw, labels, size, canvas }`.
- The copy runs with `npx vite --port 5182 --strictPort --host 127.0.0.1`.
- Headless Chrome: `--headless=new --remote-debugging-port=9333 --window-size=1400,900 --enable-unsafe-swiftshader --use-angle=swiftshader`.
- `tools/cdp.mjs` drives Chrome over CDP with Node's built-in WebSocket (eval, shot, wait, load, logs). `tools/maphelp.mjs` centres the full map with `mapAt(api, x, z, scale)`. `tools/sheet.mjs` puts 6 small screenshots on one contact sheet.
- To place the player: `__g.player.place(x, z, yaw)`, then `__g.followCam.setBehind(yaw)` and `setPitch(p)`.
- Gotchas:
  - Use `window.__fm.canvas` for the full map. The last canvas in the DOM is the minimap.
  - Check a jump spot has camera room: `collision.raycastWalls` backwards from the stand at pitch 0.2 should be clear for about 8.3 m.
- The owner keeps their own `npm run dev` on port 5173 running. Don't stop it; stop only the test servers you start.

---

## 3. File map

### Root
- `CLAUDE.md`: the owner's project rules. Read it every session.
- `PROGRESS.md`: this file.
- `index.html`: page shell; loads `src/main.js`.
- `package.json`: three ^0.187, vite ^8.4. Scripts: dev, build, preview, fetch-osm.
- `README.md`: placeholder, 2 lines (Phase 7 will replace it).
- `Phase/`: the owner's phase prompts and notes (`rough.txt`). Gitignored. Everything in `rough.txt` is done.

### scripts/
- `fetch-osm.mjs`: downloads OSM data from Overpass and writes `public/data/campus.json`. That file holds buildings, roads, grounds, named points (pois), the campus boundary and gates, all in local metres.

### public/
- `data/campus.json`: OSM data.
  - Contents: 697 buildings, 560 roads, 63 grounds, 107 pois, 17 gates and the boundary (83 points). These are the raw OSM counts, before overrides.
  - Axes: x = east (m), z = south (m).
  - `meta` holds bbox, centre and attribution.
- `data/landmarks.json`: `landmarks` (id, name, category, osm ids, position, optional labelHeight, info, note) and `quickTravel` (the jump list: name, landmark or position, stand, group, spawn, lookUp, note). Also has an empty `unmatched` array.
- `models/character.glb`: player model, RobotExpressive by Tomás Laulhé (CC0, from the three.js examples). Animations include Idle, Walking, Running and Jump.

### src/
- `main.js`:
  - Builds the scene, renderer, lights and base ground.
  - Loads everything in order: campus, boundary wall, gates, rooms, props, ground text, collision, player, maps, coordinates box, landmarks and jump list.
  - `goTo(jump)` (returns true or false) and `goToMapName(label)` for full-map clicks: a road name puts the player on the road facing along it; a place goes to its jump-list entry (same landmark id, or same name within 80 m), otherwise to `findFreeSpot`.
  - Also holds the Option+click inspector (uses `createInfoCard`), the M key, resize handling and the game loop (pauses while the full map is open).

**world/**
- `campus.js`: loads campus.json and applies overrides. It builds merged meshes, one per material (buildings by type, ground types, roads, footpaths, bridges). Also: `classifyBuilding`, `buildingGeometry` (supports `minHeight` for roof pieces) and building pick/highlight.
- `overrides.js`: every manual change to the OSM data. See section 4.
- `boundary.js`:
  - `insideCampus(data)`: only what is inside the boundary is built in 3D and drawn on the maps (`campus.shown` from campus.js).
  - `wallPieces` and `createBoundaryWall`: the wall, with openings at gates.
  - `WALL_HEIGHT = 3.5`.
- `gates.js`: the 7 gate structures (pillars, beam, name boards on both faces, open iron gate leaves, guard cabin) and their colliders. Board text is `name` plus optional `title`.
- `interiors.js`: CCD and CSC rooms (coloured wall, floor and ceiling layers, furniture, door name boards, colliders) and the "Security Office" board from `data.signs` (`EXIT_SIGN` style: navy, white text, gold border).
- `shapes.js`: helpers for coloured boxes, cylinders and ceiling panels merged into one mesh; frame matrices; canvas sign textures. Sign text shrinks to fit the board width.
- `props.js`: Tiranga at Himadri Circle (waving cloth), cycle stand roofs and bikes, stones (seeded rough rock shapes). Returns colliders.
- `groundText.js`: text painted on the ground: "MAIN ROAD" along the main road route (Main Gate to SAC Circle), ground names, road names.
- `environment.js`: trees, bushes and flower beds, placed by rules from the data (seeded, same every load).
  - Trees along both sides of drivable roads (Main Road every ~13 m, residential ~17 m, service ~24 m, with gaps), around grass edges, inside woods, and spread far apart on open ground. Five made-up looks: round (neem-like), column (Ashoka-like), flame (gulmohar-like, orange-red blossom), tall (eucalyptus-like), big (peepal-like).
  - Bushes in runs along road edges (green, trimmed hedge, flowering), flower beds in the gaps.
  - Never on roads, buildings, sports grounds, water or outside the boundary; clear of gates (12 m), props, rooms. `keepClear` strips (from `jumpViews` in main.js) keep every jump-list stand, the camera place behind it and the view ahead free of trees.
  - One merged mesh per 200 m tile (vertex colours, Lambert) plus one mesh of soft round shadows offset away from the sun.
  - Returns `trunks` (hexagons) for collision and sets `campus.shown.vegetation` (trees, bushes, beds) for the maps.
  - About 1350 trees, 2600 bushes, 140 flower beds, 550k vertices, built in ~200 ms.
- `roadMarkings.js`: white lane markings on roads with `markings` (Main Road): dashed centre line (3 m paint, 4.5 m gap, gap under "MAIN ROAD" text via `groundText.textSpots`), solid edge lines broken where another road or footpath joins at an angle.

**player/**
- `player.js`: loads the character (falls back to a capsule if the model is missing). Handles WASD movement relative to the camera, run, smooth turning, animation cross-fades and the Space jump (`JUMP_HEIGHT` 0.7 m, `GRAVITY` 20; a press counts if it is under 250 ms old; the Jump clip plays once, timed to the air time). `spawnAtGate` puts the player inside OSM gate ref 1, the Main Gate.
- `camera.js`: third-person follow camera with pointer lock and scroll zoom. Pulls in when a wall is in the way. Has `setBehind`, `setPitch` and `lookUp`.
- `collision.js`: grid collision (16 m cells, 0.4 m player radius, 0.2 m sub-steps). `trunks` option: tree trunks block the player but not the camera (h = 0).
  - Building footprints block; the player slides along walls.
  - Roof pieces over passages and lanes don't block walking but do block the camera, and their undersides act as ceilings.
  - The boundary blocks everywhere, gates included.
  - Wall pieces only stop the camera.
  - Also provides `raycastWalls` and `findFreeSpot`.

**game/**
- `places.js`: one list of every named thing, used by the 3D labels, the minimap and the full map. It covers landmarks, named buildings (pieces of one building merge into one place), grounds, roundabouts, rooms, stones, signs (Security Office, `fixedLabel`) and pois. It also groups named roads and exports geometry helpers (`pointInPolygon`, `centreOf`).
- `landmarks.js`: CSS2D floating labels. Landmarks show within 150 m, others within 100 m, fading with distance; labels come down in front of a building when you are close, except gate labels and fixed labels. The info card (within 15 m of a landmark, hides at 18 m) is switched off by `SHOW_INFO_CARD`; when on, it uses `card.js` and × dismisses it until you leave. Also builds the jump list from `quickTravel`.
- `missions.js`: **empty** (Phase 4).

**ui/**
- `mapDraw.js`: shared map drawing (campus picture, rooms, stones, gates, boundary, labels with overlap skipping, tiranga marker, player cone, north arrow). Holds the map colours. `drawLabels` returns the rectangles of the names it drew, so the full map can tell which name was clicked.
- `minimap.js`: 200 px map in the top right, north always up, 260 m across; click to open the full map.
- `fullmap.js`: full campus map with scroll zoom, drag, "Show me" and the mouse coordinates. Hovering a name draws an orange box; a press that moves under 5 px is a click and calls `onPick` (main.js `goToMapName`). On success the map closes; otherwise a notice says "Can't go to X: no open spot nearby".
- `coords.js`: "(x, y, z)" box under the minimap, plus `formatPosition`.
- `menu.js`: the "Jump to" list (top left) with collapsible groups (open state saved in localStorage). Order follows `quickTravel`; a group sits where its first member is. Background `rgba(20,24,32,0.4)`.
- `card.js`: `createInfoCard({ onClose })` returns `{ show, hide, element, visible }`. `show({ title, untitled, tag, color, rows, lines, note })`. Has its own small stylesheet (`.ic` classes) and a slide-in animation that respects reduced motion.
- `hud.js`: controls hint bar (bottom) and the speed slider (bottom right, saved in localStorage).
- `style.css`: **empty** (Phase 4).

---

## 4. Key decisions and values

### Map data
- OSM bounding box: south 28.538, west 77.181, north 28.552, east 77.202.
- Gate search box: 28.535, 77.175, 28.556, 77.205.
- Centre (origin): lat 28.5450, lon 77.1926. x = east metres, z = south metres.
- Campus boundary: the OSM area `amenity=university` named "Indian Institute of Technology Delhi".
- Height rule: the `height` tag, else `building:levels × 3.5 m`, else 10 m.
- Overrides: Main Building = 20 m, Rajdhani = 5 m.
- Attribution: "Map data © OpenStreetMap contributors" (ODbL).

### Colours
**Buildings** (3D and maps):

| Type | Colour | Hex |
|---|---|---|
| academic (default) | light grey-blue | `#b8c4d6` |
| hostel | brick | `#b5583c` |
| housing | beige | `#e3d3b0` |
| sports | white | `#f5f5f5` |
| food | amber | `#e8a33d` |

Building type comes from `classifyBuilding` in campus.js, which reads the **OSM tags and OSM name**, not names set in overrides.js. The `HOSTEL_NAMES` list there marks hostels by name; it is a TODO for the owner to verify. `kind` in overrides.js can set the type directly. Because of this, Jwalamukhi and Sahyadri (unnamed in OSM, named by the owner) are drawn grey, not brick. Claude offered to make them brick; the owner has not answered.

**Grounds and roads:**
- Grass `#6aa84f`, wood `#3f7a3a`, sports `#4c9a45`, water `#3a7bd5`.
- 3D roads use a canvas asphalt texture (dark grey `#34363a` with grit and patches); footpaths a light concrete tile texture. Both are laid in world metres (6 m per texture copy, `stripGeometry` UVs). Maps still use roads `#5a5a5a`, footpaths `#c9c9c9`.
- Main Road: single parts 8 m wide; merged parts as wide as the gap between the OSM halves + 5 m (8–18 m, about 15 m).
- Base ground `#9aa77a`. Sky background `#87ceeb`.
- Road widths (m): tertiary 8, residential 6, service 4, footway 2, path 1.5.

**Added objects:**
- Wall: cream `#d8c8a8`, 0.4 m thick, just outside the boundary line.
- Gates: pillars `#b4654a`, trim `#eadfc8`; name board navy `#16325c` with white text and a gold border.
- Security Office board: same navy, white text and gold `#d9b44a` border.
- CCD room: walls `#f4e7d4`, floor `#d6b48c`, ceiling `#fbf6ee`. CSC room: walls `#e6eef7`, floor `#a3acb5`.
- Info card: dark gradient, 300 px wide, 14 px corners, 3 px top line in the place's category colour (`CATEGORY_COLORS`).

### Lighting
- HemisphereLight (sky `#e6f0ff`, ground `#5a6b45`, intensity 1.6) plus a DirectionalLight (1.8) at (600, 1000, 400). No shadows yet.
- Faces that point down take the dark ground colour, so passage ceilings look dark olive. Room ceilings use up-facing normals to stay light (`shapes.js ceiling`).

### Player and camera
- Walk 4 m/s, run 8 m/s, acceleration 12, turn rate 10.
- Jump: 0.7 m high, gravity 20 m/s², about 0.5 s in the air.
- Model scaled to 1.75 m, cross-fade 0.25 s.
- Speed slider multiplies speed: minimum 1x, slider shows up to 10x by default, no hard maximum.
- Camera:
  - Distance 4–15 m, starts at 8.
  - Pitch -0.15 to 1.25, starts at 0.35; after a jump-list or map-click jump it is set to 0.2.
  - Looks at 1.5 m height, mouse sensitivity 0.0025, stays 0.3 m in front of walls.
- The full map pauses the game.

### Collision approach
- Building footprints as 2D polygons in a 16 m grid; player is a 0.4 m circle.
- The player is pushed out of walls, which makes them slide.
- Small sub-steps (0.2 m) stop fast movement from tunnelling.
- Passages, lanes and rooms are made by splitting a building into:
  - solid ground pieces, which block, and
  - roof pieces with `minHeight`, which the player walks under.
- Extra colliders (flag plinth, stones, gate pillars, gate leaves, cabins, tables, desks) are 2 m tall polygons.

### Overrides format
There is no `building-overrides.json`. All manual changes are in **`src/world/overrides.js`**, as exported constants applied by `applyOverrides(data)`:
- `HEIGHT_OVERRIDES` `{id: metres}`. `NAME_OVERRIDES` `{id: name}` (includes Jwalamukhi way/358870960, Staff Canteen/Naivedyam way/1088204566). `RENAMES` `{oldName: newName}` (includes "Rakesh Cafeteria" → "Delhi 16").
- `ROAD_NAME_ALIASES`: "IIT Delhi Main Road" → "Main Road", "S.S. Bhattnagar Circle" → "Jwala Circle", "North Ave" → "North Avenue".
- `REMOVED_BUILDINGS`: the Nescafe kiosk, the old OSM "Cafe Coffee Day" box inside Main Building, "Baqsa" (way/1097550742) and house "2A/05" (way/352448510).
- `REMOVED_POIS`: named points taken off the maps and labels: "Fabindia" (node/8252699196).
- `MERGED_BUILDINGS`: SCOOPS.
- `MERGED_GROUNDS`: `{ id, name, type, from: [OSM ids], polygon }`. The OSM grounds in `from` are removed and one ground with the hand-made polygon is added.
  - Lawn Tennis Ground: 7 courts, about 93 × 67 m.
  - Volleyball Ground: 3 courts, about 59 × 25 m.
  - Each polygon is a rectangle 3 m outside all its courts, along the courts' own direction.
- `MOVED_BUILDINGS`: the 5 Himadri pieces, offset (19.12, 27.12), coloured as hostel.
- `NEW_GROUNDS`: Mac Lawn, Kalyana Mandapam (grass, the road triangle inset 4 m).
- `NEW_ROADS`:
  - Blocks passage footpath.
  - JNU gate road extension.
  - Jia Sarai gate road: Doctors Residence Road extended from (-422.9, -159.9) to (-391.9, -176.3).
- `MAIN_ROAD` (applied by `applyMainRoad`): the two OSM one-way halves of Main Road on each side of Himadri Circle (pairs way/511884635 + way/511884636, and way/511884638 + way/578978302 + way/511884639) are merged into one road down the middle (`custom/main-road-west`, `custom/main-road-east`) with a width per point (`widths`). The halves and the small loop near the Main Gate (way/1161667494–97) get `hidden: true`: not drawn in 3D, on the maps or in road names, but still used by the "MAIN ROAD" route. Every other "IIT Delhi Main Road" piece gets `width: 8`. All of Main Road gets `markings: true`. `roadWidth(r)` in campus.js reads `widths`, `width` or the type.
- `STONES`: 4 rocks, each with centre, size, angle and seed.
- `CYCLE_STANDS`: way/1097553100.
- `NEW_BUILDINGS`: centre, size, angle, height. Currently Rajdhani only.
- `GATES`: owner's numbers and names, centre on the boundary, opening width, optional OSM node (`osm: null` for Jia Sarai Gate).
- `INTERIORS`:
  - Voids (rectangles in the Wind Tunnel's frame) cut out of Main Building and the Admin Building.
  - `a` = metres from Main Building's east face (0) to its west face (24.4); `s` = sideways, + = north.
  - Wind Tunnel frame: from (-12.51, -31.98) to (-35.32, -23.32). World x = fx + a·ux − s·uz, z = fz + a·uz + s·ux, with ux = -0.9349, uz = 0.3549.
  - Voids have a height, an optional `room`, `door` or `sign`, and there are footpaths along the lanes.
  - BT Lawn lane void: `a: [-30, 13.6], s: [-62, -59], height: 4, sign: 'Security Office'`.
  - A `sign` makes `exitSign()` find the outside wall where the lane comes out and put an entry in `data.signs` (name, x, z, wall normal, width, bottom). interiors.js draws it and places.js names it.
- `PASSAGES`: Wind Tunnel, openings at ±3.5 m, 5 m wide, 5 m high.
- `CORRIDORS`: Blocks passage, 4 m wide, 4 m high.
- `BRIDGES`: Central Library sky bridge with hand-set end points.

Rules followed:
- Only `name` changes, never OSM tags, so colours stay the same.
- IDs are OSM IDs (`way/…`, `relation/…`, `node/…`) or `custom/…`.

### Gates
These are the owner's numbering, which differs from OSM's `ref` numbers.

| Gate | Name | OSM node | Opening |
|---|---|---|---|
| Gate 1 | Main Gate | node/301037272 | 12 m |
| Gate 2 | IIT Market | node/3636401292 (OSM "Mehrauli Gate") | 9 m |
| Gate 3 | (no name) | node/10804284762 (OSM "Adchini Gate") | 9 m |
| Gate 4 | MBA | node/10049590724 (OSM "Vishwakarma Bhawan Gate") | 9 m |
| Gate 5 | JNU | node/5034101924 | 9 m |
| Gate 6 | RK Puram | node/5246568790 (OSM "Hostel Gate") | 9 m |
| Jia Sarai Gate | (no number) | none; end of Doctors Residence Road at (-391.9, -176.3) | 9 m |

- Other OSM gates (Katwaria Sarai, Metro Station, Sarvodaya Enclave) are not built.
- OSM's own "IITD Jia Sarai Gate" point (node/9867248184, at (-348.8, -230.3), where a footpath meets the wall) is unused. The owner placed Jia Sarai Gate where their road ends.
- The player still cannot leave the campus through a gate.

### Landmarks
`landmarks.json` holds 41 landmarks. Sahyadri Hostel, Jwalamukhi Hostel and Jia Sarai Gate were added on 10 Dec. Every `info` is "TODO: verify"; the owner fills in real facts.

**Matched from OSM** (Phase 3 list plus hostels):
- Main Building, Academic Complex East and West, Lecture Hall Complex (LHC), Dogra Hall, Central Library, Student Activity Centre (SAC).
- Athletic Ground, Mittal Sports Complex.
- Hostels: Satpura, Vindhyachal, Shivalik, Himadri, Udaigiri, Girnar, Aravali, Karakoram, Nilgiri, Kumaon, Dronagiri, Saptagiri, Zanskar, Nalanda.
- Himadri, Udaigiri, Girnar, Karakoram and Nilgiri are marked hostels from their name only (verify).
- "Hostel" and "New hostel" are outside the boundary (ISI campus?); they are not shown anywhere and not in the jump list.

**Added or fixed by hand:**
- Gates 1–6 (owner's names) and Jia Sarai Gate (`gate-jia-sarai`, owner's spot).
- Wind Tunnel (WindT), along OSM way/662293434.
- Bharti School.
- Rajdhani (custom building at OSM point "Rajdhani Chatkare Foods").
- Cycle Repair Shop.
- IITD Hospital (way/272259459, unnamed in OSM).
- SBI.
- Kailash Hostel (OSM point only; its building has no name; it is relation/5251101 per the owner).
- Sahyadri Hostel and Jwalamukhi Hostel (way/358870960, owner's ID, at (-839.4, -514.8)).

**Rooms and places that are not landmarks** but appear on the maps and in 3D: CCD (`custom/ccd`), CSC (`custom/csc`), Security Office (board), Stones, Mac Lawn, Kalyana Mandapam (ground), Lawn Tennis Ground, Volleyball Ground, Blocks 1–6, SCOOPS, BT Lawn, Delhi 16. Several are in the jump list by position.

### Missions
Planned in Phase 4, **not built**:
1. **"8 AM Class"**: start at a hostel, reach LHC within 3 minutes, with a countdown and a direction arrow.
2. **"Campus Treasure Hunt"**: collect 5 glowing spinning tokens near Central Library, SAC, Dogra Hall, Main Gate and Sports Complex, with a count shown.
3. **"Fresher's Tour"**: visit 6 landmarks in any order, with a checklist and a finish screen showing the time.

Missions should be a small array in `src/game/missions.js` built on trigger circles around landmark positions.

### Other things a new session would otherwise rediscover
- **The owner sends positions in the game's own coordinates**: the "(x, y, z)" box under the minimap, or the full map's mouse box (x east, z south). They send building IDs from Option+click.
- **The owner sends screenshots** with the coordinates box visible and describes the change in Hinglish ("ye jo saamne dikh raha hai..."). Read the minimap in the screenshot to find the place, then search campus.json near those coordinates.
- **Standing preference:** every new thing added must also appear on the minimap and full map (shape and name), and in 3D, without being asked.
- **Data oddity:** OSM's "Admin Building" (way/358757485, `layer=-1`) is one big outline around the south half of Main Building and the Mathematics Department. That is why the interior lanes cut through both buildings.
- **Map labels:** they skip overlapping names, most important first (landmarks, then roads, then bigger buildings). On the small minimap, some names hide; zooming the full map shows them.
- **Places outside the boundary:** nothing outside the boundary shows, in 3D or on the maps. Map drawing is clipped at the boundary line (`drawCampus` in mapDraw.js); names (3D and maps) are kept only inside it, except gate names.
- **Commits:** the owner approves every commit, push, install and config change with an AskUserQuestion Yes/No. Commit only when the owner asks. They sometimes answer "No" and give new tasks first; then wait until they ask again. File edits inside this repo need no confirmation (Claude memory rule).
- **After each working change:** run `npm run build`, check in the test copy with screenshots, reply in short Hinglish, and suggest a commit message.

---

## 5. Known bugs and rough edges

- **Duplicate names:** "Block 2" and "Mother Dairy" appear twice. Different OSM buildings have the same name more than 80 m apart (`src/game/places.js`).
- **Labels through walls:** 3D labels show through walls; for example, inside CCD you see labels of buildings outside. This is CSS2D overlay behaviour (`src/game/landmarks.js`).
- **Dark ceilings:** passage and lane ceilings (Wind Tunnel, Blocks passage, lanes to BT Lawn and LHC) look dark olive because of the hemisphere light's ground colour. Room ceilings are fixed; the others are not (`src/world/campus.js`, `src/main.js` lights).
- **Camera in tight spaces:** it pulls in very close in narrow lanes and rooms (`src/player/camera.js`, `src/player/collision.js`). The Udaigiri jump spot has only 2.6 m of camera room behind the player.
- **Grey hostels:** Jwalamukhi and Sahyadri are drawn grey (academic), because colours come from OSM tags (see Colours).
- **Himadri:** it was moved per the owner and now sits over a road junction; roads run under it (`overrides.js MOVED_BUILDINGS`).
- **Admin Building:** a solid 10 m box around Main Building's south half (OSM data). Only the lanes are cut through it.
- **Missing buildings in the west strip:** the fetch box's west edge (x ≈ -1134 m) is inside the boundary, which reaches x ≈ -1370 m. Buildings fully in that strip are not fetched (`scripts/fetch-osm.mjs`). Not checked.
- **Guesses the owner should confirm:**
  - "Mac Lawn" spelling (the sketch said "Mach Lawn").
  - Gate sizes and looks are a game choice, not measured.
  - Jia Sarai Gate's spot is the owner's choice, 70 m from OSM's gate point.
- **Gate leaves on narrow roads:** they block the road edges, but the road centre stays open (`src/world/gates.js`).
- **CLAUDE.md conflict:** CLAUDE.md says "Exteriors only. No building interiors", but the owner asked for the CCD and CSC rooms and lanes, so they exist.
- **Not verified:**
  - All landmark info is "TODO: verify".
  - 60 fps was never measured on a real MacBook Air M4; testing was in headless Chrome only.
  - The landmark card's × was tested only in the test copy with `SHOW_INFO_CARD` set to true for the test.
- **Build warning:** `npm run build` warns about a >500 kB chunk. Harmless.
- **Long OSM names** get cut with "…" on the maps; some have typos in OSM itself.

---

## 6. Asked for but not built yet, and parked ideas

**Waiting on the owner:**
- LSC: no OSM feature has that name. The owner needs to Option+click it and send the ID.
- Jwalamukhi and Sahyadri colour: make them brick (hostel)? Offered, no answer yet.
- When to switch the landmark info card back on (`SHOW_INFO_CARD = true`). The owner said "at the end".
- Feedback on the flag camera (camera looks up on the "Himadri Circle (Flag)" jump).
- Mac Lawn spelling.
- "Library" in the owner's jump list request was taken as Central Library (already in the list).
- Real facts for every landmark's info lines.
- Submission link: Vercel or a Claude artifact link (see section 8).

**Not built** (phase work): everything in Phase 4 except the maps, and all of Phases 5, 6 and 7 (see section 7).

**Parked or cancelled:**
- Making the 3D model in Blender: cancelled by the owner.
- Letting the player walk out through the gates: not asked for; outside is empty.
- Deploying to Vercel now: the owner said to wait until everything is built.

---

## 7. Next steps, in order, to the end of Phase 7

The deadline is tomorrow (11 Dec) noon IST, so time is short. The owner usually starts a session with a batch of small campus changes (screenshots and IDs); do those first, then ask which phase work to do. The owner decided **not to deploy until everything is built**. Suggested order (confirm with the owner):

1. **Owner's new campus changes** (if any), done the same way as before: overrides.js plus the jump list, and always on the maps.
2. **Phase 4, menus and missions:**
   - `src/ui/style.css`: one font, dark translucent style. Move the repeated inline styles there where it is easy.
   - Start menu (title "IIT Delhi Campus Explorer"): Free Roam button, mission list, controls help, credits.
   - Esc pause menu. Careful: Esc currently frees the mouse and closes the full map.
   - `src/game/missions.js`: the 3 missions above, as a data array with trigger circles. Tokens are spinning glowing meshes.
   - Mission HUD in `src/ui/hud.js`: current mission, timer, objective, notifications.
   - Add the mission target marker to the minimap and the full map.
3. **Phase 5, visuals at 60 fps:**
   - Three.js Sky with a late-afternoon sun to match the light; soft shadows only near the player.
   - Light fog.
   - ~~Trees~~ done (environment.js). Possible next: grass texture on the ground, sky, real sun shadows near the player, window texture on buildings.
   - Canvas window texture on walls and a flat roof colour.
   - Loading screen with progress.
   - stats.js behind `?debug`.
   - Optionally fix the dark passage ceilings at the same time.
4. **Switch the landmark info card back on** (`SHOW_INFO_CARD = true` in `src/game/landmarks.js`) when the owner says so.
5. **Phase 6, publish** (Vercel or artifact, see section 8):
   - Run `npm run build` and `npm run preview`. Check that campus.json, landmarks.json and character.glb load from the built site (paths use `import.meta.env.BASE_URL`).
   - Add the phone message "Best on a laptop with keyboard and mouse" on touch or small screens.
   - Add the credits: "Map data © OpenStreetMap contributors" and "Character: RobotExpressive by Tomás Laulhé (CC0)", in the start menu or a small corner link.
   - Vercel steps for the owner: New Project → import the GitHub repo → framework Vite → build `npm run build` → output `dist`.
6. **Phase 7, README.md:** one-line pitch, live link, GIF/screenshot placeholders, features, controls, how it was built with Claude Code (phases and rough times, from the git log), tech stack, credits and licences (OSM ODbL, character CC0).
7. **Demo video and submission form** (see section 8).

---

## 8. Deploy and submission status

- **GitHub:** https://github.com/Bhavishya-Singh-IITD/iitd_campus_game. Branch `main` is up to date; the latest pushed commit is `efa864a`.
- **Vercel:** not set up. There is no Vercel project, no link and no config in the repo. It is a plain static Vite build, so no config file should be needed. **The owner said on 10 Dec: don't put it on Vercel until everything is built.**
- **Claude artifact instead of Vercel:** the owner asked whether the submission form could take a Claude artifact link, since the submission is a Claude one. Claude said it is possible later, but must be checked first:
  - Pointer lock (mouse look) may be blocked inside the artifact frame. The game would need a drag-to-look fallback.
  - The game loads campus.json, landmarks.json and character.glb as separate files. They must load inside the artifact (multi-file publish of `dist/`, 1.6 MB in total, or inline the data).
  - The owner has to share the artifact link themselves from claude.ai.
  - Nothing has been published yet. Decide Vercel or artifact before step 5 of section 7.
- **Demo video:** not started. Good shots for it:
  - spawning at Gate 1;
  - walking through the Wind Tunnel into CCD and CSC, and out of the BT Lawn lane under the "Security Office" board;
  - the Blocks passage;
  - the Tiranga with the flag camera;
  - the full map with zoom, and clicking a name to go there;
  - the jump list, Jia Sarai Gate, and the Space jump.
- **Submission form:** not started. Its questions and requirements are not recorded in the repo; ask the owner for them. It will need at least the live link (Vercel or artifact), the GitHub link and the video.
