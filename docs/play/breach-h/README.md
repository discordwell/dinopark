# Stranger H: the second half, cold, from /test/ (build ffb56824 = af147f5c + status)

1. **Not yet a good survival horror shooter.** Two nights, forty game minutes, six deaths, one job of seven done, no ending reached.
2. **Survival:** I was short of a weapon, never of rounds: no rifle for all of sprawling and the first 6.5 minutes of exposed. I was never in danger of losing: each death cost nothing I could see, and I woke at the start or at a station with full ammo.
3. **Horror:** 5 A marks on sprawling and 6 on exposed. They came from rising hisses and from three silent raptors standing under the waypoint with glinting eyes, and that part works. But every death came about 1.3 s after `animal.tell`, by something I never saw, with no word on screen.
4. **Shooter:** I fired 12 shots in exposed and heard no animal die from my fire. Targets vanished from the next frame. Shots drew more hissing. I could not tell what the rifle was for.
5. **B (bored):** 0% on both nights. **L (lost):** about 34% of sprawling (~420 of 1228 s) and about 31% of exposed (~360 of 1173 s).
6. **Best:** the horned dino chomping a gallimimus at the door (`e-092.jpg`). The map's circle zooming in on me (`s-029.jpg`). Three raptors watching me in a row (`s-037.jpg`, `e-107.jpg`).
7. **Worst:** death with no warning I could answer and no word about where I woke (`s-026.jpg`, `e-135.jpg`). A relay that only answers from one face of its box (`e-133.jpg` against `e-155.jpg`). A whole night with no rifle, where E at the station did nothing (`s-081.jpg`).
8. **Changes 1-2:** Put the rifle in my hands, or point at the station that holds it, in the first minute, and say on screen that I have it. Let a relay answer "HOLD E" from any side within reach.
9. **Changes 3-4:** Make a raptor's attack something I see coming and can shoot: a lunge I can read, and a hit that shows (flinch, yelp, fall). Say on screen that I went down and where I woke, and make going down cost something I can see.
10. **Change 5:** Tick a job off on screen the moment it is done. Keep the numbered marks drawn over the map's zoom circle. Do not put a live, unnumbered relay that looks like a job right beside the door.

## How this was played, and what that costs the reading

- The browser was a headless Chromium on a shared 8-thread machine with no GPU, at load average 38. `op=fps` read 7.8, 2.4, 1.05, 2.1, 3.9, 4.3, 2.5, 2.0 and 4.8 over the session. The game clock seemed to slow with the frame rate.
- **Escape never paused the game in this browser.** I tried it in the opening scene and outdoors, and the clock ran on: 39.4 → 42.2 → 45.8 → 47.8, then 76.6 → 78.5. I reported this in `asks/coordinator.md`. Every look at a screenshot cost about 8-15 game seconds. One death in exposed (t~770) happened while I was reading, and the opening scene ran on without me while I read its first frame. I mark these where they happen and do not count them as findings.
- Some reactions were scripted reflexes that I chose ahead of time from what I had heard: run until a hiss or tell, then turn toward that side and fire. The script is `.audit/reflex.sh`, git-ignored.
- I read only `docs/owner-notes.md`, the first twelve lines of `STATUS.md` and the header of `tools/proof/hand.ts` before writing this. The `Test door:` line on screen printed the station coordinates. I saw them but could not map them to anything.

## How the two nights differed

- **Sprawling** had 3 jobs on the map. The 4 stations the page added were dead (`station.dead`, and E did nothing). I never got a rifle. The pack of raptors on the road out of the start killed my four guards in ~40 s and then killed me three times. I switched on 2 relays, one of them at the H building's door, and never reached "1".
- **Exposed**, the badly defended park, had **4** jobs, one more than the good park. That is the opposite of the owner's "bad decisions … a little bit easier". It armed me when I ran into a security station by the jeep, and after that I woke at that station. I lost the same four guards to the same kind of pack on the same kind of road, died three times, and finished 1 job.
- Both nights looked and played like the same night twice: the same kiosks, lamp banners, relay boxes and red diamonds over the relays, and the same trio of raptors under the waypoint. Layout mattered only as distance. The marks were spread around the map, so "they have to go around the park" is true on paper, but I never got past my second job in either park. Exposed felt slightly easier because it gave me a rifle and a wake point near the work.

## Timelines and findings, in the order met

The full timelines with first readings and counts are in [park1-sprawling.md](park1-sprawling.md) and [park2-exposed.md](park2-exposed.md). Frames are `s-NNN.jpg` (sprawling) and `e-NNN.jpg` (exposed). NNN is the shot number in the timeline.

Findings as met:

