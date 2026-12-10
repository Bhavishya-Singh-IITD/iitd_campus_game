# PROGRESS: IIT Delhi 3D Campus Game

Written 10 Dec 2026, after commit `e0b10fe`. This file replaces HANDOFF.md, which was written earlier in the day and is now out of date.
Deadline: **Friday 11 Dec 2026, 12:00 noon IST**.
Repo: https://github.com/Bhavishya-Singh-IITD/iitd_campus_game (branch `main`, everything pushed).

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
| 5 | Sky, shadows, fog, trees, window texture, loading screen, stats.js | Not started |
| 6 | Build check, Vercel deploy steps, phone message, credits | Not started (the code is on GitHub; no Vercel project yet) |
| 7 | README.md | Not started (README.md is 2 lines) |

**Where Phase 4 stopped:** the minimap (`src/ui/minimap.js`) and the full map (`src/ui/fullmap.js`, opened with M or by clicking the minimap) are finished and go beyond the prompt. After that, the owner switched to editing the campus and asked for many extra features (listed below), so nothing else from Phase 4 has been started:
- `src/game/missions.js` is an empty file.
- `src/ui/style.css` is an empty file.
- There is no start menu, pause menu or mission HUD.
- `src/ui/menu.js` currently holds the "Jump to" list, not the start menu.

