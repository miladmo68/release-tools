import type { CareMoment, Companion, CompanionId, MomentKind, MomentTemplate } from "./types";

export const companions: Companion[] = [
  {
    id: "juniper",
    name: "Juniper",
    species: "dog",
    descriptor: "A curious companion with a taste for long, slow mornings.",
    portrait: "/images/dog.jpg",
    accent: "#E6ADB5"
  },
  {
    id: "fig",
    name: "Fig",
    species: "cat",
    descriptor: "A window watcher who prefers small rituals and soft landings.",
    portrait: "/images/cat.jpg",
    accent: "#F4D78B"
  }
];

export const kindLabels: Record<MomentKind, string> = {
  meal: "Nourish",
  movement: "Move",
  play: "Play",
  rest: "Rest",
  grooming: "Care"
};

export const templates: MomentTemplate[] = [
  { id: "breakfast", kind: "meal", title: "Breakfast & fresh water", duration: 15, hint: "A gentle start and a full water bowl.", species: ["dog", "cat"] },
  { id: "sniff-walk", kind: "movement", title: "Unhurried sniff walk", duration: 35, hint: "Leave room to follow the interesting smells.", species: ["dog"] },
  { id: "garden-loop", kind: "movement", title: "Garden loop", duration: 20, hint: "An easy outdoor reset.", species: ["dog"] },
  { id: "puzzle", kind: "play", title: "Puzzle time", duration: 20, hint: "An engaging, low-pressure challenge.", species: ["dog", "cat"] },
  { id: "wand", kind: "play", title: "Wand play", duration: 15, hint: "A little chase, then a calm landing.", species: ["cat"] },
  { id: "window", kind: "rest", title: "Window perch", duration: 30, hint: "A quiet place to look out.", species: ["cat"] },
  { id: "quiet", kind: "rest", title: "Quiet hour", duration: 45, hint: "Protect a stretch of uninterrupted rest.", species: ["dog", "cat"] },
  { id: "brush", kind: "grooming", title: "Gentle brush", duration: 15, hint: "Keep it short and comfortable.", species: ["dog", "cat"] },
  { id: "supper", kind: "meal", title: "Supper & water check", duration: 15, hint: "Close the day with a familiar routine.", species: ["dog", "cat"] }
];

const starter: Record<CompanionId, Array<[string, number]>> = {
  juniper: [["breakfast", 450], ["sniff-walk", 540], ["quiet", 780], ["puzzle", 930], ["supper", 1080]],
  fig: [["breakfast", 480], ["window", 600], ["wand", 900], ["brush", 1020], ["supper", 1110]]
};

export function starterMoments(companionId: CompanionId): CareMoment[] {
  return starter[companionId].map(([templateId, minute], index) => {
    const template = templates.find((item) => item.id === templateId)!;
    return {
      id: `${companionId}-${index}-${templateId}`,
      companionId,
      kind: template.kind,
      title: template.title,
      minute,
      duration: template.duration,
      note: template.hint,
      done: false
    };
  });
}

export function templatesFor(companionId: CompanionId): MomentTemplate[] {
  const species = companions.find((item) => item.id === companionId)?.species;
  return templates.filter((item) => item.species.includes(species ?? "dog"));
}
