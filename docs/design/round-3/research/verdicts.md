# What seven strangers said about the night

A digest for design round 3, written 2026-12-18. It proposes no design. Text in quotation marks is copied exactly from the file named beside it or from the stranger whose row or letter it sits under (a script checked every quote against its source, with line breaks joined and bold marks removed). Text without quotation marks is my summary. Paths are under `docs/play/` unless given in full, and `file:N` means line N. "A", "B" and "L" are the strangers' own marks: a moment they were afraid, a stretch they were bored, a stretch they were lost.

**Sources.** The seven strangers each played two of the three reference parks cold from `/test/`, about twenty game minutes a park: `breach-a` and `breach-b` (verdicts 07:20Z), `breach-c` and `breach-d` (09:11Z), `breach-e` and `breach-f` (10:05Z), `breach-h` (13:05Z; its timelines are in `park1-sprawling.md` and `park2-exposed.md`). There is no `breach-g`. Verdict times and what was built after each come from `/home/user/trees/night-core/STATUS.md` (the strangers paragraphs), `docs/status-builds-2026-12-18.md` and rulings R95 to R129 in `/home/user/trees/night-core/docs/design/03-rulings-from-the-owner.md`.

Three earlier nights are accounts of the night too, on parks a scripted player built, before the test door: `first-night/README.md`, and in `second-night/README.md` the second night and (under "# The fifth night") the fifth; `fifth-night/` holds only the fifth night's frames. The third and fourth nights in that file are the second night's player again, who says they are "not a stranger's", so they are left out. `first-timer/` is an account of the first half whose night never leaves the dome, so it is left out. The earlier nights get rows in the table and one line per section, as context only.

## 1. The table

Times are game time. A, D, E and H count from the tunnel door; B, C and F give the game clock, which starts at the cut or at the door.

| Stranger | Build | Parks (how started) | Verdict, their words | B / L / A per night | First weapon | Shots, at what | Deaths; detail spent | Ending |
|---|---|---|---|---|---|---|---|---|
| A | not named in its file; `0350143b` or earlier (`breach-d/README.md:253`) | compact (cut), exposed (door) | "Not yet a good survival horror shooter." | compact 17% / 46% / 2; exposed 10% / 29% / 3 | 906 s and 1165 s | 1, "at fence lamps I took for eyes" | 1 and 2; "The detail counter never moved" | none |
| B | `0350143b` | sprawling (cut), exposed (builder, then B); a third night in its own park | "Not yet a good survival horror shooter" | sprawling 21% / 66% / 0; exposed 23% / 40% / 2 | sprawling: in hand by clock 356, "I never saw it picked up"; exposed: clock 1110, at a station | 4: "one at a bush that called the pack, three into bodies" | 0 and 0; 0 and 2 spent (own park: 1 death) | none |
| C | `a44c42a8` | sprawling (cut), compact (door) | "Not yet a good survival horror shooter." | sprawling 20% / 21% / 4; compact 24% / 27% / 4 | sprawling never; compact clock 322 s | 1, "at a silhouette that ran off" | 0 and 0; their count 6 to 2 and 6 to 0 | none |
| D | `0168bd22` (`a44c42a8` merged) | exposed (cut), compact (builder, then B) | "Not yet a good survival horror shooter." | exposed 28% / 43% / 2; compact 11% / 32% / 5 | 12:14 and 11:12 | 1, "at nothing, to try it" | 0 and 1; 2 and 5 spent | none; the goal learned at 17:50 of night 2 |
| E | `c2f673c9` (the build of 09:12Z) | exposed (cut), sprawling (door) | "Not yet a good survival horror shooter." | exposed 35% / 32% / 1; sprawling 23% / 5% / 3 | 16.0 and 12.3 min | 4 in 40 min; the first "at a dark animal lying down; it rose and came at me" | 1 and 1; 3 more after 3 gone in the scene, and 5 | none |
| F | `c2f673c9` | compact (cut), sprawling (builder, then B; cut at 17.8 min) | "Not yet a good survival horror shooter." | compact 10% / 20% / 4; sprawling 6% / 35% / 1 | compact at game minute 18.5; sprawling never (its station was dead) | 1, "at nothing in the dark, to learn the rifle" | 0 and 0; 4 and 2 spent | none |
| H | `ffb56824` (the build of 11:40Z) | sprawling (cut), exposed (door) | "Not yet a good survival horror shooter." | sprawling 0% / 34% / 5; exposed 0% / 31% / 6 | sprawling never; exposed 371 s | 12 in exposed; "heard no animal die from my fire" | 3 and 3; 4 and 4 spent | none; "one job of seven done" |
| first night | `31ba276` | a thrill park and a careful park, scripted | "It was frightening for one minute and then dark and confusing for forty-five." | not counted | never | none | 4 and 2 | none |
| second night | `03a8d81` | the same kinds, seed 2 | "Of the 45 minutes I spent in the night, it was frightening for about one, during the opening." | not counted | never | none | 0 and 3 | none |
| fifth night | `2df22c1` | the same kinds, seed 2 | "In A the night led: box switched on at 2:20 from the map, rifle at 4:40, a member with me by 6:30." | not counted | 4:40 from the map in A; "none in 15:00" in B | none named | 1 and 3 | none |

