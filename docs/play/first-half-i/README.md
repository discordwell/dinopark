# First half, played cold (stranger I, 2026-12-18)

Build `f4e069f9` (main as published), local `vite preview`, headless Chromium at 1280x800 driven one click at a time through `tools/proof/hand.ts`, every move chosen from a picture. Play ran 17:59 to 20:26 UTC: 2 h 24 min in the builder, then 3 min of what came after it.

## Verdict

1. **Did I know what the game wanted?** The goal, yes: of the ten answers, 9 confident and right, 1 a guess (Q7, "a scene"), 0 confident and wrong. My guess at what the next click would do was right 5 times, half right twice, wrong 3 times.
2. **The game in one sentence:** you build a dinosaur park on an island one pen at a time to reach the guest number each of six backers sets, turning each pen so guests don't see the keepers at work, and then, with no warning, you are on foot in the dark running from raptors.
3. **The two kinds of path:** pale dotted guest paths run from the park gate to each pen's front kiosk; brown keeper lanes run from the lab and the feed yards to each pen's striped back gate. I learned it from one line of the advisor in round 2 ("Brown lanes are for keepers: the lab's now reach your pens' back gates.") and the yard's preview drawing them (023). I never drew a path myself: the game lays both, and my only levers are where a thing goes and which way it faces.
4. **A pen's sign:** name, species, 1 to 3 stars, and a box for what is wrong: a bowl is hungry, an eye over stripes is "guests see the works". I acted on both: yards for the bowls, and turning Rook, Juniper and Tansy in place for the eyes (each went to three stars, 079, 083). A dark skull-like box on the T. rex's sign (269) I never decoded.
5. **Decisions that felt mine:** which way a pen faces (one turn took the dilophosaurus from −8 to +106, 094 to 095); putting the raptor beside Bramble, which cost Bramble a star (070); stun rather than kill, four times; leaving a raptor hungry once the number was met; in the night, waiting for a running man at the door, which got me caught. I was never near failing: a missed round says "Missed; on to the next." and money always came back.
6. **Lost and waiting:** lost about 48 of 144 minutes (33%): ~25 min in round 5 not knowing what a scene is, ~15 min in round 3 finding a spot that spoils no view, the rest in short spells. Waiting about 13 minutes (9%), watching the days run.
7. **Words:** about 800 read (my estimate from the quotes in the timeline). I could have done without the advisor's opening jokes and the "s.4 / s.7 / s.14" numbers; I missed words that were not there: what a scene is, and what "TOO CLOSE" is too close to.
8. **Best three:** turning Juniper in place, "Juniper's view is clear ★★★" (083); one turn of a pen changing −8 to +106 (095); the corridor with the chittering rising and a man running at the door I am meant to shut (302, 305). **Worst three:** a moving pen's path priced "$INFINITYM" (051); a pen previewed at "+24" that shut the park to 0 / 1330 once placed (205); round 5, clicking the strip and the advisor to learn what a scene is, and nothing answering (198).
9. **Five changes, in order:**
   1. In the Tourist Board round, show where a pen would make a scene: a "scene" tag on the preview, and the advisor naming it once.
   2. When a new pen's path would lie outside every station's reach, say so in the preview, instead of showing "+24" and then shutting the park.
   3. Label each red mark in a preview with whose star it costs ("Tansy's view"), and make "TOO CLOSE" say to what.
   4. When an animal breaks out, say why and what would have kept it in, and show the stun's cost on the money.
   5. Say where the money comes from between rounds, and stop the view jumping each time I pick a card.
10. **Round by round:**
    1. The lab's founders, 100 by day 2: place the two pens the advisor names. New (placing). Met on day 1.
    2. The Animal Welfare Board, 440 by day 3: feed them with a keeper yard. New. Met on day 2; the first breakout.
    3. The investors, 1040 by day 4: an unspoilt view. New, and the best round: turning and moving pens. Met a day late, $3M.
    4. The Ministry, 1100 by day 8: control room, stations, shelter. New, but a checklist; the park counted 0 until all three stood. Met on day 6.
    5. The Tourist Board, 1330 by day 8, then 10: "a scene". New on paper; I never found what it was, so in play it was round 1 again. Missed.
    6. The underwriters, 1500 by day 13: fill the park. Round 1 again with a T. rex, plus an armoury I found by clicking a station on a hunch and mammoth ground that did nothing I saw. 1395, a day late, when the cut came.
11. **Was the park mine?** Half. The turns and spots were my choices and the stars showed it, but by round 5 the land was full and each new pen went to the one spot that fitted, on lanes the game drew.
12. **The surprise, as written at the time:**
    - The minute before: hunting for "2 more columns" of land with a raptor in hand, to find 105 guests for the float.
    - The first ten seconds: the island gone with no fade, a grey grainy first-person night, "YOUR DETAIL 5/6 ALIVE", six faces, the first struck out, "OKAFOR"; then an EXIT sign and "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN."
    - Surprised: yes in the moment, half overall: before I began, the driver's header ("a first-person look", "the night") and the build's three.js chunks told me some 3D night existed, but not when. In the game nothing warned me; looking back, the breakouts, the armoury and "Underwhelmed? That's apex predators for you." set it up.
    - The owner's sentence ("the point of the perspective switch from isometric 2D to 3D is that it comes as a complete surprise"): for a player who arrives cold, it does.
