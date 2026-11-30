import type { Exercise } from "./types";

export const exercises: Exercise[] = [
  { id:"goblet-squat", name:"Goblet squat", muscle:"legs", kit:"dumbbells", move:"squat", description:"A controlled squat with the weight held close to the chest.", cues:["Keep the whole foot grounded","Drive upward through the midfoot"] },
  { id:"back-squat", name:"Back squat", muscle:"legs", kit:"barbell", move:"squat", description:"A barbell squat that develops full-body bracing and leg strength.", cues:["Brace before every rep","Let knees track with toes"] },
  { id:"leg-press", name:"Leg press", muscle:"legs", kit:"machine", move:"squat", description:"A guided lower-body press with a stable back position.", cues:["Keep hips on the pad","Lower only as far as control allows"] },
  { id:"split-squat", name:"Split squat", muscle:"legs", kit:"dumbbells", move:"lunge", description:"A single-leg pattern for balanced lower-body work.", cues:["Stand on train tracks, not a tightrope","Lower with control"] },
  { id:"reverse-lunge", name:"Reverse lunge", muscle:"legs", kit:"bodyweight", move:"lunge", description:"A step-back lunge that needs no equipment.", cues:["Step back far enough for stability","Push through the front foot"] },
  { id:"romanian-deadlift", name:"Romanian deadlift", muscle:"legs", kit:"barbell", move:"hinge", description:"A hip hinge focused on hamstrings and glutes.", cues:["Keep the bar close","Move hips back before bending knees"] },
  { id:"dumbbell-hinge", name:"Dumbbell hinge", muscle:"legs", kit:"dumbbells", move:"hinge", description:"A portable hinge with a controlled range of motion.", cues:["Soften the knees","Keep the weights close to legs"] },
  { id:"glute-bridge", name:"Glute bridge", muscle:"legs", kit:"bodyweight", move:"hinge", description:"A floor-based hip extension with a brief pause at the top.", cues:["Ribs down","Pause without arching the back"] },
  { id:"bench-press", name:"Bench press", muscle:"push", kit:"barbell", move:"press", description:"A stable horizontal press for upper-body strength.", cues:["Set feet before lifting","Lower to a repeatable point"] },
  { id:"dumbbell-press", name:"Dumbbell floor press", muscle:"push", kit:"dumbbells", move:"press", description:"A press with a comfortable, floor-limited range.", cues:["Keep forearms nearly vertical","Pause briefly at the floor"] },
  { id:"push-up", name:"Push-up", muscle:"push", kit:"bodyweight", move:"press", description:"A bodyweight horizontal press with whole-body tension.", cues:["Keep shoulders over hands","Move torso as one piece"] },
  { id:"overhead-press", name:"Overhead press", muscle:"push", kit:"barbell", move:"press", description:"A standing press with deliberate trunk control.", cues:["Squeeze glutes and brace","Finish with biceps beside ears"] },
  { id:"landmine-press", name:"Half-kneeling press", muscle:"push", kit:"dumbbells", move:"press", description:"A unilateral press from a stable half-kneeling base.", cues:["Keep front foot flat","Reach without leaning back"] },
  { id:"cable-fly", name:"Cable fly", muscle:"push", kit:"cable", move:"press", description:"A light accessory movement through a controlled arc.", cues:["Keep elbows softly bent","Return slowly"] },
  { id:"barbell-row", name:"Barbell row", muscle:"pull", kit:"barbell", move:"row", description:"A bent-over row that pairs upper-back work with trunk stability.", cues:["Set a firm hinge","Pull toward lower ribs"] },
  { id:"one-arm-row", name:"One-arm row", muscle:"pull", kit:"dumbbells", move:"row", description:"A unilateral row with support for a steady torso.", cues:["Reach at the bottom","Pull elbow toward hip"] },
  { id:"seated-row", name:"Seated cable row", muscle:"pull", kit:"cable", move:"row", description:"A seated pull with consistent resistance.", cues:["Start with shoulder blades","Avoid swinging backward"] },
  { id:"lat-pulldown", name:"Lat pulldown", muscle:"pull", kit:"machine", move:"pull", description:"A guided vertical pull for upper-back training.", cues:["Pull elbows toward ribs","Control the return"] },
  { id:"inverted-row", name:"Inverted row", muscle:"pull", kit:"bodyweight", move:"row", description:"A bodyweight row from a stable bar.", cues:["Keep a straight line","Pull chest toward the bar"] },
  { id:"dead-bug", name:"Dead bug", muscle:"core", kit:"bodyweight", move:"brace", description:"A floor-based anti-extension drill for trunk coordination.", cues:["Keep lower back comfortable","Move opposite arm and leg slowly"] },
  { id:"side-plank", name:"Side plank", muscle:"core", kit:"bodyweight", move:"brace", description:"A lateral trunk hold with a straight, stacked posture.", cues:["Stack shoulders and hips","Breathe steadily"] },
  { id:"pallof-press", name:"Pallof press", muscle:"core", kit:"cable", move:"brace", description:"A standing anti-rotation press.", cues:["Keep hips square","Press slowly away from chest"] }
];

export const exerciseById = Object.fromEntries(exercises.map(exercise => [exercise.id, exercise])) as Record<string, Exercise>;
export const kitLabels = { barbell:"Barbell", dumbbells:"Dumbbells", bodyweight:"Bodyweight", cable:"Cable", machine:"Machine" } as const;
