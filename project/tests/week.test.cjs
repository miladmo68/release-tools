const test = require("node:test");
const assert = require("node:assert/strict");
const { createDay, toggleMoment } = require("../.test-dist/rhythm.js");
const { saveDay, storageKey } = require("../.test-dist/storage.js");
const { weekDates, weekEntries } = require("../.test-dist/week.js");

function memoryStore() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}

test("a seven-day strip starts on Monday across year boundaries", () => {
  assert.deepEqual(weekDates("2027-01-01"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.throws(() => weekDates("2027-02-30"));
});

test("weekly progress includes only valid saved days for this companion", () => {
  const storage = memoryStore();
  const day = createDay("2026-12-17", "fig");
  day.feeling = "quiet";
  saveDay(storage, toggleMoment(day, day.moments[0].id));
  saveDay(storage, createDay("2026-12-16", "juniper"));
  storage.setItem(storageKey("2026-12-18", "fig"), "broken");
  const entries = weekEntries(storage, "2026-12-17", "fig");
  assert.deepEqual(entries.map(entry => entry.saved), [false, false, false, true, false, false, false]);
  assert.equal(entries[3].completed, 1);
  assert.equal(entries[3].feeling, "quiet");
});
