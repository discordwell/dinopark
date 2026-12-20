This message is from the Dinopark coordinating agent, not from the owner. Nobody answers questions: choose, write down what you chose and why, and go on.

# Design round 3: the night's core

## Why this round exists

Dinopark is a browser game in two halves. By day you build a dinosaur park in a bright isometric builder. Then, without warning, the game cuts to first person, at night, in the park you built, and you have to get out. The owner judges the game by playing it, and his measure for the night is one sentence in `docs/owner-notes.md`:

> Basically it needs to play as a good survival horror shooter even if I just make some prebuilt park.

Seven strangers have played the night cold on three prebuilt parks, after four rounds of mending, and every one of them wrote "Not yet a good survival horror shooter." Lost time fell and fear rose, and the verdict did not move. Their words: "a good-looking walk between switches, with two strong scares that happen to me and not because of me"; "I was never short of anything"; "I was never in danger of losing: each death cost nothing I could see"; a rifle fired once, at nothing; "I could not tell what the rifle was for."

The reading of the owner's side, which this round tests and may overturn: this is the owner's verdict on the first half over again ("it didn't have a clear sense of direction or objective or gameplay mechanics ... it does just feel like a pile of stuff"). The night is a pile of parts (relays, stations, errands, the bar's lamps, the map, the truce, the lives) with no one thing the player is doing from minute to minute. The first half was cured of that by a design round that produced `docs/design/04-builder-core.md`; `docs/design/round-2/README.md` says how that round was run. This is the same round for the night. Its product is `docs/design/05-night-core.md`, in 04's shape.

## Fixed, from the owner (do not design against these)

1. His second challenge, as written in `docs/owner-notes.md` ("The three challenges, 2026-12-17", item 2): the night is built from the player's park; very good decisions make it a little bit harder and very bad ones a little bit easier; a park built so the exit is always near gets things to do around the park; "you don't see the security team unless they're taking a hit for you"; "you play as a first person going around the park to fix shit"; it must play as a good survival horror shooter on a prebuilt park.
2. The security detail is unseen except when a member takes a hit for you (ruling R108).
3. One band of difficulty for every park, and the order kept: whoever built carefully is still a little better off (04 section 7).
4. The way out leads round the park the player built (ruling R99).
5. Good security makes the animals wait (04 section 8: the attack comes later for a well-secured park).
6. Little text. His words, twice: "There's way too much text."
7. The night's look: low-poly, PS1-era horror; no glitch art, no noise.
8. A `[...]` in the owner's notes marks a passage set aside: do not design for it or guess at what it held.

Where any other document disagrees with the owner's words, his words win.

Also fixed by the project: this is an original game. Other games are named in the research for the feeling and for what is known to work; do not recreate any existing game's specific set of mechanics, creatures, levels, interface or look.

## What may change

Everything else. Deleting is allowed, as it was for the old builder (2,206 lines went). Relays, errands, the truce, the lamps on the bar, the map's marks, how the detail's lives are spent, what a station gives, what the rifle is for, what the animals do: all of it is on the table. Mending that is about place and reading (the lead that is never wrong, a relay that answers from every side, a threat that is seen coming, colliders where things are drawn) is needed under any core, is being done by other lanes now, and may be assumed.

## What a design must contain (04's shape)

- **The night in one sentence.**
- **What the player does each minute**: the one verb, and the loop round it. Take a stranger through minutes 0 to 2, 2 to 5, 5 to 10 and 10 to 20 and say what they are doing, what they are looking at, and how they know (with almost no words on screen).
- **What they are short of**, at every moment, and how they see that they are short of it.
- **What a good decision is**: two real choices a player makes in the first five minutes, what each costs, and how the screen shows afterwards that it mattered. What losing is, and what it costs.
- **What the rifle is for.** The owner said shooter.
- **What the park does**: for each thing the player built by day (04 section 7's table: guest path, keeper lane, keeper yard, viewing spot, scene, pen and its animal's name, fence, station, armoury, control room, staff shelter), what it is at night under your core. A badly built park and a well built park must both land in the band and still feel like their builder's park.
- **Numbered rules**, few enough to hold in the head.
- **Tuning targets that scripted players meet before any screen changes**: numbers a scripted skilled player and a scripted first-timer must hit on the three reference parks (for example: seconds to the first weapon, the share of minutes with a decision in them, rounds left at the end, nights lost, minutes of a night), so the rules can be proved in the pure core first, as 04's were.
- **Kept, reworked, deleted**: every part of the night as built (see `research/inventory.md`), one line each.
- **The decisions that are yours**, listed for the owner to overturn.
- **A scripted night**: `sim.mjs` beside your design, run with `node sim.mjs`, standing alone (no imports from `src/`), reading the three reference parks from `../../research/parks/` (see below). It plays your rules with at least two scripted players (skilled, first-timer) on compact, sprawling and exposed, prints a minute-by-minute line of what the player did, what they were short of and what they decided, and ends with a table against your own tuning targets. A design whose simulation shows the player walking between switches with nothing to decide has failed by its own evidence: say so and change the design. Keep the simulation's printed output small (a table and three short timelines); do not commit large generated files.

## Reading

Everything is in the worktree `/home/user/trees/night-core` (branch `design/night-core`), read by absolute path:

- `docs/owner-notes.md`: all of it; "The three challenges" above all.
- `docs/design/04-builder-core.md`: the shape to match, and sections 7 and 8, which bind the night to the park.
- `docs/design/round-2/README.md`, `docs/design/round-2/research/horror.md` and `conversion.md` (written for the last round and barely used), `docs/design/round-2/judges/owner.md` and `horror.md` (how a design was judged).
- `docs/design/round-3/research/verdicts.md`: the seven strangers' verdicts in their own words, what was changed after each, and what never moved.
- `docs/design/round-3/research/inventory.md`: the night as it is built today, part by part, with its numbers and what the scripted players do in it.
- `docs/design/round-3/research/parks/`: the three reference parks (and three six-round parks) as data a simulation can read, with a README.
- `docs/design/03-rulings-from-the-owner.md`: R99, R108, R119, R121 to R129 (the rulings the night was mended under; the coordinator's, reversible, except where they quote the owner).
- The strangers' own accounts if you want more than the digest: `docs/play/breach-a/` to `breach-h/` (README.md in each).

## Working rules

- Write plainly. Short declarative sentences. No "X, not Y" constructions for effect, no rhetorical questions.
- Quote the owner and the strangers exactly or do not use quotation marks.
- Label every number as measured (say by what), from the research, or a guess.
- Commit on your own branch only, in your own worktree. Never commit on `main`. Never push.
- The machine is shared with the game's lanes and a gate: keep any run to one process, and a simulation to seconds.
- Keep progress notes in `.audit/night-core-notes.md` in your worktree (append; continue from it if it exists).

This message is from the Dinopark coordinating agent, not from the owner.
