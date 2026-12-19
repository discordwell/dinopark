# Animals that answer

[Live rigs and both passes](../../../../../look-answers.html) · [Playback, paint, layout and cost](../../brochure.md#animals-that-answer) · [First photographs](first/) · [Revised photographs](final/)

I read each strip with the captions covered, changed the poses and staging, then photographed and checked them again. These are my observations. No new player took part. **First pass** switches the photographs. The player always shows the revised rig. Choose a frame to seek it, or open **Full print** to judge the original pixels.

| Study | What I saw and changed | What still gets lost |
|---|---|---|
| [Flinch](final/triceratops-flinch-side-30.png) | Four animals recoil over their feet. At first the shoulder movement disappeared in fog and a lamp hid the long neck. I opened up the lift, delayed the tail, cleared the lamps and let the shock run to the end of the neck. The head comes up sharply and the feet hold. | The [diplodocus](final/diplodocus-flinch-side-30.png) can lift its chin into black sky. The tail carries the second half of the beat. |
| [Watch](final/dilophosaurus-watch-side-10.png) | Both pack hunters follow something, lean and check one step. The first small head turn looked like breathing. I deepened the cock, shifted the weight across the feet and gave the tail a wider counter-swing. | At [30 m](final/velociraptor-watch-side-30.png) I see the raptor start forward and reconsider. The eye line is hard to follow. |
| [Limp](final/apex-limp-rear-10.png) and [limpRun](final/velociraptor-limpRun-side-10.png) | Six walks and two runs. A short step alone looked like ordinary travel from behind. I let the weak hip drop, drew the knee out, kept the head low and swept the tail over the sound side. I checked the planted feet at travel speed. | The [rear raptor at 30 m](final/velociraptor-limpRun-rear-30.png) is the weakest. Its ankle disappears. The lopsided tail and hip beat survive, with pace clearer in playback. |
| Paint on [raptor](final/coats-velociraptor.png), [triceratops](final/coats-triceratops.png) and [apex](final/coats-apex.png) | Rust first looked like a natural orange hide. I pulled it toward red, kept the bars dark, increased the lamp return and opened the framing around the pairs. The same coat stands out on the plan and under the lamps. | Sand and ash come closest on the tiny raptor. Colour needs light. The game draws a dark silhouette beyond 24 m. |
| [Six letters](final/letters.png) | I lowered the divider to clear the date, carried each party's colour down the margin and moved the fold to the foot. The short sheet stays beside each tall one. I tested the actual investors’ note with the date tilted 6°. | The investors use the full three lines. Longer copy needs another layout. The other notes are spacing samples. |

## Reading the photographs

Each pass has 44 eight-frame strips at 320 × 180 per frame. The eye is 1.65 m high, 52° vertical, 10 or 30 m from the mark. Profiles show the recoil, three-quarter views the watch. Each gait has side and rear views. The rear looks past the tail at .17 radians off centre, .39 for the long animal to keep the camera outside it. Two additional 512 × 180 [recoil](final/diplodocus-flinch-side-10-wide.png) and [walk](final/diplodocus-limp-side-10-wide.png) strips keep the whole tail at 10 m. The first prints use stock through fog. The revisions use the game's `farShapes` and the same night print, with path lamps clear of the action. This changes contrast as well as motion.

* `flinch` samples 0, .04, .08, .14, .20, .25, .30 and .40 seconds. Impact is at zero.
* `watch` samples 0, 16, 32, 46, 56, 64, 74 and 85 percent. The two gaits sample eighths starting at weak footfall.
* The coat sheets run sand, rust, moss, slate, ochre and ash down the page. Find the painted animal on the right by day, in the middle at 273 m plan half-height and on the right at 20 m by night. The day panels are native crops from 1280 × 800. The night pairs stand in the kit's lamp pools.

Run `node src/lookspage/answers/shots.ts test` to print the current kit sequentially into `/tmp/answers`. Use `final` in place of `test` to refresh the revised set. Optional filters include `flinch`, `watch`, `limp`, `coats` and `letters`. The first set preserves the earlier rigs and paper.
