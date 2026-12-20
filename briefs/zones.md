This message is from the Dinopark coordinating agent, not from the owner. Nobody answers questions: choose, write down what you chose and why, and go on.

# Design round 7: each zone is a level, the response screen, the break

## Why this round exists

Dinopark is a browser game in two halves. By day you build a dinosaur park in a bright isometric builder: a small zoo, a forced move, then an island bought zone by zone (`docs/design/04-builder-core.md`, `06-experiences.md`, `07-island.md`). Then, without warning, the game becomes first person, at night, in the park you built, and you have to get out (`05-night-core.md`). The night is a survival horror shooter.

On the evening of 2026-12-19 the owner said how the night is really played, in seven passages that are whole in `docs/owner-notes.md`, from "The map, the air, and the coward's way out" to "The all-clear when every guest lives". Read all seven, twice. In short: nothing points the way and the player reads a held map; the first objective lies; the way out is the gate to town, shut by a lockdown that sensors in every zone hold; "the basic mechanic of the first person is going from zone to zone."; each zone has a room at its middle that is reached through a pen an animal holds; jeeps and tamed animals cross the island; the island worsens through the night; by day small breakouts are fought on a second screen, and the move to it "acts as slight foreshadowning that you are, in fact, a person"; the big break starts on that screen, with two buttons.

