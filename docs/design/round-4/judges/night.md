# Judge: the night, from the cut (round 4, experiences)

Lens: I designed the cut from builder to night. I judge what each draft's parks are in the dark: what the walk passes,
what is awake within earshot of it, what the racks hold, and whether a player standing in the dark would know the park
they built. My measures are 05 as amended on 2026-12-19, `research/night/need.md`, `proxy.mjs`, and 04 sections 7 and
8. I ran each draft's `sim.mjs` once from its folder, one at a time, and read the facts each one hands to `nightOf`.
Every number below is from those runs or from the file named. The proxy orders parks and is good to about a factor of
two (need.md section 8).

## Ranking

C, B, E, A.

## What all four share, and what none of them measured

- The median scripted park of every draft meets 10 of the proxy's 12 judged targets. Two misses are the same on every
  park: the first-timer's median men lost is 0 (target 1 or 2; the mean, 0.9 to 1.3, is inside), and the longest quiet
  stretch is about 170 to 240 s (target 90). need.md sections 6 and 8 find no row of the grid that meets either at any
  count. Both are 05's to settle. I mark no draft down for them.
- Every draft reaches the floor the same way: the walk goes into the ground. A makes the track a stretch of the walk;
  B and E make the halt a job; C makes the far gate a job. A's own ablation shows the stake: with the pack spread over
  its ground and no walk down the track, 10 in reach and 0 of 20 parks at the floor. This is the round's one real
  change to 05 rule 12, and it is a change to which places the band picks, which the band already does.
- The track is lit in A, B and C; E does not say. need.md: "A lit safari track through a ground (06 section 4) is not
  in the grid: its packs sleep on unlit ground." By 05's table a raptor sees 36 m in the light and 18 m in the dark,
  and rule 5 sends a woken pack at a player who passes it in the light. A lit walk with pairs 12 to 24 m off it puts
  the player in each pair's sight in turn. If a broken truce then calls the next pair, the ground plays like need.md's
  crowded pairs (table D): at 28 in reach the first-timer's lost nights go from 12.9 to 20.0 of 100, at 34 from 15.8
  to 27.5. Where a draft stands its pairs sets how much of that it risks: A 12 to 36 m from the walk, B 12 to 48 m,
  E within 24 m, C at 36 m, the edge of the light's sight and inside one earshot. Until the grid plays a lit track,
  only a median park of 28 or fewer in reach has room under the 20.
- How much each in-reach count is a measurement. C routes rule 12's walk over paths, lanes and the track and measures
  every pair, large animal and station to it. E measures to a straight-line walk through every halt. B fixes grounds
  at 12 to 48 m, pens at 96 m, large animals and stations at 24 m, and walks door, halts, shelter. A fixes every
  ground at 12 to 36 m, passes no large animals (`large: []`), and clamps the walk into 1,500 to 2,100 m, so R99's
  line always reads met. Only C's and E's counts are measured; A's and B's restate their rules.

## The drafts

