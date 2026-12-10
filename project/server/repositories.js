import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { DestinationModel, JourneyDraftModel } from './model.js';

const seed = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));

export class JsonDestinationRepository {
  async list() { return structuredClone(seed); }
  async get(id) { return structuredClone(seed.find((stop) => stop.id === id) ?? null); }
}

export class MongoDestinationRepository {
  constructor(uri) { this.uri = uri; }
  async connect() {
    await mongoose.connect(this.uri);
    if (await DestinationModel.estimatedDocumentCount() === 0) await DestinationModel.insertMany(seed);
  }
  async list() { return DestinationModel.find({}).lean(); }
  async get(id) { return DestinationModel.findOne({ id }).lean(); }
  async close() { await mongoose.disconnect(); }
}

export class JsonJourneyDraftRepository {
  #drafts = new Map();
  async list() { return structuredClone([...this.#drafts.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))); }
  async get(id) { return structuredClone(this.#drafts.get(id) ?? null); }
  async save(draft) { const copy = structuredClone(draft); this.#drafts.set(copy.draftId, copy); return structuredClone(copy); }
  async delete(id) { return this.#drafts.delete(id); }
}

export class MongoJourneyDraftRepository {
  async list() { return JourneyDraftModel.find({}).sort({ updatedAt: -1 }).lean(); }
  async get(id) { return JourneyDraftModel.findOne({ draftId: id }).lean(); }
  async save(draft) { return JourneyDraftModel.findOneAndUpdate({ draftId: draft.draftId }, draft, { upsert: true, new: true }).lean(); }
  async delete(id) { const result = await JourneyDraftModel.deleteOne({ draftId: id }); return result.deletedCount > 0; }
}
