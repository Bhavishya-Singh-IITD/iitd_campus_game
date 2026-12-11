# IIT Delhi 3D Campus Game

At the start of every session, read PROGRESS.md before doing anything.

Browser game: a third-person character walks around a 3D model of the IIT Delhi campus.
The owner's own project, built for themselves: no deadline and no submission. Aim for the best quality.
The owner does not write code. You write all of it. Explain changes in plain, short Hinglish.

## Stack
- Three.js + Vite, vanilla JavaScript (ES modules). No React, no TypeScript, no backend.
- Campus geometry comes from OpenStreetMap, stored in public/data/campus.json (local meters).
- Deploy target: Vercel (static build from `npm run build`).

## Rules
- Keep the game running after every change. Never leave it broken between steps.
- One feature per file, following the folder structure in this file.
- Performance target: 60 fps on a MacBook Air M4 in Chrome. Merge static geometry, limit shadows.
- Exteriors only. No building interiors. No multiplayer in version 1.
- Never invent facts about IIT Delhi. Put TODO in info text the owner must verify.
- After each working feature, suggest a git commit message.

## Folder structure
iitd-campus-game/
├── CLAUDE.md                  # project ka context, Claude Code har baar padhega
├── index.html
├── package.json
├── scripts/
│   └── fetch-osm.mjs          # OSM data download + convert
├── public/
│   ├── data/campus.json       # buildings, roads, grounds (meters mein)
│   ├── data/landmarks.json    # naam, info, position
│   └── models/character.glb
└── src/
    ├── main.js                # scene, renderer, game loop
    ├── world/campus.js        # campus.json -> 3D buildings
    ├── world/environment.js   # sky, light, fog, trees
    ├── player/player.js       # movement + animation
    ├── player/camera.js       # third-person camera
    ├── player/collision.js    # building se takrana
    ├── game/landmarks.js      # labels + info card
    ├── game/missions.js       # missions ka logic
    └── ui/                    # hud.js, minimap.js, menu.js, style.css