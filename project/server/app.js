import express from 'express';
import { z } from 'zod';
import { JourneyService } from './service.js';

const routeSchema = z.object({ route: z.array(z.object({ id: z.string().min(1), nights: z.number().int().min(1).max(4) })).min(1).max(6) });
const planSchema = routeSchema.extend({ arrivalDate: z.string().max(10).default('') });

export function createApp(repository) {
  const app = express();
  const service = new JourneyService(repository);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', adapter: repository.constructor.name }));
  app.get('/api/destinations', async (req, res, next) => {
    try {
      const query = z.object({ kind: z.string().optional(), search: z.string().max(100).optional() }).parse(req.query);
      res.json({ destinations: await service.list(query) });
    } catch (error) { next(error); }
  });
  app.get('/api/destinations/:id', async (req, res, next) => {
    try {
      const stop = await service.get(req.params.id);
      if (!stop) return res.status(404).json({ error: 'Destination not found.' });
      res.json({ destination: stop });
    } catch (error) { next(error); }
  });
  app.post('/api/routes/summary', async (req, res, next) => {
    try {
      const { route } = routeSchema.parse(req.body);
      res.json({ summary: await service.summarize(route) });
    } catch (error) { next(error); }
  });
  app.post('/api/routes/plan', async (req, res, next) => {
    try {
      const { route, arrivalDate } = planSchema.parse(req.body);
      res.json(await service.plan(route, arrivalDate));
    } catch (error) { next(error); }
  });
  app.use((error, _req, res, _next) => {
    if (error instanceof z.ZodError) return res.status(400).json({ error: 'Check the submitted route or query.', details: error.issues.map((issue) => issue.path.join('.')) });
    if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Malformed JSON body.' });
    if (error.status === 400) return res.status(400).json({ error: error.message });
    console.error(error);
    res.status(500).json({ error: 'The journey service is temporarily unavailable.' });
  });
  return app;
}
