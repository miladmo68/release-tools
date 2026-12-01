const test = require("node:test");
const assert = require("node:assert/strict");
const { defaultOptions, makeWeek } = require("../.test-dist/plan.js");
const { parseSavedWeek, parseSessionLogs } = require("../.test-dist/storage.js");

test("a saved week restores the selected plan", () => {
  const week = makeWeek({ ...defaultOptions, days: 5, minutes: 35 });
  assert.deepEqual(parseSavedWeek(JSON.stringify(week)), week);
});

test("missing, corrupt and unsupported storage resets safely", () => {
  assert.equal(parseSavedWeek(null), null);
  assert.equal(parseSavedWeek("{broken"), null);
  assert.equal(parseSavedWeek(JSON.stringify({ options: { ...defaultOptions, days: 9 }, sessions: [] })), null);
});

test("tampered exercise IDs fall back to a valid prescription", () => {
  const week = makeWeek(defaultOptions);
  const original = week.sessions[0].items[0].exerciseId;
  week.sessions[0].items[0].exerciseId = "unrecognized";
  assert.equal(parseSavedWeek(JSON.stringify(week)).sessions[0].items[0].exerciseId, original);
});

test("session logs restore only sets that belong to the current plan", () => {
  const week = makeWeek(defaultOptions);
  const session = week.sessions[0];
  const exerciseId = session.items[0].exerciseId;
  const key = `${exerciseId}:1`;
  const entry = { key, exerciseId, setNumber: 1, reps: 8, loadKg: 24, done: true };
  const raw = JSON.stringify({ [session.id]: { sessionId: session.id, entries: { [key]: entry, "fake:1": { ...entry, key: "fake:1" } } } });
  assert.deepEqual(parseSessionLogs(raw, week)[session.id].entries, { [key]: entry });
  assert.deepEqual(parseSessionLogs("{broken", week), {});
});

test("invalid numeric log values are discarded", () => {
  const week = makeWeek(defaultOptions);
  const session = week.sessions[0];
  const exerciseId = session.items[0].exerciseId;
  const key = `${exerciseId}:1`;
  const raw = JSON.stringify({ [session.id]: { sessionId: session.id, entries: { [key]: { key, exerciseId, setNumber: 1, reps: 1000, loadKg: -2, done: true } } } });
  assert.deepEqual(parseSessionLogs(raw, week)[session.id].entries, {});
});
