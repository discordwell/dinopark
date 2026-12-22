# Handoff: pack (how packs fight, and how the island worsens through a night)

Written by the pack lane at its last run, 2026-12-20. The lane has ended.

## Goal

A pack is a pair that would rather not fight: a round that wounds one turns it and its mate away, and they walk
with the player at a distance until he is easy prey (the second fight, `&fight=wound`). Through a night the island
gets worse, so a player who has learned it still meets fights in the last third (09 rule 10, `JOB.wakes`).

The owner's words it serves, in `docs/owner-notes.md`: "Corrections to 06, and the animals' minds, 2026-12-19"
("Wounding them and not killing is a strat", "They'll retreat quickly.", "they're not eager to get into a fight and
would prefer easy prey"). The worsening answers Addendum 30's cold player ("After 8:00 nothing came at me. I was not
afraid again, only lost and bored."), quoted in `docs/design/09-zones-and-screens.md` under "The island worsens".

## Branch and head

`lane/pack` at the commit that adds this page's last lines; the checks below ran at `e0b00924` (`main` at `a3210b92`
merged; only this page changed after). State: **neither** when this was
written (gate asked); `fff508b9`, the second fight's last round, is on `main`.

## What is done, and how you know

- **The second fight** (`withFight(.., 'wound')`, data `WOUND` in `src/core/data/animals.ts`, rules in
  `src/core/breach/animals/pack.ts`), on the test door only (`&fight=wound`). Its design and tables:
  `docs/design/round-6/pack.md`, `pack-table.md`. R169 and R184 rule it; its numbers wait on cold players (R184 (2)).
- **The island worsens** (`JOB.wakes` in `src/core/data/breach.ts`, `jobWakes` in `src/core/breach/animals/step.ts`):
  each job done but the last wakes up to that many sleeping pairs to feed 20 m short of a job left. On under the
  map's night (`{ today: 0, map: 1 }`), off under today's. Undo: `{ today: 0, map: 0 }`. It never wakes a room's
  held pair (`&room=1`). Unit tests: `npx vitest run src/core/breach/animals/worsens.test.ts` (7 green).
- **Measured** on 240 scripted nights a table (both scripted players, six places, seeds 1 to 10):
  `docs/design/round-8/worsens.md`. The map's night at 1, on `main` 5d24a513: last-third fights +0.68 (first-timer)
  and +0.97 (skilled), the night +2% and +5% longer, the first-timer's men 2.73 to 3.62 a night.
  Today's night does not meet the brief's check at any value tried (+0.40 and +0.43 at 2), so it stays off.
- **Whole suite** at `e0b00924` on the gate's worker (`npx vitest run --maxWorkers=4`): 350 files, 2,809 passed,
  1 expected fail, 7 skipped, none failed. `pnpm build`, `node tools/save-check.ts`, `pnpm check:opening` green; `pnpm check:growls`:
  "every bite growled the full time before it". Under a loaded worker one test of `src/game/app/testDoor.test.ts`
  (the map's night with `&way=map`) once ran past its 30 s at an earlier head; it passes alone.

## What is half done

- **Today's night** stays off: the last third gains four tenths of a fight, not a half, and its middle gains as much.
  No red test; the variants tried are in `worsens.md` ("After").
- **One scripted night stalls** with today's wakes at 2 (sprawling, seed 9, skilled): dry, it backs off from a woken
  pair that rises and settles, until the hour's cap. The bot's back-off is gameplay's (`breachBot.ts`, R59); asked.
- **A wounded animal does not retreat.** `node tools/wound-stays.ts`: of 163 wounds (first-timer, 30 nights) 160
  stood within 30 m of the player for more than 10 of the 60 s after; skilled 104 of 115. It is `WOUND.keepHurtMetres`
  (24 m) in phase `keep`, 07 rule 18 as built, not a fault; two cold players read it as circling. Not changed (R184).

## The next three steps

1. Put the wounded one's retreat to the owner: it goes home as a pair that gives you up goes, and only its unhurt mate
   keeps its distance. One switch in `WOUND`; measure with `tools/wound-stays.ts` and `tools/pack-played.ts`.
2. A cold player on the map's night with the worsening on (it already loses the first-timer 3.6 men a night against
   the owner's one or two): whether the last third reads as worse or only longer.
3. Today's night: a worsening that adds to the last third and not the middle (wake from the night's two-thirds mark
   by time, not by job), measured with the same two tools against `worsens.md`'s base.

## Brief, asks, and what is written nowhere else

