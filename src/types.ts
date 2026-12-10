/** Shared shapes, so the same ideas don't get re-described in each module. */

/** The games on offer. Used as a key everywhere, including in the draw seed. */
export type GameId = 'powerb' | 'megamill' | 'superlot';

/**
 * A deterministic number source.
 *
 * Game generators depend on this rather than on a concrete implementation, so
 * the same loops produce a day's fixed draw or genuinely random numbers
 * depending only on what's passed in.
 */
export interface Random {
  /** A uniform integer in [min, max], inclusive at both ends. */
  int(min: number, max: number): number;
}

/** One line: the game's main numbers followed by its bonus. */
export type Line = number[];

/** A ticket is the lines printed on it. */
export type Ticket = Line[];

/** A ticket as sent to the client, numbered from 1. */
export interface DrawnTicket {
  ticketNumber: number;
  numbers: Ticket;
}

/** A session row as stored. Field names match the database columns. */
export interface SessionRow {
  id: string;
  player_id: string;
  /** The account's email when the session was made — for reading the table. */
  player_email: string | null;
  game: GameId;
  tickets: number;
  /** Postgres returns a Date; the in-memory store keeps the string. */
  draw_date: string | Date;
  numbers: DrawnTicket[];
  created_at: string | Date;
}

/** A session as sent to the client. */
export interface SessionView {
  id: string;
  game: GameId;
  tickets: number;
  date: string;
  createdAt: string;
}

export interface CreateSessionInput {
  id: string;
  playerId: string;
  playerEmail?: string | undefined;
  game: GameId;
  tickets: number;
  drawDate: string;
  numbers: DrawnTicket[];
}

/** What a store must provide, whichever backing it uses. */
export interface SessionStore {
  init(): Promise<void>;
  /** Removes sessions older than the retention window. Returns how many went. */
  purgeExpired(): Promise<number>;
  createSession(input: CreateSessionInput): Promise<SessionRow>;
  listSessions(query: { playerId: string; game: GameId }): Promise<SessionRow[]>;
  getSession(query: { playerId: string; id: string }): Promise<SessionRow | null>;
}

/** The signed-in caller, attached by requireAuth. */
export interface Player {
  id: string;
  email?: string | undefined;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by requireAuth. Absent on routes that don't use it. */
      player?: Player;
    }
  }
}

/** An error carrying the status the client should see. */
export interface HttpError extends Error {
  status?: number;
}
