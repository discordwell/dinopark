# Look, round nineteen

Frames from dinopark-w4 (software WebGL). Every frame here is drawn with the game's clock stepped by hand
(`?headless=1`, `window.__dino.step(1/30)`, `tools/look/stepped.ts`), so what moves in them moves as it would at
30 frames a second on the game's clock, whatever the worker drew. A stranger at a real frame rate should still see
them move.

## Step 1: round eighteen on a built page

- `1-pull-away-no-rail-0.3-1.2-2.4-3.5s.jpg`: a pull held with E facing away from the lever, at 0.3, 1.2, 2.4 and
  3.5 s on the game's clock (`JOB.pullSeconds` 3). The fist holds the lever's handle and the amber glass fills
  along it through the pull. At 3.5 s the pull is done and the socket filled.
- `1-pull-facing-lever-0.3-1.2-2.4-3.5s.jpg`: the same pull from the state's own facing.
- `1-ground-arrow-compact-exposed-compact-home.jpg`: the lead lying on the ground at its new place, 5 to 8.5 m ahead
  and 0.9 m to the left of the walk (`LEAD_GROUND.aside`), clear of the lowered rifle: compact and exposed after the
  first pull, and compact on the way home.

**The red ribbed slab** across the bottom of rounds seventeen's and eighteen's pull frames was a guest rail
(`fence.light`, `rail:128:east:south` on compact). The rail is drawing only, with no collider. A job's lever stands in
a corner of a walk cell beyond the rail, so a player who walks up to pull it stands inside the rail: 0.1 m off its
line in the saved state. Its top, lit red by the lever's lantern, filled the bottom of the frame. It was the
drawing's fault, not the level's. Now no guest rail is drawn within a lever's reach (`PLAYER.relayReachMetres` of the
box's faces, as the rules measure it), so the lever stands in an opening of the rail. This removes 1 rail on compact,
3 on exposed and 3 on sprawling (`node .audit/r19/railcount.ts`, the round-seventeen pull states). Test:
`dressing.test.ts`, "a lever stands in an opening of the guest rail".

**The number beside the arrow on the held map** ("05", "17", "20", stranger M) was round fourteen's pen name: while
you stood within 2.5 cells of a pen's gate, the map wrote that gate's night number under you. Nothing on the map and
nothing in the night's jobs names a pen by number, and its digits stood among the errands' numbers. It is gone.

## Step 2: hurt

The owner, 2026-12-19: "yes you can take a hit yourself." His side reads it as two states and no bar. Hurt means
the next hit kills: it brings a man's scene, or ends the night with no man left. The screen now says so with no word
and no bar. The frame is rimmed in blood on all four edges, in the print's own pixels (`HURT_EDGE`, `hurt.ts`). It is
dark at the border, blood red inward, with a bright lip on the inside. It is deepest in the corners (41 of 180 rows)
and hangs four drips from the top. At the hit the lip is wet and bright. It dries over 1.2 s and then stays still
until the rules mend you.

It cannot be taken for the two other red signs. The haze of an animal that has seen you is soft, bright and on one
side, and it pulses. R139's strike mark is hard slashes on one side, and it blinks. The rim is on every side, has hard
edges and stays still (`hurt.test.ts`).

- `2-well-hurt-at-the-hit-hurt-3s-compact-dark-exposed-lit.jpg`: top row on compact's dark walk, bottom row on
  exposed's lamp-lit walk by the door. Each row shows well, then the hit's first frame, then hurt 3 s later.
- `2-the-hit-0.03-0.2-0.4-1.3s.jpg`: the lip drying after the hit.
- `2-sprawling-lamp-lit-hurt-then-mended.jpg`: hurt under a lamp, then mended. The rim goes at once when the rules'
  `hurt` is gone. That happens in a lit station at once, or after their quiet stretch.

Astra's art/stun is on main since ce92f213. While hurt, the hands and the rifle wear the kit's blood (`HURT_HELD.variant`,
its `hurtVariant`). For 0.38 s after the hit the held pieces flinch (the kit's `flinchHeld` on the group under the eye,
on the frame clock). A page opened on a hurt that is already old does not flinch.

