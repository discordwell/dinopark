# Playing the game natively

These tools play the game's rules with no browser and no picture: you read text and send named actions over HTTP.
They test balance (rounds, minutes, money, men lost) and say nothing about whether a picture reads. For that, play
the page through `tools/proof/hand.ts`.

The owner, 2026-12-20: "We want to have both; we want to make it use the UI in order to test the UI and we want to
have it where it's just playing the game natively so we can test game balance!"

## The night

```sh
node tools/play/night.ts compact [seed] [port] [--reaction-ms=250] [--out=dir]   # or sprawling, exposed, thin, rich, fenced
```

It starts at the door, as the test door's `attack=door` does (`--fight=wound` and `--way=map` add its switches).
The clock moves only when you act.

**The goal.** Each job marked on the shelter's door (a relay restored by holding E at its lever, say) fills
a socket. When the sockets are full the door opens: walk in and, if asked, choose `escape` or `contain`. Under
`--way=map` the shelter never opens; the way out is the town's gate.

- `op=look`: what you perceive now.
- `op=act&do=<verbs>&ms=<n>` (or `ticks=`, 30 a second): steps exactly that long (default 1 s), then looks.
- `op=map`: the held map as a grid with its key. Raise it first (`do=raise`).
- `op=state`: the whole truth as JSON, for an analyst, never a player.
- `op=end`: the summary; `op=close` also stops the server.

A look gives the clock, the keys you hold and how far you moved; your hands, hurt, detail and the shelter's
sockets; the screen's words and red marks; what is in view; and what you heard, with its side and near or far.
Each thing in view has a clock hour (12 ahead, 3 right), degrees left or right of the sight, and metres. An animal lit or close is named; farther off in the dark it is a dark shape, or only its eyes.

The red marks are the page's own: a glow on an edge is an animal coming for you from outside the frame; a claw on
the border is a blow on its way from there, with one to three slashes as it nears. The look and the map read the
core's view and the page's readings of it (`src/core/view/screenMarks.ts`), never the rules' state.

Verbs, joined with commas to do them at once (`do=stop,fire`):

- `walk`, `run`, `sneak` with `dir=` a clock hour or `forward`, `back`, `left`, `right`, held until another verb
  changes it. A run lasts 6 s, then goes at a walk; each second not running gives one back.
- `turn&deg=` turns right (left when negative) from where you face, all in one tick. Aim by the look's degrees.
  `tilt&up=` looks up.
- `stop` lets go of every key but the map; `use` holds E, standing; `fire`; `raise`, `lower` (the map);
  `choose&pick=escape|contain`; `wait`.

An act takes effect a reaction after the look it answers; until then what you held stays held. The reaction is
250 ms rounded to whole ticks, so 8 ticks (267 ms). It is the tool's choice (`REACTION_MS` in `nightPlay.ts`);
`--reaction-ms` changes it.

Each session writes `transcript.jsonl`, a line for each look and act, and at the end `summary.json` and
`summary.txt`: the ending and minutes; rounds, hits and dry clicks; each blow that landed (you hurt, you died, or a
man took it) with what was seen and heard in the two seconds before; each man lost and whether he was in view; the
longest stretch with no animal within 40 m; minutes with the map up. The same acts on the same park and seed give
the same summary.

## The island's day

```sh
node tools/play/island.ts 1 47892 --zoo=follower
```

The day starts at the landing, with a scripted player's zoo. `op=look` gives the month, the cash, last month's money
in and out, your zones with their buttons (price and pay), the zones you can take, the crates, the animal bar and
the letters. `op=act` sends one of the core's island commands (`IslandAct`): each section of the look names the
command its buttons send, as `do=set&zone=24&to=tours`, and `op=help` lists them all. `do=month` ends the month.
