# Design round 3: the night's core (2026-12-18)

Seven strangers played the night cold and wrote, among other things, "I was never short of anything."
and "I could not tell what the rifle was for." Four rounds of mending did not move those sentences.
This round produced [`../05-night-core.md`](../05-night-core.md).

- `research/`: `inventory.md` describes the night as it is built, part by part, with its numbers and
  what the scripted players do in it. `verdicts.md` is the seven strangers' verdicts in their own
  words. `parks/` holds six parks as data a simulation can read: the three reference parks
  (compact, sprawling, exposed) and three parks played through all six rounds by scripted builders
  (follower, optimiser, careful).
- `drafts/A` to `E`: five designs written blind to each other, each from a different start (A what
  the player is short of, which it found to be rounds; B one animal, the headline, hunting all
  night; C the rifle; D no start assigned, and it chose consequence: nothing moves until you wake
  it; E the park, every builder decision turned into something used at night). Each has
  `design.md` and a simulation, `node sim.mjs`.
- `judges/`: six judges, one lens each: the owner on first contact, a survival-horror designer, a
  first-person action designer, the conversion (does the park the player built decide the night),
  the engineer who ran every simulation and costed it against the code, and an advocate for the
  seven strangers.
- `synthesis/sim.mjs`: the synthesis played by a skilled player and a first-timer on all six parks.

| Judge | Ranking |
|---|---|
| Owner | A, C, B, E, D |
| Horror | D, A, B, E, C |
| Shooter | A, C, B, D, E |
| Conversion | E, B, A, D, C |
| Engineer | D, A, E, C, B |
| Strangers | D, A, E, C, B |

The judges did not agree on a winner (A twice, D three times, E once). A was never ranked below
third and D was ranked last by the owner. They agreed on what the night needs. Every judge said the
rules need a new core and the place does not: the claw, the door, the map, the lead, the board, the
stations, the large animals, the headline and the shelter all stay. They agreed on the core's
changes, which all five drafts made blind: the rifle in hand within the first minute, every rack
counted and taken once, a hit that always costs a man and is seen, dark stations and their power
chain gone, and the 45 s hold gone. Four of the five also deleted station saves. They agreed on what
to graft: A's count of eyes against brass, C's red lamps on a job and its first pack feeding at the
edge of the lit door plaza, D's rule that a fight is one you caused, B's big one heard coming and
feeding over a fallen man, and E's light against dark and wired scenes. They agreed on what must not
survive: A's director and its mercy to an empty rifle, B's one killer and a rifle that never kills,
C's stalker on a counter of cells walked, D's compies and saves, and E's two throws a pen.

They disagreed on four things. The base: A for the owner and the shooter, D for the horror judge,
the engineer and the strangers, E for the conversion. The band: a formula tuned offline (the
engineer) or the night played at the cut before it is served (the conversion). How far the band
pulls: the owner's judge allowed no more than "a little bit". And whether men wait in stations. The
synthesis takes A's core with D's cause grafted in, and says in 05 section 13 why at each of these.