- `2-flinch-well-then-0.02-0.08-0.12-0.17-0.23-0.30-0.40-3s.jpg`: exposed by the door, well, then the hit stepped at
  60 frames a second on the game's clock. The held pieces lift and turn by 0.08 to 0.12 s and are back by 0.40 s.
- `2-hurt-hands-at-a-pull-well-left-hurt-right.jpg`: the fist on a lever at 1.2 s, and the hands after the pull, well
  on the left and hurt on the right. The kit's red on the glove is loud in the night's light. It reads as blood, and
  it is brighter than the rim's lip. On the long walk, with the hands lowered, almost none of it is in the frame.

Staged: the rules' `BreachState.hurt` is lane/gameplay 424d5efe's and is not on main. `hurtOf`
(firstPersonView.ts) reads it by that shape. `tools/look/hurt-states.ts` writes it into a saved state, and the rules
on main carry it through their ticks untouched. The breath is the sound lane's.

## Step 6: what stranger M said that is still open

- **The lake run that stopped the player with no sign of being blocked** (p2-365). The water's collider is its whole
  cell, and nothing was drawn where it begins. A rail (`SITE_EDGE`'s `fence.light`) now stands on the bank, a hand's
  breadth off the water's edge, wherever open ground, a path that is not the walk, or forest meets the water. That is
  35 rails on compact, 36 on exposed and 40 on sprawling (`node .audit/r19/bank.ts`). A walk that ends at the water
  keeps its own guest rail. `6-lake-bank-rail-exposed-compact-0-and-1.5s-walking-into-it.jpg` shows each park 1.5 m
  from the edge, facing the water, then after 1.5 s of holding W. The rail stands across the way as you come. Once
  you are stopped it is under the eye and out of the frame, as at the site's edge. The bump and the slide are not
  mine: they belong to the sound lane and gameplay (asks filed).
- **The H panel that nothing explains.** The corner's door is no longer drawn before any job is pulled. It first
  appears large as the first pull fills its first socket, so the panel arrives with the thing it counts
  (`sockets.test.ts`). The map's door still shows where the shelter is from the start. M's two hollow squares that
  "never changed" are the jobs the door does not need. They stay, because Astra's door in the world draws them too
  (`src/assets/looks/brochure/jobs.ts`), and the corner, the map and the world door must agree.
- **The larger door inset covering the east of the island.** The map's door is now 1.4 of a job's shape wide (it was
  2.2). The corner's door, which shows large after each fill, is where a filling is seen.

## Step 3: the man's shot

- His face in the row now stays lit from the shot until he is down in Astra's scene. Before, it went dark at the
  shot, two seconds before he fell. `inScene` (hud.ts) reads `view.intercept` and actors' `saveArtOf` and `saveDown`.
  A man the art has no scene for goes dark as the rules spend him (`hud.test.ts`). In
  `3-save-ahead-face-lit-until-down-0.03-0.6-1.5-2.4-3.1-3.4s.jpg` (`saveAhead` from the right on exposed, staged
  with actors' `tools/actors/save-stage.ts` and stepped at 30 frames a second), the sixth face is lit through 3.1 s
  and dark and outlined at 3.4 s. On main the rules' scene ends at 3.25 s (`WITNESS`), which is 0.1 s before
  `saveAhead`'s down, so for that clip the face goes out at 3.25 s.
- Nothing of the player's own fires in his scene. The shake is only for a hit you take (`camera.hitSecondsAgo`). The
  hurt rim and the flinch come only from your own hurt. The hands stay at the ready.
- Not done: the shot's flash from his side (`saveFlash`). His instance lives in actors.ts. I asked actors for a
  `shots()` accessor (asks/actors.md), and the flash light it feeds is ready (`flashLight`, night.ts). Not done
  either: wiring to gameplay's `guardSaves`, which is not on main.
