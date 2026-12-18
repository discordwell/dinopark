**Not yet a good survival horror shooter.** Stranger C, 2026-12-18, build a44c42a8, from `/test/`, two nights of 20 game minutes each, neither one ended.
**Survival:** I was never short of anything and never hurt. My six guards were my health bar, and it emptied off-screen in four one-second bursts (night 1: 6 to 2; night 2: 6 to 0). After one shot I still had 23 of 24 rounds.
**Horror:** 4 A marks a night, all of them from sound (a hiss that grows, one music sting), not one from an animal I could see coming. The dark, the rain and the red light work. The worst things I saw were bodies, found after the fact.
**Shooter:** in night 1 I had no rifle for 20 minutes. In night 2 the rifle appeared at 5:22 and I fired it once, at a silhouette that ran off. The rifle was for nothing.
**B (bored):** night 1 about 4.1 of 20 min (20%), night 2 about 4.7 of 20 min (24%): walking in the dark toward a mark, and holding E against a relay box for 30 to 40 s.
**L (lost):** night 1 about 4.2 min (21%), night 2 about 5.3 min (27%): bumping round a station I couldn't enter, and circling pen fences for a relay box whose mark disappears when you get close.
**Best:** a hiss, three deaths, then I look down at a dead raptor and a dead guard at my feet (`n2-113`, `n2-114`). A triceratops looms silent beside the relay (`n1-060`). For one frame a guard's face fills the screen as she takes the hit (`n2-119`).
**Worst:** three guards die in one second while I hold E facing a tree, and I see nothing (`n1-078`, `n1-080`). I walked 20 minutes of sprawling with no weapon and no idea what the white funnel mark was (`n1-026`, `n1-028`). I circled the fences round one pen for 5 minutes (`n2-137`, `n2-145`).
**Five changes:** (1) when the guards save me I see the raptors come and the guard step in front of me, and I can shoot back; (2) the station says what it is at its door, gives me the rifle on E, and the first one is within two minutes of the door; (3) something with teeth shows itself in my flashlight in the first few minutes and comes for me; (4) one line tells me what the night wants (relays left, then where) and each mark is named the first time I see it; (5) a relay's mark stays visible up to its box and the hold is short, unless something hunts me while I hold.
Counts per park, timelines, findings in the order met, and my reading of this morning's verdicts and R113 to R119 follow. Frames are `n1-NNN.jpg` (sprawling) and `n2-NNN.jpg` (compact) in this folder.

---

## How I played

Cold, from `/test/`, in a held headless Chromium on dinopark-w3 (1280x800), driven by `remote-hand.sh sc` with real keys and mouse. Every move came from a screenshot and from `op=heard`. Before writing this verdict I had read only `docs/owner-notes.md`, the first twelve lines of `STATUS.md`, the header comments of `hand.ts` and `remote-hand.sh`, and the lines of `asks/proofa.md` below ROUND EIGHT (there were none). I broke none of the reading rules. Times are the game clock from `op=clock`, in seconds. Frame rate on the worker (`op=fps`): 7.4 at the paused cut, 8.7 in the tunnel, 17.8 outside (night 1, 302 s), 13.2 paused at the door (night 2).

Two caveats on my own instrument:
- `op=hold&k=e` did not register as holding E for the game: 15 s of it at a relay drew no bar, while `op=keydown&k=e` plus a wait filled the bar at once. My first "E does nothing" at relay 1 (night 1, about 170 s) was probably the tool and not the game. After that I used keydown.
- I filtered `op=heard` with `grep -v step` for much of night 1, which also hid `animal.step`. So "no animal heard" in night 1 means no hiss, call, roar, chitter or feed. A footstep could have slipped past.

## Night 1: sprawling, from the cut

