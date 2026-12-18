# Judge: the conversion (round 3)

Lens: does the park the player built decide the night. Read against 04 sections 7 and 8, round 2's
`research/conversion.md`, R99 and R108.

Evidence: each draft's `design.md`, and its `sim.mjs` run once from its own folder (20 seeds; A again at 60).
The three reference parks hold few builder decisions: four plant-eaters on wire, and no station, armoury, control
room or shelter (`research/parks/README.md`). They can show only the path, the lane, the yards and where the pens
stand. The six-round parks (follower, optimiser, careful) are the only test of whether the careful builder stays a
little better off. No draft needs anything new from the builder. They differ in how much of it they use.

## Scores

| Draft | Score | Reason in one line |
|---|---|---|
| E, the park inside out | 8 | 04's front and back become the night's verb, and every row of section 7 is a rule. |
| B, the hunter | 6 | The player's own named animal hunts from its own pen; the band then inverts the reference parks. |
| A, short of rounds | 5 | The right split (the park sets places, the band amounts), overridden by a director on a clock. |
| D, wake | 4 | On built parks you wake your own animals; scenes and the armoury are blank and the order is never played. |
| C, the rifle | 3 | Each built station pays; the band pulls nine tenths of the way to the middle and the order goes with it. |

Ranking: E, B, A, D, C.

## E: 8

E is the only draft whose verb is the builder's core. 04 turned every pen to a front for guests and a back for
keepers. E's night makes each board pen "a place the player goes twice: once quietly round the back, once loudly at
the front." Every row of 04 section 7 does something. The lane is on every route, because every breaker is at a back
gate. "A kept hunter sleeps; an unkept one prowls and can find you", so the Kept star converts. "A scene saves a
floodlight": the only draft where a scene is a rule. "An armoury is the only answer to a stegosaurus on a front."
The board names the pens (the timeline reads "Tansy's breaker, at the back"), so the player reads their own gate
signs. On a prebuilt park the verb still stands, because every park has pens with fronts and backs. The danger there
is the lab's packs, and E says so: "The reference parks hold none of these choices". The band is measured by playing
the night first. On the six-round parks it keeps the order: own cost 0.1, 0.9 and 2.0 is served at 3.4, 4.1 and 4.3.
In play the careful park is the cheapest night for both players (first-timer 3.8 against 5.0 and 5.5; skilled 0.4
against 1.3 and 1.9). Against it: the reference parks invert (compact 0.8 served at 2.7, sprawling 0.6 at 3.9),
because "one pack moves a night's cost by up to 2.0". Between follower and optimiser, "for an expert the careless
park is the easier night". The yard is where fed packs go and is not simulated. The two stations nearest the door
hold the men whatever the player built. Two throws a pen risks the strangers' "a good-looking walk between switches"
twice over: real choices in 44 to 67 percent of skilled minutes, and quiet runs of 110 to 170 s on the six-round
parks. Nothing in the builder changes.

## B: 6

B makes the park's headline the night's one hunter: "the hunter is their headline with the name they gave it",
resting in its own pen. That is the strongest recognition in the round. It is also the only draft where the three
reference parks differ for a reason the builder made. Compact is close and short because "Its headline's pen sits
among the jobs". Sprawling has two yards, and each is a feed bell that holds it 90 s. Stations end its trail, and the
careful park's twelve refuges (five of them built) and far-off hunter make it the quietest night. In play the careful first-timer loses 1 night in
20 against 2 and 4, so the order holds on the six-round parks. Against it: "Only the headline kills". The hunters the
player exhibited, and the fences and moats that held them, become "bait", so a failed electric fence buys the player
time. That turns 04's s.9 inside out. On every reference park a triceratops hunts. The band sets rounds per park, and
the player can see it: careful-60's stations get "racks of 4" and compact's "racks of 12". On the reference parks the
band inverts the order: compact's raw danger of 3.30, the worst, is served at 1.40, the easiest, and exposed's 1.20 at
1.70. Compact's skilled night is 5.6 minutes on a walk of 552 to 689 m, well short of R99's walk round the park.
Nothing in the builder changes, but its hunter and fence decisions lose their night.

## A: 5

A writes the rule R110 asks for: "The band sets the amounts: how many jobs, how many rounds, how many eyes answer a
horn. The park sets the places". Its table is complete and plain: a job at each pen's front and back gate, a valve
at each yard, the yards as larders, the station racks drawn behind the glass, the armoury's heavy gun. Its best line
is the owner's coverage regret made a rule: "A thin park has the same brass far from where it is needed." Then rule 11
overrides the park: "After 40 s with nothing seen, the next thing on the way ahead is, in turn, a pack, a pack, a
body", and "With the rifle empty or nobody of the detail with you, it is always a body." The guards at every job are
band raptors of random size. So a clock and the player's rifle decide what comes, every park plays one rhythm, and
the reference parks differ mostly in length (1,056 to 1,392 m). A writes "Whether the order is kept is argued here and
never measured". The six-round parks measure it, and A's own 60-seed run, which I repeated, shows it: the first-timer
loses 5 nights of 60 on the follower's park, 12 on the optimiser's and 15 on the careful one. The careful builder is
worst off. Nothing in the builder changes.

