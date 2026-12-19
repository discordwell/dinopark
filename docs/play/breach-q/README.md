# Breach Q: a stranger's two nights from the test door

Stranger Q played two nights cold from `/test/` on 2026-12-19, exposed for 20:00 and sprawling for 19:30, both
"At the door", without reading any design or code first. The verdict, in ten lines:

1. **Survival:** the parts are there (six rounds, crates, bleeding, a detail of guards who die for you), but I
   could not die. I was bitten 13 times in 39:30 and never died, so what ran out was rounds, never life.
2. **Horror:** 19 A marks (10 exposed, 9 sprawling). The raptor's approach frightens: a hiss on one side, steps
   circling, a loud tell, then jaws. So does a pack heard in the dark. It wears off because every approach is
   the same and the red glow at the screen edge says where it will come from.
3. **Shooter:** the rifle was for the raptor in my face. One round killed every raptor I hit, all of them at
   arm's length. Aim was fair except where my own flare hand or rifle hid the raptor, and no shot mattered
   beyond the next bite.
4. **Who was hurt:** seven guards died for me across the two nights. Each death showed as a red X on a portrait
   10 to 30 seconds late, once on a different portrait from the guard I had seen, and I saw only two of the seven
   on their feet.
5. **B and L:** exposed B 15%, L 68%; sprawling B 20%, L 85%. I was lost far more than I was bored, and lost for
   most of each night.
6. **Best:** a red-cap guard runs in firing as I kill the raptor in my face (`sprawling/193`); a guard steps
   between me and a raptor (`exposed/135`); a pack at 19:00 with jaws filling the screen (`exposed/175`).
7. **Worst:** the arrow parked on a broken post "21" where E does nothing (`sprawling/359`); the chevron for a
   job hidden behind the guard portraits (`sprawling/247`); seven minutes with an empty rifle and a map with no
   chevron on it (`sprawling/303`).
8. **Did I finish?** No. I found two jobs in each park, each by turning until a chevron showed at the top edge.
   After the second job neither park showed me a chevron again, on the map or in the world: 9:15 and 14:40.
9. **The layout:** sprawling's water, barriers and fences matter. The arrow does not route round them, so the
   layout reads as walls between me and an arrow, not as a route round the park.
10. **Is it a good survival horror shooter?** It is a good thirty seconds of raptor fight, repeated, with long
    stretches of being lost in between. It needs the next job to be findable before anything else.

The five changes, in order, as a player would meet them:

1. Every job not yet done shows its chevron on the map and in the world, so there is always a next place to go.
   In sprawling the map never showed one, and in exposed none showed after the second job.
2. The white arrow leads to that chevron's box by a way you can walk. It stops circling broken numbered posts
   and stops leading into water.
3. Chevrons and raptors are drawn clear of the portraits, the H panel, your flare hand and your rifle.
4. A crate, and the kiosk with the cross, show from a distance what they give, so an empty rifle sends you
   somewhere instead of nowhere.
5. A bite after the last guard is gone means something you can see coming, so the red ring on your own portrait
   is a threat and not a decoration.

## Park 1: exposed, at the door

Played 2026-12-19 from `/test/`, link "At the door" for `exposed`, on build `739ea29d` (main as published), on
worker dinopark-w3 through `remote-hand.sh`, default browser channel. The hand held the mouse: the first click
cleared the box and `op=turn` turned the view. Frame rate (`op=fps`): 29 at the door, 17 to 28 through the
night, 14 at its lowest (two fights, marked). Night time is my running sum of the stretches between `op=clock`
reads with the night paused in between, good to about a minute. Every frame named below is in `exposed/`.

### Timeline (night time)

- 0:00 (`002`) Rain, a paved walk, lamp posts with "CALDERA RESERVE" signs. A dead guard in a pool of blood at
  left, a bright paper at my feet, a blue-and-gold raptor bent over something red in front of me. Six round
  portraits at top left, two already crossed out with red X; a seventh, blank and grey, apart from them.
- 0:03 The raptor stood up and faced me, mouth open, then bent to feed again. An E mark floated over it.
  Looking down: the paper is the map, and a rifle lies by the dead guard.
- 0:05 E: the map in both hands (`006`): an island, symbols nothing explains (a red triangle, a white
  chevron, a black framed square with red blocks, a flask, a star-shield, a small dino, blue ink circle and line).
- 0:08 (`007`) The map went away and a rifle was in my hands without my doing anything. Rounds box bottom
  left: 6 gold shells and 6 empty slots. The feeding raptor was gone. A white arrow appeared at the screen edge
  and then as a big arrow on the ground (`009`).
