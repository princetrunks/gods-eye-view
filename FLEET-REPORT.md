# FLEET-REPORT: God's Eye View → the ShrineTech hub "Tekami" (newest first)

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
