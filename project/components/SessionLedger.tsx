"use client";

import { exerciseById } from "@/lib/catalog";
import { sessionProgress, sessionSets } from "@/lib/log";
import type { LoggedSet, Session, SessionLog } from "@/lib/types";

interface Props {
  session: Session;
  log: SessionLog;
  onChange: (entry: LoggedSet) => void;
  onExport: () => void;
  onClose: () => void;
}

export default function SessionLedger({ session, log, onChange, onExport, onClose }: Props) {
  const { done, total } = sessionProgress(session, log);
  return <section className="ledger" aria-labelledby="ledger-title">
    <div className="ledger-heading">
      <div><p className="eyebrow">YOUR PRIVATE TRAINING NOTES</p><h4 id="ledger-title">Log {session.label.toLowerCase()}.</h4></div>
      <button type="button" onClick={onClose} aria-label="Close training log">Close ×</button>
    </div>
    <p className="ledger-intro">Record reps and optional load, then tick each completed set. This illustrative log stays in this browser.</p>
    <div className="ledger-progress" role="status" aria-live="polite"><span>{done} of {total} sets recorded</span><div aria-hidden="true"><span style={{ width: `${total ? done / total * 100 : 0}%` }} /></div></div>
    {total > 0 && done === total && <p className="ledger-complete" role="status">Session complete. Your set notes are saved in this browser.</p>}
    {session.items.map(item => {
      const exercise = exerciseById[item.exerciseId];
      const rows = sessionSets({ ...session, items: [item] }, log);
      return <div className="ledger-exercise" key={item.exerciseId}>
        <div className="ledger-exercise-title"><strong>{exercise.name}</strong><span>{item.sets} sets · target {item.reps} reps</span></div>
        <div className="ledger-table-head" aria-hidden="true"><span>SET</span><span>REPS</span><span>LOAD / KG</span><span>DONE</span></div>
        {rows.map(entry => <div className="ledger-set" key={entry.key}>
          <span className="set-number">{String(entry.setNumber).padStart(2, "0")}</span>
          <label><span className="sr-only">Reps for {exercise.name}, set {entry.setNumber}</span><input type="number" min="0" max="100" inputMode="numeric" value={entry.reps || ""} placeholder="0" onChange={event => onChange({ ...entry, reps: Math.max(0, Math.min(100, Number(event.target.value) || 0)), done: false })} /></label>
          <label><span className="sr-only">Load in kilograms for {exercise.name}, set {entry.setNumber}</span><input type="number" min="0" max="500" step="0.5" inputMode="decimal" value={entry.loadKg || ""} placeholder="0" onChange={event => onChange({ ...entry, loadKg: Math.max(0, Math.min(500, Number(event.target.value) || 0)), done: false })} /></label>
          <label className="done-cell"><span className="sr-only">Complete {exercise.name}, set {entry.setNumber}</span><input type="checkbox" checked={entry.done} disabled={entry.reps < 1} onChange={event => onChange({ ...entry, done: event.target.checked })} /></label>
        </div>)}
      </div>;
    })}
    <div className="ledger-foot"><p>Saved locally. An export is a copy of these illustrative entries.</p><button type="button" onClick={onExport}>Download session CSV ↓</button></div>
  </section>;
}