- 0:14 Hisses on the right and a red glow at the right edge. I stopped and turned twice; never saw the animal.
  F (flare) did nothing: no light, no sound, no word.
- 0:35 Steps all round, `animal.tell`, `animal.near`, a chitter on the left; I turned into it and was bitten
  (`020`: jagged red frame, blood on my hands and rifle). One round killed it. In the same second I heard a guard's
  rifle and boots, a man hit and dying, a raptor dying (`021`: a cream-white raptor shape across the left of the
  screen). The third portrait got its X (`022`). I never saw the guard.
- 1:20 Walked into a crate beside the walk: `rack.take:3`, rounds 5 to 8, and a lit red flare in my left hand.
- 1:35 to 4:10 Lost. The arrow led me round a lit building with a shield-and-cross sign, into a room painted
  SECURITY (`036`, `rack.empty`, no E offered), to a pole with a red light (E did nothing there), into a dark
  wooden structure. The map's zoom circle (`031`, `040`) showed the chevron beside my red triangle the whole
  time. What ended it: the white chevron drawn in the world over a gate, which had been hidden behind the
  portraits at the top of the screen (`057`).
- 4:15 Held E at the gate's grey box: a lever, a bar filling under the dot (`059`), and after about 3 seconds
  a panel at top right (`060`): "H" over three slots, the first now a blue raptor. Nothing came while I held.
- 4:40 to 6:30 Posts numbered "17" (`064`), two of them; a run into a striped barrier; back to where I started,
  past a lit booth with an H sign. Raptors stood in the dark with green eyes and watched (`075`); I shot three
  (one miss, `081`).
- 7:15, 8:20 Raptors came the same way each time: hiss on one side, steps circling, a loud `tell`, then up in
  my face. I shot first once and was bitten once (`098`).
- 8:50 to 10:10 Lost again: post "21" (`107`), the arrow swinging 90 degrees every few seconds. The map (`108`)
  put the chevron right behind me; turned round, it hung over a gate with a skull sign (`109`).
- 10:10 Steps closing from the left as I reached the gate; I turned to face them and was bitten. A guard
  saved me, heard and not seen (`113`); the red-cap portrait got its X about 25 page seconds later.
- 10:45 Held E at the skull gate: the second slot filled with a stegosaurus (`117`). The map (`118`) then showed
  no chevron anywhere, and never did again.
- 12:20 fps 14. A raptor came round a kiosk; my own flare hand hid it (`129`). Missed, bitten (`131`), killed it.
- 12:45 (`135`) The only time I saw a guard: a man in a red cap with a gold star-shield on his back, between
  me and the raptor, the raptor on him. Then both dead on the walk (`136`); the fifth portrait got its X.
- 14:20 to 15:35 Three more raptors, the same approach each time (`146`, `154`). One bit me in the second
  between the `tell` and my pause (`155`); fps 14 there.
- 15:45 to 18:50 Bored and lost: running over empty dark grass toward a blue ink X on the map, the only mark
  left that might be the third job (`159`, `163`). Bleeding for about 1:45 with no guard; it stopped by itself.
- 19:00 to 20:00 A pack: one half hidden behind my own rifle (`173`), missed; bitten; a guard saved me unseen;
  jaws filling the screen (`175`), shot (`176`); missed another, bitten (`178`): all six portraits crossed, and
  my own portrait ringed red for the first time. Killed one more. Stopped at 20:00 with 3 rounds, bleeding,
  two of three slots, no ending.

### Counts

| What | Exposed |
|---|---|
| Door to map in hands | 0:05 |
| First weapon | 0:08, given, not taken |
| First thing used | a crate, by walking into it, 1:20; first E held 4:15 |
| First shot | 0:36, the raptor biting me; killed it |
| Shots, kills, misses | 17, 11, 6 |
| Rounds | started 6, low 3, picked up 14 from five crates, never empty |
| Held E / held the map | 3 s twice / 2.5 s five times; nothing came while holding |
| Longest stretch with no animal | about 3 min (15:45 to 18:50) |
| Between jobs | 6:30 (job 1 to job 2); job 3 never found in 9:15 |
| People seen | one guard, under a second, at 12:45 |
| Guards lost in my night | 4 (two were crossed out when I arrived) |
| My deaths | 0 |
| Ending | none in 20 minutes |
| B / L / A | about 3 min / about 13:30 (68%) / about 10 marks |

## Park 2: sprawling, at the door