Across the seven strangers' fourteen reference nights: no ending reached, 24 shots fired and none seen to kill anything, 12 deaths (6 of them H's), and every stranger's first line is the same sentence.

## 2. The owner's measure, word by word

"Basically it needs to play as a good survival horror shooter even if I just make some prebuilt park." (`/home/user/trees/night-core/docs/owner-notes.md:54`)

### Survival

- A (`breach-a/README.md:6`): "I was never short of anything." "A death cost a minute's walk back from the door. The detail counter never moved (5/6 in one park, 3/6 in the other), and nothing ran low."
- B (`breach-b/README.md:6`): "I was never short of anything and never close to dying; the detail took every blow, and on the sprawling park there was nothing to take a blow from." Of its own park (`:194`): "the HUD promises five people who will take the hit, and none did."
- C (`breach-c/README.md:2`): "I was never short of anything and never hurt. My six guards were my health bar, and it emptied off-screen in four one-second bursts (night 1: 6 to 2; night 2: 6 to 0). After one shot I still had 23 of 24 rounds."
- D (`breach-d/README.md:4`): "I was never short of anything. Rounds went unused and the flare was never thrown. I was in danger only once all six of the detail were gone, and that danger killed me without showing itself."
- E (`breach-e/README.md:8`): "I was never short of anything. Rounds were never low (one bar of about 30 ticks, 4 shots fired in 40 minutes). I lost lives, but only by the script: every guard died at a relay ambush whatever I did, and my two deaths came from a shot I chose (exposed) and from nothing I could name (sprawling)."
- F (`breach-f/README.md:4`): "I never ran short of anything and was never in danger of losing. Six guards became one in compact and three in sprawling, all dying off-screen while I held E. Nothing ever hit me, and nothing told me I could die or what losing would mean."
- H (`breach-h/README.md:4`): "I was short of a weapon, never of rounds: no rifle for all of sprawling and the first 6.5 minutes of exposed. I was never in danger of losing: each death cost nothing I could see, and I woke at the start or at a station with full ammo."
- Earlier: "The restart costs everything and says nothing" (`first-night/README.md:72`); "It did not feel like a cost." (`second-night/README.md:55`).

### Horror

- A (`breach-a/README.md:7`): "5 A marks in 40 minutes." "All five came from sound or from a mark in the distance. I saw a killer once, a raptor already in the air, a moment before I died."
- B (`breach-b/README.md:7`): "two A marks in forty minutes, both on the exposed park (a feeding sound I steered around; a pack that came at my shot), none on the sprawling one." Of sprawling (`:57`): "Never afraid: the animals did nothing because there were none to meet." Of its own park (`:191`): "it was the most frightening four minutes of the day: my own animal at the door, my own animals killing me at the first building."
- C (`breach-c/README.md:3`): "4 A marks a night, all of them from sound (a hiss that grows, one music sting), not one from an animal I could see coming. The dark, the rain and the red light work. The worst things I saw were bodies, found after the fact."
- D (`breach-d/README.md:5`): "2 A marks on exposed, 5 on compact. The fear that worked was seen: the T. rex over the map at my feet, eyes low in the dark. The rest was hearing my lives die off screen."
- E (`breach-e/README.md:9`): "4 A marks in 40 minutes (exposed 1, sprawling 3). Both nights hit hard at the relay ambushes: rising hiss, then raptors standing up with lit eyes. Between ambushes I felt dread for minutes at a time, but nothing threatened me in those minutes."
- F (`breach-f/README.md:5`): "Fear came from sound. The raptors I could see stood still like statues, and I walked into one's head"
- H (`breach-h/README.md:5`): "5 A marks on sprawling and 6 on exposed. They came from rising hisses and from three silent raptors standing under the waypoint with glinting eyes, and that part works. But every death came about 1.3 s after `animal.tell`, by something I never saw, with no word on screen."
- Earlier: "It was frightening for one minute and then dark and confusing for forty-five." (`first-night/README.md:43`)

