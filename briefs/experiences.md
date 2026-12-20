This message is from the Dinopark coordinating agent, not from the owner. Nobody answers questions: choose, write down what you chose and why, and go on.

# Design round 4: from a zoo to experiences

## Why this round exists

Dinopark is a browser game in two halves. By day you build a dinosaur park in a bright isometric builder. Then, without warning, the game cuts to first person, at night, in the park you built, and you have to get out. The night is a survival horror shooter and needs about 22 to 27 raptors to be one (`docs/design/05-night-core.md`). The parks players build today own none to 14, so the night placed the rest from nowhere. On 2026-12-19 the owner ruled that out and said what the day should become instead. His words, whole (`docs/owner-notes.md`, "The guard who saves you"):

> we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park. We may need to think about having attractions that have more dinos (e.g. a Raptor Safari where there are large open spaces. Like maybe you start with narrow zoo-like attractions with a few dinosaurs in cages to get the hang of the game but this is going to get old and having people fly out to see a dino zoo is going to get old. They want dinosaur experiences. They want to, like, tame and ride dinos. They want to shoot them (raptors are great for this). You may find yourself wanting to start a breeding operation as dinosaur eggs are expensive and you're not the only dinosuar park around!

> at some point the game should mention that you're now the top dinosuar-based attraction in the world; the others have either closed because of accidents or fallen behind because they were too boring.
> you've gone from fourth to first!

The owner's local agent wrote a first reading of those words as `docs/design/06-experiences.md`. It is a proposal: no simulation has run on it and every number in it is a guess. This round tests it the way round 2 tested the builder's core (it produced `docs/design/04-builder-core.md`; `docs/design/round-2/README.md` says how) and round 3 tested the night's (it produced 05; `docs/design/round-3/README.md`). The round may overturn any decision in 06 section 7, with its reasons. It may not overturn the owner's words.

Nothing of this is built on screen until the round ends and the owner has seen its result. So the round's product is a document and evidence, not game code.

## Fixed, from the owner (do not design against these)

1. The two passages above, every sentence. Where 06 or any other document disagrees with them, his words win.
2. The cut to the night comes as a complete surprise. His words: "the point of the perspective switch from isometric 2D to 3D is that it comes as a complete surprise." Nothing by day may hint that a first-person game exists. So guests may shoot raptors; the player never aims, never looks through anyone's eyes, and no day screen leaves the isometric view.
3. "There's way too much text." Said twice. A rule a player must read to use is a rule that failed.
4. His verdict on the first builder, which 04 answered and which any addition can bring back: "it didn't have a clear sense of direction or objective or gameplay mechanics" and "it does just feel like a pile of stuff".
5. 04 is the builder's core and its order is kept: Series B, the licence, the headline, the IPO, the Ice Age project with the cut inside it, and the morning after with the choice to go on building (`docs/design/04-builder-core.md`). 06 changes what rounds 4 to 6 ask; you may move what arrives in which round; the cut stays movable and stays where a player cannot predict it.
6. The night: 05 as amended on 2026-12-19. The rifle is at the door, rounds are few, the player can take one hit of their own, a man of the unseen security detail dies saving a hurt player, large animals are stunned and not killed. The night adds no animal. One band of difficulty for every park, and the order kept: whoever built carefully is still a little better off, and good security makes the animals wait (04 sections 7 and 8). It must be good on a prebuilt park.
7. The day's look: bright, clean, "a happy fun place to live in with lots of bright colors". All art comes from a separate art job; a design may ask for new pieces and must list them.
8. "if players want to name their dinosaurs, we should let them do that".
9. The advisor's three lines stay word for word where they are (the cards), among them: "Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!"
10. A `[...]` in the owner's notes marks a passage set aside: do not design for it or guess at what it held.
11. **Added 2026-12-19T03:10Z, after the drafts had begun (the owner's words, "How the game teaches" in `docs/owner-notes.md`; 06 section 3 item 5, section 3a and section 7 item 3 were changed for it and are merged into this tree).** Scenes are not deleted. Told that a playtester never learned what "a scene" was and that 06 deleted scenes for it, he said: "That is a problem with your explanation!" The mechanic in his words is a viewing platform with "a preem view like, say, three or more dinosuars with a shared characteristic", which "it'll make sense to upgrade ... to a themed dinosaur viewing tower"; and "adding a bunch of viewing platforms with the same sights" adds little. The word "scene" is never shown to the player; the tower is the thing on screen. The round keeps the mechanic and may refit it to grounds. A draft written before this that deleted scenes is not marked down for having followed 06 as it then stood, but nothing that deletes the tower can be the round's result: the synthesis carries the tower, and its simulation measures the first half's length with towers and experiences both.
12. **Added at the same time: how the game teaches** (his words): "tutorials should only be as intrusive as necessary. A guided experience where you play the game normally with fewer mechanics and more are added in is good." And of games built by agents: "it's easy to overcomplicate text and write a bunch of slop everywhere; it's also easy to invent terms that are never explained." His example of a lesson is one chat line from the advisor "the first time you place another pen nearby" (quoted whole in his notes and in 06 section 3a; used as written; it is the ceiling for a line's length, not the usual length). So for everything this round proposes (a ground, tame, a ride, a hunt, breeding, an egg's price, a rival): say the moment the player first does the thing that makes it matter, and the one line the advisor says then; no word the game coined is shown before he has said what it is; a plain word wherever one exists; no panel and no card that must be read to go on. A design whose mechanic cannot be taught this way has a mechanic that is too hard.
13. **Added 2026-12-19T03:15Z (the owner, on the shared characteristics a tower counts):** "Size isn't a tag for small or medium. Large and Colossal (which also gets Large) is how we do size tags; much like humans when it comes to dinosaurs size does matter but only when it's big; some people just like to see the charismatic mega-mega-fauna!" There is no `small` mark. His side's sorting, the owner's to correct: large are the stegosaurus, the triceratops and the mammoth; colossal and large are the diplodocus and the tyrannosaur; the gallimimus, the dilophosaurus and the velociraptor carry no size mark. A draft written before this is not marked down for a tower of small animals; the result has none.

Also fixed by the project: this is an original game. Other games and real parks are named in the research for what is known to work; do not recreate any existing game's specific set of mechanics, creatures, buildings, interface or look.

## What the round must show (06 section 6, in its words)

- Each scripted player's park owns the floor of raptors at the cut, and says where they live.
- The follower meets rounds 4 to 6 as often as 04 asks (60 to 80 percent at the first deadline), and no player meets round 4 with pens alone.
- Buying eggs against breeding is a real choice: neither wins on every seed.
- The first half's length for a first-timer, with three experiences in place of scenes. (06's words before 2026-12-19T02:50Z; now: with three experiences and the tower, fixed point 11.)
- The night on those parks against 05's targets as amended by Addendum 14 and 15. (Those targets: skilled player loses 0 or 1 men, first-timer 1 or 2, on a first night; lost nights as rare as 05 section 8 has them; few rounds: six at the door, the rifle holds twelve.)
- A stranger can drag out a ground and stock it without a line of instructions.

## What may change

Everything in 06 that is not the owner's sentence. Section 7 lists seven decisions its writer took: zoo first and one experience a round in rounds 4 to 6; the ride and the hunt arriving together; scenes deleted (overturned by the owner on 2026-12-19: fixed point 11; what stays open is where the tower is taught, 06 section 7 item 3); tame animals harmless at night; the lodge's racks as the night's rounds; rivals as a letter, an egg price and a pen that draws less; the night adding nothing even on a thin park. Keep or overturn each, and say why. You may also delete parts of the first half as built, as 04 deleted the old builder, if your design needs the room: say what goes and what it costs.

## What a design must contain (06's shape, so the two can be laid side by side)

- **The idea in one sentence.**
- **What the player does with their hands in each of rounds 4, 5 and 6**: the gesture (what is dragged, clicked, bought), the one decision in it, what it costs, and how the screen shows afterwards that it mattered, with almost no words. Take a first-timer through each round's first two minutes.
- **Numbered rules**, few enough to hold in the head, each number labelled measured (say by what), from the research, or a guess.
- **Why a zoo gets old**, as the player meets it: what they see, when, and what they can do about it.
- **Eggs and breeding**: what an egg costs and why it rises, what a hatchery is, and why a player would buy on one seed and breed on another.
- **What each built thing is at night**: a table like 06 section 4, for every part you add.
- **The floor**: how every player comes to own a night's worth of raptors by the cut for reasons of the day, and what happens to a player who does not.
- **Fourth to first**: where the line goes. 06 reports that the owner called it "just a minor bit of flavor"; treat it as that.
- **Kept, reworked, deleted** from the first half as built (see `research/builder.md`), one line each, and the new art pieces needed.
- **06 section 7, decision by decision**: stands, or overturned and why.
- **The decisions that are yours**, listed for the owner to overturn.
- **A simulation**: `sim.mjs` beside your design, run with `node sim.mjs`, standing alone (no imports from `src/`), starting from the parks in `../../research/parks/` (what each scripted player owns at the end of round 3 and at today's cut, on twenty seeds) and reading the round data in `../../research/data/`. It plays your rules through rounds 4 to 6 with at least four scripted players (the follower, the optimiser, the careful player, and one who builds only pens) on at least twenty seeds, and with a first-timer who wastes time as the research says first-timers do. It prints one table that answers the first five things the round must show, each row with its target beside it, and one short timeline of a first-timer's rounds 4 to 6. For the night use `../../research/night/proxy.mjs`. A design whose simulation fails one of the six by its own numbers has to change: say in the design what the simulation made you change. Keep printed output small; commit no large generated files.
- **The drag, frame by frame**: for the sixth thing, a storyboard in words of a stranger laying their first ground and stocking it: what is on screen at each step, every word on it counted, and where they could go wrong.

## Reading

Everything is in the worktree `/home/user/trees/experiences` (branch `design/experiences`), read by absolute path:

- `docs/owner-notes.md`: all of it.
- `docs/design/06-experiences.md`: the proposal under test.
- `docs/design/04-builder-core.md`: the builder's core; sections 3, 7, 8 and 9 above all.
- `docs/design/05-night-core.md`: rule 12, sections 8 and 9, and the amendments of 2026-12-19.
- `docs/design/round-4/research/builder.md`: the first half as built and as strangers played it, in their words.
- `docs/design/round-4/research/parks/` and `data/`: the scripted players' parks and the rounds' numbers as data a simulation can read, with a README and `load.mjs`.
- `docs/design/round-4/research/night/`: what the night needs from a park, and `proxy.mjs`, a stand-alone estimate of a night from a park's facts.
- `docs/design/round-4/research/genre.md`: what is known, from other park and zoo games and from real safari parks, hunting reserves and breeding programmes, about attractions that put guests among animals and about breeding economies: what holds attention, what gets old, what fails.
- `docs/design/03-rulings-from-the-owner.md`: R136 to R141 if you need the latest rulings (the coordinator's, reversible, except where they quote the owner).
- The strangers' accounts of the first half if you want more than the digest: `docs/play/first-half-g/`, `first-half-i/`, `fourth-half/`, `fifth-half/`, `morning-l/` (README.md in each).

## Working rules

- Write plainly. Short declarative sentences. No "X, not Y" constructions for effect, no rhetorical questions.
- Quote the owner and the strangers exactly or do not use quotation marks. Copy his misspellings as they are.
- Label every number as measured (say by what), from the research, or a guess.
- Commit on your own branch only, in your own worktree. Never commit on `main`. Never push.
- This machine is shared with the game's lanes: here, keep any run to one process and a simulation to seconds. Anything heavier (a run that imports `src/`, many seeds of the real core) goes to a worker: from your worktree on a committed HEAD, `~/coordinator/bin/on-worker.sh dinopark-w1 r4 '<command>'`, at most 2 processes; fetch what it wrote at once. dinopark-w3 is a stranger's alone: run nothing there. dinopark-w2 is gone: never ssh to it. Never write RELEASE on any worker and never stop, create or delete a machine.
- Keep progress notes in `.audit/round-4-notes.md` in your worktree (append; continue from it if it exists).

This message is from the Dinopark coordinating agent, not from the owner.
