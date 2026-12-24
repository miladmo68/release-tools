import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp } from '../server/app.js';
import { JsonMixRepository } from '../server/repositories.js';

const { presets } = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));

const sample = { id: 'e2875127-a646-4911-b586-b4ef92ed95b1', name: 'Night Window', description: 'A quiet interval', color: '#C7B9E6', voices: { tone: 'warmth', pulse: 'drift', texture: 'rain' }, levels: { tone: 50, pulse: 20, texture: 40 }, duration: 25, createdAt: '2026-12-21T00:00:00.000Z' };

async function withServer(run) {
  const server = createApp(new JsonMixRepository(), presets).listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  try { return await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test('JSON repository keeps mixes in newest-first order and removes by id', async () => {
  const repo = new JsonMixRepository();
  assert.deepEqual(await repo.list(), []);
  await repo.put(sample);
  await repo.put({ ...sample, id: 'second' });
  assert.deepEqual((await repo.list()).map(item => item.id), ['second', sample.id]);
  assert.equal(await repo.remove(sample.id), true);
  assert.equal(await repo.remove(sample.id), false);
});

test('API validates and round-trips a saved mix without MongoDB', async () => withServer(async base => {
  assert.equal((await fetch(`${base}/api/health`)).status, 200);
  assert.deepEqual(await fetch(`${base}/api/presets`).then(response => response.json()), presets);
  const empty = await fetch(`${base}/api/mixes`).then(response => response.json());
  assert.deepEqual(empty, []);
  const malformed = await fetch(`${base}/api/mixes/${sample.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{' });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: 'Please send valid JSON.' });
  const oversized = await fetch(`${base}/api/mixes/${sample.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: ' '.repeat(21_000) });
  assert.equal(oversized.status, 413);
  assert.deepEqual(await oversized.json(), { error: 'The mix is too large.' });
  const bad = await fetch(`${base}/api/mixes/${sample.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...sample, duration: -1 }) });
  assert.equal(bad.status, 400);
  const mismatch = await fetch(`${base}/api/mixes/another-id`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sample) });
  assert.equal(mismatch.status, 400);
  const badVoice = await fetch(`${base}/api/mixes/${sample.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...sample, voices: { ...sample.voices, tone: 'unknown' } }) });
  assert.equal(badVoice.status, 400);
  assert.deepEqual(await fetch(`${base}/api/mixes`).then(response => response.json()), []);
  const saved = await fetch(`${base}/api/mixes/${sample.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sample) });
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), sample);
  assert.deepEqual(await fetch(`${base}/api/mixes`).then(response => response.json()), [sample]);
  assert.equal((await fetch(`${base}/api/mixes/${sample.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${base}/api/mixes/${sample.id}`, { method: 'DELETE' })).status, 404);
}));
