# seat-a notes

Progress log and decisions for the seat-a mechanics draft. Newest at the bottom.

## 2026-12-16 start

- Read worker.md, the brief, owner notes, frame. Fresh start (no earlier notes).
- Angle: builder-first. The DVE builder is a tour-design puzzle (RCT coaster analogue):
  pens, viewing points, one guest walk that starts and ends at the visitor center.
- Core link for twist resistance: "every thrill multiplier has a breach cost", plus
  the headline rule: investors pay for your most menacing animal, and that animal is
  the one that breaks into the bunker.
- Plan: notes -> sim (node, .mjs, worker_threads, no install) -> tune -> examples
  script (three parks + generated levels) -> design.md -> results.md -> wc check.
- Node v24, 8 cores.

## Rule decisions (first pass, before sim)

- Map 30x20 cells, 50 m per cell; 500 m = 10 cells; "near" = 6 cells (300 m).
- Builder parts: pen (S/M/L footprint by species), fence tier 1-3, viewing point
  (platform, feeding deck), glass tunnel, path/bridge, security station, keeper tunnel,
  bunker, strongpoint, visitor center, lab.
- Guest walk: one walk from the visitor center through the viewing points in the order
  the player sets, back to the visitor center. Moments = viewing points in walk order.
- Thrill = sum of moments (awe x proximity x visibility x novelty x pacing ...).
  Fear = mean of the three scariest moments; guests want 4-7.
- Headline rule: the most menacing species you own is your headline. Investors add
  menace x closeness to the multiple. It is the animal that breaks into the bunker.
- Breach: relays (breakages) chosen by farthest-point sampling over viewing points,
  strongpoint door opens when all are on. Detail = lives. Stations = ammo, guard, save.
- Endings: contain needs >=2 detail at the strongpoint and no death. Share: contain 100%,
  escape 35%, minus 10 points per death.
- Builders in sim: random, greedy (valuation), twist-aware (max survival s.t. IPO gate),
  plus an extra "prepared" builder (max expected founder share x valuation).

## Sim iterations so far (40-run batches)

1. Station guards as lives + cull scaled by bunker: twist-aware kept the greedy's species and
   valuation (684 vs 686) and doubled survival (0.47 -> 0.89) by moving bunker next to a
   station. Dominant. Removed station guards; stations = ammo + save only.
2. Survival hinged on fights before regrouping with scattered members (corr -0.69). The
   twist placed risk sites/lab/bunker so packs came after regroup. Fixes: every fodder
   pack waits at a relay; scattered members rejoin at the 1st and 2nd relay restored;
   lab is not a relay; bunker response delay 4%/cell beyond 300 m; cull fixed at 1.
3. Lever study (sim/levers.mjs) and free-lunch study (sim/freelunch.mjs) added.
   Free geometric gain went 11.7 -> 7.3 points. Forward-bunker risk was a free lunch
   (bolt hole -0.6% value, +7 survival); removed it, bunker is now response time only.
4. Detail 5, cull 1, scatter cap 2, pack lethality 0.10+0.45(1-skill), stalker 0.5.
   Greedy ~56% clean survival, twist ~76%, twist value ratio ~0.89, none >= 90%.

## 2026-12-16 later

- Launched full run A (500 runs, pre-playtest rules) -> sim/out/run-500.txt.
- examples.mjs: personas = greedy under a self-imposed code (careful / thrill-seeker),
  prepared = twist-aware search from the thrill-seeker park. Map seed 11.
- Careful code park reached only $449M at the $600M gate. Considering gate $450-500M.
- Paper playtest of the thrill-seeker level found: headline stalking at random relays
  (50% each) repeats the boss beat 2-3 times in a compact park -> changed to a fixed
  schedule: the headline comes at the 2nd relay and the last relay. Also minutes per
  cell 0.21 -> 0.3 (breach length ~35 min), planner no longer stacks two station stops.
- Run A (500, pre-playtest): no dominant build (1% of maps >= 90%), twist 0.88 value, +16.5.
- New rules at gate $450M: twist >= 90% on 36% of maps -> dominant. Gate stays $600M.
- Scheduled headline lowered lethality; raised pack base 0.10 -> 0.13, fodder save death
  0.60 -> 0.65. 40-run check at $600M: greedy 59%, twist 78%, 0% of maps >= 90%.
- Bridge round now adds $20M (sim: as cash) so a careful player can rebuild and retry.
- Launching final run B (500).

## 2026-12-16T22:12:36Z Run B done, playtest trace, run C
- Run B (final rules before the trace): greedy IPO 94%, $834M, survival 60%; twist 98%, $712M, 77%; prepared 99%, $733M, 77%; twist >=90% on 0% of 470 maps; no dominant build.
- Careful example: first try $469M misses; bridge rebuild (+$20M, drops hand-placed station, one predator deck, adds raptors) reaches $778M.
- Paper playtest trace (sim/playtest.mjs) on the thrill park: the scripted player used each station once, passed both at minutes 3-7, ran dry at the finale relay (4 packs) and reloaded 15 minutes back. A human would walk back two cells to the station. Fix: planner returns to a station whenever the next leg needs more rounds than it carries (stations reusable, as rule 53 always allowed). Thrill park seeds 0-1 now finish clean in 27-29 min.
- Launching run C (500) with the planner fix.

## 2026-12-16T22:30:20Z Run C final
- Run C (500, station-revisit planner): greedy IPO 94%, $834M, survival 64%; twist 98%, $717M, 77%; prepared 99%, $745M, 76%. Twist >=90% on 1 of 471 maps (0.2%), 3% at skill 0.5; gain 13.4 points at value ratio 0.89. No dominant build.
- Levers (100 maps): best rate 9.6 points per 10% (bolt-hole bunker, +0.7 points); no risky acts +19.9 for -23.5%. Free lunch (40 maps): 2.6 points mean, p90 9.5, 98.9% valuation kept.
- Examples rerun: thrill park 50% survival (was 37%), prepared 83%, careful bridge 71%, careful first try 79% if breached.
- design.md sections 4-6 written from sim/out/examples.md and playtest traces; results.md written from run C outputs. Rule 45 (bridge round and sale), 50 (relay pacing), 53 (station revisits), 54 (65%), 42 (stun term) and 16 (glass) aligned with the sim.