- Brief: `lane-pack6-brief.md` (in the coordinator's `units/`).
- Open asks to **gameplay**: the dry back-off above, and a map's night on `main`'s own rules that never ends
  (compact, seed 6, skilled: every sensor pulled by 1534 s, then no way out). To **the owner**, through the coordinator: the wounded one's
  retreat. Answered to the coordinator: the wounded one that stays, and Addendum 33 item 5 (about 0.3 of the 0.68
  last-third fights the worsening adds meet a first-timer with no round); the first is above, the second in `worsens.md`.
- **Running the measures.** `node tools/night-thirds.ts --way today,map --who firstTimer,skilled --parks <p> --seeds
  1-10` prints one JSON row a night; `node tools/night-thirds-table.ts <rows> --vs <base rows>` makes the tables. 240
  nights take about 22 minutes as three processes on eight threads. Play a fixed commit, not the working tree: export
  it with `git archive HEAD src tools public package.json tsconfig.json`, link `node_modules`, and make a variant by
  editing the data file in the export. Leave `docs` out of the export: it is most of the repository's size.
- **What lies.** `mindedNow` (`hits.ts`) counts a pack searching where a horn called it as minding the player; the
  quiet-stretch measure does not. Every scripted profile waits out a searching pack (R87), so any worsening built on
  searches stalls the scripted nights without making them harder. On the test islands the siren's pairs stand 18 to
  62 m from the shelter's step, and they are the skilled player's whole last third there: a rule that moves sleeping
  pairs must spare them (`JOB.wakeSparesOutMetres`).
- `JOB` is not in a level's hash, so `tools/level-pins.test.ts` does not move with `JOB.wakes`.

## R215: the quiet sends a pair (the map's night, 2026-12-21)

Laid by the coordinating session's quiet lane on `home/quiet`, after this page's lane ended. `QUIET_SENDS`
(`src/core/data/breach.ts`) and `src/core/breach/animals/quiet.ts` (`stepQuiet`, called once a tick from the breach act
after the jobs); the night's clock and count are `BreachState.quiet`, absent on today's night. After 100 s with no hunter
near, the sleeping pair with the shortest walk searches short of where the player stood, by the same `search` mode a shot
or a horn uses, then goes back to its food. `JOB.wakes` is still 0 on both nights: it answers a job, and a lost player does none.

- Measure any change with `node tools/play/quiet.ts` (`tools/play/README.md`): the lost player for the silence, the replays
  of a step-mode record for what it costs a person. The scripted players leave when anything searches near them (R87),
  so their blows read low and their nights read long.
- **Animals jam on long walks.** `walkPoint` routes from site cell to site cell past 16 m; over a whole park 51 of 807 walks
  stood jammed. A sent pair (`Actor.sent`) uses `walkOver`, the nav grid's own fields; nothing else does. `jobWakes` and
  `sirenWakes` still walk pairs the old way, so expect some of theirs never to arrive.
- A pair that ate where it had searched (`feedsAt`) cost the first-timer 59 to 73 blows in 30 nights in place of 48.
- A warned animal is drawn in its warning, whose clip has no footfall: a searching one is heard on its feet only because
  `footfalls` (`src/core/view/firstPersonView.ts`) asks for it, and only on a night this rule is on.
- Numbers and what was tried: `docs/design/round-9/quiet.md`. Undo: `QUIET_SENDS.afterSeconds.map` 0.

## R219 to R221: the big one on the map's night (2026-12-22)

Laid by the coordinating session's big-one lane on `home/big-one`. `BIG_ONE_NIGHT` (`src/core/data/animals.ts`) and
`src/core/breach/animals/bigOneNight.ts`: `stepBigOne`, called once a tick from the breach act after `stepQuiet`, sets the big
one one errand after another (`HeadlineState.hunt`); `stepHunt` in `step.ts` walks it and charges. Today's night never enters
either (`huntsTheNight`). `withBigOne` in `mapNight.ts` chooses the animal.

- Measure any change with `node tools/play/bigOne.ts` (`tools/play/README.md`); `BIG_TRACE=1` prints where it is and what it is at.
  Look at one on the real screen with `tools/look/big-one-states.ts`, whose states `tools/proof/hand.ts` opens.
- An errand's way is found over the whole walking grid in its first 1.2 s (`warmWays`), and its field is let go after it
  (`dropField`): about twenty a night, 1.4 MB each.
- It never knows where you are as it walks: only where you were as an errand was planned.
- `FB_SPECIES.large` is the Act's large predators, not size. The band still reads it (`band.ts` `bigOne`, `larges`): mended there,
  every plain night of a park with no tyrannosaur out changes.
- `level.headline` is not the big one. Ask `level.bigOne` for its kind.
- Numbers and what was tried: `docs/design/round-10/big-one.md`. Undo: `BIG_ONE_NIGHT.on` false.

## R231 to R233: the pairs prowl (`&way=map&night=one`, 2026-12-22)

Joined by `home/night-rules`: `docs/design/round-13/night-rules.md` (one mind, over ground with heights, the pens' pairs too).

Laid by the coordinating session's prowl lane on `home/prowl`, which starts from `home/big-one`. Design, numbers and how it
was measured: `docs/design/round-11/prowl.md`. What a pack is while it does not hunt you is no longer this page's: a round, a
mind and five states, in `src/core/breach/animals/prowl.ts` and `prowlRounds.ts`. Once a pair is sure of you, everything
here holds as it did (`fodderStep` in `step.ts`: the stalk, the growl, the leap, `YOU_HURT.packLetsBeSeconds`).

- **The seam in `step.ts`** is two places: `stepAnimals` puts the pair's own attention over the sight clock's and the loud
  acts', and `fodderStep` hands an animal to `prowlOn` while its pair is not `coming`. A new minded animal (a room's holder)
  belongs beside them, not inside `attend`.
- **`Actor.mode` has a new value, `prowl`**: not eating, not hunting. Code that asks for `feeding` to mean "asleep to you"
  does not see a walking pair. `attention` stays `ignoring` until the pair is sure; ask `BreachState.prowl` for the rest.
- **What lies.** `inside` counts a station's whole cell, 24 m across: a player crouched behind the sign beside a station is
  in the refuge, and a searching pair walks past him at 3 m. Do not read that as hiding.
- `jobWakes` and `sirenWakes` ask for feeding packs and do nothing to a prowling one. Both are off or silent on the map's night.
- Undo: leave the switch out. Nothing reads the fields without it.
