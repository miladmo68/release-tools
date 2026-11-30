const test = require("node:test");
const assert = require("node:assert/strict");
const { defaultOptions, makeWeek, swapMovement, availableExercises, totalSets } = require("../.test-dist/plan.js");
const { exerciseById } = require("../.test-dist/catalog.js");

test("three, four and five day splits have distinct session counts", () => {
  for (const days of [3, 4, 5]) {
    const week = makeWeek({ ...defaultOptions, days });
    assert.equal(week.sessions.length, days);
    assert.equal(new Set(week.sessions.map(session => session.id)).size, days);
  }
});

test("session length changes the movement count without empty sessions", () => {
  for (const [minutes, count] of [[35, 4], [50, 5], [65, 6]]) {
    const week = makeWeek({ ...defaultOptions, minutes });
    assert.ok(week.sessions.every(session => session.items.length === count));
  }
});

test("essentials mode excludes gym-only equipment", () => {
  const week = makeWeek({ ...defaultOptions, equipment: "essentials" });
  for (const session of week.sessions) for (const item of session.items)
    assert.ok(["bodyweight", "dumbbells"].includes(exerciseById[item.exerciseId].kit));
});

test("full gym introduces additional equipment choices", () => {
  assert.ok(availableExercises({ ...defaultOptions, equipment: "full" }).length > availableExercises(defaultOptions).length);
});

test("strength goal changes the primary prescription", () => {
  const build = makeWeek(defaultOptions).sessions[0].items[0];
  const strength = makeWeek({ ...defaultOptions, goal: "strength" }).sessions[0].items[0];
  assert.notEqual(build.reps, strength.reps);
  assert.ok(strength.restSeconds > build.restSeconds);
});

test("balance and set totals reflect every prescription", () => {
  const week = makeWeek(defaultOptions);
  assert.equal(Object.values(week.muscleBalance).reduce((sum, value) => sum + value, 0), totalSets(week));
});

test("swap changes one movement within the same muscle group", () => {
  const week = makeWeek(defaultOptions);
  const session = week.sessions[0];
  const first = session.items[0].exerciseId;
  const swapped = swapMovement(week, session.id, first);
  const next = swapped.sessions[0].items[0].exerciseId;
  assert.notEqual(next, first);
  assert.equal(exerciseById[next].muscle, exerciseById[first].muscle);
  assert.deepEqual(swapped.muscleBalance, week.muscleBalance);
  assert.equal(week.sessions[0].items[0].exerciseId, first);
});

test("unsupported options and unknown movements are handled safely", () => {
  assert.throws(() => makeWeek({ ...defaultOptions, days: 2 }), /supported/);
  const week = makeWeek(defaultOptions);
  assert.equal(swapMovement(week, "missing", "missing"), week);
});
