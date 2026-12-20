# Seat D notes (progress log)

Angle: smallest-game-first.

## 2026-12-16 start

- Read worker.md, brief, owner notes, frame. No earlier notes existed: fresh start.
- Plan: sim first (rules.js holds every number), then tune, then design.md from measured output.

## Core decisions (draft v1)

- Grid island 20 x 14 tiles, 100 m tiles. 500 m = 5 tiles, straight-line.
- 5 species: compy, raptor, triceratops, diplodocus, T. rex. Max 6 pens.
- Parts: visitor center, lab (seed); pen (+fence tier, +size), route tile, viewing point, station,
  keeper tunnel (lab hub to pen), bunker, strongpoint. Detail hires. No other parts.
- Fear band per view (4-6 pays full) is the safety rating. Valuation = 365 x daily profit x thrill/10 x incident factor.
- Breach: only walls hold when the power dies. Bunker-breaker (top-danger animal) stalks.
  Relays at each exhibit open the strongpoint door. Stations: one refill each, save point, scattered members.
- Risk acts: inspect pen on foot (finds hidden flaw), post a detail member at an exhibit, stand on the platform at opening.
  Each risk point scatters one member and adds one fodder pack.
- Contain offered if valuation >= 1.3 x IPO gate.

## Calibration log (60-seed batches)

1. v0: thrill/10 multiple, gate $1B, hires $1.5M: aware found 100%-survival parks; detail hires too cheap; breach too soft.
2. Valuation multiple = danger of the top animal (investors pay for danger). Cull per 4. Scatter to station nearest the risk exhibit.
3. Security upkeep counted in valuation; Series A 40 + 2 x seed thrill; ticket $75.
4. Aware 49% safe-and-public at gate 700 because it bought lives (hires). CUT hires: detail fixed at 6. Cull per 3.
5. Gate $1B: A 10%, but copied-recipe test D found a dominant recipe (53% of fresh islands public and 90%-safe):
   a second T. rex behind a wall (wall holds it, fear 4 at the glass = full thrill, no breach cost).
   RULE CHANGE: no wall holds a T. rex. Rerun: A 10%, B 31%, D 28% -> no dominant build.
6. Next: model the bridge round (careful builder reaches IPO only 22% first try), layout-family experiment, full 500 run.
7. Strengthened the twist-aware search: seeded with 8 "ideas a twist-knower would try" (fortress, no rex, walled twin rex,
   wall-all-but-headliner, no risk, small and tight, corridor + bolt hole, max hires) + 200 evals.
   With it, v2 (no drill) showed a dominant recipe: bolt-hole bunker + guard posted on the T. rex (ops response cost hidden).
   RULE: the underwriters' drill (response from the bunker to the top animal at full attendance, posts ignored) counts in valuation.
   Response 10 s per tile. Gate re-tuned to $850M (drill lowers every valuation). Stalker no longer pauses in tunnels.
8. Herbivores more dangerous loose (trike 0.18/0.5, diplo 0.10/0.35, encounter 0.6) -> A 17%, D 22%.
9. Added bridge round + restart to the sim; careful builder reads the memo on the bridge (platforms, smart console).
10. Rulesets now replayable: v0 hires+walls hold rex+no drill (gate 1000), v1 no hires, v2 rex breaks walls, v3 drill (final, gate 850).
11. Paper playtest (seed 9 thrill-seeker): both scattered members waited at the station beside the bunker -> no search. Fix tried:
    "one stays with you, rest farthest-first" -> aware 73%, A 25%, D 53% (raptor-headliner recipe dominant). Reverted the
    "one stays" half. Final: each risk point sends one survivor to a station, farthest from the bunker first. A 12%, D 18%.
12. Rules frozen for the 500-seed runs.
13. Paper-playtest fix 2: the bunker-breaker never strikes underground or at a station; it waits where you surface. 60-seed check: A 12%, D 18%. Relaunched 500-seed runs.
14. Paper playtest walk-through of seed 9 thrill-seeker found two more beats to fix:
    - raptor packs spawned inside the empty raptor pen (contradicts "nobody's home"): packs now spawn outside their pen.
    - padding breakage went to a dead-end viewing point by the visitor center (dull fetch): pads now go only to viewing
      points that face loose animals, farthest first.
    60-seed check: aware 69%, A 15%, D 23%; greedy 28% clean / 76% finish. Relaunched final 500-seed runs.
    Kept: scattered members wait at stations (frame table says stations are where members wait); in a park whose
    stations sit by the bunker the regroup is short and the cost shows later as no refills out east.
15. 500-seed v3 run finished (963 s): greedy 85/95/99% IPO, V 1091, clean 28%, finish 76%; aware 93/99/99%, V 992,
    clean 68%, finish 96%; careful 14/45/58%, V 638, clean 35%. A 14%, B 31%, D 23% -> no dominant build.
    v0 at 500 seeds: A 44%, D 50% -> dominant (as expected). v1, v2, exploits, examples running.
16. examples.js now prints the played IPO check, the bridge round, and (on a second miss) the restart park + its level.
    Seed 9 twist-knower: first park missed ($831M), bridge missed ($821M), restart park ($879M, public) is the example.
17. design.md drafted; a formatter restructured it into lists; cut from 9,435 to ~7,700 words by compressing rules,
    tables and section 9. Rule numbers now run 1-64; references renumbered. Placeholders EXPL and HIST await v1/v2/exploits.
18. All runs done. v1/v2 replayed with final tuning: not dominant (A 15/14%, D 25/25%); v0 dominant (A 44%, D 50%).
    Exploit replays (60 islands): twin walled rex 30-45% public+safe in v0/v1 -> 0% from v2; bolt hole 35% -> 10% in v3.
    sim/results.md assembled from the output files. design.md final: 7,878 words, sections 0-10 (Deliver 1-8 present).
    Playtest added the growl warning (rule 56; no effect on sim odds). Done.
