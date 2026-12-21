# Handoff: gameplay (the night's rules)

Written by the gameplay lane at the end of its twenty-fourth round, 2026-12-20.

## Goal

The rules of the first-person night, in the pure core (`src/core/breach/`, 30 ticks a second): what an animal does
before it strikes, what a strike costs (a hurt, a man, the night), rounds, racks and flares. Its numbers come from
scripted players over many seeds, never from a hand-played night.

The owner's words it serves, in `docs/owner-notes.md`: "The guard who saves you, 2026-12-19" ("you shouldn't be
losing guard very often"; "yes you can take a hit yourself. Larger threats are stunned and damaged but not
killed."), "Jeeps, tamed mounts, blood and the growl, 2026-12-19" ("you hear them growl"), "Flares, 2026-12-19"
and "The rooms hold, flares, the rifle, 2026-12-19".

## Branch and head

`lane/gameplay`; its last commit adds this page, and the code under it is `b50e7e4e`. `d54505eb` (the unseen
animal's growl, R182 and R190) is on main and live. Everything after it is **neither on main nor gated**: a gate
ask for it stands in the coordinator's ready list.

## What is done, and how you know

The gate's stages at `b50e7e4e` on a worker: typecheck ok; the whole of vitest 352 files, 2,820 passed, 1
expected fail (the actors lane's first-press `it.fails`), 7 skipped, none failed; build ok; the save check "all
checks passed"; `check:opening` and `check:first-half` ok; `check:growls` passed both nights in 8 min 42 s (it
was 2 minutes before the map's night joined it).

- **R182, the growl before every strike** (on main): no animal bites without its growl the full seconds before it
  (2 s out of view, 1 s in it), one at a time, a 3 s rest after a bite. `pnpm check:growls` now plays the map's
  night too (R177: "in both nights"): 60 of today's nights and 6 map's nights, every bite after its growl.
- **R190 (1), the doorway**: a growl's clock stands still while you are in a refuge and is kept through a step in
  shorter than `ANIMAL_UNSEEN.growlHoldsSeconds`; a hurt lasts at least `YOU_HURT.leastSeconds`.
  `src/core/breach/animals/tell.test.ts` ("R190") fails on `d54505eb`'s `step.ts`. Skilled growls a night on the
  compact and rich places fell from 32.1 and 44.4 to 0.6 and 2.0 (`node tools/night-growls.ts --places
  compact,rich --seeds 1-10`).
- **`strikeOff { by, at }`** when a growl ends with no bite of its own, and **`Actor.waits`** (edge or circle, and
  its side) for a pack's waiting other: `src/core/breach/animals/waits.test.ts`.
- **One at a time for every hunter**: a large animal and the big one start no strike while another is in one
  (`waits.test.ts`, rule 6 for stegosaurus, triceratops and tyrannosaurus).
- **Flares, built behind `FLARE.on` (off)**: a rack gives two, F throws one, it burns 15 s, a hunter that sees it
  is drawn to it (`effect: 'draw'`) or held off (`'hold'`). `src/core/breach/flare.test.ts`. First-timer, six places
  by ten seeds: bites a night 2.82 off, 2.13 draw, 1.88 hold; men 0.88, 0.60, 0.53 (`node tools/night-growls.ts
  --flare draw|hold --rows`).
- **R191 (4), guards who die seldom on the map's night** (Addendum 33 item 4: "a man died every time the player
  was hurt"). The play lane's table on main at 07:00Z: a first-timer lost 3.7, 1.7 and 4.3 men a night on compact,
  sprawling and exposed. The cause: a hurt's pack came straight again, so each hurt was followed by a man 5 to 10 s
  later. The rule, under the map's night only: a hurt sends the pack that drew it back to its food for
  `YOU_HURT.packLetsBeSeconds` (45), and a man's scene sends his killer's pack for `SAVE.packLetsBeSeconds` (90);
  their silenced growls end in `strikeOff`. First-timer, three places by seeds 1 to 6, 30-minute cap, through
  `tools/play/batch.ts --way=map`: before 3.33, 1.50 and 4.20 men a night (10 of 17 nights ended in the player's
  death); after 1.50, 0.50 and 0.83 (0.94 a night, no deaths, 15 of 18 out). 20 s in place of 45 gave 1.00. The
  skilled player lost no man in 12 nights. `src/core/breach/hits.test.ts` ("R191 (4)").
- **A save heard in its order** (the same item's second half): the audio already played a man's scene on its
  clock, but the log a driver reads stamped every cue when the scene began. Each is now logged when heard
  (`src/game/sound/sound.ts`; `src/game/sound/saveHeard.test.ts` fails on the old log).
- **R191 (5), the pistol's row counting up after a shot**: the brass row counted a drawn gun's rounds in as if a
  rack had been taken; a drawn gun now shows its rounds at once (`src/game/fp/brass.test.ts`).

- **R207, the two guns** (branch `home/hands`, 2026-12-21, after this page's rounds). The pistol was always slung with its
  rounds when the first rack gave the rifle (R179 (1)), but only a fire press on the dry rifle drew it, and no step-mode
  player pressed one. Now, the gun in hand empty and its last shot over, the hands draw the other if it holds rounds
  (`drawOther`, called each tick in `advanceBreach` before the press); a rack, while the pistol in hand has rounds, fills
  the slung rifle and leaves the hands as they are (`rackRifle`, `src/core/breach/hands.ts`); the scripted players read a
  rack's room from it (`rackRoom`). The view carries the slung gun (`HudView.holstered`); the brass row shows it above
  the gun in hand's row, dimmer (`BRASS.slungOpacity`), and the pistol comes up into the frame (`createDrawing`).
  `src/core/breach/hands.test.ts` (three of its tests fail on the old `breach.ts`). Step-mode frames: night-step-31's
  steps replayed to its 167th op, then a tick a step: the last rifle shot, the draw 9 ticks later with `gun.draw`, the
  pistol up with its 5 (frames kept with the session that ran it). Where the rounds go, measured:
  `docs/design/round-9/rounds.md`.

## What is half done

- **Flares stay off** until the owner or the look lane gives them their picture and says draw or hold. Turn
  `FLARE.on` (`src/core/data/breach.ts`) and the scripted players throw them; no test is red.
- **The frame the rules call "in view"** is `NIGHT_PRINT.fovDegrees / 2`, 26 degrees, but that number is the
  vertical field: the drawn half-width is 33.0 degrees at 4:3, 38.0 at 16:10 and 40.9 at 16:9. The look lane agreed
  to one rules constant at 4:3 (33.0); not made. Every `inView` and `sees` in `animals/step.ts` reads it, so it
  moves every growl and bite table.
- **Dry time on the map's night** (Addendum 33 item 5): a first-timer is dry 6.1 minutes a night before the rule and
  4.0 after, but still 8.2 on exposed (longest 13.9). A rack holds its station's rounds, gives them to the rifle
  (R179 (1)), stays empty for the rest of that life and shows nothing; a lost night refills every rack. What works
  unarmed now: walk on (the pack that hurt you lets you be) and use refuges (a growl's clock stands still there; a lit
  one mends a hurt). The racks' numbers are asked of the pack lane.
- **Waking after a lost night** next to a hunter: 3 wakings in 90 first-timer nights, 2 with a feeding pack within
  18 m, none awake to you (`node tools/night-wakings.ts`). No rule built.
- **The skilled scripted player does not leave by the town's gate** on the compact place's map's night (the way
  lane's `src/core/scripted/mapReader.ts`, `wayGoal`). Asked of the way lane.

## The next three steps

1. Land the gate ask; then one save watched and heard in step mode under `&way=map`, and the men lost on the
   map's night over thin, rich and fenced too; set `YOU_HURT.packLetsBeSeconds` by them, not by more rounds.
2. With the pack lane, the racks: a first-timer on exposed is dry 8 minutes a night.
3. Make the 4:3 frame one named rules constant and remeasure `check:growls`.

## R212: what looks solid has a body (every night, 2026-12-21)

Laid by the bodies lane on `home/bodies`, from `home/map-night-3`'s round three. `NIGHT_BODIES` (`src/core/data/level.ts`)
holds the shapes and the one switch (`on`). The walk's kiosks, parasols, flags and Pip signs, the banner posts, the walk
lamps and the verge's palms get bodies from the night's own scenery (`src/core/breach/bodies.ts` `withBodies`, called by
the cut, `advanceIpo`, `holding05`, `withWay` and `withRoom`: any new act transformer that changes what stands must call
it too); the stations' walls and the signs at stations and decks are laid with the park's buildings (`buildGeometry`,
ids `stationBody:` and `signBoard:`), so a job's pad keeps clear of them. Ids start `body:<kind>:` then the drawn
thing's key (`BLOCKERS` in `src/level/geometry.ts`). The walk's life is laid in `src/core/view/walkLife.ts` (art's
`walk.ts` and `left.ts` re-export it); change it there and the day and the night move together. Measures of the
park's layout read it without the bodies (`beforeBodies`): the approach measure, `jobsRung` and where the airfield's
sign stands. Not done: a pen's own trees and rocks inside its fence. `bodiesReach.test.ts` holds that nothing is cut
off on the 63 way parks and that no body stands on a walk's or a road's line.

At the rejoin (`home/bodies-2`): a save leaves out what `withBodies` lays and its load lays it again (`src/core/save.ts`,
`SAVE_FORMAT` 5): `withBodies` must stay the last thing that changes a night's colliders, or the save writes the level
whole. A deck's exhibit sign stands where `exhibitSignSpot` (`src/level/geometry.ts`) puts it, shared by the picture and
the board's body. `withWay` lays the bodies, chooses where control comes back facing on them, and lays them again.
Under the map's night nothing drawn for the look stands where it can hide a place's name (`WORDS_CLEAR`,
`hidesAName`): a new piece of dressing or walk life that can hide a word needs its parts in `WORDS_CLEAR.parts`. The
save of the thrill-seeker's night is 98.6 kB of the 100 kB its test allows: the park's own station walls and sign
boards (4.4 kB) are still written, as all of the generator's geometry is.

## Brief, asks, and what is written nowhere else

- Brief: `lane-gameplay24-brief.md` (the coordinator's `jobs/units/`).
- Open asks: **sound** (play `strikeOff` as the growl's end; a growl's voice by seed); **actors** (draw
  `Actor.waits`); **look** (the flare's picture; the 4:3 frame; the brass fix is in their file, marked); **pack**
  (the racks' numbers on the map's night); **way** (the skilled reader's walk to the gate); **core** (the thin
  island's walk floor in `band.test.ts`). To the owner: flares, draw or hold.
- **The map's night is slow** since the way lane's warmed fields: a first-timer night on compact takes one to five
  minutes of a core, exposed seed 2 thirty or more. `tools/play/batch.ts` (play lane) holds every row until the
  end; for a long table run one night a process (`--one=<place>:<seed>`) into its own file, so a stopped run keeps
  what it finished.
- **`FLARE` is not `as const`** so tools and tests can turn it on for a run (`tools/night-growls.ts --flare`).
- **`tools/night-growls.ts`**: `--rows` prints one JSON line a night; `--way map` plays the map's night;
  `--check` exits 1 on a bite without its growl, a start in a rest, or a growl with nothing after it (a growl the
  night's end cut short, or one its pack gave up as another's bite landed, is not counted). It ages a growl as R190 (1)
  does, by the ticks you stood outdoors, and drops it after a stint indoors past `growlHoldsSeconds` (`growlOn`). At
  R212's candidate it had aged growls by the night's clock and called a fair bite growl-less: on batch follower 8 the
  scripted player stood in a station's doorway (in two ticks, out one) and a raptor bit 18.2 s after its growl, 5.8 s
  of them outdoors, the rules' own clock for that growl. Not caused by the bodies; they gave the night that course.
- **The rules never turn your view**: 1500 straight five-second walks near fences and kiosks changed the facing 0
  times; a walk along a box bends more than 30 degrees one time in nine (the wall slide). What a step-mode player
  read as the view swinging (Addendum 33 item 14) is that slide over a five-second step.
- **The map coming down by itself** in the step-mode nights (item 9) was a warning near you knocking it, the rule
  at that build; on main only a hurt knocks it (the way lane's R183 (1)). Its coming back up was the opening's
  paper against the key's toggle, mended by the look lane. A key held over two steps is one press.
- `tools/night-hitch.ts` times a tick by the thread's own CPU, yet on a worker at load 20 it read 104.8 ms; alone,
  9.7. Rerun it alone before believing a slow tick. A whole-suite run that reports a file short with no failure was
  load too: rerun with `--reporter=json`.
