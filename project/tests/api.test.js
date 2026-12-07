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
