# Playing the game natively

These tools play the game's own rules with no browser and no picture: you read text and send named actions over
HTTP. They test balance (rounds, minutes, money, men lost) and say nothing about whether a picture reads. For that,
play the page through `tools/proof/hand.ts`.

The owner, 2026-12-20: "We want to have both; we want to make it use the UI in order to test the UI and we want to
have it where it's just playing the game natively so we can test game balance!"

## The night

```sh
node tools/play/night.ts compact [seed] [port] [--reaction-ms=250] [--out=dir]   # or sprawling, exposed, thin, rich, fenced
```

The night starts at the door, as the test door's `attack=door` starts it; `--fight=wound` and `--way=map` lay on it the
test door's switches of those names. The game's clock moves only when you act, so take as long as you like.

| Op | Returns |
| --- | --- |
| `op=look` | What you perceive now: the clock, your keys and rifle, your hurt, your detail, the screen's words, the animals, people, built things and lights in view, and what you heard since the last look. |
| `op=act&do=<verbs>&ms=<n>` (or `ticks=`, 30 a second) | Steps the game exactly that long (default one second), then looks. |
| `op=map` | The held map's face as a grid of characters. Raise the map first (`do=raise`). |
| `op=state` | The whole truth as JSON, for an analyst. A playtester never reads it. |
| `op=end`, `op=close` | Ends the night with its summary; `close` also stops the server. |

The look names only what the screen would show. An animal lit or close is named by kind; farther off in the dark it
is "a large dark shape" or "a smaller dark shape", or only its eyes. Directions are clock hours
(12 ahead, 3 to your right) with metres. Sounds give a side (left, right, ahead, behind, at you) and near or far.

Verbs, joined with commas to do them at once (`do=stop,fire`):

- `walk`, `run`, `sneak` with `dir=` a clock hour or `forward`, `back`, `left`, `right`. It holds until another
  verb changes it.
- `stop` lets go of every key but the map. `use` holds E and stands still.
- `turn&deg=` turns right (left when negative). `tilt&up=` looks up (down when negative).
- `fire`, `raise` and `lower` the map, and `choose&pick=escape` (or `contain`) at the shelter.
- `wait` changes nothing: what you hold stays held.

### Reaction

An act takes effect 250 ms of game time after the look it answers; until then, what you held stays held. The
number is the tool's choice (`REACTION_MS` in `nightPlay.ts`); `--reaction-ms` changes it.

### What it writes

Each session writes `transcript.jsonl`, a line for each look and act, and at the night's end (or `op=end`)
`summary.json` and `summary.txt`:

- how the night ended and its minutes
- rounds fired, hits and dry clicks
- each time you were hurt, with what was in view and heard in the two seconds before
- each man lost, and whether he was in view
- the longest stretch with no animal within 40 m, and the minutes the map was up

The same acts on the same park and seed give the same summary every time.

## The island's day

```sh
node tools/play/island.ts 1 47892 --zoo=follower
```

The day starts at the landing, with the zoo a scripted player built. `op=look` gives the month, the cash, last
month's money in and out, each zone of yours with what stands in it and what each button would show (price and
pay), the zones you can take, the crates, the animal bar, and the letters with their dates.

`op=act&do=<command>` sends one of the core's island commands (`IslandAct` in `src/core/island/state.ts`):
`do=take&zone=24`, `do=set&zone=24&to=tours`, `do=pen&zone=25&crate=4`, and the rest by the same names. `do=month`
ends the month. A refused command says why in the screen's words.

## Why the views are tied to the core

The look and the map read the core's own first-person view (`breachView`), never the rules' state, so they follow
the night's rules as they change. Today's guiding arrow is not reported: it is going.