| Count | What happened |
|---|---|
| Door to map in hands | The door shut at about 93 s and the map was in my hands at about 100 s: one E press. The map is held up for about 4 s, then put away. |
| To the first thing switched on | Relay 1 came on at about 215 s, about 2 min after the door. About 40 s of that was me working out how to hold E (partly the tool, see above). |
| To the first weapon | Never, in 20 min. |
| First shot | Never. |
| Did shooting matter / short of rounds | No. Not applicable. |
| Holding | Relay 1 took about 3 s of real holding. Relay 2 took about 17 s of real holding over three goes, and the bar kept its progress. While I held relay 2 (993 to 1006 s), a pack came from the left and three guards died in about one second. I saw neither the pack nor the guards. |
| Longest stretch with no animal seen or heard | About 100 s to about 750 s, roughly 11 min (footsteps excepted, see the caveat). |
| Walking between things to do (by the clock) | Door to relay 1: about 120 s. Relay 1 to the station (the "H" building): about 330 s. Station to relay 2: about 250 s, about 90 s of it lost. |
| Anyone with me | No living person all night. In the cut, a guard waves and one detail icon is crossed out. After that, only the "YOUR DETAIL n/6" line, which dropped 5 to 2 at about 1005 s. Not one body. Near relay 2 there were three dead raptors in a heap beside a rifle on the ground (`n1-091`, `n1-093`). E on the rifle did nothing. |
| Ending | None in 20 min. |

Timeline:
- 8 s: paused on the cut (`n1-002`). Clicked: a claw through the dome, CALDERA and BREACH on the screens (`n1-003`).
- 28 s: "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN." (`n1-004`). The chitter "ahead" never stops.
- About 50 to 56 s: running down the tunnel, the screen went red and I was back at the tunnel mouth with the detail still 5/6 (`n1-006`). Nothing said why. **L, about 10 s.** I believe the raptor caught me and the scene started over.
- 85 s: "HOLD E TO SHUT THE DOOR". I held it and the STAFF door shut (`n1-009`).
- 98 s: outside. A big striped dinosaur kills a small one right in front of me, beside a red diamond with a white lightning bolt on a lamp post. "PRESS E TO PICK UP THE MAP." (`n1-010`). I first read the red bolt as "a power fault here".
- 100 s: the map, a postcard reading "CALDERA, WISH YOU WERE HERE", with a red arrow and dark-blue ink rings joined by lines (`n1-011`). I read the blue as "things to do". A red "<" sat at the left edge of the screen. It did not move when I turned 400 px, so for the next 8 min I took it for decoration (`n1-012`).
- 2:00, what am I supposed to be doing: walk to the red bolt mark, because it is the only mark on screen.
- 143 to 215 s: at the mark, a box on a pole with a red lever and a red bolt triangle (`n1-015`). "HOLD E" showed even while I faced away (`n1-017`). Facing the box, a bar filled (`n1-020`) and a lamp lit above (`n1-021`).
- 246 s: held M for the map. After about 3 s it zooms a circle round me (`n1-023`).
- 250 to 370 s: walking, then running, toward a white funnel-over-a-bar mark in black rain (`n1-026`, `n1-028`). **B, about 2 min.** 5:00, what am I supposed to be doing: walk to the white funnel, the only mark that shows a direction, and I don't know what it is.
- 370 s: a row of red dots under the mark. I took them for eyes and slowed to a walk (**A, seen**, mild). They were lights on buildings (`n1-030`).
- 435 to 600 s: a building with big "H →" signs (`n1-037`), which I read as a helipad or hospital and maybe the way out. I walked into its walls (`n1-040`) and heard `door.open` and `station.save` twice, but saw no words and no prompt. **L, about 2.5 min:** I didn't know whether I'd been inside, what had saved, or what to do here.
- About 590 s: turning, the red "<" flipped to ">" and then to a "V" in the air ahead (`n1-044`, `n1-048`). So it is a pointer: it had pointed behind me all along.
- 10:00, what am I supposed to be doing: I don't know. Something saved at the H building, and I'm following the red chevron because it's the only pointer left.
- 650 s: map (`n1-051`). 700 s: stuck running into a tree trunk for 12 s (`n1-055`). **B, about 1 min.**
- 725 s: a second red bolt mark beside fence posts and "03" signs (`n1-056`). 750 s: the first animal since the door, a dark four-legged silhouette walking across, silent (`n1-058`). I stopped to watch (**A, seen**, mild).
- 800 s: a triceratops right in front of me at the relay post, silent until close (`n1-060`). I backed off (**A, seen**). It wandered away.
- 834 to 846 s: hiss, call, roar and charge from the right, then `member.shout`. I saw nothing and the detail stayed 5/6. I took the striped panel of a tilted "03" sign for a rifle in my hands (`n1-063`).
- 900 to 990 s: the relay mark sits over a pen with a striped-roof viewing platform. I found the box by a tree (`n1-073`), with `animal.feed` at full loudness the whole time and the feeder never seen. **L, about 1 min.**
- 993 to 1006 s: holding E at the box, the bar at 15% (`n1-078`). A hiss from the left rose for 10 s (0.49 to 2.0), then calls, chitter, three `animal.die`, two `member.shout` and two `member.die`. The detail went 5/6 to 2/6 in one second. I let go and turned: nothing there (`n1-080`) (**A, heard**).
- 1015 to 1110 s: the tool's `op=hold` failed for 15 s. With keydown, relay 2 came on at about 1110 s (`relay.on`, loudness 2.5) and the chevron turned white (`n1-088`). I read white as "go here next" and red as "relay to fix". **B, about 1 min** of holding.
- 1140 s: three dead raptors and a rifle on the ground by a red-lit "CALDERA RESE[RVE]" building (`n1-091`, `n1-093`). E did nothing.
- 1192 s: following the white V into empty dark (`n1-096`). I stopped at 20 min.

