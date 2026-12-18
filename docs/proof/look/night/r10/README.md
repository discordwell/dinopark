# Round ten: what the night asks, from the frame alone

Frames from the built page at 960x540 (`tools/look/walk.ts`), main 7f5a4b98 on the left, this branch on the right.
States: `tools/look/outside.ts` (each reference park just outside the door, map taken), then staged in `.audit/r10/bin`.

## 1. The lives you have (R116)

- `01-a-life-spent-main-left-after-right.jpg`, compact: a raptor 9 m off coming for you, the member's rolls set to die.
  Rows: the step in (1.8 s), the eye turned back (2.8 s), the map up (7.3 s).
  Main crosses Reyes the frame he steps in, and the row is gone when the map comes up.
  Now his face stays alive and outlined while the eye is on him, his name under the row, and he is crossed as the eye turns back (WITNESS.holdUntilSeconds).
  The count drops 5/6 to 4/6 with the cross. The row is also up whenever the map is up, so the lives can be looked at.
- `02-stations-main-left-after-right.jpg`, compact from 18 m: station 340 (power from the start) on top, station 316 (waits for relay 0) below.
  Main draws every station shut and dark after the door, because it lit a station only while someone waited in it, and R116 empties them all at the roll call.
  Now a station is lit by its power: the SECURITY sign, the rifle on the rack, its post lamp. One still waiting for its relay stays dark.

## 2. A death is seen, and the waking is placed (R80, R119)

- `03-the-tunnel-catch-main-left-after-right.jpg`, compact from the cut, standing still in the dome (caught at 5.1 s).
  Main cuts to red at the exit sign the frame you are caught, and you never see what caught you.
  Now the room is held as the last sight with the raptor lunging at the eye (WAKE.holdSeconds), then the red beat with its line, CAUGHT. BACK AT THE EXIT SIGN.
  The breach's own deaths already did this (death.ts); the catch now goes through the same beat.
- `04-map-errands-and-wake-main-left-after-right.jpg`, the map held up at the door, each park with the first two errands thrown and a lit station entered (compact, exposed, sprawling).
  The station where you would wake has its ring and a blue tick (`MapView.wake`); the route's station is ticked only while it is that station (it was ticked when its relay came on, the same tick for another meaning).
  Stations carry no numbers.

## 3. The numbers agree (R114)

- `04-...`: every errand (`MapMarker.board`) has a blot smaller than the route's leading one and its number written beside it in the same blue ink; a thrown one is a hollow ring with a tick. Main draws only the man's one relay, unnumbered.
  The numbers are the door's: `boardNumberOf` is the index in `doorRelaysOf`, which is the door lamp's bit (`strongpointDoor`), and the door's art writes `digit(i + 1)` under lamp i.
- `05-board-at-a-relay-thrown-main-left-after-right.jpg`, compact errand 1 with a second of its hold left: at 0.3 s held, 1.2 s (relay on), 2.2 s.
  Main shows nothing when the relay comes on. Now the board is up where the faces row is, its four lamps numbered 1 to 4 as on the door; lamp 1 turns white 0.7 s in, and the board goes after 3.5 s.
  The HUD draws no objective count on the night's screen; the view's own objective line and relay count (`hud.objective`, `relaysOn`, `relaysTotal`) now count the same errands, `doorRelaysOf` (dd610b73), so nothing a page or tool reads disagrees.
- Not yet right: on compact, station 340 stands beside errand 4, and on exposed station (9,13) beside errand 1, so the wake ring and the errand's number crowd each other at the whole map's size; they part inside the circle.

## 5. My own list from round nine

- `06-relay-mark-6-15-40m-main-left-after-right.jpg`, compact's lead relay from 6, 15 and 40 m, looking up 12 degrees.
  Main's bolt is a 3-pixel-square grey block at 15 m and breaks into shards at 40 m (the lead's 1.7 scale put its squares 1.7 pixels apart at a width of 2).
  Now the bolt is struck at the drawn size, whole at every distance, and never more than 2 pixels a square (MARK_GLYPHS.boltCellMax), so up close it no longer runs off the top.
  A column of dim red points runs down the beacon's mast from the diamond to the box (MARK_MAST), so the diamond 11 m up reads as the box's, not as floating.
  At 6 m the diamond itself is above the frame in both: that is the beacon's height, not the glyph.
- `07-lead-behind-you-main-left-after-right.jpg`: the lead relay 40 m behind you. Main shows one chevron at the right edge; now it is doubled while the lead is behind you, so a player who walked past the first relay is told plainly to turn.
- `08-exposed-first-leg-cable-collars-main-left-after-right.jpg`, exposed's first leg (route frames 3 and 6, the road's bend and the meadow).
  The cable's pale collars now return the eye's light as the kerb's cat's eyes do, so the lead's run across the meadow shows as a dotted line ahead out to 32 m. Nothing new is lit: the collars were there.
  The meadow away from a cable is still black.
