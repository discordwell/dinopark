# Handoff: picking this work up cold

Written by the coordinating agent on the rented machines, from 2026-12-20, for the sessions that go on from the
owner's own machine. One page per lane sits beside this file. This page is the map: what state each lane is in,
how to gate and publish, and what must stay true.

Read first, in this order: `docs/owner-notes.md` (his words, verbatim; they win), `STATUS.md` (what is live and
what is not good), `docs/design/03-rulings-from-the-owner.md` (every ruling, numbered, each with its undo),
`docs/design/09-zones-and-screens.md` section 14 (the build order), then the lane pages you mean to restart.

## The lanes

A lane is one agent with one branch, `lane/<name>`, in a worktree of its own. It merges `main`, works, asks for
the gate, and its head goes into a numbered candidate. "On main" below means the head named is an ancestor of
`main`; "gated" means a candidate holding it passed every stage; "neither" means its own suite's word only.

Every lane has ended. Eleven of the twelve have their last head on `main`, gated and live at `b347d6e8`
(published 2026-12-20T11:03Z, gate on candidate 79: 2,911 tests, ten stages); the twelfth, core, is on its branch.
Each lane's page says "in the gate" or "gate asked" where it was written before this; this table is the last word.

| Lane | What it owns | Branch | Last head | State on 2026-12-20T11:06Z |
| --- | --- | --- | --- | --- |
| way | the map's night's rules: the held map's circle and fan, rings, the lie, the town's gate | `lane/way` | 4dec52bb | on main, gated, live |
| look | the first-person picture: the paper map, hands, HUD, lamps, key pictures, the red wash | `lane/look` | f1a34f58 | on main, gated, live |
| gameplay | the night's rules: animals, growls, guards, rounds, flares | `lane/gameplay` | 95f1dcc2 | on main, gated, live |
| sound | every sound, the hearing log, the sound pages | `lane/sound` | ace6cccd | on main, gated, live |
| actors | bodies and scenes: the guard's save, the opening, the guard post | `lane/actors` | db06ca15 | on main, gated, live |
| pack | how packs fight and how the island worsens through a night | `lane/pack` | b3e993ca | on main, gated, live; its worsening switched off (R193) |
| builder | the zoo's screen, the move, the test page | `lane/builder` | 7d31da94 | on main, gated, live |
| island | the island's day screen | `lane/island` | 162a8592 | on main, gated, live |
| core | the island's rules: money, costs, letters, the cut to the night | `lane/core` | ae951872 | **neither on main nor gated**: three rounds of rules wait behind 13 tests of other lanes (its page says which and why) |
| room | every zone's keeper room behind the map's night (`&rooms=1`, R234 to R236); before it prototype 1, one zone's (`&room=1`) | `home/rooms`; `lane/room` | its branch's head; ddad32ec | the prototype on main and live on the test door; the rest to merge |
| desk | prototype 2: the chair's move and the response screen (`?desk=1`) | `lane/desk` | db938195 | on main, gated, live on the test door |
| play | the two tools agent playtesters use (`tools/proof/hand.ts --step`, `tools/play/`) | `lane/play` | 6d837ceb | on main, gated, live |

**Joins the coordinator made when the last candidates were built.** Each lane's page was written before these, so
where a page and this list differ, this list is what `main` holds:

- **The radio's key** was built by both the way and the look lanes. The look's stands: `KEYCAP_AT.radio`, shown
  until the radio has answered once. The way's `RADIO.keyAtMetres` is left unused, and its test in
  `src/core/breach/lie.test.ts` reads the look's height.
- **The island's worsening is off** on both nights (`JOB.wakes` `{ today: 0, map: 0 }`, R193). The pack lane's page
  says `map: 1`; it measured that value, and at it a first-timer lost more men. The gameplay lane's mend since
  then brought men lost inside the owner's target, so the first thing to measure is both together.
- **The play tool's map press** uses the input layer's own "up", in `tools/play/nightPlay.ts`. Without it a night
  through the tool differed from the same night through the rules. (Since R206 the paper handed up at the guard post is
  no longer a raise: control comes back with the map down, and `handsTheMapUp` is gone.)