## Night 2: compact, at the door

| Count | What happened |
|---|---|
| Door to map in hands | One E press, about 2 s after unpausing. |
| To the first thing switched on | Relay 1, ten steps from the door, came on at about 104 s, 75 s after the map. Most of that was turning: the mouse turn per drag varied a lot, and I overshot twice. |
| To the first weapon | 322 s, about 4 min 55 s after the map. I ran past a red-lit station with stairs, heard `station.refill`, `door.open` and `station.save`, and a rifle was in my right hand and a flare in my left (`n2-116`). There were no words, no prompt and no E. |
| First shot | 930 s, at a distant dark animal near relay 3 (`n2-156`). `rifle.shot`, then three faint `step.sprint`: it ran. I saw no hit. Only after that shot did a strip of 24 ticks with a red diamond appear at bottom left, 23 of them still white (`n2-157`). |
| Did shooting matter / short of rounds | No and no. |
| Holding | Relay 1: about 7 s. Relay 2: about 32 s (23% at 7 s, 73% at 23 s). Relay 3: about 38 s. Nothing attacked during any hold in night 2. All the losses came while I was walking. |
| Longest stretch with no animal | Never more than about 3 min without one heard, because a feeding loop plays near the pens. Seen: about 376 s to about 700 s, roughly 5 min. |
| Walking between things to do | Map to relay 1: 75 s. Relay 1 to the station: about 220 s. Station to relay 2: about 450 s, about 290 of them lost. Relay 2 to relay 3: about 100 s. |
| Anyone with me | At 256 s, a dead guard (blue cap, gold badge) beside a dead raptor at my feet (`n2-113`, `n2-114`). At 376 s, for one frame, a guard's face filled the screen (a woman with a red headband) and the detail bar showed five crosses (`n2-119`). At about 750 s, a blurred seated person far off to the right who never moved (`n2-145`). At 1170 s, a guard's body in a pool of red with the screen tilted (`n2-170`). I never saw one alive in the world. |
| Ending | None in 20 min. Detail 0/6, three relays on, a fourth unvisited. |

