import test from 'node:test';
import assert from 'node:assert/strict';
import { JsonJourneyDraftRepository } from '../server/repositories.js';

const draft = { draftId: 'a1', arrivalDate: '2028-04-12', route: [{ id: 'reykjavik', nights: 2 }], updatedAt: '2026-12-10T00:00:00.000Z' };

test('JSON journey drafts support isolated save, list, read and delete', async () => {
  const repository = new JsonJourneyDraftRepository();
  assert.deepEqual(await repository.list(), []);
  const saved = await repository.save(draft);
  saved.route[0].nights = 4;
  assert.equal((await repository.get('a1')).route[0].nights, 2);
  assert.equal((await repository.list()).length, 1);
  assert.equal(await repository.delete('a1'), true);
  assert.equal(await repository.delete('a1'), false);
  assert.equal(await repository.get('a1'), null);
});
