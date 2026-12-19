# Actors, round nine: the animals and men as round thirteen's rules move them

Built on `main` with gameplay's round thirteen (lane/gameplay 530a6048) merged. Every frame here is stepped on the
game's clock (`tools/actors/rise-frames.ts`, 2 frames a game second, the built page on dinopark-w4); no frame is
judged at a real frame rate. Every figure is the rules measured in Node, with the command beside it.

## Step 1: no eye pair stays put on the screen

Stranger K, exposed 252 to 285 s, on 73f2ef5e: "a pair of purple eyes stays at eye height in front of me wherever I
walk". On the merged head none can:

- Every pair is drawn where the animal's posed head is, in the world, each frame, depth-tested at its pin
  (`src/assets/looks/brochure/gaze.ts`). Nothing is drawn in screen space or hung on the camera.
- K's purple was a compy's. In 73f2ef5e a compy facing you showed a lilac pair (`EYES.feed`) whatever it made of you,
  and its drawn body turns after you (NOTICE, RISE), so the pair faced K as he walked. Since round seven (858a9f5a)
  compies and gallimimus show none (`EYES.dressing`).
- No animal keeps its distance while you walk at it. `node tools/actors/walk-at.ts --park exposed`: you 12 m off,
  walking at it for 6 s and turning after it. Every kind closes to 0 to 6.8 m, set on you by sight, a horn, a shot, a
  truce break, its ground or hostility. The same holds on K's 73f2ef5e.
- `node tools/actors/stuck.ts` (six reference nights): 0 stretches in which a pair keeps within 12 print px of one
  spot and within 3 m of its distance while you walk 6 m. With `--all` (every animal facing you, eyes or not) it is
  also 0. On K's build it is also 0: the bots never walk the walk K did.
- The one rule that places an animal by your look is R125's show. The first raptor of a pack stands 6.5 m ahead, 25
  degrees left of your look, for 1.5 s, and then crouches. That keeps a pair in place for 1.5 s, not 33 s.

## Step 2: a risen pack, counted

`tools/actors/eyes-stage.ts --stay --others --best` keeps a sleeping pack of three where it sleeps. It stands you 24,
12 and 6 m from its farthest member, on the bearing with the fewest members behind standing scenery. In every park,
at every distance and on every bearing, 2 or 3 of the 3 were behind a fence or post. The rules then play with you
standing still. `node .audit/r9/tools/fan.ts` gives the least gap across your line between two members:

| park, distance | light | rise (look) | warns | comes | least gap across your line, warned |
|---|---|---|---|---|---|
| compact 24 m | dark | never (dark sight 18 m) | - | - | 0.00 m, 1 px (two members in line: two pairs, not three) |
| sprawling 24 m | dark | never | - | - | 1.18 m, 9 px |
| exposed 24 m | lit | at once | 1.5 s | 5.0 s | 1.15 m, 10 px (held on its ground, fanned) |
| all three 12 m | either | at once | 1.5 s | 5.0 s | 0.42 to 0.50 m, 8 to 9 px |
| all three 6 m | either | at once | 1.5 s | 5.0 s | 0.85 to 1.2 m, 37 to 46 px |

A pair at 10 m is about 9 px wide. At 12 m two of the three pairs touch, and a player counts two. The fan
(`COMPANION.fanSpreadMetres` 1.5 m) holds only for a pack held at the edge of its ground. That is gameplay's
`shadowSpot`, asked for in `asks/gameplay.md`. Looking and coming read apart by tone and pose. While it watches
(look, then warn) its pair is teal and it stands. Once it comes its pair is amber and it walks at you.

Sheets (one row a distance, 24, 12 and 6 m, at 0.5, 1.5, 2.0, 3.0, 4.5, 5.5 and 6.0 s, you standing still):
`rise-compact.jpg`, `rise-sprawling.jpg`, `rise-exposed.jpg`. What they show:

- 6 m, every park: three raptors rise from feeding, stand and face you in a row with their crests up (1.5 to 4.5 s),
  then turn and come once hostile (5.0 s), the screen's edge going red. Three, counted at a glance.
