# HANDOFF: IIT Delhi 3D Campus Game

Likha gaya: 10 Dec 2026. Last commit: `f94f2e2` (branch `main`, GitHub par pushed). Ye file khud commit nahi hui hai.
Deadline: **Friday 11 Dec 2026, 12 noon IST**.
Repo: https://github.com/Bhavishya-Singh-IITD/iitd_campus_game

## 1. Goal aur stack
- Browser game: ek third-person character IIT Delhi campus ke 3D model mein ghoomta hai. Ye Claude Student Builds submission ke liye hai.
- Stack: Three.js 0.187, Vite 8, vanilla JS (ES modules). Koi backend nahi. Campus ka data OpenStreetMap (OSM) se aata hai. Deploy target Vercel hai.

## 2. Ab tak kya complete hua (sab commit aur push ho chuka)
- **Setup** (`9d0b9ed`): Vite project, `CLAUDE.md`, folder structure, GitHub. `Phase/` folder gitignored hai (user ke notes).
- **OSM campus**:
  - `scripts/fetch-osm.mjs` data laata hai aur `public/data/campus.json` banata hai: 697 buildings, 560 roads (naam aur id ke saath), 63 grounds, 107 named points, campus boundary, 17 gates.
  - `src/world/campus.js` merged 3D campus banata hai (11 draw calls).
- **Option+click building info**: kisi bhi building ka naam aur OSM id dikhata hai. User isi se IDs bhejta hai.
- **Overrides** (`src/world/overrides.js`):
  - Main Building 20 m.
  - Sky bridge: Central Library (way/272259457) se way/1097564977.
  - Nescafe hataya.
  - Wind Tunnel (WindT): Main Building ke aar-paar 2 walkable openings.
  - Rajdhani building.
  - SCOOPS: 3 buildings ko jod kar ek building.
  - Naam: way/272259459 = "IITD Hospital", "State Bank of India" = "SBI".
  - Cycle stand (way/1097553100).
  - Grounds ke naam.
- **Player**:
  - `src/player/player.js`: RobotExpressive model, walk 4 / run 8 m/s, smooth animations.
  - `src/player/camera.js`: pointer lock, zoom 4–15 m, deewar aaye to camera paas aa jaata hai.
  - `src/player/collision.js`: grid collision, deewar ke saath slide, campus boundary.
  - Spawn: IIT Main Gate.
- **Speed slider** (`src/ui/hud.js`, bottom-right): minimum 1x, koi max nahi, double-click se number edit, `[ ]` keys.
- **Landmarks**:
  - `public/data/landmarks.json`: 36 landmarks, info "TODO: verify".
  - `src/game/landmarks.js`: 3D mein floating naam (kul 97 labels), landmark se 15 m par info card.
- **Props** (`src/world/props.js`): Himadri Circle par 40 m ka lehrata Tiranga, Cycle Repair Shop ka stand (chhat aur cycles).
- **Zameen par likha text** (`src/world/groundText.js`): "MAIN ROAD" (Main Gate se SAC Circle tak), grounds ke naam (Red Square, Athletic, Hockey, Cricket, Football, BT Lawn waghera), road names sadak par.
- **Jump list** (`src/ui/menu.js`, top-left):
  - 11 jagahein: Main Gate, LHC, SAC Circle, Central Library, Jwala Circle, Himadri Circle (Flag), Rajdhani, Cycle Repair Shop, IITD Hospital, Bharti, SBI.
  - "Hostels (15)" group jo click par khulta aur band hota hai.
- **Minimap** (`src/ui/minimap.js`, top-right): static north-up, view cone, naam, chhota tiranga. Click karne par full map khulta hai.
- **Full map** (`src/ui/fullmap.js`): M dabao ya minimap click karo. Zoom, drag, "Show me" button. Map khula ho to game ruka rehta hai.
- **Saare naam ek jagah** (`src/game/places.js`): 3D, minimap aur full map teeno yahin se naam lete hain.
- **Flag camera**: "Himadri Circle (Flag)" par jump karte hi camera upar dekhta hai.