His local agent ordered those words in `docs/design/08-finding-your-way-out.md`. It marks what is his and what is **[mine]** (his side's filling of a gap). Where 08 and his words differ, his words win. Everything marked [mine] is a first guess: no simulation has run on it, every number is a start, and this round may overturn any of it with reasons.

**Part of 08 is being built now by other agents and is not this round's to design:** the held map with its circle and fan (08 section 2), the checkpoint, its scene and the pistol (section 3), the first objective and the lie with today's jobs standing in for the sensors (section 4), prowling and the growl in place of the danger glow (section 10), on today's test parks. A design may say what it needs from them.

**This round designs what nobody has designed** (08 sections 5 to 8, and what they do to 05, 06 and 07):

1. **A zone as a level of the night.** The room at its middle; getting in through a held pen; the hatch and its wheel; what is inside; getting out by another way; darts. What hiding and staying undetected are in this night's rules. Jeeps and tamed animals between zones. A zone's state fixed when the player first enters it, by the order of zones and a little by the clock. Every kind of zone (zoo, stable, hunting area, aviary, breeding area) and how 07's four settings come to have a room and a night ground. What all this replaces in 05 (lit stations, jobs, racks, the band).
2. **The response screen**: small breakouts by day, on a second screen, with helicopters, ground troops, storms and an aviary; the move of the chair between the two screens.
3. **The break**: how the big break starts on the response screen, the two buttons, the seconds, the all-clear's short night, the endings.

Its result is a document, `docs/design/09-zones-and-screens.md`, a simulation, and a build order. Two prototypes and cold players follow in a second stage that the coordinator starts after reading the result.

## Fixed, from the owner (do not design against these)

Every sentence of his in the seven passages is fixed. The ones a design is most likely to break, each to be read in his own words in `docs/owner-notes.md`:

1. No guiding arrow, nothing that points the way; the map shows about where the player is; the game does not pause while it is up.
2. The pistol and the map are both taken at the little guard post outside the tunnel, in one scene. The rifle is found at a weapon station. (The coordinator's ruling R179: a weapon station is every guard station the player built and the armoury. That part may be overturned.)
3. The way out is the gate to town. No helicopter ever saves the player. At the airstrip the ride out is wrecked and the radio answers with one of his two lines.
4. The sensors that hold the lockdown are one in each zone, shut off by hand. The rooms underground are never broken into.
5. The front entrance of a zone's room is locked. The gates in from the exhibits are not, and open by a wheel. The player pretty much has to go through a pen, and the animals of the pens are the leaders. If the animals see the player go in, they watch that exit.
6. A zone with no zoo still has facilities and so a level: he names a stable, a hunting area, an aviary and a breeding area.
7. All the tranquilizer ammunition the player can carry is in the room. Bullets stay few. From "The guard who saves you" and what followed it: the player can take one hit; larger animals are stunned and damaged, not killed; a guard dies in front of the player; every hostile animal is one the park owns and the night adds none (that last sentence is his side's wording of his ruling).
8. A jeep is fast and noticed: the animals are drawn to it, and at the end of a drive the player has to hide. A tamed animal can be ridden; treats are in the stables. Jeeps get smashed and mounts eaten as the night goes on; the order in which zones are reached decides how bad each is.
9. Danger is heard, never shown as a glow: prowling with a direction, and a growl before an attack. Hurt is blood at the edges of the screen. There is no bar for health or for being seen (two states of hurt; "The problem with smart enemies is that if the player doesn’t see it it doesn’t matter.").
10. Lore is motive and never text. Nothing of the animals' minds is explained on a screen ("Corrections to 06, and the animals' minds").
11. By day, small breakouts are fought on a second screen reached by the chair's move, which plays at the start and the end of each. That move is the only thing before the break that may hint at a person. Nothing else by day may hint at a first-person game: no hands, no body, no first-person view of any place.
12. Helicopters beat anything that walks. Flying animals bring helicopters down and are killed easily by men on the ground. With no aviary there are storms helicopters cannot fly in. On the night the air is grounded either way.
13. The big break starts on the response screen and overwhelms it quickly. The two buttons carry his two strings, word for word (08 section 8.2 has them; the second is shown with "significantly" spelled rightly unless he says otherwise). Once the animals break through, the player is forced into first person for the rest of the game.
14. The endings are his (08 section 8.4 as updated; the coordinator's R180): what decides between the two all-clear endings is whether a guest died. His line for the second is fixed. "Well okay." is placed nowhere.
15. How the game teaches ("How the game teaches"): as little text as possible, a tutorial only as intrusive as it must be, no coined word left unexplained. `docs/design/words.md` lists the words the game shows today with nothing to introduce them. Do not add to it.
16. A `[...]` in his notes marks a passage set aside. Do not design for it or guess at what it held.

Also fixed by the system this is built in: the game is original. Describe what other games and the real world teach for the lesson in it. Copy no game's level, creature, interface or name.

## What the round must show

From 08 section 12, in its words: "that a player with the map finds a ringed place in under three minutes in a park they did not build; that getting into a room through a held pen offers at least two of the four choices in every zone of the test parks; that one small breakout takes one to three minutes and is understood without text; and that a cold player sees the chair move and does not conclude the game will become first person."

The first is answered by cold players on the map's night as it is built; it is not yours. The second and the time of the third are a simulation's. The rest of the third and the fourth are for the prototypes and cold players of the next stage: your design writes the storyboard they are built from.

And these the coordinator adds, because a design that cannot be played through or built is not a result:

- **No one tool wins everywhere.** On the simulation's own places, each of walking, a jeep and a mount is the best way to some zone, and each of an empty pen, waiting, a bullet and a dart is the best way into some room. Say where each wins and by how much.
- **The order is a decision.** Going to the far zone first and going to it last give different nights, and neither order is best on every place.
- **One band.** The night's length, the rounds fired, the darts used and the men lost, for a skilled player and a first-timer, on each of the three test parks and the three test islands (`research/places/`), with 1, 2, 4 and 6 zones. The targets that stand: a first-timer loses one or two men on a first night and a skilled player none or one; a lost night is rare; the night runs 15 to 25 minutes however large the island (06 section 7). Say what holds the length when the zones are far apart.
- **Hiding can be read.** For every rule of hiding and being lost: what the player sees or hears that tells them, in a first-person view with no meter, before it costs them.
- **A small breakout is a decision.** In one to three minutes the player gives two to five orders, at least one of which could have been given otherwise with a different result on the screen. What a player who does nothing loses.
- **The surprise holds.** Everything the response screen shows, listed, with why none of it says the game becomes first person. What a player who has fought ten small breakouts believes the game is.
- **A build order** in steps that each end in a check that can fail and in a game playable from its first screen to its last. Today's live night and the map's night being built beside it stay playable at every step. Say which step first gives a cold player something better than they have today, and put it first.

## What may change

Everything in 08 marked [mine], sections 5 to 9 above all: the advisor's line at a zone's second pen; the keeper lane becoming the tunnel; zone control not being the command center; the front door that never opens; the room that mends the player and replaces lit stations; the seconds at the wheel; how darts work; the windows in the hatches; where jeeps stand, how far an engine carries and when the animals arrive; what a treat is for and how a mount behaves; the table of a zone's state on entry; flying animals that circle and do not kill; what is seen between the two screens and for how long; the response screen's five fixed points; the break waiting for a storm; the barrier that shuts by itself; the 20 seconds; what the all-clear does; which ruined resort the player meets. Also the coordinator's rulings where they do not quote him (R173 to R180 in `docs/design/03-rulings-from-the-owner.md`), and 07's rules for the island's night (its section 11: the plane and its parts are gone by his answer; the town is no longer the costly other way).

## What a design must contain (09's shape, so five can be laid side by side)

- **The idea in one sentence.**
- **One zone at night, frame by frame**, for a first-timer who has just read the map: the approach, the pen and its animal, each of the ways in, the wheel, the room and what the hands do there, the choice of a way out, the first minute outside. What is on screen and what is heard at each frame.
- **Numbered rules**, few enough to hold in the head, each number labelled measured (say by what), from the research, or a guess:
  the room and its tunnels; the hatch; an animal holding its pen (how it patrols, what it notices, what it does when it has seen the player go in); the four ways in and what each costs; darts against bullets; hiding and being lost (what counts as cover, what an animal that lost the player does next, how the player knows); a watched exit; jeeps; mounts; a zone's state on entry; what a man still holding out is and does; what replaces 05's lit stations, jobs and racks; rounds, darts and where each is found.
- **Every kind of zone**: the zoo, the stable, the hunting area, the aviary, the breeding area: its room, its ground at night, what is different about getting in. How 07's four settings (locked, tours, roam, hunt) and its buildings map onto them. What each of the six test places gets.
- **The whole night**: where it starts, the two rings and the lie as 08 has them, how many zones of how many, which may be skipped if any, how the order is chosen and what the map lets the player plan, how the island worsens, how long it runs and what holds that, how it ends.
- **The air on the night**: a storm night and an aviary night; what flying animals do to a player on foot.
- **The response screen**: one small breakout frame by frame, with every word on the screen counted; the units and what each is good and bad against; the orders (how few); what is at stake and how it shows; how often breakouts come and what the player's own building does to that (07's security rating, the threat dial); the three things it teaches by playing; what it pays or costs; the chair's move, second by second.
- **The break**: a timeline in seconds from the alert to the forced first person; what the player can do on the screen and what it changes; the two buttons, when each appears and what each does to the night that follows; the all-clear's short night; the endings as fixed.
- **How each new thing is taught** with no line of instruction: the order, the moment, and what on screen or in the ear does the teaching. Every word the design coins, listed, with where a player first meets it. What an agent playtester must be told that a person would see at a glance.
- **What it changes**: in 05, 06, 07 and 04, section by section: kept, reworked, deleted. 08's decisions marked [mine], one by one: stands, or overturned and why.
- **New art and new sound**, as a list an artist could be briefed from.
- **The decisions that are yours**, listed for the owner to overturn.
- **A build order** as above.
- **A simulation**: `sim.mjs` beside your design, run with `node sim.mjs`, standing alone (no imports from `src/`), reading `../../research/` where it holds what you need. It plays your night's rules on the six test places with a skilled player and a first-timer (who wastes time and rounds as the research says first-timers do) on at least twenty seeds each, and your small breakouts on at least three parks. It prints one table that answers every thing the round must show that a simulation can: the ways in at every zone, the tools, the order, the band, and a small breakout's minutes and orders. Seconds to run, not minutes. Where a number cannot pass, say so plainly.

250 to 400 lines for the design.

## Reading

Everything is in the worktree `/home/user/trees/zones` (branch `design/zones`), read by absolute path:

- `docs/owner-notes.md`: all of it; the seven passages of the evening of 2026-12-19 twice; "The guard who saves you", "How the game teaches" and "Corrections to 06, and the animals' minds" once more with the night in mind.
- `docs/design/08-finding-your-way-out.md`: whole.
- `docs/design/05-night-core.md` (the night as designed and amended), `06-experiences.md` section 7 and 7a (the animals' rules), `07-island.md` (sections 10, 11 and 21 above all).
- `docs/design/03-rulings-from-the-owner.md`: R134 to R180 (the coordinator's rulings, reversible, except where they quote the owner).
- `docs/design/round-7/research/`: `night.md` (the night as built: the level, pens, gates, stations, the tunnel, the animals' rules as coded, what sight and sound are in the rules today), `places/` (the six test places as data, with `load.mjs`), `day.md` (the day as built: security, the threat dial, guards, incidents and what the first half's checks forbid), `known.md` (what is known from games and from the real world about each of this round's subjects).
- `docs/research/` if it exists: his side's research on maps, fair attacks and hurt without a bar.
- `docs/design/words.md`.
- Cold players' accounts of the night if you want more than the digest: `docs/play/breach-*/`, `night-local-*/`, `first-night/`, `second-night/`, `fifth-night/` (README.md in each).

## Arrived since the round began

(The coordinator adds the owner's later rulings here. Read this section again before you finish, and hold to it.)

- 2026-12-19, Addendum 28 and R181: the hurt screen is being built now (blood at all four edges, the middle clear; a heartbeat and breathing while hurt; one line the first time). It is not yours to design. `docs/research/hurt-without-a-bar.md` (in `/home/user/trees/zones` since 21:43Z; if your own worktree lacks it, read it there).
- 2026-12-19, Addendum 29 and R182: his side's research is in `docs/research/` (`fair-attacks.md`, `maps-and-bearings.md`), and 08 has their rules as new sections 2.6 and 10.1 (in `/home/user/trees/zones` since 21:43Z; if your own worktree's 08 lacks section 10.1, read that copy). They bear on hiding above all: an animal knows only what its own eyes and ears told it and searches from the last place it sensed the player; it turns and calls before it chases or bites; from growl to bite 2 s out of view and 1 s in view (starts); one of a pair bites at a time, the one in view first, the other where it can be seen or circling wide and calling; no bite during an action the player cannot break off, with turning a hatch's wheel as the exception the player chooses knowingly (his side's); a rest after a bite lands; nothing appears or is moved where the player can see; every animal sound comes from an animal. For the map: the circle always holds the true place; it tightens at half speed in the dark and full speed under a working lamp; every ringed place and weapon station stands beside something tall that is on both map and skyline. A design's rules for hiding, the held pen and the watched exit must agree with these or say why not.
- 2026-12-19, Addendum 30: two cold players' nights from the door on the owner's Mac (`/home/user/dinopark/docs/play/night-local-8/`, `night-local-9/`; both escaped). What bears on this round: sound already warns ("I had time to react only because the sounds warned me 1 to 2 seconds ahead. The picture alone gave no warning before the bite."; the second time the player turned and shot: "Fair and scary."); the guard's save was "the strongest moment of the night"; a place reached by one hidden approach cost 5.5 minutes (a room's way in must not be that); a plant-eater was shot for a raptor in the dark; "After 8:00 nothing came at me. I was not afraid again, only lost and bored." (the last third of a night needs something: an island that worsens is the owner's answer; show it in your night's timeline); no key was named on the screen.
- 2026-12-20, Addendum 31 and R186, R187 (the owner's words whole in `/home/user/dinopark/docs/owner-notes.md`, "How agents play, the map key, running costs"; 06 has a new section 10 and 08 new paragraphs in 2.5 and 10.1 there): the map's key is M and the lesson says "Press M to bring up the map." (his side's wording); a plant-eater shot for a hunter in the dark is "great emergent gameplay here :)" and nothing marks an animal as dangerous or harmless; a missed target by day stays gentle; every building has a monthly budget and "security is expensive and it should feel like something that you, the player, want to cut." (06 section 10: a station's budget may be set to full, half or shut, his side's proposal, and "at night it is a post with nobody at it"). What bears on this round: a zone's stations, fences and guards are now things a player may have cut before the break, so a design's night must hold for a zone whose post is at half or shut, and the response screen by day is where that cut would first be felt; and no finding about reaction time, aiming or time to turn from an agent's real-time night on a slow renderer is evidence (two playing tools are being built on his side; your second run's cold players will be briefed by me).
- 2026-12-19/20, R183 to R185 (in `/home/user/dinopark/docs/design/03-rulings-from-the-owner.md`): under the map's night a warning no longer knocks the map down, finding yourself takes ten seconds from lost, the circle loosens 1 m for each 4 m walked; the map's night measured 21 to 39 scripted minutes against 12 to 23 today, and how many jobs a night holds is left to this round; at the island's cut no card names the night ("I want it to come as a surprise...").

## Working rules

- Write plainly. Short declarative sentences. No "X, not Y" constructions for effect, no rhetorical questions.
- Quote the owner and the cold players exactly or do not use quotation marks. Copy his misspellings as they are. A line that is his side's ([mine] in 08, or an addendum's own wording) is never called his.
- Label every number as measured (say by what), from the research, or a guess.
- Start every shell command with `cd` into your own worktree: the shell returns elsewhere between calls. Commit on your own branch only. Never commit on `main`. Never push. Never write in `/home/user/dinopark`.
- Never run `pnpm install` anywhere: a worktree's `node_modules` is a link to the trunk's.
- This machine is shared with the game's lanes: keep any run to one process and a simulation to seconds. Do not run the game's test suite or a build here. Never ssh to a worker unless your own instructions name one. Never write RELEASE on any worker and never stop, create or delete a machine. Kill only processes you started, by PID.
- Keep progress notes in `.audit/round-7-notes.md` in your worktree (append; continue from it if it exists).

This message is from the Dinopark coordinating agent, not from the owner.
