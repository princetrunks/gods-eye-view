# FLEET-REPORT: God's Eye View → the ShrineTech hub "Tekami" (newest first)

## 2026-11-28 (fleet worker tekami-layers-1127: pin, open-in-place, keys; Planner task #5043)

**What works (tested)**
- **The Cesium token was never in use until now.** `serve.sh` called `creds` by name, and a systemd user unit's PATH has no
  `~/bin`. The old build's stamp ended in the hash of an empty string. Fixed: it now runs `$HOME/bin/creds`.
  Checked in headless Chromium on the real origin (projects.shrinetech.io/ge/): the ion endpoint for asset 2275207 (Google photoreal tiles) answers 200,
  and 770+ tile requests answer 200. Manhattan renders in 3D (board 639 › 🌐 Tekami).
- **AIS + FIRMS keys are wired.** `serve.sh` loads whichever of `AISSTREAM_API_KEY`, `NASA_FIRMS_MAP_KEY` (mapped to the
  `FIRMS_MAP_KEY` the app reads) and `FIRMS_MAP_KEY` are in the vault, through `creds env`, never a file. `gods-eye-keys.timer`
  (every 10 min, `shrinetech/keys-watch.sh`) restarts the app when key names or update times change, so a key added on the Credentials
  page is live within about 10 minutes. It reads names only, but every check is one line in the creds audit log (144 a day).
- **Forge status pin.** The Planner route `GET /ge/__forge-status.json` is owner only, answered by the Planner itself and never proxied. It is
  deployed at 663f297a8 and live-checked: 401 without a login, and with a login both cards, the workers and the pods. It shows both cards
  (load, °C, VRAM, the job-lock holder's NAME only, never its purpose), the running fleet workers, and open RunPod pods (cloud-jobpack ledger: a
  `rent` line with no `end`, so count, $/h and spent so far). The globe (`src/shrinetech/forgePin.js`) draws it as one pinned world-overlay card,
  refreshed every minute. **The pin is OFF**: no ShrineTech city is on the website or a public profile, so I did not guess. Set
  `TEKAMI_PIN_PLACE=<city>` in the Planner's server/.env (rounded to 0.1°; "lat,lon" never shows its digits), then restart pp-server.
  The board screenshot uses a DEMO location.
- **Lily (or any chat) opens the view.** `gods_eye` with layer `show`, or `open:true` on any layer, sends `gods_eye:open` to the owner's own
  logged-in pages only (`eventBus.sendTo`; a paired VR headset's socket is never picked). The page that is SHOWING that chat (the Lily page's
  live chat, or the open chat in Chat) opens the globe in a side panel. A plain click on any "Show on globe" link opens the same panel
  (ctrl/⌘ click still opens a new tab). Tested end to end: a headless owner session on a throwaway 🧪 chat (716, now archived), then the real
  `gods_eye show near Kyoto` with chat_id 716. The panel opened 2 s later at the Kyoto view.
- **Tests.** Planner server 3180 (0 failing; new tekamiPin.test.mjs, 8 tests), client 374 (0 failing), and the deploy gate passed both suites + smoke.
  GEV 16925 with 1 failing: `layerPanelContract` ("unchanged rows are not painted again"). It fails the same on the skin commit before my
  work (abb56255b), so it is not caused by the pin. The 3 architecture guards my first draft tripped (no Cesium labels, no Cesium outside
  src/render, no viewer reach) all pass after the port to the world-overlay host.

**Not done / untested**
- No pin city (above). Ships and fires stay keyless until the two keys exist. Not tried on a phone or in a real voice turn (the voice
  path calls the same `executeLilyTool` → `onOpen` that the test drove; the server test covers it).
- `h3-note` files only ComfyUI outputs, so the screenshots are on the board, not in My Hub.
- A mistake on my side, fixed: a `git checkout HEAD -- .` threw away my uncommitted port once. I rewrote it from the session; nothing
  pushed was affected. I also ran `pkill -P 0` by mistake while stopping my own headless browser: it matches no user process
  and was refused, so nothing was signalled. The browser was stopped by its own PIDs.

**Sign-up steps for Chuck (free)**
1. Ships: open https://aisstream.io, Sign In (GitHub login), API Keys, Create API key. In the Planner, Credentials, add
   `AISSTREAM_API_KEY`.
2. Fires: open https://firms.modaps.eosdis.nasa.gov/api/map_key/, enter your email, Submit. The MAP_KEY arrives by email. In Credentials, add
   `NASA_FIRMS_MAP_KEY`.
   Nothing else: within 10 minutes the key watcher restarts gods-eye with them.

