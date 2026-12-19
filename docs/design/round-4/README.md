# Design round 4: from a zoo to experiences (2026-12-19)

On 2026-12-19 the owner ruled that every hostile animal of the night is one the park owns, and said what the
day should become: "They want dinosaur experiences." His local agent wrote a first reading of his words as
[`../06-experiences.md`](../06-experiences.md), with no simulation and every number a guess. This round tested
it the way round 2 tested the builder's core and round 3 the night's. It produced
[`06-revised.md`](06-revised.md), and [`result.md`](result.md) is the page to read on a phone.

- `research/`: what the four researchers found before the drafts began. `builder.md` is the first half as built
  and as strangers have played it. `data/` and `parks/` are the end-of-round-3 parks of the scripted players as
  data a simulation can read. `night/need.md` says what the night needs from a park (22 to 34 raptors awake
  within 48 m of the walk), and `night/proxy.mjs` is the one estimate every draft used. `genre.md` holds what is
  known to work in park builders.
- `drafts/A`, `B`, `C` and `E`: four designs written blind to each other, each from a different start, each with
  `design.md` and `node sim.mjs`. A started from 06 as written, as its advocate. B started from the night and
  worked backwards. C started from the owner's verbs (a safari, "tame and ride dinos", "shoot them", "a breeding
  operation"). E started from subtraction. Seat D started from eggs and rivals. It committed a draft (986e3795 on
  `design/exp-d`), but its step returned nothing, so D was never collected, merged or judged and is not here.
- `judges/`: five judges, one lens each: the owner on first contact (`owner.md`), a builder of parks and cities
  (`builder.md`), the night from the cut (`night.md`), the engineer who ran every simulation and costed it against
  the code (`engineer.md`), and an advocate for the first half's strangers (`strangers.md`).
- `synthesis/sim.mjs`: the revised rules played by the follower, the optimiser, the careful player, a pens-only
  player and a first-timer on 20 seeds, with the night estimated by `proxy.mjs`. `table.txt` is its table as
  printed, and `ablate.txt` takes back each change the simulation forced, one at a time.

| Judge | Ranking |
|---|---|
| Owner on first contact | C, A, B, E (E out: no tame, ride or hunt) |
| Builder | C, A, B, E |
| Night | C, B, E, A |
| Engineer | C, A, B, E |
| Strangers | C, A, E, B |

Every judge put C first. Four put A second; the night judge put B second and A last.

They agreed on the shape. The zoo comes first and rounds 4 to 6 add one experience each. The ride and the hunt
come apart: the hunt in round 5 beside the tyrannosaur, where a lodge certified as the armoury meets s.11 cheaply,
and the ride in round 6. The themed viewing tower is taught in round 2, at the owner's moment, in his words.
The lodge is a station with rule 12's share of rounds. Rivals are a letter, an egg price and a pen that draws less.
The night adds no animal. They agreed on what to graft into C. From A: the egg that gets dearer with every one
bought and with the rivals' bid as each round opens, a hunt that takes with no floor, the station's ghost in the
hand, and the ablation table as the synthesis's proof. From B: the stable on a plant-eater pen the player already
owns, so a pen stops fading and the ride comes before the cut, and an egg that hatches at the click. From E: the
name "Raptor Safari" on the tile, the "+" on its sign, the nest, and a clock paced like the strangers. They agreed
on what must not survive: B's lenders and the crew that takes down pens, E's day without the tame, the ride or the
hunt, a deleted tower, C's keep-22 and its careful player who misses round 5 on every seed, and red with no cause.

They disagreed on six things. Whether tame animals are harmless at night: the night judge overturned it, because
the night needs 3 to 5 large animals by the walk; the other four kept it. B's lenders: only the night judge wanted
them, as the rounds' answer to a thin night. Where fourth to first goes: the owner's judge wanted the IPO letter in
his words nearly whole, the builder round 5's met card. How the count of raptors is held: the engineer and the
builder wanted it left to the player's stocking and the egg's price, the night judge wanted the longest ground sized
so the median park holds 28 or fewer in reach. The size of the site: the engineer asked for 30 columns first, C
had 40. And second place, A or B. The synthesis takes C, and 06-revised section 7 and its last section say what it
chose at each, and why.

## What the synthesis simulation changed

`synthesis/sim.mjs` is C's simulation with the grafts, played from the research's parks. Each change that running it
forced, and each rule the floor rests on, is a row of `ablate.txt`, taken back alone. With room set by length (C's 2.5 raptors a cell), the follower's
median park held 33 in reach, over the night judge's 28; the Raptor Safari now holds 22 at any length, and its
length sets its draw. With the hunt taking at the day's end, a cut at the bell met a safari short by its parties,
and 1, 2 and 3 parks of the follower, the optimiser and the careful player fell under 22; parties now take at
dawn. With the far gate not a job at night, 6, 7 and 11 parks fell under 22. The hatchery at C's $10M lost to
buying once the stock was fixed (breeding won 7, 2 and 10 seeds of 20); at $6M and one egg a day breeding wins 13,
12 and 12 seeds of 20 for the follower, the optimiser and the careful player, and buying wins 5, 6 and 5. On
today's 30 columns, 11 of the follower's 20 parks had no land for the safari when round 4 opened, it met round 4
on time on 15 percent, and the cut came at the bell on 10 parks; the site grows to 34 columns, and round 4 opens to
column 27. The asks went to 1250, 1650 and 2000 to hold the follower at 80 percent in each round. The sim also fixed
a bug in C's: it read pens' gates with a 40-wide grid where the research's cell ids are 30 wide.

What the simulation does not show. Against 05's targets the night misses the first-timer's median of 1 or 2 men (0)
and the 90-second quiet stretch (189 s), as every row of the night's grid does (`research/night/need.md`), and the
grid does not play a lit track. Large animals within 48 m of the follower's walk number 2, under need.md's 3 to 5.
Three of the first-timer's 20 parks hold 20 or 21 in reach. The sixth thing, a stranger dragging out a Raptor Safari
with no line of instructions, is for the round's next stage: a prototype and two cold strangers.
