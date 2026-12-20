1. **Verdict:** I played three nights cold, and none reached an ending. I lit 3 of 3, 2 of 4 and 3 of 3 bolts, and never found the helicopter.
2. **Survival:** works while rounds and crew are scarce, because each shot and each person counts. It collapses at death: I wake with all crew and 6 rounds, so dying costs only time.
3. **Horror:** works at the edges: a hiss, a red glow on the screen edge, eyes in the dark, crests going red, a crew member dying in front of my gun. It drains away in the long lost walks.
4. **Shooter:** a one-shot kill feels good once you wait about 0.3 s after turning for the crosshair to close. Nothing teaches that, and night 2's wound-and-rise raptors made the gun feel broken.
5. **Worst problem, finding the way:** I was lost for about 1240, 590 and 1460 of each night's 1800 s. The top arrow swings, bolt markers hang over grass and signposts, and I never found the helicopter on either night I lit every bolt.
6. **Second problem, unseen bites:** 12 of my 40 bites came from raptors I never saw. Holding E for 3.7 s at a machine is when they come.
7. **Hurts and crew lost:** night 1, 6 hurts (3 from a raptor seen for a second or less) and 3 crew lost (1). Night 2, 25 hurts (13) and 12 crew lost (8). Night 3, 9 hurts (3) and 5 crew lost (2).
8. **The crew:** 20 crew died saving me. It is the strongest beat in the game, but most of them died off-screen and their portraits lag the sound.
9. **Nothing is said in words:** I found e for ammo, hold E for a bolt, pressing right into the box, Space to jump and settling before firing all by guessing.
10. **Do first:** a helicopter route a stranger can find, an arrow that never lies, a hold-E prompt with a ring, and a fair warning before a bite from behind.

# Three nights from the door, played cold

These are three nights of the A pack (`packnight.sh A 1..3`), played through the remote hand, 2026-12-19 20:22 to 23:58 UTC. I read nothing in the repository before or during play.
- Write-ups: [night-1.md](night-1.md), [night-2.md](night-2.md), [night-3.md](night-3.md).
- Answers to the after-questions: [answers.md](answers.md).
- Frames: `frames/`.
- Raw notes with times: `.audit/notes.md` in this branch's tree; that folder is not committed.

Frame rate during play was 7 to 32 fps. Every aiming and timing finding gives its reading in the night's write-up.

## Survival, horror, shooter

**Survival.** The pressure is real for the first minutes of a life:
- 6 rounds;
- ammo booths that may be empty;
- crew who are spent one bite at a time.

In night 2 I was dry by t125 and lost all four crew by t174. That was frightening.

But death is cheap. I died 4 times over the three nights and each time woke at once with all crew back, 6 rounds and my lit bolts kept. Only the clock and my position changed. After the first death I stopped fearing death and feared only losing time.

**Horror.** The warnings are good:
- a hiss or call;
- a red glow on the edge of the screen on the side of the threat;
- eye dots in the dark;
- crests going red just before a charge.

Almost every one of my 61 "afraid" marks came through a sound or the red edge before I saw anything. The best horror is the crew: a man in a red cap wrestling a raptor frozen in front of my gun (n3-104-crew-wrestling).

The dread drains away in the walking. B (60+ s with nothing new) came 5, 3 and 2 times, every one while navigating.

**Shooter.** Kills are clear: the raptor falls, there is a cream flash, and the heard list says animal.die. Misses and wounds are not clear: nothing on screen, or a dart I notice seconds later. Nights 1 and 3 killed in one shot.

What made the shooting work for me was a rule nothing told me: the crosshair stays spread right after a turn. A shot taken at once misses; wait about 0.3 s and the same shot kills (night 3, t39 to t50, at 12 fps).

Night 2's raptors mostly limped off wounded and the pack rose against me. It felt like the gun had changed, with no word why.

## Hurts and crew lost, per night

"Seen ≤1 s" means I had seen the raptor that did it for a second or less before it struck.

| Night | My hurts | of them seen ≤1 s | not seen | seen ~3 s or more | Crew lost | of them seen ≤1 s | not seen | seen ~3 s | Deaths |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 6 | 3 | 2 | 1 | 3 | 1 | 2 | 0 | 0 |
| 2 | 25 | 13 | 7 | 5 | 12 | 8 | 4 | 0 | 3 |
| 3 | 9 | 3 | 3 | 3 | 5 | 2 | 2 | 1 | 1 |

## Three best moments

1. **Night 3, t1111–1175, bolt 3.**
   - Two raptors with glowing eyes hissing beside the machine.
   - My first try at aiming up: one miss, one kill.
   - A third leapt from the right; it bit me and died to my shot.
   - Then job.done:3, a siren, and the HUD grew.
   - Frames: n3-210-machine-and-eyes, n3-214-215-kill, n3-217-leap-bite-kill, n3-219-220-job-done-3.