Same day, same build and worker, link "At the door" for `sprawling`. Frame rate 26 at the door, 15 to 38 through
the night, under 15 three times (8.8 with the map up at 3:05; 11.3 and 8.4 in a corner of striped barriers with a
pack round me at 13:50). Night time is my sum of the held walks and waits; `op=clock` turned out to be the page's
wall clock, which runs while the night is paused. Every frame named below is in `sprawling/`.

One mistake of mine, not counted against the game: for my first five shots I fired with a click at a screen
point, which moved the mouse back and undid the turn I had just made, so those rounds went where I had been
facing (`186` to `190`, `221`, `222`). From 3:20 on I fired with a plain press, as in park 1.

### Timeline (night time)

- 0:00 (`181`) The same opening on grass: dead guard, map at my feet, raptor feeding. Two portraits crossed.
- 0:05 E did nothing (I had looked down in the same breath). 0:10 E again: the map (`183`). The black framed
  square now holds five red blocks, not three.
- 0:13 Rifle given, 6 rounds, arrow to the right.
- 0:25 Rattle hisses left, red glow on the left edge (`186`), two raptors in front of a striped hut. Three rounds
  lost to my driving mistake. Bitten from the left (`191`: the ragged red frame, jaws filling the left third).
- 0:35 Shot into the jaws and killed it; at the same moment a guard in a red cap ran in firing (`193`), the only
  time this night I saw a guard on his feet. My bleeding stopped. 0:40 the next raptor dead at my muzzle, the
  red-cap guard a heap beside it, his portrait crossed (`195`).
- 0:45 to 1:15 A wall striped orange and black, a CALDERA RESERVE sign, then open grass; the arrow drawn big
  and low in the middle of the view (`200`).
- 1:15 The map (`202`): no white chevron anywhere. Lost.
- 1:30 `rack.take:3` from a crate I never saw; a flare lit in my left hand without my pressing anything; the
  ground went red round me (`204`).
- 1:40 to 2:45 The arrow swung every 10 to 15 seconds: left, up-left, behind-right. I found a broken post with
  a tilted sign "06" and cables fanned out from it (`211`, `213`). E at its foot: nothing (`214`). Up-left
  again, and again (`216`): I was walking in a ring.
- 2:45 Turning, a white chevron showed at the very top edge beside my own portrait, half behind the HUD (`217`),
  over a roofed shelter with benches. 3:20 a raptor came through the posts; I missed twice and it bit me
  (`222`), then I killed it (`223`), bleeding.
- 3:00 Under the shelter roof, looking low: a square E sign on a grey cabinet (`226`, `227`). Held E: a bar,
  a lever (`228`), and the H panel appeared with five slots, the first a blue raptor (`230`). The map then
  (`231`): no chevron; fps 8.8 while it was up.
- 3:10 to 4:00 Bleeding stopped by itself. The arrow up-right, right, right: circling. Turned 90 degrees and a
  chevron stood over a building lettered SECURITY, half behind the H panel (`237`). Inside: a raptor poster, a
  star-shield banner, no E (`239`, `241`); the arrow pointed out and away the whole time.
- 4:30 A chevron peeking out behind the sixth portrait (`247`) over a box striped yellow and black. E: job 2,
  a white shield with a cross, framed red (`248`, `250`). The arrow then pointed straight down, behind me.
- 4:55 to 6:05 Bored: the arrow over dark grass to the edge of black water (`256`) and back; post "07" (`257`).
- 6:10 to 6:20 Hisses, a red glow on the left. I shot a dark thing that turned out not to be an animal; missed
  a raptor hidden behind my own flare hand (`264`); killed it with the next round (`265`). 2 rounds.
- 6:25 to 7:45 The map (`266`): no chevron. The arrow took me into black water (`268`), against a huge pale slab
  I could not pass (`270`), round a lamp, into water again, and back to the same 06 post (`274`). Missed a raptor
  there. 1 round.
- 7:55 A raptor reared behind my flare hand and bit me; my last round killed it (`278`). Empty.
- 8:05 to 9:50 Empty and lost. The 06 post a third time (`282`), E there: nothing. The striped hut from the
  opening. 9:30 a raptor's eyes by a fence; I ran. 9:50 `rack.take:2`.
- 10:05 Looked up and swept a whole turn in four frames (`298` to `301`): no chevron in any direction.
- 10:20 A kiosk, `rack.empty`, the arrow behind me (`302`); the map (`303`), no chevron.
- 10:35 A raptor stood with its frill up over a dark heap by a lit kiosk (`305`). Missed; it came round and bit
  me; my last round killed it (`307`). Empty again, bleeding.
