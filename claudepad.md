# claudepad (coordinator session; git-ignored)

## Session Summaries
### 2026-12-20T11:10Z
- **IDLE: nothing to build.** STATUS.md's first line and the first line of ~/coordinator/notes.md say so. Addendum 35 is carried out: every lane ended, everything pushed, all four workers released (w3 06:17Z, w2 09:26Z, w4 10:31Z, w1 11:07Z), handoff in `docs/dev/handoff/` (README + twelve lane pages).
- Live: `b347d6e8`, published 11:03Z (candidate 79 = 0bec924a, gate w1gate79: 2911 tests, ten stages). Main's head is docs after it. Eleven lanes' last heads on main; `lane/core` ae951872 red on 13 other-lane tests, not landed.
- Last candidates failed the gate four times on joins, each mended by me: first-half check (card names no place; island reads atomic; a line already up may stay), play harness's map press vs look's handsTheMapUp, batch.test's stale dry pin, three purity moves to exactMath, the radio key built twice (look's stands). R193: pack's worsening lands off (JOB.wakes.map 0). Next free ruling R194.
- Found and mended today: the trunk's node_modules links pointed into lane-pack's tree (relinked to the trunk's own store, no install); save-state.sh's sed filter had written empty files to coordinator/state since before 02:39Z (now awk; verified whole on origin; one commit b1e93e32 holds three lines with a released worker's address, not force-pushed away).
- If a new addendum arrives: act on it; no lane may be launched (Addendum 35) unless it says otherwise; no worker exists, so a gate would run on this machine (worker-gate-run.sh's local mode). Cron still runs disk-guard (10 min) and keep-heads + save-state (hourly at :23).
### 2026-12-20T08:44Z
- Addendum 35 rules now: finish on the rented machines, start nothing new; work moves to home sessions. Deadline 2026-12-21T18:00Z: every lane ended with a page in `docs/dev/handoff/`, everything pushed, every worker released, STATUS first line `IDLE: nothing to build`. R192 holds it (lanes' last gate ask 02:00Z on the 21st, report 04:00Z). Addenda 33 (three step-mode nights, all "Not yet"; fix items 1 to 4 first; R191) and 34 (disk guard in cron, `~/coordinator/bin/disk-guard.sh`, `keep-heads.sh` hourly) acted on. 35 addenda read.
- Live: `91c2b460` (08:17Z; gate w1gate70 on d8331edc, 2786 tests, ten stages incl. check:growls): unseen animal's growl (06:44Z), desk prototype `?desk=1`, room prototype `&room=1`.
- In the gate on worker 1: w1gate72 (cand/72 4b023609: + actors db06ca15 + sound cf734654), w1gate73 (cand/73 17a19e83: + look f1a34f58, red wash off, map teaching), w1gate74 (cand/74 f98ee054: + builder 7d31da94 + sound ace6cccd). Publish the highest green one by the loop.
- Ended (reports saved, 0 failed rows): desk 1, room 1, actors 21, look 31, sound 16, builder 25. Handoff pages on main: README, desk, room, actors, sound (mine); look.md and builder.md arrive with their branches.
- Still running, each on its last run: island 5, pack 6, gameplay 24, play 1, way 3, core 20. Way has Addendum 33 item 1 whole (ring no wider than sight, or an all-night lamp at each job). Core's head a233d494 is red on four other lanes' tests (R171's re-saved parks, step 3's day spots): keep R171, mend by moving seeds, else revert as revert commits by 20:00Z and push the red head as lane/core-r171.
- Workers: w3 released 06:17Z. w1 = the gate; w2 = island, core; w4 = gameplay, pack, way, play. Release each when its last job ends (`ssh dinopark-wN touch RELEASE`), w1 last; say so in notes.
- Next free ruling R193; last candidate 74. Still to do at the end: README table and measured gate times, remove ended lanes' trees, final STATUS top for a reader at home, `keep-heads.sh` and `save-state.sh`.
### 2026-12-20T04:55Z
- Live: `f712e14b` (04:02Z; gate w1gate64 on 92fd5ec3, 2636 tests): mapfix's M press-toggle and the knocked sheet kept in frame. Before it `17462c2d` (02:22Z).
- In the gate: w1gate66 on `cand/65` 0b6ffc31 (main + mapfix + way a05b14fb + his side's two playing tools + my HOW.md edits + night.test budget 30 s). Trial gate w3pre67 on `cand/66` c7e32c5c (adds gameplay d54505eb, actors f00b29c9 with art/round7) on worker 3; not publishable alone (R190 (2)).
- Publish order: 66 -> sound's joined head (unseen animal: rule, sound, body, art/round7, as one change per Addendum 29) -> look (round thirty, red wash off, HOW.md under 700 words).
- Design round 7 done: `docs/design/09-zones-and-screens.md` on main; R188 (09 is the plan; prototypes room and desk first), R189 (Addendum 32: step mode, no timing from real-time runs, balance to tools/play), R190 (growl clock in a refuge; one candidate; C crouches).
- Addendum 32 acted on; 32 addenda read. Addendum 33 (his side's three step-mode players on the map's night) is to come.
- Art accepted: art/rooms 34405efd, art/response 8caec2e9; joined as art/round7 b270b803 (2 actors tests fail on it alone, mended in f00b29c9).
- Lanes running (11): builder 25, island 5, room 1, desk 1, pack 6, actors 21, sound 16, gameplay 24, play 1, way 3, look 31. Core 19 ended (costs table on main, `docs/design/round-8/costs.md`); builder joins lane/core d3aa36f1 and mends the move screen's framing. Core 20 not written yet.
- Disk: removed 53 finished worktrees (0.85 GB each); 66% used.

### 2026-12-20T01:55Z
- Live `938019e1` (01:16Z; gates 55, 61, 62 green; 2612 tests). On main: island round four, actors 19, sound 14, way 1 (the map's night's rules, `&way=map`), pack 5, look 29 (the held map's picture, Astra's blood), rulings R183 to R187. Addenda 26 to 31 acted on.
- OPEN BUG, top priority: on the live map's night M lowers the pistol and no map is drawn (my frames `~/coordinator/jobs/units/mapfix-frames/`). Lane `mapfix` (wf_5c5628e5-e5b, `~/trees/lane-mapfix`) is finding it. STATUS tells his side not to play it yet. When the map comes up: say so in STATUS, launch the map-night stranger (`lane-proofm-brief.md`, `proofm-hand.md`, `proofm-after.md`, `bin/mapnight.sh`; its tree must not be `lane-proofm`, an old one holds that name; hand name proofm).
- In the gate: w1gate63 = 6e900088 (main + actors d1cebaef, the guard post's scene + builder e1d42a17: R185, check:island mended, the test page's map column). Waiter bc7yjbipq.
- Not on main: core aec493d8 (failed check:island: the follower meets the council on 10 of 20 seeds; core 19 mends it first, then Addendum 31's running costs behind `ISLAND_COSTS.on`, table to `docs/design/round-8/costs.md` for his side before any screen).
- Running lanes: gameplay 23, actors 20, sound 15, way 2, builder 25, island 5, core 19, look 30, mapfix 1, stranger B (proofpb on w3, second fight; R184 waits on it), design round 7 (wf_5e6a1648-443, synthesis; then I write the second run: two prototypes, cold players). Pack has no lane until the cold players report.
- Art accepted and told to actors and look: art/night-reads 12ae00db (plant-eaters' browse NOT wired: R186 (2), the owner's "great emergent gameplay here :)"), art/post-scene 60e157ba. Codex 0 of 2.
- Gates: a candidate may be gated on w3 too when no stranger is on it; I pre-run `pnpm check:island` here on any candidate holding island rules or screen changes (core's and builder's lanes had not run it). Out files of local-gate.sh stay empty until the gate ends.
- Addendum 31: his side builds two playing tools (frame by frame through the screen; the rules alone); no lane touches them; no conclusion about reaction, aiming or turning from a real-time agent night.

### 2026-12-19T21:47Z

- Live: `8fb8af28` (gate 50, 21:28Z). In the gate: 51 (dcce53c7, with island 3629578e), then 52 (b6f18914: + actors 52ee89de + look 9982ad12; whole suite running locally too).
- Addenda 22 to 29 tonight changed the night: no arrow, a held map (R173, R174), checkpoint with pistol and map (R175, R179), the lie and the town (R178), heard danger and blood (R177, R181), the unseen animal growls from where it is (R182), the all-clear's endings (R180), flares back (Addendum 25). Today's night stays live until a cold player on a fast machine gets through `&way=map`.
- Lanes running: way 1 (rules of the map's night; contract bd1b9093), look 29 (the map's picture, blood), sound 14, gameplay 22 (both told to end on a green head; next briefs: sound 15 = heartbeat, placed sounds; gameplay 23 = R182 (1) with R177's growl, then flares), actors 19, pack 5, core 18, builder 24, island 4, stranger A on w3 (B after it, brief ready).
- Design round 7 (zones as levels, the response screen, the break) launched 21:38Z: wf_5e6a1648-443, `~/coordinator/wf/zones.js`, brief `~/coordinator/jobs/zones/brief.md` (later rulings go under "Arrived since the round began"), worktree `~/trees/zones`. Its second run (two prototypes, cold players) is mine to write after reading `docs/design/round-7/result.md`.
- Astra jobs on w4: `art/checkpoint` and `art/blood` (2 of 2). Look at their photographs before accepting; then lines to look, actors, builder, sound.
- Waiting on his side: the owner on the character's line at the gate (draft in STATUS), results of three fast-machine players on `e19e4d1b`.

### 2026-12-19T20:20Z

- Live: `cbc4ee3c` (20:04Z; gates 44, 46, 47 published this evening as a792922c, ad368ab2, cbc4ee3c). In the gate: w1gate48 on 6cc4341a (pack 1c0ed2ef R167, core 985bf483 riding and eggs), w1gate49 on c8231f34 (actors b1a0c1f3, gameplay ac694906) behind it.
- Rulings today, mine: R167 (a refused pair gives up), R168 ("See..." restored), R169 (second fight: followers shrink before racks grow), R170 (riding and dearer eggs stay), R171 (TOWER.view [5, 7] as one commit from core).
- Running: gameplay 21, look 28, sound 14, island 4, builder 23, core 18, pack 5, actors 19; Astra `art/night-turns` on w4. Stranger AA (open land) has its verdict at lane/proofa d65d1fc8: the island's "freeze" is rule 14's cut with nothing after it; builder's bell and night is the mend.
- Next: publish 48 then 49; then the two cold players of 07 step 5 on w3 (briefs `lane-proof31pa/pb-brief.md`, `packnight.sh`, `proofp-after.md`); merge `docs/play/island-aa` after the next stranger starts; art slot two for look's gate-sign portraits.
- Scripts replaced or added: `on-worker.sh` now locks a worker tree; `packnight.sh` (untested until w3 is free).

### 2026-12-19T18:23Z
- Live: `a792922c` (18:22Z; gate 44 on 1bd1eaa1: builder twenty-two, the move in the owner's order; R167 on main). Before it `ccd03181` 17:56Z.
- In the gate: w1gate45 on `c6efb7f3` (scratch-pub) = main 12bbc8b5 + candidate 44 + pack a21076f9 + island 11cb8ec5 + sound ae0b8071 + look 67c2f8ff. Next candidate so far `c168cd33` (scratch-merge) = 45 + R167 + island 9efc0250; needs main merged again; actors b93e6bd8 conflicts with look in src/core/data/look.ts (told to merge and re-ask).
- Rulings this stretch: R167 (a following pair refused by a station's door twice gives the player up for WOUND.givesUpSeconds; bots run when empty with no rack; a night that never ends fails the check).
- Running: gameplay twenty, look twenty-seven, actors seventeen, sound thirteen, core seventeen, builder twenty-three, pack four (wf_52b22a39-e34), island four (wf_ed41661d-5fe; its first line to me is the list of stand-ins for an Astra brief), stranger Z on w3 (wf_687b9c55-149, the move, 50 minutes from 18:18Z).
- Next on w3 after Z: the second open-land stranger (lane-proof30a-brief.md, proofa-hand.md, port 47832; needs island three on main = gate 45), then 07 step 5's two people after pack four is live (docs/design/round-6/pack-strangers.md: four nights each, each night opened by a script that hides its address; pack four writes the end-of-night command in asks/coordinator.md).
- push.sh pushes only main and ignores its argument; save-state.sh pushes every lane, design and art branch (checked: all on GitHub).

### 2026-12-19T17:34Z
- Live: `40a5e92f` (17:28Z; gate 42, 2320 tests). Published since 16:00Z: a4c6b98e 16:17Z (island's open land, R163 built), 6a4d2905 16:35Z (gameplay nineteen), de8d0f20 16:57Z (second fight heard), 40a5e92f (actors sixteen with Astra's second-fight clips, sound twelve).
- At the gate: w1gate43 on 7fc97f32 (core sixteen 184ebc05 + stranger X's docs), then w1gate44 on 1bd1eaa1 (builder f03297f3). Waiter bq3ejb6g3. Left out until their lanes merge main: look 9203066f (rails, eyes), pack 81aee66a (R162).
- Rulings: R164 (second fight's racks 0.75), R165 (the raptor's warning is a narrow crest; art/raptor-display 291528a2 accepted, actors wires it), R166 (core's two lights taken; 07 section 20 rows as ranges; letters closed at the cut; open faults: money that buys nothing, Tours the one right answer).
- Strangers: W (night, `docs/play/breach-w/`: 68% lost; the stair, the relay's face, a man crossed undrawn), X (open land, `docs/play/island-x/`: understood at once, froze at month 19, Tours on ten zones of ten), Y running on w3 (zoo, move, island as one play; wf_64ea128f-695; its sheet hides the address behind bin/start-proofy.sh).
- Running (nine): gameplay twenty, pack three, look twenty-seven, actors seventeen, sound thirteen, builder twenty-three, island three, core seventeen, stranger Y. Briefs in `~/coordinator/jobs/units/`.
- STATUS's top was rewritten short at 16:25Z (old top kept below the line); update only by assert-and-replace on the top part.
- Owed: publish 43 and 44; merge X's docs (in 43); second open-land stranger after the island lane's mends; 07 step 5's two-fight strangers after pack three (tools/pack-played.ts, pack-strangers.md); core seventeen's two tables for ruling.

### 2026-12-19T16:00Z
- Live: `f5fc24ff` (15:46Z; gate 38, 2247 tests). Published this stretch: e0cbb459 13:44Z, e7111ceb 14:52Z, 3fada9b1 15:18Z (second fight behind `&fight=wound`), f5fc24ff (the move joined to the island behind `?day=island`).
- At the gate: w1gate39 on `~/trees/scratch-pub` 51ae6be5 = main 212cc528 + island 4cb23911 (open land, R163 built) + my one-line mend of `tools/first-half-check.ts`. Publish by the loop when green; then a live look at `?island=1&seed=6` and a cold stranger for open land on w3 after W.
- Rulings: R162 (the second fight: a kill's mate cries and comes; watchers seen; easy prey unchanged), R163 (the island's screen under a hand: two clicks to buy, drag never buys, clock at first real click, letters stamped, close first picture, something moves).
- Running (nine): gameplay nineteen, pack two, look twenty-six, actors sixteen, sound twelve, builder twenty-two, island three (wf_058c2ae3-5f7), core sixteen (wf_5f836004-c70), stranger W (night on e7111ceb, w3). Briefs in `~/coordinator/jobs/units/`.
- Owed: W's report (merge docs/play/breach-w, discount its goal-minute: the test door's note says N ends the night); 07 step 5's strangers once R162 with sound is on main; gameplay twenty = the island's night (art/island-night 79ec9703 waits); core sixteen's table of idle months for my ruling.
- New memory: gate-only-suite-green-heads; the memory index keeps neutral lines (strangers read it).

### 2026-12-19T14:25Z

- Live: `e0cbb459` since 13:44Z (gate 34; 2174 tests). Gate 33 was red on one test (I had taken gameplay's mid-round commit); gate 35 red on a stale save-check line (look's one box "Click the view to look around."); mended in candidate 36 = b87dd4b0 (look a43abe71, core 65878523, actors 8671d47d), at the gate as w1gate36; candidate 37 = b62f5d34 (36 + pack d43da9e4) queued behind it as w1gate37 from ~/trees/scratch-merge.
- Rulings today after R160: R161 (the island's first months; built by core fifteen: council's grant $12M), R162 (the second fight: a kill costs, the mate cries and comes; watchers seen; `WOUND.mateAvenges`).
- New lane `lane/pack` (tree ~/trees/lane-pack, w4): 07 step 3, the second fight behind `&fight=wound`. Its round one found wounding is free and "not yet more frightening"; round two (wf_8daa68b6-2de) builds R162.
- Running at 14:25Z: island two (wf_96aed69e-a72, w2), gameplay nineteen (wf_0298c599-90b, w4), builder twenty-one (wf_64e8728d-9bf, w2), sound eleven (wf_063fd488-4a6, w2), stranger V on the island's first screen (wf_4a7aab92-d8c, w3, lane/proofv, docs/play/island-v), pack two, look twenty-six (wf_977c4961-b77), actors sixteen (wf_a737264c-e22). No Codex job.
- Stranger U (whole game, docs/play/first-half-u): "The first-person switch was a complete surprise."; 68% of its night lost against rails it could not see; two bugs with gameplay (an unreachable job inside a gateless paddock; dilophosaurs in a park with none). My memory index had named the second half: reworded, file now strangers-instrument-neutral.
- Owed next: publish 36 then 37 by the loop (STATUS, PUBLISHED lines, notes, save-state); a night stranger on w3 after V (pack's ten questions are in asks/coordinator.md, 13:19Z; 07 step 5 wants two strangers, half their nights under each fight, after R162 is built); gameplay twenty = the island's night (07 step 4; core's nightPairs/cutReading; art/island-night waits); release w3 when no stranger is queued.

### 2026-12-19T12:00Z
- Live: `4e7eb1b1` (11:46Z; gate 30, 2070 tests). Before it `2e250ebf` (11:24Z; the island's rules on main). Gate w1gate31 running since ~11:58Z on scratch-merge `276d8ef4` = main 1610ce41 + actors 78e897ea + core 54d2d75f + look 154eb923 (look twenty-four steps 1 to 5, taken without a gate ask); background waiter started.
- Rulings added: R159 (the map may ink more jobs than sockets; the undone go out once the last socket is lit).
- Running lanes: gameplay eighteen (w4), look twenty-four (w4), builder twenty (w2), core thirteen (w2), sound ten (wf_c885c0b8-f79, w2: the heard flight must be the seen flight; its c7803308/e4ff7e99 did not typecheck with main and were held out), the island's screen lane (new: `lane/island`, tree `~/trees/lane-island`, wf_4024e7df-a40, w2, brief `lane-island1-brief.md`, 07 step 7 behind `?island=1`), stranger T (w3, on e1bc8b97).
- Ended and saved: sound nine (`lane-sound-9.json`), actors thirteen (`lane-actors-13.json`). Actors fourteen waits for art/answers and gameplay's answers (holding flag, `damaged` in goHome).
- Astra: art/island done `d6518f67` (accepted, pushed, handed to the island lane); art/island-night running on w2 (base d6518f67, out `jobs/art-island-night/out`); art/answers running on w4 (flinch, watch, limp clips, six coats, tall letter sheet; out `jobs/art-answers/out`). Codex two of two.
- w2 is loaded (27): when stranger T ends, w3 may take the island lane's browser work unless another stranger follows.

### 2026-12-19T10:50Z
- Published since 08:55Z, each gated on w1: e4608529 09:10Z (R151 no E, the lead in order, the helicopter sign; I mended tools/opening-check.ts for R151), 863a7144 09:52Z (the zoo live: tower, Threat dial, plots; the move on the test page; core eleven; sound eight), 25d7c089 10:17Z (builder's last two commits), 9d2c87b4 10:39Z (R154 and the flares gone; 1988 tests). Gate w1gate28 running on look e26db471 (aim on the sight, smaller sign, rim on every hurt, flare drawing gone).
- Design round 5 ended: docs/design/07-island.md and round-5/result.md are on main; STATUS's first bullet points the owner at them and at 07 section 18's twenty decisions. R155: 07 is the working design; build by its order; no island screen before step 7. Core twelve (w2) builds step 1 and the core's half of step 2.
- Rulings this stretch (all mine, in 03-rulings): R154 an animal earns the frame; R155; R156 his clock sentence is a note, not a card; R157 the way is shown in the world (a light over each job, the route's lamps, E from every side) after stranger S was lost 65% and 41% behind an arrow scripts follow perfectly. Contain not offered until its shell; the threat meter never sounds.
- Strangers: R (whole game, 8 of 10 answers right, surprise verdict spoiled by commit subjects in its context: keep main's last five subjects neutral before a stranger; memory saved), S (night on e4608529: hurt 5 times, 5 men lost in 16 minutes, so scripts under-count a person). T's brief is written (lane-proof23t-brief.md: sprawling at the door to an ending); launch on w3 when gate 28's build is live, or on 9d2c87b4 if the gate is red. w3 has been empty since about 10:20Z: it must not sit empty an hour.
- Running: gameplay eighteen, look twenty-four, actors thirteen (w4); builder twenty, core twelve, sound nine (w2). Ended and saved: sound 8, gameplay 16 and 17, core 11, look 22 and 23, builder 19, proofr, proofs.

### 2026-12-19T08:55Z
- Addendum 20 (his corrections to 06, the animals' minds: R150) and Addendum 21 (three nights at full speed on the Mac, all "Not yet": eleven findings) acted on. My rulings: R151 (rifle and map in hand as the door opens, no E), R152 (the night shows what it asks before it asks it), R153 (flares deleted, in force 08:25Z; contain not offered until the shell is built; undo the commit before).
- Published this stretch, each gated on w1: 504f1746 06:40Z, 9a65f86e 07:01Z, 424b2800 07:26Z, bde1e9e8 07:47Z, 595abdd1 08:18Z, 21788926 08:40Z (1895 tests; one arrow above the crosshair, rifle rising, corner door from the map's raise). Gate w1gate24 running on a9201b04 (look bbec01b5 with gameplay a4def793 and art/wayout afd4d3ca: R151 no E, lead in the night's order, R139 strict, helicopter sign).
- Island round restarted as wf_834fc304-818 (island2.js): synthesis written on design/island (07-island.md, round-5/result.md), prototype and two strangers running, then reviews and a revision. On its end: merge docs to main, point STATUS at them, start an island-core lane (build order steps 1 and 2). No island screen before that.
- Running: builder nineteen (w2; steps 1 to 4 done, its own gate ask pending), gameplay sixteen (w4), look twenty-two (w4), sound eight (w2), core eleven (w2), stranger R (w3, whole game from the plain address). dinopark-w2 is a new machine since 06:17Z; the never-ssh rule is over.
- Ruled 08:47Z: the threat meter never sounds (sound deletes park.threat).

### 2026-12-19T06:30Z
- **Addendum 20** (the owner corrected 06; the animals' minds as motive, never text): recorded as R150 (739ea29d). The island round wf_0e8d81ff-533 was stopped with five drafts done; **island2.js runs as wf_834fc304-818** (task wag7qhbxw): research:island-night, amend:a..e, collect2, judge2:*, synthesis (07 + round-5/result.md), prototype + 2 strangers, reviews, revise. Its DONE map carries the old run's eleven stages. Never resumeFromRunId it; revive by transcript if stages stop.
- Live is still `92fa8b9c` (06:14Z). **Gate w1gate18** on 9d1532a9 (main + gameplay 50dc8d14 bot fixes + stranger P's docs) started 06:23Z: publish when DONE (next publish due by 08:14Z).
- Stranger P ended (lane-proofp-19.json): not yet a shooter, lost 38%/75%, never short of rounds, lost 1 and 3 men. packMost stays 2.
- Running: builder nineteen (wf_cdf056ec-8e5), core ten (wf_9adc350e-273, told to end), gameplay sixteen (wf_9c747e74-864), look twenty-one (wf_7ff88ff5-bbc), stranger Q on w3 (wf_7031af02-6e6), actors twelve (wf_bd6069e0-04b), sound eight (wf_7c5ff254-3e1). Core eleven's brief is amended and waits for core ten's report (add `## ROUND ELEVEN STARTS HERE` to asks/core.md, then launch).
- **dinopark-w2 is a new machine since 06:17Z** (his side rewrote WORKERS.md and known_hosts_workers): usable; my scripts' guard removed. Plan: w1 gates; w2 builder, core, actors, sound; w3 strangers; w4 gameplay, look, Codex.
- Owed: decision 9 (flares) at 08:25Z; oracle three after core eleven's grounds; STATUS top says what to play at full speed on the Mac.

### 2026-12-19T04:58Z
- **Addenda 16 to 19 acted on.** 18 is the large one: the day game becomes zoo, then a forced move, then an island (his words whole in `docs/owner-notes.md` "Zoo, then island"; his side's ordering in `docs/design/06-experiences.md`, lines marked his/mine). R148 records it; R147 (parcels re-cut) withdrawn; design round 4 stopped (kept on `design/experiences`). 19: money is fine to 2026-12-23; w2 not replaced unless STATUS asks.
- **Design round 5 (the island) running since 04:44Z**: run wf_0e8d81ff-533, script `~/coordinator/wf/island.js` (+ `island.body.js`), brief `~/coordinator/jobs/island/brief.md`, worktree `~/trees/island` (`design/island`), judges to `~/coordinator/jobs/island/judges/`. Result will be `docs/design/07-island.md` + `docs/design/round-5/result.md` + a build order, to be merged to main and named in STATUS for his side. No island screen before the owner sees it.
- **Live: 224bb8b6 (04:50Z)**: gameplay fifteen step 2 (the player's own hit; a man dies only for a hurt player). At w1's gate: w1gate15 = 011a6df9 (sound seven 4df27870, actors eleven 0600ef65, words two f5e0cd56 on top of it).
- **R149 (mine)**: parks that own their packs gave a quiet night (first-timer 0 to 0.3 men); the band now stands the park's own raptors along the walk; gameplay builds it as step 4; eaf790b0 (step 3) is deliberately not gated.
- **Running**: gameplay fifteen, oracle two, core ten (ending; brief for eleven written: tower by his three sentences, threat meter, two plots, the move's state machine), builder eighteen (ending; brief for nineteen written), look twenty (first: the night's frame rate halved between bc2b5a15 and ced8833c on w3, 20-24 to 10-11 fps), stranger P on w3 (compact then sprawling at the door on 224bb8b6; first stranger on the hit of your own), Astra `art/zoo` on w4 (`~/coordinator/jobs/art-zoo/`).
- STATUS top rewritten short at 04:53Z (14 lines; old top kept below the line). Flares held to 08:25Z.

### 2026-12-19T03:08Z
- Live `6a55ff0a` (02:04Z). main 23812d47 (docs after: R141 to R144, stranger M, owner's side 0b1c30e3). **At w1's gate: w1gate10 on 8678c90a** (main b73e573f + actors ten 6be25452 + look eighteen 7f8d0bde: the guard's scene as Astra drew it, no eye turns, ground lead, stations lit from afar); publish when DONE green, main has moved only by docs.
- **Addendum 15 acted on** (R141; 05 amended; core nine all five steps, late parks 60f1a92b wait for gameplay step 3 + screens; design round 4 running wf_80251371-c77, drafts phase). **Addendum 16 acted on at 03:10Z** (R144: scenes stay as the themed viewing tower; teach by the advisor's line; lane words wf_82003c43-5fe builds the coined-words table, test and docs/design/words.md; round-4 brief fixed points 11 and 12; core ten = the two tower rules; builder renames "scene" on screen).
- Running: gameplay fifteen (wf_5906d404-671; rifle branch lane/gameplay-rifle 52af1a72 not yet asked for the gate; step 2 WIP 424d5efe), look nineteen (wf_ec265849-615), sound seven (wf_a929e7b9-d20), oracle two, core nine, builder seventeen (wf_7a1172d3-d4d), stranger N on w3 (wf_cc157edc-411), words, round 4. Cap raised to thirteen. No Codex job.
- Next: publish 8678c90a; gate gameplay's rifle commit at once when asked; decision 9 (flares) held to 08:25Z; stranger N's verdict into STATUS; round 4's result.md to his side.

### 2026-12-19T01:53Z
- Live: `d699c6fa` (01:36Z, builder sixteen step two). main head 7f80f6ec (R141, R142, 05 amended for Addendum 15). At w1's gate: `a0ece17b` (w1gate9, in ~/trees/scratch-art) = main + actors nine + builder b511e1a3 (step four, core eight) + sound six; publish when green.
- Addenda 14 and 15 (the owner, 2026-12-19): rifle at the door, few rounds, the guard's scene in front of you (no cut to a man), both die; a hit of your own (two states, no bar), large animals stunned, the night adds no animal (decision 4 falls), test parks remade as late parks, a design round on `docs/design/06-experiences.md`. Decision 9 (flares) held to 08:25Z.
- Running: gameplay fourteen (wf_37c82d9e-5f7; next: the rifle flip, then scene + hurt + stun), look eighteen (wf_5d36b23d-b45), actors ten (wf_2b915a5a-b70), oracle two (wf_5c1b4838-14b), stranger M on w3 (wf_653f31cf-e4d, lane/proofm), core nine (wf_e3f87c63-1c7: band adds nothing, test parks remade), builder seventeen (wf_7a1172d3-d4d: R142, its own list, whole first half by hand), design round 4 (wf_80251371-c77, wf/experiences.js, worktree ~/trees/experiences, result to docs/design/round-4/result.md). Codex on w4: art/mammoth (bg6j5t0p0), art/guard (bc2fpt3yx).
- Next: publish a0ece17b; then a full first-half stranger on w3 when M ends; gate gameplay's rifle-at-the-door commit alone when it asks; sound seven for the scene and hurt once gameplay names events; next Codex: the builder's five kit asks (asks/art.md).
- Workers: w1 gates + oracle + core + round-4 heavy runs; w3 stranger's alone; w4 the rest; w2 gone (never ssh). Agent cap raised to twelve here (Codex on workers counted apart, two at most).

### 2026-12-19T01:05Z
- Live: `bc2b5a15` (00:56Z): the night's jobs (a 3 s pull, four of six sockets open the door, a horn calls the packs; gameplay thirteen + look seventeen), on top of `811c2de3` (00:34Z: feel two, R135 with my (3): body 0.25 m taller than drawn) and `17a45fa6` (00:04Z: the first half's sound, the morning's art, core seven). STATUS top rewritten each time (14 lines).
- Rulings added: R136 (a broken pen mends in its turn, one per keeper yard a day, or now for money), R137 (the lost at every zoom, named on a click), R138 (the open park keeps its days; the mammoths land), R139 (no hit with nothing before it: 1 s in the frame of the last 3, or a tell 1.5 s before), R135 (3).
- Stranger L (the morning after, docs/play/morning-l, on main): "It was a wait, not a decision"; "a diorama with a wallet". Core eight (800a59c0) made R136 and R138 rules in 41 min; NOT gated alone: the builder (round sixteen, running) carries it and asks a joint gate. Sound six (82484eb3, ended) carries the builder's unfinished branch: gate it after that joint gate.
- At w1's gate: `w1gate8` on 068184ce = main da962ed1 + builder c9750ad8 (step two: the lost named, broken pen's card, wrong tells). Candidates live in ~/trees/scratch-pub (this one), scratch-merge, scratch-art.
- Stranger M (lane/proofm, run wf_653f31cf-e4d) plays the jobs build cold on **w3, alone**; gates run on w1 meanwhile; oracle's tables share w1 at 3 processes.
- Running: gameplay fourteen (band first; then R139; then the big one), builder sixteen, oracle two (wf_5c1b4838-14b), look eighteen (wf_5d36b23d-b45), actors ten (wf_2b915a5a-b70), stranger M; Codex: art/mammoth (w4, since 23:21Z), art/night-far (w4, since 00:58Z). Next Codex when one ends: the builder's five kit asks (asks/art.md 23:55Z: memorial board, numeral on the hammer, crossed star, guests unit, "something got out" at the widest zoom).
- A gate went red on a loose check of mine (the first-half check took the game's `sounds-<hash>.js` cue chunk for the hidden sounds page): the page's entry is now `soundpage`.
- The hold (Addendum 12) lasts until the owner's side writes or 08:25Z today: `HELD_05` all false.

### 2026-12-18T23:11Z
- Published four times since 21:00Z: `5f301e0a` (actors seven, sound four), `56cd78a3` (the builder's card before the morning), `983141ba` (gameplay twelve: four held switches off, a man takes each hit, R131, R132; actors eight), `3a28a802` (feel one, look sixteen, core six). Live: `3a28a802`.
- **dinopark-w2 is gone**: the builder lane released it by itself at 22:50Z. Never ssh to it (its address is another machine). Worker scripts refuse it; briefs now forbid RELEASE. Three workers: w1 (oracle's tables, feel), w3 (gates, core), w4 (gameplay, look). No worker draws the night above about 28 fps.
- Rulings R133 to R135 written (open-park mend; the band's pull 0.3 to 0.5; the shot reads height and allows a quarter second).
- At w3's gate: e0586f23 (builder fifteen 70744551 + sound five 3e0f9e64 + oracle 989d091e): the first half's sound and the morning's art.
- Running: gameplay fourteen (the band, then the big one), look seventeen (carries gameplay thirteen's jobs 530a6048 to main with their screen), feel two (R135), core seven, oracle one, stranger L on the morning (verdict coming; says the open park after the last card is "a diorama with a wallet").
- Waiting to launch when this machine's load drops under 16: actors nine, sound six (both on gameplay's jobs and wake), builder sixteen (after L's verdict).
- The hold on 05's decisions 4, 6, 8, 9 stands until the owner's side writes or 2026-12-19T08:25Z.

### 2026-12-18T21:05Z
- Addenda 11 to 13 read and acted on. 11: workers end when their work is done (`ssh dinopark-wN touch RELEASE`), none released yet; an empty worker ends itself after 60 minutes. 12: four Mac strangers on the night said "Not yet"; hold anything on screen that depends on 05's decisions 4, 6, 8, 9 until the owner's side writes or 2026-12-19T08:25Z. 13: the gun's faults, R131 and R132 written from it.
- Live: `35d540a1` (published 20:31Z). Before it `73f2ef5e` (19:51Z). Local main `78839b0c` holds R133, unpushed.
- In flight at 21:10Z: w4gate6 on 03be0b30 (actors seven + sound four), w1gate5 on e9ebaa8d (the builder's card before the morning). Combined candidate 258f3d5b waits for w4. Actors eight e09cea1c wants a gate.
- Running: stranger K (w3, on 73f2ef5e), gameplay twelve, core six, oracle one, builder fifteen, feel one, look sixteen, sound five. No Codex job.
- Rules learned: gates only on w1 or w4; `pkill -f "[j]ob-<name>"` over ssh; lanes run the purity test before `gate wanted`; look's 05ac7a3e is red on `tools/look/follow.test.ts`.

## Key Findings

- Decision trail: ~/coordinator/notes.md (append-only). Read it and ~/coordinator/ADDENDUM-*.md after any restart.
- Seat map: a builder-first, b breach-first, c twist-resistance-first, d smallest-game-first (Claude/Opus), e Codex astra. Folder names hide it from judges.
- Push with ~/coordinator/bin/push.sh (fetch, rebase if the owner's side pushed, never force). The owner's local agent does push to main (d08e24e ignored claudepad.md).
- Agent kickoffs start with: Read /home/user/.claude/plugins/cache/pstack-claude/pstack/0.9.147/skills/poteto-mode/worker.md before anything else.
- Workflow scripts: standard prefix from revive-workflow-agents, step() not agent(), finish(). Never resumeFromRunId a multi-unit run.
- Limits: 8 agents at once including Codex; 2 Codex jobs at once. Codex default gpt-6.2-astra @high; gpt-6.2-sol for ordinary code.
- Repo layout decided in ~/coordinator/briefs/scaffold.md: src/core, src/level (pure), src/contract, src/game, src/gfx, src/assets, src/viewer, tools/.
- Asset interface: AssetInstance { root, clips, setPose(clip, t), dispose } - animation is a pure function of time so screenshots freeze motion.
- Workflow scripts are assembled with ~/coordinator/bin/mkwf.sh <name> from ~/coordinator/wf/<name>.meta.js + prefix.js + <name>.body.js, then run with Workflow({scriptPath}).
- Codex jobs: ~/coordinator/bin/codex-job.sh <worktree> <brief> <outdir>, started detached with setsid nohup, then a run_in_background Bash waits for <outdir>/exit. Astra takes 11-26 minutes per job.
- Style: canopy won (packet-3); verdicts in ~/coordinator/jobs/style-panel-verdicts.json. Ruling: no near-black bodies, not orange-and-black.
- Check sizes before committing agent output (25 MB of sim JSON went into history in 6f20dc6).
- Timestamps: always take from `date -u`; use ~/coordinator/bin/note.sh "<heading>" for notes.
- Built-vs-missing asset list: a throwaway vitest file importing listAssets() from src/assets/registry.ts and ASSETS from src/contract/asset-names.ts (68 names; 19 built at 01:00Z on 2026-12-17).
- Integrators talk through ~/coordinator/asks/ (ready.md, <lane>.md); unit reports in ~/coordinator/jobs/units/*.json; referee's rule changes in ~/coordinator/jobs/referee-changes.md.
- Do not remove a worktree while any running job's brief names it; copy .audit notes to ~/coordinator/jobs/<job>/ first (lost the people batch's plates and notes this way on 2026-12-17).
- `pnpm shots <names>` has a 180 s limit per call: two or three assets per call. Plate comparison: node ~/coordinator/bin/pngdiff.mjs <shotsDir> <refDir> <asset>...
- Viewer staging: one `facility` test in src/viewer/main.ts (buildings, props, grounds get their own night camera); every parallel asset batch conflicted there. Only one job at a time may own src/viewer/main.ts and tools/shots.ts.
- Hosting (ADDENDUM-1, 2026-12-17): public at dinopark.discordwell.com via `tools/publish-site.sh` (force-pushes only the `site` branch). Gate before each publish: typecheck, tests, build, scripted batch of 24 all ending. Never publish a build a player cannot get through. Other never-rules stand (no force-push of main, no repo rename/delete, no money, no sandboxes).
- Astra = gpt-6.3-astra @xhigh from 2026-12-17T03:41Z; two Codex jobs at once at most; do not redo finished assets for the model change.
- OWNER REDIRECT 2026-12-17 (addenda 2, 3): owner's words in docs/owner-notes.md win; rulings R31-R49 in docs/design/03-rulings-from-the-owner.md. Verbatim lines to keep with dated comments: “Underwhelmed? That’s apex predators for you.” and the two advisor lines. `[...]` in his notes = set aside, do not design for it. Nothing before the break may hint at first person (game pages; README/STATUS may below a spoiler line). Art restarts from scratch, Astra 6.3 xhigh only, two looks (bright isometric builder / PS1 horror breach), no copying the named city builders.
- Old exit-condition list is no longer the measure of done; the owner's notes are.
- 2026-12-18: **dinopark-w2 is gone** (a lane ran `touch RELEASE` there at 22:50Z). Its address answers with another machine's host key: never connect, never remove the key. Every lane brief must say: never write RELEASE on a worker, never stop, create or delete a machine; only the coordinator does.
- 2026-12-18: no worker has a GPU; the night draws at 10 to 28 fps there (software WebGL on 8 threads, worker alone or not). Only the owner's Mac (35 to 60 fps) can judge feel at true speed; lanes judge by rules measured in Node and by a page with its clock slowed.
- 2026-12-18: the publish gate's opening and save checks read the rules: when a lane changes what a reload does or how a prompt is drawn, the check goes red by design and is mended in the candidate (tool-only commit), then that stage is rerun alone with `on-worker.sh`.
