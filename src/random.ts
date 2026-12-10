import { randomInt } from 'node:crypto';

/**
 * Number generation, kept free of HTTP so it can be tested or reused directly.
 *
 * Uses crypto.randomInt rather than Math.random: it draws from the OS entropy
 * source and rejects biased samples internally, so every value in the range is
 * equally likely. The common `Math.floor(Math.random() * n) + min` is subtly
 * skewed toward lower values, which matters as soon as anyone uses this for
 * picking winners or shuffling.
 */

/** One integer in [min, max], inclusive at both ends. */
export function randomNumber(min: number, max: number): number {
  // randomInt's upper bound is exclusive, hence the + 1.
  return randomInt(min, max + 1);
}

/** `count` integers in [min, max], repeats allowed. */
export function randomNumbers(min: number, max: number, count: number): number[] {
  return Array.from({ length: count }, () => randomNumber(min, max));
}
