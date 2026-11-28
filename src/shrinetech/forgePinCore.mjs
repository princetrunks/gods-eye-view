// ShrineTech (Tekami) forge status pin, pure part: the Planner's /ge/__forge-status.json → the pin's label lines.
// The Planner answers it from local state only (services/tekamiPin.js); the point is city-level (0.1°). No pin → nothing drawn.

/** Where the status comes from: the Planner serves it beside the app under /ge/ (the path worker leaves /ge/__* alone). */
export const FORGE_STATUS_URL = '/ge/__forge-status.json';
export const REFRESH_MS = 60_000;

const txt = (v, max = 40) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);

/** A usable pin {lat, lon} from the status, or null. */
export function pinPoint(status) {
  const p = status?.pin;
  const lat = num(p?.lat); const lon = num(p?.lon);
  if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

/** One line per card: "Card 0 · 41% · 63 °C · 20/24 GB · charsheet". */
export function cardLine(c) {
  if (!c) return '';
  if (c.missing) return `Card ${c.index} · not answering`;
  const parts = [`Card ${c.index}`];
  if (num(c.util) != null) parts.push(`${Math.round(c.util)}%`);
  if (num(c.tempC) != null) parts.push(`${Math.round(c.tempC)} °C`);
  if (num(c.vramGiB) != null) parts.push(`${c.vramGiB}${num(c.totalGiB) != null ? `/${c.totalGiB}` : ''} GB`);
  parts.push(c.on ? txt(c.on) : 'free');
  return parts.join(' · ');
}

/** The status → {title, lines}: title = "Phoenix Forge · <city>", lines = cards, workers, pods, time. */
export function pinText(status, { timeZone = 'America/New_York' } = {}) {
  const pin = status?.pin || {};
  const title = [txt(pin.label || 'Phoenix Forge'), txt(pin.city, 40)].filter(Boolean).join(' · ');
  const lines = (Array.isArray(status?.cards) ? status.cards : []).slice(0, 4).map(cardLine).filter(Boolean);
  const w = status?.workers || {};
  const names = (Array.isArray(w.names) ? w.names : []).slice(0, 3).map((n) => txt(n, 22)).filter(Boolean);
  const count = num(w.count) ?? names.length;
  lines.push(`Workers: ${count || 'none'}${names.length ? ` (${names.join(', ')}${count > names.length ? ', …' : ''})` : ''}`);
  const pods = status?.pods || {};
  const pc = num(pods.count) || 0;
  lines.push(pc ? `RunPod: ${pc} pod${pc === 1 ? '' : 's'} · $${(num(pods.usdHr) || 0).toFixed(2)}/h · $${(num(pods.spentUsd) || 0).toFixed(2)} so far` : 'RunPod: no pods');
  const t = Date.parse(status?.updated || '');
  if (Number.isFinite(t)) {
    let when;
    try { when = new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone }); } catch { when = new Date(t).toISOString().slice(11, 16); }
    lines.push(`updated ${when}`);
  }
  return { title, lines };
}

/** WGS84 lat/lon (degrees, height m) → Earth-fixed Cartesian {x, y, z} in metres (what the world-overlay host anchors to). */
export function cartesianFromDegrees(lon, lat, height = 0) {
  const a = 6378137.0; const e2 = 6.69437999014e-3;
  const φ = (lat * Math.PI) / 180; const λ = (lon * Math.PI) / 180;
  const s = Math.sin(φ); const c = Math.cos(φ);
  const n = a / Math.sqrt(1 - e2 * s * s);
  return { x: (n + height) * c * Math.cos(λ), y: (n + height) * c * Math.sin(λ), z: (n * (1 - e2) + height) * s };
}

/** The status → one world-overlay card entry (or null: no pin). */
export function pinEntry(status) {
  const pt = pinPoint(status);
  if (!pt) return null;
  const { title, lines } = pinText(status);
  return {
    id: 'forge',
    position: cartesianFromDegrees(pt.lon, pt.lat, 0),
    variant: 'card',
    title,
    details: lines,
    accent: '#7aa2f7',
    pinned: true,
    priority: 10,
    accessibilityLabel: `${title}. ${lines.join('. ')}`,
  };
}