### Shooter

- A (`breach-a/README.md:8`): "one shot in two parks" "at fence lamps I took for eyes. The rifle came at minute 15 in compact and minute 19 in exposed, and nothing came at me after that." And (`:5`): "carried the rifle without needing it".
- B (`breach-b/README.md:8`): "the rifle was for nothing on one night and for making things worse on the other; I fired four shots, one at a bush that called the pack, three into bodies."
- C (`breach-c/README.md:4`): "in night 1 I had no rifle for 20 minutes. In night 2 the rifle appeared at 5:22 and I fired it once, at a silhouette that ran off. The rifle was for nothing."
- D (`breach-d/README.md:6`): "the rifle came 12:14 (exposed) and 11:12 (compact) after the door, after the packs had already done their work. I fired once, at nothing. The rifle was for nothing."
- E (`breach-e/README.md:10`): "the rifle came late (16 min in exposed, 12 min in sprawling). It mattered once, and then it made things worse: my first shot woke a dilophosaur that killed my last guard and me. In the ambushes the guards had died before I could aim."
- F (`breach-f/README.md:6`): "I fired once, at the dark. Guards I never saw killed every raptor that attacked. The rifle was for nothing."
- H (`breach-h/README.md:6`): "I fired 12 shots in exposed and heard no animal die from my fire. Targets vanished from the next frame. Shots drew more hissing. I could not tell what the rifle was for."
- Earlier: "no shooting; no raptor jumped at me after the tunnel that I saw." (`first-night/README.md:127`)

### On a prebuilt park: two parks, one night

- A: "The same night twice, in a different arrangement." (`breach-a/README.md:105`)
- B: "Not the same night twice" (`breach-b/README.md:111`), because exposed started it far from the work; on both nights, "I walked lawns and paths in the dark."
- C: "They played as the same night twice in a different order." (`breach-c/README.md:98`)
- D: "The two parks played as the same night." "I cannot tell which park the game thinks is good." (`breach-d/README.md:11`, `:229`)
- E: "the two parks were different nights, but not because of their layout." (`breach-e/README.md:16`)
- F: "sprawling was the same night spread wider." (`breach-f/README.md:16`)
- H: "Both nights looked and played like the same night twice" and "Layout mattered only as distance." (`breach-h/README.md:25`)

## 3. Minute to minute

Every account gives the same order. The opening plays (paused until a click), the claw takes the man at the console, and the tunnel catches the player at least once (all seven name a restart under the EXIT sign or at the tunnel mouth). The door shuts, the bite plays outside, and the map is taken. Then come walks to a relay, a hold of E, more walking, a station entered by walking into it (rifle and flare with no word, or nothing), another relay, and the cut at twenty minutes.

Legs between things to do, as each counted them: A 19 s to 808 s; B 0.8 to 12.5 min; C 75 s to 450 s; D 1:00 to 8:39; E 2 to 11 min; F 80 s to about 510 s; H 750 s between its two relays on sprawling. Holds of E: A about 30 s; B 9 s to about 60 s; C 3 s to 38 s; D 8 s to about two minutes; E 10 s to 45 s; F 7 s to 29 s; H 3 s to about 70 s.

Asked what they were doing at minutes 2, 5 and 10 (A and E kept no such answers):

