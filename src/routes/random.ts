import { Router, type NextFunction, type Request, type Response } from 'express';
import { randomNumbers } from '../random.js';
import type { HttpError } from '../types.js';

export const randomRouter = Router();

const MAX_ROLLS = 1000;

const fail = (message: string): HttpError => Object.assign(new Error(message), { status: 400 });

const handle =
  (fn: (req: Request, res: Response) => void) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };

/**
 * Query params arrive as strings and may be absent, repeated, or nonsense.
 * Reject anything that isn't a whole number rather than letting Number()
 * silently turn "abc" into NaN or "1.5" into a non-integer bound.
 */
function intParam(value: unknown, name: string, fallback: number): number {
  if (value === undefined) return fallback;
  if (Array.isArray(value)) throw fail(`${name} was given more than once.`);
  if (!/^-?\d+$/.test(String(value).trim())) {
    throw fail(`${name} must be a whole number, got "${String(value)}".`);
  }
  return Number(value);
}

/**
 * GET /api/random/dice?sides=6&rolls=2
 *
 * Genuinely random, unlike a game draw — there's nothing to keep stable about
 * a dice roll.
 */
randomRouter.get(
  '/dice',
  handle((req, res) => {
    const sides = intParam(req.query.sides, 'sides', 6);
    const rolls = intParam(req.query.rolls, 'rolls', 1);

    if (sides < 2) throw fail('sides must be at least 2.');
    if (rolls < 1) throw fail('rolls must be at least 1.');
    if (rolls > MAX_ROLLS) throw fail(`rolls cannot exceed ${MAX_ROLLS}.`);

    const numbers = randomNumbers(1, sides, rolls);
    const total = numbers.reduce((sum, n) => sum + n, 0);

    res.json({ sides, rolls, numbers, total });
  }),
);
