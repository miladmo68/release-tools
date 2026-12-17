const test = require("node:test");
const assert = require("node:assert/strict");
const { createDay } = require("../.test-dist/rhythm.js");
const { clearDay, exportDay, loadDay, parseDay, savedDates, saveDay, storageKey } = require("../.test-dist/storage.js");

function memoryStore() {
  const data = new Map();
  return { get length() { return data.size; }, key: (index) => [...data.keys()][index] ?? null, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
}

test("saves a companion's day without crossing into another companion", () => {
  const storage = memoryStore();
  const day = createDay("2026-12-14", "juniper");
  saveDay(storage, day);
  assert.equal(loadDay(storage, day.date, "juniper").day.moments.length, 5);
  assert.equal(loadDay(storage, day.date, "fig").day.companionId, "fig");
  clearDay(storage, day.date, "juniper");
  assert.equal(storage.getItem(storageKey(day.date, "juniper")), null);
});

test("rejects malformed and overlapping stored data", () => {
  const day = createDay("2026-12-14", "fig");
  day.moments[1].minute = day.moments[0].minute;
  assert.equal(parseDay(JSON.stringify(day), day.date, "fig"), null);
  const storage = memoryStore();
  storage.setItem(storageKey(day.date, "fig"), "{bad json");
  assert.equal(loadDay(storage, day.date, "fig").recovered, true);
});

test("export names the fictional nature of the plan", () => {
  assert.match(exportDay(createDay("2026-12-14", "fig")), /Fictional demonstration data/);
});

test("downloaded days can be restored only to their own date and companion", () => {
  const day = createDay("2026-12-14", "fig");
  day.journal = "Enjoyed the window perch.";
  const file = exportDay(day);
  assert.equal(parseDay(file, day.date, "fig")?.journal, day.journal);
  assert.equal(parseDay(file, "2026-12-15", "fig"), null);
  assert.equal(parseDay(file, day.date, "juniper"), null);
});

test("recent pages list only valid saved days for the chosen companion", () => {
  const storage = memoryStore();
  saveDay(storage, createDay("2026-12-14", "juniper"));
  saveDay(storage, createDay("2026-12-16", "juniper"));
  saveDay(storage, createDay("2026-12-15", "fig"));
  storage.setItem(storageKey("2026-12-17", "juniper"), "broken");
  assert.deepEqual(savedDates(storage, "juniper"), ["2026-12-16", "2026-12-14"]);
});

test("day feeling is validated while older saved pages remain readable", () => {
  const day = createDay("2026-12-14", "fig");
  day.feeling = "calm";
  assert.equal(parseDay(JSON.stringify(day), day.date, "fig")?.feeling, "calm");
  const old = { ...day };
  delete old.feeling;
  assert.equal(parseDay(JSON.stringify(old), day.date, "fig")?.feeling, null);
  assert.equal(parseDay(JSON.stringify({ ...day, feeling: "unknown" }), day.date, "fig"), null);
});
