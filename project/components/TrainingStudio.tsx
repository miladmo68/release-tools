"use client";

import { useEffect, useRef, useState } from "react";
import SessionLedger from "@/components/SessionLedger";
import { exerciseById, kitLabels } from "@/lib/catalog";
import { sessionCsv, sessionProgress, updateLoggedSet } from "@/lib/log";
import { availableExercises, defaultOptions, makeWeek, swapMovement, totalSets } from "@/lib/plan";
import type { DayCount, Equipment, Goal, Minutes, PlanOptions, SessionLog, WeekPlan } from "@/lib/types";
import { LOG_STORAGE_KEY, parseSavedWeek, parseSessionLogs, STORAGE_KEY } from "@/lib/storage";

const muscles = [
  { id: "legs", label: "Lower body" },
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "core", label: "Core" }
] as const;

export default function TrainingStudio() {
  const [week, setWeek] = useState<WeekPlan>(() => makeWeek(defaultOptions));
  const [selectedId, setSelectedId] = useState("day-1");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [logs, setLogs] = useState<Record<string, SessionLog>>({});
  const [ready, setReady] = useState(false);
  const detailDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      const saved = parseSavedWeek(window.localStorage.getItem(STORAGE_KEY));
      const restored = saved ?? makeWeek(defaultOptions);
      setWeek(restored);
      setLogs(parseSessionLogs(window.localStorage.getItem(LOG_STORAGE_KEY), restored));
    } catch { /* Private browsing can block storage. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(week)); }
    catch { /* The planner remains usable without storage. */ }
  }, [ready, week]);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs)); }
    catch { /* Set logging remains usable without storage. */ }
  }, [ready, logs]);
  const options = week.options;
  const session = week.sessions.find(item => item.id === selectedId) ?? week.sessions[0];
  const sessionLog = logs[session.id] ?? { sessionId: session.id, entries: {} };
  const progress = sessionProgress(session, sessionLog);
  const detail = detailId ? exerciseById[detailId] : null;
  const maxBalance = Math.max(...Object.values(week.muscleBalance));

  useEffect(() => {
    const dialog = detailDialog.current;
    if (!dialog) return;
    if (detail && !dialog.open) dialog.showModal();
    if (!detail && dialog.open) dialog.close();
  }, [detail]);

  function navigateTabs(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = week.sessions.length;
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % count;
    else if (event.key === "ArrowLeft") next = (index + count - 1) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else return;
    event.preventDefault();
    const id = week.sessions[next].id;
    setSelectedId(id);
    setLoggingId(null);
    document.getElementById(id + "-tab")?.focus();
  }

  function updateOptions(patch: Partial<PlanOptions>) {
    const next = { ...options, ...patch };
    if (Object.keys(patch).every(key => options[key as keyof PlanOptions] === next[key as keyof PlanOptions])) return;
    if (Object.values(logs).some(log => Object.keys(log.entries).length) && !window.confirm("Changing your plan clears its training log. Continue?")) return;
    setWeek(makeWeek(next));
    setSelectedId("day-1");
    setLoggingId(null);
    setLogs({});
  }

  function resetWeek() {
    if (Object.values(logs).some(log => Object.keys(log.entries).length) && !window.confirm("Resetting your week clears its training log. Continue?")) return;
    setWeek(makeWeek(defaultOptions));
    setSelectedId("day-1");
    setLoggingId(null);
    setLogs({});
  }

  function swapExercise(exerciseId: string) {
    const previous = logs[session.id];
    const affected = Object.values(previous?.entries ?? {}).some(entry => entry.exerciseId === exerciseId);
    if (affected && !window.confirm("Swapping this movement clears its logged sets. Continue?")) return;
    setWeek(current => swapMovement(current, session.id, exerciseId));
    if (affected) setLogs(current => {
      const entries = Object.fromEntries(Object.entries(current[session.id]?.entries ?? {}).filter(([, entry]) => entry.exerciseId !== exerciseId));
      return { ...current, [session.id]: { sessionId: session.id, entries } };
    });
  }

  function exportSession() {
    const csv = sessionCsv(session, sessionLog);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `axis-form-${session.id}.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="studio" id="planner" aria-labelledby="studio-title">
      <div className="section-heading">
        <div><p className="eyebrow">02 / THE PLANNER</p><h2 id="studio-title">Your week, by design.</h2></div>
        <p>Start with your real schedule. The split adjusts around it, keeping the work balanced and the next session clear.</p>
      </div>

      <div className="studio-layout">
        <aside className="control-panel" aria-label="Plan settings">
          <div className="panel-head"><span>01 / TUNE THE WEEK</span><span className="panel-dot" aria-hidden="true" /></div>
          <fieldset>
            <legend>Training days</legend>
            <p className="hint">How often can you train?</p>
            <div className="segmented" aria-label="Training days">
              {([3, 4, 5] as DayCount[]).map(n => <button type="button" key={n} className={options.days === n ? "active" : ""} aria-pressed={options.days === n} onClick={() => updateOptions({ days: n })}>{n} days</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Primary goal</legend>
            <div className="choice-stack">
              {([
                { id: "build", title: "Build muscle", note: "Measured volume · controlled pace" },
                { id: "strength", title: "Get stronger", note: "Heavier primary sets · more rest" }
              ] as { id: Goal; title: string; note: string }[]).map(choice => (
                <button type="button" className={"choice " + (options.goal === choice.id ? "active" : "")} aria-pressed={options.goal === choice.id} key={choice.id} onClick={() => updateOptions({ goal: choice.id })}>
                  <span><strong>{choice.title}</strong><small>{choice.note}</small></span><span aria-hidden="true">{options.goal === choice.id ? "●" : "○"}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Equipment</legend>
            <div className="segmented">
              {([
                { id: "essentials", label: "Essentials" },
                { id: "full", label: "Full gym" }
              ] as { id: Equipment; label: string }[]).map(choice => <button type="button" key={choice.id} className={options.equipment === choice.id ? "active" : ""} aria-pressed={options.equipment === choice.id} onClick={() => updateOptions({ equipment: choice.id })}>{choice.label}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Time per session</legend>
            <div className="segmented">
              {([35, 50, 65] as Minutes[]).map(n => <button type="button" key={n} className={options.minutes === n ? "active" : ""} aria-pressed={options.minutes === n} onClick={() => updateOptions({ minutes: n })}>{n} min</button>)}
            </div>
          </fieldset>
          <button type="button" className="reset-button" onClick={resetWeek}>Reset my week ↺</button>
          <p className="control-note">Your plan is illustrative and remains on this device. Exercise selection is a starting point, not personal coaching.</p>
        </aside>

        <div className="week-board">
          <div className="board-top"><span>02 / YOUR TRAINING WEEK</span><span>{week.sessions.length} SESSIONS · {totalSets(week)} WORK SETS</span></div>
          <div className="week-rail" role="tablist" aria-label="Training sessions">
            {week.sessions.map((item, index) => {
              const recorded = sessionProgress(item, logs[item.id]);
              return <button type="button" role="tab" aria-selected={session.id === item.id} aria-controls="session-panel" id={item.id + "-tab"} tabIndex={session.id === item.id ? 0 : -1} onKeyDown={event => navigateTabs(event, index)} className={"day-tab " + (session.id === item.id ? "active" : "")} key={item.id} onClick={() => { setSelectedId(item.id); setLoggingId(null); }}>
                <span>{String(index + 1).padStart(2, "0")}</span><strong>{item.focus}</strong><small>{recorded.done ? `${recorded.done}/${recorded.total} sets recorded` : `${item.items.length} movements`}</small>
              </button>;
            })}
          </div>
          <article className="session-panel" id="session-panel" role="tabpanel" aria-labelledby={session.id + "-tab"}>
            <div className="session-title"><div><span className="eyebrow">{session.label.toUpperCase()} / {session.estimatedMinutes} MIN</span><h3>{session.subtitle}.</h3></div><span className="session-count">{String(session.items.length).padStart(2, "0")} <small>MOVES</small></span></div>
            <ol className="exercise-list">{session.items.map((item, index) => {
              const exercise = exerciseById[item.exerciseId];
              const used = new Set(session.items.map(entry => entry.exerciseId));
              const hasAlternative = availableExercises(options, exercise.muscle).some(candidate => !used.has(candidate.id));
              return <li key={index} className="exercise-row">
                <span className="row-index">{String(index + 1).padStart(2, "0")}</span>
                <div className="exercise-copy"><strong>{exercise.name}</strong><span>{kitLabels[exercise.kit]} · {exercise.muscle}</span></div>
                <span className="dose">{item.sets} × {item.reps}<small>{item.restSeconds}s rest</small></span>
                <div className="row-actions"><button type="button" onClick={() => setDetailId(exercise.id)} aria-label={"View " + exercise.name + " details"}>Details ↗</button><button type="button" disabled={!hasAlternative} onClick={() => swapExercise(item.exerciseId)} aria-label={"Swap " + exercise.name}>Swap ↻</button></div>
              </li>;
            })}</ol>
            <div className="session-toolbar"><div><strong>Make the plan yours.</strong><p>Track each set in your private browser log, or save a session CSV.</p></div><button type="button" aria-expanded={loggingId === session.id} aria-controls="session-ledger" onClick={() => setLoggingId(current => current === session.id ? null : session.id)}>{loggingId === session.id ? "Hide log ↑" : progress.done ? `Continue log · ${progress.done}/${progress.total} →` : "Log this session →"}</button></div>
            {loggingId === session.id && <div id="session-ledger"><SessionLedger session={session} log={sessionLog} onChange={entry => setLogs(current => ({ ...current, [session.id]: updateLoggedSet(current[session.id] ?? { sessionId: session.id, entries: {} }, entry) }))} onExport={exportSession} onClose={() => setLoggingId(null)} /></div>}
          </article>
        </div>
      </div>

      <section className="balance" aria-labelledby="balance-title">
        <div><p className="eyebrow">03 / THE BIG PICTURE</p><h2 id="balance-title">Work with balance.</h2><p>A quick view of weekly work sets by movement group. Change the split above and watch the mix respond.</p></div>
        <div className="balance-bars">{muscles.map(muscle => <div className="balance-row" key={muscle.id}><span>{muscle.label}</span><div className="bar-track"><span style={{ width: `${Math.round(week.muscleBalance[muscle.id] / maxBalance * 100)}%` }} /></div><strong>{week.muscleBalance[muscle.id]} sets</strong></div>)}</div>
      </section>

      <dialog ref={detailDialog} className="detail-panel" aria-labelledby="detail-title" onClose={() => setDetailId(null)} onClick={event => { if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) setDetailId(null); } }}>
        {detail && <><button type="button" className="close-button" onClick={() => setDetailId(null)} aria-label="Close exercise details">×</button>
          <p className="eyebrow">MOVEMENT NOTES / {detail.muscle.toUpperCase()}</p><h2 id="detail-title">{detail.name}</h2><p>{detail.description}</p>
          <dl><div><dt>Equipment</dt><dd>{kitLabels[detail.kit]}</dd></div><div><dt>Pattern</dt><dd>{detail.move}</dd></div></dl>
          <h3>Keep in mind</h3><ul>{detail.cues.map(cue => <li key={cue}>{cue}</li>)}</ul></>}
      </dialog>
    </section>
  );
}
