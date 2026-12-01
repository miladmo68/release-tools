export type Goal = "strength" | "build";
export type Equipment = "full" | "essentials";
export type DayCount = 3 | 4 | 5;
export type Minutes = 35 | 50 | 65;
export type Muscle = "legs" | "push" | "pull" | "core";
export type Focus = "full body" | "upper" | "lower" | "push" | "pull";

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  kit: "barbell" | "dumbbells" | "bodyweight" | "cable" | "machine";
  move: "squat" | "hinge" | "press" | "row" | "pull" | "lunge" | "brace";
  description: string;
  cues: [string, string];
}

export interface PlanOptions {
  days: DayCount;
  goal: Goal;
  equipment: Equipment;
  minutes: Minutes;
}

export interface Prescription {
  exerciseId: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface Session {
  id: string;
  label: string;
  focus: Focus;
  subtitle: string;
  items: Prescription[];
  estimatedMinutes: number;
}

export interface WeekPlan {
  options: PlanOptions;
  sessions: Session[];
  muscleBalance: Record<Muscle, number>;
}

export interface LoggedSet {
  key: string;
  exerciseId: string;
  setNumber: number;
  reps: number;
  loadKg: number;
  done: boolean;
}

export interface SessionLog {
  sessionId: string;
  entries: Record<string, LoggedSet>;
}