Timeline:
- 7 s: paused at the door, the same scene as sprawling: the striped dinosaur with a small one in its jaws and the map at my feet (`n2-098`).
- 29 s: took the map, heard `radio.rollCall`. A relay stands ten steps away on the left (`n2-099`). Relay on at 104 s (`n2-104`).
- 2:00, what am I supposed to be doing: switch on the red bolt marks and walk to the white funnel mark. I know it only from the marks and from last night.
- 120 s: a white funnel and a white V over a low building (`n2-105`). The marks lay beyond it. **B, about 70 s** of running (170 to 238 s).
- 238 to 256 s: a hiss from the left, four times. Hands came up in front of me, which I took to mean "something near", and I stopped (**A, heard**). Then calls, steps, chitter, three deaths and two guard deaths, and the detail went 5 to 3 (`n2-111`, `n2-112`). I looked down and found the bodies (`n2-113`, `n2-114`).
- 5:00, what am I supposed to be doing: run to the white funnel, the mark I haven't reached. I think it is the way out.
- 322 s: rifle and flare, without a word (`n2-116`, `n2-120`).
- 356 to 376 s: the hiss again from the left. I turned toward it with the rifle up (**A, heard**). The guard's face (`n2-119`), then the detail went 3 to 1. No raptor seen at any point (`n2-122`).
- 420 s: map (`n2-124`). The funnel had gone. I decided the funnel marks a station, the place where the rifle and the save come from, because the same thing happened in night 1.
- 460 to 750 s: **L, about 5 min.** The second relay had the same props as night 1's: a tilted "03" sign, fence posts with red lamps and slack wire, a pen with a striped-roof platform, a CALDERA RESERVE sign. Its mark disappeared when I got near. The chevron flipped left and right while I circled, and fence and wire stopped me dead twice (`n2-128`, `n2-137`, `n2-145`). The rifle raised itself near the pen.
- 10:00, what am I supposed to be doing: hunting for the second relay box somewhere in this pen. I know it's here only because the mark was here before I got close.
- 776 to 865 s: relay 2, about 32 s of holding (`n2-149`, `n2-151`). **B, about 1.5 min.**
- 930 s: the first shot (`n2-156`, `n2-157`).
- 963 to 1085 s: relay 3 under a striped parasol, about 38 s of holding (`n2-165`). **B, about 2 min.**
- 1099 s: map (`n2-166`). The fourth relay was to the left.
- 1154 s: `sting.strike` and a faint roar from the left. I stopped and turned (**A, heard**). Orange eye-dots showed in a tree silhouette (`n2-169`).
- 1170 s: `member.shout` and `member.die`, detail 1 to 0, red tilted screen, a body in front of me (`n2-170`). I was not hurt. 1192 s: stopped at 20 min (`n2-172`).

## The two parks as nights

They played as the same night twice in a different order. Both used the same opening scene, the same animals heard (raptor packs, a feeder near the pens), the same kit of props at the second relay, the same postcard map, and the same marks. Compact was busier sooner: a relay at the door, the rifle at 5 min and not never, and a four-relay chain in a small loop. It was also harder on the detail: all six were dead by 19:30, against four of six in sprawling. Sprawling was mostly walking: about 2 min between the first two things to do and about 5 min to the station. Neither night let me tell whether the park was "good" or "bad". I saw no sign of the park's design in what the night asked of me. Did the layout matter, as the owner wants ("they have to go around the park")? In sprawling, yes, as distance: I crossed the map. In compact it mattered only as fences I bumped into. In neither park did I choose a route. I followed one mark at a time.

## Findings, in the order met