## 3. Adhoora kaam / kahan atka hai
- **LSC**: OSM mein is naam ki koi cheez nahi mili. User se Option+click karke ID chahiye.
- **Jwalamukhi hostel**: iski building ka OSM mein naam nahi hai. User se ID chahiye. Sabse paas ki naam-rahit building way/358870960 hai, par use bina pooche assume nahi kiya.
- **Flag camera**: user ne kaha tha "check karunga, sahi laga to theek". Unka feedback abhi nahi aaya.
- **`Phase/rough.txt`** mein user ke 2 naam likhe hain jo code mein **abhi nahi** hain: way/1088204566 = "Staff Canteen/Naivedyam", way/1097550738 = "Delhi 16".
- **Info text**: `landmarks.json` mein saari info "TODO: verify" hai. User khud bharega. Naye landmarks (IITD Hospital, SBI, Bharti, Kailash, Nalanda, Cycle Repair Shop) bhi isi mein hain.
- **Phase 4** (`Phase/Phase4.txt`): sirf minimap aur M wala bada map bane hain. Ye sab baaki hai: missions, mission HUD, start menu, pause menu, `style.css`. `src/game/missions.js`, `src/world/environment.js` aur `src/ui/style.css` abhi khaali files hain.
- **Phase 5**: sky, fog, shadows, trees, window texture, loading screen, stats.js. Ye shuru nahi hua.
- **Phase 6**: Vercel deploy, phone par message, menu mein credits. Ye shuru nahi hua. Repo mein koi Vercel config nahi hai.

## 4. Jo try kiya par kaam nahi kiya, aur kyun
- **Overpass API** (`overpass-api.de`, kumi) aksar busy ya 502 deta hai. Isliye fetch script retry karti hai aur 3 servers try karti hai. mail.ru wala server usually chal jaata hai.
- **Pehla sky bridge** "closest points" se automatic banaya tha. Wo galat jagah bana. Ab bridge ke dono end points haath se diye hain (`fromPoint` / `toPoint`).
- **Main road ke OSM pieces** aapas mein jude nahi hain. Isliye "MAIN ROAD" ka rasta road network par shortest path nikaal kar banaya (main road ko preference di).
- **Spawn**: pehle seedha gate ke point par spawn kiya to player gate ke peeche aa gaya, kyunki wo point boundary se ~10 m andar hai. Ab spawn gate se andar ki taraf step karke free jagah dhoondhta hai.
- **SCOOPS**: 3 buildings ki outline code se jod nahi paaye, kyunki unke edges bilkul same hain. Outline `overrides.js` mein haath se likhi hai.
- **"MAIN ROAD" text** screen par "ROAD MAIN" padha jaa raha tha. Fix: dono words swap kiye.
- **Jump list ke peeche** 3D labels chamak rahe the. Fix: list ki opacity 0.88, blur aur z-index 10.
- **Tiranga** east se patla (edge-on) dikh raha tha. Fix: 90° ghumaya. Rang feeke the, unhe emissive kiya.
- **Jump ke baad camera** zyada jhukta tha (pitch 0.35), to badi building aur uska naam kat jaata tha. Ab 0.2 hai.
- **Paas khade hone par** label chhat ke upar screen se bahar chala jaata tha. Ab paas aane par label neeche aa jaata hai.
- **Athletic Ground ka naam** track ke khaali hisse mein likhne wala logic galti se Hockey Ground par bhi lag gaya. Fix: ye sirf tab lagta hai jab andar wala ground chhota ho.
- **Nescafe** building hatane ke baad bhi uska OSM point naam dikha raha tha. Fix: hatayi gayi building se 8 m ke andar ke naam chhupa diye.
- **`THREE.Clock`** deprecated warning deta tha. Ab `THREE.Timer` use hota hai.
- **skillspector MCP** connect nahi hota (ENOENT). Isliye skill scan ka rule abhi follow nahi ho sakta.

