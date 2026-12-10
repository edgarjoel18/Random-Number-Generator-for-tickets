import pg from 'pg';
import type { CreateSessionInput, GameId, SessionRow, SessionStore } from './types.js';

/**
 * Where sessions live.
 *
 * Sessions are the one thing in this app that can't be derived — somebody
 * created one at a moment, and no amount of hashing reproduces that. The
 * numbers are drawn once at creation and stored alongside, so a session is a
 * fixed record of what was played rather than something recomputed each time.
 *
 * Two implementations behind one interface: Postgres when DATABASE_URL is set,
 * and memory when it isn't, so the API runs locally without a database. The
 * memory one is explicitly not durable — it exists so `npm run dev` works, not
 * as a fallback worth relying on.
 */

/**
 * How long a session is kept.
 *
 * Sessions are a record of tickets bought, not something to accumulate
 * forever — after a week the draw has happened and the ticket is spent.
 */
export const RETENTION_DAYS = Number(process.env.SESSION_RETENTION_DAYS) || 7;

const SCHEMA = `
  create table if not exists sessions (
    id          uuid primary key,
    player_id   text not null,
    -- Descriptive only. player_id (the Google sub) is the identity: an email
    -- can change hands, and joining on it would reassign someone's sessions.
    player_email text,
    game        text not null,
    tickets     integer not null,
    draw_date   date not null,
    -- The numbers as drawn. Stored rather than re-derived because a session is
    -- a record of tickets someone bought: rotating DAILY_SECRET or changing a
    -- game's rules would otherwise rewrite what they played.
    numbers     jsonb not null,
    created_at  timestamptz not null default now()
  );
  create index if not exists sessions_player_game_idx
    on sessions (player_id, game, created_at desc);
  -- Supports the retention sweep without scanning the table.
  create index if not exists sessions_created_at_idx on sessions (created_at);
  -- Added after the table existed, so create-if-not-exists alone won't add it.
  alter table sessions add column if not exists player_email text;
`;

function memoryStore(): SessionStore {
  console.warn('DATABASE_URL is not set — sessions are in memory and vanish on restart.');

  const rows: SessionRow[] = [];

  const cutoff = () => Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;

  return {
    async init() {},

    async purgeExpired() {
      const limit = cutoff();
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i--) {
        if (new Date(String(rows[i]!.created_at)).getTime() < limit) rows.splice(i, 1);
      }
      return before - rows.length;
    },

    async createSession({
      id,
      playerId,
      playerEmail,
      game,
      tickets,
      drawDate,
      numbers,
    }: CreateSessionInput) {
      const row: SessionRow = {
        id,
        player_id: playerId,
        player_email: playerEmail ?? null,
        game,
        tickets,
        draw_date: drawDate,
        numbers,
        created_at: new Date().toISOString(),
      };
      rows.push(row);
      return row;
    },

    async listSessions({ playerId, game }: { playerId: string; game: GameId }) {
      const limit = cutoff();
      return rows
        .filter(
          (r) =>
            r.player_id === playerId &&
            r.game === game &&
            new Date(String(r.created_at)).getTime() >= limit,
        )
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    },

    async getSession({ playerId, id }: { playerId: string; id: string }) {
      return rows.find((r) => r.id === id && r.player_id === playerId) ?? null;
    },
  };
}

function postgresStore(connectionString: string): SessionStore {
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);

  const pool = new pg.Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  return {
    async init() {
      await pool.query(SCHEMA);
    },

    async purgeExpired() {
      const { rowCount } = await pool.query(
        `delete from sessions where created_at < now() - ($1 || ' days')::interval`,
        [RETENTION_DAYS],
      );
      return rowCount ?? 0;
    },

    // The id is supplied by the caller because the draw is seeded from it —
    // minting one here would mean the stored numbers came from a different id
    // than the row carries.
    async createSession({
      id,
      playerId,
      playerEmail,
      game,
      tickets,
      drawDate,
      numbers,
    }: CreateSessionInput) {
      const { rows } = await pool.query<SessionRow>(
        `INSERT INTO sessions (id, player_id, player_email, game, tickets, draw_date, numbers)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [id, playerId, playerEmail ?? null, game, tickets, drawDate, JSON.stringify(numbers)],
      );
      return rows[0]!;
    },

    async listSessions({ playerId, game }: { playerId: string; game: GameId }) {
      const { rows } = await pool.query<SessionRow>(
        // Filtered as well as purged: a session past the window never shows,
        // even if the sweep hasn't run since it expired.
        `SELECT * FROM sessions
         WHERE player_id = $1
           AND game = $2
           AND created_at >= now() - ($3 || ' days')::interval
         ORDER BY created_at DESC`,
        [playerId, game, RETENTION_DAYS],
      );
      return rows;
    },

    /**
     * Scoped to the player on purpose: without it, anyone holding a session id
     * could read somebody else's numbers.
     */
    async getSession({ playerId, id }: { playerId: string; id: string }) {
      const { rows } = await pool.query<SessionRow>(
        `SELECT * FROM sessions
         WHERE id = $1
           AND player_id = $2
           AND created_at >= now() - ($3 || ' days')::interval`,
        [id, playerId, RETENTION_DAYS],
      );
      return rows[0] ?? null;
    },
  };
}

export const store: SessionStore = process.env.DATABASE_URL
  ? postgresStore(process.env.DATABASE_URL)
  : memoryStore();
