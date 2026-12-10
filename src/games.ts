import type { Random, Ticket } from './types.js';

/**
 * How each game builds a ticket.
 *
 * One function per game rather than one parameterised generator: the rules
 * differ in more than numbers (a game could add a second bonus, or draw from
 * two pools), and a shared function would grow flags to cover each case.
 * 
 *
 * A ticket is an array of lines. Each line is its main numbers — unique within
 * the line — followed by a bonus from a separate pool, so the bonus may repeat
 * one of them, as in a real draw.
 */

/** Power B: five lines, five numbers from 1–70, plus a bonus from 1–30. */
export function powerB(random: Random): Ticket {
  let ticketList: Ticket = [];

  for (let i = 0; i < 5; i++) {
    let set: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 69);

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 69);
      }

      set.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 26);
    set.push(endNumber);
    ticketList.push([...set]);
  }

  return ticketList;
}

/** Mega Mill: five lines, five numbers from 1–70, plus a bonus from 1–24. */
export function megaMill(random: Random): Ticket {
  let ticketList: Ticket = [];

  for (let i = 0; i < 5; i++) {
    let set: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 70);

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 70);
      }

      set.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 24);
    set.push(endNumber);
    ticketList.push([...set]);
  }

  return ticketList;
}

export function superLot(random: Random): Ticket {
    let ticketList: Ticket = [];

    for (let i = 0; i < 5; i++) {
      let set: number[] = [];

      for (let j = 0; j < 5; j++) {
        let currentRandomNumber = random.int(1, 47);

        while (set.includes(currentRandomNumber)) {
          currentRandomNumber = random.int(1, 47);
        }

        set.push(currentRandomNumber);
      }

      let endNumber = random.int(1, 27);
      set.push(endNumber);
      ticketList.push([...set]);
    }

    return ticketList;
}
