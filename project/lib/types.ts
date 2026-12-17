export type CompanionId = "juniper" | "fig";
export type MomentKind = "meal" | "movement" | "play" | "rest" | "grooming";
export type DayFeeling = "calm" | "playful" | "quiet" | "full";

export type Companion = {
  id: CompanionId;
  name: string;
  species: "dog" | "cat";
  descriptor: string;
  portrait: string;
  accent: string;
};

export type CareMoment = {
  id: string;
  companionId: CompanionId;
  kind: MomentKind;
  title: string;
  minute: number;
  duration: number;
  note: string;
  done: boolean;
};

export type CareDay = {
  date: string;
  companionId: CompanionId;
  moments: CareMoment[];
  journal: string;
  feeling: DayFeeling | null;
  updatedAt: string;
};

export type MomentTemplate = {
  id: string;
  kind: MomentKind;
  title: string;
  duration: number;
  hint: string;
  species: Array<Companion["species"]>;
};