- 10:55 Running past the kiosk with the cross sign: `player.mend.station` and `rack.take:2` together, the red
  frame gone (`308`). Nothing had said the kiosk did either.
- 11:00 to 12:15 Round the striped barriers again, CALDERA RESERVE banners, the arrow at a dark box (`316`) and
  then away. A raptor behind a post "18" (`322`, `325`); my last round killed it. Empty from 12:15 to the end.
- 12:20 to 13:15 The arrow at a blue-lit sign, at a feeding animal, past post 18 again.
- 13:15 to 14:10 Red glow, hisses; I ran into a corner of striped barriers (`333`, `335`) with chitters and
  tells ahead and on both sides and nothing in sight. fps 8.4.
- 14:05 Out of the corner: a lit teal building with a big white H (`337`). Bitten from in front by something I
  could not see (`338`). A guard saved me unseen; a dead raptor and a guard in blue on the grass (`340`). No
  portrait changed for about 30 seconds; then the beanie guard's X (`341`).
- 14:50 The H building: a black cabinet with a lit picture beside it. E: nothing (`343`, `344`).
- 15:55 A raptor reared at the left (`348`); I had nothing to fire. Bitten (`349`); a guard saved me unseen; a
  second raptor in my face with its frill spread (`350`); the grey-beard guard dead across my feet, his X
  (`351`). One guard left. The second raptor did not bite again.
- 16:20 to 18:00 Ran clear. Black water and a post "26" between red-light poles (`354`). A post "21" with a red
  light by a gate (`356`). Walked up to it: the arrow went off the screen edge and, looking up, its tip sat on
  the 21 sign (`359`). E held 2 seconds at its foot: nothing (`357`).
- 18:05 The map (`360`): a white aircraft-like icon at the edge of the lens near me; no chevron.
- 18:10 to 19:30 Bored: empty grass, rain, the arrow (`362`). Stopped at 19:30 with two of five slots, no
  rounds, one guard left, no ending.

### Counts

| What | Exposed | Sprawling |
|---|---|---|
| Door to map in hands | 0:05 | 0:10 (first E did nothing) |
| First weapon | 0:08, given | 0:13, given |
| First thing used | a crate by walking into it, 1:20; first E 4:15 | a crate by walking into it, 1:30; first E 2:50 |
| First shot | 0:36, killed it | 0:35 counted (after three lost to my mistake), killed it |
| Shots, kills, misses | 17, 11, 6 | 17, 7 (plus one far-off death), 9 (5 my mistake, 1 not an animal, 3 real) |
| Rounds | 6, low 3, 14 picked up, never empty | 6, 11 picked up, empty three times, last 7:15 of the night with none |
| Held E / held the map | 3 s twice / 2.5 s five times | 3 s twice, 1.5 to 2 s four times at posts and the H (nothing) / 2.5 s six times |
| Longest stretch with no animal | about 3 min | about 80 s (three times) |
| Between jobs | 6:30; job 3 never found in 9:15 | 1:50; job 3 never found in 14:40 |
| People seen | one guard, under a second, 12:45 | one guard firing at 0:35; two dead guards lying on the grass |
| Guards lost in my night | 4 | 3 (one left alive) |
| Bites on me / guard saves | 7 / 4 (1 seen) | 6 / 3 (1 seen) |
| My deaths | 0 | 0 |
| Ending | none in 20:00 | none in 19:30 |
| B / L / A | 3:00 (15%) / 13:35 (68%) / 10 | 3:50 (20%) / 16:30 (85%) / 9 |

### The two nights side by side

Difficulty: both sat in the same band for me, hard on rounds and easy on life. I was bitten 13 times across
the two nights and never died, because a guard stepped in or the bleeding stopped by itself. Sprawling was
harder only through ammunition: the crates are further apart, and I spent the last seven minutes with an
empty rifle and could still not die.

Layout: in exposed the park is open and the jobs sit on its walks; I found two of three, each by the chevron.
In sprawling the striped barriers, black water, a pale slab and fences turn every straight line into a detour,
and the arrow does not account for them: it led me into water twice and into a barrier corner once. "They have
to go around the park" is true, but the arrow does not know the way round, so the layout reads as walls
between me and an arrow rather than a route. The two jobs I did find in sprawling came within 1:50 of each
other, both by turning until a chevron appeared at the top edge. After that, 14:40 with no chevron anywhere.

## Findings

Each finding names the frames and the frame rate where aiming was involved. Nothing here happened while I was
paused and reading.

