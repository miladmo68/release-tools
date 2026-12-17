import { createDay, isDateKey, validateMoment } from "./rhythm";
import type { CareDay, CareMoment, CompanionId, DayFeeling, MomentKind } from "./types";

export const STORAGE_PREFIX = "fieldnote:v1";
const kinds: MomentKind[] = ["meal", "movement", "play", "rest", "grooming"];
const feelings: DayFeeling[] = ["calm", "playful", "quiet", "full"];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageIndexLike extends StorageLike {
  readonly length: number;
  key(index: number): string | null;
}

export function storageKey(date: string, companionId: CompanionId): string {
  return `${STORAGE_PREFIX}:${companionId}:${date}`;
}

export function savedDates(storage: StorageIndexLike, companionId: CompanionId): string[] {
  const prefix = `${STORAGE_PREFIX}:${companionId}:`;
  const dates: string[] = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const date = key.slice(prefix.length);
    const raw = storage.getItem(key);
    if (isDateKey(date) && raw && parseDay(raw, date, companionId)) dates.push(date);
  }
  return dates.sort((a, b) => b.localeCompare(a));
}

function isMoment(value: unknown, companionId: CompanionId): value is CareMoment {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CareMoment>;
  return typeof item.id === "string" && item.id.length > 0 && item.companionId === companionId &&
    kinds.includes(item.kind as MomentKind) && typeof item.title === "string" &&
    typeof item.minute === "number" && typeof item.duration === "number" &&
    typeof item.note === "string" && typeof item.done === "boolean";
}

export function parseDay(raw: string, date: string, companionId: CompanionId): CareDay | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const day = value as Partial<CareDay>;
    if (day.date !== date || day.companionId !== companionId || !isDateKey(date) ||
      !Array.isArray(day.moments) || day.moments.length > 12 || typeof day.journal !== "string" ||
      day.journal.length > 2000 || typeof day.updatedAt !== "string" ||
      (day.feeling !== undefined && day.feeling !== null && !feelings.includes(day.feeling))) return null;
    const ids = new Set<string>();
    const accepted: CareMoment[] = [];
    for (const moment of day.moments) {
      if (!isMoment(moment, companionId) || ids.has(moment.id) || validateMoment(moment, accepted)) return null;
      ids.add(moment.id);
      accepted.push(moment);
    }
    return { date, companionId, moments: accepted, journal: day.journal, feeling: day.feeling ?? null, updatedAt: day.updatedAt };
  } catch {
    return null;
  }
}

export function loadDay(storage: StorageLike, date: string, companionId: CompanionId): { day: CareDay; recovered: boolean } {
  const raw = storage.getItem(storageKey(date, companionId));
  if (!raw) return { day: createDay(date, companionId), recovered: false };
  const parsed = parseDay(raw, date, companionId);
  return parsed ? { day: parsed, recovered: false } : { day: createDay(date, companionId), recovered: true };
}

export function saveDay(storage: StorageLike, day: CareDay): void {
  storage.setItem(storageKey(day.date, day.companionId), JSON.stringify(day));
}

export function clearDay(storage: StorageLike, date: string, companionId: CompanionId): void {
  storage.removeItem(storageKey(date, companionId));
}

export function exportDay(day: CareDay): string {
  return JSON.stringify({
    title: `Fieldnote care plan · ${day.companionId} · ${day.date}`,
    note: "Fictional demonstration data. This is not veterinary guidance or a real service record.",
    ...day
  }, null, 2);
}