## 5. Aage kya karna hai (priority order)
Ye order deadline ko dekh kar Claude ka suggestion hai. User se confirm karna.
1. **Deploy (Phase 6)**:
   - `npm run build` ke baad built site mein saare assets load hon, ye check karna.
   - Vercel import ke steps user ko batana.
   - "Map data © OpenStreetMap contributors" aur character credit dikhana.
   - Phone par "Best on a laptop with keyboard and mouse" message.
2. **User se pending jawab**: flag camera ka feedback, LSC ki ID, Jwalamukhi ki ID, `rough.txt` wale 2 naam.
3. **Phase 5 visuals**: sky, fog, trees, loading screen (demo video ke liye). 60 fps check karte rehna.
4. **Phase 4**: missions, start menu, pause menu.
5. User `landmarks.json` ki "TODO: verify" info bhare.

## 6. Important decisions aur unki wajah
- **Saare naam `places.js` ki ek list se aate hain**, taaki 3D, minimap aur full map mein ek jaise naam dikhein.
- **OSM data mein badlav `overrides.js` mein hote hain**, `campus.json` mein nahi. Wajah: `npm run fetch-osm` dobara chalane par bhi badlav bache rahein.
- **Naam badalte waqt sirf `name` badla jaata hai, OSM tags nahi.** Wajah: building ka rang (jo tags se aata hai) same rahe.
- **Grounds ke naam zameen par paint hote hain**, hawa mein label nahi (user ne Main Road jaisa maanga tha).
- **Sirf campus boundary ke andar ke naam dikhte hain**, bahar ki market ke naam nahi.
- **ISI ke "Hostel" / "New hostel"** boundary ke bahar hain. Unka label dikhta hai, par wo jump list mein nahi hain (wahan player ja nahi sakta).
- **Map par aliases** (user inhi naamon se bulata hai):
  - "S.S. Bhattnagar Circle" = "Jwala Circle"
  - "IIT Delhi Main Road" = "Main Road"
- **Minimap static aur north-up hai**, sirf view cone ghoomta hai. Sirf N ka laal arrow hai (user ki choice).
- **Full map khula ho to game pause hota hai.**
- **IIT Delhi ke facts kabhi invent nahi karte**: info mein "TODO: verify" likhte hain.
- **Character**: RobotExpressive by Tomás Laulhé (CC0), three.js examples se.

## 7. Known bugs / limitations
- Minimap chhota hai, isliye aapas mein takrane wale naam chhup jaate hain (zaroori naam pehle dikhte hain). Full map mein zoom karne par sab dikhte hain.
- "Block 2" aur "Mother Dairy" do-do baar dikhte hain (same naam, 80 m se zyada door).
- Kuch OSM naam lambe hain ya unmein typo hai (jaise "Focus inubation Center…", OSM mein hi typo). Map par aise naam "…" se kat jaate hain.
- Campus boundary west mein x ≈ -1370 m tak jaati hai, par fetch BBOX ka west edge x ≈ -1134 m par hai. Is patti mein poori tarah pade buildings fetch nahi hote. Wahan OSM mein buildings hain ya nahi, ye check nahi kiya.
- 60 fps ka check asli MacBook Air M4 par nahi hua. Testing sirf headless Chrome mein hui.
- Is waqt koi console error nahi hai, aur `npm run build` chalta hai.