1. **No chevron for the third job.** Exposed showed chevrons on the map for jobs 1 and 2 (`exposed/031`,
   `exposed/092`, `exposed/108`), and none afterwards (`exposed/118`, `exposed/137`, `exposed/159`). Sprawling
   showed none on the map at any point (`sprawling/202`, `231`, `266`, `303`, `360`). I found its two jobs only
   in the world, at the top edge.
2. **The arrow circles broken numbered posts.** In sprawling I followed it, turning to it after each walk, and it
   brought me to the post "06" three times (`211` to `214`, `274`, `280` to `282`), then to "18" (`323`) and to
   "21" (`356` to `359`), where its tip sat on the sign. E at the foot of 06 (twice) and 21 did nothing. In
   exposed it did the same at "17" and "21" (`exposed/064`, `exposed/107`). It also pointed away from a chevron I
   could see (`sprawling/237`, `238`) and led me into water (`268`, `272`, `314`) and against a pale slab (`270`).
3. **Chevrons behind the HUD.** Every chevron I found was half hidden behind the portraits or the H panel:
   `exposed/057`, `sprawling/217`, `237`, `247`.
4. **My own hands hide the raptor.** The flare hand covered it at `exposed/129` (fps 14.1), `sprawling/264`
   (fps about 18) and `277`, and the rifle at `exposed/173` (fps 17.4). Three misses and three bites
   followed. Tried more than three times; I would call it unfair, not too fast.
5. **The tell is the only warning, and it is short.** At `exposed/155` the bite came within about 1.5 seconds of
   the tell, at 17 fps, from in front. In the other approaches I shot first.
6. **I could not die.** Thirteen bites. Guards saved me seven times, only two of them seen (`exposed/135`,
   `sprawling/193`). The bleeding stopped by itself four times and at the cross kiosk once (`sprawling/308`). After the red ring on my own portrait (`exposed/178`) I played two more
   minutes bleeding, and nothing changed.
7. **Deaths reach the portraits late.** The X came 10 to 30 seconds after the death sounds (`exposed/022`,
   `sprawling/341`, `351`). Once in exposed the crossed portrait was not the guard I saw die (`exposed/136`).
8. **Things that happen with nothing said.** The flare lit by itself at the first crate (`exposed/027`,
   `sprawling/204`), and F did nothing. The cross kiosk mended me and gave rounds as I ran past (`sprawling/308`),
   and nothing on screen had said it would. `rack.empty` sounded twice and showed nothing.
9. **The same fight every time.** Hiss on one side, steps circling, tell, rear up in front: every
   approach I saw across both nights. The pack in the barrier corner (`sprawling/333`, `335`), heard on three
   sides and never seen, was the one time it changed, and it was the most afraid I was in sprawling.
10. **Hits land low-left.** The cream death shape showed below or left of the dot (`exposed/147`, `150`, `156`,
    `sprawling/325`), so I could not tell whether my aim or the raptor's movement decided the hit.
11. **Sprawling's corners trap.** Striped barriers make a corner I ran into with a pack round me (`333`, `335`),
    with fps 8.4 to 11.3 there.
12. **The bite without its frame.** Twice I heard `player.hurt` with no red frame in the next frame (`sprawling/306`,
    `349`). The frame came a bite later or not at all.
13. **Frame rate.** Under 15 at five moments: two fights in exposed (14.1, 14.0), the map up in sprawling (8.8),
    and the barrier corner (11.3, 8.4).

## What nothing explained

The six portraits and their red X; my blank portrait and the red ring round it; the E over the feeding raptor at
the door; every map symbol: the red triangle (me, I worked out), the white chevron, the black framed square with
red blocks (three in exposed and five in sprawling, then a red ring and white glyph), the flask, the star-shield,
the dino icons, the blue ink circle, line and X, and the white aircraft (`sprawling/360`); the white arrow;
the red glow at the screen edge; the H panel, its slots and what H means; the lit H building; the lever bar;
the numbered posts 06, 07, 16, 17, 18, 21 and 26 and their fanned cables; the red-light poles; the cross
kiosk; the SECURITY building and its chevron; the red diamond under the rounds box and the one in the sky;
the three red bars at the left edge (`exposed/021`); the flare that lit itself; `rack.empty`; the radio sound at
the map with no words; and the test page's words: the claw, IPO's cut, the bell, relay, station, flare, the
detail, Mammoth ground, nightOf.

## Against stranger P and against 05 (written after the verdict)