- Measured (`tools/look/door-minute.ts`, near-black share of the first minute's walk, main 7f5a4b98 / this branch before the collars): sprawling 75.9 / 75.9 %, exposed 74.3 / 74.1 %, compact 80.0 / 79.9 %. The marks are a handful of pixels and do not move this number; the frames are the proof.

## The new strangers (C and D, build a44c42a8/0168bd22)

- `09-board-at-the-maps-first-take.jpg`, compact at the door, 1 s after E on the map. Stranger D: "the four-lamp board that explains the goal sits on the strongpoint's wall where I met it by chance at 17:50". The board now also shows as it stands for 3.5 s the moment the map is first taken (and where you wake on a loaded night), under the lives row, so the count is told at the door. Before: the lives row alone.
- Stranger C: the chevron at the edge "did not move when I turned 400 px, so for the next 8 min I took it for decoration". Behind you it was already doubled (07); now the inner one beats 1.5 times a second (LEAD_POINTER.behindHz) so the pair reads as live.
- Stranger D's "YOUR DETAIL 3/6 ALIVE" paused on the cut, then 5/6: not on this branch's head. Exposed from the cut, standing still (.audit/r10/cutx): no row until the claw's grab at 4 s, then 5/6 with the claw's man crossed, then the rest of the cull told 1.5 s apart (4/6, 3/6).
- Stranger C's and D's relay "box hidden, the mark disappears when you get close": on this head the mast's red points (06) run from the diamond to the box, and the box's own lamp shows red at 15 m.
- The red corner-bracket (the bunker's `command` light) and the white funnel (the searchlight): art's marks; asked in asks/art.md whether the bracket may print white on the night, as red is the errands' colour.
- The black meadow: the lawn is the brochure stock's material (press.ts), which the night's ink does not touch; a wet-lawn sheen of the mist bank is proposed to art in asks/art.md. Not fixed here.

## 6. The core lane's parks under the new rules

- `parks/<player>-r<round>-first-minute.jpg`: `playGame(1, player)` at the end of round 1 and of round 5, through `nightOf` and `atTheDoor`, the first minute's walk at 0, 20 and 40 s (`tools/look/door-minute.ts`). Each reads like the reference parks: the lamps, the relay's diamond and bolt, the board with as many lamps as the park's errands (2 to 5), the H.
- `parks/careful-r5-route.jpg`: route frames 0, 8, 16, 24 and 32 (`tools/look/route-frames.ts --every 20`): 35 frames, none with under 200 lit pixels.
- `parks/careful-r1-route-through-buildings.jpg`: on careful, optimiser round 1 and follower round 5 the walk out of the door runs into a drawn building and stops, and the route passes under a station's stairs. Told to core (nightOf stands a 2 by 2 building on one cell).
- Not done: blue ink for what the night supplied (`level.supplied`) waits on gameplay round nine reaching main.

## R123 (ruled 09:13Z): the turn of the view

- `10-r123-a-life-seen-for-two-seconds.jpg`, compact, a raptor staged on you outside the door, frames 0, 0.5, 1, 1.5 and 2 s after the member's hit, taken at 8c5e317b with the eye held to 1.55 s. The hit's window is now 2 s (LOOK.hitShowSeconds, was 1.6: the camera's hit, `view.intercept`, the hands sunk out of the way). The eye's hold itself is the actors lane's (witness.ts, WITNESS; their 5733f01b holds it to 2.0 s and gives it back by 2.45 s), so I took my WITNESS change back to keep one hand on it. His face stays living in the row while the eye is on him (REYES under the row) and is crossed as it turns back. The seconds of grace after it are gameplay's (COMPANION.sceneSeconds 2, busySeconds 4).

## The errands' numbers, uncrowded

- `11-errand-numbers-clear-of-the-rings.jpg`, compact and exposed, the map up 4 s at the door after two errands and a station (the same states as 04; before: 04's right column, where compact's 1 sat in the station's ring and exposed's 1, 2, 4 and 5 ran together). Each number now goes on the side of its blot (left, right, below, above, left first) that leaves it most room from the other blots, the rings and the numbers already written (`numberSpots` in mapFace.ts; test).

## 4. R122, as far as main allows

- `12-r122-one-guide-from-the-door-main-left-after-right.jpg`, exposed (top) and sprawling just outside the door, the map put away. Main draws the lead relay ahead at its ordinary size and a red chevron at the left edge pulling to another relay (the route's straight-line choice, errand 5 on exposed and 4 on sprawling): two guides from the first step. Now the man's route is the lead relay and the station it wakes (gameplay's `firstRifle` is that station: exposed (9,13), sprawling (6,14)), so the lead relay is the one large mark and nothing pulls elsewhere.
- Once the lead relay is on, the lead (the larger mark and the edge chevron) is that station for as long as you are unarmed (`hud.roundsMax === 0`), not until you stood at it: a player who stood at it dark still needs it (`lead.test.ts`).
- Not yet: a taken rack drawn empty from the door, and the rounds in hand after a partial rack, wait for gameplay's R121 (`racksTaken`, `stations[i].rounds`) on main.
- `13-chevron-along-the-walk.jpg`, compact, the lead relay just thrown, unarmed, turning round where you stand (every 60 degrees). Gameplay's hand play on the built page walked straight at the chevron toward the first rifle's station and stopped dead in the open for 30 s: the walk there bends. The chevron now aims at the next bend of the walk to its stop (the map's `via`, routeLeg's corners; `wayOn` in lead.ts, LEAD.bendCells), and a bend in the frame has the chevron over it at any distance, since it has no mark of its own (fourth frame: the V over the walk by the lamp post). The stop's own mark still draws larger as before.