- B (`breach-b/README.md:49`, `:87`): "I follow the red diamond because it is the only made thing that looks like an instruction." "I am throwing switches the diamond finds, because the first one made a sound; nothing says how many or what they open." "find the next switch; the map says the rings are south-west and I can't make my feet go south-west."
- C (`breach-c/README.md:44`, `:51`, `:88`): "walk to the red bolt mark, because it is the only mark on screen." "I don't know. Something saved at the H building, and I'm following the red chevron because it's the only pointer left." "hunting for the second relay box somewhere in this pen."
- D (`breach-d/README.md:73`, `:85`, `:154`): "walk to the red lightning diamond, which I guessed was something broken to fix." "get to the red lightning box and do something to it with E" "follow the blue line west to the ringed circle, switching on the red lightning boxes on the way; I knew from the map's ink and the icons."
- F (`breach-f/README.md:42`, `:80`): "I know this only from the marks and the edge chevron, and nothing says why or how many." "It led to a dead station, and I don't know what wakes it."
- H (`breach-h/README.md:52`, `:53`): "get past the raptor pack to the chevron with no weapon; I knew it from the chevron only, and I had no idea where a rifle was." "find a weapon before passing the three raptors; I knew it only from having none."
- Fifth night, park A (`second-night/README.md:234`): "I know because each stop on the ink has given me something."

Best and worst moments, each in their words (frame names left out):

- A (`breach-a/README.md:10-11`). Best: "the T. rex biting a raptor over the map at my feet"; "a raptor leaping out of the dark at my face"; "the relay lever swinging up with a loud `relay.on` after a long hold". Worst: "six red lamps on the strongpoint door that never changed"; "death with no screen, no word and no detail member, just the door plaza again"; "holding E at a relay while nothing on screen moved".
- B (`breach-b/README.md:10-11`). Best: "the T. rex biting a raptor at the door"; "the six-lamp board that finally told me the goal"; "the pack in flare light after my shot". Worst: "holding E at a switch for up to a minute with nothing moving on screen"; "twenty minutes of dark lawns with no animal on the sprawling park"; "running into the sea because I could not read which way the map's red mark faced".
- C (`breach-c/README.md:7-8`). Best: "a hiss, three deaths, then I look down at a dead raptor and a dead guard at my feet"; "A triceratops looms silent beside the relay"; "For one frame a guard's face fills the screen as she takes the hit". Worst: "three guards die in one second while I hold E facing a tree, and I see nothing"; "I walked 20 minutes of sprawling with no weapon and no idea what the white funnel mark was"; "I circled the fences round one pen for 5 minutes".
- D (`breach-d/README.md:16-24`). Best: "I look down to take the map and a T. rex stands over me, jaws open"; "the door wheel turns and the raptor is in the porthole"; "two pairs of orange eyes low in a black field, a hiss, and my bare fists come up". Worst: "with nothing on screen. All six lives spent while I walked, unarmed, and saw no one"; "a black meadow and a floating icon, with no animal seen or heard for ten minutes"; "the goal's door is barred with no word why. Then I die to a pack I only hear, and stand somewhere else with no word that I died".
- E (`breach-e/README.md:13-14`). Best: "three raptors upright round the relay, eyes lit"; "a dilophosaur's frill filling the screen after my own shot"; "the T. rex taking a small dino at the door with the map at my feet". Worst: "about five minutes walking into something I could not see while the chevron pointed straight through it"; "the relay ambush plays out the same whatever I do, and my view is thrown onto a dead guard"; "the first station opened and saved but gave me nothing, and said nothing about why".
- F (`breach-f/README.md:8-9`). Best: "a red-eyed raptor at the edge of a red wash while I hold a relay"; "three open-mouthed raptors waiting under the relay mark"; "heavy footsteps passing me in black grass, never seen". Worst: "the fight at the relay happens behind my back and ends without me, two guards gone and only their bodies to see"; "a relay with all five lamps lit can still not be done"; "My hands go up against fences and walls that nothing names, so I stand still pressing W".
- H (`breach-h/README.md:8-9`). Best: "the horned dino chomping a gallimimus at the door"; "The map's circle zooming in on me"; "Three raptors watching me in a row". Worst: "death with no warning I could answer and no word about where I woke"; "A relay that only answers from one face of its box"; "A whole night with no rifle, where E at the station did nothing".

