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

import { JourneyService } from '../server/service.js';
import { JsonDestinationRepository } from '../server/repositories.js';

test('journey service validates a draft before saving or replacing it', async () => {
  const drafts = new JsonJourneyDraftRepository();
  const service = new JourneyService(new JsonDestinationRepository(), drafts);
  const route = [{ id: 'reykjavik', nights: 2 }, { id: 'vik', nights: 1 }];
  await assert.rejects(() => service.saveDraft([{ id: 'unknown', nights: 1 }], ''), /invalid stop/);
  await assert.rejects(() => service.saveDraft(route, '2027-02-29'), /valid arrival date/);
  const saved = await service.saveDraft(route, '2028-02-29');
  assert.match(saved.draftId, /^[0-9a-f-]{36}$/);
  assert.equal((await service.getDraft(saved.draftId)).arrivalDate, '2028-02-29');
  assert.equal((await service.listDrafts()).length, 1);
  assert.equal(await service.saveDraft(route, '', 'missing'), null);
  const replaced = await service.saveDraft([{ id: 'reykjavik', nights: 3 }], '', saved.draftId);
  assert.equal(replaced.route[0].nights, 3);
  assert.equal(await service.deleteDraft(saved.draftId), true);
});
