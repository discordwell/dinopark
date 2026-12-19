# Look, round eighteen

Frames from dinopark-w4 (software WebGL, load average 8 to 18 while they were taken). The far frames are drawn with no
time passing (`?headless=1`, `window.__dino.step(0)`), so no frame rate applies to them; step one's frames came from
`tools/look/live.ts` at 3 to 12 frames a second.

## Step 1

- `1-fist-holds-the-pull-0.3-1.5-2.7s.jpg`: a pull made facing away from the lever. At 0.3 s the fist holds the
  lever's handle, with the 3 s pull as amber glass filling along it (`JOB.pullSeconds`). At 1.5 and 2.7 s the pull is
  done and the socket is filled. The red slab under the player is the lever box, lit by its own lantern: the
  player stands over it. It was already in round seventeen's frames. It is not explained yet.
- `1-map-door-last-socket-ringed.jpg`: the shelter's door on the held map, 2.2 times larger, with each filled
  socket's shape and the last one ringed in red.
- `1-ground-lead-before-aside-under-rifle.jpg`: the lead lying on the ground straight ahead, as first drawn. The
  rifle, lowered for the long walk, lay over its shaft. It now lies 0.9 m to the walk's left
  (`LEAD_GROUND.aside`, `firePose.test.ts`). No frame of the new position yet.

## Step 2: a far animal that can be aimed at

`2-far-<park>-<lit|dark>-15-25-40m-still-unlit-flash.jpg`: a raptor stalking at you, 15, 25 and 40 m straight ahead
(rows), with the sight on its middle. The columns are:

1. `still`: before any shot.
2. `unlit`: the shot's first instant drawn as it was before this round (`window.__fpNoFlash`).
3. `flash`: the same instant with `MUZZLE_FLASH`.

Each image is a 480 x 300 crop of the 1280 x 800 frame around the sight. Make them with
`node tools/look/far.ts <dir>`, and measure them with `node tools/look/far-contrast.ts <dir>`. The contrast is the
median grey difference over the raptor's silhouette against the ground behind it. The silhouette comes from a
magenta draw, as actors' body-frames.ts finds it. Results at 8754671c:

| | 15 m unlit → flash | 25 m unlit → flash | 40 m unlit → flash | frame grey, still / flash |
|---|---|---|---|---|
| compact lit | 20.7 → 62.7 | 37.7 → 37.7 | 37.7 → 37.7 | 25-30 / 57-61 |
| compact dark | 24.1 → 59.9 | 35.3 → 35.3 | 33.0 → 33.0 | 26-31 / 54-57 |
| sprawling lit | 27.7 → 67.5 | 30.6 → 33.0 | 35.3 → 33.0 | 38-49 / 71-74 |
| sprawling dark | 21.7 → 58.9 | 30.6 → 35.3 | 35.3 → 35.3 | 25-30 / 55-59 |
| exposed lit | 17.0 → 53.2 | 19.3 → 80.5 | 35.3 → 38.3 | 26-32 / 63-68 |
| exposed dark | 22.0 → 53.6 | 30.6 → 33.4 | 38.6 → 38.6 | 27-32 / 57-61 |

- At 15 m the flash lifts the raptor from 17-28 to 53-68 grey off the ground on every stand. It lights the
  raptor as it lights everything else it reaches. Nothing lights raptors alone.
- At 25 m it helps on four stands and leaves two the same. Past 24 m the raptor is actors' far shape, which does
  not take the light; the flash lights the ground behind it. Actors offered a uniform for the far shape, and I
  accepted it in asks/actors.md.
- At 40 m the change is 3 grey or less. The raptor is past the 34 m far plane and is drawn against the horizon band at 33-39
  grey off it. It is three print pixels wide.
- The dark stays dark. Still frames are 25-32 mean grey, except sprawling's lamp-lit stand at 38-49. The flash
  lasts the muzzle's 0.08 s, and the first frame after a shot shows at least 0.6 of it.
- The sight's open middle is now 6 print pixels across (`SIGHT.gap` 3). At 25 m the ticks frame the raptor
  instead of covering it (`sight.test.ts`).

## Step 3: R139's mark

Drawn from `HudView.strikeTells` and tested in hud.test.ts. It is not wired yet: it waits for gameplay's `tell`
event on main.

## Step 4: art/night-far placed

`4-<park>-station-shelter-20-40-100-250m.jpg`: the top row is the station nearest the place where the map is
taken; the bottom row is the shelter. Each is seen from 20, 40, 100 and 250 m along the line from it toward the
map's place, at eye level. Make them with `node tools/look/station-far.ts <dir>`, headless, at 6f7e4590.

- The station is drawn out to 320 m (`MOVING_REACH`). Its lit walls carry its warm window past the fog, and
  compact's station still reads as a lit building at 250 m.
- The shelter's lit H panels read from 20 to 250 m.
- Exposed's frames are left out. On that park the line toward the map's place runs through other buildings, so
  the stands look at a kiosk and a pavilion, not the station.
