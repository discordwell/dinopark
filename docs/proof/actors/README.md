# The night's actors, from a real night

Frames from the built game in a browser (`tools/look/walk.ts`, real keys and mouse, 960 × 540, the
320 × 180 print scaled up), beside Astra's photograph of the same thing
(`docs/art/looks/brochure/night-life/`, scaled ×3 with hard pixels). The packet is
`docs/art/looks/brochure.md`, "### Night life".

## Step 1: eyes and animals (lane/actors 9a4fe43)

The night is lane/look's round-eight seed-2 careful park (`r8-p-c14`, four of the detail with you),
walked from there: turn left 69°, walk 12 s toward the pen with the raptors, then turn right 45° to
face the three dilophosaurs that warned you, and stand.

| Frame | What a stranger sees | Packet photograph |
|---|---|---|
| [01-warning-game](01-warning-game.png), [beside](01-warning-beside-packet.png) | Three raptors on the left with pale mint pairs (their sight clock runs), and down the walk under the gantry a dilophosaurus pair red in the flare's light. | `dilophosaurus-after-16` |
| [02-strike-game](02-strike-game.png), [beside](02-strike-beside-packet.png) | A dilophosaurus in the air at you, crests and frill up, mouth open, the raptors behind it flushed red with their frills spread. | `dilophosaurus-after-7` |
| [03-hit-before-stagehit-game](03-hit-before-stagehit-game.png) | A member steps between, facing you, the jaws over his cap. | `detail-after-2` |

Where the game falls short of the photograph:

- The held rifle and flare cover the bottom middle of every frame. An animal charging you stands
  behind the rifle from about 6 m. The packet's photographs carry no hands.
