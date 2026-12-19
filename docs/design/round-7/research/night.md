# The night as built

This is the one account of today's night for the designers of round 7 ("each zone is a level"). It describes the
code as it stands on `design/zones` on 2026-12-19. It is today's live night: the arrow, lit stations, jobs at relays,
the rifle and the helicopter, or the plane on an island. The map night (R173, `way=map`) is not built on this branch.
Nothing here proposes a design.

**How the numbers are labelled.** A source path in a label is under `src/`.

- **Code.** A number read from the code names its file and constant, for example (`core/data/breach.ts PLAYER.walk`).
- **D.** The place dump: `cd /home/user/trees/zones && node docs/design/round-7/research/places/dump.ts`.
  Its output is `places/*.json`, at night seeds 1 to 5. Night seed 1 is quoted unless a range is given.
- **R.** The measured nights: `cd /home/user/trees/zones && node tools/night-rounds.ts --who <firstTimer|skilled>
  --parks <place> --seeds 1-3`. This was run once per place and player, twelve processes one after another, each
  taking 20 to 64 s. The rows are in `places/measured-nights.jsonl`.
- **Cold players.** Accounts are quoted from `docs/play/<name>/README.md`, exactly.

The six places are the test door's three parks, compact (the optimiser on seed 4), sprawling (the careful player on
seed 33) and exposed (the optimiser on seed 16), and three reference islands, thin (neglect, seed 10), rich (follower,
seed 7) and fenced (careful, seed 3) (`core/testing/referenceParks.ts`, `core/testing/islands.ts`).

## 1. The level as generated

**The site.** Every night is one site of 30 by 20 cells (`core/data/scale.ts SITE`). A cell is 24 m
(`CELL_WORLD_METRES`), so the site is 720 by 480 m. Movement runs on a nav grid of 1 m cells
(`core/data/level.ts LEVEL.navCellSize`) that keeps a body 0.4 m from walls (`LEVEL.agentRadius`): 720 by 480 nav
cells. The open part of that grid is 316,378 to 338,902 m² on the six places (D). Each cell has one kind: blocked,
path, open, forest, emptyPen, heldPen, gate, glass, station, strongpoint or bunker (`contract/level.ts CellKind`).
Ground sets your pace (`core/data/breach.ts GROUND`): firm 1, meadow 0.7, forest 0.5. Open cells and every pen floor
are meadow.

**A pen** is a square of 3, 4 or 5 cells a side by species, 72, 96 or 120 m (D, `sideM`); its animal's night state
decides the rest (`level/generate.ts buildSite`, `level/geometry.ts`). *Held* (cells `heldPen`): a fence 0.3 m thick
all round (`LEVEL_WORLD.fenceThickness`) with its one gate, 6 m (`gateWidth`), drawn shut (`gate:<pen>:shut`). No
player can cross it (`crossOk` is false for every held pen). The animal starts at `heldHome`, the pen cell nearest its
exhibit's relay (`core/breach/animals/spawn.ts`), stays home, and charges only a player inside its pen (`stepHeld`).
*Out* (`loose` or `headline`, cells `emptyPen`): no fence, only the open gate's piers and leaves, and a walkable
floor. A large animal starts at the pen's middle and wanders its territory, the walkable cells within 5 cells of the
pen (`core/data/animals.ts LARGE.territoryCells`). Fodder leaves as packs of 2 (`core/data/frontBack.ts
BAND_05.pairs`, `packMost` 2), placed 8 to 32 m beside the walk (`besideM`); a large animal 0 to 12 m (`largeBesideM`).
*Den* (islands): the animal lies dead in its pen and a pair of the nearest pack feeds over it, busy and passable
(`contract/level.ts LevelAnimal.night`). *Open grounds* (06 rule 2) are fenced, with a front gate on the walk and a
back gate; where the band's packs came out, the fence is broken open for 1 cell (`LEVEL_WORLD.brokenFenceCells`, R149).