Five of the seven (A, B, D, E, H) name the bite at the door among their best. Six (all but B) name a death or a lost life among their worst, and five of those (A, C, D, F, H) one they did not see happen.

## 4. What was changed after each pair, and what the next strangers said about it

**After A and B** (rulings R113 to R117 and R119; builds 07:46Z to 09:12Z). C and D played the build of 08:31Z. It had the bar, the arrow, the edge chevron, the packs at relays, the horn and the detail as lives, but not the waking line, the numbered map or the lives row (STATUS), and a merge fault drew every station shut and dark until 09:12Z (`docs/status-builds-2026-12-18.md:7`).

- Holding E fills a bar (08:23Z). C: "The bar fills, and `relay.on` plays at 2.5." (`breach-c/README.md:134`) D: "a bar and a lamp row filled while I held; but the hold let go by itself near the end" (`breach-d/README.md:281`).
- The map's mark for you as an arrow, and a chevron at the screen's edge (08:23Z). C: "the arrow is readable and a chevron is always on screen." but "The red chevron reads as decoration when the target is behind you" (`breach-c/README.md:153`, `:104`). D: "the red arrow read in one look" (`breach-d/README.md:289`).
- An animal by every errand, a lab raptor pack near every relay, the horn when a hold starts (R113, R115, R117; 08:31Z). C: "Packs hissed and chittered in both parks, and I found their dead. I never saw a living one." (`breach-c/README.md:162`) D: "Met on compact: the hold was short when nothing came and packs arrived while I held" and "Not met on exposed: ten minutes with nothing seen or heard against the 90 s cap" (`breach-d/README.md:298`, `:296`).
- The detail as lives from the tunnel door (R116; 08:31Z). C: "Every other death I only heard and counted." (`breach-c/README.md:161`) D: "All six lives went on compact by 11:10, two on exposed, each known only by a shout." (`breach-d/README.md:9`)
- The goal on the map (R114; the numbered map came at 09:12Z, after their build). C "could not answer the minute-two question from the map." (`breach-c/README.md:159`) D: "I pieced it from icons and blue ink, and understood it at 17:50 of night 2 from a four-lamp board I passed by chance." (`breach-d/README.md:8`)

**After C and D** (R121 to R123; builds 09:26Z to 10:25Z). E and F played the build of 09:12Z. It had the changes made after A and B (stations lit again, the lives row, the numbered map, the waking line) but came "before those four changes" (STATUS): the rifle on the way (R122), counted rounds (R121), a life spent in front of you (R123) and a pack seen coming. H, on the build of 11:40Z, is the first to have R121 to R123.

- Stations lit, the rifle at one (09:12Z). E: "the first station opened and saved but gave me nothing, and said nothing about why" (`breach-e/README.md:14`). F: "never in sprawling, where the one station I reached was dead" (`breach-f/README.md:6`).
- The lives row, the one spent outlined and named (09:12Z). E: "Still bursts: 2 guards in 0.5 s (exposed), 3 in 4 s (sprawling)." and "so I saw faces, after the fact." (`breach-e/README.md:102`) F: "the fight at the relay happens behind my back and ends without me" (`breach-f/README.md:9`).
- The numbered map and the board at each relay (09:12Z). E: "They stayed printed after I did relays, so I never knew which ones were done." (`breach-e/README.md:47`) F: "I saw no count. The map dots were numbered, and one ring turned hollow after the first relay" (`breach-f/README.md:144`).
- The waking line (R119, 08:49Z). E met it at both deaths (YOU WAKE AT THE STATION, `breach-e/README.md:116`). H, at 1 to 8 frames a second, met none: "Death: a red screen, then the same picture from somewhere else. No words." (`breach-h/README.md:41`)
- Rounds counted out (R121). H: "I never noticed it. I fired 12 shots and the tick bar barely moved." (`breach-h/README.md:88`)
- The rifle on the way to the second errand (R122). H: "not met in sprawling. After my first relay the chevron led down the pack's road, and every station there was dead." In exposed: "I reached the rifle by running through, not by following." (`breach-h/README.md:89`)
- A life spent in front of you, about two seconds (R123). H: "I never saw one step in, and the view never turned to a guard." and "My gaps between frames (8-15 game s) could hide a 2-s moment, so I cannot rule it out." (`breach-h/README.md:90`)

