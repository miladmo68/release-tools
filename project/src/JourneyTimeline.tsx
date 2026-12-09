import { destinationById } from './data';
import { buildTimeline } from './route';
import type { RouteStop } from './types';

export default function JourneyTimeline({ route, arrivalDate, activeId, onSelect }: { route: RouteStop[]; arrivalDate: string; activeId: string; onSelect: (id: string) => void }) {
  const timeline = buildTimeline(route, destinationById, arrivalDate);
  return <section className="timeline" aria-labelledby="timeline-title">
    <div className="timeline-header"><div><span className="section-kicker">THE SHAPE OF YOUR JOURNEY</span><h3 id="timeline-title">Day by <em>day.</em></h3></div><p>A suggested sequence only. The span between stops is measured directly on the map, not along roads.</p></div>
    <ol className="timeline-list">
      {timeline.map((chapter, index) => <li key={chapter.id}>
        <button type="button" className={activeId === chapter.id ? 'timeline-card current' : 'timeline-card'} onClick={() => onSelect(chapter.id)} aria-label={`View ${chapter.name}, ${chapter.nights} nights, days ${chapter.startDay} to ${chapter.endDay}`}>
          <span className="timeline-number">{String(index + 1).padStart(2, '0')} <span aria-hidden="true">→</span></span>
          <strong>{chapter.name}</strong>
          <span>DAY {String(chapter.startDay).padStart(2, '0')}{chapter.startDay === chapter.endDay ? '' : `—${String(chapter.endDay).padStart(2, '0')}`} · {chapter.nights} {chapter.nights === 1 ? 'NIGHT' : 'NIGHTS'}</span>
          {chapter.startDate && <span className="timeline-date">{chapter.startDate === chapter.endDate ? chapter.startDate : `${chapter.startDate} → ${chapter.endDate}`}</span>}
          <small>{index === 0 ? 'The arrival' : `${chapter.incomingKm} km map span from previous stop`}</small>
        </button>
      </li>)}
    </ol>
  </section>;
}