**The walks, the command center and the tunnel.** The walk is the park's own (`park.walk`): 287, 341 and 369 cells on
the parks, and 237, 271 and 287 on the islands (D). Its service roads add no cells on any of the six (D,
`serviceRoadCells` 0). The night opens inside the command center's fixed plan: a tunnel 24 m long and 2.4 m wide, then
a dome of radius 8 m (`core/data/opening.ts OPENING_PLAN`). The player comes out at `level.door`, the cell outside its
door. The data calls this the **tunnel mouth**. Nothing hunts the player until they leave the door's cell or 10 s
pass (`core/data/breach.ts DOOR.graceSeconds`). No pack starts within 4 cells of the door (`DOOR.clearCells`), except
the door's own pair of raptors. The pair feeds just past the door, "so that a player walking upright past them in the
dark is seen" (`DOOR.pair`'s comment), 17 to 23 m from the mouth on every place (D).

**Stations.** Every station cell is a safe zone (`level/geometry.ts`). While the player is inside one, no sight clock
runs (`core/breach/animals/step.ts sightClocks`) and the big one loses the player at once (`lostYou`). Animals walk
round station cells (`CLOSED`), and a hurt player mends at once in a lit one (`core/breach/hits.ts mend`). A station
holds a jeep and a crate, which are the only cover props in the level. A **rack** gives its rounds once, on use
within 3 m (`PLAYER.useRangeMetres`; `RACK.onEntering` false), as many as fit under 12 (`acts/breach.ts takeRack`).
The band lays at most 4 racks (`BAND_05.racksMost`) and sizes their rounds from the fights it expects, 1.7 rounds a
fight (`roundsPerFight`), or 1.06 under the second fight (`woundRoundsPerFight`). The night adds a dark refuge where
the walk runs more than 80 s from one (`core/data/level.ts BAND.refugeSeconds`); none was needed on the six (D).
Seed 1 of each place (D):

| | compact | sprawling | exposed | thin | rich | fenced |
|---|---|---|---|---|---|---|
| pens in / out / dead | 0 / 9 / 0 | 3 / 9 / 0 | 0 / 13 / 0 | 0 / 5 / 1 | 0 / 7 / 0 | 5 / 2 / 0 |
| open grounds (head) | 12, 10 raptors | 12, 10 raptors | 12, 10 raptors | 5 raptors; 7 gallimimus | 11 raptors; 12 gallimimus | 11 raptors; 33 and 16 gallimimus |
| stations (dark) | 10 (0) | 12 (0) | 11 (0) | 6 (0) | 7 (0) | 8 (0) |
| racks, rounds | 3+2+3+3 | 4+3+3+3 | 4+3+3+3 | 2+2+2+3 | 3+2+3+3 | 4+4+4+4 |

**Jobs, relays and the way out.** The board holds M jobs (`BAND_05.jobs` 5 to 7 on a park; `jobsMost` 9 on an
island), and the door opens at K = M − 2 (`JOB.leftOver` 2). Each job is a relay box: hold use for 3 s within 4 m
(`JOB.pullSeconds`, `PLAYER.relayReachMetres`). Its horn carries 48 m (`JOB.earshotMetres`) and sends one pack that
hears it to search round the box for 20 s plus its travel (`RELAY_SEARCH`). A thrown relay lights its lamp cells,
which doubles how far animals see there (section 3). The first job is the `lead` job, nearest the door, and it calls
nothing. M / K is 5/3 on compact, 7/5 on sprawling (6/4 on some seeds), 5/3 on exposed, 9/7 on thin and rich, and 8/6
on fenced (D). On a park the way out is the strongpoint with its helicopter, boarded in 4 s (`HELI_BOARD.seconds`).
On an island it is the plane, with K sockets; the shelter's door stands 58 m from the mouth (D). On each island, 2
packs holding 3 or 4 heads wait round the plane (D, `plane`).

