import { randomUUID } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { store } from '../store.js';
import { pacificToday, seededRandom, seedLabel } from '../daily.js';
import { megaMill, powerB, superLot } from '../games.js';
import type {
  DrawnTicket,
  GameId,
  HttpError,
  Random,
  SessionRow,
  SessionView,
  Ticket,
} from '../types.js';

export const sessionsRouter = Router({ mergeParams: true });

const MAX_TICKETS = 20;
/**
 * Each game's generator. A lookup rather than a ternary chain: adding a game
 * is one entry, and the valid-games list stays derived from it instead of
 * being a second list to keep in step.
 */
const GENERATORS: Record<GameId, (random: Random, allowDuplicates: boolean) => Ticket> = {
  powerb: powerB,
  megamill: megaMill,
  superlot: superLot,
};

const GAMES = Object.keys(GENERATORS) as GameId[];

const fail = (message: string, status = 400): HttpError =>
  Object.assign(new Error(message), { status });

const handle =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

/** Rejects anything that isn't a whole number, rather than letting Number() make NaN. */
function intParam(value: unknown, name: string): number {
  if (!/^-?\d+$/.test(String(value ?? '').trim())) {
    throw fail(`${name} must be a whole number, got "${String(value)}".`);
  }
  return Number(value);
}

function requireGame(req: Request): GameId {
  const raw = req.params.game;
  const game = (Array.isArray(raw) ? raw[0] : raw) as GameId | undefined;
  if (!game || !GAMES.includes(game)) {
    throw fail(`Unknown game "${String(game)}". Expected ${GAMES.join(' or ')}.`);
  }
  return game;
}

/** requireAuth runs before these routes, so the player is always present. */
function playerId(req: Request): string {
  const id = req.player?.id;
  if (!id) throw fail('Sign in required.', 401);
  return id;
}

/** Postgres returns a Date here; the in-memory store keeps the string. */
const asDate = (value: string | Date): string =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);

const asTimestamp = (value: string | Date): string =>
  value instanceof Date ? value.toISOString() : String(value);

/**
 * Draws a session's tickets. Called once, when the session is created — the
 * result is stored, so nothing re-derives it later. Keeping the draw seeded
 * rather than purely random still matters: it makes a session reproducible in
 * tests and explainable from its inputs.
 */
function drawFor(session: {
  id: string;
  game: GameId;
  player_id: string;
  draw_date: string;
  tickets: number;
}): DrawnTicket[] {
  const generate = GENERATORS[session.game];

  return Array.from({ length: session.tickets }, (_, i) => {
    const ticketNumber = i + 1;
    // Alternating, derived from the ticket rather than from a toggle carried
    // between iterations: like the seed below, a ticket's mode then follows
    // from which ticket it is, whatever order they are drawn in.
    const allowDuplicates = ticketNumber % 2 === 1;
    const rng = seededRandom(
      seedLabel(session.draw_date, session.game, session.player_id, session.id, ticketNumber),
    );
    return { ticketNumber, numbers: generate(rng, allowDuplicates) };
  });
}

const present = (session: SessionRow): SessionView => ({
  id: session.id,
  game: session.game,
  tickets: session.tickets,
  date: asDate(session.draw_date),
  createdAt: asTimestamp(session.created_at),
});

/** GET /api/games/:game/sessions — this player's sessions, newest first. */
sessionsRouter.get(
  '/',
  handle(async (req, res) => {
    const game = requireGame(req);
    const sessions = await store.listSessions({ playerId: playerId(req), game });
    res.json({ game, sessions: sessions.map(present) });
  }),
);

/**
 * POST /api/games/:game/sessions  { "tickets": 3 }
 *
 * The server stamps the date and time. If the client sent them, a changed
 * device clock could create sessions in the past or claim another day's draw.
 */
sessionsRouter.post(
  '/',
  handle(async (req, res) => {
    const game = requireGame(req);
    const player = playerId(req);
    const tickets = intParam((req.body as { tickets?: unknown } | undefined)?.tickets, 'tickets');

    if (tickets < 1) throw fail('tickets must be at least 1.');
    if (tickets > MAX_TICKETS) throw fail(`tickets cannot exceed ${MAX_TICKETS}.`);

    const drawDate = pacificToday();
    const id = randomUUID();

    // Drawn before the insert so the numbers and the row are written together;
    // a session can never exist without the tickets it represents.
    const numbers = drawFor({ id, game, player_id: player, draw_date: drawDate, tickets });

    const session = await store.createSession({
      id,
      playerId: player,
      playerEmail: req.player?.email,
      game,
      tickets,
      drawDate,
      numbers,
    });

    res.status(201).json({ session: present(session), draw: numbers });
  }),
);

/** GET /api/games/:game/sessions/:id — a session and its numbers. */
sessionsRouter.get(
  '/:id',
  handle(async (req, res) => {
    requireGame(req);
    // Express 5 types a param as string | string[], since a wildcard can
    // match several segments. This one can't, but the type doesn't know that.
    const raw = req.params.id;
    const id = Array.isArray(raw) ? raw[0] : raw;
    if (!id) throw fail('Session id is required.');

    const session = await store.getSession({ playerId: playerId(req), id });

    // Also covers a session belonging to someone else: the lookup is scoped to
    // the player, so another player's id is simply not found.
    if (!session) throw fail('Session not found.', 404);

    // Served from the stored draw, so it reads the same forever — even if the
    // secret is rotated or a game's rules change afterwards.
    res.json({ session: present(session), draw: session.numbers });
  }),
);
