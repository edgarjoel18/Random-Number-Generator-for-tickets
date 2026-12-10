import { createHmac, randomInt } from 'node:crypto';
import type { GameId, Random } from './types.js';

/**
 * Deterministic draws.
 *
 * Numbers come from a seed rather than from chance, so a session's draw can be
 * reproduced from its stored inputs — useful in tests, and it makes a draw
 * explainable rather than unexplainable noise. The numbers themselves are
 * stored at creation, so this isn't what keeps a session stable.
 */

const PACIFIC = 'America/Los_Angeles';

/**
 * The secret folded into every seed.
 *
 * Without it, anyone who guesses the scheme could compute a draw from its
 * inputs, all of which are visible to the client.
 */
const SECRET = process.env.DAILY_SECRET ?? 'development-secret-change-me';

if (!process.env.DAILY_SECRET) {
  console.warn('DAILY_SECRET is not set; using the development default.');
}

/**
 * Local switch that makes every draw genuinely random again.
 *
 * Seeded draws make testing tedious — the same inputs give the same numbers,
 * so you can't tell a fresh response from a stale one. With this set the seed
 * is ignored. Never set it on a deployed server.
 */
const RANDOM_DRAWS = process.env.RANDOM_DRAWS === 'true';

if (RANDOM_DRAWS) {
  console.warn('RANDOM_DRAWS=true — draws are random, not seeded. Local use only.');
}

/** Today in Pacific time as YYYY-MM-DD. The server decides the day, not the client. */
export function pacificToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PACIFIC,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * A deterministic number source for one label.
 *
 * HMAC output is used as a byte stream, re-hashing with an incrementing
 * counter when it runs out, so a draw can ask for as many numbers as it needs.
 */
export function seededRandom(label: string): Random {
  // Swapped at the source so the game generators are untouched: they ask for
  // numbers and don't care whether the answer is reproducible.
  if (RANDOM_DRAWS) {
    return { int: (min, max) => randomInt(min, max + 1) };
  }

  let counter = 0;
  let pool: Buffer = Buffer.alloc(0);
  let offset = 0;

  function nextBytes(n: number): Buffer {
    while (pool.length - offset < n) {
      const block = createHmac('sha256', SECRET).update(`${label}:${counter++}`).digest();
      pool = Buffer.concat([pool.subarray(offset), block]);
      offset = 0;
    }
    const out = pool.subarray(offset, offset + n);
    offset += n;
    return out;
  }

  return {
    /**
     * A uniform integer in [min, max].
     *
     * Rejection sampling rather than a plain modulo: `value % range` is biased
     * toward low numbers whenever the range doesn't divide evenly into 2^32,
     * which would skew a draw in a way nobody would notice but is real.
     */
    int(min: number, max: number): number {
      const range = max - min + 1;
      const limit = Math.floor(0x100000000 / range) * range;

      let value: number;
      do {
        value = nextBytes(4).readUInt32BE(0);
      } while (value >= limit);

      return min + (value % range);
    },
  };
}

/**
 * The label a draw is seeded from.
 *
 * `player` keeps one person's draw distinct from another's, and `session`
 * makes each store visit its own — so buying again later in the day gives
 * different tickets rather than repeating the morning's.
 */
export const seedLabel = (
  date: string,
  game: GameId,
  player: string,
  session: string,
  ticketNumber: number,
): string => `${date}:${game}:${player}:${session}:ticket${ticketNumber}`;
