"use client";

import { useEffect, useRef, useState } from "react";
import { companions, kindLabels, templatesFor } from "@/lib/catalog";
import { addMoment, copyDayTo, createDay, editMoment, findOpenSlot, formatTime, isDateKey, moveMoment, removeMoment, rhythmReport, toggleMoment } from "@/lib/rhythm";
import { clearDay, exportDay, loadDay, parseDay, savedDates, saveDay, storageKey } from "@/lib/storage";
import { weekDates, weekEntries, type WeekEntry } from "@/lib/week";
import type { CareDay, CareMoment, CompanionId, DayFeeling } from "@/lib/types";

type View = "day" | "notebook" | "library";
const assetBase = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";
const feelings: Array<{ id: DayFeeling; label: string; mark: string }> = [
  { id: "calm", label: "Calm", mark: "◌" }, { id: "playful", label: "Playful", mark: "✳" },
  { id: "quiet", label: "Quiet", mark: "☾" }, { id: "full", label: "Full day", mark: "◒" }
];

function localToday(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function scrollToStudio() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("studio")?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
}

export default function FieldnoteStudio() {
  const [view, setView] = useState<View>("day");
  const [companionId, setCompanionId] = useState<CompanionId>("juniper");
  const [date, setDate] = useState("");
  const [day, setDay] = useState<CareDay | null>(null);
  const [notice, setNotice] = useState("");
  const [templateId, setTemplateId] = useState("puzzle");
  const [time, setTime] = useState("11:00");
  const [journal, setJournal] = useState("");
  const [recentDates, setRecentDates] = useState<string[]>([]);
  const [week, setWeek] = useState<WeekEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);

  const companion = companions.find((item) => item.id === companionId)!;
  const available = templatesFor(companionId);
  const report = day ? rhythmReport(day) : null;
  const selectedMoment = day?.moments.find((item) => item.id === selected) ?? null;

  useEffect(() => { setDate(localToday()); }, []);
  useEffect(() => {
    if (!day || journal === day.journal) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [day, journal]);
  useEffect(() => {
    if (!date) return;
    try {
      const loaded = loadDay(window.localStorage, date, companionId);
      setDay(loaded.day);
      setJournal(loaded.day.journal);
      setRecentDates(savedDates(window.localStorage, companionId));
      setWeek(weekEntries(window.localStorage, date, companionId));
      setNotice(loaded.recovered ? "A saved day could not be read, so a fresh plan was opened." : "");
    } catch {
      const fresh = createDay(date, companionId);
      setDay(fresh);
      setJournal(fresh.journal);
      setRecentDates([]);
      setWeek(weekDates(date).map(item => ({ date: item, saved: false, completed: 0, total: 0, feeling: null })));
      setNotice("Browser storage is unavailable. You can still plan and export this day.");
    }
    setSelected(null);
  }, [date, companionId]);

  function update(next: CareDay, message: string) {
    setDay(next);
    setNotice(message);
    try { saveDay(window.localStorage, next); setRecentDates(savedDates(window.localStorage, companionId)); setWeek(weekEntries(window.localStorage, date, companionId)); }
    catch { setNotice(`${message} Browser storage is unavailable; export a copy to keep it.`); }
  }

  function openSection(next: View, scroll = false) {
    setView(next);
    if (scroll) window.requestAnimationFrame(scrollToStudio);
  }

  function chooseIdea(id: string, title: string) {
    setTemplateId(id);
    setView("day");
    setNotice(`${title} selected. Choose a time to add it.`);
    window.requestAnimationFrame(() => {
      document.getElementById("add-moment")?.scrollIntoView({ behavior: "instant", block: "center" });
      document.getElementById("care-idea")?.focus({ preventScroll: true });
    });
  }

  function add() {
    if (!day) return;
    const [hours, minutes] = time.split(":").map(Number);
    const result = addMoment(day, templateId, hours * 60 + minutes);
    if (!result.ok) { setNotice(result.reason); return; }
    update(result.day, "Care moment added to the day.");
    setView("day");
  }

  function suggestTime() {
    if (!day) return;
    const template = available.find((item) => item.id === templateId);
    if (!template) return;
    const [hours, minutes] = time.split(":").map(Number);
    const slot = findOpenSlot(day, template.duration, hours * 60 + minutes);
    if (slot === null) { setNotice("There is no open time for this idea today. Try another day or move a moment."); return; }
    setTime(`${String(Math.floor(slot / 60)).padStart(2, "0")}:${String(slot % 60).padStart(2, "0")}`);
    setNotice(`An open ${template.duration}-minute space begins at ${formatTime(slot)}. Add it when ready.`);
  }

  function chooseDate(next: string) {
    if (!isDateKey(next)) { setNotice("Choose a valid calendar day."); return false; }
    if (next === date) return true;
    if (day && journal !== day.journal && !window.confirm("Discard the unsaved notebook entry for this day?")) return false;
    setDay(null);
    setDate(next);
    return true;
  }

  function chooseCompanion(next: CompanionId) {
    if (next === companionId) return;
    if (day && journal !== day.journal && !window.confirm("Discard the unsaved notebook entry for this companion?")) return;
    setDay(null);
    setCompanionId(next);
    setTemplateId(next === "fig" ? "wand" : "puzzle");
  }

  function adjacentDate(delta: number) {
    if (!isDateKey(date)) return;
    const next = new Date(`${date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + delta);
    chooseDate(next.toISOString().slice(0, 10));
  }

  function move(moment: CareMoment, value: string) {
    if (!day) return;
    const [hours, minutes] = value.split(":").map(Number);
    const result = moveMoment(day, moment.id, hours * 60 + minutes);
    if (result.ok) update(result.day, `${moment.title} moved to ${formatTime(hours * 60 + minutes)}.`);
    else setNotice(result.reason);
  }

  function edit(moment: CareMoment, patch: Pick<CareMoment, "title" | "duration" | "note">): string | null {
    if (!day) return "The day is still loading. Try again.";
    const result = editMoment(day, moment.id, patch);
    if (result.ok) { update(result.day, "Care moment updated."); return null; }
    return result.reason;
  }

  function reset() {
    if (!date) return;
    const fresh = createDay(date, companionId);
    try { clearDay(window.localStorage, date, companionId); setRecentDates(savedDates(window.localStorage, companionId)); setWeek(weekEntries(window.localStorage, date, companionId)); } catch { /* planning still works */ }
    setDay(fresh);
    setJournal("");
    setSelected(null);
    setNotice("The original example day has been restored.");
    resetDialog.current?.close();
  }

  function saveJournal() {
    if (!day) return;
    const normalized = journal.trim().slice(0, 2000);
    setJournal(normalized);
    update({ ...day, journal: normalized, updatedAt: new Date().toISOString() }, "Notebook entry saved in this browser.");
  }

  async function importPlan(file: File | undefined) {
    if (!file || !day) return;
    if (file.size > 100_000) { setNotice("That file is too large for a care day."); return; }
    if (journal !== day.journal && !window.confirm("Discard the unsaved notebook entry before importing?")) return;
    try {
      const restored = parseDay(await file.text(), date, companionId);
      if (!restored) { setNotice("This file is not a valid care day for the selected date and companion."); return; }
      update(restored, "Care day restored from your file.");
      setJournal(restored.journal);
    } catch { setNotice("This file could not be read. Your current day was kept."); }
  }

  function copyTomorrow() {
    if (!day) return;
    const next = new Date(`${day.date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const nextDate = next.toISOString().slice(0, 10);
    try {
      if (window.localStorage.getItem(storageKey(nextDate, companionId))) {
        setNotice(`${nextDate} already has a saved day. Open it before making changes.`);
        return;
      }
      saveDay(window.localStorage, copyDayTo(day, nextDate));
      setRecentDates(savedDates(window.localStorage, companionId));
      setWeek(weekEntries(window.localStorage, date, companionId));
      setNotice(`Today's rhythm copied to ${nextDate}. Completed marks and notes were cleared.`);
    } catch { setNotice("Browser storage is unavailable, so this day could not be copied."); }
  }

  return <div className="site-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Fieldnote, back to top"><span className="brand-mark" aria-hidden="true">f.</span><span>fieldnote<span className="brand-period">.</span></span></a>
      <nav className="main-nav" aria-label="Main navigation">
        {([["day", "The day"], ["notebook", "Notebook"], ["library", "Care library"]] as const).map(([id, label]) =>
          <button key={id} type="button" className={view === id ? "nav-link active" : "nav-link"} aria-current={view === id ? "page" : undefined} onClick={() => openSection(id, true)}>{label}</button>)}
      </nav>
      <span className="topbar-note">A little care, every day.</span>
    </header>

    <main id="top">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy"><span className="eyebrow">THE EVERYDAY CARE NOTEBOOK <span aria-hidden="true">✳</span> EST. FOR THE SMALL MOMENTS</span>
          <h1 id="hero-heading">Good days are <em>made of little things.</em></h1>
          <p>Make room for walks, play, a full bowl and the quiet in between. Shape a care rhythm that feels good for your companion and easy to remember.</p>
          <button className="hero-cta" type="button" onClick={() => openSection("day", true)}>Plan this day <span aria-hidden="true">↗</span></button>
          <span className="hero-caption">Thoughtful routines. No pressure to be perfect.</span>
        </div>
        <div className="hero-visual"><div className="portrait-wrap"><img src={`${assetBase}/images/dog.jpg`} alt="Editorial portrait of a golden retriever" /><span className="portrait-label">01 / GOOD COMPANY</span></div><div className="hero-sticker" aria-hidden="true">care<br />looks<br />good<br />on you.</div></div>
      </section>

      <section className="studio" id="studio" aria-labelledby="studio-heading">
        <div className="section-intro"><div><span className="eyebrow">YOUR COMPANION, YOUR PACE</span><h2 id="studio-heading">A day worth <em>remembering.</em></h2></div><p>Start with an illustrative day, then make it your own. Everything stays in this browser unless you export it.</p></div>
        <div className="companion-bar" role="group" aria-label="Choose a companion">
          {companions.map((pet) => <button key={pet.id} type="button" className={`companion-option ${companionId === pet.id ? "selected" : ""}`} aria-pressed={companionId === pet.id} onClick={() => chooseCompanion(pet.id)}><img src={`${assetBase}${pet.portrait}`} alt="" /><span><strong>{pet.name}</strong><small>{pet.species === "dog" ? "A good dog" : "A curious cat"}</small></span><span className="option-check" aria-hidden="true">{companionId === pet.id ? "✓" : "+"}</span></button>)}
          <span className="demo-note">Fictional companions · editorial pet photography</span>
        </div>

        <div className="week-strip"><div className="week-intro"><span className="eyebrow">THE WEEK IN LITTLE MOMENTS</span><strong>{week.filter(item => item.saved).length} saved {week.filter(item => item.saved).length === 1 ? "day" : "days"}</strong></div><div className="week-days" role="group" aria-label="Choose a care day this week">{week.map((item, index) => <button key={item.date} type="button" className={item.date === date ? "selected" : ""} aria-pressed={item.date === date} aria-label={`${item.date}, ${item.saved ? `${item.completed} of ${item.total} moments remembered` : "no saved plan"}`} onClick={() => chooseDate(item.date)}><span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span><strong>{Number(item.date.slice(-2))}</strong><small>{item.saved ? `${item.completed}/${item.total}` : "·"}</small></button>)}</div></div>

        <div className="workspace">
          <aside className="workspace-side"><span className="eyebrow">THE NOTEBOOK</span><h3>{companion.name}&apos;s<br /><em>little rituals.</em></h3><p>{companion.descriptor}</p>
            <nav className="side-tabs" aria-label="Notebook sections">{([["day", "Today’s rhythm"], ["notebook", "Notes & reflections"], ["library", "Care ideas"]] as const).map(([id, label], index) => <button key={id} type="button" className={view === id ? "side-tab active" : "side-tab"} aria-current={view === id ? "page" : undefined} onClick={() => openSection(id)}><span>0{index + 1}</span>{label}<span aria-hidden="true">↗</span></button>)}</nav>
            <div className="side-quote">“The ordinary days are the ones that add up.”</div>
          </aside>
          <div className="workspace-main">
            {view === "day" && <>
              <div className="panel-head"><div><span className="eyebrow">01 / THE DAY</span><h3>A day in good company.</h3></div><div className="date-navigation"><button type="button" aria-label="Previous day" onClick={() => adjacentDate(-1)}>←</button><label className="date-field">Choose a date<input type="date" value={date} onChange={(event) => chooseDate(event.target.value)} aria-label="Care plan date" /></label><button type="button" aria-label="Next day" onClick={() => adjacentDate(1)}>→</button></div></div>
              {!day ? <p className="loading-state" role="status">Opening your care notebook…</p> : <>
                <div className="rhythm-summary"><div><strong>{report?.count ?? 0}</strong><span>care moments</span></div><div><strong>{report?.completed ?? 0}</strong><span>remembered today</span></div><div><strong>{report?.openWindow}</strong><span>longest open window</span></div></div>
                <div className="timeline" aria-label="Care moments for the selected day">{day.moments.length ? day.moments.map((moment, index) => <article className={`moment ${moment.done ? "done" : ""}`} key={moment.id}>
                  <div className="moment-time"><span>{formatTime(moment.minute)}</span><span className="time-line" aria-hidden="true" /></div>
                  <div className="moment-card"><div className="moment-top"><span className="moment-index">0{index + 1} / {kindLabels[moment.kind]}</span><button type="button" className="check-button" aria-pressed={moment.done} aria-label={`${moment.done ? "Mark incomplete" : "Mark complete"}: ${moment.title}`} onClick={() => update(toggleMoment(day, moment.id), moment.done ? "Moment marked as not done." : "A little moment, well done.")}>{moment.done ? "✓ Done" : "Mark done"}</button></div><button type="button" className="moment-title" onClick={() => setSelected(moment.id)}>{moment.title} <span aria-hidden="true">↗</span></button><p>{moment.note}</p><div className="moment-bottom"><span>{moment.duration} min</span><label>Move to <input type="time" step={900} value={`${String(Math.floor(moment.minute / 60)).padStart(2, "0")}:${String(moment.minute % 60).padStart(2, "0")}`} onChange={(event) => move(moment, event.target.value)} /></label><button type="button" onClick={() => setSelected(moment.id)}>Edit</button></div></div>
                </article>) : <div className="empty-state"><h4>A clear page.</h4><p>Add a care idea below to begin a new rhythm.</p></div>}</div>
                <div className="add-panel" id="add-moment"><div><span className="eyebrow">ADD A LITTLE MOMENT</span><h4>Make space for care.</h4></div><div className="add-controls"><label>Care idea<select id="care-idea" value={templateId} onChange={(event) => setTemplateId(event.target.value)}>{available.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Start time<input type="time" step={900} value={time} onChange={(event) => setTime(event.target.value)} /></label><button type="button" onClick={add}>Add to day <span aria-hidden="true">+</span></button></div><button className="suggest-time" type="button" onClick={suggestTime}>Find an open time <span aria-hidden="true">↗</span></button></div>
                <div className="day-actions"><button type="button" onClick={copyTomorrow}>Copy to tomorrow ↗</button><button type="button" onClick={() => download(`fieldnote-${companionId}-${date}.json`, exportDay(day))}>Download day ↗</button><label className="import-action">Import day<input type="file" accept="application/json,.json" onChange={(event) => { void importPlan(event.target.files?.[0]); event.target.value = ""; }} /></label><button type="button" onClick={() => resetDialog.current?.showModal()}>Restore example day</button></div>
              </>}
            </>}
            {view === "notebook" && <div className="notebook-panel"><span className="eyebrow">02 / NOTES & REFLECTIONS</span><h3>The things you noticed.</h3><p>Remember an appetite, a new favourite game or just a quiet moment. This is a personal note, not a medical record.</p><div className="feeling-group" role="group" aria-label="How did this day feel?"><span>HOW DID THE DAY FEEL?</span><div>{feelings.map((item) => <button type="button" key={item.id} aria-pressed={day?.feeling === item.id} disabled={!day} onClick={() => { if (day) update({ ...day, feeling: day.feeling === item.id ? null : item.id, updatedAt: new Date().toISOString() }, `${item.label} feeling ${day.feeling === item.id ? "cleared" : "saved"} for this day.`); }}><span aria-hidden="true">{item.mark}</span>{item.label}</button>)}</div></div><label htmlFor="journal">A note for {companion.name} on {date || "today"}</label><textarea id="journal" maxLength={2000} value={journal} onChange={(event) => setJournal(event.target.value)} placeholder="Perhaps the walk was slower today, or the window perch was the favourite place…" /><div className="notebook-actions"><span>{journal.length} / 2000 characters · {day && journal !== day.journal ? "Unsaved changes" : "Saved"}</span><button type="button" onClick={saveJournal} disabled={!day || journal === day.journal}>Save note</button></div><div className="recent-pages"><h4>Recent pages</h4>{recentDates.length ? <div>{recentDates.slice(0, 6).map((saved) => <button type="button" key={saved} aria-current={saved === date ? "date" : undefined} onClick={() => { if (chooseDate(saved)) setView("day"); }}>{saved}<span aria-hidden="true">↗</span></button>)}</div> : <p>Your saved days will appear here.</p>}</div></div>}
            {view === "library" && <div className="library-panel"><span className="eyebrow">03 / CARE LIBRARY</span><h3>Ideas for the in-between.</h3><p>Small, flexible prompts for ordinary care. Pick one and place it into the day at a time that works.</p><div className="library-grid">{available.map((item, index) => <article key={item.id} className="idea-card"><span>0{index + 1} / {kindLabels[item.kind]}</span><h4>{item.title}</h4><p>{item.hint}</p><button type="button" onClick={() => chooseIdea(item.id, item.title)}>Add this idea ↗</button></article>)}</div></div>}
          </div>
        </div>
      </section>
      <section className="closing"><span className="eyebrow">FOR THE DAYS YOU SHARE</span><h2>Every little thing <em>is a big thing.</em></h2><p>Fieldnote is a fictional design study. It saves only in your browser and offers no bookings, diagnosis or professional animal-care advice.</p><button type="button" onClick={() => openSection("day", true)}>Back to the day ↗</button></section>
    </main>
    <footer><span className="brand">fieldnote<span className="brand-period">.</span></span><span>An everyday care notebook · illustrative demo</span><a href="#top">Back to top ↑</a></footer>
    <p className="sr-only" role="status" aria-live="polite">{notice}</p>{notice && <div className="toast" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
    <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title" onClick={(event) => { if (event.target === resetDialog.current) resetDialog.current?.close(); }}><h3 id="reset-title">Restore the example day?</h3><p>Your changes to this date and companion will be removed from this browser.</p><div><button type="button" onClick={() => resetDialog.current?.close()}>Keep my day</button><button type="button" onClick={reset}>Restore example</button></div></dialog>
    {selectedMoment && <MomentEditor moment={selectedMoment} onClose={() => setSelected(null)} onSave={(patch) => edit(selectedMoment, patch)} onRemove={() => { if (day) { update(removeMoment(day, selectedMoment.id), "Care moment removed."); setSelected(null); } }} />}
  </div>;
}

function MomentEditor({ moment, onClose, onSave, onRemove }: { moment: CareMoment; onClose: () => void; onSave: (patch: Pick<CareMoment, "title" | "duration" | "note">) => string | null; onRemove: () => void }) {
  const [title, setTitle] = useState(moment.title);
  const [duration, setDuration] = useState(moment.duration);
  const [note, setNote] = useState(moment.note);
  const [error, setError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = onSave({ title, duration, note });
    if (reason) setError(reason);
    else ref.current?.close();
  }
  return <dialog ref={ref} className="editor-dialog" aria-labelledby="editor-title" onClose={onClose} onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}><form onSubmit={save}><span className="eyebrow">EDIT CARE MOMENT</span><h3 id="editor-title">Make it yours.</h3><label>Moment name<input required value={title} maxLength={80} onChange={(event) => { setTitle(event.target.value); setError(""); }} /></label><label>Minutes<input required type="number" min={15} max={180} value={duration} onChange={(event) => { setDuration(Number(event.target.value)); setError(""); }} /></label><label>Note<textarea value={note} maxLength={500} onChange={(event) => { setNote(event.target.value); setError(""); }} /></label>{error && <p className="editor-error" role="alert">{error}</p>}{confirmRemove && <p className="editor-error" role="alert">Remove this moment from the day? This cannot be undone.</p>}<div className="editor-actions"><button type="button" onClick={() => confirmRemove ? onRemove() : setConfirmRemove(true)}>{confirmRemove ? "Confirm removal" : "Remove"}</button><button type="button" onClick={() => ref.current?.close()}>Cancel</button><button type="submit">Save moment</button></div></form></dialog>;
}
