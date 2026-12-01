import { exerciseById } from "./catalog";
import { availableExercises, makeWeek } from "./plan";
import { setKey } from "./log";
import type { LoggedSet, PlanOptions, SessionLog, WeekPlan } from "./types";

export const STORAGE_KEY = "axis-form-training-week-v1";
export const LOG_STORAGE_KEY = "axis-form-training-log-v1";

export function parseSessionLogs(raw: string | null, week: WeekPlan): Record<string, SessionLog> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const saved = data as Record<string, unknown>;
    const logs: Record<string, SessionLog> = {};
    for (const session of week.sessions) {
      const value = saved[session.id];
      if (!value || typeof value !== "object") continue;
      const candidate = value as Partial<SessionLog>;
      if (candidate.sessionId !== session.id || !candidate.entries || typeof candidate.entries !== "object") continue;
      const entries: Record<string, LoggedSet> = {};
      for (const item of session.items) {
        for (let number = 1; number <= item.sets; number++) {
          const key = setKey(item.exerciseId, number);
          const entry = candidate.entries[key];
          if (entry?.key !== key || entry.exerciseId !== item.exerciseId || entry.setNumber !== number ||
              !Number.isInteger(entry.reps) || entry.reps < 0 || entry.reps > 100 ||
              !Number.isFinite(entry.loadKg) || entry.loadKg < 0 || entry.loadKg > 500 || typeof entry.done !== "boolean") continue;
          entries[key] = entry;
        }
      }
      logs[session.id] = { sessionId: session.id, entries };
    }
    return logs;
  } catch {
    return {};
  }
}

function validOptions(value: unknown): value is PlanOptions {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  return [3, 4, 5].includes(o.days as number) &&
    [35, 50, 65].includes(o.minutes as number) &&
    ["strength", "build"].includes(o.goal as string) &&
    ["full", "essentials"].includes(o.equipment as string);
}

export function parseSavedWeek(raw: string | null): WeekPlan | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const saved = value as Record<string, unknown>;
    if (!validOptions(saved.options) || !Array.isArray(saved.sessions)) return null;
    const base = makeWeek(saved.options);
    if (saved.sessions.length !== base.sessions.length) return null;
    const sessions = base.sessions.map((session, index) => {
      const incoming = (saved.sessions as unknown[])[index] as { id?: unknown; items?: unknown };
      if (incoming?.id !== session.id || !Array.isArray(incoming.items) || incoming.items.length !== session.items.length) return session;
      const items = session.items.map((item, slot) => {
        const candidate = (incoming.items as Array<{ exerciseId?: unknown }>)[slot]?.exerciseId;
        const original = exerciseById[item.exerciseId];
        const replacement = typeof candidate === "string" ? exerciseById[candidate] : undefined;
        if (!replacement || replacement.muscle !== original.muscle ||
            !availableExercises(saved.options as PlanOptions, original.muscle).some(e => e.id === candidate)) return item;
        return { ...item, exerciseId: replacement.id };
      });
      return { ...session, items };
    });
    return { ...base, sessions };
  } catch {
    return null;
  }
}
