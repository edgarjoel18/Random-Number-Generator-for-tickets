import type { Random, Ticket } from './types.js';
import {
  megaMillDuplicates,
  megaMillNonDuplicates,
  powerBDuplicates,
  powerBNoDuplicates,
  superLotDuplicates,
  superLotNonDuplicates,
} from './draws.js';

/**
 * How each game builds a ticket.
 *
 * One function per game rather than one parameterised generator: the rules
 * differ in more than numbers (a game could add a second bonus, or draw from
 * two pools), and a shared function would grow flags to cover each case.
 *
 * A ticket is an array of lines. Each line is its main numbers followed by a
 * bonus from a separate pool. Whether a number may repeat elsewhere in the
 * ticket is what allowDuplicates selects; the draws themselves live in
 * draws.ts.
 */

/** Power B: five lines, five numbers up to 69, plus a bonus from 1–26. */
export function powerB(random: Random, allowDuplicates: Boolean): Ticket {
  return allowDuplicates? powerBDuplicates(random): powerBNoDuplicates(random);
}

/** Mega Mill: five lines, five numbers up to 70, plus a bonus from 1–24. */
export function megaMill(random: Random, allowDuplicates?: Boolean): Ticket {
  return allowDuplicates? megaMillDuplicates(random): megaMillNonDuplicates(random);
}

/** Super Lot: five lines, five numbers up to 47, plus a bonus from 1–27. */
export function superLot(random: Random, allowDuplicates?: Boolean): Ticket {
  return allowDuplicates? superLotDuplicates(random): superLotNonDuplicates(random)
}
