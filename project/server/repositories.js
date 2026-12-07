import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { DestinationModel } from './model.js';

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
