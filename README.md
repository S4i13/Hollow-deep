# HOLLOW DEEP (v0.1 – Lobby)

WebXR game for Meta Quest 2 / 3 / 3S (runs in the Meta Quest Browser). No build step; three.js is vendored.

## Run it
WebXR needs HTTPS or localhost.
- **Quickest (USB):** `npm install`, `npm start` (serves the game AND multiplayer), then `adb reverse tcp:8080 tcp:8080` and open `http://localhost:8080` in the Quest Browser → **Enter VR**.
- **Online (needed for friends to join):** deploy to a Node host (see Multiplayer) and open its HTTPS URL on every headset.
- **Desktop preview:** open in a browser to see the loading screen and a slow lobby fly-around (use the Meta "Immersive Web Emulator" extension to test controllers).

## Controls
Swing your arms: touch the floor, walls, couch or stools with a hand and push/pull to move your body. Slam both hands down to jump, let go to keep momentum. Right stick: 30° snap turn.

## Layout
```
index.html, style.css      page + Enter VR button
src/main.js                boot
src/core/Game.js           renderer, XR rig, map switching, loading → lobby flow
src/core/registry.js       register('maps' | 'modes' | 'cosmetics', def)
src/content/index.js       ALL content registrations (add updates here)
src/maps/lobby.js          cozy lobby (+ COMING SOON sign, auto-lists registered modes)
src/maps/loading.js        HOLLOW DEEP loading screen
src/avatars/Monkey.js      procedural monkey (fur cosmetic colour, hats etc. later)
src/player/Player.js       avatar + gorilla locomotion + snap turn
vendor/                    three.js (refresh with `npm i three && npm run vendor`)
```

## Adding things later
- **Map:** create `src/maps/foo.js` exporting `{ id, create(game, onProgress) → { scene, spawn, radius, collide(p,r), update?(dt,t) } }`, then `register('maps', fooMap)`.
- **Game mode:** `register('modes', { id, name, status: 'live' })`; the lobby sign lists every `soon` mode automatically.
- **Cosmetic:** `register('cosmetics', { id, slot, name, color })`; equip with `player.setCosmetic(slot, id)`. New slots (hats, faces) attach in `Monkey.js`.
- Multiplayer/networking later: `Player.avatar.update(...)` already takes head + hand transforms only, so it can be driven from network data.

## Performance notes
Lambert/Basic materials only, no shadows, shared geometry, one instanced light string, max foveation, ~40 scene nodes in the lobby.

## Multiplayer (v0.2)
One Node process (`server/server.js`) serves the game files and relays poses over WebSocket (same port, so `wss://` just works behind HTTPS). Up to 16 players share the lobby; each sees the others as monkeys with name tags. Clients send head+hand poses 15x/sec and smooth the received ones.
- **Test locally:** `npm install && npm start`, `adb reverse tcp:8080 tcp:8080`, open `http://localhost:8080` on the Quest. Open a second tab/headset on the same server to see each other.
- **Deploy:** push to GitHub, create a *Web Service* on Render / Railway / Fly.io (build: `npm install`, start: `npm start`). They provide HTTPS and set `PORT`. Everyone opens the same URL.
- **Files:** `src/net/Net.js` (client + remote monkeys), `server/server.js` (relay). Player name is random `MonkeyNNNN`, saved in localStorage key `hd.name`.
- **Not yet:** voice chat, server-side game rules (needed for tag), moderation, multiple rooms.

## Native APK (Meta Quest)
The APK is a signed Android wrapper (Trusted Web Activity) that launches the hosted game as an immersive WebXR app, so the game code stays in this repo and **updates are just redeploys** (no new APK needed unless the package changes).
1. Deploy the project (see Multiplayer) so `https://YOUR-DOMAIN/manifest.webmanifest` works.
2. `npm install -g @meta-quest/bubblewrap-cli` (Node 18+), then in an empty folder:
   `bubblewrap init --manifest=https://YOUR-DOMAIN/manifest.webmanifest --metaquest` → choose **immersive** mode, pick a unique package id (e.g. `com.yourname.hollowdeep`), create a signing key and keep it safe.
3. `bubblewrap build` → `app-release-signed.apk`.
4. Put the package id and the key's SHA-256 fingerprint into `.well-known/assetlinks.json`, redeploy. **An immersive app will not launch if this check fails.**
5. Sideload: enable developer mode, `adb install app-release-signed.apk`. For the Horizon Store: create the app in the Meta Developer Dashboard and upload the APK (bump the version code each upload).

## Abandoned facility, flashlight, Hollow monkey (v0.3)
- **Enter VR → loading screen → facility.** Leaving VR (or the desktop preview) shows the lobby. A glowing **EXIT** ring at the east end of the facility corridor returns to the lobby; a **FACILITY** ring on the lobby's west wall goes back in. Any map can declare `portals: [{ pos, r, to }]`.
- **Flashlight:** right controller **B** toggles it (`src/player/Flashlight.js`; a warm SpotLight with soft shadows). The light always exists (intensity 0 when off) so toggling never causes a shader hitch.
- **Facility** (`src/maps/facility.js`, ~14×12 m): reception, corridor, storage, generator room, lab, supply closet, server room. Darkness is the `AMBIENT` / `FOG` constants at the top. Body collides with walls and tall props (`map.constrain`), hands push off everything.
- **Hollow monkey** (`src/avatars/HollowMonkey.js`): used in the facility via `map.playerModel = 'hollow'`; the classic monkey is untouched everywhere else. `createMonkey({ style: 'hollow' })`.
- Performance knob: if the facility drops frames on Quest 2, set `castShadow = false` in `Flashlight.js`.
- Multiplayer remote players only show in the lobby for now.

## GitHub
`.github/workflows/pages.yml` syntax-checks the code and deploys the game to **GitHub Pages** on every push to `main` (repo → Settings → Pages → Source: *GitHub Actions*). Pages is static, so it serves the game and the solo experience but cannot run the multiplayer server. For multiplayer, host `server/` on Render/Railway/Fly and set `window.HD_SERVER = "wss://your-server"` in `index.html` (the game then connects there from any host).
For the Quest APK, the origin root must serve `/.well-known/assetlinks.json`: that works for a user site repo (`USERNAME.github.io`) or a custom domain, **not** for a project site at `USERNAME.github.io/hollow-deep/`.
