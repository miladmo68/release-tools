import { createApp } from './app.js';
import { JsonDestinationRepository, JsonJourneyDraftRepository, MongoDestinationRepository, MongoJourneyDraftRepository } from './repositories.js';

const repository = process.env.MONGODB_URI ? new MongoDestinationRepository(process.env.MONGODB_URI) : new JsonDestinationRepository();
const drafts = process.env.MONGODB_URI ? new MongoJourneyDraftRepository() : new JsonJourneyDraftRepository();
if (repository.connect) await repository.connect();
const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';
const server = createApp(repository, drafts).listen(port, host, () => console.log(`Journey API listening on ${host}:${port}`));
function close() { server.close(async () => { if (repository.close) await repository.close(); }); }
process.on('SIGINT', close);
process.on('SIGTERM', close);
