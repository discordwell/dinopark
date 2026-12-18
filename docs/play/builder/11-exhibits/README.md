# Round eight: every pen its animal's exhibit, a nearer view

The same seven frames as round seven (01, 03 to 08), at 1440x900. `-before` is trunk 515e2c7 (round
seven's work with trunk 86aa560); `-after` is lane/builder ea95ee6 (steps 1 to 5 of round eight with
main 53d344f). Taken with `.audit/drive/frames11.sh before|after first mid day`, from the same saved
states and the same pointer moves (the pointer resting on the Numbers heading).

| Frame | What it shows |
|---|---|
| 01-first-frame | The untouched seed: the way in, the visitor center and the lab |
| 03-series-a-middle-mid | Series A, three pens, the view as the game opens it |
| 04-series-a-middle-far | The same, two wheel notches out |
| 05-series-a-middle-near | The same, three notches in |
| 06-day-two-mid | The opening week's second day, the view as the console opens it |
| 07-day-two-far | The same, two notches out |
| 08-day-two-near | The same, back and three notches in |

## What changed

- **The ground** (Astra's art/ground, placed): meadow, shell, scrub and sandstone in place of one green;
  the island's own coast; ridges cut level where a walk crosses one.
- **The exhibits** (Astra's art/exhibits, placed): each pen is its animal's habitat (ponds, sand, rocks
  and trees by species and pen), its number on the gate sign and nothing painted on the grass; the
  buildings stand on paved courts joined to the walk; the occupied command center's dome is lit purple
  with one ring of light, and its reach shows only while one is placed or selected.
- **The Build menu**: each group has Astra's icon; "Walk and viewing" is "Viewing"; a part's name is
  whole with its price under it.
- **R98**: the main button is gold when it is the next thing to do. Shut, it shows the part it waits for
  as a small picture (the command center's dome in 03), and that palette row is lit.
- **Words the picture denied are gone**: "Dilophosaurus: unseen" is a crossed eye on the pen.
- **People**: three staff at the entrance in 01; keepers stay round the lab, never on the arch's pillar.
- **The view opens one zoom step nearer** than the fit of the park's outline; one wheel notch out
  (pointer at the window's middle, or the minus key) shows the whole outline again.

## Shares of the frame

Measured with `node .audit/tools/share.ts <state> 1440 900 <by>` (by 0 is the old opening, the fit;
by -1 is the new one). "Park" is the convex hull of what is built, "surround" the land off the site.

| State (frame) | Before | After |
|---|---|---|
| s-mid-t (03) | park 43%, built 29%, off the site 14%, lawn 43% | park 82%, built 56%, off the site 4%, lawn 13% |
| s-day1 (06) | park 44%, built 26%, off the site 10%, lawn 46% | park 81%, built 52%, off the site 1%, lawn 18% |

Frame 01 is framed on the way in (PLAN_LOOK.firstFrame, Astra's arrival photograph) and did not change.

## Words on screen

`.audit/drive/words8.sh` (visible words, pointer resting): seed 22 -> 22; Series A middle 36 -> 30;
built 35 -> 31; first operations day 17 -> 17; day two 33 -> 28; a loose animal 52 -> 52.

## Still wrong in these frames

- In 03 the nearer view puts pen 01's gate sign under the top bar; one notch out shows it.
- In 06 the day's takings tag reads "$41,589 of the day's takings", a unit unlike every other figure
  (economy's, asks/economy.md 03:10Z).
- 05 and 08 are now very close (three notches in from a nearer opening): the near view is one fence side.
