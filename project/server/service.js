import { buildTimeline, isValidArrivalDate, isValidRoute, summarizeRoute } from '../src/route.js';
import { randomUUID } from 'node:crypto';

export class JourneyService {
  constructor(repository, drafts) { this.repository = repository; this.drafts = drafts; }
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
  async plan(route, arrivalDate = '') {
    if (arrivalDate && !isValidArrivalDate(arrivalDate)) throw Object.assign(new Error('Choose a valid arrival date.'), { status: 400 });
    const catalog = new Map((await this.repository.list()).map((stop) => [stop.id, stop]));
    if (!isValidRoute(route, catalog)) throw Object.assign(new Error('The route contains an unknown or invalid stop.'), { status: 400 });
    return { summary: summarizeRoute(route, catalog), timeline: buildTimeline(route, catalog, arrivalDate) };
  }
  async listDrafts() { return this.drafts.list(); }
  async getDraft(id) { return this.drafts.get(id); }
  async saveDraft(route, arrivalDate = '', id = null) {
    await this.plan(route, arrivalDate);
    if (id && !(await this.drafts.get(id))) return null;
    return this.drafts.save({ draftId: id ?? randomUUID(), route: route.map(({ id: stopId, nights }) => ({ id: stopId, nights })), arrivalDate, updatedAt: new Date().toISOString() });
  }
  async deleteDraft(id) { return this.drafts.delete(id); }
}
