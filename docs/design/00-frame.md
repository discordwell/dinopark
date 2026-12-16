# Design frame

This document fixes the scope and the shape of Dinopark version 1. The owner's
words are in [`../owner-notes.md`](../owner-notes.md). Every mechanics design
takes this frame as given. A design that needs to break a rule here says so in
its first paragraph.

## The game in one paragraph

You found a dinosaur park. You raise money, build one dinosaur viewing
experience (DVE), and run it. Investors pay for thrill, so the valuation
rewards the most dangerous park that still works. Small breaches happen and you
handle them from a command console. When the park is good enough to go public,
your largest animal breaks into the command bunker, the view drops to first
person, and you walk the park you built. Your security detail is your lives.

## Scope of version 1

One playthrough lasts 90 to 120 minutes. It has one DVE and one breach.

| Act | Minutes | View | What the player does |
|---|---|---|---|
| Seed | 10 | Top-down, with one first-person walk | Places the visitor center and the lab. Picks a first species. Walks into a pen once. |
| Series A | 35 to 45 | Top-down builder | Designs the DVE: pens, the guest route, viewing points, fences, security stations, keeper tunnels. |
| Operations | 15 to 20 | Console | Opens to guests. Handles two or three small breaches with the security team. Tunes the park for the IPO. |
| Breach | 30 to 40 | First person | Leaves the bunker, crosses the park, restores it or flees. |
| Ending | 5 | First person | Contain or escape, if the first half earned the choice. |

Later funding rounds, a second DVE, and prebuilt late-game exhibits are out of
scope. The data model must not rule them out.

## Pillars

1. **The builder is a real game.** A player who never learns of the breach
   should believe the park builder is the whole product. It has placement
   puzzles, proximity bonuses, and ratings that respond to skill.
2. **Knowing the twist does not solve the game.** No build is both safe in the
   breach and good enough to reach it. The valuation pays for danger, the
   breach scales with danger, and the breach only comes when the park
   succeeds. A prepared player plays "the most dangerous park I can survive".
   An unspoiled player plays "the best park I can build". Both are the same
   optimisation with different information.
3. **The park is the level.** The first-person half is generated from the
   player's own park and sends the player through as much of it as possible.
   Every builder choice has a second meaning the player meets in person.
4. **Lives are people.** A lethal hit is taken by a member of the security
   detail who appears, stops the threat, and usually dies. Reckless play in the
   first half scatters the detail, and the player must find them.
5. **Two hours, not twenty.** When a mechanic and the clock disagree, cut the
   mechanic.

## Double meanings

Each builder object needs a use in both halves. A design that adds an object
fills in both columns.

| Object | In the builder | In the breach |
|---|---|---|
| Pen | Holds a species. Its size and terrain set animal welfare and visibility. | An arena. Empty pens are shortcuts. |
| Guest route | The path or ride guests follow. Its length and views set the thrill. | The spine of the level. |
| Viewing point | Sells proximity. Closer is worth more and is less safe. | Sightlines, choke points, and the places guests died. |
| Fence tier | Costs money and lowers thrill. | Decides which animals are loose and where. |
| Security station | Regulation requires one within 500 m of every public area. Each is expensive. | Ammunition, a save point, and where detail members wait. |
| Keeper tunnel | Lets staff feed and move animals out of sight. | The safe route between pens. The entrance is inside a pen. |
| Command bunker | Where the console is. Placement trades response time against safety. | Where the breach starts. |
| Strongpoint | A vault or helipad the regulator asks for. | The goal. |

## Personal risk

The builder offers actions the game calls dangerous: walking into a pen to
inspect it, sending the detail away on errands, standing on the viewing
platform during a test. In the first half none of them can hurt the player.
Each one records a risk score. The risk score sets how scattered the detail is
when the breach starts and how hard the first-person half is. The walk into the
pen also teaches the first-person controls before the player needs them.

## Technical frame

- A browser game. TypeScript, three.js, Vite. No server.
- The simulation is a pure TypeScript core with no rendering and no clock of
  its own. It takes a seed. The same seed and the same inputs give the same
  result. Tests run against the core in Node.
- One data model, `ParkState`, is written by the builder and read by the level
  generator. `generateBreachLevel(park, risk, seed)` is a pure function that
  returns a `BreachLevel`. It is the contract between the two halves and is
  agreed before either half is built.
- 3D assets are procedural three.js code or GLB files, made by a separate
  asset stream, loaded through one asset registry keyed by name. The game runs
  with placeholder boxes when an asset is missing.
- Everything a player can do is reachable from a headless browser, and the
  project has a script that plays a whole run without a person.

## Open questions for the mechanics designs

1. The DVE builder. What does the player place, in what order, under which
   constraints, so that a small set of parts yields many good layouts?
2. The ratings. How thrill, perceived safety, capacity and cost combine into a
   valuation, and where the funding gates sit.
3. Operations and small breaches. The console game, stun against lethal, and
   how it feeds the wrong expectation.
4. The park-to-level generator. How a `ParkState` becomes a route, objectives,
   spawn rules and a pace, for a linear park and for a sprawling one.
5. The first-person half. Movement, weapons, the fodder and the large animals,
   the detail as lives, the cull, and finding scattered members.
6. Twist resistance. A written argument, with example builds, that no build
   dominates for a player who knows the breach is coming.
7. Pace and tone. The beats of a two-hour run, the cut to first person, and
   the endings.
