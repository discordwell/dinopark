# Breach Q: a stranger's two nights from the test door

(The verdict goes here after both parks.)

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