- 12 m: the three stand up in a knot. Two of the heads overlap in every park; you count two, then three once they come.
- 24 m: compact and sprawling never rise (dark sight is 18 m). Compact shows dots by a fence. Sprawling's frame faces
  a truck and shows no member: the staging's bearing is clear of sight-blocking colliders but the truck is drawn
  scenery. Exposed (lit) rises: the pairs show as specks above a fence, not as animals.

No shot or horn is in these frames: the turn after a horn or a shot is not shown this round.

![rise, compact](rise-compact.jpg)
![rise, sprawling](rise-sprawling.jpg)
![rise, exposed](rise-exposed.jpg)

## Step 3: what kills, seen first

`node tools/actors/strikes.ts [--held 05]` covers every hit on you or a man over the six reference nights. For each
hit it gives the seconds the striker's head was in the frame (nearer than the far plane, nothing sight-blocking
between) and the seconds its pair was drawn, out of the 10 s before. `run` is the unbroken stretch that ends at the
hit (the last 0.5 s may be out of the frame). `could` is the time the striker stood in clear line of sight, so a
player who turned would have seen it.

| rules | way | hits | frame (median) | pair | run to the hit | could | began | heading off you |
|---|---|---|---|---|---|---|---|---|
| published | headline | 3 | 0.00 s | 0.00 s | 0.00 s (3 of 3 under 1 s) | 9.33 s | - | - |
| held 05 | headline | 4 | 0.00 s | 0.00 s | 0.00 s (4 of 4) | 10.00 s | - | - |
| held 05 | held pack | 3 | 6.50 s | 6.50 s | 0.00 s (3 of 3) | 10.00 s | at most 34.7 m | at most 26 deg |

With the switches off, no raptor hit landed on the bots in six nights. The big one comes from 150 to 175 degrees
behind your look over its last 37 m. A pack's striker was in the frame for 2.6 to 7.2 s, then dropped behind as the
player walked on past its crouch: at -1 s it was 71 to 160 degrees off your look, 3 to 5 m away. Nothing a body can
do puts either one in the frame. Both are asked of gameplay with these figures.

## Step 4: the men's bodies

- `node tools/actors/fell.ts [--held 05]`: of 10 men who fell on the six nights, 1 had something between your eye and
  him (a plant rosette). A man the big one takes falls 1.4 to 1.5 m from you.
- Each man the cut takes outside the door now lies by the big one's kill, on the lamp post's side of it and nearer
  the door (the big one stands across the other side, its body beyond the kill). He lies prone, with his mark and
  rifle, from the moment the view turns to the kill and for the rest of the night (`opening.ts cutBodies`,
  `CUT_BODIES`, keyed `cut:<member>`). The man the claw takes in the room has no body: the claw lifts him out through
  the tear. `cut-bodies.jpg`: compact (the T. rex at its kill), sprawling and exposed (a raptor at its kill).

![the cut's men](cut-bodies.jpg)

## Step 5: deaths heard, not seen

`node tools/actors/downs.ts [--held 05]` covers every animal down on the six nights and checks whether it was in the
frame from its down to 1 s after.

- Published rules: 12 to 22 downs a night, every one by your shot. Of those, 0 to 11 a night were unseen, all with a
  shot in the second before, at 45 to 72 m. A round reaches 72 m, but nothing is drawn past 34 m.
- Kills by a man: 0 on the published rules. With held 05, 1 on two of the six nights, in his scene.
- Decided with sound (`asks/sound.md`): yours are heard, as now, near or far. A man's kill in his scene is shown. A
  kill by a man who lives on is heard only as his kill: rifle.shot from him, then animal.die.

## Step 6: the large animal

Gameplay's rule (05 step 7) has not landed on lane/gameplay (head 67e2754f). Nothing is drawn for it. Already in
place and not tied to the rule: `animal.apex` carries a `seize` clip, and a large one's planted step
(`Actor.planted`) is drawn.