**C, the drive, the hunt and the ride: first.** C's park in the dark is one raptor ground of 22 to 27 in pairs, 36 m
either side of a lit track, and the walk goes down that track to the far gate, which is always a job. There the horn
calls the ground's nearer pairs one at a time: the job stands inside the pack. The lodge at the front gate is a lit
station holding rule 12's rack, and the heavy gun once certified. Untamed plant-eaters on their ground are large
animals; tame ones "stand in the way". The tower is "A dark landmark, seen from far", which is the scene's row of 04
section 7 carried on, and the hatchery is a board. A player would know every row: the way they walk is the track
they watched the bus run. As run: in reach 30 [24-34] for the follower, 31 for the optimiser, 25 for the careful
player; first-timer lost 17 [9-22], 18 [14-20] and 11 [8-14] of 100; the skilled player 0 and 6 kills; the walk
1,519 to 2,063 m and down the raptor track on all 80 scripted and first-timer parks. One follower park loses 22, two
over. The careful park is a little better off for a reason 04 counts as security: its pen raptors sit behind moats,
so about 6 fewer are awake, and its animals wait a day longer (the cut on round 6's day 2 against day 1). The floor
is in the drag: the hand will not let go under 9 cells, 22 raptors full, and round 4's crate brings 12. The player
who builds only pens reaches the cut owning 12, 6 in reach: the first-timer loses 1 of 100, under 05's floor of 3,
and the skilled player kills 3. Nothing by day hints at a first-person game, but two rules serve only the night: one
raptor ground a park, and "The lodge keeps 22" with no reason on its board. Its sim also takes the moat point of 04
section 8 from every park with a raptor ground (line 667), which its design never says. The three test parks: one 5
by 10 raptor ground with its lodge fits today's 30 by 20 map, drawn with `ground.drive` and `vehicle.shuttle` from
the kit, and the far gate as a job is one place added to rule 12's list. Remakeable today.

**B, the night's park raised by the day: second.** B starts from need.md and it shows. Its park in the dark: one to
three grounds no wider than 5 cells, every raptor within 48 m of the track ("The fence never holds them"); the halt
a job, so the walk runs the track; a lodge at the halt is a station with a rack; the plant-eater a stable rides is
still one of the walk's large animals, stunned and never killed; the night's kills are missing from the ground the
next morning. As run, the most even nights of the four: in reach 30, 31 and 29 [25-34] for follower, optimiser and
careful; first-timer lost 14, 15 and 14 (worst park 17); 3 or 4 large animals by the walk on the median park. Its
lenders close the floor: a park that misses a deadline with no ground gets one stocked with 24 raptors in
place of the bridge's loan. The pens-only park then holds 26 in reach and its first-timer loses 11 of 100, a little
easier than the follower's 14. That is the owner's "a little bit easier" for bad decisions, carried by the day, and
B is the only draft where no player meets a thin night. Against it: its distances are its rule restated; the careful
park is no better off (14 against 14); the cut day is copied from today's park files, so good security making the
animals wait is never played under B's rules; and the lenders' crew takes down a player's pens to make room.
Nothing by day hints, and its fourth-to-first line names no cause on purpose. It deleted scenes (written before fixed
point 11), so its night has no landmark row. The test parks: grounds 5 wide on the 30 by 20 map with the halt as a
job. Remakeable today.

**E, the ground and nothing else new: third.** E's park in the dark is the plainest: one or two grounds of raptors in
pairs within 24 m of the drive, every halt a job, and the walk in along the drive and back out, so each pair is
passed twice. As run: in reach 26, 24 and 24 [18-32]; first-timer lost 11, 10 and 8 [4-18]; skilled 0; kills short
on 4 of 80 parks and one walk out of R99's band. It has the most room of the four under the 20 lost nights, and the
careful park is a little better off (8 against 11) because its pen raptors are held. Its licence of 30 is a ceiling
with a day reason on screen. The test parks could be remade today almost wholly from the kit (`ground.park`,
`fence.wire`, `ground.drive`, `vehicle.shuttle`, the velociraptor's pack clips). But E leaves out the ride and the
hunt, which are the owner's sentences, and with the hunt it loses the lodge, the one part of the day that makes the
night better. Its reason, "the night already gives the player the shooting, in the dark, as a surprise", is a good
line about the cut and no ground for dropping his words: fixed point 2 lets guests shoot. Its pens send 6 and 3
raptors to the night where the band sends 4 and 2 (need.md section 3). The pens-only park: 8 in reach, 1 lost of 100.

**A, 06 with numbers: fourth.** A's park in the dark is the most crowded and the least known. A safari ground of 16
to 20, a hunt ground of 10 to 14 with its lodge a station at the gate, a ride ground of harmless tame plant-eaters,
and a stable that is "A dark building. A refuge with nothing in it", a kind of refuge 05 does not have. As run: in
reach 30, 34 and 34 for follower, optimiser and careful; first-timer lost 14.0, 15.8 and 15.8; 4 of 80 parks over
20; the median park's racks full at 54 rounds. Its careful park is the one in the four drafts that is worse off
at night than the follower: it moats its pens and puts 34 raptors on grounds. Its animals do wait: the bell
brings the cut on 9 of 20 careful parks. Everything rests on every ground's track being a stretch of the walk,
played as a fixed distance and a clamped length; three tracks on one walk may not fit R99, and the clamp hides it.
No large animal is placed, so its table cannot say where the night's big ones stand. The pens-only park: 4 in reach,
first-timer lost 0.8, kills 3, quiet 287 s. Its test parks need the 38-column site (`SITE`, read by 26 files, the
night's map among them) and a walk rule the band does not have. Its ablation table is the most candid of the four.

## Winner: C

C is the only draft whose night is measured on a walk the band would choose. Its median parks hold 25 to 31 in reach,
in pairs at the edge of what a raptor sees in the light, with a job inside the pack and a lit refuge at its gate. Its
careful park is a little better off because of a security decision 04 already rewards. Every row of its night table
is something the player built and would know by its shape, the tower included. Its floor is in the drag, with no
rule to read.

## What to take from the others into C

- From B: the lenders' stocked ground for a park that misses a deadline with no raptor ground, without the crew that
  takes down pens. It is the rounds' answer to the thin night, and it keeps the owner's order. B's ridden plant-eater
  as a large animal at night (rule 9: it warns, charges, is stunned and damaged). The night's kills missing from the
  ground the next morning, and from E, the survivors breeding back.
- From E: its margin. Until the grid plays a lit track, size the longest raptor ground so the median park holds 28 or
  fewer in reach; C's 11 cells put the follower's worst park at 34.
- From A: the hand that carries a station when a track would lie outside every station's cover, so a lit refuge
  stands by every ground. And its ablation discipline: the synthesis's sim prints what the floor rests on.
- C's own, made explicit: pairs stand between 36 and 48 m of a lit track, written as a rule of the night; the moat
  point reads pens only, as A and E read it; the lodge's board shows the 22 it keeps as the reserve's stock.

## What must not survive

- From A: a walk asserted through every ground at a fixed distance and clamped into R99's band; a night table with no
  large animals; the stable as a dark refuge.
- From B: the lenders' crew taking down pens; pens at 96 m and large animals at 24 m by guess; a cut day borrowed
  from today's files in place of 04 section 8's wait.
- From C: the moat point lost to every park with a raptor ground, unannounced; a floor of 22 kept by the lodge that
  nothing on screen explains.
- From E: the ride and the hunt left out; pens sending 6 and 3 raptors where the band sends 4 and 2.
- From 06 section 4: the lodge as "the most rounds in the park". Every draft rightly kept rule 12's 1.6 a raptor
  awake and no rack over 12. The phrase must go with it.
- From every draft: a lit track through a pack scored as the grid's unlit ground. The synthesis puts the lit track
  in the grid before it trusts any lost-night number on a ground.

## 06 section 7, decision by decision

1. **Zoo first, one experience a round in rounds 4 to 6: stands.** The cut comes 1 to 3 days into round 6 (C day 1
   or 2, A 2 or 3), so the night's raptors are set by the end of round 5. Round 6's experience must be one whose
   night role needs no days.
2. **The ride and the hunt together: overturned.** The hunt in round 5: its raptors and its lodge must stand before
   the cut, and the lodge is the cheap s.11 armoury in the tyrannosaur's round (C). The ride in round 6, where it
   costs the night nothing (A, C).
3. **Where the tower is taught: stands, with his lean.** Round 2, at his moment and with his line (C). At night the
   tower is the landmark 04 section 7 gave the scene; taught early, more parks carry one to the cut.
4. **Tame animals harmless at night: overturned.** A ridden plant-eater is a large animal as 05 rule 9 has it. The
   night needs 3 to 5 large animals by the walk (need.md section 2), and no draft measured a night without them.
   Harmless is a new night rule. The careful player's reward is the moat and the wait.
5. **The lodge's racks are the night's rounds; the lodge may be the armoury: stands, reworded.** The lodge is a lit
   station at its ground's gate with rule 12's share, 1.6 rounds a raptor awake and no rack over 12. It puts a refuge
   and brass where the pack is, by the player's choice. That makes the night better, and it raises no rounds.
6. **Rivals are a letter, an egg price and a pen that draws less: stands.** From the night's side the IPO's line may
   say "accidents" as he wrote it: breakout bills already tell of accidents by day, and the word says nothing of a
   first-person game.
7. **The night adds nothing, even on a thin park: stands.** It is his ruling. The answer is in the rounds: B's
   lenders' ground. Without it the pens-only park is a night of 4 to 8 in reach, under 05's floor of 3 lost nights.
