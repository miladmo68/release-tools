import mongoose from 'mongoose';
import { readFileSync } from 'node:fs';
import { createApp } from './app.js';
import { JsonMixRepository, MongoMixRepository } from './repositories.js';

const uri = process.env.MONGODB_URI;
if (uri) await mongoose.connect(uri);
const repository = uri ? new MongoMixRepository() : new JsonMixRepository();
const port = Number(process.env.PORT || 3001);
const { presets } = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));
createApp(repository, presets).listen(port, () => console.log(`Sonora API listening on ${port}`));
