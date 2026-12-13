import test from 'node:test';
import assert from 'node:assert/strict';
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
 * Invariants every draw must hold, checked across many seeds.
 *
 * Nothing here asserts a specific number. A seeded draw's exact output is an
 * implementation detail — pinning it would break on any change to the loops
 * while saying nothing about whether the ticket is valid.
 */

const ROUNDS = 300;

/**
 * A deterministic stand-in for seededRandom, so a failure reproduces from the
 * seed printed with it. The modulo here is biased, which does not matter: the
 * tests check bounds and uniqueness, not distribution.
 */
function lcg(seed: number): Random {
  let state = seed >>> 0;
  return {
    int(min, max) {
      state = (state * 1664525 + 1013904223) >>> 0;
      return min + (state % (max - min + 1));
    },
  };
}

interface Variant {
  label: string;
  draw: (random: Random) => Ticket;
  /** The widest pool any main number may come from. */
  main: [number, number];
  bonus: [number, number];
  /** Upper bound for positions the game draws from its low half. */
  lowHalf: number;
  /** Unique across the whole ticket, rather than only within a row. */
  uniquePerTicket: boolean;
}

const VARIANTS: Variant[] = [
  {
    label: 'powerBDuplicates',
    draw: powerBDuplicates,
    main: [1, 69],
    bonus: [1, 26],
    lowHalf: 31,
    uniquePerTicket: false,
  },
  {
    label: 'powerBNoDuplicates',
    draw: powerBNoDuplicates,
    main: [1, 69],
    bonus: [1, 26],
    lowHalf: 31,
    uniquePerTicket: true,
  },
  {
    label: 'megaMillDuplicates',
    draw: megaMillDuplicates,
    main: [1, 70],
    bonus: [1, 24],
    lowHalf: 31,
    uniquePerTicket: false,
  },
  {
    label: 'megaMillNonDuplicates',
    draw: megaMillNonDuplicates,
    main: [1, 70],
    bonus: [1, 24],
    lowHalf: 31,
    uniquePerTicket: true,
  },
  {
    label: 'superLotDuplicates',
    draw: superLotDuplicates,
    main: [1, 47],
    bonus: [1, 27],
    lowHalf: 27,
    uniquePerTicket: false,
  },
  {
    label: 'superLotNonDuplicates',
    draw: superLotNonDuplicates,
    main: [1, 47],
    bonus: [1, 27],
    lowHalf: 27,
    uniquePerTicket: true,
  },
];

/** The 5 main numbers and the bonus, split apart. */
const split = (row: number[]) => ({ mains: row.slice(0, -1), bonus: row[row.length - 1]! });

for (const v of VARIANTS) {
  test(`${v.label}: five rows of five numbers plus a bonus`, () => {
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const ticket = v.draw(lcg(seed));
      assert.equal(ticket.length, 5, `seed ${seed}: wrong row count`);
      for (const [i, row] of ticket.entries()) {
        assert.equal(row.length, 6, `seed ${seed}, row ${i}: wrong length`);
      }
    }
  });

  test(`${v.label}: every number is inside its pool`, () => {
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const ticket = v.draw(lcg(seed));
      for (const [i, row] of ticket.entries()) {
        const { mains, bonus } = split(row);
        for (const n of mains) {
          assert.ok(
            n >= v.main[0] && n <= v.main[1],
            `seed ${seed}, row ${i}: main ${n} outside ${v.main[0]}–${v.main[1]}`,
          );
        }
        assert.ok(
          bonus >= v.bonus[0] && bonus <= v.bonus[1],
          `seed ${seed}, row ${i}: bonus ${bonus} outside ${v.bonus[0]}–${v.bonus[1]}`,
        );
      }
    }
  });

  test(`${v.label}: the low half covers the first two rows and every row's opening pair`, () => {
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const ticket = v.draw(lcg(seed));
      for (const [i, row] of ticket.entries()) {
        const { mains } = split(row);
        for (const [j, n] of mains.entries()) {
          if (i < 2 || j < 2) {
            assert.ok(n <= v.lowHalf, `seed ${seed}, row ${i}, position ${j}: ${n} > ${v.lowHalf}`);
          }
        }
      }
    }
  });

  if (v.uniquePerTicket) {
    test(`${v.label}: no main number repeats anywhere in the ticket`, () => {
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const mains = v.draw(lcg(seed)).flatMap((row) => split(row).mains);
        assert.equal(new Set(mains).size, mains.length, `seed ${seed}: a main repeats`);
      }
    });

    test(`${v.label}: bonuses are unique among themselves`, () => {
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const bonuses = v.draw(lcg(seed)).map((row) => split(row).bonus);
        assert.equal(new Set(bonuses).size, bonuses.length, `seed ${seed}: a bonus repeats`);
      }
    });

    // Not an accident to be fixed: the bonus is drawn from a separate pool, so
    // it is allowed to match a main number. Asserted so that reverting to one
    // shared set — which is what could leave the bonus loop with no value to
    // find — shows up as a failure rather than as quietly stricter tickets.
    test(`${v.label}: a bonus may repeat a main number`, () => {
      let seen = false;
      for (let seed = 1; seed <= ROUNDS && !seen; seed++) {
        const ticket = v.draw(lcg(seed));
        const mains = new Set(ticket.flatMap((row) => split(row).mains));
        seen = ticket.some((row) => mains.has(split(row).bonus));
      }
      assert.ok(seen, `no overlap in ${ROUNDS} tickets — is the bonus sharing the main set?`);
    });
  } else {
    test(`${v.label}: a row's main numbers are unique, though the bonus may repeat one`, () => {
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const ticket = v.draw(lcg(seed));
        for (const [i, row] of ticket.entries()) {
          const { mains } = split(row);
          assert.equal(new Set(mains).size, mains.length, `seed ${seed}, row ${i}: repeat`);
        }
      }
    });
  }

  test(`${v.label}: the same source gives the same ticket`, () => {
    assert.deepEqual(v.draw(lcg(42)), v.draw(lcg(42)));
  });
}

/**
 * The last row's tail should come from the high half. Stated once for both
 * modes of a game, because a number that is legal in one mode and not the
 * other is a bug rather than a rule.
 */
const HIGH_HALF: Record<string, number> = {
  powerBDuplicates: 50,
  powerBNoDuplicates: 50,
  megaMillDuplicates: 50,
  megaMillNonDuplicates: 50,
  superLotDuplicates: 28,
  superLotNonDuplicates: 28,
};

for (const v of VARIANTS) {
  test(`${v.label}: the last row ends in the high half`, () => {
    const floor = HIGH_HALF[v.label]!;
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const ticket = v.draw(lcg(seed));
      const { mains } = split(ticket[4]!);
      for (const [j, n] of mains.entries()) {
        if (j >= 2) {
          assert.ok(n >= floor, `seed ${seed}, last row, position ${j}: ${n} < ${floor}`);
        }
      }
    }
  });
}

/**
 * The bonus loops are bounded by construction rather than by a counter: each
 * game draws five bonuses from a pool of at least 24, and checks them only
 * against the other bonuses. Were they checked against the main numbers too,
 * Mega Mill could exhaust its 1–24 pool and spin forever — which is why the
 * overlap test above matters more than it looks.
 */
test('every bonus pool is large enough for five unique bonuses', () => {
  for (const v of VARIANTS) {
    const size = v.bonus[1] - v.bonus[0] + 1;
    assert.ok(size >= 5, `${v.label}: bonus pool of ${size} cannot fill five rows`);
  }
});
