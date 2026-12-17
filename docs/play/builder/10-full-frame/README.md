# Round seven: a frame full of park

The builder's frames at 1440 x 900. Each pair is the same saved state and the same clicks (`.audit/drive/frames10.sh`). `-before` is round six's trunk build (598ecee) and `-after` is lane/builder 8bf6ecb. Round six's judge said the park was "a small stamp in an empty field": about 45% of the frame off the site and about 45% empty lawn, the guests like ants, and no people in the first frame.

| Frame | What it shows |
|---|---|
| 01-first-frame | The untouched seed on the way in. After: the island's coast and causeway (art/land), and keepers round the hall and lab. No guests yet. |
| 03-series-a-middle-mid | The view the game gives in the middle of Series A. After: framed on the park's outline, leaning toward the site's middle. Benches with belongings, flower beds, flags, parasols, kiosks, bins and Pip signs on the walk (art/crowd, art/left). Keepers walk the walk before opening. |
| 04-series-a-middle-far | Two wheel steps out. After: an island in the sea, not a square in a green field. |
| 05-series-a-middle-near | Three wheel steps in. |
| 06-day-two-mid | Day two running. After: twelve guest outfits, and cash on the console's bar. |
| 07-day-two-far, 08-day-two-near | The same day, out and in. |

## Shares of the frame

Measured with `node .audit/tools/share.ts <state> 1440 900 [zoomBy]`. The tool samples the frame and counts the ground under each sample. "Built" is ground with something built on it. "Park" is the convex outline of what is built. "Surround" is off the site. "Before" was measured on a copy of round six's code.

| State | Before: step, built, park, surround | After: step, built, park, surround |
|---|---|---|
| s-mid-t (Series A, middle) | 7, 10%, 15%, 40% | 5.65, 29%, 43%, 14% |
| s-day1 (day two) | 7, 10%, 16%, 40% | 5.75, 26%, 44%, 10% |
| s-seed-end | -, 6%, 15%, 16% | -, 12%, 29%, 9% |

The scripted players' parks at the end of Series A, park and surround (`src/game/builder/framing.test.ts` holds these bounds):

| Persona | Before | After |
|---|---|---|
| careful | 16% / 40% | 44% / 10% |
| thrillSeeker | 16% / 40% | 38% / 17% |
| followerLinear | 13% / 47% | 26% / 27% |
| twistAware | 11% / 64% | 50% / 21% |

Two steps out (frames 04 and 07), "surround" is now mostly the island's coast and the sea. That is the land art asked for, not empty field.

## How the view moves

The view frames the outline of what is built, plus the way in south of the hall, and fills it with the spare room leaning toward the site's middle. It glides over one second to the new frame after the first animal is picked, after each thing built (while the player has not moved the view), and at the start of each day. The player's own pan or zoom ends a glide at once.
