// ShrineTech (Tekami) forge status pin: one Cesium entity at the forge's city (Planner TEKAMI_PIN_PLACE, 0.1°), refreshed
// every minute from the Planner's owner-only /ge/__forge-status.json. Served without the Planner (127.0.0.1:8242 directly) the
// status is a 404 and nothing is drawn. Text: forgePinCore.mjs.
import * as Cesium from 'cesium';
import { FORGE_STATUS_URL, REFRESH_MS, pinPoint, pinText } from './forgePinCore.mjs';

const ACCENT = Cesium.Color.fromCssColorString('#7aa2f7');
const INK = Cesium.Color.fromCssColorString('#c0caf5');
const BG = Cesium.Color.fromCssColorString('#1a1b26').withAlpha(0.88);

/** Start the pin on `viewer`; returns the stop function. */
export function installForgePin(viewer, { fetchImpl = globalThis.fetch?.bind(globalThis), url = FORGE_STATUS_URL, intervalMs = REFRESH_MS } = {}) {
  if (!viewer?.entities || typeof fetchImpl !== 'function') return () => {};
  let head = null; let detail = null; let timer = null; let stopped = false;
  const render = () => { try { viewer.scene?.requestRender?.(); } catch { /* best effort */ } };
  const drop = () => {
    for (const e of [head, detail]) if (e) { try { viewer.entities.remove(e); } catch { /* gone */ } }
    head = null; detail = null; render();
  };
  const draw = (status) => {
    const pt = pinPoint(status);
    if (!pt) return drop();
    const { title, lines } = pinText(status);
    const position = Cesium.Cartesian3.fromDegrees(pt.lon, pt.lat, 0);
    if (!head) {
      head = viewer.entities.add({
        id: 'shrinetech-forge-pin',
        name: 'Phoenix Forge',
        position,
        point: { pixelSize: 11, color: ACCENT, outlineColor: INK, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: {
          text: title, font: '600 13px "Inter", system-ui, sans-serif', fillColor: ACCENT, showBackground: true, backgroundColor: BG,
          pixelOffset: new Cesium.Cartesian2(0, -18), verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      // The detail only when zoomed in to a continent or closer, so the world view stays clean.
      detail = viewer.entities.add({
        id: 'shrinetech-forge-pin-detail',
        position,
        label: {
          text: lines.join('\n'), font: '12px "JetBrains Mono", ui-monospace, monospace', fillColor: INK, showBackground: true, backgroundColor: BG,
          pixelOffset: new Cesium.Cartesian2(0, 14), verticalOrigin: Cesium.VerticalOrigin.TOP, horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 6_000_000), disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    } else {
      head.position = position; detail.position = position;
      head.label.text = title; detail.label.text = lines.join('\n');
    }
    render();
  };
  const tick = async () => {
    if (stopped) return;
    try {
      const r = await fetchImpl(url, { credentials: 'same-origin', headers: { accept: 'application/json' }, cache: 'no-store' });
      if (!r.ok) { drop(); return; }
      draw(await r.json());
    } catch { /* keep the last pin through a blip */ }
  };
  tick();
  timer = setInterval(tick, intervalMs);
  return () => { stopped = true; clearInterval(timer); drop(); };
}