**Needs Chuck (also in the form)**: the pin city, or keep it off.

**Rollback**: Planner `PP_TEKAMI_PIN=off` (status) / revert merge 663f297a8; GEV `git revert 75f9dfb15 25e4304a6`;
key watcher `systemctl --user disable --now gods-eye-keys.timer`.

## 2026-11-27 (fleet worker gods-eye-hub, Planner task #5043)

**What works (tested)**
- **Fork synced.** `princetrunks/gods-eye-view` had 0 commits of its own and was 5754 behind; it is now identical to upstream `main`
  (`gh repo sync`). Our work is on branch `shrinetech/hub` (pushed), so upstream stays mergeable.
- **Runs on the forge.** `~/apps/gods-eye`, `gods-eye.service` (user unit, enabled at boot), Vite preview on **127.0.0.1:8242 only**.
  It has no public hostname and no tunnel route. The port is listed in the Planner's `docs/forge-ports.md`. `shrinetech/serve.sh` rebuilds when the commit or
  the Cesium token changes. Memory cap 4G, CPUQuota 200%, Nice 10.
- **Outbound audit** (`shrinetech/OUTBOUND.md`, full host list `shrinetech/outbound-hosts.txt`). The code has no analytics SDK. Google Fonts is
  now **vendored** (24 files, 688 KB). OpenAI/Gemini voice, the AI HUD summary, Provider Settings and the app's `/mcp` are switched off or refused.
  A no-telemetry drop-in sits at `gods-eye.service.d/10-no-telemetry.conf`. It runs **keyless**: Esri imagery, no Cesium token yet.
- **Planner page `/gods-eye`** (owner only, nav item "Tekami") shows the app in a frame. The server proxies it at `/ge/` behind the login
  (pp_media cookie, Path=/ge). A small service worker at `/ge/__sw.js` sends the app's root paths (`/api`, `/assets`, `/cesium`) to `/ge/…`,
  so the app runs unchanged. A **Forge Apps → Web apps** tile links to the page. Checked in headless Chromium through the real
  route module: the globe and the skin load, with no init errors.
- **`gods_eye` tool for every chat model** (deferred read via `find_tools "flights near"`, plus the Planner MCP). Layers: flights, military, ships, satellites,
  iss, quakes, fires, fire_perimeters, cyclones, cameras, launches, military_sites, datacenters, dams, cables, brief, show. It answers
  with compact text plus a `https://projects.shrinetech.io/gods-eye?at=<view>` link. It is **refused** in client threads (579, MSPCFO 535, the
  FOCUS client thread, sovereign-guide chats, and chats scoped to client or sovereign projects). It is allowed in the Lab (581). Its results taint the turn.
- **Skin** (on the branch, in `public/shrinetech/`): the official ShrineTech mark (white, with wordmark), Tokyo Night accent, and the title "TEKAMI".
  The name lives only in `brand.json`.
- **Tests:** Planner server 3167 tests, 0 failed (new: `godsEye.test.mjs`, `godsEyeRedteam.test.mjs` with 77 kit payloads planted in feed
  rows). Client 373 tests, 0 failed. GEV's own suite: 16911 of 16922 passed with 1 failure, `draw.test.mjs`, which is flaky under load
  (it passes on its own on our branch twice and on upstream main).

**What does not work yet / untested**
- **Ships** need an AIS key and **fires** need a NASA FIRMS key. Without them the tool says so ("try again later" or "needs a key").
- Lily can call `gods_eye` and gets the link. There is no "open this page on her screen" action.
- The manifest fetch logs a 401 (cosmetic). The voice debug beacon lands on the Planner as a 404 (harmless).
- Not tested on a phone.

**Needs Chuck**
- Add **`CESIUM_ION_TOKEN`** (free Cesium ion community token, `assets:read`, URL-restricted) to Credentials. Then run
  `systemctl --user restart gods-eye` (it rebuilds with the token).
- Decisions (also posted as a form): the name (Tekami or another), and which ShrineTech layers come next.
- Optional keys if you want those layers: `AISSTREAM_API_KEY` (ships) and `FIRMS_MAP_KEY` (fires).

**Rollback:** `systemctl --user disable --now gods-eye`. For the Planner, revert merge `fleet/gods-eye-20261127`, or set `PP_GODS_EYE=off` to turn off the tool only.
