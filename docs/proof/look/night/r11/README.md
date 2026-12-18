# Round eleven, the look lane: fewer marks

The aim: the frame alone tells a player what the night asks. Every frame comes from the built game on the three reference parks (compact, exposed, sprawling), at 960x540.

## 1. R126 (a): one lead

There is one white chevron over the next place to go. When that place is out of view, the same chevron sits at the screen's edge. When you are within 6 m (ONE_LEAD.atMetres), no chevron shows, because the place carries its own light.

Removed:

- the command bracket
- the hold pips
- the bolt glyph
- the visitor and rescue beams, and the live-relay crossbar in the air
- the lead mark that grew as you came near

The deck lamps are now white. Red is kept for what can hurt you.

Marks in the air per frame, at the door and at each errand (`node tools/look/errand-marks.ts <dir>`; the table is from `.audit/r11/air.py` over `__fpMarks`):

| | before | after |
|---|---|---|
| frames with 3 marks | 2 | 0 |
| frames with 2 marks | 12 | 0 |
| frames with 1 mark | 1 | 18 |
| frames with 0 marks (lead drawn large instead) | 3 | 0 |

Lights found by difference against a frame drawn without marks (mostly the kerb's cat's eyes) are unchanged, for example compact relay-near 36 to 35. The full lists are in `01-marks-before.txt` and `01-marks-after.txt`. The frames are `01-one-lead-before-left-after-right-*.jpg`.

## 2. R126 (d): the hold

- **The rules:** the rules already reach every relay box from 16 sides at 1.1 m on all three parks. The one exception is 5 sides of sprawling relay 1, which lie off the site.
- **The bug:** it was in the box's windows. `Math.ceil(share * 6)` lit all six windows at five sixths. Now it is `windowsLit`, which rounds down.
- **The bar:** the hold bar carries six ticks, so the bar and the windows count the same sixths (`02-hold-windows-agree-with-the-bar.jpg`).
- **Tests:**
  - `help.test.ts` "the hold at a relay, from every side": Hold E from 16 sides of every relay, at the hand's reach.
  - `relayHold.test.ts`: windowsLit.

## 3. Round nine on the screen (R121, R122)

- A taken rack looks empty from the door: STATION_ROOM.taken applies when `rackAt === 0`.
- Taking the first rifle is an act: the rifle comes up from below and is worked for 1.64 s, and `rifle.reload` plays with `station.refill`. No word appears on screen.
- The rounds in hand read after a partial rack.
- `level.firstRifle` leads manRoute.
- The map draws `level.supplied` in blue ink.

Frames: `03-*`.

## 4. R126 (f) and the map

- **Your death:** it holds the raptor in frame for about 1.2 s from the hit to the red, as `04-your-death-holds-the-killer-0.2s-steps.jpg` shows. That length is gameplay's WAKE.holdSeconds; I asked for 2.0.
- **The map:** it crosses out a done errand (an X through its ring, its number struck through) and draws an H in the goal's rings (`04-map-*`).

## 5. R126 (b) and (c), the cable and the sign

- **(b), a dead station:** E at a dead station turns the one lead to the relay that wakes it, until that relay is on. The map inks a dashed line between them. On exposed and sprawling the station stands near its relay, so the line is short and mostly lost in the ink round you (`05b-*`).
- **(c), what blocks a walk:** `node tools/look/blocks.ts`, with the numbers in BLOCKS. It stands a walker against every collider it can reach, every 1 m, and asks for a drawn face within 0.4 m of the collider at 0.3, 0.9 and 1.5 m.
  - Before gameplay's fixes, nothing was drawn at 1978 of 2657 stand points on compact, 2031 of 3152 on exposed and 2227 of 3291 on sprawling. The causes were the site edge, the lab and visitor center as whole cells, the bunker's cell walls and the open-gate boxes (`05c-blocks-nothing-drawn.txt`, `05c-stand-against-colliders-nothing-drawn.jpg`).
  - Gameplay took the check into `src/level/drawn.test.ts` and fitted the colliders.
  - On their ask, every pen's gate is now drawn at the fence step where its leaves collide (`gates.test.ts`).
- **The cable:** the relay's feed cable now lies slack and thinner, so it no longer reads as a rifle (`05d-relay-lead-lies-slack.jpg`, `cable.test.ts`).
- **The sign:** at night the Pip signpost keeps only its arrows. Its round face on one post read as a hatted figure (`05d-pip-*`).

## 6. The black meadow

Between lamps, wet lawn seen at a grazing angle now catches light in the grass's own colour. LAWN_SHEEN is in look.ts; the term is in the night branch of the lawn's tiles in `press.ts` and the model's `sheen` in `illumination.ts`. Near the eye nothing changes, because the pool at your feet is the eye's own light. The colour comes from the grass texture, not the mist, so the lawn does not read as the river's water. That came from a first try in the mist's own teal (`.audit/r11/sheen4.png`).

Near-black on the first-minute walk was measured with `node tools/look/door-minute.ts <dir>`. Its measure is the share of the whole frame under 35/255 at 320x180, and the black sky is part of that share by design. The ground band is rows 67 to 127 of 320x180, just below the horizon, run through the same threshold.

| park | walk near-black, before | after | ground band, before | after |
|---|---|---|---|---|
| compact | 77.3% | 71.1% | 60.8% | 49.3% |
| sprawling | 79.4% | 71.8% | 60.4% | 45.4% |
| exposed | 75.3% | 69.5% | 61.4% | 50.5% |

Frames: `06-black-meadow-before-left-after-right-*.jpg`.