Read only after everything above was committed (`f2d0d1e4`): `docs/play/breach-p/README.md` and
`docs/design/05-night-core.md` sections 1 to 4, 7 and 11, with the owner's paragraphs of 2026-12-19 in rules 3
and 12, both from `main`. Nothing above was changed after reading them. My nights ran on build `739ea29d`; main
has since published `424b2800` (the V from 30 m, the map's ink cut), which I did not play.

### P's five changes on my nights

| P's change | me |
|---|---|
| 1. The arrow leads to the next relay, never to a broken post or behind a fence; the V shows from 20 m | **Met, worse.** Details below. The V half: **opposite in part**. I saw every chevron I found from far off, but only at the top edge, half behind the portraits or the H panel (`exposed/057`, `sprawling/217`, `237`, `247`). Distance was not the problem. The HUD was. |
| 2. The map has a legend; the H panel shows before the first job | **Met.** No legend in either park. The H panel showed only after job 1 (exposed 4:15, sprawling 2:50), with 3 slots in exposed and 5 in sprawling. I guessed H means helicopter and never learned otherwise. |
| 3. You see the guard come in, and his portrait crosses as he falls | **Met.** I saw 2 of 7 on their feet (`exposed/135`, `sprawling/193`). Every X came 10 to 30 s late, and once it was on another guard's portrait (`exposed/136`). |
| 4. Something happens between relays at least every minute | **Met, though for me it was lost time more than empty time.** B was 15% and 20%, and the longest stretch with no animal was about 3 min (exposed) and 80 s (sprawling). L was 68% and 85%. |
| 5. The two parks look different at the door | **Met.** Both openings were the same: a dead guard in blood on the left, the map at my feet, a raptor feeding in front, the rifle given within 15 s. Both parks had the same broken numbered posts (21 in both; 06, 16, 18 and 26 in sprawling; 17 in exposed). The differences were grass instead of paving, and 5 H slots instead of 3. |

### P's findings on my nights

| P's finding | me |
|---|---|
| The arrow lay at broken post "18" four times; E did nothing at 18 or 05 | **Met.** At "06" three times, "18" once and "21" once in sprawling; "17" and "21" in exposed. E did nothing at 06 (twice), at 21, at a red-light pole and at the lit H building. |
| Thirteen minutes to the first relay in sprawling | **Opposite.** My first job in sprawling came at 2:50, under the shelter's roof. That was quicker than exposed (4:15). What took P thirteen minutes took me the third job, which I never found in 14:40. |
| The arrow flips left, right and behind at a fence for minutes | **Met.** It flipped through 90 degrees every few seconds at the barriers in exposed (9:00 to 9:40). In sprawling it pointed behind me again and again at water, the pale slab and the barrier corner (`268` to `274`, `333`). |
| Racks taken by walking past; nothing says so | **Met.** All 25 rounds I picked up came from walking into crates or kiosks. I never pressed anything for them, and `rack.empty` twice gave a sound and nothing on screen. |
| The death sound comes before the picture | **Met.** At five of seven saves I heard the man hit and die and never saw him (`exposed/021`, `114`, `175`; `sprawling/339`, `350`). |
| The parks look alike: the same posts, banners and map | **Met.** See change 5 above. The banners were "CALDERA RESORT" on the lamp posts. |
| Never short of rounds, low of 2 | **Opposite in sprawling.** I was empty three times there, and for the last 7:15 of the night (`303`). In exposed I was never empty, with a low of 3. |
| The arrow points at a rack when you are low | **Met at the wrong time, opposite at the right one.** Following the arrow took me to crates five times (`sprawling/204`, `207`, `238`, `295`, `308`), twice when I had 4 or 5 rounds. From 12:15 to 19:30 I had none, and it took me to posts 18, 21 and 26, to water and to feeding animals, never to a rack. |
| H panel, posts and the two parks' sameness are things 05 does not touch | **Met**, all three. |

### Where the white arrow pointed, each time I followed it to the end

Exposed:
- Post "17" (`exposed/064`) and post "21" (`exposed/107`). There was no E at either.
- A pole with a red light (`exposed/049`). E held there did nothing.
- The SECURITY building, where I heard `rack.empty` (`exposed/036`).
- Twice it led on to a chevron I could already see. Both of exposed's jobs were found that way, but by looking up for the chevron, not by trusting the arrow.

Sprawling:
- Post "06" three times (`211` to `214`, `274`, `280` to `282`). E at its foot did nothing, twice.
- Post "18" once (`323`). I did not try E there.
- Post "21" (`356` to `359`), with the arrow's tip resting on the sign. E held 2 s at its foot did nothing.
- Away from a chevron I could see (`237`, `238`).
- Into black water three times (`268`, `272`, `314`), and against a pale slab I could not pass (`270`).
- To a dark box by the cross kiosk (`316`). Nothing happened there.
- Near feeding animals (`326`, `329`, `330`).
- To crates or the cross kiosk, where `rack.take` sounded: five times, listed above.

Not once in either park did the arrow end at a job box where E worked.

### 05's rules I met, from the screen alone

| rule | understood from the screen? | when |
|---|---|---|
| 1, the rifle at the door | yes, I had it; not that it was the dead man's, or that it was part loaded | 0:08 exposed, 0:13 sprawling |
| 1, the door's pair | met: the feeding raptor at the door, then a pair at 0:35. Nothing said I could pass them. I shot. | 0:35 |
| 2, one hit, one raptor | yes: every raptor I hit died to one round | 0:36 exposed |
| 2, the first shot that never misses | not seen. My first shots killed, but at a raptor already biting me. Every raptor hissed before I fired. | - |
| 2, the window | felt it, never knew it as a rule: the tell, then about 1.5 s (`exposed/155`) | 15:20 exposed |
| 3, a man for a raptor | yes, from sounds and the portraits' X, not from seeing a man (see below) | 0:45 exposed |
| 3, hurt and well | the frame came and went, and I read it as bleeding. Neither state was named. | 0:36 exposed |
| 3, hurt mends in a lit station | met at the cross kiosk (`sprawling/308`). I learned what it does only by running through it. | 10:55 sprawling |
| 3, with no man left the next hit ends the night | **never understood**. The red ring on my portrait (`exposed/178`) was all I saw. See below. | - |
| 4, the truce: hiss, shadowing | half. The hiss and the red edge glow stopped me every time. Nothing showed that backing off settles them, and I never tried it. | 0:14 exposed |
| 5, noise | never noticed | - |
| 6, jobs: hold E | yes, from doing it under a chevron: the lever, the bar, the slot filling | 4:15 exposed |
| 6, red lamps for packs in earshot; the horn | lamps never seen on a job box. `job.horn:0` sounded at each job, and nothing came. | - |
| 6, the lead to the nearest job, to a rack when low | no. See the arrow above. | - |
| 7, K of M, sockets on the shelter's door | no. I saw an H panel with 3 slots in exposed and 5 in sprawling, and never a door or a shelter. I can't tell whether those slots were the sockets or the jobs, or how many were left before a door would open: nothing on screen said a door existed. | - |
| 8, the big one | never met | - |
| 9, large animals hold their ground | no. Large animals were seen far off (a long-neck on the skyline, a big dark shape beyond post 16) and never came near. | - |
| 10, stations: lit, rounds through glass | lit kiosks yes. I saw no rounds through glass, and the crates were dark boxes I walked into. | 1:20 exposed |
| 11, the siren | never reached | - |
| 12, the band | I can't judge it from the screen. I met packs of 1 to 4. | - |

### Rule 3 as amended, hit by hit against my first readings

05 (amended): a first hit hurts you and spends no man. The next hit, while you are hurt, plays the man's
scene in front of you: a shot from outside the frame, he runs in, the raptor turns from you and leaps on him,
both die there and both bodies stay. Then you are well. Hurt mends at once in a lit station, or after a
stretch with nothing landing (*guess* 60 s). With no man left, a hit on a hurt player ends the night. The view
never turns, and your hands stay in the frame.

Exposed:
- **#1 (`020`)**: bitten, red frame, "nobody else was hit and no guard came". Matches hurt, with no man spent.
- **#2/#3 (`021`, `022`)**: "a man hit and a man dying on my left ... but I never saw him and no portrait has a
  new X yet". The scene played as sound only, out of the frame. Two raptors lay dead after it. The braid
  portrait crossed by 0:45. "player.mend.quiet" and the frame went: well again, as written.
- **#7 (`098`)** then the kill (`099`): hurt, no man spent. It matches. It mended by itself about 2 min
  later (`111`), slower than the guessed 60 s.
- **#9 (`112`) and #10/#11 (`114`)**: hurt, then "a man hit and a man dying, and a raptor dying, and my
  bleeding stopped; I never saw any man - on the ground in front of me lies a heap". Both bodies stay
  (the heap). The rest of the scene was out of view. "No portrait got a new X".
- **#12 (`131`), #13, #14/#15 (`135`)**: hurt, then "A GUARD ... has stepped in right in front of me between me
  and the raptor; the raptor is on him". This is the scene as amended, nearly: in the frame, through my eyes,
  hands in the frame. I saw him already between us, not running in, and the raptor already on him, not turning.
  The portrait crossed late. The crossed portrait was not the red cap I saw (`136`).
- **#18 (`155`), #19**: hurt, no man spent. It matches. It mended by itself about 1:45 later.
- **#20 to #23 (`175`)**: "bitten from the left, I heard a guard's rifle and boots on the left, a man hit and
  dying and a raptor dying, and my bleeding stopped ... I never saw the guard". The scene again happened out of the frame.
- **#25 (`178`)**: "ALL SIX portraits have a red X ... and MY OWN grey portrait has a red ring round it". Under
  rule 3 this is a first hit with no man left: I was hurt, and the next hit would end the night. **It matches 05.
  What I wrote was "guess: I am next, one more bite kills me", and that guess was right.** I took no further bite in
  the two minutes left, so "I could not die" in my verdict and finding 6 is what the screen told me, not what
  the rule says. The ring and the red frame were the only signs that the next bite was final, and they look
  the same as every other bite.

Sprawling:
- **#27 (`191`), #28 (`193`), #29 (`195`)**: hurt, then "a guard in a red cap ran in from the left firing his
  rifle - I can see him, lit, muzzle flash - and my bleeding stopped", and then "a red heap beside them where
  the red-cap guard was; his portrait (second) now has a red X". This is the closest to rule 3 as amended: a
  shot, a man running into the frame, both dead and the bodies left, and the X within seconds. I did not see the
  raptor turn from me to him.
- **#30/#31 (`222`, `223`)**: the hurt sound came first and the red frame a frame later, with no man spent. It
  matches, except that the frame was late. It mended by itself about 45 s later (`233`).
- **#32 (`278`)**: hurt, no man. It matches.
- **#33/#34 (`306`, `307`)**: hurt, no man; then "rack.take:2 AND player.mend.station at once - bleeding
  stopped" at the cross kiosk (`308`). This matches "mends in a lit station at once", and nothing on screen said
  the kiosk was a station.
- **#35 (`338`), #36/#37 (`339`, `340`)**: hurt, then "a guard ran in from my right - I heard his rifle and
  boots - ... now a dead raptor and a guard in blue lie on the grass in front of me ... but NO PORTRAIT HAS A NEW
  X ... I never saw him standing". The bodies stay, the scene was out of the frame, and the X came about 30 s late.
- **#38 (`349`), #39/#40 (`350`)**: hurt (the sound, no frame), then "Three seconds later a guard's rifle and
  boots on my left, a man hit and dying, a raptor dying, my bleeding stopped ... I never saw the guard". The
  scene was out of the frame, and a second raptor was in my face at once.

So the two states work as 05 writes them, every time. These matched in all 13 bites and 7 saves:
- a first hit costs no man;
- a man is spent only on a hit while hurt;
- you are well after his scene;
- the hurt state mends by itself or at the kiosk;
- the view never turned;
- my hands stayed in the frame.

The scene is what falls short:
- I saw it in the frame twice of seven (`exposed/135`, `sprawling/193`). Five times it was sound only.
- I never saw the raptor turn from me and leap on him.
- The death sound came with the hit, before any picture.
- The portrait's X came late and once on the wrong face.

Rule 3 asks that "a player must be able to say afterwards that one of theirs died saving them". I could say
it, but from the sounds and the X, by deduction, five times of seven. The rule's last clause, the night ending
on the hit after the last man, I met at its edge and never knew it was there.

### Three of my findings 05 does not touch

1. **My own hands and rifle hide the raptor** (`exposed/129`, `173`, `sprawling/264`, `277`). Three misses and
   three bites followed. 05 keeps "your hands in the frame" as a promise of rule 3 and sets the window in
   seconds. It says nothing about the raptor being drawn where the player can see it inside that window.
2. **Chevrons and the next job hidden behind the HUD, and no chevron at all after job 2** (`sprawling/247`,
   `exposed/118` to `159`). 05 inks the jobs on the map and points the lead at the nearest. It does not say a job
   left to do must always be findable on screen, and my nights ended there both times: 9:15 and 14:40 looking
   for job 3.
3. **What the ring and the kiosk mean is never shown.** 05 gives the player two states, a station that mends at
   once, and a last hit that ends the night. On screen, hurt and well were a red frame that came and went. The
   station was a kiosk I learned about by running through it. The final state was a thin red ring that looked
   like decoration. 05's HUD list (the brass row, the faces row and the sockets) has no place for "you are
   hurt" or "the next one ends it".