1. The tunnel reset (red flash, back to the mouth) says nothing about why it happened (`n1-006`). Owner: builder/look.
2. The white funnel mark is never named. It means "station" and I learned that by inference after two nights (`n1-026`, `n2-105`). Owner: look.
3. The red chevron reads as decoration when the target is behind you, because it sits still at the left edge however far you turn (`n1-012`, `n1-044`). Owner: look.
4. "HOLD E" shows when you're near a relay even if you face away. Holding then does nothing and the screen doesn't say to face the box (`n1-017`). Owner: gameplay.
5. The station is entered by walking past or into it. You get no prompt and no words, and the rifle and save happen silently (night 1: `n1-040`; night 2: `n2-116`). The test page says E works "at a station's door", but I never saw that prompt. Owner: gameplay/look.
6. Guards die off-screen in bursts of two or three within one second, and the only sign is a one-frame face and the counter (`n1-078`, `n1-080`, `n2-112`, `n2-119`, `n2-170`). Owner: actors/gameplay.
7. In two nights I never saw a living raptor. Packs are only sound (hiss rising 0.5 to 2.0 for about 10 s, then chitter). Owner: actors/sound.
8. Big animals are silent until close: the triceratops gave nothing until `animal.step` at 0.9 (`n1-060`). Owner: sound.
9. A relay's mark disappears as you approach and the box is hidden among pen props, which left me circling (`n2-137`, `n2-145`). Owner: look.
10. Relay holds of 30 to 40 s with nothing happening are dead time (`n2-151`, `n2-165`). Owner: gameplay.
11. The rifle lying by dead raptors (`n1-091`) can't be taken, so it reads as loot that is broken. Owner: actors/gameplay.
12. The ammo strip appears only after the first shot (`n2-157`), so before firing I didn't know I had 24 rounds. Owner: look.
13. Running into a tree or a fence stops you dead, with no slide along it (`n1-055`, `n2-145`). Owner: gameplay.
14. The mouse turn per drag varies a lot in one session (250 px went from about 90° to about 15°), which made aiming at a marker slow. Owner: browser/gameplay. This may be the low frame rate.
15. The rifle raises itself near pens and animals with no target in view (`n2-128`). I took it to mean danger, but it only ever came to nothing. Owner: gameplay.

## Against this morning's verdicts and R113 to R119

I wrote this after the verdict above was committed (8aaf726f). I read the first ten lines and the five changes of `breach-a` and `breach-b`, and R113 to R119. R119 is not in the build I played (a44c42a8). It is on `main` now.

### Stranger A (compact and exposed)

| A's finding | Me |
|---|---|
| 1. No ending; never learned what opens the strongpoint door; rifle not needed | **Met too.** I never saw the strongpoint at all. |
| 2. Never short of anything; the detail counter never moved | **Never short: met too. Counter: opposite.** Mine fell 6 to 2 and 6 to 0, and I never died. |
| 3. 5 A marks, all from sound or a distant mark; a killer seen once | **Met too**, and worse: in 40 minutes I never saw a living killer. |
| 4. One shot; the rifle at minute 15 (compact) | **One shot: met too. Rifle: opposite in compact** (5:22), but never came in sprawling. |
| 5. Compact B 17%, L 46% | Compact B 24%, L 27%: more bored, less lost. |
| 6. Best: T. rex biting a raptor at the map; a raptor leaping at the face; the relay lever and `relay.on` | **Met the first** (`n1-010`). **Did not meet the leap.** **Met `relay.on`**, as relief rather than reward. |
| 7. Worst: door lamps that never change; death with no word; holding E while nothing moves | **Lamps: did not meet** (never reached the door). **No word: met in the tunnel catch** (`n1-006`). **Holding: met** (30 to 40 s). |
| Change 1: say the goal at the map, a lamp per relay | **Not met.** No words, and no count I could read. |
| Change 2: a hold fills a bar and is loud | **Met.** The bar fills, and `relay.on` plays at 2.5. |
| Change 3: a member appears, takes the hit, portrait crossed | **Half met.** Portraits crossed; one face for one frame (`n2-119`). The rest happened off-screen. |
| Change 4: raptors across open ground to shoot | **Not met.** |
| Change 5: light the walk; relays drawn with a lightning mark | **Relay mark: met** (red diamond and bolt). **Walk: not met** (black rain, `n1-028`). |

