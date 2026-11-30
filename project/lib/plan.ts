import { exerciseById, exercises } from "./catalog";
import type { Exercise, Focus, Muscle, PlanOptions, Prescription, Session, WeekPlan } from "./types";

export const defaultOptions: PlanOptions = { days: 4, goal: "build", equipment: "essentials", minutes: 50 };
const splits: Record<PlanOptions["days"], Focus[]> = {
  3: ["full body", "upper", "lower"],
  4: ["upper", "lower", "upper", "lower"],
  5: ["push", "pull", "lower", "upper", "full body"]
};
const targets: Record<Focus, Muscle[]> = {
  "full body": ["legs", "push", "pull", "legs", "core", "push"],
  upper: ["push", "pull", "push", "pull", "core", "push"],
  lower: ["legs", "legs", "legs", "core", "legs", "core"],
  push: ["push", "push", "push", "core", "push", "core"],
  pull: ["pull", "pull", "pull", "core", "pull", "core"]
};
const captions: Record<Focus, string> = {
  "full body": "The full-body anchor",
  upper: "Press and pull, in balance",
  lower: "Build from the ground up",
  push: "Press with intention",
  pull: "Own the return"
};

export function availableExercises(options: PlanOptions, muscle?: Muscle): Exercise[] {
  return exercises.filter(exercise =>
    (!muscle || exercise.muscle === muscle) &&
    (options.equipment === "full" || ["dumbbells", "bodyweight"].includes(exercise.kit))
  );
}

function prescription(exerciseId: string, goal: PlanOptions["goal"], slot: number): Prescription {
  const primary = slot === 0;
  return goal === "strength"
    ? { exerciseId, sets: primary ? 4 : 3, reps: primary ? "4–6" : "8–10", restSeconds: primary ? 120 : 75 }
    : { exerciseId, sets: primary ? 3 : 3, reps: primary ? "8–10" : "10–12", restSeconds: primary ? 90 : 60 };
}

function pick(muscle: Muscle, options: PlanOptions, used: Set<string>, offset: number): Exercise {
  const pool = availableExercises(options, muscle);
  if (!pool.length) throw new Error(`No movements available for ${muscle}`);
  for (let i = 0; i < pool.length; i++) {
    const item = pool[(offset + i) % pool.length];
    if (!used.has(item.id)) return item;
  }
  return pool[offset % pool.length];
}

export function makeWeek(options: PlanOptions): WeekPlan {
  if (![3, 4, 5].includes(options.days) || ![35, 50, 65].includes(options.minutes)) {
    throw new Error("Choose a supported training frequency and session length.");
  }
  const limit = options.minutes === 35 ? 4 : options.minutes === 50 ? 5 : 6;
  const sessions: Session[] = splits[options.days].map((focus, dayIndex) => {
    const used = new Set<string>();
    const items = targets[focus].slice(0, limit).map((muscle, slot) => {
      const exercise = pick(muscle, options, used, dayIndex + slot);
      used.add(exercise.id);
      return prescription(exercise.id, options.goal, slot);
    });
    return {
      id: `day-${dayIndex + 1}`,
      label: `Session ${String(dayIndex + 1).padStart(2, "0")}`,
      focus,
      subtitle: captions[focus],
      items,
      estimatedMinutes: options.minutes
    };
  });
  const muscleBalance = { legs: 0, push: 0, pull: 0, core: 0 };
  sessions.forEach(session => session.items.forEach(item => { muscleBalance[exerciseById[item.exerciseId].muscle] += item.sets; }));
  return { options, sessions, muscleBalance };
}

export function swapMovement(week: WeekPlan, sessionId: string, exerciseId: string): WeekPlan {
  const currentSession = week.sessions.find(session => session.id === sessionId);
  if (!currentSession || !currentSession.items.some(item => item.exerciseId === exerciseId)) return week;
  const current = exerciseById[exerciseId];
  if (!current) return week;
  const occupied = new Set(currentSession.items.map(item => item.exerciseId));
  const replacement = availableExercises(week.options, current.muscle).find(item => !occupied.has(item.id));
  if (!replacement) return week;
  return {
    ...week,
    sessions: week.sessions.map(session => session.id !== sessionId ? session : {
      ...session,
      items: session.items.map(item => item.exerciseId === exerciseId ? { ...item, exerciseId: replacement.id } : item)
    })
  };
}

export function totalSets(week: WeekPlan): number {
  return week.sessions.reduce((sum, session) => sum + session.items.reduce((n, item) => n + item.sets, 0), 0);
}
