import { isDateKey } from "./rhythm";
import { parseDay, storageKey, type StorageLike } from "./storage";
import type { CompanionId, DayFeeling } from "./types";

export type WeekEntry = { date: string; saved: boolean; completed: number; total: number; feeling: DayFeeling | null };

export function weekDates(selectedDate: string): string[] {
  if (!isDateKey(selectedDate)) throw new Error("Choose a valid calendar day.");
  const monday = new Date(`${selectedDate}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setUTCDate(monday.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}

export function weekEntries(storage: StorageLike, selectedDate: string, companionId: CompanionId): WeekEntry[] {
  return weekDates(selectedDate).map(date => {
    const raw = storage.getItem(storageKey(date, companionId));
    const day = raw ? parseDay(raw, date, companionId) : null;
    return { date, saved: Boolean(day), completed: day?.moments.filter(moment => moment.done).length ?? 0,
      total: day?.moments.length ?? 0, feeling: day?.feeling ?? null };
  });
}
