# Handoff: play (the tools agent playtesters use)

Written by the play lane at the end of its last run, 2026-12-20.

## Goal

Two tools let an agent play the game: `tools/proof/hand.ts --step` plays the real page in step mode, to test what a
person sees; `tools/play/` plays the rules alone over HTTP, many runs fast, to test balance. They serve "How agents
play, the map key, running costs, 2026-12-20" in `docs/owner-notes.md` ("we want to make it use the UI in order to
test the UI and we want to have it where it's just playing the game natively so we can test game balance!").

## Branch and head

`lane/play`, its last commit being this page. Neither on main nor gated when written; a gate ask follows it.
Everything before `9857eba5` is on main.

## What is done, and how you know

- **Same seed, same park on every machine (R189 (4)).** The rules took `Math.sin`, `cos`, `atan2`, `hypot` and kin,
  whose last bit the engine picks; one ulp of `Math.sin` moves five of the six pinned levels, the pattern another
  machine showed. All of them in `src/core` and `src/level` now go through `src/core/geom/exactMath.ts` (fdlibm and
  V8's hypot in `+ - * /` and `sqrt`, which IEEE fixes). `src/purity.test.ts` fails on a new one;
  `tools/same-bits.test.ts` counts zero such calls through the six levels, a night and proof r2. On a new machine:
  `node tools/same-bits.ts` (exit 0: same bits). `tools/level-pins.test.ts` pins are unchanged. New rules code
  meets the purity test at its first merge: use `exact.hypot2`, `exact.square`, `exact.powInt`, `exact.powDyadic` (a
  power in 1024ths, by square roots), or a literal for a constant like 2^31.
- **The night's look** (`tools/play/perceive.ts`, `nightText.ts`): sight follows the rules' line of sight and each
  thing's height (a fence hides nothing); what stops a walk within 10 m ahead; which side a door is on; the map
  says all water stops you. `tools/play/look.test.ts` checks each against the rules' functions.
- **The island's look** (`tools/play/island.ts`): only the island screen's words, 11 lines at month 13, 25 at most
  with a zone selected or hovered (`op=look&zone=<n>`); why a Restaurant, stable or zone earned nothing.
  `tools/play/island.test.ts`.
- **The batch**: `node tools/play/batch.ts --policy=firstTimer --places=compact,sprawling,exposed --seeds=1-10
  --way=map [--racks=empty]`, a table of minutes, rounds, men lost, blows, deaths, minutes dry, jobs.
  `tools/play/batch.test.ts`; `night.test.ts` has two servers given thirty acts write byte-identical transcripts,
  and the scripted player through the harness equal to driving the core, today's night and the map's night.
- **Sounds in plain words**: step mode prints `+0.27s animal.hiss (a hiss) loud 0.512 behind near` from
  `src/core/data/heardWords.ts`, which the sound lane owns; play seeded it. `docs/play/HOW.md` is held under 700
  words by `tools/play/guide.test.ts`.
- **Whole suite** on a worker at `7dba7d0b` (main merged): 2,825 passed, 1 expected fail, 7 skipped; `pnpm build`,
  `node tools/save-check.ts` and `pnpm check:opening` green. Earlier runs at a load near 30 failed two time limits
  (`look.test.ts`'s strike night, `night.test.ts`'s CPU budget for a night of waits); each passed alone there.

## What is half done

- Step mode's sound words were not watched in a live browser session; `spoken` in `tools/proof/hand.ts` puts them
  into the sound lane's `heardLine` (`src/game/sound/ears.ts`).
- The two time-limited tests above fail on a worker running other lanes' nights. Neither is slower than before
  (a night of waits: 4.7 s of CPU before the exact maths, 4.2 s after, on an idle machine).
- Since main's way changes of 2026-12-20 (fields warmed between calls), a map's night with the scripted players is
  several times slower through the batch (18 nights: about 2 minutes before, over 10 after), and exposed seed 1 with
  every rack empty takes 260 s alone: a CPU profile puts nearly all of it in `stepField` and `MinHeap.pop`
  (`src/core/breach/way.ts`), a new field built on most ticks. The way lane's to find; the batch test plays compact.
- `src/game/sound/engine.ts` `hearCue` still uses `Math.hypot` and `**`: what the native tool says it heard (a
  sound at the edge of hearing) could differ by a bit between machines. It is the sound lane's file.

## The next three steps

1. Answer R191 (4) and (6) with the batch over 10 seeds a park, racks as built and empty, first-timer and skilled,
   and hand gameplay the table (first numbers, 6 seeds a park, on the rules before the last merge of main: a first-timer loses 3 to 4 men a night on the map's night,
   about 9 minutes dry; the target is one or two men).
2. Give the batch a look-only policy that plays the map's night from the look's words, so a row can stand for what a
   person could do (the scripted players read the whole state).
3. Have the island's look read its words from the island lane's word table as it grows (`islandWords.ts`).

## Brief, asks, and what is written nowhere else

- Brief: `lane-play1-brief` in the coordinator's notes, with Addendum 32 and 33's tool items.
- Open asks: the sound lane, the words in `heardWords.ts`; the island lane, what its screen does not say about a
  building that earns nothing; gameplay, the batch's numbers.
- The scripted players keep their own reaction: run them with none added, or their per-tick turns pile up and they
  stand still (the batch does this). Under the map's night M is a press; the harness presses it on a change.
- A night through the native tool takes about 25 s of CPU; the batch runs four at once. Focused tests:
  `npx vitest run tools/play tools/same-bits.test.ts src/purity.test.ts`.
