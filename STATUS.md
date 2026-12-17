# Status

Updated 2026-12-17T12:24Z by the coordinator.

## Live

**https://dinopark.discordwell.com serves `main` at `d298537`**, published 2026-12-17T12:47Z. `/version.txt` there shows what is live.

**What is in the game on the site now, from your notes:**

- **Your opening scene.** When the IPO card's button is clicked the game cuts to first person inside the command center's dome, with the mouse already held and no "click to start". A second later the claw tears through the dome and lifts the man at the console. The tunnel is behind you; a raptor drops in and chases; standing still gets you caught, and that only restarts at the grab. You shut the door on it (hold E), you are outside at the command center's place in your park, your view is turned to a large animal taking a small one, and you pick up the map. About 14 seconds. **It is rough**: the dome's inside, the claw, the tunnel, the door and the map are plain stand-ins until Astra's set for them lands (being drawn now), and the map is still the old diagram. `pnpm check:opening` plays it with real keys on the built page.
- **No body and no hint before the break.** The demo walk, the pen walks and the test-ride walk are gone. Inspecting a pen and booking the test ride are buttons that answer with one line. No text before the break gives the second half away or names a member of the detail; `pnpm check:first-half` reads every visible line on the built page and fails if one does.
- **The seed starts built.** The visitor center and the lab stand when the game opens; your first choice is the first animal.
- **Far fewer words, one voice.** One advisor from the lab says the one instruction and reacts. Words on screen at 1440x900: the seed screen 252 to 21, Series A 280 to 29, the console 110 to 24, the demo card 37 to 12, the IPO card 101 to 24. Your "clone dinosaurs" line plays the first time you open the animals.
- **The builder is a fixed isometric picture**: orthographic, 45 degrees round and 30 up, no perspective at any zoom, guests walking the walk on open days, cream panels in the look's colours. It plays on a phone held sideways.
- **The park is laid as the look lays it.** Pens are paddocks with real fence bays, a gate and their number on the gate and the ground; the river is one river with banks and the ridges one bluff; lamps, flowers and trees fill in around what you build. The first frame is close enough to read the visitor center and the lab, and widens as the park grows.
- **Your purple glow** breathes on the command center you occupy. (Choosing among several is being built now.)
- **“Underwhelmed? That’s apex predators for you.”** When your first tyrannosaur arrives the view glides to it, it stands and turns, and the advisor says your line. Any click skips it; it happens once a run.
- **The look is picked: C, "brochure"**, by a blind panel of five (all five first), and I agree. All three candidates, the pick's second pass and its small park are at **https://dinopark.discordwell.com/looks/** (the game does not link to it). Tell me if you would have picked another.
- **The new art that is in:** every animal (tyrannosaur, velociraptor, dilophosaurus, compy, stegosaurus, triceratops, gallimimus,, diplodocus), the six of the security detail as six different people, keepers, guests, the visitor center, the lab, the command center (with a dome), the security station, the viewing platform, the feeding deck, the strongpoint and helicopter, all three fences with the gate and moat, the broken bay, the guest rail, the glass tunnel, the keeper hatch, the relay box, the signs, the lamp, ground, paths and trees. Each is one thing in two forms: bright by day, the same thing gone wrong at night. Proof pages with each in both forms: `/look-brochure.html?view=pair`, `/look-buildings.html?view=set-pair`, `/look-pens.html?view=set-pair`, `/look-pack.html?view=set-pair`, `/look-herd.html?view=set-pair`.
- **The breach is drawn as the look's night**: 320x180 with hard pixels, dithered, black beyond the lamps, red the one colour left, a soft loss of focus with distance. It is also several times cheaper to draw (44 to 173 ms a frame against 269 to 816 ms, on this machine without a graphics card).
- **The opening is drawn in the look now**: the dome's inside with its consoles, the claw, the tunnel, the door, your hands, the map and the console the man stands at, all by Astra, lit by the dome's own screens until they die.
- **Finding your way at night (R57).** Every lit lamp, a building's own lights and each relay's lantern (red and blinking while dead, white once on) show as small hard points out to 120 m, long before what they light; a pale kerb parts the walk from the lawn near you. A walk from the door to the first relay with real keys and no map took 11 seconds.
- **The sneaking part.** After the opening you have no rifle, no rounds and no aiming dot, and you walk slower than every hunter. A hunter that sees you (18 m in the dark, twice that if you stand in lamp light or sprint) stops feeding, lifts its head and turns to you; if you stay in its sight about five seconds it comes. Break its line of sight and it goes back to feeding. The small ones and the plant-eaters ignore you while you are alone. The stations near the door are dark and empty, good only to hide in; the first rifle is farther on, past a pack feeding on the walk. Starting a relay wakes the packs it powers, with a warning first. The members of the detail you find walk your trail. There is no meter: you read it from the animal.
- **Your companion moment can be seen and heard.** Stand too close to a member of the detail for too long where animals can see you: eyes come on in the dark as points (pale while one is making up its mind, red once it warns), the animals close to about ten metres, stand, watch you and hiss, again and again, each at its own moment; ignore it and the nearest call in turn and come. No meter. Frames and what was heard: [`docs/proof/look/moment/`](docs/proof/look/moment). **Known wrong today:** the first time it breaks, the pack's leaps land together and take the member and you at once, so you see only a restart. Ruled (R77) and being fixed: a member is seen to step in and takes the one hit, the animals fall on them for about four seconds, and that is your moment to run; the second time nobody steps in.
- **The map is in your hands**, and it is the picture of your park: hold M or Tab and the map comes up showing the park as you built it, isometric, in its day colours; after three seconds a circle grows over where you are and shows your surroundings larger. What you have seen broken is marked in blue ink.
- **After the opening you stand outside the torn command center**, not in the old bunker room, and each pen's gate carries at night the number it had by day.
- **The breach has almost no words.** No objective, no names: ammunition as marks that show when they change and fade, a hold bar, one short instruction only where you would be stuck.
- **Astra's second pass, from the game as played.** A first-time player could not tell the visitor center from the lab, read the strongpoint as the way out, and could not see the site's edge. Now the visitor center has a red arch, striped roofs and turnstiles, and the lab is shuttered with a flask on its roof; the strongpoint by day is in the park's colours with an empty pad and a windsock (the helicopter is for the night); the site has a darker mown edge; tree crowns are narrower so they do not hide the animals. At night each hunter has a warning pose to tell from feeding at a distance (the dilophosaur's frill goes up, red), the dome is closed below the tear, the tunnel's mouth is lit, and signal red is the only colour again: the tyrannosaur no longer keeps its orange hide.
- **The effects and marks are in the look**: the muzzle flash, the tracer, the flare's smoke and sparks, the relay's spark, a hit, a charging animal's dust, and the relay's beacon as a caged lens on a mast: hard-edged, no glow.
- **The river, ridge, forest floor, service road and props** (bench, crate, jeep, carcass, debris, radio, flare, ammo locker, keeper tunnel) are in the look.

