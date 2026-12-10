import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { JsonDestinationRepository } from '../server/repositories.js';

async function withServer(callback) {
  const server = createApp(new JsonDestinationRepository()).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  try { await callback(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

test('JSON adapter exposes a substantial destination catalog', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/destinations`);
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.destinations.length, 7);
    assert.ok(payload.destinations.every((stop) => stop.intro && stop.region));
  });
});

test('search, kind and not-found paths return useful results', async () => {
  await withServer(async (base) => {
    const search = await (await fetch(`${base}/api/destinations?search=water`)).json();
    assert.ok(search.destinations.some((stop) => stop.id === 'seljalandsfoss'));
    const kind = await (await fetch(`${base}/api/destinations?kind=Geology`)).json();
    assert.deepEqual(kind.destinations.map((stop) => stop.id), ['thingvellir']);
    assert.equal((await fetch(`${base}/api/destinations/missing`)).status, 404);
  });
});

test('route endpoint calculates a valid brief and rejects invalid input', async () => {
  await withServer(async (base) => {
    const request = (route) => fetch(`${base}/api/routes/summary`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ route }) });
    const valid = await request([{ id: 'reykjavik', nights: 2 }, { id: 'vik', nights: 2 }]);
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).summary.nights, 4);
    const invalid = await request([{ id: 'vik', nights: 0 }]);
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error);
  });
});

test('plan endpoint dates each stop and validates arrival and route', async () => {
  await withServer(async (base) => {
    const request = (arrivalDate, route) => fetch(`${base}/api/routes/plan`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ arrivalDate, route }) });
    const route = [{ id: 'reykjavik', nights: 2 }, { id: 'vik', nights: 1 }];
    const valid = await request('2028-02-28', route);
    assert.equal(valid.status, 200);
    const payload = await valid.json();
    assert.equal(payload.summary.nights, 3);
    assert.equal(payload.timeline[0].endDate, '2028-02-29');
    assert.equal(payload.timeline[1].startDate, '2028-03-01');
    assert.equal((await request('2027-02-29', route)).status, 400);
    assert.equal((await request('', [{ id: 'missing', nights: 1 }])).status, 400);
  });
});

test('journey draft API creates, lists, updates and removes validated routes', async () => {
  await withServer(async (base) => {
    const request = (path, method, body) => fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const body = { arrivalDate: '2028-03-01', route: [{ id: 'reykjavik', nights: 2 }] };
    const invalid = await request('/api/journeys', 'POST', { ...body, route: [{ id: 'missing', nights: 1 }] });
    assert.equal(invalid.status, 400);
    const created = await request('/api/journeys', 'POST', body);
    assert.equal(created.status, 201);
    const { journey } = await created.json();
    assert.equal((await (await request('/api/journeys', 'GET')).json()).journeys.length, 1);
    assert.equal((await (await request(`/api/journeys/${journey.draftId}`, 'GET')).json()).journey.arrivalDate, '2028-03-01');
    const updated = await request(`/api/journeys/${journey.draftId}`, 'PUT', { ...body, route: [{ id: 'reykjavik', nights: 3 }] });
    assert.equal((await updated.json()).journey.route[0].nights, 3);
    assert.equal((await request('/api/journeys/missing', 'PUT', body)).status, 404);
    assert.equal((await request(`/api/journeys/${journey.draftId}`, 'DELETE')).status, 204);
    assert.equal((await request(`/api/journeys/${journey.draftId}`, 'GET')).status, 404);
  });
});

test('API rejects malformed and oversized JSON without a server error', async () => {
  await withServer(async (base) => {
    const malformed = await fetch(`${base}/api/journeys`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
    assert.equal(malformed.status, 400);
    const oversized = await fetch(`${base}/api/journeys`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ route: [], padding: 'x'.repeat(40_000) }) });
    assert.equal(oversized.status, 413);
  });
});