**Extra features built at the owner's request (not part of any phase):**
- Option+click building inspector: shows name, OSM ID, type, height and position. The owner uses it to send building IDs.
- Speed slider (bottom right): minimum 1x, no maximum; double-click to type a value; `[` and `]` keys change it.
- Wind Tunnel: two walk-through openings across Main Building.
- Sky bridge at Central Library.
- Rajdhani building, SCOOPS (3 shops merged into one), cycle stand at Cycle Repair Shop.
- 40 m waving Tiranga at Himadri Circle.
- Text painted on the ground: "MAIN ROAD", ground names and road names.
- Jump list (top left), see-through, with "Hostels (17)", "Gates (6)" and "Blocks (6)" groups first, then 31 single places (owner's list of main places plus the other landmarks, BT Lawn and Delhi 16). The old "Gate 1 (Main Gate)" line at the top was removed (owner); Gate 1 is still under Gates. Main Building's jump spot is the owner's spot on BT Lawn (63.3, -23.2).
- Every name appears in 3D, on the minimap and on the full map.
- Player coordinates shown under the minimap.
- Full map shows the mouse position (top left).
- Everything outside the campus boundary is removed from 3D, and a 3.5 m boundary wall stands along the boundary.
- Sahyadri Hostel named. Himadri moved so it touches Kailash and Sahyadri.
- Mac Lawn added, plus a group of 4 stones.
- Walk-through passage from Block 2 to Block 6.
- 6 gates with openings in the wall.
- CCD room off the Wind Tunnel's left passage.
- Lane from the right passage through Main Building (and the Admin Building outline) to the south, with a side lane towards BT Lawn and a CSC computer room. The BT Lawn lane comes out 15% along the outside wall from its left (south) end as seen from BT Lawn (owner's choice, 10 Dec).
- Kalyana Mandapam: first a building, now an open grass ground filling the road triangle (owner's request).
- Full map: click any name (place or road) to go there; the name under the mouse gets an orange box.
- Space: a small jump (0.7 m, plays the model's Jump pose).
- Landmark info card switched off for now (`SHOW_INFO_CARD = false` in `landmarks.js`); the owner will turn it back on at the end.
- Info cards (`src/ui/card.js`): dark rounded card at the bottom left with a coloured top line, type tag, × button and a Copy button for building IDs. Used by the Option+click inspector and by the landmark card (× hides it until you walk away from that landmark).
- "Security Office" navy name board over the BT Lawn lane opening, on Admin Building's east face (`sign` on the void in `INTERIORS`; `exitSign` in overrides.js finds the wall; drawn in interiors.js; name on the maps and in 3D).
- Jwalamukhi Hostel = way/358870960 (owner's ID); landmark and in the Hostels list.
- Lawn Tennis Ground (7 small OSM courts merged) and Volleyball Ground (3 courts merged), north-west of SAC Circle (`MERGED_GROUNDS`).
- Jia Sarai Gate (7th gate): Doctors Residence Road carried on 35 m to the wall, gate at its end (owner's spot, not OSM's "IITD Jia Sarai Gate" point 70 m away).
- Removed everywhere: "Baqsa" (way/1097550742), house "2A/05" (way/352448510), "Fabindia" shop point (node/8252699196, `REMOVED_POIS`).
- Renamed: "Rakesh Cafeteria" → "Delhi 16"; way/1088204566 → "Staff Canteen/Naivedyam".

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

**Controls:**
- Click: look around with the mouse (pointer lock). Esc: free the mouse.
- WASD: move. Shift: run. Space: jump.
- Scroll: camera zoom. `[` and `]`: speed.
- M: full map (Esc, M or × closes it).
- Option+click a building: building info.

**How testing was done:** a copy of the project in the session scratchpad, with two hooks added to `main.js`:
- `window.__g` exposes player, collision, fullMap and camera.
- `window.__camOverride` sets the camera.

That copy ran on port 5182, and headless Chrome (`--remote-debugging-port=9333`) took screenshots through small Node CDP scripts. The scratchpad is temporary, so expect to recreate this. The real project has no test hooks.

---

## 3. File map

### Root
- `CLAUDE.md`: the owner's project rules. Read it every session.
- `PROGRESS.md`: this file.
- `HANDOFF.md`: older handoff in Hinglish from earlier on 10 Dec. Out of date; use PROGRESS.md.
- `index.html`: page shell; loads `src/main.js`.
- `package.json`: three ^0.187, vite ^8.4. Scripts: dev, build, preview, fetch-osm.
- `README.md`: placeholder, 2 lines (Phase 7 will replace it).
- `Phase/`: the owner's phase prompts and notes (`rough.txt`). Gitignored.

### scripts/
- `fetch-osm.mjs`: downloads OSM data from Overpass and writes `public/data/campus.json`. That file holds buildings, roads, grounds, named points (pois), the campus boundary and gates, all in local metres.

### public/
- `data/campus.json`: OSM data.
  - Contents: 697 buildings, 560 roads, 63 grounds, 107 pois, 17 gates and the boundary (83 points).
  - Axes: x = east (m), z = south (m).
  - `meta` holds bbox, centre and attribution.
- `data/landmarks.json`: `landmarks` (id, name, category, osm ids, position, optional labelHeight, info, note) and `quickTravel` (the jump list: name, landmark or position, stand, group, spawn, lookUp). Also has an empty `unmatched` array.
- `models/character.glb`: player model, RobotExpressive by Tomás Laulhé (CC0, from the three.js examples). Animations include Idle, Walking and Running.

### src/
- `main.js`:
  - Builds the scene, renderer, lights and base ground.
  - Loads everything in order: campus, boundary wall, gates, rooms, props, ground text, collision, player, maps, coordinates box, landmarks and jump list.
  - Also holds the Option+click inspector, the M key, resize handling and the game loop (pauses while the full map is open).

**world/**
- `campus.js`: loads campus.json and applies overrides. It builds merged meshes, one per material (buildings by type, ground types, roads, footpaths, bridges). Also: `classifyBuilding`, `buildingGeometry` (supports `minHeight` for roof pieces) and building pick/highlight.
- `overrides.js`: every manual change to the OSM data. See section 4.
- `boundary.js`:
  - `insideCampus(data)`: only what is inside the boundary is built in 3D; the maps still use all the data.
  - `wallPieces` and `createBoundaryWall`: the wall, with openings at gates.
  - `WALL_HEIGHT = 3.5`.
- `gates.js`: the 6 gate structures (pillars, beam, name boards on both faces, open iron gate leaves, guard cabin) and their colliders.
- `interiors.js`: CCD and CSC rooms. Coloured wall, floor and ceiling layers, furniture, door name boards, colliders.
- `shapes.js`: helpers for coloured boxes, cylinders and ceiling panels merged into one mesh; frame matrices; canvas sign textures.
- `props.js`: Tiranga at Himadri Circle (waving cloth), cycle stand roofs and bikes, stones (seeded rough rock shapes). Returns colliders.
- `groundText.js`: text painted on the ground: "MAIN ROAD" along the main road route (Main Gate to SAC Circle), ground names, road names.
- `environment.js`: **empty** (Phase 5: sky, fog, trees).

**player/**
- `player.js`: loads the character (falls back to a capsule if the model is missing). Handles WASD movement relative to the camera, run, smooth turning and animation cross-fades. `spawnAtGate` puts the player inside OSM gate ref 1, the Main Gate.
- `camera.js`: third-person follow camera with pointer lock and scroll zoom. Pulls in when a wall is in the way. Has `setBehind`, `setPitch` and `lookUp`.
- `collision.js`: grid collision (16 m cells, 0.4 m player radius, 0.2 m sub-steps).
  - Building footprints block; the player slides along walls.
  - Roof pieces over passages and lanes don't block walking but do block the camera, and their undersides act as ceilings.
  - The boundary blocks everywhere, gates included.
  - Wall pieces only stop the camera.
  - Also provides `raycastWalls` and `findFreeSpot`.

**game/**
- `places.js`: one list of every named thing, used by the 3D labels, the minimap and the full map. It covers landmarks, named buildings (pieces of one building merge into one place), grounds, roundabouts, rooms, stones and pois. It also groups named roads and exports geometry helpers (`pointInPolygon`, `centreOf`).
- `landmarks.js`: CSS2D floating labels. Landmarks show within 150 m, others within 100 m, fading with distance; labels come down in front of a building when you are close, except gate labels. The info card (within 15 m of a landmark, hides at 18 m) is switched off by `SHOW_INFO_CARD`. Also builds the jump list from `quickTravel`.
- `missions.js`: **empty** (Phase 4).

**ui/**
- `mapDraw.js`: shared map drawing (campus picture, rooms, stones, gates, boundary, labels with overlap skipping, tiranga marker, player cone, north arrow). Holds the map colours.
- `minimap.js`: 200 px map in the top right, north always up, 260 m across; click to open the full map.
- `fullmap.js`: full campus map with scroll zoom, drag, "Show me" and the mouse coordinates. Clicking a name calls `onPick` (main.js `goToMapName`): places in the jump list go to the list's stand, other places to the nearest open spot, roads onto the road facing along it.
- `coords.js`: "(x, y, z)" box under the minimap, plus `formatPosition`.
- `menu.js`: the "Jump to" list (top left) with collapsible groups (open state saved in localStorage). Order follows `quickTravel`; a group sits where its first member is.
- `card.js`: the info card (inspector and landmark card), with its own small stylesheet.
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

Building type comes from `classifyBuilding` in campus.js. The `HOSTEL_NAMES` list there marks hostels by name; it is a TODO for the owner to verify. `kind` in overrides.js can set the type directly.

**Grounds and roads:**
- Grass `#6aa84f`, wood `#3f7a3a`, sports `#4c9a45`, water `#3a7bd5`.
- Roads `#5a5a5a` (3D) and footpaths `#9e9e9e` (3D) / `#c9c9c9` (maps).
- Base ground `#9aa77a`. Sky background `#87ceeb`.
- Road widths (m): tertiary 8, residential 6, service 4, footway 2, path 1.5.

**Added objects:**
- Wall: cream `#d8c8a8`, 0.4 m thick, just outside the boundary line.
- Gates: pillars `#b4654a`, trim `#eadfc8`; name board navy `#16325c` with white text and a gold border.
- CCD room: walls `#f4e7d4`, floor `#d6b48c`, ceiling `#fbf6ee`. CSC room: walls `#e6eef7`, floor `#a3acb5`.

### Lighting
- HemisphereLight (sky `#e6f0ff`, ground `#5a6b45`, intensity 1.6) plus a DirectionalLight (1.8) at (600, 1000, 400). No shadows yet.
- Faces that point down take the dark ground colour, so passage ceilings look dark olive. Room ceilings use up-facing normals to stay light (`shapes.js ceiling`).

### Player and camera
- Walk 4 m/s, run 8 m/s, acceleration 12, turn rate 10.
- Model scaled to 1.75 m, cross-fade 0.25 s.
- Speed slider multiplies speed: minimum 1x, slider shows up to 10x by default, no hard maximum.
- Camera:
  - Distance 4–15 m, starts at 8.
  - Pitch -0.15 to 1.25, starts at 0.35; after a jump it is set to 0.2.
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
- `HEIGHT_OVERRIDES` `{id: metres}`. `NAME_OVERRIDES` `{id: name}`. `RENAMES` `{oldName: newName}`.
- `ROAD_NAME_ALIASES`: "IIT Delhi Main Road" → "Main Road", "S.S. Bhattnagar Circle" → "Jwala Circle", "North Ave" → "North Avenue".
- `REMOVED_BUILDINGS`: the Nescafe kiosk and the old OSM "Cafe Coffee Day" box inside Main Building.
- `MERGED_BUILDINGS`: SCOOPS. `MERGED_GROUNDS`: Lawn Tennis Ground, Volleyball Ground.
- `REMOVED_POIS`: named points taken off the maps and labels (Fabindia).
- `MOVED_BUILDINGS`: the 5 Himadri pieces, offset (19.12, 27.12), coloured as hostel.
- `NEW_GROUNDS`: Mac Lawn, Kalyana Mandapam. `NEW_ROADS`: Blocks passage footpath, JNU gate road extension.
- `STONES`: 4 rocks, each with centre, size, angle and seed.
- `CYCLE_STANDS`: way/1097553100.
- `NEW_BUILDINGS`: centre, size, angle, height. Currently Rajdhani only.
- `GATES`: owner's numbers and names, centre on the boundary, opening width.
- `INTERIORS`:
  - Voids (rectangles in the Wind Tunnel's frame) cut out of Main Building and the Admin Building.
  - `a` = metres from Main Building's east face (0) to its west face (24.4); `s` = sideways, + = north.
  - Voids have a height, an optional `room` or `door`, and there are footpaths along the lanes.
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

- Other OSM gates (Katwaria Sarai, Metro Station, Sarvodaya Enclave) are not built. OSM's own "IITD Jia Sarai Gate" point is unused; the owner placed Jia Sarai Gate elsewhere.
- The player still cannot leave the campus through a gate.

### Landmarks
`landmarks.json` holds 39 landmarks (Sahyadri Hostel added 10 Dec). Every `info` is "TODO: verify"; the owner fills in real facts.

**Matched from OSM** (Phase 3 list plus hostels):
- Main Building, Academic Complex East and West, Lecture Hall Complex (LHC), Dogra Hall, Central Library, Student Activity Centre (SAC).
- Athletic Ground, Mittal Sports Complex.
- Hostels: Satpura, Vindhyachal, Shivalik, Himadri, Udaigiri, Girnar, Aravali, Karakoram, Nilgiri, Kumaon, Dronagiri, Saptagiri, Zanskar, Nalanda.
- Himadri, Udaigiri, Girnar, Karakoram and Nilgiri are marked hostels from their name only (verify).
- "Hostel" and "New hostel" are outside the boundary (ISI campus?); they are labelled but not in the jump list.

**Added or fixed by hand:**
- Gates 1–6 (owner's names).
- Wind Tunnel (WindT), along OSM way/662293434.
- Bharti School.
- Rajdhani (custom building at OSM point "Rajdhani Chatkare Foods").
- Cycle Repair Shop.
- IITD Hospital (way/272259459, unnamed in OSM).
- SBI.
- Kailash Hostel (OSM point only; its building has no name; it is relation/5251101 per the owner).

**Rooms and places that are not landmarks** but appear on the maps and in 3D: CCD (`custom/ccd`), CSC (`custom/csc`), Stones, Mac Lawn, Kalyana Mandapam (ground), Blocks 1–6, SCOOPS, BT Lawn, Delhi 16. Several are in the jump list by position.

### Missions
Planned in Phase 4, **not built**:
1. **"8 AM Class"**: start at a hostel, reach LHC within 3 minutes, with a countdown and a direction arrow.
2. **"Campus Treasure Hunt"**: collect 5 glowing spinning tokens near Central Library, SAC, Dogra Hall, Main Gate and Sports Complex, with a count shown.
3. **"Fresher's Tour"**: visit 6 landmarks in any order, with a checklist and a finish screen showing the time.

Missions should be a small array in `src/game/missions.js` built on trigger circles around landmark positions.

### Other things a new session would otherwise rediscover
- **The owner sends positions in the game's own coordinates**: the "(x, y, z)" box under the minimap, or the full map's mouse box (x east, z south). They send building IDs from Option+click.
- **Standing preference:** every new thing added must also appear on the minimap and full map (shape and name), without being asked.
- **Data oddity:** OSM's "Admin Building" (way/358757485, `layer=-1`) is one big outline around the south half of Main Building and the Mathematics Department. That is why the interior lanes cut through both buildings.
- **Map labels:** they skip overlapping names, most important first (landmarks, then roads, then bigger buildings). On the small minimap, some names hide; zooming the full map shows them.
- **Places outside the boundary:** labels inside the boundary only, except gates. The maps still draw everything.
- **Commits:** the owner approves every commit, push, install and config change with a Yes/No question. File edits inside this repo need no confirmation (Claude memory rule).

---

## 5. Known bugs and rough edges

- **Duplicate names:** "Block 2" and "Mother Dairy" appear twice. Different OSM buildings have the same name more than 80 m apart (`src/game/places.js`).
- **Labels through walls:** 3D labels show through walls; for example, inside CCD you see labels of buildings outside. This is CSS2D overlay behaviour (`src/game/landmarks.js`).
- **Dark ceilings:** passage and lane ceilings (Wind Tunnel, Blocks passage, lanes to BT Lawn and LHC) look dark olive because of the hemisphere light's ground colour. Room ceilings are fixed; the others are not (`src/world/campus.js`, `src/main.js` lights).
- **Camera in tight spaces:** it pulls in very close in narrow lanes and rooms (`src/player/camera.js`, `src/player/collision.js`).
- **Himadri:** it was moved per the owner and now sits over a road junction; roads run under it (`overrides.js MOVED_BUILDINGS`).
- **Admin Building:** a solid 10 m box around Main Building's south half (OSM data). Only the lanes are cut through it.
- **Missing buildings in the west strip:** the fetch box's west edge (x ≈ -1134 m) is inside the boundary, which reaches x ≈ -1370 m. Buildings fully in that strip are not fetched (`scripts/fetch-osm.mjs`). Not checked.
- **Guesses the owner should confirm:**
  - "Mac Lawn" spelling (the sketch said "Mach Lawn").
  - Gate sizes and looks are a game choice, not measured.
- **Gate leaves on narrow roads:** they block the road edges, but the road centre stays open (`src/world/gates.js`).
- **CLAUDE.md conflict:** CLAUDE.md says "Exteriors only. No building interiors", but the owner asked for the CCD and CSC rooms and lanes, so they exist.
- **Not verified:** all landmark info is "TODO: verify". 60 fps was never measured on a real MacBook Air M4; testing was in headless Chrome only.
- **Build warning:** `npm run build` warns about a >500 kB chunk. Harmless.
- **Long OSM names** get cut with "…" on the maps; some have typos in OSM itself.

---

## 6. Asked for but not built yet, and parked ideas

**Waiting on the owner:**
- LSC: no OSM feature has that name. The owner needs to Option+click it and send the ID.
- Feedback on the flag camera (camera looks up on the "Himadri Circle (Flag)" jump).
- Mac Lawn spelling.
- "Library" in the owner's jump list request was taken as Central Library (already in the list).
- Real facts for every landmark's info lines.

**Not built** (phase work): everything in Phase 4 except the maps, and all of Phases 5, 6 and 7 (see section 7).

**Parked or cancelled:**
- Making the 3D model in Blender: cancelled by the owner.
- Hiding the outside-the-boundary parts on the maps: offered, not asked for.
- Letting the player walk out through the gates: not asked for; outside is empty.

---

## 7. Next steps, in order, to the end of Phase 7

The deadline is tomorrow noon. Recommended order: **deploy first, so a live link exists early**, then add features and redeploy. Confirm the order with the owner.

1. **Quick data fixes (5 min):** add the two names from `Phase/rough.txt` to `NAME_OVERRIDES` in overrides.js. Ask for the LSC and Jwalamukhi IDs if the owner has them.
2. **Phase 6, deploy:**
   - Run `npm run build` and `npm run preview`. Check that campus.json, landmarks.json and character.glb load from the built site (paths use `import.meta.env.BASE_URL`).
   - Add the phone message "Best on a laptop with keyboard and mouse" on touch or small screens.
   - Add the credits: "Map data © OpenStreetMap contributors" and "Character: RobotExpressive by Tomás Laulhé (CC0)". For now put them in the hint bar or a small corner link; later in the start menu.
   - Push, then give the owner step-by-step Vercel import steps: New Project → import the GitHub repo → framework Vite → build `npm run build` → output `dist`.
3. **Phase 4, menus and missions:**
   - `src/ui/style.css`: one font, dark translucent style. Move the repeated inline styles there where it is easy.
   - Start menu (title "IIT Delhi Campus Explorer"): Free Roam button, mission list, controls help, credits.
   - Esc pause menu. Careful: Esc currently frees the mouse and closes the full map.
   - `src/game/missions.js`: the 3 missions above, as a data array with trigger circles. Tokens are spinning glowing meshes.
   - Mission HUD in `src/ui/hud.js`: current mission, timer, objective, notifications.
   - Add the mission target marker to the minimap and the full map.
4. **Phase 5, visuals at 60 fps:**
   - Three.js Sky with a late-afternoon sun to match the light; soft shadows only near the player.
   - Light fog.
   - Instanced low-poly trees on grass and beside roads, never on buildings or roads; put them in `src/world/environment.js`.
   - Canvas window texture on walls and a flat roof colour.
   - Loading screen with progress.
   - stats.js behind `?debug`.
   - Optionally fix the dark passage ceilings at the same time.
5. **Redeploy** (push; Vercel rebuilds by itself once connected).
6. **Phase 7, README.md:** one-line pitch, live link, GIF/screenshot placeholders, features, controls, how it was built with Claude Code (phases and rough times, from the git log), tech stack, credits and licences (OSM ODbL, character CC0).
7. **Demo video and submission form** (see section 8).

---

## 8. Deploy and submission status

- **GitHub:** https://github.com/Bhavishya-Singh-IITD/iitd_campus_game. Branch `main` is up to date (latest pushed commit `e0b10fe`, plus the commit adding this file).
- **Vercel:** not set up. There is no Vercel project, no link and no config in the repo. It is a plain static Vite build, so no config file should be needed.
- **Demo video:** not started. Good shots for it:
  - spawning at Gate 1;
  - walking through the Wind Tunnel into CCD and CSC;
  - the Blocks passage;
  - the Tiranga with the flag camera;
  - the full map with zoom;
  - the jump list.
- **Submission form:** not started. Its questions and requirements are not recorded in the repo; ask the owner for them. It will need at least the live Vercel link, the GitHub link and the video.