**After E and F** (R125, R126; builds 10:17Z to 11:40Z). H played the build of 11:40Z: one mark in the air, the hold asked from every side, animals that look alive, a raptor that rears before it leaps. R125 (the leaper seen for two seconds first) was built only at 14:09Z.

- One lead (R126 a). H: "mostly met. There was one white chevron plus edge arrows, and no command-center bracket. But red diamonds still hang over relays" (`breach-h/README.md:93`); "The waypoint chevron often sat over empty ground or behind a wall" (`:38`).
- The hold asked from every side (R126 d). H: "A relay that only answers from one face of its box" (`breach-h/README.md:9`). STATUS adds "although that was mended on the build played".
- Animals that look alive; a waiting pack turns to you (11:40Z). H: "The trio in a row never moved while I watched." (`breach-h/README.md:77`)
- The chevron round fences (10:17Z). H: "nothing invisible stopped me for long." (`breach-h/README.md:67`)

**Since H's build** (R126's addition of 12:46Z, R129; builds 12:40Z to 15:39Z): taking the first rifle is seen and heard; the map and the screen cross out each job done; your death holds what killed you for two seconds; the first raptor of a pack stands two seconds in view before it crouches (R125); the lead goes first to the relay that wakes the rifle's station, then to that station; the chevron stands only where E or a door does something; the diamonds over relays are gone; a round that lands is seen to land; a spent member lies as a body. R129 (a death costs a member for good, the last one costs the night, the door's relay is job 1, no pack waits on the way to the first rifle, the row of faces starts whole) is ruled, and STATUS does not list it as live. No stranger has played since, so no stranger has said anything about these yet.

### What moved and what never did

| | A, B | C, D | E, F | H |
|---|---|---|---|---|
| Lost, share of a night | 29 to 66% | 21 to 43% | 5 to 35% | 31 to 34% |
| A marks a night | 0 to 3 | 2 to 5 | 1 to 4 | 5 to 6 |
| Raptors seen alive | A: one in the air as it died; B: a pack in flare light after its shot | C: none; D: eyes, and one in the porthole | E: upright at relays; F: still, like statues | a still trio; one gone in the next frame |
| First weapon | 15 to 19 min; B's sprawling rifle unseen | about 5 to 12 min, or never | 12 to 18.5 min, or never | 6.5 min, or never |
| Verdict | the same sentence | the same | the same | the same |

What never moved, in their words:

- Shortage: "I was never short of anything" (A, B, C, D, E, each in its survival line); "I never ran short of anything" (F); "I was short of a weapon, never of rounds" (H). No stranger ran low on rounds; C ended a night with "23 of 24 rounds".
- The rifle's purpose: "carried the rifle without needing it" (A); "The rifle was for nothing." (C, D, F); "for making things worse" (B); "It mattered once, and then it made things worse" (E); "I could not tell what the rifle was for." (H).
- The cost of death: "A death cost a minute's walk back from the door." (A); "and stand somewhere else with no word that I died" (D); "nothing told me I could die or what losing would mean" (F); "each death cost nothing I could see" (H).
- Deciding anything: "The layout decided how long I walked between nothing and nothing, not what I had to do." (`breach-a/README.md:115`); "In neither park did I choose a route. I followed one mark at a time." (`breach-c/README.md:98`); "I never chose a way, I followed the ink." (`breach-d/README.md:231`); "two strong scares that happen to me and not because of me" and "every guard died at a relay ambush whatever I did" (`breach-e/README.md:7-8`); "the fight at the relay happens behind my back and ends without me" (`breach-f/README.md:9`). The choices they did record are few, and all are about whether to pass near an animal: "Chose the relay on the far side to keep away from it." (`breach-b/README.md:78`); "I stayed crouched and moved off" (`breach-a/README.md:86`); "decided to sprint through under the chevron with 4 detail." (`breach-h/park2-exposed.md:11`); and E's death "from a shot I chose".
- What partly moved: knowing the goal. A never learned what opens the strongpoint door. B learned it at minute 18 and D at 17:50, both from the door's board by chance. E "never learnt what opens the way out" (`breach-e/README.md:112`). H read the numbered dots at once as "three jobs to do, none done" (`breach-h/park1-sprawling.md:11`).

