import { useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio';
import { defaultMix, layers, presets, type LayerId, type Mix, type SavedMix, type VoiceId } from './catalog';
import { exportMix, importMix, readSaved, saveMix, writeSaved } from './storage';
import './style.css';

type Page = 'studio' | 'library' | 'story';
const motionBehavior = (): ScrollBehavior => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const mmss = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

export default function App() {
  const [page, setPage] = useState<Page>('studio');
  const [mix, setMix] = useState<Mix>(defaultMix);
  const [saved, setSaved] = useState<SavedMix[]>([]);
  const [lastRemoved, setLastRemoved] = useState<{ item: SavedMix; index: number } | null>(null);
  const [shelfQuery, setShelfQuery] = useState('');
  const [storageError, setStorageError] = useState('');
  const [message, setMessage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [output, setOutput] = useState(70);
  const [solo, setSolo] = useState<LayerId | null>(null);
  const [remaining, setRemaining] = useState(defaultMix.duration * 60);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const engine = useRef<SoundEngine | null>(null);
  const deadline = useRef<number | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLFormElement>(null);
  const saveLauncher = useRef<HTMLButtonElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const navigationPending = useRef(false);

  useEffect(() => {
    engine.current = new SoundEngine();
    try { setSaved(readSaved()); } catch (error) { setStorageError(error instanceof Error ? error.message : 'Saved mixes are unavailable.'); }
    return () => { void engine.current?.stop(); };
  }, []);
  useEffect(() => { if (playing) engine.current?.setMix(mix); }, [mix, playing]);
  useEffect(() => { engine.current?.setOutput(output); }, [output]);
  useEffect(() => { engine.current?.setSolo(solo, mix); }, [solo, mix]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => { if (deadline.current !== null) setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))); }, 250);
    return () => window.clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (playing && remaining === 0) { deadline.current = null; void engine.current?.stop(); setPlaying(false); setMessage('Your listening session is complete.'); }
  }, [remaining, playing]);
  useEffect(() => {
    if (!saveOpen) return;
    nameRef.current?.focus();
    return () => saveLauncher.current?.focus();
  }, [saveOpen]);

  useEffect(() => {
    if (!navigationPending.current) return;
    navigationPending.current = false;
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [page]);

  const navigate = (next: Page) => {
    if (next === page) document.querySelector<HTMLElement>('main h1')?.focus();
    else navigationPending.current = true;
    setPage(next);
    window.scrollTo({ top: 0, behavior: motionBehavior() });
  };
  const handleDialogKeys = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); setSaveOpen(false); return; }
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button, input:not([disabled]), textarea:not([disabled])'));
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };
  const loadMix = (next: Mix) => {
    setMix({ ...next, voices: { ...next.voices }, levels: { ...next.levels } });
    setSolo(null);
    setRemaining(next.duration * 60);
    if (playing) deadline.current = Date.now() + next.duration * 60_000;
    if (page !== 'studio') navigationPending.current = true;
    setPage('studio');
    setMessage(`${next.name} is on the console.`);
    window.scrollTo({ top: 0, behavior: motionBehavior() });
  };
  const updateLevel = (id: LayerId, value: number) => {
    setMix(current => ({ ...current, name: 'Custom session', levels: { ...current.levels, [id]: value } }));
  };
  const updateVoice = (id: LayerId, voice: VoiceId) => {
    setMix(current => ({ ...current, name: 'Custom session', voices: { ...current.voices, [id]: voice } }));
  };
  const togglePlayback = async () => {
    if (playing) { if (deadline.current !== null) setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))); deadline.current = null; await engine.current?.stop(); setPlaying(false); setMessage('Playback paused.'); return; }
    try {
      const seconds = remaining === 0 ? mix.duration * 60 : remaining;
      if (remaining === 0) setRemaining(seconds);
      await engine.current?.start(mix);
      deadline.current = Date.now() + seconds * 1000;
      setPlaying(true);
      setMessage('Listening session started. Sound is created on this device.');
    } catch { setMessage('Audio could not start. Check your browser sound settings and try again.'); }
  };
  const submitSave = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const next = saveMix({ ...mix, name: draftName, description: draftNote.trim() }, saved);
      setSaved(next);
      setMix(current => ({ ...current, name: draftName.trim(), description: draftNote.trim() }));
      setSaveOpen(false);
      setSaveError('');
      setMessage('Mix saved on this device.');
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'The mix could not be saved.'); }
  };
  const removeSaved = (id: string) => {
    try {
      const index = saved.findIndex(item => item.id === id);
      if (index < 0) return;
      const next = saved.filter(item => item.id !== id);
      writeSaved(next);
      setLastRemoved({ item: saved[index], index });
      setSaved(next);
      setMessage('Mix removed from this device.');
    }
    catch { setMessage('This mix could not be removed. Check browser storage and try again.'); }
  };
  const undoRemove = () => {
    if (!lastRemoved) return;
    try {
      const next = [...saved];
      next.splice(lastRemoved.index, 0, lastRemoved.item);
      writeSaved(next);
      setSaved(next);
      setLastRemoved(null);
      setMessage('Mix restored to your shelf.');
    } catch { setMessage('This mix could not be restored. Check browser storage and try again.'); }
  };
  const handleImport = async (file?: File) => {
    if (!file) return;
    try { const imported = importMix(await file.text()); loadMix(imported); setMessage(`${imported.name} imported to the console. Save it to keep it here.`); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'The settings file could not be opened.'); }
    finally { if (importRef.current) importRef.current.value = ''; }
  };
  const filteredSaved = saved.filter(item => `${item.name} ${item.description}`.toLocaleLowerCase().includes(shelfQuery.trim().toLocaleLowerCase()));

  const resetLibrary = () => {
    try { writeSaved([]); setSaved([]); setStorageError(''); setMessage('Saved mixes reset.'); }
    catch { setMessage('Browser storage could not be reset.'); }
  };

  return <div className="app-shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <button className="brand" type="button" onClick={() => navigate('studio')} aria-label="Sonora home"><span className="brand-symbol" aria-hidden="true"><i/><i/><i/></span><span>SONORA<span className="brand-dot">.</span></span></button>
      <nav className="primary-nav" aria-label="Main navigation">
        {([['studio', 'Studio'], ['library', 'Your mixes'], ['story', 'The idea']] as const).map(([id, label]) => <button type="button" key={id} className={page === id ? 'nav-active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>{label}</button>)}
      </nav>
      <span className="header-caption">A PLACE TO LISTEN</span>
    </header>

    <main id="main">
      {page === 'studio' && <>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-line"/> YOUR OWN SOUND, YOUR OWN SPACE</span><h1 id="hero-title" tabIndex={-1}>Find your<br/><em>frequency.</em></h1><p>Some moments need a little less noise. Shape a listening space from three simple layers, then let the rest of the world fall away.</p><button type="button" className="text-link" onClick={() => document.getElementById('console')?.scrollIntoView({ behavior: motionBehavior() })}>Enter the studio <span aria-hidden="true">↓</span></button></div>
          <div className="hero-image" role="img" aria-label="Real close-up photograph of a synthesizer keyboard in violet studio light"><span className="image-index">FIG. 01 / THE SPACE BETWEEN NOTES</span></div>
          <div className="hero-vertical" aria-hidden="true">LISTEN DEEPER · STAY A WHILE ·</div>
        </section>
        <section className="intro-strip" aria-label="About the sound"><span>01 / AN INVITATION</span><p>Not a playlist. <strong>A place to make room for your thoughts.</strong></p><span>↓ &nbsp; THE STUDIO</span></section>
        <section className="studio-section" id="console" aria-labelledby="studio-title">
          <div className="section-heading"><div><span className="eyebrow dark">THE LISTENING STUDIO / 02</span><h2 id="studio-title">Make it yours<span className="accent-dot">.</span></h2></div><p>Start with a feeling. Move the faders until it feels like yours. Every sound is made live in your browser.</p></div>
          <div className="studio-layout">
            <aside className="preset-panel" aria-labelledby="preset-title"><div className="panel-topline"><span>START SOMEWHERE</span><span>01—03</span></div><h3 id="preset-title">Choose a mood</h3><p>Three starting points. Nothing is set in stone.</p><div className="preset-list">{presets.map((preset, index) => <button className={`preset-card ${mix.name === preset.name ? 'selected' : ''}`} type="button" key={preset.name} onClick={() => loadMix(preset)} aria-label={`Load ${preset.name} preset`}><span className="preset-number">0{index + 1}</span><span className="preset-copy"><strong>{preset.name}</strong><small>{preset.description}</small></span><span className="preset-arrow" aria-hidden="true">→</span></button>)}</div><div className="preset-footer">Fictional presets · Original browser-created sound</div></aside>
            <div className="console-panel"><div className="console-head"><div><span className="console-kicker">NOW ON THE CONSOLE</span><h3>{mix.name}</h3></div><span className={`live-indicator ${playing ? 'is-playing' : ''}`}><i/> {playing ? 'SOUND ON' : 'READY TO PLAY'}</span></div><div className="wave-display" aria-hidden="true"><span className="wave-line">{Array.from({ length: 42 }, (_, i) => <i key={i} style={{ height: `${12 + (Math.sin(i * 1.12) + 1) * 20 + (i % 5) * 7}%` }}/>)}</span><span className="wave-caption">THREE LAYERS · ONE MOMENT</span></div><div className="channel-list">{layers.map((layer, index) => <div className="channel" key={layer.id}><div className="channel-identity"><span className="channel-index">0{index + 1}</span><div><h4>{layer.label}</h4><p>{layer.hint}</p></div></div><div className="channel-controls"><button className={`solo-button ${solo === layer.id ? 'solo-active' : ''}`} type="button" aria-pressed={solo === layer.id} onClick={() => setSolo(current => current === layer.id ? null : layer.id)} aria-label={`${solo === layer.id ? 'Stop soloing' : 'Solo'} ${layer.label.toLowerCase()} channel`}>{solo === layer.id ? 'SOLO ON' : 'SOLO'}</button><label className="voice-label" htmlFor={`voice-${layer.id}`}>Sound</label><select id={`voice-${layer.id}`} value={mix.voices[layer.id]} onChange={event => updateVoice(layer.id, event.target.value as VoiceId)}>{layer.choices.map(choice => <option value={choice.id} key={choice.id}>{choice.label}</option>)}</select><label className="volume-label" htmlFor={`level-${layer.id}`}>Level <span>{mix.levels[layer.id]}%</span></label><input id={`level-${layer.id}`} type="range" min="0" max="100" value={mix.levels[layer.id]} onChange={event => updateLevel(layer.id, Number(event.target.value))} style={{ '--level': `${mix.levels[layer.id]}%` } as React.CSSProperties}/></div></div>)}</div><div className="output-control"><label htmlFor="output">MASTER OUTPUT <span>{output}%</span></label><input id="output" type="range" min="0" max="100" value={output} onChange={event => setOutput(Number(event.target.value))} style={{ '--level': `${output}%` } as React.CSSProperties}/><small>Keep the volume comfortable, especially with headphones.</small></div><div className="transport"><div className="timer"><label htmlFor="duration">SESSION LENGTH</label><select id="duration" value={mix.duration} onChange={event => { const duration = Number(event.target.value); setMix(current => ({ ...current, duration })); setRemaining(duration * 60); if (playing) deadline.current = Date.now() + duration * 60_000; }}><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="25">25 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option>{![5, 15, 25, 45, 60, 90].includes(mix.duration) && <option value={mix.duration}>{mix.duration} minutes (imported)</option>}</select></div><span className="time-left" aria-label={`${Math.ceil(remaining / 60)} minutes remaining`}>{mmss(remaining)}</span><button type="button" className="play-button" onClick={() => void togglePlayback()}>{playing ? 'Pause sound' : 'Start listening'} <span aria-hidden="true">{playing ? 'Ⅱ' : '▸'}</span></button></div><div className="session-progress" role="progressbar" aria-label="Session elapsed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number(((1 - remaining / (mix.duration * 60)) * 100).toFixed(1))}><span style={{ width: `${Math.max(0, Math.min(100, (1 - remaining / (mix.duration * 60)) * 100))}%` }}/></div></div>
          </div>
          <div className="studio-actions"><button ref={saveLauncher} type="button" onClick={() => { setSaveError(''); setDraftName(mix.name === 'Custom session' ? '' : mix.name); setDraftNote(mix.description); setSaveOpen(true); }}>＋ Save this mix</button><button type="button" onClick={() => { exportMix(mix); setMessage('Mix settings downloaded as JSON.'); }}>↓ Export settings</button><button type="button" onClick={() => importRef.current?.click()}>↑ Import settings</button><input ref={importRef} className="sr-only" type="file" accept=".json,application/json" aria-label="Import Sonora settings file" onChange={event => void handleImport(event.target.files?.[0])}/><button type="button" onClick={() => loadMix(defaultMix)}>↺ Reset console</button></div>
        </section>
        <section className="sound-note" aria-labelledby="sound-note-title"><div className="sound-note-image"><img src="/sonora-listening-studio/images/console.webp" alt="Real close-up photograph of the faders on a recording console" loading="lazy"/><span>FIG. 02 / A GESTURE OF SOUND</span></div><div className="sound-note-copy"><span className="eyebrow">LESS NOISE, MORE ROOM / 03</span><h2 id="sound-note-title">Tune the room.<br/><em>Keep the feeling.</em></h2><p>Every adjustment changes what you hear. Keep a mix for later or take its settings with you. No account is required.</p><button type="button" onClick={() => navigate('library')}>Explore your shelf →</button></div></section>
      </>}
      {page === 'library' && <section className="subpage" aria-labelledby="library-title">
        <span className="eyebrow dark">YOUR PRIVATE SHELF / 03</span>
        <h1 id="library-title" tabIndex={-1}>Saved for<br/><em>another day.</em></h1>
        <p className="subpage-lead">Your mixes stay in this browser, up to 30 at a time. No account, no upload, no listening history.</p>
        {storageError && <div className="notice error" role="alert"><p>{storageError}</p><button type="button" onClick={resetLibrary}>Reset saved mixes</button></div>}
        {!storageError && (saved.length ? <>
          <div className="shelf-tools"><label htmlFor="shelf-search">Find a saved mix</label><input id="shelf-search" type="search" value={shelfQuery} onChange={event => setShelfQuery(event.target.value)} placeholder="Search names or notes"/><span aria-live="polite">{filteredSaved.length} of {saved.length} mixes</span></div>
          {filteredSaved.length ? <div className="saved-grid">{filteredSaved.map((item, index) => <article className="saved-card" key={item.id} style={{ '--card-color': item.color } as React.CSSProperties}><span className="saved-index">MIX / {String(index + 1).padStart(2, '0')}</span><span className="saved-orbit" aria-hidden="true"/><h2>{item.name}</h2><p>{item.description || 'A moment made your own.'}</p><span className="saved-meta">{item.duration} MIN · {new Date(item.createdAt).toLocaleDateString()}</span><div><button type="button" onClick={() => loadMix(item)}>Load mix →</button><button type="button" onClick={() => removeSaved(item.id)} aria-label={`Delete ${item.name}`}>Remove</button></div></article>)}</div> : <div className="empty-shelf"><span aria-hidden="true">⌕</span><h2>No mixes match that search.</h2><p>Try a different name or note.</p><button type="button" onClick={() => setShelfQuery('')}>Clear search →</button></div>}
        </> : <div className="empty-shelf"><span aria-hidden="true">◎</span><h2>Nothing on the shelf yet.</h2><p>Find a starting point in the studio, make it yours, and save it here for later.</p><button type="button" onClick={() => navigate('studio')}>Open the studio →</button></div>)}
      </section>}
      {page === 'story' && <section className="subpage story-page" aria-labelledby="story-title"><span className="eyebrow dark">THE IDEA / 04</span><h1 id="story-title" tabIndex={-1}>Listening is<br/><em>an act of making.</em></h1><p className="subpage-lead">Sonora is a quiet instrument for shaping the atmosphere around you. Begin with a mood, then adjust the tone, pulse and texture until the room feels right.</p><div className="story-photo"><img src="/sonora-listening-studio/images/piano.webp" alt="Real photograph of unbranded piano keys in low light" loading="lazy"/><span>FIG. 03 / SPACE FOR THE NEXT NOTE</span></div><div className="story-grid"><article><span>01 / SOUND</span><h2>Created as you listen.</h2><p>The three channels are synthesized by your browser. There are no streaming tracks, performers or hidden subscriptions.</p></article><article><span>02 / PRIVACY</span><h2>Yours to keep.</h2><p>Saved mixes live only in this browser. Export a settings file if you want a portable copy.</p></article><article><span>03 / HONESTY</span><h2>A thoughtful demo.</h2><p>Presets and product details are illustrative. There is no real account, payment or service behind this experience.</p></article></div><button className="story-cta" type="button" onClick={() => navigate('studio')}>Return to the studio →</button></section>}
    </main>
    <footer className="site-footer"><span>SONORA<span className="brand-dot">.</span></span><p>Make space for the moment you are in.</p><button type="button" onClick={() => navigate('story')}>The idea →</button><small>© 2026 Sonora · A fictional listening studio</small></footer>
    {message && <div className="feedback" role="status" aria-live="polite"><span>{message}</span>{lastRemoved && message === 'Mix removed from this device.' && <button type="button" onClick={undoRemove}>Undo</button>}<button type="button" onClick={() => setMessage('')} aria-label="Dismiss message">×</button></div>}
    {saveOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSaveOpen(false); }}><form ref={dialogRef} className="save-modal" onSubmit={submitSave} role="dialog" aria-modal="true" aria-labelledby="save-title" onKeyDown={handleDialogKeys}><button type="button" className="modal-close" onClick={() => setSaveOpen(false)} aria-label="Close save dialog">×</button><span className="eyebrow dark">KEEP THE FEELING</span><h2 id="save-title">Name this mix.</h2><p>It will be saved on this device, ready when you return. Your private shelf holds up to 30 mixes.</p><label htmlFor="mix-name">Mix name</label><input ref={nameRef} id="mix-name" maxLength={48} required value={draftName} onChange={event => setDraftName(event.target.value)} placeholder="e.g. A little room to think"/><label htmlFor="mix-note">A note for later <span>(optional)</span></label><textarea id="mix-note" maxLength={160} value={draftNote} onChange={event => setDraftNote(event.target.value)} placeholder="What does this moment feel like?"/>{saveError && <p className="modal-error" role="alert">{saveError}</p>}<div className="modal-actions"><button type="button" onClick={() => setSaveOpen(false)}>Cancel</button><button type="submit">Save to your shelf →</button></div></form></div>}
  </div>;
}
