import mongoose from 'mongoose';
import { createApp } from './app.js';
import { JsonMixRepository, MongoMixRepository } from './repositories.js';

const uri = process.env.MONGODB_URI;
if (uri) await mongoose.connect(uri);
const repository = uri ? new MongoMixRepository() : new JsonMixRepository();
const port = Number(process.env.PORT || 3001);
createApp(repository).listen(port, () => console.log(`Sonora API listening on ${port}`));