- **`tools/play/batch.test.ts`** no longer asks for a first-timer dry more than 5 minutes with full racks (the
  gameplay lane's mend took that to none on that night); it asks that empty racks leave him dry longer than full.
- **`tools/first-half-check.ts`**: the island night's card names no place a man fell (the look's step, on a cold
  player's finding); the island's reads are one call each, so the check cannot read an island already handed to the
  night; a line already up before the cutting click may stay up while the island is still on the page.
- **Three calls moved onto `src/core/geom/exactMath.ts`** in other lanes' new rules code, as the play lane's purity
  rule asks: `frontback/checkpoint.ts` (atan2), `breach/animals/spawn.ts` (sin, cos), `breach/wayLamps.ts` (hypot).

Ended earlier, their work on main: mapfix (the M key as a press), design rounds 1 to 7 (`docs/design/round-*`),
the cold players (`lane/proof*`, accounts in `docs/play/`).

**Restart order at home.** The night is what the owner judges first. His side's three step-mode players could
not finish the map's night (`docs/play/night-step-11` to `-13`, ruling R191); what they named first is now on the
test door and has not been replayed by a player. So, first:

1. **Replay those three parks in step mode on what is live** (`/?park=compact|sprawling|exposed&attack=door&way=map`),
   before any lane restarts, and let the accounts choose the order of the rest. Mended since their nights: a lamp
   burning all night at each job the town's gate waits for, and each job's own beacon; the radio calling at the
   lockdown with its line and its sound, and E shown at it; a pack that hurt the player goes back to its food, and a
   man's death ends the fight with his killer's pack (a scripted first-timer's men lost went from 2.94 to 0.94 a
   night); the save logged sound by sound; a drawn gun showing its rounds at once; the red wash gone; the map taught
   at the guard post. Not mended: `job.done:1` still sounds under the map's night; the oval and the fan draw a
   fresh error at each raise (the way page, item 10, wants a ruling); the booth, the wrecks and the town's gate have
   no colliders; the paper leaves out rails, barriers and walls.
2. **way** with **look** beside it, for what that replay finds and the four unmended things above; and the way
   lane's own finding that a map's night in `tools/play/` runs about twenty times slower since its warmed fields
   (the play page), which makes every balance table slow.
3. **core**: its branch must first choose between re-pinning the room's, the way's and the night's tests to its
   re-saved parks and taking the tower's longer reach back out. The costs tables
   (`docs/design/round-8/costs.md` and `costs-2.md`) wait on the owner's choice.

Then gameplay with pack (the worsening and men lost measured together; the racks on the map's night, where a
first-timer on the exposed park is still without rounds about 8 minutes a night; flares, built and off, wait on the
owner's choice of what a flare does), sound and actors (the pack backing off must be seen and heard as backing off;
the room's and desk's cues), island and builder (the wait after the island's cut), the two prototypes (each still
owes a cold player before it leaves the test door, R188), play.

## The gate is advice (the owner, 2026-12-21)

"The gate should be advice ... advisory, nonblocking." This overrules what the two sections below say about order. The newest work goes to `main` and is published as soon as it builds and a night can be played through to its end; builders start from it. The gate runs alongside or afterwards and what it finds is written in `STATUS.md` as things to look at. A build is held back only for a crash or a dead end that makes the game unplayable. A check that enforces a rule of the game measures a default, not a law: nobody starts a fix only to turn it green. Two things are not the gate and still come first: nothing private is published (the leak check on the built site), and nothing before the night hints at it (his own rule; the surprise checks). His words are in `docs/owner-notes.md`.

## The gate, as commands

A candidate is a commit: `main` merged with one or more lane heads. It is gated whole, never a lane alone. From
a clean checkout of the candidate:

```sh
pnpm install --frozen-lockfile        # pnpm 10, Node 24; Playwright's Chromium must be installed once
pnpm typecheck                        # 3 s
pnpm -s test                          # the whole of vitest: 12 min on 8 threads (2,800 tests)
pnpm -s build                         # 7 s
pnpm -s play:node batch all 1 8 4 skilled   # 24 scripted nights in Node; 1 min 40 s; no browser
pnpm -s proof:shapes 1                # browser; 42 s; then: git checkout -q -- docs/proof
pnpm -s check:first-half              # browser; 5 min: the zoo, the move, the island, the tower view
pnpm -s check:opening                 # browser; 2 min
pnpm -s check:island                  # browser; 11 min 30 s (budget one hour on a loaded machine)
pnpm -s check:growls                  # Node, one thread; 15 min 30 s: every bite comes after its animal's growl
git checkout -q -- docs/proof
node tools/save-check.ts              # browser; 2 min; needs the build; prints "all checks passed"
```

Green means: every command exits 0; the batch prints 24 lines matching `skilled: (escape|contain)`; the last
line of the save check is `all checks passed`. The times are measured on one gate of 2026-12-20 (candidate 70) on a rented 8-thread machine with no GPU
(software WebGL). Run in a row they sum to 50 minutes; the gate's script starts `check:growls` beside the other
stages right after the install and collects it before the save check, which brings the whole to about 35. The browser stages are `proof:shapes`, `check:first-half`,
`check:opening`, `check:island` and the save check; some vitest files also open a browser
(`src/game/app/testDoor.test.ts` is the slow one: it times out under heavy load and passes alone).

`check:growls` exists from the candidate that holds the gameplay lane's unseen-animal rule; the gate's script
runs it only where `package.json` has it.

Rules that kept the gate honest:

- Gate only a head whose lane reports its **whole** suite green at that commit. A focused run is not enough.
- A stage that fails only under load (a timeout) is run again alone before anyone is blamed.
- A candidate that changes a level's shape re-pins `tools/level-pins.test.ts` in the same commit and says so
  to the lanes that hold pins.

## The publish, as commands

Only a candidate that passed every stage, and only after it is merged to `main`:

```sh
git fetch origin main && git merge --no-edit origin/main     # the owner's side pushes to main too
git merge --no-edit <candidate>                               # then:
pnpm typecheck
pnpm -s vitest run tools/words.test.ts src/purity.test.ts src/game/app    # the surprise checks, below
git push origin main                                          # never force
bash tools/publish-site.sh                                    # builds, force-pushes dist/ as the one commit of `site`
grep -rlE 'coordinator/|owner-notes|ADDENDUM|reference/' dist    # must print nothing; add the names of anything private on the machine that builds
curl -s https://dinopark.discordwell.com/version.txt          # shows the short hash within two minutes
curl -s https://dinopark.discordwell.com/ | grep -c -i 'island\|fight\|wound\|way=map'     # must print 0
```

Then `STATUS.md` says which commit is live and what is new, in the first fifteen lines, and is pushed.

What must be true on the server: nothing a session does. The owner's web server fetches the `site` branch every
two minutes and serves it; `version.txt` is written by the script.

What a session needs that only the coordinator's machine had: **a key that may push to the repository**
(`main`, the lane branches, and a forced push of `site` alone). It is a deploy key of the repository with
write access, used by `git push` and by `tools/publish-site.sh`; it is in no file of this repository and must
stay out. Nothing else: the route to the models that agents and Astra jobs used belongs to the machine a
session runs on.

Never: a forced push of `main`; a publish of a build a scripted player cannot finish; anything private in
`dist/`.

## Numbers

- **Candidates** are numbered in order, with the gate that ran them (`w1gate66` ran candidate 65's successor;
  the number is only a name). The last used here is 79 (`cand/79`, merged to `main` as `b347d6e8`). A candidate lives on a local branch `cand/<n>` and is
  pushed as `keep/...` if it was never merged.
- **Rulings** are R1 to R201 in `docs/design/03-rulings-from-the-owner.md`, each dated, labelled the owner's,
  the coordinator's or (R194 on) the coordinating session's, with its undo. The next free number is **R213**. A ruling is inserted before the line that
  starts "**The held map stays the owner's picture.**".
- **Addenda** from the owner's side are numbered 1 to 35. They are not in the repository; each one's effect is
  in a ruling and in `STATUS.md`.
- **Design rounds** are `docs/design/round-2` to `round-8`; the designs they produced are `04` to `09` in
  `docs/design/`.

## Checks that must stay green

- **The surprise.** Nothing in the first half may hint at what the game becomes. `tools/words.test.ts` (every
  word a player is shown is judged; `docs/design/words.md` is the list), `src/purity.test.ts` (the rules import
  nothing from the screen), `src/game/app/plainAddress.test.ts` and `testDoor.test.ts` (the plain address loads
  nothing of the test door, the prototypes or the map's night). The test door (`/test/`) is the only way to
  anything unfinished. The first screen of the README shows nothing of the second half either.
- **The leak grep** on `dist/`, above, at every publish.
- **Level pins**: `tools/level-pins.test.ts` holds a hash of each reference level. A change to how a night's
  level is made must re-pin on purpose.
- **Words the owner gave** are marked in the code with a dated comment and are never reworded. `grep -rn "The
  owner, 20" src` lists them.
- **Six tests were red on the owner's machine and green on the rented ones**: `tools/level-pins.test.ts` (seed 1
  on compact, sprawling, exposed, rich and fenced) and `tools/proof/run.test.ts` (r2). The play lane found why:
  the rules called `Math.sin`, `cos`, `tan`, `atan`, `atan2`, `asin`, `hypot` and `**`, whose last bit the language
  leaves to the engine, and a level's hash followed it. Every such call in `src/core` and `src/level` now goes
  through `src/core/geom/exactMath.ts` (only `+ - * /` and `sqrt`), `src/purity.test.ts` fails on a new one, and
  the pins did not move. **Not yet confirmed on the owner's machine**: run `node tools/same-bits.ts` there (exit 0
  means the same bits), then `npx vitest run tools/level-pins.test.ts tools/proof/run.test.ts
  tools/same-bits.test.ts`. `src/game/sound/engine.ts` still uses `Math.hypot` (what is heard at the edge of
  hearing could differ by a bit between machines).

