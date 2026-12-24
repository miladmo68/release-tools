import { z } from 'zod';
import { normalizeMix, type Mix, type SavedMix } from './catalog';

const key = 'sonora.saved-mixes.v1';
const voice = z.object({ tone: z.enum(['warmth', 'glass', 'horizon']), pulse: z.enum(['heartbeat', 'drift', 'current']), texture: z.enum(['rain', 'air', 'tape']) });
const level = z.object({ tone: z.number().min(0).max(100), pulse: z.number().min(0).max(100), texture: z.number().min(0).max(100) });
const mixSchema = z.object({ name: z.string().trim().min(1).max(48), description: z.string().max(160), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), voices: voice, levels: level, duration: z.number().min(5).max(90) });
const savedSchema = z.array(mixSchema.extend({ id: z.string(), createdAt: z.string() }));

export function readSaved(): SavedMix[] {
  const raw = window.localStorage.getItem(key);
  if (!raw) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('Your saved mixes could not be read. You can reset them from the library.'); }
  const result = savedSchema.safeParse(parsed);
  if (!result.success) throw new Error('Your saved mixes could not be read. You can reset them from the library.');
  return result.data as SavedMix[];
}

export function writeSaved(items: SavedMix[]): void {
  window.localStorage.setItem(key, JSON.stringify(items));
}

export function saveMix(mix: Mix, items: SavedMix[]): SavedMix[] {
  const name = mix.name.trim();
  if (!name) throw new Error('Give this mix a name before saving.');
  if (name.length > 48) throw new Error('Use a name of 48 characters or fewer.');
  if (items.length >= 30) throw new Error('Your shelf is full. Remove a mix before saving another.');
  const next = [{ ...mix, name, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...items];
  writeSaved(next);
  return next;
}

export function exportMix(mix: Mix): void {
  const data = JSON.stringify({ ...mix, note: 'Sonora listening settings. Sound is created in your browser.' }, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${mix.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sonora-mix'}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importMix(raw: string): Mix {
  if (raw.length > 20_000) throw new Error('This settings file is too large.');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error('Choose a valid Sonora JSON settings file.'); }
  const result = mixSchema.safeParse(value);
  if (!result.success) throw new Error('This file does not contain a complete Sonora mix.');
  return normalizeMix(result.data as Mix);
}