**What you will still see that is wrong, and what is being done:**

- **A person who did what the advisor said could not make the IPO; the numbers are fixed and live, the screens are next.** I had an agent play the whole game from the screen only, as a stranger ([`docs/play/first-timer/`](docs/play/first-timer/README.md), 21 findings with frames). The cut surprised it completely. But before that it spent 17 minutes closing the guest walk because nothing says which building is the visitor center, built what the advisor asked for and ended with a park valued at $7.8M against the $355M the IPO needs, sat through days on which nothing happened, missed the bell twice and was sold at -$4M. My scripted players all passed, so my checks never showed it. Live now: doing only what the advisor says builds a park worth $428M to $489M at the first bell (a scripted player that does exactly that is in the checks from now on), the stations the regulation requires take 4 to 5% of the value, the advisor names animals before the walk and then names the one thing worth most toward the gate, and the valuation is never below zero. Not yet on the screen: the value against the gate as one bar, what the part in your hand would do to the value, a result at the end of each day, and the builder's fixes for the walk, the building names and the rest. All written or in the builder lane's branch; next into the checks.
- **The opening could trap a first-timer in the dome; fixed and live.** The console and the dome's wall stop you, the raptor drops three seconds after the grab (it was 1.3), after a catch you restart already facing the tunnel under its EXIT sign, and the front of the dome shows the torn roof and the night, not open park. The tear, the grab, the raptor's drop and the door's slam now each make their sound.

