import { useState } from 'react';
import { destinations } from './data';
import RouteStudio from './RouteStudio';

const img = (name: string) => `${import.meta.env.BASE_URL}${name.replace(/^\//, '')}`;

export default function App() {
  const [routeRequest, setRouteRequest] = useState<{ id: string; sequence: number } | null>(null);
  function chooseStop(id: string) {
    setRouteRequest((current) => ({ id, sequence: (current?.sequence ?? 0) + 1 }));
    document.getElementById('journey')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <a className="wordmark" href="#top" aria-label="Driftline home"><span className="wordmark-mark">D<span>.</span></span><span>DRIFTLINE<small>JOURNEYS</small></span></a>
      <nav aria-label="Primary"><a href="#discover">Discover</a><a href="#journey">Your route</a><a href="#about">Our approach</a></nav>
      <a className="header-cta" href="#journey">Shape your journey <span aria-hidden="true">→</span></a>
    </header>
    <main id="main">
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line"/> THE ICELAND EDITION <span className="eyebrow-no">01 / 07</span></div>
          <h1 id="hero-title">Go where the <em>road</em> feels different.</h1>
          <p>A considered journey through Iceland's elemental landscapes. Start with a few places that call to you. We'll help the route take shape.</p>
          <div className="hero-actions"><a className="button button-light" href="#journey">Build your route <span aria-hidden="true">→</span></a><a className="text-link" href="#discover">Explore the places <span aria-hidden="true">↓</span></a></div>
          <div className="hero-meta"><span>64°N — 14°W</span><span>ICELAND, UNHURRIED</span></div>
        </div>
        <div className="hero-image"><img src={img('/images/vestrahorn.jpg')} alt="Vestrahorn rising above a black sand beach in Iceland"/><div className="image-caption"><span>01 / VESTRAHORN</span><span>THE LONG WAY IS THE GOOD WAY</span></div></div>
      </section>
      <section className="intro-band" id="about"><span>TRAVEL, COMPOSED WITH INTENTION</span><p>Not a checklist. <em>A story with room to breathe.</em></p><span>01 — 07</span></section>
      <section className="discover section-shell" id="discover" aria-labelledby="discover-title">
        <div className="section-heading"><div><span className="section-kicker">THE PLACES</span><h2 id="discover-title">Find your <em>north.</em></h2></div><p>Seven distinct chapters, from an easy city arrival to the dark sands of the east. Explore each place, then make the route your own.</p></div>
        <div className="destination-grid">
          {destinations.slice(1, 4).map((stop, i) => <article className={`destination-card destination-card-${i}`} key={stop.id}>
            <div className="card-image"><img src={img(stop.image)} alt={`${stop.name} landscape in Iceland`} loading="lazy"/><span>{stop.eyebrow}</span></div>
            <div className="card-body"><span>{stop.region} · {stop.kind}</span><h3>{stop.name}</h3><p>{stop.intro}</p><button type="button" onClick={() => chooseStop(stop.id)}>Add to your route <span aria-hidden="true">→</span></button></div>
          </article>)}
        </div>
      </section>
      <section className="journey section-shell" id="journey" aria-labelledby="journey-title"><div className="section-heading"><div><span className="section-kicker">THE ROUTE STUDIO</span><h2 id="journey-title">The journey <em>is yours.</em></h2></div><p>Move at your own pace. Add a landscape, linger a little longer, or take the quieter road.</p></div><RouteStudio requestedStop={routeRequest}/></section>
      <section className="closing" aria-labelledby="closing-title"><img src={img('/images/ring-road.jpg')} alt="A winding road along Iceland's coast" loading="lazy"/><div><span className="section-kicker">THE DRIFTLINE WAY</span><h2 id="closing-title">Leave space for the <em>unexpected.</em></h2><p>A great itinerary has structure without being rigid. Keep the moments that matter and leave room for a detour.</p><a href="#journey">Return to your route <span aria-hidden="true">↑</span></a></div></section>
    </main>
    <footer><span>DRIFTLINE JOURNEYS © 2026</span><p>Fictional studio and illustrative routes. No trip is booked or quoted by this demo.</p><a href="#top">Back to top ↑</a></footer>
  </>;
}
