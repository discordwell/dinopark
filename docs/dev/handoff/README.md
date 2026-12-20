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

This table is rewritten as each lane ends. The state today is in the last column of each row.

| Lane | What it owns | Branch | State on 2026-12-20T08:54Z |
| --- | --- | --- | --- |
| way | the map's night's rules: the held map's circle and fan, rings, the lie, the town's gate | `lane/way` | last run; a05b14fb on main |
| look | the first-person picture: the paper map, hands, HUD, lamps, key pictures, the red wash | `lane/look` | **ended**; e6d35df3 on main; f1a34f58 in the gate |
| gameplay | the night's rules: animals, growls, guards, rounds, flares | `lane/gameplay` | last run; d54505eb on main |
| sound | every sound, the hearing log, the sound pages | `lane/sound` | **ended**; cf734654 on main, gated, live; its last head ace6cccd in the gate |
| actors | bodies and scenes: the guard's save, the opening, the guard post | `lane/actors` | **ended**; db06ca15 on main, gated, live |
| pack | how packs fight and how the island worsens through a night | `lane/pack` | last run; fff508b9 on main |
| builder | the zoo's screen, the move, the test page | `lane/builder` | **ended**; e1d42a17 on main; 7d31da94 in the gate |
| island | the island's day screen | `lane/island` | last run; ac7b5c7d on main |
| core | the island's rules: money, costs, letters, the cut to the night | `lane/core` | **ended red**; ae951872, neither on main nor gated: three rounds of rules wait behind 13 tests (its page says which and why) |
| room | prototype 1: one zone's room behind the map's night (`&room=1`) | `lane/room` | **ended**; ddad32ec on main, gated, live on the test door |
| desk | prototype 2: the chair's move and the response screen (`?desk=1`) | `lane/desk` | **ended**; db938195 on main, gated, live on the test door |
| play | the two tools agent playtesters use (`tools/proof/hand.ts --step`, `tools/play/`) | `lane/play` | last run; the tools themselves are on main |

Ended earlier, their work on main: mapfix (the M key as a press), design rounds 1 to 7 (`docs/design/round-*`),
the cold players (`lane/proof*`, accounts in `docs/play/`).

**Restart order at home.** The first three, because the night is what the owner judges first and his side's
three step-mode players could not finish it (`docs/play/night-step-11` to `-13`, ruling R191):

1. **way**, with **look** beside it: a ring a person can walk to and a job seen from its ring; the lie's turn
   given its radio and its words; nothing of the old night's goal drawn under `&way=map`.
2. **gameplay**: guards who die seldom, and what a player without rounds can do; measured with `tools/play/`.
3. **sound** and **actors** together: the guard's save heard and seen in the owner's order.

Then core and island (core's branch must first choose between re-pinning the room's, the way's and the night's
tests to its re-saved parks and taking the tower's longer reach back out; the costs tables `docs/design/round-8/costs.md` and `costs-2.md` wait on the owner's
choice), builder, the two prototypes (each still owes a cold player before it leaves the test door, R188),
pack, play.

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
  the number is only a name). The last used here is 69. A candidate lives on a local branch `cand/<n>` and is
  pushed as `keep/...` if it was never merged.
- **Rulings** are R1 to R192 in `docs/design/03-rulings-from-the-owner.md`, each dated, labelled the owner's or
  the coordinator's, with its undo. The next free number is **R193**. A ruling is inserted before the line that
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
- **Six tests are red on the owner's machine on main and green on the rented ones**: `tools/level-pins.test.ts`
  (seed 1 on compact, sprawling, exposed, rich and fenced) and `tools/proof/run.test.ts` (r2). The working
  explanation, the play lane's and not yet confirmed there: a `Math` function returns a last bit that differs
  between the two machines' builds of Node, and a level's hash follows it. `node tools/same-bits.ts` on
  `lane/play` counts those differences and replays the two tests; run it on the owner's machine first. Until
  it is settled, a pin that is red only there is this fault and not a changed level.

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
