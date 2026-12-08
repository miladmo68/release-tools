const MAX_STOPS = 6;

/** @param {{id:string,nights:number}[]} route */
export function isValidRoute(route, catalog) {
  if (!Array.isArray(route) || route.length < 1 || route.length > MAX_STOPS || route[0]?.id !== 'reykjavik') return false;
  const ids = new Set();
  for (const stop of route) {
    if (!stop || typeof stop.id !== 'string' || !catalog.has(stop.id) || ids.has(stop.id) || !Number.isInteger(stop.nights) || stop.nights < 1 || stop.nights > 4) return false;
    ids.add(stop.id);
  }
  return true;
}

export function addStop(route, id, catalog) {
  if (!catalog.has(id) || route.some((stop) => stop.id === id) || route.length >= MAX_STOPS) return route;
  const next = [...route, { id, nights: catalog.get(id).suggestedNights }];
  return isValidRoute(next, catalog) ? next : route;
}

export function removeStop(route, id, catalog) {
  if (id === 'reykjavik') return route;
  const next = route.filter((stop) => stop.id !== id);
  return isValidRoute(next, catalog) ? next : route;
}

export function moveStop(route, id, direction, catalog) {
  const from = route.findIndex((stop) => stop.id === id);
  const to = from + direction;
  if (from < 1 || to < 1 || to >= route.length || ![-1, 1].includes(direction)) return route;
  const next = route.slice();
  [next[from], next[to]] = [next[to], next[from]];
  return isValidRoute(next, catalog) ? next : route;
}

export function setNights(route, id, nights, catalog) {
  if (!Number.isInteger(nights) || nights < 1 || nights > 4) return route;
  const next = route.map((stop) => stop.id === id ? { ...stop, nights } : stop);
  return isValidRoute(next, catalog) ? next : route;
}

function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function summarizeRoute(route, catalog) {
  if (!isValidRoute(route, catalog)) throw new Error('Invalid journey route');
  const legs = route.slice(1).map((stop, index) => {
    const from = catalog.get(route[index].id);
    const to = catalog.get(stop.id);
    return { from: from.id, to: to.id, km: distanceKm(from, to) };
  });
  return {
    nights: route.reduce((sum, stop) => sum + stop.nights, 0),
    estimatedStay: route.reduce((sum, stop) => sum + stop.nights * catalog.get(stop.id).nightly, 0),
    indicativeKm: legs.reduce((sum, leg) => sum + leg.km, 0),
    legs,
  };
}

export function serializeRoute(route, catalog) {
  if (!isValidRoute(route, catalog)) throw new Error('Invalid journey route');
  return JSON.stringify({ format: 'driftline-route', version: 1, route }, null, 2);
}

export function parseRouteFile(text, catalog) {
  if (typeof text !== 'string' || text.length > 16_384) throw new Error('Choose a valid route file under 16 KB.');
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error('This file is not valid JSON.'); }
  if (value?.format !== 'driftline-route' || value.version !== 1 || !isValidRoute(value.route, catalog)) {
    throw new Error('This file does not contain a valid Driftline route.');
  }
  return value.route.map((stop) => ({ id: stop.id, nights: stop.nights }));
}

export function buildTimeline(route, catalog) {
  const summary = summarizeRoute(route, catalog);
  let nextDay = 1;
  return route.map((stop, index) => {
    const startDay = nextDay;
    nextDay += stop.nights;
    return {
      id: stop.id,
      name: catalog.get(stop.id).name,
      startDay,
      endDay: nextDay - 1,
      nights: stop.nights,
      incomingKm: index === 0 ? 0 : summary.legs[index - 1].km,
    };
  });
}