1. The opening scene ran on while I read its first frame. I was "CAUGHT. BACK AT THE EXIT SIGN" before I knew a raptor was there (`s-003.jpg`, `s-004.jpg`). This is reading time, not a finding, except that the scene could wait for the run prompt.
2. "YOUR DETAIL 4/6 ALIVE" before anything happened (`s-002.jpg`, `e-092.jpg`). Read as: two guards already lost. I never learned why.
3. Map pickup worked, and E got a fast prompt. In exposed, the map at my feet only prompts when you look down (`e-095.jpg`).
4. The HUD's numbered dots (1 2 3 / 1 2 3 4) show only right after the map pickup and after a job is done. In between I could not see how many jobs were left.
5. The relay gives no words, only sounds (`relay.breaker`) and white lamps on the box. It answers "HOLD E" from one face only, the one with the lever. Finding that face took ~40 s at the first relay in exposed and ~10 tries at relay 1 (`e-099.jpg`, `e-133.jpg`, `e-155.jpg`, `e-158.jpg`).
6. The waypoint chevron often sat over empty ground or behind a wall, and I ran past it again and again with no prompt (`s-059.jpg`, `s-089.jpg`). The edge arrow flipped sides as I passed.
7. Red diamonds float over relays. On first sight I read them as animal markers. The white "bar over two squares" icon floats near stations, and I never learned what it meant.
8. The raptor pack: hiss alarm → clack/rattle/huff rising over 10-20 s → call ×3 → `animal.tell` → `player.die` 1.3 s later. I never saw the animal that killed me. My guards died off-screen as portraits crossing out, with `member.hit`/`member.die` (`s-024.jpg`, `s-025.jpg`, `e-115.jpg`).
9. Death: a red screen, then the same picture from somewhere else. No words. In sprawling I woke at the start or the gate; in exposed, at the station with `station.save` (`s-026.jpg`, `s-027.jpg`, `e-135.jpg`).
10. Sprawling's stations: E at two faces did nothing, and `station.dead` played on each approach (`s-081.jpg`, `s-083.jpg`). Left click and F did nothing all night.
11. Exposed's station: running into it gave a rifle and a flare with no prompt (`station.refill`, `e-116.jpg`). Ammo is shown as tick groups at the bottom left.
12. Shooting: 4 clicks gave 2 shots at ~2-4 fps. A raptor lit red right in front of me was gone in the next frame, with no hit mark and no die sound (`e-116.jpg`, `e-117.jpg`). Later shots drew hissing (`e-166.jpg`).
13. The first relay I switched in exposed (by the start, under a red diamond) did not count toward 1-4. The map's zoom circle had covered the "3" and "4" marks, so I believed it had (`e-103.jpg` against `e-162.jpg`).
14. Holding E at relay 1: `relay.hold:stop` and `relay.hold` again with E still down, twice. This is the game or `hand.ts`; I reported it to the coordinator. A guard's hit also broke the hold.
15. People: OKAFOR taken in the scene. A teal figure in a hat stood still in the ferns by the start all night in sprawling (`s-009.jpg`). A body in a purple cap lay by relay 1 in exposed (`e-155.jpg`). I never saw a guard step in front of a hit.
16. Endings: none in either park within 20 game minutes.

## Minute answers

- Sprawling, 2 min: use the thing the chevron and edge arrow point at; I knew it from the chevron. 5 min: walk to the next chevron, toward the H building's three red lights; I knew it from the chevron and the three dots. 10 min: get past the raptor pack to the chevron with no weapon; I knew it from the chevron only, and I had no idea where a rifle was.
- Exposed, 2 min: switch on the "3" post by me; I knew it from the map mark and the chevron. 5 min: find a weapon before passing the three raptors; I knew it only from having none. 10 min: switch on relay 1; I knew it from the map zoom.

## Read after the verdict: strangers E and F, and rulings R121 to R126

I wrote everything above before reading these files. Afterwards I read the ten lines and five changes of `docs/play/breach-e/README.md` and `docs/play/breach-f/README.md` (build of 09:12Z), and R121 to R126 in `docs/design/03-rulings-from-the-owner.md` as they stand on main at e983fa16. That copy includes the 12:46Z addition to R126, which quotes my park-1 notes. Their builds were not mine, and their machines ran at 10 to 28 fps where mine ran at 1 to 8.

### Stranger E's findings

- **Not yet good:** met.
- **Never short of anything; lives lost by the script at relay ambushes:** half met. I was never short of rounds, but I was short of a weapon: none in sprawling, 6.5 minutes without one in exposed. Guards died to the pack in both my parks. In exposed that happened at a relay hold, and in both it also happened on the road out of the start.
- **Horror from the relay ambush: rising hiss, then raptors with lit eyes:** met. The hiss ladder was my only warning, and the lit-eyed trio was my best picture.
- **Dread between ambushes with no threat in it:** met the opposite. My walks were where the pack killed me, twice while walking.
- **Rifle late (16 and 12 min); a shot made things worse:** met. I had no rifle at all in sprawling and got it at 6.5 min in exposed. My shots drew hissing and never killed anything I saw.
- **B 35% and 23%:** met the opposite. I had no B at all, because I was always lost or fleeing.
- **L from an invisible wall the chevron pointed through:** partly met. My L came from a look-alike relay, a relay with one live face, and a chevron over open ground. The chevron once sat behind the start building's wall (`s-057.jpg`), but nothing invisible stopped me for long.
- **Best: lit-eyed raptors round a relay; a T. rex taking a small dino at the door:** met both. Exposed's door chomp was my best frame.
- **Worst: the same ambush whatever I do; a station that saved and gave nothing:** met both. In sprawling the stations were dead, and E did nothing.
- **Their five changes:** I met the need for (1) see the pack and let shots decide, (2) the rifle before the first relay, and (4) say what killed me and which relays are done. (3), invisible blocks, I met only lightly. (5), fill the walks, I met as the opposite: my walks were full of the pack.
- **Layout did not make the nights different:** met. My two parks were the same night twice.

