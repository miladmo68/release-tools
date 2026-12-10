import test from 'node:test';
import assert from 'node:assert/strict';
import { addStop, buildTimeline, formatTripBrief, getPacingNotes, isValidArrivalDate, isValidRoute, moveStop, parseJourneyFile, parseRouteFile, removeStop, serializeJourney, serializeRoute, setNights, summarizeRoute } from '../src/route.js';

const catalog = new Map([
  { id: 'reykjavik', name: 'Reykjavik', latitude: 64.14, longitude: -21.94, nightly: 200, suggestedNights: 2 },
  { id: 'vik', name: 'Vik', latitude: 63.42, longitude: -19.01, nightly: 250, suggestedNights: 1 },
  { id: 'vestrahorn', name: 'Vestrahorn', latitude: 64.27, longitude: -14.97, nightly: 300, suggestedNights: 2 },
].map((stop) => [stop.id, stop]));
const initial = [{ id: 'reykjavik', nights: 2 }, { id: 'vik', nights: 1 }];

test('route must start in Reykjavík and use unique known stops', () => {
  assert.equal(isValidRoute(initial, catalog), true);
  assert.equal(isValidRoute([{ id: 'vik', nights: 1 }], catalog), false);
  assert.equal(isValidRoute([...initial, initial[1]], catalog), false);
  assert.equal(isValidRoute([{ id: 'reykjavik', nights: 5 }], catalog), false);
});

test('adding a stop uses its suggested stay and ignores duplicates', () => {
  const added = addStop(initial, 'vestrahorn', catalog);
  assert.equal(added[2].nights, 2);
  assert.equal(addStop(added, 'vik', catalog), added);
});

test('fixed arrival cannot move or be removed', () => {
  assert.equal(moveStop(initial, 'reykjavik', 1, catalog), initial);
  assert.equal(removeStop(initial, 'reykjavik', catalog), initial);
});

test('moving and adjusting nights preserve valid structure', () => {
  const added = addStop(initial, 'vestrahorn', catalog);
  assert.deepEqual(moveStop(added, 'vestrahorn', -1, catalog).map((s) => s.id), ['reykjavik', 'vestrahorn', 'vik']);
  assert.equal(setNights(added, 'vik', 3, catalog)[1].nights, 3);
  assert.equal(setNights(added, 'vik', 0, catalog), added);
});

test('summary totals nights, stay guide and straight-line span', () => {
  const result = summarizeRoute(initial, catalog);
  assert.equal(result.nights, 3);
  assert.equal(result.estimatedStay, 650);
  assert.equal(result.legs.length, 1);
  assert.ok(result.indicativeKm > 100);
});

test('route backup round-trips and strips untrusted extra data', () => {
  const text = serializeRoute(initial, catalog);
  assert.deepEqual(parseRouteFile(text, catalog), initial);
  const tampered = JSON.stringify({ format: 'driftline-route', version: 1, route: [{ id: 'reykjavik', nights: 1, secret: 'ignored' }] });
  assert.deepEqual(parseRouteFile(tampered, catalog), [{ id: 'reykjavik', nights: 1 }]);
});

test('route backup rejects malformed, unknown and oversized files', () => {
  assert.throws(() => parseRouteFile('{', catalog), /JSON/);
  assert.throws(() => parseRouteFile(JSON.stringify({ format: 'driftline-route', version: 1, route: [{ id: 'missing', nights: 1 }] }), catalog), /valid Driftline/);
  assert.throws(() => parseRouteFile(' '.repeat(16_385), catalog), /16 KB/);
});

test('timeline respects order, nights and incoming legs', () => {
  const route = [...initial, { id: 'vestrahorn', nights: 2 }];
  const timeline = buildTimeline(route, catalog);
  assert.deepEqual(timeline.map(({ startDay, endDay }) => [startDay, endDay]), [[1, 2], [3, 3], [4, 5]]);
  assert.equal(timeline[0].incomingKm, 0);
  assert.ok(timeline[2].incomingKm > timeline[1].incomingKm);
  assert.equal(timeline.at(-1).endDay, summarizeRoute(route, catalog).nights);
});

test('calendar dates follow nights across month and leap-year boundaries', () => {
  assert.equal(isValidArrivalDate('2028-02-29'), true);
  assert.equal(isValidArrivalDate('2027-02-29'), false);
  assert.equal(isValidArrivalDate('2027-13-02'), false);
  assert.equal(isValidArrivalDate('2027-2-02'), false);
  const timeline = buildTimeline(initial, catalog, '2028-02-28');
  assert.deepEqual(timeline.map(({ startDate, endDate }) => [startDate, endDate]), [['2028-02-28', '2028-02-29'], ['2028-03-01', '2028-03-01']]);
  assert.throws(() => buildTimeline(initial, catalog, '2027-02-29'), /Invalid arrival/);
});

test('journey backup keeps the date and opens legacy route files', () => {
  assert.deepEqual(parseJourneyFile(serializeJourney(initial, '2028-02-28', catalog), catalog), { route: initial, arrivalDate: '2028-02-28' });
  assert.deepEqual(parseJourneyFile(serializeRoute(initial, catalog), catalog), { route: initial, arrivalDate: '' });
  assert.throws(() => serializeJourney(initial, '2027-02-29', catalog), /Invalid journey/);
  assert.throws(() => parseJourneyFile(JSON.stringify({ format: 'driftline-route', version: 2, route: initial, arrivalDate: '2027-02-29' }), catalog), /valid Driftline journey/);
});

test('pacing notes identify long map spans and consecutive short stays', () => {
  const route = [{ id: 'reykjavik', nights: 2 }, { id: 'vik', nights: 1 }, { id: 'vestrahorn', nights: 1 }];
  const notes = getPacingNotes(route, catalog);
  assert.ok(notes.some((note) => note.message.includes('straight line')));
  assert.ok(notes.some((note) => note.message.includes('2 one-night stops')));
  assert.deepEqual(getPacingNotes([{ id: 'reykjavik', nights: 2 }], catalog), []);
});

test('trip brief includes dated chapters, pacing and honest simulation copy', () => {
  const text = formatTripBrief(initial, '2028-02-28', catalog);
  assert.match(text, /Reykjavik — Days 1–2 · 2028-02-28 to 2028-02-29 · 2 nights/);
  assert.match(text, /Vik — Day 3 · 2028-03-01 · 1 night/);
  assert.match(text, /No booking, quote or reservation has been made/);
  assert.match(formatTripBrief(initial, '', catalog), /Arrival: date to be chosen/);
});
