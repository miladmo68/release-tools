import express from 'express';
import { z } from 'zod';

const voices = z.object({ tone: z.enum(['warmth', 'glass', 'horizon']), pulse: z.enum(['heartbeat', 'drift', 'current']), texture: z.enum(['rain', 'air', 'tape']) });
const levels = z.object({ tone: z.number().int().min(0).max(100), pulse: z.number().int().min(0).max(100), texture: z.number().int().min(0).max(100) });
const mixSchema = z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(48), description: z.string().max(160), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), voices, levels, duration: z.number().int().min(5).max(90), createdAt: z.string().datetime() });

export function createApp(repository, presets = []) {
  const app = express();
  app.use(express.json({ limit: '20kb' }));
  app.get('/api/presets', (_request, response) => response.json(presets));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.get('/api/mixes', async (_request, response, next) => { try { response.json(await repository.list()); } catch (error) { next(error); } });
  app.put('/api/mixes/:id', async (request, response, next) => {
    try {
      const result = mixSchema.safeParse(request.body);
      if (!result.success || result.data.id !== request.params.id) return response.status(400).json({ error: 'Please check the mix details.' });
      response.status(200).json(await repository.put(result.data));
    } catch (error) { next(error); }
  });
  app.delete('/api/mixes/:id', async (request, response, next) => { try { response.status((await repository.remove(request.params.id)) ? 204 : 404).end(); } catch (error) { next(error); } });
  app.use((error, _request, response, _next) => {
    if (error?.status === 400) return response.status(400).json({ error: 'Please send valid JSON.' });
    if (error?.status === 413) return response.status(413).json({ error: 'The mix is too large.' });
    console.error(error);
    return response.status(500).json({ error: 'The mix could not be loaded. Try again.' });
  });
  return app;
}
