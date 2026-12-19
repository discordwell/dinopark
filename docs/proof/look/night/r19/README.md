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