- The held flare reddens every eye within its reach (the kit's rule). So with the flare out, the
  warning's amber reads as red, and only mint against red tells looking from warning.
- At the hit, the tick the leaper lands it is dead at 1.2 m, drawn standing in its `death` clip, and
  the eye is inside its head for a frame (`.audit` frame 014). Step 3's `stageHit` fixes this.
- The member who steps in faces you with his back to the animal (03). The photograph's guard turns
  from you into the leap. That is also step 3.

## Step 2: the bite

Two real openings, each from its park's IPO card. Click "Ring the bell", turn round, sprint the
tunnel, hold E at the door, then let the game turn the view.

- **Seed 1, thrill park.** Tyrannosaurus takes a gallimimus. Frames:
  [04, the bite](04-bite-seed1-tyrannosaurus-game.png) ([beside `bite-after-1`](04-bite-beside-packet.png)),
  [05, the lift](05-bite-seed1-lift-game.png) ([beside `bite-after-2`](05-lift-beside-packet.png)),
  [06, the look](06-bite-seed1-looks-up-game.png) ([beside `bite-after-4`](06-look-beside-packet.png)).
- **Seed 2, careful park.** Velociraptor takes a compy, on the nearer 5.6 m mark. Frames:
  [07, the lunge](07-bite-seed2-velociraptor-lunge-game.png),
  [08, the bite](08-bite-seed2-velociraptor-game.png),
  [09, the look](09-bite-seed2-looks-up-game.png).

Both pairs are at scale 1, staged by `stageBite` on the fixed mark under the one lamp post. The view
turns onto them as the jaws close. The tyrant lifts the runner, drops it, and turns its head to you
with a level pale pair before it eats.

Where the game falls short of the photograph:

- The game's park is lit around the mark: the path bricks, the green verge, the far fog band. The
  stranger can read the place. The photograph's ground is a black plate with one pool on it, so its
  animals stand out harder.
- On seed 2 the compy is 5 or 6 print pixels long in the raptor's jaws. It reads as "something
  small" rather than as a compy. The lamp's glass is above the frame, so only its banner shows.
- "PRESS E TO PICK UP THE MAP" is printed under the look from the start of the map beat. The
  photograph has no words.

## Step 3: the detail

The same night as step 1, played on from there. The third of the dilophosaurs' blows is lethal.

- [10, the hit](10-hit-game.png) ([beside `detail-after-2`](10-hit-beside-packet.png)). The guard
  has stepped 3.5 m out in front of you. He has turned his back on you and taken the leaper on the
  shoulder (`stageHit`, with the attacker the view names in `FirstPersonView.intercept`). The row
  over the six faces reads YOUR DETAIL 3/6 ALIVE: three crosses (dead and culled), no .45 fade.
- [11, a second later](11-after-hit-game.png) ([beside `detail-after-5`](11-after-beside-packet.png)).
  The fallen guard has gone. The rules keep neither where he fell nor which way he lay, so once the
  1.6 s hit window ends the view has nothing to draw him from. Gameplay has been asked for those
  fields (`asks/gameplay.md`). Until they land, only the first break's step-in stays on the ground
  (R77's `fallOn`).

Also found playing: a leaper that a member shoots lands dead 1.2 m from you, facing you, and for
that tick the eye was inside its head.
A dead animal facing you is now drawn back from the lens by `approachFace`, as one that warns you
is. There is a regression test in `src/game/fp/actors.test.ts`.

## Step 4: the first frame and the claw

Seed 1, thrill park, from the IPO card.

- [12, the first frame](12-first-frame-game.png) ([beside `dome-after-0`](12-first-frame-beside-packet.png)).
  The dome's monitor charts this level's pens (`breachChart`): the escaped ones are red, the arrow
  breaks out through the headline's pen, and BREACH shows on the right. The guard faces you with a
  hand up (`stageGrab`, `panic`).
- [13, the claw](13-claw-game.png) and [14, the grab](14-grab-game.png)
  ([beside `dome-after-3`](14-grab-beside-packet.png)). The three hooks close round his uniform at
  half sweep and lift him with the wrist.

Where the game falls short: at the grab the faces row already shows three crosses, because the
culled count as lost as well as the man in the claw. So the first loss a stranger sees reads as three.

## Step 5: what the animals left

Seed 2, thrill park (`r8-p-t13`), walking 90 m west to the triceratops pen's north side bay.
`spoorStills` (src/game/fp/actors.ts) appends the kit's `spoorPieces` to the breach stills once per
loose or headline pen. It uses the first broken side bay (never the gate's edge) whose disc is clear of
everything standing in the stills and of the discs already taken. A triceratops' pushed-out grille
takes that bay's place, so the bay's wreck goes.

- [15, from 15 m](15-spoor-near-game.png). The two halves of the grille stand bent outward over the walk.
- [16, at 8 m](16-spoor-grille-game.png) ([beside `tracks-after-2`](16-spoor-beside-packet.png)). The
  same grille, closer, under the hand lamp.

Where the game falls short: the heavy tracks in front of the grille are flat and lie beyond the hand
lamp's pool, so at night you read the grille but not the prints. In seed 2's careful park the
stegosaurus' spikes and plate lie on the far side of its exhibit, and from the near side its pieces
hide them. The dilophosaurus has no spoor in the kit, so its pen leaves none.

## R108: the detail is not drawn following you

The owner's ruling R108: nobody of the detail is drawn following you. A member is seen waiting at a
station, taking a hit for you, or where he fell. Rule 139 now keeps the party empty, and the view draws
none (round two removed the screen's `followsYou` filter).

- [17, behind you](17-r108-behind-you-game.png). Seed 2, careful park, four members on your trail at
  1.8 to 10.2 m. You turn round and see the trees and no one.

## Round two: how much animal a player sees

Measured on the three reference parks (public/test/parks/), skilled and first-timer scripted nights,
on the print itself: `tools/actors/seen.ts --every 5 --states dir` keeps the state every 5 s of each
night, and `tools/actors/seen-frames.ts out dir` draws each one three times (as it is, without eyes,
without animals) and counts the print pixels that differ. An animal counts at 12 or more of the
320 x 180 print's pixels. Share of samples with an animal or a pair of eyes, and the longest stretch
with neither:

| Night | Before | After | Longest neither, before | After |
|---|---:|---:|---:|---:|
| compact, first-timer | 11% | 27% | 210 s | 150 s |
| compact, skilled | 8% | 31% | 265 s | 170 s |
| sprawling, first-timer | 11% | 22% | 220 s | 220 s |
| sprawling, skilled | 6% | 21% | 215 s | 185 s |
| exposed, first-timer | 19% | 25% | 145 s | 125 s |
| exposed, skilled | 5% | 18% | 165 s | 165 s |

What limited it (`tools/actors/seen.ts`, by the view, every second): in the seconds nothing was seen,
the nearest animal stood past the night eye's 34 m far plane in 54 to 76% and within it but behind or
beside you in 19 to 33%. The renderer now draws an animal from 24 to 110 m as a flat dark shape
against the fog's lit band, scaled about the eye onto its own line of sight (FAR_SHAPES, `farShapes`
in src/game/fp/actors.ts); in a lit pool within the far plane it keeps its own colours (R102). The
rest is the rules' (asked of gameplay with these numbers, R113).

- [21, a shape in the fog](21-far-shape-in-the-fog-game.png). Compact park, skilled night, 40 s: a
  stegosaurus past the far plane against the band.
- [22, dilophosaurs](22-far-shapes-dilophosaurs-game.png). The same night at 360 s: four shapes past
  the walk.

## Round two: the man who took the hit stays, and is seen

- [18, he stays](18-fallen-stays-game.png). Sprawling park, first-timer night: a member who died
  taking a hit lies where `Hit.fell` put him, here 20 and 27 s after their hits; you walk back past them.
- For the hit's window the drawn eye turns to the member falling (src/game/fp/witness.ts), since the
  hit lands toward what struck, often behind you. Sprawling park, first-timer night under rule 139, the
  headline striking from behind while you face the strongpoint:
  [25, before](25-hit-before-facing-the-strongpoint-game.png),
  [26, 0.3 s: turned to him stepping in](26-hit-turned-to-him-stepping-in-game.png),
  [27, 0.7 s: he falls](27-hit-he-falls-game.png),
  [28, 2.2 s: the eye given back, YOUR DETAIL 4/6 ALIVE](28-hit-the-eye-given-back-game.png). The
  hands are out of the frame while it plays.

## Round two: the staged moments are seen

The hands sink out of the frame (HANDS.stagedDrop) while the grab and the bite play and while a member
takes a hit; the map's words wait until the drawn look-up is over (BITE_STAGE.lookEndsAfterSeconds).

- [19, compact](19-bite-compact-dilophosaurus-compy-hands-out-game.png) and
  [20, exposed](20-bite-exposed-tyrannosaurus-hands-out-game.png): the bite at contact with nothing in
  the hands' place (the compact frame is from a trial with the mark at 4.4 m, put back to 5.6 m since
  the head left the frame at the look-up).
- [23](23-held-e-through-the-door-the-bite-plays-game.png) and [24](24-held-e-the-lunge-game.png):
  E held from the door on the built page (compact park): the game turns the view, the lunge and the
  bite play, and the map is not taken until E is let go (R100). The compy lies in the middle of the
  frame after the bite.

## Round three, step 1: a life is spent in front of you (R123)

Frames from the built page with `node tools/actors/scene-frames.ts <state> --fps 8` (on dinopark-w3):
the game clock runs in steps of 1/8 s with one draw per step, as a laptop without a GPU draws, and every
draw is photographed. The states are the rules' own nights (`.audit/r3/hits.ts`, the scripted players on
the reference parks), taken 1 to 3 s before a member's hit; the player stands still.

What was wrong on main: the eye's turn was keyed to the last hit, and the rules land hits in bursts
(6 of 28 member hits came 0.03 to 0.27 s after the one before). Each later hit restarted the turn, and
one a member lived ended it, so each man was on screen for one frame (strangers C and D). The scene is
now the first lethal hit whose scene still runs (`sceneOf`, firstPersonView.ts), on the rules' clock:
the eye turns to his face in 0.35 s, holds to 2.0 s while his fall plays across it with the leaper on his
shoulder (WITNESS.fall), and gives your aim back by 2.45 s. At 8 frames a second that is 16 draws on him.

- Sprawling, first-timer, 223.4 s (three hits in 0.4 s, one lived):
  [29, turning: the leaper in the air](29-r123-8fps-turning-the-leaper-in-the-air-game.png),
  [30, he steps in](30-r123-8fps-he-steps-in-game.png),
  [31, the raptor on him](31-r123-8fps-the-raptor-on-him-game.png),
  [32, down](32-r123-8fps-down-game.png),
  [33, the eye given back](33-r123-8fps-eye-given-back-game.png), and
  [38, every draw at 8 fps from 222.9 to 225.8 s](38-r123-8fps-every-draw-sheet.jpg).
  At 30 fps the same: [37](37-r123-30fps-the-raptor-on-him-game.png).
- Sprawling, screen player, 732 s, the headline from behind you (154 degrees off where you look). On
  main it was sent away the tick he stopped it and he fell to nothing; for his scene it now stands where
  the rules left it, over him: [34](34-r123-8fps-behind-you-the-headline-over-him-game.png),
  [35](35-r123-8fps-behind-you-he-goes-down-game.png),
  [39, every draw](39-r123-8fps-behind-you-every-draw-sheet.jpg).
- Compact, first-timer, 380 s, holding E, a triceratops that struck from 0.66 m: on main its flank
  filled the frame; the eye is now drawn back from him until it fits ([36](36-r123-8fps-holding-e-triceratops-hides-him-game.png)).
  He is still hidden behind it: the rules drop him 3.5 m toward what struck, beyond an animal that
  stands nearer. That is asked of gameplay (asks/gameplay.md 09:40Z), with the animal kept alive on him.

## Round three, step 2: the pack seen coming (measured; the rest is the rules')

`node tools/actors/seen.ts --players screen,firstTimer --strikes` plays the three reference parks and,
for each of the 29 strikes the rules land (on you or a member), looks back 10 s every 0.1 s at the
striker: its body drawable in the frame (lit, or a far shape), its eyes on the print, in the frame at all,
and its body had the eye been turned to it. Result: the striker's body is in the frame under 2 s before
26 of 29 strikes (median 0.3 s), body or eyes under 2 s before 19 (median 1.1 s), in the frame at all
under 2 s before 18 (median 1.1 s). None struck with nothing on the print at all in the 10 s.

Why: fodder runs from 25 m to 12 m in about 2 s through the dark, holds 8 to 13 m off for 2 to 5 s
(18 of 22), and 14 of 22 are still outside the frame 2 s before the leap, 60 to 150 degrees off where the
player looks; all 7 headline strikes come from behind. Turned to at the hiss, the holding pack reads:
[41](41-pack-at-12m-turned-to-at-the-hiss-game.png) (sprawling, screen player, 912 s, the pack 12 m
off, turned 123 degrees) and [42](42-pack-under-the-deck-turned-to-game.png) (sprawling, first-timer,
220 s, under the deck's red lamps). I tried a pale outline on any animal whose eyes are on you
(HUNTER_EDGE); on the print it changed nothing a player sees ([40](40-pack-at-12m-turned-to-reads-without-outline-left-with-right.jpg),
without left, with right), so it is reverted. Where the pack stands and comes from is asked of
gameplay with these numbers (asks/gameplay.md 09:52Z).

## Round three, step 3: something with teeth in the first minutes

The tunnel catch is drawn on main: the death beat turns the eye to the raptor lunging up the tunnel
([43](43-tunnel-catch-the-raptor-seen-8fps-game.png), three draws at 8 fps: the empty tunnel, then the
raptor on you). Strangers C and D played a44c42a8, before it. R113(a)'s first animal, probed with the
screen player (`.audit/r3/sentry.ts`): on exposed dilophosaurs 24 m off at +105 s are far shapes with
green eyes; on compact the compys come at +88 s behind a kiosk wall and the raptors wake at +108 s from
the side; on sprawling compys 30 m off and raptors at +80 s from behind. Where it stands is the rules'
(R125, asked of gameplay); nothing of mine changes it yet.

## Round three, step 5: the big ones you ought to avoid

`node tools/actors/scene-frames.ts r3-pre-compact-screen-11756.json --fps 8 --seconds 0.5 --at 462,340.3,-40.5`:
compact, the triceratops resting 15 m off, side on to you. A large plant-eater standing, walking or
warning within 30 m turns its neck and head to you (WATCH in look.ts, `watchYou` in actors.ts), fading
in over its last 8 m: [44](44-large-one-watches-you-left-without-right-with.jpg), without on the left
(its profile, horns to the side), with on the right (frill and horns square to you). Charging, striking
or down it keeps its own heading. A step toward you inside its distance is the rules' (asked of gameplay).

## Round four, step 1: nothing alive stands like a statue

Stranger F: "The raptors I could see stood still like statues, and I walked into one's head" ([079](../../play/breach-f/079.jpg)).
At night a raptor, dilophosaur or compy that stands, eats or warns now looks round in quick turns of the head,
shifts its weight and flicks its tail; warning, it cocks its head at you, breathes hard and feints at you every
2.3 s (LIFE in look.ts, `life` in motion.ts, in runners.ts and herbivores.ts). A large one does the same,
slower and smaller. Each animal has its own beat (seeded by its key), so a pack warned on one clock does not
move as one. A pack standing in its idle clip turns its bodies to you when you come within 10 m: the first at
once, each other 0.55 s after the one before (NOTICE, `noticeYou` in actors.ts). The eye is never inside an
animal: until the rules give it room (asked of gameplay), the drawn animal is moved straight away from the eye
until the eye is outside its box widened by 0.45 m (BODY_ROOM, `giveGround`, with its regression test).

Measured on the print with `node tools/actors/alive.ts frames <out> .audit/r4/alive-pick4`: four states of the
scripted nights (`alive.ts find`) with a pack 13 m off and the player turned to it, ten seconds at 8 fps with the
player still; of the draws in which nothing moved in the rules, the share in which at least 5% of the animals'
print pixels changed from the draw before: 46% before, 66% after (feeding 39% -> 75%, 83% -> 95%, 16% -> 40%;
the warning pack 48% -> 50%, whose ten seconds end in its leap). In the clip itself (src/assets/looks/brochure/life.test.ts)
a raptor's head went 4 to 10 cm in ten seconds and now goes 18 to 24 cm; its tail 33 to 37 cm, now 72 to 92 cm.

- [49, a feeding pack at 13 m every half second](49-life-feeding-raptor-13m-every-half-second-top-before-bottom-after.jpg),
  top before, bottom after. At 13 m a raptor is about 20 print pixels long, so the change is a few pixels.

## Round four, step 2: the leap of R125 read

On main the crouch sank the raptor's head from 1.2 m to 0.85 m in its first half, under the rifle at 8 m. Now
the crouch begins in the warning: reared up, jaws wide, head 1.9 m, eyes on you, for its first 0.45 s, and coils
only in the last 0.35 s; a raptor's leap tops out at 2.4 m instead of 1.95 m (LEAP_READ). Frames from the
built page at 8 fps, sprawling, screen player, 178.8 s, half a second before the crouch, the player turned to the
pack as R125 will bring it (`seen.ts --strikes --strike-states` keeps those states):

- [45, the crouch](45-r125-crouch-8fps-left-before-right-reared-above-the-rifle.jpg): left main, behind the barrel; right reared over the sight.
- [46, the leap's top](46-r125-leap-top-8fps-left-before-right-higher.jpg): the whole animal above the rifle.
- [47, every draw](47-r125-8fps-every-draw-crouch-leap-he-steps-in-sheet.jpg): six draws reared, the coil, two in the air, then he steps in.

Measured by the rules with `node tools/actors/seen.ts --players screen,firstTimer --strikes` on main's rules
(19 pack strikes with a crouch): the crouch was clear in the frame 1.6 s of 42.8 s, under the hands 3.9 s, eyes
listed the whole time; any of the crouch clear in the frame before 5 of 19; a leap from 8 m at 16 m/s is 0.5 s,
3 or 4 draws at 8 fps; 7 of 19 leaps had a draw in the frame. Where the pack stands is gameplay's R125 step,
not on main yet; the leap's length and the crouch's are asked of gameplay.

## Round four, step 3: the striker alive on the man (R123)

Round nine keeps the raptor that struck on him, feeding, for the scene and four seconds more. A raptor or
dilophosaur eating within 2.2 m of a fallen member now mantles over him: wings and crest out in its warning's
colours, tail up (MANTLE).

- [48, compact, screen player, 622 s](48-r123-busy-raptor-mantles-over-him-left-before-right-after.jpg): left
  before, right after: the red wings over the man in front of the relay.

Where it falls short: when the man fell behind you, the eye gives your aim back where you were looking at 2.45 s,
so for the four busy seconds the one target is behind you (compact, screen, 612 s). Asked of gameplay: turn the
player's own yaw to the scene at the hit.

## Round four, step 4: large animals at distance (tried, taken back)

`node tools/actors/edge.ts <out> .audit/r4/edge-states`: 27 states, a large animal of the scripted nights with
the player stood 16, 22 and 28 m off facing it, drawn as it is, without the animals, and flat magenta (its whole
silhouette); the share of its outline's print pixels that differ from what lies behind them. Main: 65% (16 m
56%, 22 m 70%, 28 m 78%). With a rim of the fog band's colour on every far shape and large ones drawn as shapes
from 15 m in the dark: 62% (55%, 64%, 71%). The rim blends into the band the black shape stood against, and at
16 m the shape lost the lit neck its own colours had, so both are taken back.

- [50](50-large-at-22-and-16m-left-main-right-rim-taken-back.jpg): left main, right the rim (taken back).

## Round five, step 1: a hit shows

`node tools/actors/seen.ts --players screen,firstTimer --shots` (the rules view, the crude HANDS box, no other
occlusion):

| rules | shots | hits | body on the print as it lands | any reaction drawn | kills | fall on the print | stays 1 s+ | median m |
|---|---|---|---|---|---|---|---|---|
| main 5c7a2638 | 188 | 116 | 35 | 33 | 54 | 23 | 7 | 7.8 |
| after R125 | 200 | 127 | 39 | 21 (39 with a flinch on every hit) | 54 | 21 | 3 | 6.6 |

Before this round a hit that did not kill drew nothing, and a kill snapped flat in one frame (the rules hold a
dead actor's timer at 0, which the runners' clip reads as "lying"). Now (HIT_READ) every hit animal flashes red,
a live one staggers back 0.4 m, and a kill falls over 0.9 s, thrown 1.2 m along the shot.

`node tools/actors/shot-frames.ts <out> <states> --fps 4|30 --seconds 2 --shots`, 12 screen-player hits drawn on
the built page: the flash covers at least 0.9 of the animal's pixels in the first three frames in 8 of 12 (main 2,
by chance). At 4 fps the frame at 0.25 s shows almost none of the animal in either build: the rifle's fire pose
(look's pose.ts) stands over the line of the shot for 0.3 s, so the flash runs until the first frame after it.
At 30 fps (kill 17981): hidden by the rifle 0.03–0.30 s, red 0.33–0.47 s, falling 0.5–1.2 s. Hit 6191: red
0.03–0.47 s, stagger 0.5–0.8 s, back on its feet at 0.83 s.

- [51](51-kill-at-8m-4fps-top-main-bottom-round-five.jpg): a kill at 8 m at 4 fps, main above, this round below.
- [52](52-hit-it-lives-30fps-before-0.1-0.33-0.4-0.57-0.67-0.83-1.0s.jpg): a hit it lives through, 30 fps.
- [53](53-kill-30fps-before-0.17-0.33-0.43-0.53-0.67-0.83-1.0s.jpg): a kill, 30 fps.

## Round five, step 2: the man who takes the hit

`node tools/actors/seen.ts --players screen,firstTimer --members`: his body is on the print during his scene in
20 of 25 member hits on main (80%) and 19 of 23 after R125 (83%). The view now turns the aim to his face once, on
the scene's first frame (createWitness, yaw and pitch), and gives it back facing him. A player who does not turn
after the scene, R125 rules: with the aim given back where it was he is seen 31.6 s and the striker 36.0 s (seen
at all after 9 hits); with the aim turned to him, 39.7 s and 15.0 s (after 11 hits). The striker loses time
because it stands low under the HANDS box. That is not checked on the print. A member's death now settles into
the morning's fallen pieces (variants 12–17, the dropped rifle).

## Round five, step 3: the killer seen coming (R125)

`node tools/actors/seen.ts --players screen,firstTimer --strikes`: the killer's body on the print in the 5 s
before each death of the screen player and the first-timer.

| rules | deaths | none | under 2 s | 2 s+ | median body | median body or eyes |
|---|---|---|---|---|---|---|
| main before R125 | 13 | 4 | 10 | 3 | 0.2 s | 0.3 s |
| after R125 | 5 | 0 | 2 | 3 | 2.3 s | 3.3 s (all 5 at 2 s+) |

Every strike, not only deaths: main 38 strikes, body under 2 s in 28 (74%), median 0.3 s; R125 28 strikes, under
2 s in 15 (54%), median 1.5 s. The crouch is clear in the frame in 16 of 19 pack strikes (main 19 of 32), and the
leap is drawn over a median of 6 draws (main 4). The rules view counts no occlusion: in compact, first-timer,
413.2 s, the relay box hid the killer on the print.

Ticks are 30 Hz, so "full speed" frames are 30 fps.

- [54](54-killer-coming-30fps-every-0.27s-stand-crouch-leap-death.jpg): compact, first-timer, 411.5–413.5 s, at
  30 fps, every eighth frame then the last ones: the pack stands with lit eyes, one crouches, leaps, the death.
- [55](55-killer-coming-4fps-stand-crouch-leap-death.jpg): the same at 4 fps.
- [56](56-death-beat-raptor-over-fallen-guard.png): the death beat: the raptor over a fallen guard, the blood
  mark and his dropped rifle.

## Round five, steps 4 to 6

- A waiting pack stands three ways by place (STANCE: as drawn, low, tall), set once per animal from its place's
  hash and id. The lit eyes are kept.
- The teal man in the ferns (s-009) is a prop: the unlit walk lamp with its CALDERA RESERVE banner (prop.lamp,
  clip 'dead'). Its teal post, gold band and board stand among the verge's ferns by the start. The only person
  near the start is keeper:6, drawn lying by a carcass.
- A loose pen's tracks now carry the keeper's lamp (spoorLamp). The heap of dead raptors at the player's feet was
  not remeasured this round (round four: 2 or more within 3 m in 6% of samples).

## Round six, step 1: every figure on screen is one the rules put there

Stranger J's four figures (docs/play/breach-j, finding 18):

| J saw | what drew it | verdict |
|---|---|---|
| a figure with a flat red square for a head by relay 2's box as he died (`c16`) | a member living a hit (r84), glued 1.4 m in front of the eye whichever way you looked, under the 'hit' event's fx.blood, a flat red square at `ahead(memberAhead, shotHeight)` | fault (mine, the r84 staging): he now stands toward what struck him and faces it; the blood square is asked of look |
| a teal figure with a red light at chest height on sprawling's boardwalk, gone 2.5 s later (`s13`) | not reproduced on the six-round parks; J's build has the unlit banner lamp and exhibit signs there, and the same lived-member-and-blood pattern | scenery or the fault above; both are mended or asked |
| a dark standing shape in compact's station window | the lit station is variant 18 (stocked, nobody on watch) | scenery (its dressing against the frosted pane; asked of look) |
| a blurred man-shape behind a crate by relay 2 (frame 255) | not identified | open |

`node tools/actors/figures.ts --parks compact,exposed,sprawling --players screen,firstTimer --lose` plays each night
and prints every standing member figure and every fault: one drawn and then gone while the next eye still has him
on the print, or a body drawn of a member the rules still have with you.

| build | gone in view | ticks a living member lay drawn dead |
|---|---|---|
| main d5647aa1 (`--rules`) | 9 (every lived hit) | 32,411 (compact 5,403, exposed 7,204, sprawling 7,204 + 7,200) |
| lane/actors f7c450ae | 0 | 0 |

`src/game/fp/figures.ts` keeps a member who lives a hit where he was first drawn, and does not take him away
while he is on the print. The view now reads only tonight's hits (`tonight()`), so a night begun again draws
nobody who fell in the night lost.

## Round six, step 2: a hit is seen on the animal at once

`node tools/actors/shot-stage.ts <state> <dir> --metres 10,20,30` stands an armed player with a clear line to a
raptor; `node tools/actors/shot-frames.ts .audit/r6/shot-after2 <dirs> --fps 4 --seconds 1 --shots` fires and
counts the animal's print pixels, and of them the flash's own colour (HIT_READ.colour, now white: the flare in
hand already lit every animal red). Body/flash pixels, 12 hits on sprawling (120 s) and compact (200 s):

| m | 0.25 s | 0.50 s | 0.75 s | 1.00 s |
|---|---|---|---|---|
| 10 | 128–212 of 141–236 | 26–169 | 32–187 | 0–2 (gone) |
| 20 | 30–50 of 55–84 | 28–43 | 24–49 | 0–2 |
| 30 | 15–19 of 40–49 | 11–17 | 11–19 | 2 |

The flash is in the first frame after the shot and in the next two (0.55 s from the shot at any frame rate) in
11 of 12; the 12th (sprawling a19 at 30 m) is behind cover, 0 pixels before and after. The flinch (the kit's
stunned clip, knocked back up to 0.4 m) runs 0.55 s. A raptor coming on at 10 m had moved 2.4 m from the
round's blood by the next drawn frame, and the flash went to nobody: the match now looks at where each animal
stood in the frame before as well (regression test in actors.test.ts).

- [r6/57](r6/57-hit-4fps-10-20-30m-before-0.25-0.5-0.75-1.0s.jpg): a hit at 10, 20, 30 m at 4 fps.

## Round six, step 3: a feeder does not read as a raptor at forty metres

On the print a compy at 15 m is the size of a raptor at 40 m (about 4 print rows; NIGHT_PRINT 52 degrees over 180
rows), and its eyes stand at about the same height in the frame; past 34 m a compy is not drawn at all, so J's
"feeders at 40 m" were nearer. Before this round a compy showed eyes only when the rules marked it, and then in a
raptor's amber; feeding, it showed none, like a feeding raptor (`node tools/actors/feed-probe.ts .audit/r6/feed3-cmp-200/shot-compy-10m-6000-a6-1.json`, compact
200 s: compies 'eat', no glint). Now a feeder facing you shows its own tone, lilac (EYES.feed), feeding, looking
or warning, and amber only when the rules have marked it and it runs at you.

`node tools/actors/shot-stage.ts <state> <dir> --metres 10,15,20,30 --kind compy --aside 3 --aim --from 180`, then
`node tools/actors/feed-frames.ts .audit/r6/feed-after4 <dirs> --fps 4 --seconds 1 --shots`: print pixels of
each eye tone in the frame, every quarter second for a second (5 frames):

| animal | m | lilac (feeder) | teal | amber |
|---|---|---|---|---|
| compy, compact a6 | 10 | 12–16 in 5 of 5 | 0 | 0–4 (raptors at the carcass) |
| compy, compact a6 | 15 | 12–16 in 5 of 5 | 0 | 0 |
| compy, compact a6 | 20 | 11–15 in 5 of 5 | 0 | 0 |
| compy, compact a6 | 30 | 6–7 in 5 of 5 | 0 | 0 |
| compy, sprawling a10 | 10, 15, 20, 30 | 32–36, 34–38, 8, 18–20 | 0–20 (raptors) | 0 |
| raptor, sprawling a18 (looking) | 40 | 0 | 16 | 0 |
| raptor, compact a18 (eating) | 40 | 0 | 0 | 0 |

- [r6/58](r6/58-feeder-eyes-compy-15-30m-top-raptor-40m-bottom.jpg): compies at 15 and 30 m (lilac) above, raptors
  at 40 m below (teal looking, eyeless eating).

## Round six, step 4: a night begun again is clean

J's "dead raptors from before the restart by relay 4" (frame 216) were two members' bodies from the night lost
(prop.fall, the dropped rifle), drawn because the hit log runs on across `nightLost`. Those members were alive
again in the row. A member who died again was staged on his old body, which stood up where he fell the night
before. Actors respawn fresh, so no animal's body carries over. Fault; mended in the view (`tonight()`), regression
test "R129 (2)" in firstPersonView.test.ts.

## Round seven (05, the night rebuilt): eyes, the rise, the man who steps in, the big ones, the figure by relay 2

Round seven supersedes round six's feeder tone: compies and gallimimus are dressing (05) and show no eyes. A raptor
or dilophosaur facing you within 48 m (EYES.showMetres) shows one pair: dim and still when it is asleep or feeding,
teal when it has risen and watches, amber when it is coming. Once a pair's eyes are less than 2.5 print pixels from
its middle (EYES.smallBelowPixels), each eye is drawn as one pixel at its own place, so two raptors standing a metre
apart at 24 m keep separate pairs.

Step 1. `node tools/actors/eyes-stage.ts` puts each pack on open ground with its farthest member at 24, 36 or 48 m.
Then `node tools/actors/eyes-frames.ts <out> <states> --fps 4` counts pairs on the 320x180 print, 14 pack stagings
per cell across compact and sprawling, on dinopark-w2 at 2c9b78c6. Each cell reads pairs / raptors present /
raptors in view:

| state | 24 m | 36 m | 48 m |
|---|---|---|---|
| still | 27 / 39 / 36 | 27 / 39 / 34 | 20 / 39 / 28 |
| risen (teal) | 29 / 39 / 36 | 31 / 39 / 36 | 18 / 39 / 28 |
| coming (amber) | 31 / 39 / 36 | 26 / 39 / 32 | 20 / 39 / 28 |

No counted pair had the wrong tone, and no pair was counted where no raptor stood. The pairs that are missing
belong to raptors standing behind a packmate or a post, or turned away from you. A raptor "in view" means some part
of its body shows, not necessarily its head.

- [r7/01](r7/01-eyes-pack-of-3-still-risen-coming-at-24-36-48m.jpg): one pack of three, still, risen and coming,
  at 24, 36 and 48 m.
- [r7/02](r7/02-rise-hiss-back-off-settle-24fps.jpg): at 24 fps you stand 15.6 m from a feeding pack. At 1.54 s
  the pack rises (RISE.riseSeconds 0.3) and watches, and its heads follow you as you back off from 2.6 s. Once you
  are out of sight it stands down, settles over 0.8 s and eats again at 8.83 s
  (`node tools/actors/rise-frames.ts .audit/r7/rise-d .audit/r7/rise-st3/eyes-cmp-200-p7-still-19m-k0-n3.json --fps 24 --script stand:2.6,back:3,stand:4.5 --strafe 0.3`).
- [r7/03](r7/03-step-in-compact-24fps.jpg) at 24 fps and [r7/04](r7/04-step-in-compact-4fps.jpg) at 4 fps
  (compact, the state `tools/actors/hit-states.ts` saved 1 s before the kill): the member runs in from beside
  you over 0.35 s (STEP_IN), lit, and takes the leaper. Then he goes down with it. A second warning raptor stands
  close in your face and hides him for most of the scene.
- [r7/05](r7/05-large-at-30m-calm-warns-charges.jpg): large animals alone at 30 m
  (`node tools/actors/large-stage.ts`). Calm shows no pair, warning shows a teal pair, charging an amber pair. At
  this distance the silhouette is a black shape, and only the eyes tell warning from charging.
- [r7/06](r7/06-relay-2-box-at-9-and-14m-from-four-sides.jpg): compact's relay 2 box at 9 and 14 m from four
  sides. From behind at 9 m (top left), the box under its awning reads as a standing figure: a teal body, a dark
  hood and a red lamp for a face. This is the likeliest source of J's blurred man-shape by relay 2 (frame 255; his
  c16 "flat red square head"). The station's profile and sentry silhouettes cannot be drawn at night on today's
  build (security variants 18, 6, 0 and 48 are outside the two ranges that draw them).