2. **Night 3, t364–395, the feeding pair.**
   - Feeding, then a hiss and a red edge.
   - I killed one, and the other leapt onto me from the side in the same second. I killed it too, and nobody died.
   - Frames: n3-069-leap-bite, n3-070-both-dead.
3. **Night 2, t174.**
   - Out of rounds, I watched my last crew member die for me right in front of my gun.
   - "I watched her die for me this time."
   - Frame: n2-036-last-crew.

## Three worst moments

1. **Night 3, t1430–1558.**
   - Following the helicopter icon, I walked into the same striped column five times and ended back in the same booth corner.
   - The helicopter's world marker seemed to stand on a post, and on reaching the post it was far beyond.
   - Frames: n3-261-striped-column, n3-264-265-column-and-post, n3-283-marker-beyond-post.
2. **Night 2, t1239–1309.**
   - 8+ raptors from three sides. Four crew threw themselves in within 30 s, then I died with 0 rounds.
   - Frame: n2-211-crew-wrestling.
3. **Night 3, t780 and t960.**
   - I walked right under a bolt marker and found only grass, twice. The marker then vanished.
   - Frame: n3-176-marker-over-grass. In night 2 too, a marker hung over an empty field for 5 minutes.

## The five changes that would do most

1. **Make the goal findable.**
   - The top arrow must not read "ahead" for two headings 160° apart (n3-062-063-arrow-test).
   - World markers must sit on the thing itself, not over grass, signposts or water.
   - After the bolts, the helicopter must be a landmark a stranger can walk to. I spent about 1000 s (night 1) and about 620 s (night 3) failing to.
2. **Say the verbs once, on screen.**
   - "Press E" at a SECURITY shelf.
   - "Hold E" with a ring when you are close enough to a bolt machine. From 1.5 m nothing happens and nothing says so.
   - "Space" at a low wall.
3. **Make the machine hold fair.**
   - Let me look round during the 3.7 s hold, or warn me early enough to break off.
   - In nights 2 and 3, five of my bites came while I was pressed to a machine.
4. **Make hits and misses readable.**
   - A mark on a hit that did not kill.
   - Some sign before a pack rises.
   - A crosshair that tells me it is still spread after a turn, or settles faster at low frame rates.
5. **Telegraph the bite from behind, and show the crew's sacrifice.**
   - 12 of 40 bites were unseen, mostly during held walks.
   - Give the red edge a second's more lead.
   - Put the crew member's rescue on screen instead of only in the sound. Most of the 20 crew deaths happened where I could not see them.

## Everything unexplained, and what each turned out to be

"Unknown" means I never found out.

### From night 1

