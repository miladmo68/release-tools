import { isValidRoute, summarizeRoute } from '../src/route.js';

export class JourneyService {
  constructor(repository) { this.repository = repository; }
  async list({ kind, search } = {}) {
    const stops = await this.repository.list();
    const q = search?.trim().toLocaleLowerCase() ?? '';
    return stops.filter((stop) => (!kind || stop.kind === kind) && (!q || `${stop.name} ${stop.region} ${stop.intro}`.toLocaleLowerCase().includes(q)));
  }
  async get(id) { return this.repository.get(id); }
  async summarize(route) {
    const catalog = new Map((await this.repository.list()).map((stop) => [stop.id, stop]));
    if (!isValidRoute(route, catalog)) throw Object.assign(new Error('The route contains an unknown or invalid stop.'), { status: 400 });
    return summarizeRoute(route, catalog);
  }
}
