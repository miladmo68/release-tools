const test = require("node:test");
const assert = require("node:assert/strict");
const { addMoment, copyDayTo, createDay, editMoment, findOpenSlot, formatTime, isDateKey, moveMoment, removeMoment, rhythmReport, toggleMoment } = require("../.test-dist/rhythm.js");

test("valid dates and readable clock labels", () => {
  assert.equal(isDateKey("2026-12-14"), true);
  assert.equal(isDateKey("2026-02-30"), false);
  assert.equal(formatTime(780), "1:00pm");
});

test("starter plan is sorted with a useful open window", () => {
  const report = rhythmReport(createDay("2026-12-14", "juniper"));
  assert.equal(report.count, 5);
  assert.equal(report.completed, 0);
  assert.ok(report.openWindow.includes("–"));
});

test("new moments cannot overlap or exceed the day", () => {
  const day = createDay("2026-12-14", "juniper");
  assert.deepEqual(addMoment(day, "brush", 540), { ok: false, reason: "That time overlaps another care moment." });
  assert.equal(addMoment(day, "brush", 22 * 60).ok, false);
  assert.equal(addMoment(day, "wand", 600).ok, false);
  const added = addMoment(day, "brush", 660);
  assert.equal(added.ok, true);
  assert.equal(added.day.moments.length, 6);
});

test("move, edit, complete and remove preserve plan rules", () => {
  const initial = createDay("2026-12-14", "fig");
  const id = initial.moments[0].id;
  assert.equal(moveMoment(initial, id, 600).ok, false);
  const moved = moveMoment(initial, id, 420);
  assert.equal(moved.ok, true);
  const edited = editMoment(moved.day, id, { title: "Breakfast bowl", duration: 30, note: "Fresh water too" });
  assert.equal(edited.ok, true);
  const done = toggleMoment(edited.day, id);
  assert.equal(rhythmReport(done).completed, 1);
  assert.equal(removeMoment(done, id).moments.length, 4);
});

test("open-time suggestion respects existing moments and duration", () => {
  const day = createDay("2026-12-14", "juniper");
  assert.equal(findOpenSlot(day, 35, 540), 495);
  assert.equal(findOpenSlot(day, 0), null);
  const full = { ...day, moments: [{ ...day.moments[0], minute: 360, duration: 960 }] };
  assert.equal(findOpenSlot(full, 15), null);
});

test("copying a rhythm preserves its times without carrying completion or notes", () => {
  const first = createDay("2026-12-14", "juniper");
  first.journal = "Yesterday was quieter.";
  const next = copyDayTo(toggleMoment(first, first.moments[0].id), "2026-12-15");
  assert.equal(next.date, "2026-12-15");
  assert.deepEqual(next.moments.map((moment) => moment.minute), first.moments.map((moment) => moment.minute));
  assert.equal(next.moments.some((moment) => moment.done), false);
  assert.equal(next.journal, "");
  assert.throws(() => copyDayTo(first, first.date));
});
