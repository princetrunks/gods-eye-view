// ShrineTech (Tekami) forge status pin: one pinned card on the world-overlay host at the forge's city (Planner TEKAMI_PIN_PLACE,
// 0.1°), refreshed every minute from the Planner's owner-only /ge/__forge-status.json. Served without the Planner
// (127.0.0.1:8242 directly) the status is a 404 and nothing is drawn. Text and position: forgePinCore.mjs.
import {
  setOverlayEntries,
  setOverlaySourceVisible,
  clearOverlaySource,
} from '../overlays/worldOverlay.js';
import { FORGE_STATUS_URL, REFRESH_MS, pinEntry } from './forgePinCore.mjs';

export const FORGE_PIN_SOURCE_ID = 'shrinetech-forge-pin';

/** Start the pin; returns the stop function. */
export function installForgePin({ fetchImpl = globalThis.fetch?.bind(globalThis), url = FORGE_STATUS_URL, intervalMs = REFRESH_MS } = {}) {
  if (typeof fetchImpl !== 'function') return () => {};
  let stopped = false;
  const drop = () => { try { clearOverlaySource(FORGE_PIN_SOURCE_ID); } catch { /* host gone */ } };
  const tick = async () => {
    if (stopped) return;
    try {
      const r = await fetchImpl(url, { credentials: 'same-origin', headers: { accept: 'application/json' }, cache: 'no-store' });
      if (stopped) return;
      const entry = r.ok ? pinEntry(await r.json()) : null;
      if (!entry) return drop();
      setOverlayEntries(FORGE_PIN_SOURCE_ID, [entry]);
      setOverlaySourceVisible(FORGE_PIN_SOURCE_ID, true);
    } catch { /* keep the last pin through a blip */ }
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  return () => { stopped = true; clearInterval(timer); drop(); };
}
