# Breach D: a stranger's two nights, 2026-12-18

1. **Not yet a good survival horror shooter.** It is a handsome night walk between switches, with a real fright at the door and a death I never saw.
2. **Survival:** I was never short of anything. Rounds went unused and the flare was never thrown. I was in danger only once all six of the detail were gone, and that danger killed me without showing itself.
3. **Horror:** 2 A marks on exposed, 5 on compact. The fear that worked was seen: the T. rex over the map at my feet, eyes low in the dark. The rest was hearing my lives die off screen.
4. **Shooter:** the rifle came 12:14 (exposed) and 11:12 (compact) after the door, after the packs had already done their work. I fired once, at nothing. The rifle was for nothing.
5. **Bored and lost:** B 28% of exposed and 11% of compact; L 43% of exposed and 32% of compact. My controls lag about ten game seconds a move, which inflates L.
6. **The goal** (switch on four relays, then reach the H building) was told nowhere I looked. I pieced it from icons and blue ink, and understood it at 17:50 of night 2 from a four-lamp board I passed by chance.
7. **The detail** is the night's biggest event, and it happens off screen. All six lives went on compact by 11:10, two on exposed, each known only by a shout.
8. **Neither night ended** in twenty minutes. Exposed: two relays, never fired, never died. Compact: two or three relays, one death, no death screen.
9. **The two parks played as the same night.** Compact had a shorter walk, a plain route and quick relays, and was deadlier. Exposed was longer, darker and emptier, with ten minutes of no animal at all.
10. **What would make it one:** see the detail save you, be told the four relays at the door, have the rifle before the first pack, and see what kills you.

### Three best moments

- Night 2, 0:50: I look down to take the map and a T. rex stands over me, jaws open (`compact-119.jpg`).
- Night 1, 2:35: the door wheel turns and the raptor is in the porthole (`exposed-017.jpg`). The claw through the dome before it is the owner's scene as written (`exposed-003.jpg`).
- Night 1, 5:48: two pairs of orange eyes low in a black field, a hiss, and my bare fists come up (`exposed-032.jpg`).

### Three worst moments

- Night 2, 11:10: "YOUR DETAIL 0/6 ALIVE" with nothing on screen. All six lives spent while I walked, unarmed, and saw no one (`compact-171.jpg`).
- Night 1, 2:50-5:34 and 9:20-20:00: a black meadow and a floating icon, with no animal seen or heard for ten minutes (`exposed-027.jpg`).
- Night 2, 16:12-19:20: the goal's door is barred with no word why. Then I die to a pack I only hear, and stand somewhere else with no word that I died (`compact-196.jpg`, `compact-206.jpg`).

### Five changes that would do most, in order

1. When a guard takes a hit for you, you see it happen in front of you: the guard steps in, fights and falls.
2. At the door the night says what it wants: four relays, then the strongpoint. You see the count grow (1 of 4) each time a box lights.
3. The rifle is in your hands before the first pack finds you, so a pack is something you shoot and not something you hear eat your lives.
4. A death shows what killed you, holds for a beat, and says where you woke. A barred door says what it is waiting for.
5. The walk between relays always has something on it: an animal crossing the light, a sound to steer by, a pack drawn to the box while you hold E, so that no minute is black and empty.

