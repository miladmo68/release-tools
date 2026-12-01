const test = require("node:test");
const assert = require("node:assert/strict");
const { defaultOptions, makeWeek } = require("../.test-dist/plan.js");
const { setKey, sessionSets, updateLoggedSet, sessionProgress, sessionCsv } = require("../.test-dist/log.js");

const session = makeWeek(defaultOptions).sessions[0];

test("a session ledger creates one row for each prescribed set", () => {
  const entries = sessionSets(session);
  assert.equal(entries.length, session.items.reduce((total, item) => total + item.sets, 0));
  assert.equal(new Set(entries.map(entry => entry.key)).size, entries.length);
});

test("set values are validated and progress counts only completed rows", () => {
  const first = sessionSets(session)[0];
  const empty = { sessionId: session.id, entries: {} };
  const invalid = updateLoggedSet(empty, { ...first, reps: -1 });
  assert.equal(invalid, empty);
  const next = updateLoggedSet(empty, { ...first, reps: 8, loadKg: 20, done: true });
  assert.deepEqual(sessionProgress(session, next), { done: 1, total: sessionSets(session).length });
});

test("exports identify illustrative entries and values", () => {
  const first = sessionSets(session)[0];
  const log = updateLoggedSet({ sessionId: session.id, entries: {} }, { ...first, reps: 10, loadKg: 25, done: true });
  const csv = sessionCsv(session, log);
  assert.match(csv, /illustrative training log/);
  assert.match(csv, /,1,10,25,yes/);
  assert.equal(setKey(first.exerciseId, 1), first.key);
});
