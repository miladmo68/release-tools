import { starterMoments, templatesFor } from "./catalog";
import type { CareDay, CareMoment, CompanionId, MomentKind } from "./types";

export const MINUTE_STEP = 15;
export const DAY_START = 6 * 60;
export const DAY_END = 22 * 60;
export const MAX_MOMENTS = 12;

export type PlanResult = { ok: true; day: CareDay } | { ok: false; reason: string };

export function formatTime(minute: number): string {
  const hour = Math.floor(minute / 60);
  const suffix = hour >= 12 ? "pm" : "am";
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")}${suffix}`;
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function createDay(date: string, companionId: CompanionId): CareDay {
  if (!isDateKey(date)) throw new Error("Choose a valid calendar day.");
  return { date, companionId, moments: starterMoments(companionId), journal: "", feeling: null, updatedAt: new Date().toISOString() };
}

export function copyDayTo(day: CareDay, date: string): CareDay {
  if (!isDateKey(date) || date === day.date) throw new Error("Choose a different valid day.");
  return {
    date, companionId: day.companionId,
    moments: day.moments.map((moment) => ({ ...moment, done: false })),
    journal: "", feeling: null, updatedAt: new Date().toISOString()
  };
}

export function sortedMoments(moments: CareMoment[]): CareMoment[] {
  return [...moments].sort((a, b) => a.minute - b.minute || a.id.localeCompare(b.id));
}

function overlap(left: CareMoment, right: CareMoment): boolean {
  return left.minute < right.minute + right.duration && right.minute < left.minute + left.duration;
}

export function validateMoment(candidate: CareMoment, others: CareMoment[]): string | null {
  if (!candidate.title.trim()) return "Give this moment a name.";
  if (candidate.title.length > 80 || candidate.note.length > 500) return "Keep the name and note within their limits.";
  if (!Number.isInteger(candidate.minute) || candidate.minute % MINUTE_STEP !== 0) return "Choose a 15-minute time slot.";
  if (!Number.isInteger(candidate.duration) || candidate.duration < 15 || candidate.duration > 180) return "Duration must be between 15 minutes and 3 hours.";
  if (candidate.minute < DAY_START || candidate.minute + candidate.duration > DAY_END) return "Keep moments between 6:00am and 10:00pm.";
  if (others.some((item) => overlap(candidate, item))) return "That time overlaps another care moment.";
  return null;
}

/** Find the nearest available quarter-hour start, preferring the requested time. */
export function findOpenSlot(day: CareDay, duration: number, preferred = 9 * 60): number | null {
  if (!Number.isInteger(duration) || duration < 15 || duration > 180) return null;
  const candidateTimes: number[] = [];
  for (let minute = DAY_START; minute + duration <= DAY_END; minute += MINUTE_STEP) candidateTimes.push(minute);
  candidateTimes.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred) || a - b);
  const probe: CareMoment = { id: "slot-probe", companionId: day.companionId, kind: "play", title: "Open time", minute: 0, duration, note: "", done: false };
  return candidateTimes.find((minute) => !validateMoment({ ...probe, minute }, day.moments)) ?? null;
}

function updated(day: CareDay, moments: CareMoment[]): CareDay {
  return { ...day, moments: sortedMoments(moments), updatedAt: new Date().toISOString() };
}

export function addMoment(day: CareDay, templateId: string, minute: number): PlanResult {
  if (day.moments.length >= MAX_MOMENTS) return { ok: false, reason: "A day can hold up to 12 moments." };
  const template = templatesFor(day.companionId).find((item) => item.id === templateId);
  if (!template) return { ok: false, reason: "Choose a care moment that fits this companion." };
  const moment: CareMoment = {
    id: `moment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    companionId: day.companionId,
    kind: template.kind,
    title: template.title,
    minute,
    duration: template.duration,
    note: template.hint,
    done: false
  };
  const reason = validateMoment(moment, day.moments);
  return reason ? { ok: false, reason } : { ok: true, day: updated(day, [...day.moments, moment]) };
}

export function moveMoment(day: CareDay, id: string, minute: number): PlanResult {
  const current = day.moments.find((item) => item.id === id);
  if (!current) return { ok: false, reason: "That moment could not be found." };
  const others = day.moments.filter((item) => item.id !== id);
  const candidate = { ...current, minute };
  const reason = validateMoment(candidate, others);
  return reason ? { ok: false, reason } : { ok: true, day: updated(day, [...others, candidate]) };
}

export function editMoment(day: CareDay, id: string, patch: Pick<CareMoment, "title" | "duration" | "note">): PlanResult {
  const current = day.moments.find((item) => item.id === id);
  if (!current) return { ok: false, reason: "That moment could not be found." };
  const others = day.moments.filter((item) => item.id !== id);
  const candidate = { ...current, ...patch, title: patch.title.trim().slice(0, 80), note: patch.note.trim().slice(0, 500) };
  const reason = validateMoment(candidate, others);
  return reason ? { ok: false, reason } : { ok: true, day: updated(day, [...others, candidate]) };
}

export function removeMoment(day: CareDay, id: string): CareDay {
  return updated(day, day.moments.filter((item) => item.id !== id));
}

export function toggleMoment(day: CareDay, id: string): CareDay {
  return updated(day, day.moments.map((item) => item.id === id ? { ...item, done: !item.done } : item));
}

export type RhythmReport = {
  count: number;
  completed: number;
  activeMinutes: number;
  kinds: MomentKind[];
  openWindow: string;
};

export function rhythmReport(day: CareDay): RhythmReport {
  const moments = sortedMoments(day.moments);
  const kinds = [...new Set(moments.map((item) => item.kind))];
  const gaps: Array<[number, number]> = [];
  let cursor = DAY_START;
  for (const moment of moments) {
    if (moment.minute > cursor) gaps.push([cursor, moment.minute]);
    cursor = Math.max(cursor, moment.minute + moment.duration);
  }
  if (cursor < DAY_END) gaps.push([cursor, DAY_END]);
  const largest = gaps.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
  return {
    count: moments.length,
    completed: moments.filter((item) => item.done).length,
    activeMinutes: moments.reduce((sum, item) => sum + item.duration, 0),
    kinds,
    openWindow: largest ? `${formatTime(largest[0])}–${formatTime(largest[1])}` : "No open window"
  };
}
