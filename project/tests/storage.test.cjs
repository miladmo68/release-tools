const test = require("node:test");
const assert = require("node:assert/strict");
const { defaultOptions, makeWeek } = require("../.test-dist/plan.js");
const { parseSavedWeek } = require("../.test-dist/storage.js");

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