## 8. Important files
| File | Kya karti hai |
|---|---|
| `CLAUDE.md` | Project rules (user ne diye). Har session padho. |
| `scripts/fetch-osm.mjs` | OSM se data laakar `campus.json` banati hai |
| `public/data/campus.json` | Buildings, roads, grounds, named points, boundary, gates (meters mein; x = east, z = south) |
| `public/data/landmarks.json` | Landmarks (naam, category, OSM id, position, info) aur `quickTravel` jump list (stand points, Hostels group, `lookUp`) |
| `public/models/character.glb` | Player model |
| `src/main.js` | Scene, renderer, game loop, sab cheezein jodta hai, Option+click inspector, M key |
| `src/world/overrides.js` | OSM ke upar haath ke badlav (heights, naam, remove, merge, naye buildings, Wind Tunnel, bridge) |
| `src/world/campus.js` | `campus.json` se 3D campus banata hai (merged), building pick/highlight |
| `src/world/props.js` | Tiranga, cycle stand |
| `src/world/groundText.js` | Zameen par "MAIN ROAD", ground names, road names |
| `src/player/player.js` | Movement, animation, spawn |
| `src/player/camera.js` | Third-person camera (`lookUp`, `setPitch`) |
| `src/player/collision.js` | Deewar, boundary, Wind Tunnel ki chhat, `findFreeSpot` |
| `src/game/places.js` | Saare naam ki ek list (landmarks, buildings, grounds, circles, named points, roads) |
| `src/game/landmarks.js` | 3D floating labels aur info card |
| `src/ui/mapDraw.js` | Minimap aur full map ki common drawing (campus, naam, tiranga, player, N) |
| `src/ui/minimap.js` / `src/ui/fullmap.js` | Chhota map / bada map |
| `src/ui/menu.js` | Jump list (top-left) |
| `src/ui/hud.js` | Controls hint, speed slider |
| `Phase/*.txt` | User ke phase-wise prompts aur notes (gitignored) |

## 9. Run / test kaise karein
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ banata hai; error nahi aana chahiye
npm run preview    # built site local par dekhne ke liye
npm run fetch-osm  # campus.json dobara banata hai (Overpass busy ho to thodi der baad try karo)
```
- **Controls**:
  - Click: mouse se dekhna. Esc: mouse free.
  - WASD: chalna. Shift: daudna.
  - Scroll: zoom. `[ ]`: speed.
  - M: map. Option+click: building info.
- **Testing kaise ki**: project ki ek copy scratchpad mein banayi, usmein `window.__g` hook joda, aur use port 5182 par chalaya. Phir headless Chrome + CDP (Node WebSocket) se screenshots liye.
  - Ye scripts temporary scratchpad mein hain (jaise `/private/tmp/claude-501/s/262252410369/scratchpad/cdp-features.mjs`). Reboot par mit sakti hain.
  - Asli project mein koi test hook nahi hai.
- Asli dev server (5173) background mein chal raha tha.

## 10. User ki preferences
- User code nahi likhta, saara code Claude likhta hai. Changes plain, short Hinglish mein samjhao.
- **Har change se pehle** (file edit/create/delete, commit, push, install, config) AskUserQuestion se Yes/No poocho. Sawal mein chhota sa batao kya badlega. "No" mile to ruko aur poocho kya badalna hai.
- **Language**: user ka message poora English mein ho to jawab poora English mein. Hindi ya Hinglish ho to Hinglish (Roman letters, Devanagari nahi).
- **Commit/push sirf jab user bole.** Har working feature ke baad commit message suggest karo. Message ke end mein: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Sirf wahi badlo jo user ne bola**: "sirf jo maine mark kiya hai, wo cheez change honi chahiye, baaki saari cheezein same rahein."
- **Buildings ki height aur nahi badhani** (user: "baaki koi building ki height wagairah nahi badhani hai").
- **Option+click info helper game ke end tak rehna chahiye.**
- **Facts invent mat karo.** Kisi building ya naam par doubt ho to assume mat karo, ID maango. User screenshots aur `way/...` IDs bhejta hai.
- **Speed slider**: sabse slow = original speed, upar koi limit nahi.
- **Skills/plugins**: install se pehle skillspector scan karo, aur install alag turn mein, user ki Yes ke baad hi.
- Rules ki poori list `~/.claude/CLAUDE.md` aur project `CLAUDE.md` mein hai.
