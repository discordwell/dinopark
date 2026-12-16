# Brief: a mechanics draft for Dinopark

Goal: Dinopark is a two-hour browser game. The player builds a dinosaur park,
then walks it in first person after the animals break out. You are one of
several designers, each writing a complete, competing mechanics design. You do
not see the other drafts. Judges pick one as the base and graft the best parts
of the others into it. The owner wants a park builder good enough that players
think it is the whole game, and a breach that turns the player's own choices
against them.

## Read first

- `docs/owner-notes.md`. The owner's words. They are binding.
- `docs/design/00-frame.md`. The scope, the pillars, the table of double
  meanings, the technical frame, and the seven open questions.

## Fixed

- Everything in the owner's notes and everything in the frame.
- One playthrough is 90 to 120 minutes: one DVE, then one breach.
- The breach is first person. The builder is top-down. The first half includes
  at least one first-person walk that cannot hurt the player.
- The security detail is the life system. A lethal hit is taken by a detail
  member who appears and stops the threat. Detail members do not die offscreen
  once the player has them.
- Security stations are required by regulation within 500 m of every public
  area, cost real money, and are the ammunition supply in the breach.
- The first-person level is a pure function of the park the player built, the
  risk the player took, and a seed.
- Every rule must be statable in one plain sentence. If you cannot say it
  plainly, simplify it.
- A scripted player must be able to play both halves without a person, so that
  the game can be tested headless.

## Open: decide and defend

Answer each of the seven open questions in the frame. For each, choose one
rule set and defend it against the strongest alternative you rejected.

1. The DVE builder: the parts, the order of placement, the constraints, and
   why a small set of parts yields many good layouts.
2. The ratings and the valuation: the formulas, with numbers, and the funding
   gates.
3. Operations and small breaches: the console game, stun against lethal, and
   how it sets up the wrong expectation.
4. The park-to-level generator: the algorithm, shown on a linear park and on a
   sprawling park.
5. The first-person half: movement, weapons, fodder and large animals, the
   detail as lives, the opening cull, and finding scattered members.
6. Twist resistance: why no build dominates for a player who knows the breach
   is coming, and why an unspoiled first run is still winnable.
7. Pace and tone: the beats of a two-hour run and the endings.

The owner worries the game is too ambitious. Say what you cut or merged, and
name the system you would cut first if the build runs late.

## Deliver

Write everything under the one folder you are given. Create nothing outside it
and do not commit.

1. `design.md`, 5,000 to 8,000 words:
   1. The design in one page: a minute of building, the whole builder act, an
      operations day, a minute of the breach, the whole run.
   2. Complete rules, numbered, each as it would appear in the manual.
   3. The numbers: a table for the economy, a table for each rating, a table of
      species, a table of parts with cost and both meanings.
   4. Three example parks, drawn as small ASCII maps with their ratings: the
      one a careful first-time player builds, the one a thrill-seeker builds,
      and the one a player who knows the twist builds.
   5. The first-person level your generator makes from each of those three
      parks: the route, the objectives, the spawns, where the detail is, the
      expected length in minutes.
   6. A paper playtest: ten minutes of the breach in the thrill-seeker's park,
      beat by beat, with each decision and its alternatives. If the rules
      produce a dull or broken beat, fix the rules and say what you changed.
   7. The data shapes your design needs: the fields of the park, of a part, of
      a species, of the generated level.
   8. Risks: the three ways this design most likely fails, and the measurement
      that would show each.
2. `sim/`, a throwaway simulation that runs with plain Node and no install. It
   models your builder ratings and an abstract model of your breach. It plays
   at least 500 seeded runs with each of three builders: one that places at
   random within the rules, one that greedily maximises valuation with no
   knowledge of the breach, and one that knows the breach is coming and
   searches for the build that survives it best.
3. `sim/results.md`: the table those runs produce. For each builder, the share
   that reaches the IPO, the valuation, the breach survival rate, and the
   spread of park shapes. State plainly whether the twist-aware builder found
   a dominant build. If it did, change the rules and run again.

Judges read the simulation results before the prose. Mark each number as
derived, measured by your simulation, or your judgment. Write plain
declarative prose.
