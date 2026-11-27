// ShrineTech (Tekami) forge status pin text (src/shrinetech/forgePinCore.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pinPoint, pinText, cardLine, FORGE_STATUS_URL } from './shrinetech/forgePinCore.mjs';

const STATUS = {
  pin: { lat: 39.8, lon: -89.6, city: 'Springfield', label: 'Phoenix Forge' },
  cards: [
    { index: 0, missing: false, util: 41, tempC: 63, vramGiB: 20, totalGiB: 24, on: 'charsheet' },
    { index: 1, missing: true },
  ],
  workers: { count: 6, names: ['a', 'b', 'c', 'd', 'e'] },
  pods: { count: 1, usdHr: 0.22, spentUsd: 0.5 },
  updated: '2026-11-27T23:50:00Z',
};

test('forge pin: point only when the Planner gives one', () => {
  assert.deepEqual(pinPoint(STATUS), { lat: 39.8, lon: -89.6 });
  assert.equal(pinPoint({ pin: null }), null);
  assert.equal(pinPoint({ off: true, pin: null }), null);
  assert.equal(pinPoint({ pin: { lat: 99, lon: 0 } }), null);
  assert.equal(pinPoint({ pin: { lat: null, lon: 0 } }), null);
  assert.equal(FORGE_STATUS_URL, '/ge/__forge-status.json');
});

test('forge pin: card, worker, pod lines', () => {
  const { title, lines } = pinText(STATUS);
  assert.equal(title, 'Phoenix Forge · Springfield');
  assert.deepEqual(lines, [
    'Card 0 · 41% · 63 °C · 20/24 GB · charsheet',
    'Card 1 · not answering',
    'Workers: 6 (a, b, c, d, …)',
    'RunPod: 1 pod · $0.22/h · $0.50 so far',
    'updated 6:50 PM',
  ]);
  assert.equal(cardLine({ index: 1, util: 0, tempC: 30, vramGiB: 0, totalGiB: 24, on: null }), 'Card 1 · 0% · 30 °C · 0/24 GB · free');
  const empty = pinText({ pin: { lat: 1, lon: 1 }, cards: [], workers: { count: 0, names: [] }, pods: { count: 0 } });
  assert.deepEqual(empty.lines, ['Workers: none', 'RunPod: no pods']);
  assert.equal(pinText({ pin: { label: 'x\u0000y' } }).title, 'x y');
});

test('forge pin: one pinned world-overlay card at the city, ECEF position', async () => {
  const { pinEntry, cartesianFromDegrees } = await import('./shrinetech/forgePinCore.mjs');
  const e = pinEntry(STATUS);
  assert.equal(e.variant, 'card');
  assert.equal(e.pinned, true);
  assert.equal(e.title, 'Phoenix Forge · Springfield');
  assert.equal(e.details.length, 5);
  assert.equal(pinEntry({ pin: null }), null);
  const eq = cartesianFromDegrees(0, 0, 0);
  assert.ok(Math.abs(eq.x - 6378137) < 1e-6 && Math.abs(eq.y) < 1e-6 && Math.abs(eq.z) < 1e-6);
  const pole = cartesianFromDegrees(0, 90, 0);
  assert.ok(Math.abs(pole.z - 6356752.314) < 1);
});
