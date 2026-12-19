# Design round 5: the island by day and by night (2026-12-19)

On 2026-12-19 the owner ruled that every hostile animal of the night is one the park owns, and from a plane he laid
out the day game that makes it true: a small zoo, a move, and an island bought zone by zone. Later the same day he
corrected the first 06 written from those words: the player chooses when to move, the island has a security rating
in place of regulations, the night is played over the whole island, and riding needs a stable. This round designed
the island, which is a second game, and the night played over it. It produced [`../07-island.md`](../07-island.md).

- `research/`: `day.md` (the day game as built and as strangers played it), `known.md` (what is known about herds,
  zones, land prices, safaris and hunts), `night/` (what the night needs from an island; `proxy.mjs`, the shared
  estimate of 05's targets; `island.mjs`, the shared estimate of an island night's tour, fights and run for the town)
  and `data/` with `parks/` (the scripted players' zoos at the end of round 3, as data).
- `drafts/A` to `E`: five designs written blind to each other from the first 06, each amended to the corrected 06
  before any judge read it. Each started somewhere else: A from 06 as written, putting a number on every guess; B
  from the night backwards (the tail: six zones drawn by hand, the same on every island, so the night fits today's
  level generator); C from the herd; D from land and money (the rent gradient between the town and the airstrip); E
  from subtraction (every item of his list kept, most of them with no rule of their own). Each has `design.md` and a
  simulation, `node sim.mjs`.
- `judges/`: five judges, one lens each: the owner's judge (lands on the island cold and reads only his words), the
  builder (a designer of management games: is the island a game), the cut (what the island is in the dark, and
  whether the level generator can take it), the engineer who ran every simulation and read its code, and an advocate
  for the strangers who played the first half (can they play it from the screen alone).
- `synthesis/sim.mjs`: 07's rules played by six scripted players (follower, optimiser, careful, a player who neglects
  the herds, a first-timer, and a player who never runs a safari) on 20 seeds, from the landing to the cut, then the
  night over the island with the shared `proxy.mjs` and `island.mjs`. It runs in under a second.

| Judge | Ranking |
|---|---|
| Owner's judge | A, C, E, B, D |
| Builder | C, A, D, E, B |
| The cut | B, D, A, C, E |
| Engineer | D, A, E, B, C |
| Strangers | E, A, B, C, D |

The judges did not agree on a winner: each ranked a different draft first. A was never ranked below third and was
second for three judges; its rank sum is 10, and the others' are 16 or 17. They agreed on what the island is: wild
zones bought cheap far from the town, four settings a zone, herds stepped by a few numbers, a rating of 0 to 10 that
pays best from 3 to 7, a named party asking for one number by a date, and a night that walks the player through the
zones they tended to mend a wrecked airstrip. They agreed on what to graft. From E: the first zone already ours at
the landing, the crate dropped as the first act, and the switch that raises the resort and shows each setting's
pay. From B, D and E: attention counted in seconds. From B: the leader's zone a repair no route skips. From A and
D: repairs in distinct zones, the top zone of each setting first, and none in the zone the player wakes in. From C:
a wound that turns the pack, whose zone then follows in view and comes in on easy prey. From D: the town as a run
followed by six in ten pairs. They agreed on what must not survive: A's director that put half the island on the
town road, A's careful island being the hardest night, zoo stars that make a zoo animal lead on every seed, a
repair in the zone the player wakes in, B's town that is safer than the tour, and a night shorter than 15 minutes on
a thin park.

They disagreed on six things. The racks: the engineer would keep 05's 1.6 rounds a raptor until people's hit rates
are measured, and the others would cut them to 0.6 or 0.8. Rule 4's break: the strangers would delete it, the cut
would keep it only at the town's edge, and the rest would keep it at a shelter's door. Egg prices that rise by the
calendar: the strangers would drop them. The floor: the cut wanted D's hatchery and the builder rejected it. The
storm line: the owner's judge and the cut wanted it and the engineer called it an extra. And the night's length:
the engineer wants it to come from the zone's size alone, with no rule that changes how many parts the plane needs,
and A had such a rule. The synthesis takes A with the grafts
above and says in 07 section 23 what it chose at each, and why.