## How agents play the game

`docs/play/HOW.md` (under 700 words, kept true to the game in the same commit that changes a key) and
`tools/play/README.md`. The owner's rule (R189): an agent that plays through the screen plays in step mode;
nothing about timing, reaction or aiming is drawn from a real-time agent run; balance questions go to
`tools/play/` over many seeds; every account names its tool in its first lines; a cold player's brief gives
what HOW.md lists and never the goal, what the night holds, or where anything is. Every finding names the frame
it rests on, and somebody looks at that frame before the finding becomes work.

## Astra (the art)

All art is made by the Codex model the owner named, at its highest effort, one batch per job, at most two jobs
at once. A job gets a real brief: what the pictures are for, the owner's words they serve, the files to make,
the style packet (`docs/art/style-packet.md`), what not to copy, and a second pass from photographs of its own
result in the game. Every brief opens and closes by saying it comes from the coordinating agent and not the
owner. A batch is accepted only after the coordinator has looked at its plates, cropped and enlarged, and
written what reads and what does not; what does not read goes into the next brief.

- The briefs: on the branch `coordinator/state`, folder `briefs/` (one file per job).
- The accepted art's sources: `src/assets/` (kits by kind; `src/assets/looks/brochure/` is the live look), with
  each batch's branch `art/<name>` kept on the remote when it is not whole on `main`.