## 5. The five changes each stranger asked for, grouped

Place and reading means what the player sees, reads and walks into; it can be mended under any design. What the game is means what the player has, meets, does and loses. An ask with both parts is split between the groups. Each stranger's list is at the top of its README (A lines 8 to 10, B 16 to 22, C 9, D 26 to 32, E 15, F 10 to 15, H 10 to 12).

**Place and reading**

- Say the goal and count what is done (7 of 7): A1 "say the night's goal once in words, and turn one door lamp green for each relay switched on"; B2 "it says what opens the way out and how many of them there are, and a count on screen goes up each time one is done"; C4 "one line tells me what the night wants (relays left, then where)"; D2 "At the door the night says what it wants: four relays, then the strongpoint."; E4 "the map shows which relays are done and what is left before the way out"; F5 "draw where the night ends on the map so the errands lead somewhere"; H5 "Tick a job off on screen the moment it is done."
- The hold reads (4 of 7): A2 "while E is held at a relay, fill a bar and make the relay loud"; B3 "Holding E at a switch fills a bar in a few seconds, the same at every switch"; F3 "show the seconds left while I hold, and say on screen when an attack has undone the hold."; H2, a relay that answers from any side within reach.
- The marks and the way (5 of 7): A5 "light the walk: lit paths and landmarks you can steer by"; B4 "a marker for the next switch stays on screen at any distance"; C4 "each mark is named the first time I see it"; C5 "a relay's mark stays visible up to its box"; E3 "nothing I cannot see blocks a walk, and the chevron never points through a fence"; F2 "say in one line at the bottom what it is and what to do there."; F4 "a lit path to the next mark".
- A death and a door say what happened (3 of 7): D4 "A death shows what killed you, holds for a beat, and says where you woke. A barred door says what it is waiting for."; E4 "a death says what killed me"; H4 "Say on screen that I went down and where I woke".
- A station says what it is (3 of 7): C2 "the station says what it is at its door"; E2 "or the empty station tells me in one line where the armory is"; F5 "Tell me why a station is dead and what wakes it".

**What the game is**

- The rifle early (6 of 7): B5 "You carry the rifle out of the tunnel"; C2 "gives me the rifle on E, and the first one is within two minutes of the door"; D3 "The rifle is in your hands before the first pack finds you"; E2 "I have the rifle before my first relay"; F1 "Put the rifle in my hands within the first minute"; H1 "Put the rifle in my hands, or point at the station that holds it, in the first minute".
- Something comes at you that you see and shoot (6 of 7): A4 "send raptors at you across open ground where you can see them coming and have to shoot them."; B5 "the first animal you meet is one you can shoot at, so the first shot is a choice and not a startle at a bush."; C3 "something with teeth shows itself in my flashlight in the first few minutes and comes for me"; E1 "the pack a relay calls comes at me where I can see it"; F1 "send the raptors that rush a relay at my face where I can shoot them"; H3 "Make a raptor's attack something I see coming and can shoot".
- The detail's hit is seen, and your play bears on it (5 of 7; A3 and D1 ask only to see it, which is reading): A3 "have a detail member appear, take the hit, cross out their portrait and say so"; C1 "when the guards save me I see the raptors come and the guard step in front of me, and I can shoot back"; D1 "When a guard takes a hit for you, you see it happen in front of you"; E1 "my shots decide whether a guard dies"; F1 "with a guard stepping in only when I miss."
- Something on every walk (4 of 7): B1 "an animal you can see or hear is between you and where you are going, and you have to wait, go round or shoot."; D5 "The walk between relays always has something on it"; E5 "so the dark carries a threat and not only a wait."; F4 "something heard or seen about once a minute".
- A death costs something (2 of 7): A3 "so that each death costs something."; H4 "make going down cost something I can see."
- The hold as a fight (2 of 7): A2 "so the 30 seconds play as a standoff and not as a fault."; C5 "the hold is short, unless something hunts me while I hold."

