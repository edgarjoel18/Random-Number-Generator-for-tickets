/**
 * The games on offer.
 *
 * Adding a game is one object here plus an entry in GAME_RULES on the server —
 * no screen changes. The detail screen renders whatever shape comes back.
 *
 * `id` is sent to the API in the URL path and matches the server's GameId, so
 * it's a slug rather than a display name — spaces would need encoding and the
 * id also lands in the draw seed. `title` is what people see; change it freely.
 * Changing an `id` orphans that game's existing sessions.
 */
export const GAMES = [
  {
    id: 'powerb',
    title: 'Power B',
    tagline: 'Five rows · 5 numbers from 1–69 plus a bonus from 1–26',
  },
  {
    id: 'megamill',
    title: 'Mega Mill',
    tagline: 'Five rows · 5 numbers from 1–70 plus a bonus from 1–24',
  },
  {
    id: 'superlot',
    title: 'Super Lo',
    tagline: 'Five rows · 5 numbers from 1–47 plus a bonus from 1–27',
  },
];

export const getGame = (id) => GAMES.find((g) => g.id === id);