- The art's own notes per look: `docs/art/`.

## The coordinator's own state

The branch `coordinator/state` holds the coordinator's notes (`notes.md`: every decision with its why and its
undo, newest last), every lane's asks file (`asks/`: how lanes and the coordinator talked), every brief and
report (`units/`, `briefs/`), and the scripts (`bin/`: the gate, the publish loop's helpers, the disk guard).
Lines that named anything private are withheld there.

## What I would do differently

Each of these cost real hours here.

- **Put agent players in step mode from the first day.** For two days cold players played in real time on a slow
  renderer, and their accounts were read for reaction and aiming. None of that could be trusted, and several
  rounds of night tuning stood on it. The step tool and the rules-only tool came from the owner's side on the
  last day; they should have been the first thing built.
- **Look at the frame before believing the finding.** Agent players report with confidence things a person
  would not have read that way, and miss things a person sees at once. Every finding that became work without
  somebody opening its picture was a coin toss. The reverse also holds: my own claim that the map did not come
  up was wrong because I photographed it after letting the key go.
- **One long-lived lane per owned thing, not a new lane per task.** Lanes that kept their branch and notes across
  rounds (gameplay, look, sound) got faster. One-off lanes spent their first hour learning what the last one
  knew.
- **Gate candidates, not lanes, and only whole-suite-green heads.** Early gates of a lane alone passed and the
  merge then failed. A candidate of several heads, gated once, was the unit that worked. Queue the next
  candidate on top of the one in the gate instead of waiting.
- **Give the plain address nothing unfinished, and give everything unfinished a switch on the test door.** This
  is what let a publish go out every hour or two without a player ever meeting half a feature. Keep it.
- **Write the owner's words into the code where they are used, dated, and grep a quotation before attributing
  it.** Twice a sentence of the coordinator's or of the owner's side was labelled his in a brief.
- **Briefs say what the first screen shows and nothing more, for a cold player**; and for a lane they say which
  folder to stand in, which machine to load, never to install, never to kill by pattern, and to clear their own
  scratch. Each of those lines exists because its absence broke something once.
- **Watch the disk and push everything hourly from the first day.** A worktree is most of a gigabyte. Eighty of
  them and a lane's exports filled the coordinator's disk in a night, and unpushed heads sat on a machine with
  no snapshot.
- **Measure before designing numbers.** The costs tables, the map's minutes and the racks were all argued on
  paper first and settled in an hour once a tool printed them over twenty seeds.
- **Fewer, larger design rounds.** Rounds 2 to 7 each ended in a document the next round partly overturned. The
  owner's corrections arrived faster than a round finished; a one-page design played the same day would have
  met them sooner.
- **Run the checks a lane did not run before believing its "green".** The last day's candidates failed the gate
  four times, never on a lane's own work: each time one lane had changed what another lane's check or tool
  assumed (a card's wording, when the map counts as up, a pinned measurement of a fault since mended). A lane's
  whole suite on its own head says nothing about the join. Budget one gate per join, and run the joined head's
  browser check locally before queuing it.
- **Never let a lane install, and check the trunk's `node_modules` before removing a lane's tree.** One install in
  a lane's tree re-pointed the trunk's seven package links into that tree; removing the tree a day later left the
  trunk unable to typecheck or build until the links were pointed back at the trunk's own store.
