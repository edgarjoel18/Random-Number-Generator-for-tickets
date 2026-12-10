# number-generators

Express API that generates random numbers. Intended to be called from a React
Native app, so CORS is open and every response is JSON.

## Run

```sh
npm install
npm run dev     # watch mode
```

Listens on `http://localhost:3000`, or `PORT` if set.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Liveness check. |
| GET | `/api/random` | A game's daily draw. |
| GET | `/api/random/dice` | Dice rolls, with the total. Genuinely random. |

### `GET /api/random`

| Param | Default | Notes |
| --- | --- | --- |
| `game` | `game1` | `game1` or `game2`. Anything else is a 400. |
| `tickets` | `1` | How many tickets, up to 20. |

```sh
curl 'localhost:3000/api/random?game=game1&tickets=2'
```

```json
{
  "game": "game1",
  "date": "2026-12-09",
  "tickets": 2,
  "numbers": [
    { "ticketNumber": 1, "numbers": [[29, 15, 68, 34, 38, 16], "...4 more lines"] },
    { "ticketNumber": 2, "numbers": ["..."] }
  ]
}
```

Each line is the game's main numbers — unique within the line — followed by a
bonus drawn from its own pool, so the bonus may repeat one of them.

| Game | Lines per ticket | Main numbers | Bonus |
| --- | --- | --- | --- |
| `game1` | 5 | 5 from 1–70 | 1–30 |
| `game2` | 3 | 6 from 1–50 | 1–25 |

## Daily draws

Numbers are **derived**, not generated and stored. The same player on the same
day always sees the same draw — across refreshes, restarts and redeploys, with
no database. Two players get different numbers.

```
seed    = HMAC-SHA256(DAILY_SECRET, "2026-12-09:game1:<playerId>:ticket1")
numbers = uniform integers drawn from that seed
```

- **The player comes from the `X-Player-Id` header**, which the client
  generates once and keeps in storage. It identifies an *install*, not a
  person: reinstalling, or switching to another browser, yields a new id and
  therefore a different draw. Swapping in a signed-in user's id fixes that and
  requires no server change — the seed only sees an opaque string.
- **The server decides the day**, in `America/Los_Angeles`. If the client sent
  the date, changing a device clock would hand out tomorrow's draw. The zone
  name rather than a fixed offset, so daylight saving is handled.
- **Seeded per ticket number**, so ticket 1 is the same whether you asked for
  one ticket or twenty. Raising the count extends the draw instead of
  reshuffling what you already saw.
- **`DAILY_SECRET` must be set in production.** Without it the draws are
  predictable to anyone who knows the scheme.

One consequence worth knowing: because nothing is stored, **changing the
secret or the seed format rewrites history** — past dates will produce
different numbers than they did at the time. If a draw ever needs to be
permanently auditable, that's the case for recording it.

## Notes

- Daily draws use HMAC-derived bytes with rejection sampling, not a plain
  modulo. `value % range` skews toward low numbers whenever the range doesn't
  divide evenly into 2^32 — invisible in casual use, but a real bias in a draw.
- The dice endpoint still uses `crypto.randomInt`, which is genuinely random
  rather than daily-deterministic.
- Bad input returns 400 with a message naming the problem; anything unexpected
  returns 500 and is logged server-side rather than leaked to the caller.
- `count` and `rolls` are capped at 1000 so a single request can't ask for an
  unbounded amount of work.
