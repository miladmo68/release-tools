export type LayerId = 'tone' | 'pulse' | 'texture';
export type VoiceId = 'warmth' | 'glass' | 'horizon' | 'heartbeat' | 'drift' | 'current' | 'rain' | 'air' | 'tape';
export type Mix = { name: string; description: string; color: string; voices: Record<LayerId, VoiceId>; levels: Record<LayerId, number>; duration: number };
export type SavedMix = Mix & { id: string; createdAt: string };

export const layers: { id: LayerId; label: string; hint: string; choices: { id: VoiceId; label: string; note: string }[] }[] = [
  { id: 'tone', label: 'Tone', hint: 'A soft harmonic foundation', choices: [
    { id: 'warmth', label: 'Warmth', note: 'Round, low and golden' },
    { id: 'glass', label: 'Glass', note: 'High, clear and weightless' },
    { id: 'horizon', label: 'Horizon', note: 'Wide and slowly moving' },
  ] },
  { id: 'pulse', label: 'Pulse', hint: 'A rhythm you can settle into', choices: [
    { id: 'heartbeat', label: 'Heartbeat', note: 'An unhurried two-beat pattern' },
    { id: 'drift', label: 'Drift', note: 'A spacious repeating signal' },
    { id: 'current', label: 'Current', note: 'A little more momentum' },
  ] },
  { id: 'texture', label: 'Texture', hint: 'The atmosphere around the notes', choices: [
    { id: 'rain', label: 'Rain', note: 'Soft filtered rainfall' },
    { id: 'air', label: 'Air', note: 'A light, open hush' },
    { id: 'tape', label: 'Tape', note: 'A warm analogue grain' },
  ] },
];

export const presets: Mix[] = [
  { name: 'After Hours', description: 'A warm pocket of sound for work that runs past sunset.', color: '#C7B9E6', voices: { tone: 'warmth', pulse: 'drift', texture: 'rain' }, levels: { tone: 62, pulse: 22, texture: 35 }, duration: 25 },
  { name: 'First Light', description: 'Clear space and a steady beginning to the day.', color: '#FFD0A8', voices: { tone: 'glass', pulse: 'heartbeat', texture: 'air' }, levels: { tone: 50, pulse: 32, texture: 28 }, duration: 15 },
  { name: 'In Motion', description: 'A gentle current for getting into the flow.', color: '#A6C6AE', voices: { tone: 'horizon', pulse: 'current', texture: 'tape' }, levels: { tone: 55, pulse: 42, texture: 24 }, duration: 45 },
];
export const defaultMix = presets[0];

export function normalizeMix(input: Mix): Mix {
  return { ...input, levels: Object.fromEntries(Object.entries(input.levels).map(([key, value]) => [key, Math.max(0, Math.min(100, Math.round(value)))])) as Mix['levels'], duration: Math.max(5, Math.min(90, Math.round(input.duration))) };
}