- In the builder: red lines cross the map from hungry animals and read as noise; trees are out of scale with the animals close in; animals walk through their ponds; placing a tyrannosaur shows a negative "Value" that makes it read as a loss. Builder lane, this round.
- Still to come in the sneaking: a clearer warning pose on a hunter at a distance (Astra is drawing it), the animals shadowing you when the companion's clock runs, and three rule changes from measuring 60 seeds (R72 to R74): today a careless player dies mostly to compies woken by a sprint or a relay, which is not your rule (the tiny ones "would normally ignore you"), one shot can wake four packs, and a small careful park hands you a rifle 14 seconds from the door. Live now: the hiss and the call as sounds, each member of the detail as a face on the night's HUD when hit or lost, and E at a station door to leave the detail there or call them out. The companion walks close (3 m behind, 2 m when you stand).
- The advisor's face, the build palette's icons and the cards are still the ones drawn in code. Astra's are finished and on trunk (a portrait in four expressions, 23 icons, seven card pictures, Pip as an emblem: see https://dinopark.discordwell.com/look-ui.html); the builder lane is putting them on the screens.
- The game does not yet play the hunters' new warning pose, place the hedge round the site, or draw trees at their true size; the lanes have the list.

## Your playtest: what is still to come

What I decided from your notes is in [`docs/design/03-rulings-from-the-owner.md`](docs/design/03-rulings-from-the-owner.md) (R31 to R77). Each ruling says whether it is your words or my reading.

| What | Where it is |
|---|---|
| **The sneaking breach**: the truce, the companion who breaks it, unarmed and slow at first | Live: sight, the dark stations, the first rifle away from the door, relays that wake their own. Next: the close companion, sounds |
| **The map** as a picture of your park, the circle that closes in on you, blue ink | Live: the isometric picture of your park in your hands, the circle, the blue ink |
| **Command centers**: building several and choosing where you sit (R39) | The glow is live. Choosing among several, and what a near seat shows that a far one cannot: builder lane, this round |
| **The diplodocus** your third line names | In the game: a 5x5 pen from Series A, the most loved and least feared animal, and your third line is on. Guests feeding it by hand is the builder lane's to draw |
| **The rest of the art** | Every model is Astra's. Astra's portraits of the six of the detail are drawn (for their stations, R37) and waiting for the builder lane; the pass that makes the art one kit is finished and being merged by the look lane |
| The frame, the mechanics and the ledger brought into line with your notes | After the above; the first-half rules are already marked |

## My readings of your notes that you might want to change