### Stranger F's findings

- **Never in danger, nothing ever hit me:** met the opposite. I died six times. The cause is likely my 1-4 fps and 8-15 s reading gaps against a tell-to-kill of 1.3 s.
- **Guards died off-screen while I held E:** met, at exposed's relay 1, with the hold broken by `member.hit`.
- **Fear from sound; seen raptors stood like statues:** met. The trio in a row never moved while I watched.
- **No rifle in sprawling because the station was dead; one shot at the dark; the rifle for nothing:** met exactly in sprawling. In exposed, 12 shots never killed anything I saw.
- **L 20% and 35%:** met, at 34% and 31%. **B 10% and 6%:** met the opposite, at 0.
- **Best: red-eyed raptor in red light while holding; three open-mouthed raptors under the relay mark; heavy unseen steps:** met the first two (`e-116.jpg`, `s-037.jpg`). I never heard heavy steps.
- **Worst: HOLD E only from one side at a metre; five lamps lit and still not done:** met both, at exposed's relay 1 (`e-155.jpg`, `e-159.jpg`).
- **Worst: hands up against fences and walls nothing names:** met, and I misread it. My hands rose against a kiosk wall and when hisses began, and I took both as fear.
- **Their five changes:** I would order them almost the same. My (1) is their (1) and my (2) is their (3). Their (2), a line of words at each mark's first showing, would have saved me the red-diamond misreading. Their (4), fill the walks, is the one I met as the opposite.
- **Sprawling as the same night spread wider; harder meaning more confusing:** met.

### R121 to R126

- **R121, ammunition counted out:** I never noticed it. I fired 12 shots and the tick bar barely moved. I heard `rack.empty` once on waking at the station and did not know what it meant. Each wake played `rifle.reload` and showed a full-looking bar, which read to me as a top-up.
- **R122, the rifle on the way to the second errand:** not met in sprawling. After my first relay the chevron led down the pack's road, and every station there was dead. In exposed I misread it. At t~350 the chevron and the station's white icon stood together (`e-113.jpg`), and I took the icon for a separate thing beside the lead. I reached the rifle by running through, not by following.
- **R123, a life spent in front of you, one at a time:** never noticed it. Guards died as portraits crossing out, with `member.hit`/`member.die` sounds: three in ~20 s in exposed, four in ~40 s in sprawling. I never saw one step in, and the view never turned to a guard. My gaps between frames (8-15 game s) could hide a 2-s moment, so I cannot rule it out. I did meet the hold letting go by itself at `member.hit`, but nothing told me the progress was kept.
- **R124, core rules:** builder-side. Not met at night, as expected.
- **R125 (not built), what jumps at you is seen jumping:** in its place, raptors stood still in view and the kill came from off-screen ~1.3 s after `animal.tell`. I never saw the striker. The warning hiss usually came from ahead or left. Once it came from behind while I held E.
- **R126 (a), one lead:** mostly met. There was one white chevron plus edge arrows, and no command-center bracket. But red diamonds still hang over relays, a white bar-over-two-squares icon hangs near stations, and a red ring sits on the STAFF door. I read the diamonds as animal markers at first. I met the chevron over open ground and a kiosk, which the 12:46Z addition now rules out.
- **R126 (b) (not built), a dead station points to its relay:** in its place, E at a dead station did nothing and `station.dead` played (`s-081.jpg`).
- **R126 (c) (not built), nothing unseen blocks a walk:** in its place, my hands rose against a kiosk wall I could see (`s-040`, shot 040, not copied). Nothing invisible held me for long.
- **R126 (d), the hold prompt from every side:** met the opposite on this build. Both exposed relays showed "HOLD E" only from the lever face. I checked the other faces many times, stepping in close (`e-099.jpg`, `e-155.jpg`).
- **R126 (e) (not built), quiet stretches end with a seen animal:** in their place, my quiet stretches (~200 s each) ended by sound or by a distant silhouette. No animal crossed my walk in the light.
- **R126 (f), your death seen as a member's is:** never noticed it. In each of six deaths, the first frame I caught after `player.die` was already the wake point or an empty red road (`s-026.jpg`). At my frame rate and reading gaps, a short hold could have passed unseen.
