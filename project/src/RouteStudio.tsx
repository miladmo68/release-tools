import { useEffect, useMemo, useState } from 'react';
import { destinationById, destinations, initialRoute } from './data';
import { addStop, getPacingNotes, isValidArrivalDate, isValidRoute, moveStop, parseJourneyFile, removeStop, serializeJourney, setNights, summarizeRoute } from './route';
import type { RouteStop } from './types';
import JourneyTimeline from './JourneyTimeline';
import RouteTrace from './RouteTrace';

const STORAGE_KEY = 'driftline-route-v1';
const DATE_KEY = 'driftline-arrival-v1';
const image = (name: string) => `${import.meta.env.BASE_URL}${name.replace(/^\//, '')}`;

function loadRoute(): RouteStop[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return isValidRoute(saved, destinationById) ? saved : initialRoute;
  } catch { return initialRoute; }
}

function loadArrivalDate(): string {
  try { const saved = localStorage.getItem(DATE_KEY) ?? ''; return isValidArrivalDate(saved) ? saved : ''; }
  catch { return ''; }
}

export default function RouteStudio({ requestedStop }: { requestedStop: { id: string; sequence: number } | null }) {
  const [route, setRoute] = useState<RouteStop[]>(loadRoute);
  const [arrivalDate, setArrivalDate] = useState(loadArrivalDate);
  const [activeId, setActiveId] = useState(initialRoute[0].id);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [fileError, setFileError] = useState('');
  const summary = useMemo(() => summarizeRoute(route, destinationById), [route]);
  const pacingNotes = useMemo(() => getPacingNotes(route, destinationById), [route]);
  const available = destinations.filter((stop) => !route.some((item) => item.id === stop.id) && `${stop.name} ${stop.region} ${stop.kind}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const selected = destinationById.get(activeId) ?? destinations[0];

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(route)); }
    catch { /* The route remains usable in this tab. */ }
  }, [route]);

  useEffect(() => {
    try { if (arrivalDate) localStorage.setItem(DATE_KEY, arrivalDate); else localStorage.removeItem(DATE_KEY); }
    catch { /* The date remains usable in this tab. */ }
  }, [arrivalDate]);

  useEffect(() => {
    if (!requestedStop) return;
    const destination = destinationById.get(requestedStop.id);
    if (!destination) return;
    setActiveId(requestedStop.id);
    const next = addStop(route, requestedStop.id, destinationById);
    setRoute(next);
    setStatus(next === route ? route.some((item) => item.id === requestedStop.id) ? `${destination.name} is already in your route.` : 'Your route is full. Remove a stop before adding another.' : `${destination.name} added to your route.`);
  }, [requestedStop]);

  function change(next: RouteStop[], message: string) {
    if (next === route) return;
    setRoute(next);
    setStatus(message);
  }

  function add(id: string) {
    const next = addStop(route, id, destinationById);
    change(next, `${destinationById.get(id)?.name} added to your route.`);
    if (next !== route) setActiveId(id);
  }

  function remove(id: string) {
    const next = removeStop(route, id, destinationById);
    change(next, `${destinationById.get(id)?.name} removed from your route.`);
    if (activeId === id) setActiveId(next[0].id);
  }

  function reset() {
    if (!window.confirm('Restore the starting route? Your changes on this device will be replaced.')) return;
    setRoute(initialRoute);
    setArrivalDate('');
    setActiveId(initialRoute[0].id);
    setStatus('Starting route restored.');
  }

  function download() {
    const stops = route.map((item, index) => `${index + 1}. ${destinationById.get(item.id)?.name} — ${item.nights} night${item.nights === 1 ? '' : 's'}`).join('\n');
    const text = `DRIFTLINE JOURNEYS — PRIVATE TRIP BRIEF\n\n${arrivalDate ? `Arrival: ${arrivalDate}` : 'Arrival: date to be chosen'}\n\n${stops}\n\n${summary.nights} nights · ${summary.indicativeKm} km straight-line span between stops · illustrative stay guide CAD ${summary.estimatedStay.toLocaleString()}\n\nThis is a fictional planning preview. Distances are straight-line estimates, not road directions. No booking, quote or reservation has been made.\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'driftline-trip-brief.txt';
    link.click();
    URL.revokeObjectURL(url);
    setStatus('Your private trip brief was downloaded.');
  }

  function saveRoute() {
    const url = URL.createObjectURL(new Blob([serializeJourney(route, arrivalDate, destinationById)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'driftline-route.json';
    link.click();
    URL.revokeObjectURL(url);
    setStatus('Your editable route was downloaded.');
  }

  async function importRoute(file?: File) {
    if (!file) return;
    try {
      if (file.size > 16_384) throw new Error('Choose a route file under 16 KB.');
      const restored = parseJourneyFile(await file.text(), destinationById);
      setRoute(restored.route);
      setArrivalDate(restored.arrivalDate);
      setActiveId(restored.route[0].id);
      setFileError('');
      setStatus('Your saved route was restored on this device.');
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'This route could not be opened.');
    }
  }

  return <><div className="studio-grid">
    <div className="route-panel">
      <div className="panel-topline"><span>YOUR ROUTE <b>{String(route.length).padStart(2, '0')} STOPS</b></span><button type="button" className="subtle-action" onClick={reset}>Restore route</button></div>
      <ol className="route-list" aria-label="Stops in your journey">
        {route.map((item, index) => {
          const stop = destinationById.get(item.id)!;
          return <li key={item.id} className={activeId === item.id ? 'route-item active' : 'route-item'}>
            <button type="button" className="route-select" onClick={() => setActiveId(item.id)} aria-current={activeId === item.id ? 'step' : undefined}>
              <span className="route-index">{String(index + 1).padStart(2, '0')}</span><span><strong>{stop.name}</strong><small>{stop.region} · {stop.kind}</small></span><span aria-hidden="true">→</span>
            </button>
            <div className="route-controls"><label htmlFor={`nights-${stop.id}`}>Nights</label><select id={`nights-${stop.id}`} value={item.nights} onChange={(event) => change(setNights(route, item.id, Number(event.target.value), destinationById), `${stop.name} stay changed to ${event.target.value} nights.`)}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select><button type="button" disabled={index < 2} aria-label={`Move ${stop.name} earlier`} onClick={() => change(moveStop(route, item.id, -1, destinationById), `${stop.name} moved earlier.`)}>↑</button><button type="button" disabled={index === 0 || index === route.length - 1} aria-label={`Move ${stop.name} later`} onClick={() => change(moveStop(route, item.id, 1, destinationById), `${stop.name} moved later.`)}>↓</button><button type="button" disabled={index === 0} aria-label={`Remove ${stop.name}`} onClick={() => remove(item.id)}>×</button></div>
          </li>;
        })}
      </ol>
      <div className="add-stop"><label htmlFor="stop-search">ADD A LANDSCAPE</label><input id="stop-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the places"/><div className="add-results">{route.length >= 6 ? <p>Your route has reached six stops. Remove one to explore another.</p> : available.length ? available.map((stop) => <button key={stop.id} type="button" onClick={() => add(stop.id)}><span>{stop.name}<small>{stop.kind}</small></span><span aria-hidden="true">＋</span></button>) : <p>No matching places. Try a different search.</p>}</div></div>
    </div>
    <div className="place-panel"><div className="place-image"><img src={image(selected.image)} alt={`${selected.name} landscape in Iceland`}/><span>{selected.eyebrow}</span></div><div className="place-copy"><span>{selected.region} / {selected.season}</span><h3>{selected.name}</h3><p className="place-intro">{selected.intro}</p><p>{selected.detail}</p><div className="place-highlight"><span>THE MOMENT</span><strong>{selected.highlight}</strong></div></div></div>
    <aside className="brief-panel" aria-label="Journey brief"><span className="brief-eyebrow">THE JOURNEY, SO FAR</span><h3>A route with <em>room.</em></h3><p>Make it yours before the details come into focus.</p><div className="arrival-field"><label htmlFor="arrival-date">Arrival date <span>(optional)</span></label><input id="arrival-date" type="date" value={arrivalDate} onChange={(event) => { const value = event.target.value; if (!value || isValidArrivalDate(value)) { setArrivalDate(value); setStatus(value ? `Journey starts ${value}.` : 'Arrival date cleared.'); } }} /></div><dl><div><dt>Nights away</dt><dd>{String(summary.nights).padStart(2, '0')}</dd></div><div><dt>Places to pause</dt><dd>{String(route.length).padStart(2, '0')}</dd></div><div><dt>Map span*</dt><dd>{summary.indicativeKm} km</dd></div><div><dt>Stay guide*</dt><dd>CAD {summary.estimatedStay.toLocaleString()}</dd></div></dl><div className="pacing-notes" aria-label="Route pacing notes"><strong>PACE CHECK</strong>{pacingNotes.length ? <ul>{pacingNotes.map((note) => <li key={note.id}>{note.message}</li>)}</ul> : <p>Your route leaves room to take it slowly.</p>}</div><p className="brief-note">*Illustrative nightly figures and straight-line span between stops. Road distance, lodging and availability vary. No booking or quote is made.</p><button type="button" className="brief-button" onClick={download}>Download trip brief <span aria-hidden="true">→</span></button><div className="route-file-actions"><button type="button" onClick={saveRoute}>Save editable route</button><label htmlFor="route-file">Open saved route</label><input id="route-file" type="file" accept="application/json,.json" onChange={(event) => { void importRoute(event.target.files?.[0]); event.target.value = ''; }}/></div>{fileError && <p className="file-error" role="alert">{fileError}</p>}<p role="status" className="studio-status" aria-live="polite">{status}</p></aside>
  </div><JourneyTimeline route={route} arrivalDate={arrivalDate} activeId={activeId} onSelect={(id) => { setActiveId(id); document.querySelector('.place-panel')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }}/><RouteTrace route={route}/></>;
}
