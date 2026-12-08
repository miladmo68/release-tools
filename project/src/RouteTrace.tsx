import { destinationById } from './data';
import type { RouteStop } from './types';

const bounds = { west: -22.3, east: -14.4, north: 64.5, south: 63.2 };

function position(id: string) {
  const stop = destinationById.get(id)!;
  return {
    x: 48 + ((stop.longitude - bounds.west) / (bounds.east - bounds.west)) * 804,
    y: 55 + ((bounds.north - stop.latitude) / (bounds.north - bounds.south)) * 230,
  };
}

export default function RouteTrace({ route }: { route: RouteStop[] }) {
  const points = route.map((item) => position(item.id));
  const description = route.map((item) => destinationById.get(item.id)!.name).join(' → ');
  return <section className="trace" aria-labelledby="trace-title">
    <div className="trace-copy"><span className="section-kicker">THE GEOGRAPHY</span><h3 id="trace-title">Follow the <em>thread.</em></h3><p>Your stops traced by their approximate coordinates. The line shows the sequence in open space, never a road or recommended driving route.</p></div>
    <div className="trace-chart"><svg viewBox="0 0 900 340" role="img" aria-label={`Straight-line route trace: ${description}`} preserveAspectRatio="xMidYMid meet">
      <defs><pattern id="trace-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="#3a5147" strokeWidth="1"/></pattern></defs>
      <rect width="900" height="340" fill="url(#trace-grid)" opacity=".65"/>
      <text x="32" y="32" fill="#adbea8" fontSize="11" letterSpacing="2">ICELAND / 64° N</text>
      <text x="753" y="320" fill="#adbea8" fontSize="11" letterSpacing="2">ATLANTIC →</text>
      {points.length > 1 && <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke="#c9d18a" strokeWidth="2.5" strokeDasharray="7 6"/>}
      {points.map(({ x, y }, index) => <g key={route[index].id}><circle cx={x} cy={y} r="12" fill="#172923" stroke="#c9d18a" strokeWidth="2"/><circle cx={x} cy={y} r="3" fill="#c9d18a"/><text x={x + 18} y={y - 11} fill="#f5f2ea" fontSize="12" fontWeight="600">{String(index + 1).padStart(2, '0')} {destinationById.get(route[index].id)!.name}</text></g>)}
    </svg></div><p className="trace-hint">Swipe to follow the trace →</p>
  </section>;
}