Stranger D played the second half cold from the unlinked test page `/test/`, as the owner will, on
build `0168bd22` (trunk `a44c42a8` merged). Browser: headless Chromium on worker `dinopark-w4`,
1280x800, driven one command at a time from screenshots and the list of sounds started.
Read before playing: `docs/owner-notes.md`, the first twelve lines of `STATUS.md`, the headers of
`tools/proof/hand.ts` and `remote-hand.sh`. Nothing else. Forbidden reads before the verdict: 0. (Appending to `asks/ready.md` after step 1, I saw the last line of the sound lane's entry there; it is not on the forbidden list.)

Frames are in this folder, named `<park>-<frame>.jpg`. Times are game time from the click that
starts the cut (`op=clock`, minus 2 s on exposed and 34 s on compact).

## Night 1: exposed, from the cut

The test page's first link for `exposed`, "From the cut". Twenty game minutes, no ending.

- 0:02 Paused on the scene: an officer at the console, a BREACH screen. The text said
  "YOUR DETAIL 3/6 ALIVE"; the portraits in the cut a few seconds later showed 5/6, one crossed out
  (`exposed-003.jpg`). I took the six faces for my bodyguards, my lives.
- 0:10 A claw comes through the dome and takes the officer (`exposed-003.jpg`).
- 0:19 An EXIT door: "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN." (`exposed-005.jpg`).
  Chittering, heard as coming from ahead.
- 0:20-2:35 **L.** The run restarted at the EXIT sign three times with no word on screen
  (`exposed-013.jpg`, `exposed-015.jpg`). I never saw the raptor in the tunnel and lost no one; I
  understood only from the picture jumping back that I had been too slow between running and
  holding E. Ended when I ran and held E in one motion. Part of this is my instrument: each command
  costs about ten game seconds.
- 2:35 Door shut, the raptor seen through the porthole (`exposed-017.jpg`). Good.
- 2:44 Outside. A lamp, paving, a T. rex standing over a dead small dinosaur, a map at my feet:
  "PRESS E TO PICK UP THE MAP." (`exposed-018.jpg`).
- **Minute 2:** escape the raptor through the tunnel; I knew from the line of text at the bottom.
- 3:01 The map in my hands: a postcard, "CALDERA WISH YOU WERE HERE" (`exposed-019.jpg`). A red
  arrow for me in the east; blue ink: a big ringed circle in the south-west, a filled blob joined to
  it, a small double circle next to me. I took blue for "changed or broken" and the ringed circle
  for the goal. No word said what to do. A radio roll call played with no words shown.
- 3:15 Looked round: the T. rex and the body gone. Floating icons: a red diamond with a lightning
  bolt (I took: broken power), a white funnel shape with a red down-chevron beside it (I took: smoke
  or a beacon) (`exposed-024.jpg`). Red chevrons at the screen edges point at things off screen.
- 2:50-5:34 **B.** Walked west across a black meadow toward the icons. The screen was black but for
  a faint pool at my feet (`exposed-027.jpg`). Sprint lasts about six seconds, then a walk. The map
  held up shows a zoom circle round me on an orange path (`exposed-029.jpg`). Nothing seen or heard
  but my own steps since 2:44.
- **Minute 5:** walk to the red lightning diamond, which I guessed was something broken to fix. I
  knew only from the icon and the blue ink.
- 5:48 **A.** A hiss from the right: two pairs of orange eyes low in the dark; my hands came up as
  bare fists (`exposed-032.jpg`). I ran on toward the icon rather than look at them.
- 6:00 "YOUR DETAIL" went from 3/6 to 1/6 in one second: two shouts, two deaths, two animal deaths,
  chittering (`exposed-033.jpg`). I saw none of it. Nobody on screen, no word.
- 6:20 Ran into a building under the icon: a SECURITY station, lockers with padlocks, a radio on a
  desk (`exposed-034.jpg`, `exposed-038.jpg`). Pressed E at the lockers and at the radio: a barred-
  door sound, nothing on screen. **E did nothing, twice.** A save sound played as I entered.
- 7:00-10:33 **L.** Gave up on the station and chased the icon among lamps, CALDERA RESERVE signs, pen 03's fence, a totem
  lamp. Pressed E at a blue-and-gold crate: nothing. The relay box was in view twice
  (`exposed-054.jpg`) and I walked past it each time. Feeding sounds all round, nothing seen.
- **Minute 10:** get to the red lightning box and do something to it with E; I knew from the icon
  and the test page's key list ("hold at a relay").
- 10:33 The relay: a red triangle with a bolt on a post (`exposed-058.jpg`). "HOLD E". Six lamps on
  the box fill one by one behind a bar; the screen tinted red while I held (`exposed-064.jpg`).
  About forty seconds of holding; nothing came. 11:23 a relay-on sound, the lamps lit
  (`exposed-067.jpg`).
- 11:37 The map again: the blob gone; a thick blue line from me west, curling south to the ringed
  circle (`exposed-069.jpg`). The on-screen chevrons turned white. I took the line for my route.
- 11:40-14:30 **B.** Followed a white diamond and then white chevrons through dark grass, past a
  kiosk and a carcass of red meat and bone on a tray (`exposed-079.jpg`; E did nothing).
- 14:30 A red chevron again; a second SECURITY station with a jeep and a notice board.
- 14:58 Walked past its door: a refill sound, a save sound, and my hands now held a lit red flare and
  a rifle, with a row of about twenty ticks bottom-left (`exposed-088.jpg`). Nothing said I had
  picked anything up. The first station had given me nothing.
- 15:10-16:50 Ran to a second relay behind a palm (`exposed-091.jpg`). Held E. At about 16:50 my
  hand came off the box by itself with the lamps nearly full (`exposed-093.jpg`). Pressed again:
  nothing. No relay-on sound, no word.
- 16:50-18:50 **L.** Was it done? I walked round it three times. When I came back the prompt was
  gone and its lamps lit (`exposed-102.jpg`). I took it as done.
- 18:57 The map: I was back in the far east, near where I started; a yellow V mark north of me
  (`exposed-104.jpg`).
- 19:13 **L.** A red corner-bracket icon over a dark building (`exposed-105.jpg`); I ran to it and
  stuck against an orange wall by a door (`exposed-106.jpg`). E at the door: nothing.
- 20:00 Stopped at the brief's limit. No ending. Never fired. Never died. Detail 1/6.

### Night 1 counts

| Count | Exposed |
|---|---|
| Door to the map in my hands | 17 s (door 2:44, map 3:01) |
| Door to the first thing switched on | 8:39 (relay on at 11:23; the hold began at 10:43) |
| Door to the first weapon | 12:14 (rifle and flare at the second station, 14:58) |
| First shot | Never |
| Did shooting matter; short of rounds | No; never short (about twenty ticks, none used; the flare never thrown) |
| Holding | Relay 1 about 40 s, nothing happened; relay 2 about 27 s, then the hold let go by itself |
| Longest stretch with no animal seen or heard | 9:20 to 20:00 (10:40); before that 2:50 to 5:48 |
| Walking between things to do | door to station 1 3:36; door to relay 1 8:39; relay 1 to station 2 3:35; station 2 to relay 2 1:25; relay 2 onward 3:00+ |
| Anyone seen with me | Nobody, ever. Two of the detail died at 6:00 by sound alone |
| Deaths | None |
| How it ended | It did not, in twenty minutes. I never learnt what ends it |
| B | 2:50-5:34, 11:40-14:30: about 335 s, 28% of the night |
| L | 0:20-2:35, 7:00-10:33, 16:50-18:50, 19:13-20:00: about 515 s, 43% of the night |
| A | 0:20 tunnel chitter (heard): ran. 5:48 hiss and eyes (heard, seen): ran on. Two, both before minute six |

## Night 2: compact, through the builder

The test page's "In the builder" link for `compact`, then B. I stopped at 19:30 of the night.

- Builder, about a minute (`compact-112.jpg`, `compact-113.jpg`): a bright isometric island; three
  fenced pens numbered 01 to 03 in a row on one walk (a stegosaurus, a striped raptor-like animal, a
  teal horned one), two security stations on the walk, the visitor center by the bridge, the purple
  command dome at the east end, guests everywhere. "Rebuild", cash $58.2M, value $216.9M of a
  $355.0M goal; the advisor: "Changes cost full price now. Back to the console when done."; a note:
  "Test door: B starts the attack on this park (Shift+B: at the door)." I took it for a small, tidy,
  finished park. Frames on the worker: 3.3 a second in the builder.
- Pressed B: the same paused cut, but "YOUR DETAIL 5/6 ALIVE" (exposed had said 3/6).
- 0:27 "THE TUNNEL IS BEHIND YOU: HOLD SHIFT AND W TO RUN." (`compact-117.jpg`; on exposed it said
  AHEAD). This time I ran and held E in one motion: through in under six seconds, door shut at 0:28.
- 0:50 **A.** I looked down at the map at my feet and a T. rex stood right over me, jaws open
  (`compact-119.jpg`). The best moment of both nights. I took the map and looked away.
- 0:53 The map (`compact-120.jpg`): far clearer than exposed's. A thick blue route from me in the
  east, south-west along the walk to a small circle in the middle, then west to a big ringed circle
  by the visitor center. I took the ringed circle for the goal and the small circle for a stop.
- 1:10-2:35 **L.** A relay icon was beside me; I lost it twice by turning too far.
- 2:35 Relay 1: HOLD E, about eight seconds, lamps lit, a white light on top, the chevrons turned
  white (`compact-133.jpg`, `compact-134.jpg`). Much quicker than exposed's forty seconds.
- 3:15-4:30 **L.** A red corner-bracket icon led me back to the STAFF door I had come out of, smoke
  rising off the bunker (`compact-138.jpg`). I held the map up and turned until my arrow lay along
  the blue line.
- **Minute 5:** follow the blue line west to the ringed circle, switching on the red lightning boxes
  on the way; I knew from the map's ink and the icons.
- 5:30-6:30 **B.** Walked through the dark toward an icon; stuck on a building's wall.
- 5:25 A stegosaurus-like silhouette under a second relay icon by pen 03 (`compact-149.jpg`): the
  first animal since 0:50.
- 6:30-8:30 **L.** The second relay sat by pen 03's gate among a kiosk and a viewing deck. I walked
  past it three times. A figure in a hat stood on the deck (`compact-151.jpg`): a guard, a statue or
  a sign, I could not tell.
- 8:35 Held E at relay 2. 9:40 **A.** While I held: five hisses from the right, calls, chittering,
  three animal deaths, three shouts, two of the detail dead; the six portraits appeared top-left with
  crosses (`compact-159.jpg`). My hand had already come off the box. I let go and turned: a heap of
  dead orange-striped raptors at my feet, nobody standing (`compact-160.jpg`).
- **Minute 10:** switch this second box on, then follow the blue line west; I knew from "HOLD E" and
  the map.
- 10:00-10:42 Held twice more; the hold broke again near the end. 10:42 relay on (`compact-164.jpg`).
  The same second: hisses, a call, a roar, a charge from the right, a shout, a death: detail 2/6
  (`compact-165.jpg`). **A:** I fled. I never saw what charged; more dead raptors at my feet
  (`compact-166.jpg`).
- 11:05 **A.** Three pairs of orange eyes low on the left by a viewing deck, hissing; a tiny
  person-like figure on the path ahead (`compact-170.jpg`). I turned away and ran.
- 11:10 Calls, chittering, two animal deaths, two shouts, two deaths: detail 0/6
  (`compact-171.jpg`). Again nothing seen. All six of my lives went off screen, and with no weapon in
  my hands.
- 11:40 Walked past a SECURITY station behind an umbrella table: refill and save sounds, a rifle and
  a lit flare in my hands, a row of rounds bottom-left (`compact-172.jpg`).
- 11:50-15:28 Walked west with the map held up (M and W together work, and the zoom circle follows
  me: `compact-177.jpg`, `compact-178.jpg`); this was the best way to move. 12:00-13:10 **B.**
  Stuck on a kiosk and fence posts; strayed into pen 02 (`compact-182.jpg`).
- 15:28 A fenced building with a big H, the white funnel icon over it, red dots round it
  (`compact-190.jpg`). I took it for a helipad: the way out.
- 16:12-17:50 **L.** At its door: door and save sounds. The map put me inside the ringed circle.
  Nothing on screen. I held E at the door: a barred-door sound (`compact-196.jpg`). Why barred, the
  screen did not say.
- 17:50 Fired once, at nothing, to try the rifle. Turning, I saw by chance a board on the
  strongpoint's wall: four lamps over the numbers 1 2 3 4, lamp 1 white, 3 and 4 red, 2 behind my
  flare (`compact-198.jpg`). Only then did I understand the night: four relays open this door. That
  was seventeen minutes in.
- 18:10 A third relay icon; a music sting and a far roar as I ran; another station's refill sound by
  pen 01 (`compact-201.jpg`); stuck under a viewing deck.
- 19:15 **A.** Held E at relay 3. Nine hisses, louder each time, from ahead and to the right
  (`compact-204.jpg`). I turned with the rifle up: calls, chittering, and I died in the same second
  (`compact-205.jpg`). I never saw the pack and never fired at it.
- 19:20 I stood by a row of lamp banners, a relay icon and an unreadable notice board, the rifle in
  my hands, detail still 0/6, no word on screen (`compact-206.jpg`, `compact-208.jpg`). The map put
  me on the north walk, and now showed three faint grey rings that were not there before
  (`compact-207.jpg`). That is where I woke. I knew I had died only from the jump in place.
- 19:30 Stopped at the limit. No ending; two, maybe three, of four relays on.

### Night 2 counts

| Count | Compact |
|---|---|
| Door to the map in my hands | 25 s (door 0:28, map 0:53) |
| Door to the first thing switched on | 2:17 (relay 1 at 2:45; an 8 s hold) |
| Door to the first weapon | 11:12 (rifle and flare at the middle station, 11:40) |
| First shot | 17:50, at nothing, to try it |
| Did shooting matter; short of rounds | No; never short; the flare never thrown |
| Holding | Relay 1 about 8 s, nothing; relay 2 about two minutes in three goes, the hold broke twice, four of the detail died while I held; relay 3 about 8 s, then I died |
| Longest stretch with no animal seen or heard | 0:53 to 5:25 (4:32) |
| Walking between things to do | door to relay 1 2:17; relay 1 to relay 2 5:50 (three minutes of it lost); relay 2 to the station 1:00; station to the strongpoint 4:30; strongpoint to relay 3 2:00 |
| Anyone seen with me | Nobody alive. The detail went 5/6, 3/6, 2/6, 0/6, all by sound. A tiny figure on the path and a hatted figure on a deck: I could not tell what they were |
| Deaths | One, at 19:15: a pack heard for ten seconds and never seen. No death screen; I woke on the north walk |
| How it ended | It did not. I learnt the goal (four relays, then the H building) at 17:50 |
| B | 5:30-6:30, 12:00-13:10: 130 s, 11% of the night |
| L | 1:10-2:35, 3:15-4:30, 6:30-8:30, 16:12-17:50: 378 s, 32% of the night |
| A | 0:50 T. rex over me (seen); 9:40 hisses and deaths while holding (heard); 10:42 roar and charge (heard); 11:05 eyes and hisses (seen, heard); 19:15 hisses growing, then death (heard). Five |

### How the two nights differed

The same night twice, in the same order: a cut, a tunnel, a map, red lightning boxes to hold E at,
a station that hands you a rifle, the detail dying off screen. Compact was shorter to walk and
quicker to hold (eight seconds a relay against forty), and its map drew a plain route, so I knew
where to go at 0:53 instead of guessing for ten minutes. It was also harder: the raptor packs found
me there four times, took all six lives by 11:10 and killed me at 19:15, while on exposed, the
park the page calls badly defended, I met one pack, by its eyes, and lost two lives in twenty minutes. That is
the wrong way round for "a good park a little bit harder" only if compact is the good one; I cannot
tell which park the game thinks is good. The layout mattered to my feet (pens, kiosks and decks
block the walk, and on compact the route bends round the pens), but not to my choices: I never
chose a way, I followed the ink. The animals I met were the same: a T. rex at the door, raptor
packs I heard and did not see, a stegosaurus-like shape. I never met the dilophosaurus the page
promises on exposed, or knowingly any animal of the park I looked at in the builder.

## The instrument

- Each command to the browser cost about ten game seconds (an ssh round trip; the game does not
  pause while I look at a frame). A person turns and steps continuously. This made the tunnel loop
  on exposed (I reached the door and was caught before my E arrived) and added to every **L** spent
  walking past a relay box.
- `op=turn` turned by very different amounts for the same mouse travel: -1000 px turned half a
  circle at 37 frames a second, -400 px barely moved at 5, -500 px swung past the target at 3. Frames
  on the worker went 60 (test page), 19 (the cut), 10, 5 (late night 1), 3.3 (the builder), 13, 29
  and 37 (night 2). I aimed by trial.
- What I heard came from `op=heard` (the name of each sound started, its loudness and side), not
  from a speaker. A word like "member.die" tells me more than a sound would.

## Against this morning's strangers and R113 to R119

Written after the verdict above, from the ten lines and five changes at the top of
`docs/play/breach-a/README.md` (stranger A: compact, exposed) and `docs/play/breach-b/README.md`
(stranger B: sprawling, exposed), and rulings R113 to R119. A and B played `0350143b` and earlier;
I played `a44c42a8`.

### This morning's findings

| Finding (A or B) | Me |
|---|---|
| Not yet a good survival horror shooter; no ending in forty minutes (A1, B1) | Met: the same, no ending in forty minutes |
| Never learnt what opens the strongpoint door (A1) | Met, nearly: I learnt it at 17:50 of night 2, from the board, by chance, as B did at minute eighteen |
| Never short of anything (A2, B2) | Met |
| The detail counter never moved; nothing took a blow (A2, B2) | Opposite: on compact it went 5/6 to 0/6 by 11:10, on exposed 3/6 to 1/6. It moved, but off screen |
| Five A marks, all from sound or a far mark; a killer seen once (A3); two A marks, none on sprawling (B3) | Met in kind: seven A marks, three from things seen (the T. rex, the eyes twice); the killer never seen |
| One or four shots, the rifle for nothing or worse (A4, B4) | Met: one shot, at nothing |
| The rifle came at minute 15 and 19 (A4) | Met: minute 12 and 11 after the door |
| B and L shares: A compact B 17% L 46%, exposed B 10% L 29%; B sprawling B 21% L 66%, exposed B 23% L 40% | Met on exposed (B 28%, L 43%); compact better than A's (B 11%, L 32%) |
| Best: the T. rex biting at the map (A6, B6) | Met: a T. rex over the map at my feet on both nights, best of the night on compact |
| Best: a raptor leaping out of the dark at my face (A6) | Not met: I never saw a raptor alive outside the porthole |
| Best: the relay lever and a loud `relay.on` after a long hold (A6) | Met on exposed (forty seconds); on compact the hold was eight seconds |
| Best: the six-lamp board that finally told the goal (B6) | Met, as four lamps on compact |
| Worst: door lamps that never changed (A7) | Opposite: the board showed lamp 1 white after my relays |
| Worst: death with no screen, no word, no detail member (A7) | Met: no screen, no word; this time the detail was already spent |
| Worst: holding E with nothing moving on screen (A7, B7) | Met on exposed (forty seconds, a lamp row filling); opposite on compact, where packs came while I held |
| Worst: twenty minutes of dark lawns with no animal (B7) | Met on exposed: ten minutes with no animal |
| Worst: running into the sea, the map's red mark unreadable (B7) | Not met: the red arrow read fine; I steered by holding the map while walking |
| The tunnel says AHEAD while it is behind; a silent restart under the EXIT sign (A findings 2, 3) | Met: AHEAD with the tunnel behind on exposed, three silent restarts; compact said BEHIND YOU, which was right |
| Red diamonds read as goals, animals, people (A finding 5, A change 5) | Not met: they now carry a lightning bolt and I read them as broken power at first sight |
| "E: COME WITH ME" recruits a guard (A finding 10) | Not met: nobody offered to come |
| Walking into a SECURITY door hands you a rifle and a flare, no word (A finding 11) | Met, on both nights |
| A relay's HOLD E vanishes, nothing shows while held (A finding 12) | Opposite: a bar and a lamp row filled while I held; but the hold let go by itself near the end |
| A change: say the goal once in words when the map comes up; a door lamp per relay (A8) | Not met in words; the lamps were there, on the door, unseen until 17:50 |
| A and B change: holding E fills a bar, a few seconds (A8, B9, B3) | Met on compact (eight seconds), half met on exposed (a bar, forty seconds) |
| A change: a detail member appears and takes the hit (A9) | Not met: they died, I never saw one appear |
| A change: raptors across open ground once you have the rifle (A9) | Not met: no pack came at me in the open with the rifle in hand, until the one that killed me unseen |
| A change: light the walk (A10) | Not met: exposed's walks were black |
| B change: an animal in your path within a minute of the door and between every two switches (B8, B change 1) | Met on compact at the door (the T. rex) and at relays 2 and 3; not met on exposed between 6:00 and 20:00 |
| B change: the map says what opens the way out and a count on screen (B change 2) | Not met; I never saw a count on screen |
| B change: a "you" arrow readable in one look, a next-switch marker at any distance (B change 4) | Met: the red arrow read in one look; red and white chevrons at the screen edge pointed to the next thing |
| B change: the rifle out of the tunnel, first shot at an animal (B change 5) | Not met |

### R113 to R119

| Ruling | Me |
|---|---|
| R113, the animals are where you have to go | Met in part on compact: an animal inside 30 m at the map (the T. rex), packs came at relays 2 and 3, five of the detail spent and one death, in the ruling's band. Not met on exposed: ten minutes with nothing seen or heard against the 90 s cap, two of the detail spent, no death. On both, the ammunition went unspent, and the packs came before I had the rifle on compact |
| R114, the map says what the night asks | Misread: I read the blue ink as a route and its rings as places, which got me to the right building, but I saw no ticks, no numbers on the relays and no board shown where the faces are when a relay came on. At minute two I could say where to go from the map, not what to do there |
| R115, a hold is a stand | Met on compact: the hold was short when nothing came and packs arrived while I held; progress was kept when I let go. Not met on exposed: forty seconds of nothing. Misread: the hold letting go by itself near the end looked to me like a fault, not like the game handing me the stand. I heard no horn when a hold began |
| R116, the detail is with you from the door | Met as a count: lives went from the first minutes, nobody had to be found, I died only when none was left. Never noticed the moment a member takes the hit: I never saw one. Exposed starting at 3/6 and compact at 5/6 was not explained |
| R117, the raptor in the tunnel was not alone | Met: raptor packs on both parks (eyes on exposed; packs at the relays on compact). Seen only as eyes and as the dead |
| R118, six readings of 04 for the screens | Never noticed: I spent a minute in the builder and saw only the advisor's "Changes cost full price now". The notice board by the path was unreadable at the distance I passed it |
| R119, a waking says where, in one line | Not in my build (it is on trunk after `a44c42a8`). I saw no line after my death; my frames may have missed the red beat between two commands |