| # | Item | What it turned out to be |
|---|---|---|
| 1 | The three portraits with stars, and a plain icon | Crew who run in and die saving me; the plain icon is me. |
| 2 | "breach" on the clock | Unknown (I saw it only in the hand's clock). |
| 3 | radio.rollCall at the start | A crew roll call, I think. Unknown why it said 0 after 4 in night 3. |
| 4 | Black silhouettes with eye dots | Real raptors seen in the dark. |
| 5 | The second click at t30 not firing | Unknown. |
| 6 | Red glow on a screen edge | The side a threat is on. |
| 7 | The ragged blood frame | I am hurt. It clears about 60 s later or at a first-aid spot. |
| 8 | Darts in raptors | A hit that did not kill. |
| 9 | The ammo HUD groups and empty boxes | Unknown. I hold 6 after waking. |
| 10 | A first-aid square far off | A heal spot; walking into it healed me. |
| 11 | The SECURITY shield with a cross | Ammo booths (rack.take). Some are empty. |
| 12 | No e prompt | There never is one. |
| 13 | The speaker icon on the bolt box, and "relay" | Unknown. Holding E gives relay.hold. |
| 14 | A red bar under the bolt marker | Unknown. |
| 15 | A dino-head marker over the bolt marker | Unknown. |
| 16 | Bright versus dim markers | They seem to follow my gaze, not the target (a guess). |
| 17 | Where crew come from; the mend when one dies | They run in from off-screen when I'm bitten, and their death heals me. |
| 18 | Green glowing silhouettes | Unknown. |
| 19 | The long spotted thing | A low wall you jump with Space while walking. |
| 20 | Cartridge or heli icon on the arrow | What the arrow leads to: ammo when I'm low, the helicopter after the bolts. |
| 21 | big.call and night.siren | They come at the last bolt. Nothing visible followed. |
| 22 | The rifle vanishing | Happened with 0 rounds and no crew. Unknown. |
| 23 | Red ring on my portrait | It shows when every crew member is gone. |
| 24 | An orange sunburst on the map | Unknown. |
| 25 | A second "world" heli marker | The helicopter's place in the world. It often disagreed with the arrow, and I never reached it. |
| 26 | The front of the red map arrow | Still unsure; I misread it twice. |
| 27 | Yellow arrows on a blue tower | Unknown. |
| 28 | The CALDERA jeep | Not usable, as far as I found. |
| 29 | A dark upright figure | Unknown. It never moved, and there were figures in a gate in night 3 too. |
| 30 | The FEED sign | Unknown. |
| 31 | The RESERVE rule text | Unreadable. |

### From night 2

| # | Item | What it turned out to be |
|---|---|---|
| 32 | 4 crew and 4 bolts, but 5 map bolts | The counts change by night (night 3: 4 and 3). The map always shows 5, and after the bolts are done the unlit ones vanish. |
| 33 | The paper map on the first turn | Every night. Unknown. |
| 34 | Cards on the ground | Unknown. |
| 35 | Wound-and-flee instead of one-shot kills | Night 2 only. Unknown why. |
| 36 | A red-outlined raptor and a red triceratops shape | Unknown. Night 3 had a real triceratops roaming. |
| 37 | Eyes going cyan, pack.rise, red crests | The pack choosing to charge. A red crest means it is coming. |
| 38 | Frills | Part of the charge display. Unknown. |
| 39 | The arrow leading to empty racks | Racks can be empty. Unknown when they refill. |
| 40 | What dying costs | Only time and position. Crew, 6 rounds and lit bolts come back. |
| 41 | "NOBODY LEFT" | It shows when I die with no crew, just before everyone returns. |
| 42 | A box the same size through 40 s of sprinting | It was far off; I was chasing the wrong target. |
| 43 | Red claw marks in a corner | Something close. Unknown. |
| 44 | A signpost that was a bolt box | In night 3, signposts under markers were not boxes. Still confusing. |
| 45 | A horn every 12 s after bolt 2 | Unknown. |
| 46 | The white shield moving | It moves to ammo when I'm low, and back to the bolt after. |
| 47 | A marker over an empty field | It happened again in night 3. The box was elsewhere. |
| 48 | Look-alike wired pillars | They do nothing. |
| 49 | The purple giant | Unknown. It never bit, and my shot did nothing. |
| 50 | Sauropod and stegosaurus shapes | Unknown. |
| 51 | A pointing hand instead of the gun | Unknown. |
| 52 | Space jumps rope barriers | Confirmed. It jumps low walls too. |
| 53 | The river | Wadeable in night 2. Water blocked me in night 3. |
| 54 | Stacked markers | Unknown. |
| 55 | The crosshair spreading after a turn | Confirmed. Fire before it closes and you miss; wait about 0.3 s. |
| 56 | The rifle sideways | It happened again in night 3. Unknown. |
| 57 | Different waking places | Unknown. |
| 58 | Whether the t1796 box was a bolt | Unknown. |

### From night 3

| # | Item | What it turned out to be |
|---|---|---|
| 59 | rollCall:4 then rollCall:0 | Unknown. |
| 60 | 3 HUD bolts against 5 map icons | After three were lit, the unlit icons vanished (n3-236). I guess any 3 of 5 count. |
| 61 | The board by the gate, and the figures in it | The board shows bolts lit. The figures are unknown. |
| 62 | Water that blocks | Unknown why some water is wadeable. |
| 63 | The white glare over half the screen | Unknown. Maybe pressed against a white object. |
| 64 | Things vanishing as I walk at them | Unknown. |
| 65 | The shield jumping to ammo | The target switches to ammo when I'm low. |
| 66 | Markers over grass and signposts | Markers seem drawn the same size at any distance, so far ones read as near (a guess). |
| 67 | The green first-aid square | A heal spot, as in night 1. |
| 68 | The rifle raised with both gloves in view | It came up when the triceratops was near. Unknown. |
| 69 | The triceratops | It never attacked. Unknown. |
| 70 | Unlit bolt icons gone after bolt 3 | The rest are no longer needed (a guess). |
| 71 | A heli marker that seemed to stand on a near post | It was far beyond. Same cause as 66. |
| 72 | The striped column with holes | A thick column beside a thin post. Unknown what it is. |
| 73 | Climbing a rail by accident | Unknown. |
| 74 | "NOBODY LEFT", then all crew back | Death returns everyone. |
| 75 | My red-ringed portrait | I'm alone. |
| 76 | A hat on the ground | Where a crew member died (a guess). |
| 77 | E working with the machine at my shoulder | Contact counts; facing does not (a guess). |
| 78 | Two heli icons that disagree | The arrow's and the world's. Unknown which to trust. |
| 79 | night.siren and way.out | Unknown. Nothing visible followed. |
| 80 | Aiming up and down at a different scale | Unknown. It works. |
