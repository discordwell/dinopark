# The morning, heard (sound, round six, step 4)

Stranger L (notes/play/morning-l, lane/proofl 0d7b7262) heard nothing in the builder, the morning included:
"not at 'To the morning', not on placing, not at a day's end, not at the day-late / MET / float cards, not at
the pens mending". L played a build without sound five, which reached main in 17a45fa6. This table shows what
each of L's moments plays now, and since when. The stand-in for an ear is the unit test named for each moment:
the cue is started, on the right step, at the right place. The level column comes from docs/proof/sound/day.md
(each cue alone, rendered by the page's engine: its loudest 400 ms in LUFS, and on a small speaker).

| L's moment | heard as | since | test | loudest 400 ms (small speaker) |
|---|---|---|---|---|
| To the morning | `ui.card`, on the morning's first frame | round six | none: builderSound.ts plays it on the first frame of a flow whose last step is the night, read in the code (the page's builder needs a browser) | -21.8 (-21.9) |
| placing | `build.pen` and its animal, `build.yard`, `build.station`, `build.control`, `build.shelter`, `build.path`, `build.stake`, `build.armoury`, `build.move` | round five | src/core/view/fbSounds.test.ts | -20.0 (-23.4) for a pen |
| a day's end | `ui.cash`, `park.star` / `park.starLost`, and now the pens it mended | round five | fbSounds.test.ts | -23.1 (-23.5) for the till |
| the day-late, MET and float cards | `verdict.late`, `verdict.metLate`, `verdict.met`, `verdict.last`, and `ui.card` as a card is put away | round five | fbSounds.test.ts | -16.8 (-16.8) for MET |
| the pens mending | `build.mend` at the pen: nails driven home, the gate swung to and latched, a climb of wood and bell, its animal back. It plays as a pen leaves `park.broken`, whether mended now for money or in its turn at a day's end. At most 3 per step, 0.7 s apart | round six (R136) | fbSounds.test.ts, "sounds each broken pen as it mends" | -19.8 (-19.9) |
| the lost, named on a click (R137) | `ui.lost`: a low bell tolled once, in place of a card's click | round six; plays once builder sets `BuilderFrame.lost` (asks/builder.md 00:30Z) | fbSounds.test.ts, "tolls once" | -19.2 (-23.3) |
| the mammoths land (R138) | `park.mammoths` at their ground, with their card (the 'landed' beat): heavy feet, then a trumpet and a second, farther one answering. Putting the card away plays `ui.card` | round six | fbSounds.test.ts, "sounds the mammoths once", played through the real flow | -17.5 (-19.3) |

A mended pen is meant to be the best small sound in the first half. That is a matter of shape, not loudness:
it is the only builder sound with three acts, the work, the gate and the climb, and its animal answers from
inside. It plays at a built pen's level. At 0.26 it was -15.1, louder than the round's own MET, so it now plays
at 0.15.
