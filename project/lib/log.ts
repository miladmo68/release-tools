import { exerciseById } from "./catalog";
import type { LoggedSet, Session, SessionLog } from "./types";

export function setKey(exerciseId: string, setNumber: number): string {
  return `${exerciseId}:${setNumber}`;
}

export function sessionSets(session: Session, log?: SessionLog): LoggedSet[] {
  return session.items.flatMap(item => Array.from({ length: item.sets }, (_, index) => {
    const setNumber = index + 1;
    const key = setKey(item.exerciseId, setNumber);
    const existing = log?.sessionId === session.id ? log.entries[key] : undefined;
    return existing ?? { key, exerciseId: item.exerciseId, setNumber, reps: 0, loadKg: 0, done: false };
  }));
}

export function updateLoggedSet(log: SessionLog, entry: LoggedSet): SessionLog {
  if (log.sessionId.length === 0 || !exerciseById[entry.exerciseId] || entry.key !== setKey(entry.exerciseId, entry.setNumber)) return log;
  if (!Number.isInteger(entry.reps) || entry.reps < 0 || entry.reps > 100 || !Number.isFinite(entry.loadKg) || entry.loadKg < 0 || entry.loadKg > 500) return log;
  return { ...log, entries: { ...log.entries, [entry.key]: entry } };
}

export function sessionProgress(session: Session, log?: SessionLog): { done: number; total: number } {
  const entries = sessionSets(session, log);
  return { done: entries.filter(entry => entry.done).length, total: entries.length };
}

export function sessionCsv(session: Session, log?: SessionLog): string {
  const header = "movement,set,reps,load_kg,complete";
  const lines = sessionSets(session, log).map(entry => {
    const name = exerciseById[entry.exerciseId]?.name ?? "Unknown movement";
    return [name, entry.setNumber, entry.reps, entry.loadKg, entry.done ? "yes" : "no"].join(",");
  });
  return ["# Axis Form illustrative training log", header, ...lines].join("\n") + "\n";
}