13. **Again from the start?** Yes, once, for the night. In the builder I would learn what a scene is first, put the stations down before the pens, turn every pen before placing it, and keep a 6x6 hole for the T. rex.

What I read before playing, against the brief: lines 27 to 120 of `tools/proof/hand.ts` (code past the header: "first-person look", "night", a sound file's path); the build log's `three.core` and `three.module` chunks; the session's git status, whose recent commit subjects name "the cut inside the Ice Age project", "the row of faces crossing each man", "the rifle clear of the shot" and "the advisor names a scene an animal would make"; and `op=clock` answering "19.2 breach" at the cut. That is four leaks. The commit subjects are the worst: they told me the cut sits inside the Ice Age project. I did not act on any of them, but I cannot unknow them.

## The ten answers

Each: what I was trying to do, how I knew, what I expected the next click to do, and whether it did.

- **Q1, before the first click (001).** Get 100 guests a day by day 2. Known from the card ("Bring guests to see our animals. / 100 guests a day / BY DAY 2"). Expected "To work" to close the card and show what I could build: it did. Confident, right.
- **Q2, after the first pen (013).** Get from 68 to 100 before day 2 ends. Known from the strip "68 / 100 a day, expected" and the advisor naming a stegosaurus. Expected a stegosaurus pen to add 30 or more: it added 60. Confident, right.
- **Q3, the first day's end (019).** Nothing to decide; wait for what follows "Day 1: 128 guests of 100. Done." Expected a result card: it came. Confident, right.
- **Q4, the first verdict (020).** Move on; the green "MET" stamp said I had passed. Expected a new card from a second party: it came (021). Confident, right.
- **Q5, the third letter (the investors).** Reach 1040 by day 4 and fix the spoilt views on Juniper and Rook (the eye boxes). Expected a tool to screen the keepers' works off: wrong; the fix was turning the pens in place, which the advisor hinted only once I tried to move one ("Keep lanes and yards two cells off its front.", 049). Goal confident and right, expectation wrong.
- **Q6, the fourth letter (the Ministry, 136).** Build a control room, a security station within 500 m of every public area, and a shelter 500 m from the control room, while keeping 1100. Expected three buildings in the palette (right) and some 500 m mark on the map (wrong: the reach shows only as paths turning from red to grey, and the shelter's distance never shows). Confident and right on the goal, half on the expectation.
- **Q7, the fifth letter (the Tourist Board, 176).** Reach 1330 by "a scene" (I did not know what one was), and get ready for a large predator: an electric fence or moat, and an armoury. Expected fence, moat and armoury cards: wrong; only a T. rex card came, and the armoury turned out to be an upgrade on a station, found in round 6. A guess.
- **Q8, the sixth letter (the underwriters, 256).** Reach 1500 by day 13 for the float. Expected the new land to be buildable (right) and the advisor to name the T. rex (wrong: he named the Ice Age). Confident, right on the goal.
- **Q9, the first new thing no letter asked for (257).** Mark out ground for mammoths that "land in ten days" ("The Ice Age"). Expected to drag out a plot and see a countdown: wrong; it is a fixed square of stakes, and no countdown or thanks followed. Confident, right on the goal.
- **Q10, the last screen (303).** Run down the tunnel under the EXIT sign and shut the staff door before the chittering pack catches me. Known from the captions and the chitter rising to full loudness. Expected Shift and W to carry me down the corridor (they did) and E to shut the door (I was caught before I saw it shut). Confident, right.

## Timeline

The whole timeline, every frame and refusal with its wall-clock time, is [timeline.md](timeline.md). In brief:

| UTC | Round | What happened |
|---|---|---|
| 17:59 | 1 | First screen (001). The view drifts by itself. |
| 18:00 to 18:01 | 1 | Lost, 1 min: the advisor's orange card looked selected and was not; a click on the land did nothing (007). |
| 18:02 to 18:04 | 1 | Two pens; 128 / 100; day 1 runs in 8 s; MET (020). |
| 18:04 to 18:20 | 2 | Keeper yard, diplodocus, gallimimus; 504 / 440; first breakout, stunned (039); MET. |
| 18:20 to 19:12 | 3 | The eye boxes. Lost ~15 min finding spots that spoil no view; turned Rook, Juniper, Tansy in place (079, 083). 1027 / 1040, a day late; MET on day 5 for $3M. |
| 19:12 to 19:30 | 4 | The Ministry. Park at 0 (137) until control room, two stations and shelter stood; 1111 / 1100; MET on day 6. |
| 19:30 to 20:02 | 5 | "A scene". Lost ~25 min. Two pens shut the park on placing (205); two more breakouts; MISSED at 1227 / 1330 (255). |
| 20:03 to 20:22 | 6 | Mammoth ground (257); T. rex placed, park shut again (269); armoury found on a station (280); 1395 / 1500, a day late (298). |
| 20:23 | the cut | Picked a raptor on day 14, wheeled out: the first-person night (300). |
| 20:23 to 20:26 | night | Tunnel, staff door, caught twice (303, 307). Stopped. |

Frame rate (`op=fps`): 3.9 at the first screen, 4.7 on day 1, 1.2 on days 2 and 3, 1.4 on day 4, 2.0 on day 6, 3.5 on day 7, 2.8 on day 9, 7.1 on day 11, 9.4 in the night.

## Findings, in the order met

1. **001, 003. The view moves by itself** after "To work", and later jumps each time I pick a palette card (029, 055, 092, 128, 179, 211). I lose my place. Builder.
2. **007. The advisor's recommended card is orange, the same as a selected card.** I clicked the land expecting to build and nothing happened; the same trap caught me again in round 6 with the Station card (270). Builder.
3. **008 to 012. The placement preview is clear:** a ghost pen, "NEEDS CLEAR LAND", and a sign with stars and "+68". The best-explained thing in the game. Builder.
4. **013 onward. The builder makes no sound.** `op=heard` returned nothing from the first screen to the cut, through 14 days, four breakouts and every verdict stamp. The night had sound at once (`pack.chitter`). Sound.
5. **021, 044, 137, 177, 257. Money jumps between rounds with no word** ($6.3M to $37.6M, $4.6M to $39.6M, $35.0M to $59.3M, $35.0M to $80.0M, $82.1M to $104.6M). I never felt money mattered after round 1. Core.
6. **023, 024. The yard's preview draws the keeper lanes and yellow feed lines to each pen**, and "+96". Clear. Builder.
7. **032. "NOT OURS YET"** on the dark lattice told me the land's edge; the lighter lattice was owned land, which took me until round 3 to see. Builder.
8. **039. The first breakout** came from a fed, two-star pen with no warning: "Bramble / Stun −$3.0M / Lethal −$3.1M" when I held $1.9M. The stun was never shown coming off the money. In four breakouts I never learned the cause. Core.
9. **039 to 042. After the stun the day's counter restarted** from 277 after it had shown 504. Builder.
10. **047. A pen's panel** (name, stars, problem icon, move cost) opens from its sign, but two clicks on Sorrel's sign did nothing (118, 119) and only its ground worked. Builder.
11. **051, 053. "$INFINITYM"** as a path price while moving a pen; reads as a bug. Builder.
12. **070. The red X on Bramble's kiosk in the raptor's preview** meant "Bramble loses a star", which I learned only after placing. The red dashes and crosses are never labelled (094 has seven). Builder.
13. **079. A move priced "$1.0M" cost $5.5M**, the new guest path's price being off screen. Builder.
14. **087, 090. "TOO CLOSE"** in every turn, even on the pen's own spot and turn: a pen that stands there cannot be put back where it stands, and the sign never says too close to what. Core or builder.
15. **126. The orange "A DAY LATE" stamp covers the target number.** Builder.
16. **137, 148. The park counts 0 until the Ministry's three buildings stand.** Clear and alarming in a good way; the red paths showed the uncovered ground. Builder.
17. **151. A station's reach shows only as paths turning from red to grey,** and the shelter's 500 m from the control room never shows at all: I passed by putting it far away. Builder.
18. **176 to 255. "A scene draws 25% more guests."** Nothing on the map, the previews, the signs or the advisor told me what a scene is. Clicking the strip and the advisor did nothing (197, 198). I missed the round. Builder and core.
19. **177, 178. The letter's s.9 asks for an electric fence or a moat;** no fence or moat ever appeared to build. Core.
20. **205, 269. A pen previewed at "+24" or "+168" shut the park to 0 once placed**, because its new guest path lay outside every station's reach. The preview should show that. Builder.
21. **227, 199. "No room for a tyrannosaurus on our land"** stayed on screen while a spot that fitted existed (266). Builder.
22. **257, 259. Mammoth ground** is a fixed square of stakes for $0.5M with no countdown; nothing came of it before the cut. Builder.
23. **280. The armoury is an upgrade inside a station's panel;** the advisor quotes s.11 but does not say where. Found on a hunch. Builder.
24. **298. A near miss earns a day and "2 more columns" of land;** I never found where the columns were before the cut. Builder.
25. **300. The cut** comes mid-click with no transition; the first frame is dark and grainy enough to read as a broken render for a second. Look.
26. **305. A man runs at the door I am told to shut.** The one moral choice in the game; waiting for him got me caught at once (307). Gameplay.