Built or ruled since, as STATUS and the rulings say: the goal and count (R114; the board at 09:12Z; the jobs crossed out at 15:39Z); the hold (the bar at 08:23Z, every side at 11:40Z, R115); the marks (R126); death and waking (R119, R126 f); the rifle (R122); seen attacks (R125, 14:09Z); the detail's hit (R123); the walks (R113 b, R126 e); the cost of death (R129, not listed as live). A word at an empty station was "Not yet built" in STATUS at 10:25Z; R126 (b) since has a dead station answer E by pointing, with no words.

## 6. Caveats on the instrument

- **Who played.** Each stranger is an agent driving a headless Chromium on a shared worker over ssh, one command at a time, deciding from a screenshot and from `op=heard`, a list of the sounds started. D: "What I heard came from `op=heard` (the name of each sound started, its loudness and side), not from a speaker." Every A mark "from sound" was a cue name read after a batch of moves, with its loudness as a number. A name like `member.die` says what a person would have to guess.
- **Frame rates.** A 12 to 15; B 9 to 12.5, and 6.3 with a flare and bodies on screen; C 7.4 to 17.8; D 3.3 to 37 ("-1000 px turned half a circle at 37 frames a second, -400 px barely moved at 5"); E 10.1 to 28.5; F 11.0 to 14.9 outdoors, 2.59 when another stranger shared its worker, 1.28 in the builder; H 1.05 to 7.8 at load 38 ("The game clock seemed to slow with the frame rate."). The earlier nights ran at 2.4 to 6.
- **No pause; reading on the game's clock.** A: "Each remote op costs 2 to 5 game seconds". D: "Each command to the browser cost about ten game seconds (an ssh round trip; the game does not pause while I look at a frame)." E: "Game time runs in real time while I decide, and an ssh round trip costs 2 to 4 s, so I reacted later than a person would." H: "Escape never paused the game in this browser." and "Every look at a screenshot cost about 8-15 game seconds." STATUS, after H: "From here strangers can pause while they read."
- **Tool faults.** C: "`op=hold&k=e` did not register as holding E for the game", and its filter hid `animal.step` for much of night 1. C and D turned by different amounts for the same mouse travel. E's `op=hold&k=w` gave no steps (it may have been the unseen block). H heard the hold stop with E held: "This is the game or `hand.ts`". H fired some shots by a reflex script chosen ahead of time. C and D played while every station drew shut and dark.
- **What they knew.** A used a commit title it saw ("1256 px faces the other way"), and it was wrong for its build. B listed the folder names under `docs/play/`. E read three lines of another lane's report after playing and before writing. The second and fifth nights' players had read STATUS's rules first: "so I knew more than a stranger would" (`second-night/README.md:3`). Each stranger read the strangers before it only after writing its own verdict.

What this makes unreliable:

- **Lost and bored shares.** Command lag stretches every stretch. D: "My controls lag about ten game seconds a move, which inflates L." A: "every stretch here runs longer than a person at the keys would take." H's 0% bored is because it was "always lost or fleeing" at 1 to 8 frames a second.
- **Anything timed in seconds.** This covers the tunnel catches (A, D, F and H put them down to reading time or lag) and the deaths about 1.3 s after `animal.tell` (H: "The cause is likely my 1-4 fps and 8-15 s reading gaps against a tell-to-kill of 1.3 s."). It covers whether a member's two-second moment, the death hold or the waking line was on screen (B: "the moment of a member taking the hit fell between two frames at 6 fps"; H's frames missed the line E saw). It covers hits at 2 to 4 frames a second (H: "4 clicks gave 2 shots at ~2-4 fps"), hold lengths where the tool dropped E, and some presses of E that "did nothing".
- **No ending in twenty minutes.** With every move slow, a person at the keys would walk further in twenty minutes. How much further is not measured, so whether a person reaches an ending is unknown.
- **H's six deaths,** by its own account.

What does not depend on the instrument: the verdict sentence; counts of rounds, shots and relays; that no shot was seen to kill; what was never on screen at all (no words for the goal, no count before 09:12Z, which stations armed and which gave nothing); that two parks played as one night; and the minute answers, which record what each stranger believed it was doing.