1. **Personal risk without a body (R33, R39).** For now the three risky acts that were walks are choices that resolve at once. Later, personal risk is which command center you occupy (your purple glow): one close to the pens shows what a far one cannot, the game calls it risky, and at the break it is the dome the claw comes through and where you walk out. This is your agent's reading and I adopted it.
2. **The breach starts unarmed (R45).** You wrote "This is the sneaking part" and "you are slower and your vision is blurrier". I read that as no weapon until a security station.
3. **What breaks the truce (R43).** Alone and quiet you are mostly ignored. I made loud acts break it where they are heard: a shot, a sprint, a flare, a relay coming on. The animal that broke into the command center hunts as before.
4. **"Won't take one for the team the second time" (R44).** The first time you set off the warning with a companion and ignore it, a member of the detail takes the hit. From the second time, nobody does.
5. **The advisor (R36).** Your second and third lines read as one voice, someone from the lab talking to the boss. That character carries the builder's few words. "Underwhelmed?" is said when your first large predator arrives.
6. **The rota (R37).** Removed now. Later the six of the detail get a face and a name on the station each one staffs.
7. **The dome.** Your scene has a claw through "the command center dome". The command center now has a dome by day and is torn open at night; the inside, the tunnel and the door are being drawn for the opening.
8. **How the builder picture is made.** The picked look draws real 3D models under a fixed orthographic camera (45 degrees round, 30 degrees up) with flat inks and a projected shadow, so a guest walks behind a building correctly and zoom never shows perspective.
9. **The mascot.** Every judge named Pip, the smiling tyrannosaur on the sign, as the thing you are likeliest to find too cartoony ("not quite cartoony"). Astra drew him calmer in the second pass. He is also what makes the night work: the same face over a dark door. Say so if he should go further toward an emblem.
10. **Finding the way at night (R57).** Darkness hides the world, never the way: lights show as points long before what they light.
11. **The breach's resolution.** Astra compared 480x270 with 320x180 on one camera and kept 320x180: the lettering still reads and the doorway is more unsettling.
12. **Sneaking is by sight (R59).** The first version of the truce (quiet is safe, noise breaks it) was run 348 times by scripted players and nothing threatened a quiet player after the map: not sneaking. Now a hunter that sees you runs a clock: first it turns, shadows you and hisses, then it comes. Sight is short in the dark and long when you stand in lamp light or sprint; breaking its line of sight runs the clock back. The small ones and the plant-eaters still ignore you when you are alone. No meter: you read it from the animal.
13. **The first rifle is not at the door (R60).** The stations nearest the door are dark and empty places to hide; the first staffed one is two to three minutes away for a first-time player.
14. **The companion walks close (R62).** About 3 m behind you, closing to 2 m when you stand, so your "stay too close for too long" happens to a careless player about once a run. You can tell a member to wait at a station door.
15. **The opening forgives about three seconds of hesitation (R64)**; walking instead of running never makes the door.
16. **The valuation on screen while you build (R66).** From Series A the top bar shows the value against what the IPO needs, and the part in your hand shows what placing it there would do to the value before you click. No table.
17. **Doing what the game asks never ruins the park (R67).** Following the advisor reaches the first bell at two thirds of the gate or more; the regulation's stations cost money, not most of the park's value.
18. **Every operations day ends with something that happened (R68)**: one line and one number that moved, tied to a place on the map.
19. **A second try at the opening is easier (R71).** The first try is your scene as written. After a catch you restart turned toward the tunnel, and each further catch gives the raptor's drop another second. Nobody should fail it more than a few times.
20. **The small ones never hunt you for noise (R72).** You wrote that the tiny ones "would normally ignore you". Today a sprint or a relay wakes compies that kill a careless player; that goes. They scatter from noise and turn on you only when the companion breaks the truce.
21. **One act wakes one pack (R73), and no park arms you at the door (R74).** A careless first-timer should die one to three times a run, never grind for an hour.
22. **How long the first half is, and who decides (R75).** Following the advisor now wins in 12 clicks, which fixed the ruin and made the half too short and too small a park for the night. So: the advisor leads you to your first opening day, with a park worth about two thirds of what the IPO needs; then it steps back, and the value bar, the price in your hand and each day's result carry you. Closing the gap is your own choice of danger, over two or three rounds: 35 to 50 minutes, five pens or more. Say if you want the half shorter or longer.

Earlier decisions that still stand: the mechanics base and what I ruled into it (the detail as lives found at stations, contain or escape earned at the IPO, the bolt-hole and the underwriters' drill, the stunned animal that learned the way out, keeper tunnels, the animal that cannot be killed, no death ends the run); the pure simulation core that lets a script play the whole game; the IPO gate at $355M and the contain line at $900M; a relay held for 45 seconds, not 90 (R28). Retired by your notes: the "canopy" look and its 68 assets (they stay as stand-ins until replaced), the free 3D builder camera, every first-person moment in the first half, the breach as a shooter from its first second.

## What exists and still holds

- The whole game plays from the first screen to an ending card, in a browser and in Node. `pnpm play:node batch all 1 60 4` plays 60 seeds with three scripted personas and two skill profiles; every breach ends.
- 829 tests pass. `pnpm play:headless` plays a whole run in a real browser again, by clicks and keys, for every scripted player. `pnpm check:clean-clone` proves install, build and test from a fresh clone.
- A real browser was checked with real clicks, keys and touch events: click to look, pause on Esc, one draw per frame, loading and missing-WebGL lines, touch controls. A run is saved in the browser and survives a reload; a change to the rules discards older saves cleanly.
- `pnpm proof:shapes` builds a linear and a sprawling park and photographs both ([`docs/proof/shapes/`](docs/proof/shapes/README.md)). From above and on the map they differ plainly; at eye level they did not, and that question now belongs to the new breach look.
- The last full scripted browser run (`pnpm play:headless`) passed on `eb78f6f`. A later run timed out on its own 45-minute limit at move 1200 of 1312 with the game healthy; it will be rebuilt around the new opening.

## How to run

```
pnpm install
pnpm build              # typecheck and build to dist/ (works from any subpath)
pnpm test               # vitest: 598 pass
pnpm dev                # the game at /
pnpm play:node [persona] [seed]   # a whole run in Node, printed as a log
pnpm play:headless      # a whole run in a headless browser, shots in shots/play/ (half an hour without a GPU)
pnpm shots <name>       # photographs an asset into shots/
```

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.
