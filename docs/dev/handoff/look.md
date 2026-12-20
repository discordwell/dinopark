# Handoff: look (the first-person picture of the night)

Written by the look lane at the end of its last run, round thirty-one, 2026-12-20.

## Goal

The night is played in first person; this lane owns what the player sees: the held paper map and its pencil, the
hands and guns, the HUD (faces, brass, the lesson's plate, key pictures), lamps and the red at the screen's edge.
Its rule is that each thing on screen is either explained by the game or plainly a thing of the place.

The owner's words it serves, in `docs/owner-notes.md`: "The map, the air, and the coward's way out, 2026-12-19"
(the held isometric map), "How the game teaches, 2026-12-19", "How agents play, the map key, running costs,
2026-12-20" (the M key's words), and "Jeeps, tamed mounts, blood and the growl, 2026-12-19" (red is blood).

## Branch and head

`lane/look`, head at the commit that adds this page (one commit past `8167565f`, docs only). Not on main; asked for
the gate, not yet gated. Main is merged in it as of `e13eb966`.

## Done, and how you know

- Step 2, the map's teaching (`c5f34f5e`, `97df8b57`, `2cd0e0db`): the lesson's plate prints his line and, on its
  own bold line, `LESSON.key`; the plate sits under the faces row; a man's scene with the map up hangs the night
  sheet; out of the door the handed paper is a real raise in the rules (a press lowers it). Tests:
  `src/game/fp/lesson.test.ts`, `heldMap.test.ts`, `mapKey.test.ts`.
- Step 5 (`b22f2684`, `e6539b75`, `4a5e3e60`, `b671612e`): no board on the map shelter; the radio on a crate with
  its E just over it; a pencil aeroplane and house by the airfield's and town's rings (`pencilOrder.test.ts`); every
  water-to-land edge in deep blue (`MAP_FACE.shore`).
- Step 6 (`e6001b91`, `46d6f4ca`): the held pistol and glove toned after the kit's paper lift; held p95 under the
  brightest animal's body (113) on aim, dry, fire and walk (`tools/look/luma.ts --diff`).
- Addendum 33: item 7 (`f69ee356`, the again line), item 2 (`7d9e103f`, the radio's answer in the plate), items 1/3
  in part (`93c925de`: each job keeps its beacon's mast and lamp, no badge, `BEACON_PLAIN`; `mapNight.test.ts`
  counts a badged beacon only), items 9/11 at the door (`3ba019c9`: the first press of M after the checkpoint's
  scene, at any moment, changes what is drawn; the actors' `it.fails` turned `it` in `src/game/app/mapKey.test.ts`).
- Step 3, the red wash off today's night (merged from `look/red-off` once the growl was published):
  `RED_WASH.today` false, `docs/play/HOW.md` 681 words, `screenMarks.ts` takes a `wash` argument so `hud.test.ts`
  still proves the wash when on.
- Step 4, the blind pass (nothing built): 36 places, three sheets, 108 pictures read in one shuffled order by
  `tools/look/map-read.ts` and scored by `map-score.ts`. Metres off, median/worst, ten seconds in: today's sheet
  20/45, today's plus range rings 21/47, the plan view 16/25 (degrees 7/119, 7/119, 3/21). The trial sheets are on
  branches `look/trial-scale` and `look/trial-plan`. The plan view stays out until the owner answers (R174).
- The whole suite at `8167565f`: `npx vitest run --maxWorkers=6`: 346 files, 2793 passed, 7 skipped, none failed.
  At `3ba019c9` (only a test file differs): `pnpm build` ok, `node tools/save-check.ts` all checks passed,
  `pnpm check:opening` exit 0. Earlier runs on a loaded worker failed `testDoor.test.ts` on its 30 s limit alone.
- `tools/play/look.test.ts` belongs to the play lane; look edited it so its claw and glow counts follow `RED_WASH`.

## Half done

- Item 9's presses deep in the night that did nothing (`docs/play/night-step-11/steps.txt` line 552, a 12-tick M
  while walking near a rail): not replayed; the door's fault above is mended, this one may be another.
- A stranger's dark-red ball filling the view (`docs/play/nights-b/frames/n3-025` on branch `lane/proofpb`): not
  identified; it needs a saved state at that frame and `tools/look/what-is.ts`.

## Next three steps

1. R191 (1) whole: the job's lamp seen from anywhere inside its ring as drawn (about 50 m all round, past the
   30 m fog); way adds a check over the built parks once it is on main.
2. Item 8: rails, barriers and walls on the paper; then replay item 9's line 552 with gameplay.
3. R191 (5): both guns on screen, the one not in hand dimmed.

## Brief, asks, and what is written nowhere else

Brief: the coordinator's `lane-look31-brief`. Open asks: way (the lockdown carrying the radio's lines; colliders
for the booth, wrecks and gate, footprints sent), art (look-alike huts, barriers, blank signpost boards, the
shield's cross), gameplay (the rules' frame half-width: 4:3, 33 degrees).

- `tools/look/far.ts` joins its out dir to the repo root: give it a relative path.
- `tools/look/keys-frames.ts` takes the map's night's key moments, the radio answering included; `pistol-frames.ts`
  takes each frame with and without the held pieces for `luma.ts --diff`.
- The blind pass: `map-read.ts` per sheet, then shuffle the sheets' pictures together and read them without the
  truth; the player is the centre of the pencil's circle, not the fan's narrow end.
- A full suite on a loaded worker takes about 50 minutes; `testDoor.test.ts` can time out there and pass alone.