## D: 4

D's night is woken by the player, and on a built park what sleeps is the park's own. The fence decides who is out,
the band keeps a careless park's packs fed in their pens, and "A station the player built adds one member when you
first enter it." That last rule is the plainest way in the round to keep the careful builder a little better off. On
the six-round parks the night is mostly the builder's (own danger 24, served at 23). Two rows of 04's table are blank:
"Scene | A landmark seen from far off; drawn on the map. No rule." and "Armoury | A station whose rack the band fills
first (not in the simulation)." On the reference parks the park's own danger is 1 to 6 and the night's is 18 to 20,
so the generator makes nearly all of it, mostly compies, and the three come out alike (18, 20, 18). The order rests on
a weighted sum. The six-round parks are generated and never played (`const PARKS = ['compact', 'sprawling',
'exposed']`), and E found that such a sum "did not predict a night's cost". D says the order "is kept only between
parks far apart", and compact and sprawling swap. Its walk band of 900 to 1,500 m shortens 04's 1,500 to 2,100 m.
Nothing in the builder changes.

## C: 3

C pays the careful builder by construction. Each station holds "A rack of 10 rounds given once, two flares, a guard
who joins the detail", and the armoury adds the heavy gun, the only thing that drops the stalker. Then the band takes
the difference back. It pulls each park nine tenths of the way to the middle: "Raw margins run from -2.8 to -2.0 and
served margins from 2.75 to 3.00", and "the served margins keep it only roughly". Its third lever is "the player's own
loose packs held in their pens, those nearest the walk first", so the band undoes the fence first. By its own raw
measure the careful park (-2.67) is worse off than the optimiser's (-2.50), and its first-timer loses the most nights
of the three (15 percent). Its scene is "A landmark, unchanged. This draft adds nothing to it." A yard is one more
lever. The reference parks differ by walk (713 to 1,277 m), and the skilled player ends each of them with 7 or 8
rounds. Nothing in the builder changes.

## The winner: E

E's night is made of the one thing every park has, a pen with a front and a back. So it reads as the builder's park
even where the builder decided little, which is the owner's prebuilt park. On a built park every row of 04 section 7
is a rule the player can name after the night. Its band is measured by play and keeps the six-round order in play,
for both players, at the careful end. What it lacks (a yard that does something, men placed by the builder's
stations, a band with a finer step) the others supply.

## What to combine

- From B: the headline hunts from its own pen under its gate-sign name, and a keeper yard is its larder, so a yard's
  bell draws it off to feed and the yards the player built buy time.
- From A: the park sets the places and the band the amounts, and the rounds stand on the racks of the stations the
  player built, drawn behind the glass, so a thin station net leaves them far from the jobs.
- From D: each station the player built adds one man of the detail when first entered, in place of E's two nearest.
- From D and E: the band first keeps a careless park's own packs fed or asleep in their pens, then lifts a careful
  park with the lab's packs; it never moves a station, an armoury or a fence.
- From B, C and E: the band plays the scripted first-timer on held-out seeds before it serves the night, with a step
  finer than one pack (E's own ask: a den's distance).

## What must not survive

- A's director (rule 11): packs and bodies put on any way after 40 s of quiet, never a pack to an empty rifle. A
  clock then decides the night, and by A's own runs the careful park is the first-timer's worst.
- B's racks set per park by the band (4 a station on the careful park, 12 on compact): a multiplier the player can
  see, and the careful builder's stations look poorer.
- B's one killer: the builder's hunter pens, fences and moats stop mattering, and a broken fence hands out bait.
- C's and D's scenes with no rule, and D's armoury outside the simulation: every row of 04's table does something.
- C's nine-tenths pull, and D's pull measured by a weighted sum: served nights within 0.25 of a man of each other
  (C), or an order nobody played (D).
- D's walk band of 900 to 1,500 m: it shortens 04 section 7.1 and R99's walk round the park.
- Any band whose served order inverts the parks' raw order: B's compact (3.30 served at 1.40, against exposed's 1.20
  at 1.70) and E's reference parks.

## New core, or mending

Partly. The conversion needs no new design. All five drafts keep 04 section 7's table nearly row for row, and none
asks the builder to change. The one cell every draft amends is the station's: lit from the start, with dark refuges
gone and, in four drafts, its save. What the table lacks is building. The inventory finds the lane walked and lit as
path, and the yard, sight both ways, the scenes, the names and the armoury not built or not carried. No code computes 04 7.2's
danger number, and four of the six tours fall outside the band. Mending those would let the park reach the night. It
would not make the night good, because the night as built counts nothing. A stranger: "The layout decided how long I
walked between nothing and nothing, not what I had to do." A park can decide only length until something is spent.
Every draft had to add the same core before a builder decision could cost anything: counted rounds, a man for each
hit, the rifle in hand inside a minute, every station lit. So the night needs a new core of rules (what is spent, what
the rifle buys, what a job wakes) on the world as built (the cut, the map, the park graph, jobs at the viewing spots,
stations as refuges), and a band measured by play. The first half needs no redesign.
