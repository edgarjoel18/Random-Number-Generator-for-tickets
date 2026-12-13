import type { Random, Ticket } from './types.js';

/**
 * The per-mode draw implementations behind each game.
 *
 * Every game comes in two variants. The duplicates variant clears its seen
 * list each row, so a number can repeat across rows of the same ticket; the
 * no-duplicates variant keeps one list for the whole ticket and also holds the
 * bonus to it. Both are kept here so games.ts stays a map from game and mode
 * to the function that draws it.
 */

export function powerBNoDuplicates(random: Random): Ticket {
  console.log('Entering powerB NoDuplicates');
  let ticketList: Ticket = [];
  let set: number[] = [];
  // Bonuses are held apart from the main numbers: they come from their own
  // pool, so a bonus repeating a main is a real draw, not a duplicate. They
  // still may not repeat each other.
  let bonusSet: number[] = [];

  for (let i = 0; i < 5; i++) {
    let rowSet: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 69);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 31);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(50, 69);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 69);

        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 31);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(50, 69);
        }
      }

      set.push(currentRandomNumber);
      rowSet.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 26);
    while(bonusSet.includes(endNumber)) {
      endNumber = random.int(1, 26);
    }

    bonusSet.push(endNumber);
    rowSet.push(endNumber);
    ticketList.push([...rowSet]);
  }

  return ticketList;
}

export function powerBDuplicates(random: Random): Ticket {
  console.log('Entering powerB Duplicates');

  let ticketList: Ticket = [];

  for (let i = 0; i < 5; i++) {
    let set: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 69);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 31);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(50, 69);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 69);
        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 31);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(50, 69);
        }
      }

      set.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 26);
    set.push(endNumber);
    ticketList.push([...set]);
  }

  return ticketList;
}

export function megaMillNonDuplicates(random: Random): Ticket {
  console.log('Entering megaMill NoDuplicates');
  let ticketList: Ticket = [];
  let set: number[] = [];
  // Its own pool, same as Power B. This is also what keeps the loop below
  // finite: five bonuses out of 24 values can always be satisfied, where
  // checking against the whole ticket could leave nothing to draw.
  let bonusSet: number[] = [];

  for (let i = 0; i < 5; i++) {
    let rowSet: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 70);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 31);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(50, 70);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 70);

        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 31);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(50, 70);
        }
      }

      set.push(currentRandomNumber);
      rowSet.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 24);
    while(bonusSet.includes(endNumber)) {
      endNumber = random.int(1, 24);
    }

    bonusSet.push(endNumber);
    rowSet.push(endNumber);
    ticketList.push([...rowSet]);
  }

  return ticketList;
}

export function megaMillDuplicates(random: Random): Ticket {
  console.log('Entering megaMill Duplicates');

  let ticketList: Ticket = [];

  for (let i = 0; i < 5; i++) {
    let set: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 70);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 31);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(50, 69);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 70);
        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 31);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(50, 69);
        }
      }

      set.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 24);
    set.push(endNumber);
    ticketList.push([...set]);
  }

  return ticketList;
}

export function superLotNonDuplicates(random: Random): Ticket {
  console.log('Entering super NoDuplicates');
  let ticketList: Ticket = [];
  let set: number[] = [];
  /** Its own pool, same as the other two. */
  let bonusSet: number[] = [];

  for (let i = 0; i < 5; i++) {
    let rowSet: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 47);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 27);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(28, 47);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 47);

        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 27);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(28, 47);
        }
      }

      set.push(currentRandomNumber);
      rowSet.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 27);
    while(bonusSet.includes(endNumber)) {
      endNumber = random.int(1, 27);
    }

    bonusSet.push(endNumber);
    rowSet.push(endNumber);
    ticketList.push([...rowSet]);
  }

  return ticketList;
}

export function superLotDuplicates(random: Random): Ticket {
  console.log('Entering superLot Duplicates');

  let ticketList: Ticket = [];

  for (let i = 0; i < 5; i++) {
    let set: number[] = [];

    for (let j = 0; j < 5; j++) {
      let currentRandomNumber = random.int(1, 47);

      if(i < 2 || (i >= 2 && j < 2)) {
        currentRandomNumber = random.int(1, 27);
      }
      else if(i == 4 && j >= 2) {
        currentRandomNumber = random.int(28, 47);
      }

      while (set.includes(currentRandomNumber)) {
        currentRandomNumber = random.int(1, 47);
        if(i < 2 || (i >= 2 && j < 2)) {
          currentRandomNumber = random.int(1, 27);
        }
        else if(i == 4 && j >= 2) {
          currentRandomNumber = random.int(28, 47);
        }
      }

      set.push(currentRandomNumber);
    }

    let endNumber = random.int(1, 27);
    set.push(endNumber);
    ticketList.push([...set]);
  }

  return ticketList;
}
