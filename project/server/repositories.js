import { MixModel } from './model.js';

export class JsonMixRepository {
  constructor(seed = []) { this.items = [...seed]; }
  async list() { return [...this.items]; }
  async put(mix) { this.items = [mix, ...this.items.filter(item => item.id !== mix.id)]; return mix; }
  async remove(id) { const before = this.items.length; this.items = this.items.filter(item => item.id !== id); return this.items.length !== before; }
}

export class MongoMixRepository {
  async list() { return MixModel.find().sort({ createdAt: -1 }).lean(); }
  async put(mix) { await MixModel.findOneAndUpdate({ id: mix.id }, mix, { upsert: true, new: true, runValidators: true }); return mix; }
  async remove(id) { return (await MixModel.deleteOne({ id })).deletedCount > 0; }
}
