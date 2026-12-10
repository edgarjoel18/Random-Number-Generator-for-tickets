import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { randomRouter } from './routes/random.js';
import { sessionsRouter } from './routes/sessions.js';
import { requireAuth } from './middleware/requireAuth.js';
import { RETENTION_DAYS, store } from './store.js';
import type { HttpError } from './types.js';

const app = express();
const port = Number(process.env.PORT) || 3000;

// Open by default so a React Native app on a phone can reach it in development.
app.use(cors());
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => res.json({ ok: true }));

/** Hitting the root in a browser should show what exists, not a bare 404. */
app.get('/', (_req: Request, res: Response) =>
  res.json({
    service: 'number-generators',
    endpoints: [
      'GET  /health',
      'GET  /api/me',
      'GET  /api/games/:game/sessions',
      'POST /api/games/:game/sessions',
      'GET  /api/games/:game/sessions/:id',
      'GET  /api/random/dice?sides=6&rolls=2',
    ],
  }),
);

// Everything under /api needs a verified identity: sessions belong to a
// player, so an unauthenticated caller has nothing to be shown.
app.use('/api', requireAuth);

/** Who the caller is, per their token. */
app.get('/api/me', (req: Request, res: Response) => res.json(req.player));

app.use('/api/games/:game/sessions', sessionsRouter);
app.use('/api/random', randomRouter);

app.use((_req: Request, res: Response) => res.status(404).json({ error: 'Not found' }));

// Validation failures carry a status; anything else is a genuine bug, so log
// it and say nothing specific to the caller.
app.use((err: HttpError, _req: Request, res: Response, _next: NextFunction) => {
  const status = Number.isInteger(err.status) ? (err.status as number) : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Internal error' : err.message });
});

// Create the table before accepting traffic, so the first request can't race
// the schema.
await store.init();

/**
 * Drop expired sessions on a timer rather than via an external scheduler —
 * Render's cron jobs are a paid add-on, and a delete-by-age is idempotent, so
 * several instances running it is harmless.
 *
 * Reads also filter by age, so an expired session is invisible between sweeps
 * rather than lingering until the next one.
 */
const PURGE_INTERVAL_MS = 60 * 60 * 1000;

async function purge(): Promise<void> {
  try {
    const removed = await store.purgeExpired();
    if (removed > 0) {
      console.log(`Removed ${removed} session(s) older than ${RETENTION_DAYS} days.`);
    }
  } catch (err) {
    // A failed sweep is not worth taking the server down for; reads still
    // filter by age, so nothing expired becomes visible.
    console.error('Session purge failed:', err);
  }
}

await purge();
// unref so the timer never holds the process open during a shutdown.
setInterval(purge, PURGE_INTERVAL_MS).unref();

app.listen(port, () => {
  console.log(`number-generators listening on http://localhost:${port}`);
});