### Stranger B (sprawling and exposed)

| B's finding | Me |
|---|---|
| 1. Two switches each, no ending | **Met too** (2 and 3 relays). |
| 2. Never short; on sprawling nothing to take a blow from | **Never short: met. Sprawling: opposite.** A pack killed three guards there at 1005 s. |
| 3. Two A marks, none on sprawling | **Opposite:** 4 A marks on sprawling (mild ones). |
| 4. The rifle for nothing, or for making things worse; four shots | **Met: for nothing.** One shot. |
| 5. Sprawling B 21%, L 66% | Sprawling B 20%, L 21%: about as bored, far less lost. |
| 6. Best: the T. rex at the door; the six-lamp board; the pack in flare light | **Met the first. Did not meet the others** (no board, and I never threw a flare). |
| 7. Worst: holding E up to a minute; 20 min of dark lawns with no animal on sprawling; misreading the map arrow | **Holding: met** (38 s at most). **Lawns: met** (11 min with no animal). **Arrow: opposite.** The red map arrow read at once for me. |
| Change 1: an animal between you and the goal within a minute, and between every two switches | **Not met.** In sprawling, the next animal after the door came at 750 s. In compact, packs were only heard. |
| Change 2: the map says what opens the way out, with a count | **Not met.** |
| Change 3: the bar fills in a few seconds, the same everywhere, from any side | **Bar: met. A few seconds, the same everywhere: not met** (3 s, 7 s, 17 s, 32 s, 38 s). **Any side: not met** (facing away does nothing, `n1-017`). |
| Change 4: a readable arrow, and the next switch's marker always on screen | **Mostly met:** the arrow is readable and a chevron is always on screen. **Opposite near the box:** the marker vanishes, and the chevron reads as decoration when its target is behind you. |
| Change 5: the rifle out of the tunnel, the first animal shootable | **Not met.** |

### R113 to R119

- **R113, the animals are where you have to go: not met as written.** (a) An animal in view within 30 m inside two minutes: only the opening's big dinosaur at the door, in both parks. (b) No stretch over 90 s without an animal: broken in sprawling (about 650 s), kept in compact only by sound (a feeding loop, hisses). (c) A loud errand brings fodder: once (sprawling relay 2, heard only). (d) The detail spent was 4 and 6 against "three to five", I was killed 0 times against "one to three", and I ended a night with 23 of 24 rounds, which is the ammunition left unspent that the ruling forbids.
- **R114, the map says what the night asks: misread.** I saw the blue ink rings and lines, and a ringed mark that may have been a tick. I read them as "places of interest" and could not answer the minute-two question from the map. I never noticed numbers on the posts or the map. I never noticed the strongpoint board shown where the faces row is when a relay was thrown.
- **R115, a hold is a stand: half met.** Progress is kept when you let go: met. Once, a hold brought a pack (sprawling relay 2): met. But three compact holds of 7, 32 and 38 s brought nothing and were not cut short. I never noticed a horn at the start of a hold, only `relay.on` at the end.
- **R116, the detail is with you from the door: met as written.** They were lives from the start and I never had to find one. But "in the moment the actors lane stages" I saw only once, for one frame (`n2-119`). Every other death I only heard and counted.
- **R117, raptors every night: met by ear, never by eye.** Packs hissed and chittered in both parks, and I found their dead. I never saw a living one.
- **R118, six readings for the screens: never noticed.** It is about the builder's day and wording. I saw no control-room glow at night, and no advisor line.
- **R119, a waking says where: not in my build.** I met its opposite: the tunnel catch sent me back to the tunnel mouth with no line at all (`n1-006`). I never died, so I can't speak to the door or station waking.