**The keeper lane and the yard** are not in the night: "What the old park does not carry the night cannot read: no
yards, no armouries, and the keeper lane is walked as path." (`level/band.ts`, line 9). **Underground today**: the
level type has keeper tunnels from the lab's door to a hatch on the pen cell nearest the lab, open only while the
pen's animal is out (`contract/level.ts tunnels`). Underground the floor is firm (`core/breach/player.ts
walkTunnel`), no sight clock runs, and the big one loses you. **None of the six places has a keeper tunnel** (D,
`tunnels` empty at every seed); the only underground the player sees is the opening's 24 m tunnel.

**What the generator costs.** `generateBreachLevel` took 61 to 360 ms per night, with a median of 117 ms. The whole
`cutAt` took 133 to 655 ms, with a median of 376 ms (D, 30 nights, `timing`; the 360 ms is the first call,
which includes warm-up). It is written for exactly 600 cells: `SITE` 30 by 20 is read in 24 non-test source files
(`grep -rln "SITE.width\|SITE.height" src`). A level of 2, 4 or 6 zones of today's size would be 300, 600 or 900
cells; only the 600 exists. An island's night always uses the 2 by 2 block of zones holding the landing
(`core/island/night.ts nightBlock`, `ISLAND_NIGHT.across` and `down` 2). Each zone is 15 by 10 cells (360 by 240 m).
The walking fields this research drew cost 465 to 1450 ms per night for about ten goals (D, `fieldsMs`).

## 2. The player as coded

- **Pace** (`core/data/breach.ts PLAYER`): walk 3 m/s, crouch 1.5, sprint 6. The sprint bank is 6 s
  (`sprintSeconds`) and refills at 1 s a second, but only while the player is not trying to sprint
  (`core/breach/player.ts stride`). Held sprinting gives 36 m at 6 m/s and then a walk. Sprinting and walking in turn
  averages 4.5 m/s. Ground multiplies all of these: meadow 0.7, forest 0.5.
- **How far you are seen** (`core/data/animals.ts HUNTER_SIGHT`, `core/breach/sight.ts sightMetres`): 18 m in the
  dark, 36 m under a lit relay's lamp or while sprinting, and half of that crouched (9 m crouched in the dark).
- **Noise** (`acts/breach.ts loudActs`): a shot is heard to 2 cells (48 m), a sprint to 1.5 cells (36 m), and a horn
  to 48 m. Distance is straight, through walls.
- **One hit.** A hit on a well player hurts (`core/breach/hits.ts landingNow`): 2 s of the hurt spell, pushed back 4
  m (`YOU_HURT.spellSeconds`, `recoilMetres`). A hit on a hurt player is taken by a man if one is left. Otherwise it
  kills, and the night restarts at the last save (`reloads` + 1). Hurt mends after 60 s with nothing minding you
  (`YOU_HURT.mendQuietSeconds`, `mendQuietFromMinded`), or at once in a lit station. No hit lands unless its striker
  stood in your frame (±26°, `core/data/look.ts NIGHT_PRINT.fovDegrees` 52) for 1 s of the last 3, or was told 1.5 s
  before (`core/data/animals.ts STRIKE_WARNING`, R139).
- **The rifle** is in hand at the door with 6 rounds (`BAND_05.rifleStart`, R151) and holds 12 (`rifleHolds`). It
  fires every 0.3 s (`AMMO.fireSeconds`) and reaches 72 m (`AMMO.rangeCells` 3). The first shot is sure within 2°
  (`AMMO.sureDegrees`). A raptor or dilophosaur drops to one round (`FODDER.roundsToDrop`). A large animal cannot be
  killed: a man's shot stuns it for 20 s (`look.ts GUARD_SCENE.stunSeconds`), and it then moves at 0.75 pace
  (`SAVE.damagedPace`). There is no reload of the rifle; `reloads` in the state counts the restarts after a death.
- **The map** today is held up: a circle forms after 1.5 s and closes from 120 to 24 m over 2 s (`MAP`). It drops
  when an animal warning you is within 36 m (`MAP.warningLowersMetres`). An arrow leads the way (`core/breach/lead.ts`).
- **Held actions**: a job 3 s (`power.ts holdSecondsOf`), the helicopter 4 s; a rack is one press.
- **A guard** (05 rule 3, `SAVE`, `COMPANION`): when a hit would kill, a man left in the detail runs in to 3.5 m
  (`stepInMetres`). A pack hunter dies with him, in a scene of about 2 s (`COMPANION.sceneSeconds`). A large animal is
  stunned. While the scene plays, the striker's pack and any hunter within 6 m stand off at 4 m (`SCENE_HOLD`).

## 3. The animals as coded

**Roles and speeds** (`core/data/species.ts`): gallimimus, a flock, 8 m/s; stegosaurus, large with a tail swing, 3.5;
triceratops, large with a charge, 8; diplodocus, gentle, 2.5; dilophosaurus, fodder, 6; velociraptor, fodder, 7;
tyrannosaurus, large and hunting, 5; compy, a pack, 6. **Hunters** (velociraptor, dilophosaurus, the tyrannosaur):
each pack keeps one sight clock (`core/breach/animals/step.ts sightClocks`), which runs while any member is within
your sight reach (18, 36 or 9 m) with a clear line. It runs back at 1 s a second (`HUNTER_SIGHT.backRate`), and also
while you back away. At 1.5 s the pack is **warning** (`warnSeconds`): it leaves its food to shadow you and hisses
every 2.4 s, as a pack every 1.2 s (`look.ts WARNING`). At 5 s it is **hostile** (`hostileSeconds`) and stays so for
30 s after the last sight (`hostileForSeconds`). Every pack within 48 m then turns too (`TRUCE.breakMetres`). A
hostile pack comes once it notices you: within 2 cells with a clear line (1 cell crouched, 3 just after a shot;
`FODDER.noticeCells`), or within 6 cells without one if it is a hunting pack (`huntCells`). It **stalks**. Beyond 14 m
it keeps to the edge of your frame (`circleMetres`), and its packmates close to 9 m (`closeMetres`). Within 8 m the
striker stands in your frame for 1.5 s (`stalkMetres`, `showSeconds`), **crouches** for 3 s lit or 1.5 s dark
(`pounce`), then **leaps** 10 m at 12 m/s (`leapMetres`, `leapSpeed`). One that has hunted you for 60 s without
reaching you gives up, and leaves you alone for 30 s (`standoffSeconds`, `standoffCooldownSeconds`).

A shot wakes the nearest sleeping pack in earshot. That pack comes to the shot, and it turns if you stood within 12 m
(`TRUCE.standMetres`). A truce pack (R89) only looks up for 1.6 s and lets you pass (`TRUCE.lookSeconds`). All six
places start every pack feeding; thin has one truce pack, over its den (D).

**Large animals** (`LARGE`) see 4 cells (96 m) with a clear line, and only while you are in their territory
(`sightCells`, step.ts line 761). They wander at 1.5 m/s in 12 s legs and rest after walking 15 cells. They warn you
from their ground, wind up a charge for 1 s and overshoot by 8 m (`chargeWindupSeconds`, `chargeOvershootMetres`). A
stegosaurus swings its tail within 1 cell. A gallimimus flock flees within 2 cells (`FLOCK.fleeCells`). Small
animals scatter for 4 s at a noise (`SMALL.scatterSeconds`). A penned animal stays home (`stepHeld`). **Patrols**:
on an island the 2nd and 3rd leaders walk a beat, their pen's middle and then the 2 jobs nearest it, 75 s a leg
(`LEADER_PATROL`); on thin the stegosaurus and on rich the diplodocus walk 3 stops (D).

**The big one** (05 rule 8, `BIG_ONE`). On a park it is the headline if large, else the strongest large animal out
(`core/frontback/band.ts`), and the band counts only the tyrannosaur as large (`core/data/frontBack.ts FB_SPECIES`).
On an island it is the leader, when its pen is out and it is neither fodder nor a flock (`level/generate.ts
bigOneOf`). It is the tyrannosaur on compact and the triceratops (the leader) on thin and rich; sprawling, exposed
and fenced have none (D). From the 2nd socket it hears each horn within 200 m and comes, calling
(`hearsFromSocket`, `hearMetres`). It turns home after 3 hits (`hitsToTurn`), and the last socket's siren sends it to
the shelter's door. It uses your sight reach and loses you after 5 s unseen (`HEADLINE.loseSightSeconds`), or at once
if you go into a station or underground.

**"Seen" in the rules** has three readings, all with a clear line through colliders that block sight
(`core/geom/ray.ts lineOfSight`). These colliders block sight: buildings, the station's jeep and crate, the 5 tree
trunks in each forest cell (`LEVEL_WORLD.trunkSpots`), and the site's edge. These do not: fences, gates, glass,
water, platform legs and relay cases (`level/geometry.ts`, `blocksSight` false). Lamp posts hide an animal from your
frame only (`COVER.postMetres` 0.12). No animal has a field of view; each sees all round. The sight clock needs your
sight reach and a clear line, while you are outside a station, above ground and past the door's grace. A stalker
keeps you with any clear line at any distance (`sees`), or, for a hunting pack, within 6 cells. The big one needs your
sight reach and a clear line.

**"Lost" in the rules.** A stalker unseen for 10 s (`FODDER.forgetSeconds`) goes back to feeding at its own pack's
spot, and so does a pack whose 30 s of hostility runs out. The big one goes `called`: it searches round where it
itself stands for 45 s (`lostYou`, `BIG_ONE.searchSeconds`), or round the shelter's door after the siren. No animal
goes to where it last sensed the player, which 08 section 10.1's rule 1 asks for.

**What a player can tell.** Seen: the animal looks up and faces you while the clock runs (R59), then hisses as it
shadows you. Out of frame: a red edge marks an animal warning you or coming within 48 m, at most 3 at once
(`BREACH_HUD.tellMost`, `EYES.showMetres`), and eyes shine to 48 m. Before a strike from outside the frame, claw
slashes show 1.5 s ahead (`STRIKE_MARK.leadSeconds`). A pack that has turned and is coming chitters
(`view/sounds.ts`). Lost: nothing marks it. The hiss stops and the animal walks back to its food; the big one's
`strikeEnd` plays no sound (`view/sounds.ts` line 272). No growl or prowl sound exists yet.

## 4. The band

**Awake at the start, seed 1** (D, `awake`; heads in packs of 2):

| | raptors (packs) | dilophosaurs (packs) | others out | big one |
|---|---|---|---|---|
| compact | 30 (15) | 4 (2) | gallimimus, stegosaurus, diplodocus, triceratops | tyrannosaurus |
| sprawling | 26 (13) | 2 (1) | gallimimus 2, triceratops 2, diplodocus, stegosaurus | none |
| exposed | 32 (16) | 4 (2) | gallimimus 2, stegosaurus 2, triceratops 2, diplodocus | none |
| thin | 7 (4) | 2 (1) | stegosaurus | triceratops |
| rich | 13 (7) | 4 (2) | diplodocus, gallimimus, stegosaurus | triceratops |
| fenced | 13 (7) | 2 (1) | none | none |

On the parks most raptors come from the two open grounds: 22 of 30 on compact, 22 of 26 on sprawling, and 22 of 32
on exposed (D, pack causes). The thin island's pen of the zoo's six raptors puts no pack out (D, pen 5). **The
rounds** sit in the 4 racks listed in section 1, 9 to 16 rounds a place, plus the 6 in hand.

**The measured night** (R, night seeds 1 to 3, the scripted players `NIGHT_PLAYERS` skilled 0.7 and first-timer 0.3).
Minutes run from the cut, the opening included. Every night ended in escape. "Lost" counts nights lost (restarts).

| | first-timer minutes | shots | men lost | lost | skilled minutes | shots | men lost | lost |
|---|---|---|---|---|---|---|---|---|
| compact | 12.3, 11.6, 11.7 | 10, 15, 15 | 0, 2, 2 | 0 | 19.0, 13.1, 12.3 | 6, 6, 6 | 0 | 0 |
| sprawling | 38.8, 15.0, 13.9 | 31, 15, 5 | 0, 0, 0 | 1, 0, 0 | 16.6, 9.7, 12.7 | 12, 8, 8 | 0 | 0 |
| exposed | 12.4, 11.5, 16.4 | 15, 12, 14 | 2, 2, 1 | 0 | 11.7, 9.5, 13.7 | 2, 2, 10 | 0 | 0 |
| thin | 14.0, 13.8, 16.4 | 5, 8, 10 | 0, 0, 1 | 0 | 11.4, 11.3, 11.4 | 7, 8, 7 | 0 | 0 |
| rich | 23.7, 20.6, 24.0 | 17, 15, 19 | 2, 2, 1 | 0 | 15.8, 14.9, 12.0 | 12, 11, 8 | 0 | 0 |
| fenced | 16.2, 14.6, 18.0 | 14, 11, 17 | 2, 0, 0 | 0 | 12.8, 13.4, 13.6 | 9, 9, 10 | 0 | 0 |

Over its 18 nights (R) the first-timer lost 17 men, 0.94 a night, and 1 night (sprawling, seed 1, 38.8 min), and its
rifle ran dry on 12 nights. The skilled player lost no men and no nights. Of the 36 nights, 24 ran under 15 minutes:
9 of the first-timer's and 15 of the skilled player's. These scripted players read the level and are never lost,
unlike every cold player (section 6).

## 5. Distances and times

All measured (D) on the nav grid from the tunnel mouth. Each figure reads metres walked / seconds walked / seconds
sprinted. The sprint figure is the model in `places/README.md`: the 6 s bank, then 4.5 m/s. Every figure is on a
clear way with no fight and no getting lost. The way out is the pad on a park and the plane on an island.

| | way out | pen gates | stations (rack rounds) |
|---|---|---|---|
| compact | pad 198/70/45 | gallimimus 253/92/59, stegosaurus 400/133/87, diplodocus 232/89/57, triceratops 223/75/48, raptors 405/151/99, dilophosaurs 486/169/111, tyrannosaur 342/115/74, raptors 304/101/66, dilophosaurs 333/119/77 | 372, 191, 150 (3), 260, 419, 534 (2), 188 (3), 229, 246 (3), 487 m |
| sprawling | pad 249/90/58 | gallimimus 406/148/97, triceratops 130/44/27, diplodocus 403/141/92, stegosaurus 474/172/113, raptors 250/87/56, dilophosaurs (held) 117/43/26, gallimimus 376/130/85, triceratops 318/106/69, gallimimus (held) 324/117/76, dilophosaurs (held) 144/48/30, raptors 478/164/107, dilophosaurs 273/98/63 | 140, 425, 221, 222 (4), 173, 269, 222 (3), 34, 377 (3), 410, 178, 437 m (3) |
| exposed | pad 210/70/45 | gallimimus 168/57/36, stegosaurus 252/88/57, diplodocus 136/46/29, triceratops 565/201/132, raptors 262/91/59, dilophosaurs 284/102/66 and 275/97/62, gallimimus 198/73/47, raptors 106/35/22 and 259/90/58, triceratops 415/151/98, stegosaurus 404/135/88, raptors 298/100/65 | 132, 384, 480, 116 (4), 430 (3), 263, 176 (3), 435 (3), 524, 274, 290 m |
| thin | plane 74/28/16; shelter 58/20/11 | triceratops 140/62/39, raptors 96/32/19, stegosaurus 495/180/118, dilophosaurs 408/151/98 and 568/201/132, gallimimus (den) 383/135/88 | 442 (2), 472 (2), 102, 270 (2), 232 (3), 530 m |
| rich | plane 74/25/15; shelter 58/19/11 | triceratops 92/35/21, diplodocus 106/35/22, gallimimus 92/35/21, raptors 176/62/40, stegosaurus 575/205/135, dilophosaurs 589/207/136 and 320/121/79 | 507 (3), 459, 36, 604 (2), 314 (3), 206 (3), 191 m |
| fenced | plane 74/28/16; shelter 58/20/11 | raptors 140/47/29, dilophosaurs 120/43/27, gallimimus (held) 218/76/49, triceratops (held) 222/74/47, stegosaurus (held) 338/126/82, triceratops (held) 334/111/72, gallimimus (held) 352/117/76 | 411, 459, 271 (4), 306 (4), 72, 155, 192 (4), 362 m (4) |

**The walk** from the mouth through the first K jobs in the tour's order to the way out (D, `routeKJobs`):

| | compact | sprawling | exposed | thin | rich | fenced |
|---|---|---|---|---|---|---|
| metres | 1330 | 1419 | 1372 | 1718 | 1537 | 1716 |
| walked, s | 477 | 515 | 492 | 613 | 532 | 621 |
| sprinted, s | 312 | 330 | 320 | 394 | 341 | 401 |

Through all M jobs the walk is 1889 to 2338 m (D, `routeAllJobs`). Over the 164 points measured, the walked way is
1.15 times the straight line (1.21 at firm pace) (D), the same as 07 section 11's leg factor of 1.15.

**An island of 2, 4 and 6 zones.** This is arithmetic from `ISLAND_NIGHT.zoneM` (360 by 240 m), `PLAYER.walk`, and 07
section 11's all-in pace: 1.4 m/s skilled and 1.33 first-timer, a leg being the centres' straight line × 1.15.

| zones | size | corner to corner | walked | sprinted (model) | farthest centres × 1.15 | at 1.4 m/s | at 1.33 m/s |
|---|---|---|---|---|---|---|---|
| 1 | 360 × 240 m | 433 m | 144 s | 94 s | - | - | - |
| 2 (2 × 1) | 720 × 240 m | 759 m | 253 s | 167 s | 414 m | 296 s | 311 s |
| 4 (2 × 2, today's) | 720 × 480 m | 865 m | 288 s | 190 s | 498 m | 355 s | 374 s |
| 6 (3 × 2) | 1080 × 480 m | 1182 m | 394 s | 261 s | 873 m | 623 s | 656 s |

On today's 4-zone site the farthest pen gate is 486 to 589 m from the mouth on five places, and 352 m on fenced (D).

## 6. Cold players

**Where the minutes went.** Being lost took most of them. night-local-5 (compact): "I spent about a third of the
night lost behind an arrow that kept swinging", about 7 minutes by the player's count, including "three minutes going
in circles round the same pond behind the white arrow". night-local-6 (sprawling): "I spent more than half of my
twenty minutes lost", about 10 minutes. night-local-7 (exposed): "for more than half of my 17 minutes I was lost",
about 10 of 17. breach-t: L was about 50% of sprawling (594 of 1179 s); at the first relay "E did nothing five
times" and 73 s went, and "The last 200 s went to circling the helicopter building." breach-w: L was 68% of exposed
(856 of 1268 s), 391 s of it after the last relay, "Six and a half minutes circling the way out". The other L shares:
breach-s compact about 65% and exposed about 41%; breach-q exposed 68% and sprawling 85%; breach-p compact 38% and
sprawling 75%; breach-o compact about 40% and exposed about 62%; breach-f compact 20% and sprawling 35%. breach-k:
"about a third of each night was walking ground I had already walked".

**What killed them.** The opening caught night-local-6 six times: "I never once saw what caught me." night-local-5:
"From first seeing a raptor to it being on me was about 2 to 3 seconds". night-local-6 was "hurt by something I never
saw"; breach-d had "a death I never saw".

**What they could not read.** night-local-7: "I did not know I was heading for a "strongpoint". I never saw or heard
a helicopter." and "the ending came out of nowhere". night-local-5 learned only from the sounds that a security post
heals and gives rounds. night-local-6: "I ran into a picnic table, a wall, a building front and a fence, and stopped
dead each time."

**Fear and boredom.** night-local-5: "the raptors are frightening and a kill feels good". breach-d: "a handsome
night walk between switches". breach-j: "On sprawling it is a long walk in the dark with a horror ending." breach-o:
"Every long quiet stretch was L, not B." B (bored) ran 0 to 35%: breach-e exposed 35%, breach-d exposed 28%, breach-c
20 and 24%, and 0% in breach-h, -o, -s, -t and -w. breach-t: "I was never short of anything."

**Animals unseen.** breach-c: "In two nights I never saw a living raptor." breach-f: "I never saw a live animal move
all night." night-local-5: "I never saw what was eating."

**A first-timer's habits.**

1. **Lost for a fifth to most of the night.** L ran 20 to 85% in the accounts above; the three local nights lost 7,
   10 and 10 minutes.
2. **First shot late, and missed.** night-local-5 first fired at 4:36 and night-local-6 at 12:54, both misses;
   breach-p fired first at about 29 s and missed.
3. **One shot in three to five misses.** breach-t made 27 shots with 6 misses, breach-w 17 with 6, and night-local-7
   had 10 kills and 3 misses.
4. **Circling the way out.** breach-w spent 391 s and breach-t 200 s.
5. **Tapping where the game wants holding.** breach-t's relay failed five times and cost 73 s; night-local-7 tapped
   E at the STAFF door and was caught.
6. **Thinking the sprint ends almost at once.** night-local-7: "Running lasts about one second, then you walk". The
   code gives 6 s.
7. **Caught before the night begins.** The opening caught night-local-6 six times, night-local-5 three times and
   night-local-7 three times.

## 7. What a zone-as-level can stand on

**Exists in the code.** Held pens with a whole fence and a shut gate no player can cross, and out pens with no fence
and a walkable floor (`level/geometry.ts`). Open grounds with front and back gates and fences broken open (R149), and
island dens. Keeper tunnels from the lab's door to a hatch: firm underfoot, unseen inside, open only while the pen is
empty (`contract/level.ts tunnels`, `player.ts walkTunnel`), though none of the six places has one. The command
center's fixed opening plan with its 24 m tunnel and dome. Safe cells that animals walk round: stations, the
strongpoint, closed centers and tunnel cells (`safeZones`). The animals' rules: a per-pack sight clock with warn,
hostile and a 30 s memory, noise by straight distance, the truce, a horn's search, a leader's patrol beat, a big one
that searches after losing you, and the stand-off and its give-up. A 2 by 2 block of island zones laid as one site
(`islandNight`), with each zone's pens, packs, herds, setting and rating (D, `island`), and the pens' held, out or den
reading by rating (`core/island/cut.ts`; held at 7, `ISLAND_NIGHT.heldAt`). Today's held map with its closing circle,
the arrow, held actions, racks, the hurt and mend rules, and the guard's scene.

**Does not exist at all.** A level of any size other than 30 by 20 cells, so no 1-, 2- or 6-zone night. A room at a
zone's middle. A checkpoint at the tunnel's exit (08 section 3). A hatch with a wheel, or a window in a hatch. Darts,
jeeps, mounts or treats. A zone's state fixed on entry. A stable, hunting area, aviary or breeding area at night, and
flying animals. The response screen, and the all-clear when every guest lives (no `allClear` in `src`). Hearing that
walls block, and any memory of where the player was last sensed. Cover beyond lamp posts, station props and trunks. A
growl or prowl sound, and any sign on screen that an animal has lost you.
