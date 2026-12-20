# Listing and escape trials

| Builder | Reaches IPO | Mean valuation (k) | Escapes / IPO | Escapes / starts | Ribbon / fork / circuit (all submitted parks) |
|---|---:|---:|---:|---:|---|
| Random | 8.9% (570/6400) | 114.4 | 84.4% (481/570) | 7.5% | 44.7% / 32.0% / 23.3% |
| Valuation | 98.9% (6331/6400) | 152.7 | 81.9% (5183/6331) | 81.0% | 38.0% / 30.8% / 31.1% |
| Twist-aware | 98.9% (6331/6400) | 147.5 | 93.4% (5914/6331) | 92.4% | 34.8% / 32.0% / 33.1% |

All cells above are **M** (measured). Mean valuation covers every submission, including failed bids. Valuation is the final indicative bid in thousands of park dollars. A breach is played only on listing. Escape means reaching the strongpoint alive on the first attempt.

## Did one shape solve the breach?

| Shape of informed finalist | Sites strictly best on fresh escapes | Sites strictly best on valuation | Sites both at least as valuable and at least as survivable as both rivals |
|---|---:|---:|---:|
| ribbon | 543 | 916 | 481 |
| fork | 568 | 869 | 467 |
| circuit | 639 | 969 | 585 |

Sites with a listing finalist in every shape family numbered **2952 M**. Strict wins exclude ties. Last column allows ties in both quantities. A dominant family must meet that last condition on every matched site. **No dominant build found.** Each family concedes either escape probability or price on some of the same sites. This is a finite search over footprints and fittings, with sampling noise in survival.

The deliberate bolt-hole refit puts the bunker and a stocked station on the final door, upgrades every fence and declines every voluntary risk. Of 6400 sites, 6400 had a solvent refit, 1549 had one that listed, and 1507 of those selected refits escaped on examination (all M). The informed search chose a refit on 478 sites (M). Interior faults still draw this player away from the door.


## Reproduction and interpretation

Run `node design/drafts/seat-e/sim/run.js` from the checkout root. It prints this report. Add `6400 --write` to regenerate this file and the example traces alongside it. No packages or browser required. **J** means a chosen design or test setting, **D** arithmetic from those settings, **M** a model observation. Counts in tables are M.

- 6400 **J** independent survey seeds, shared across policies. Each site draws 48 **J** connected proposals with random fittings, auto-completes station cover, then filters by the capital limit. Random submits the first legal proposal. Both optimizers also price a bolt-hole refit per solvent layout and drop insolvent refits. Valuation chooses the largest final bid among listing proposals, or the largest bid available if none list. Twist-aware searches the same pool for the most escapes over 12 **J** common rehearsal seeds per listing candidate, breaking ties by bid then proposal order. The policies use shortest dispatch and decline refunded holds. At dispatch loads of 9 or 10 (J) a refunded capture costs 12 against 10 for lethal clearance (D), and the policies score listing, price and escape. A human can accept that loss to keep the restoration warrant in play. Both optimizers see the site and the two console forecasts. The examination seed is held out until submission. A submission is one complete works test per site. Humans can revise failed bids.
- Every policy uses the same first-person controller on one fresh seed per site. It visits muster, isolates the nearer fault first, uses sufficiently short tunnels, spends darts on small contacts, and seeks a missing escort when alone after isolation. Intercepts consume people. Route and stock matter even for the same runner. The model represents human execution with contact and avoidance draws. Checkpoint retries and the optional containment ending are excluded.
- Exposure settings are J. On a public entry the small-contact chance is 0.22 + 0.09 per proximity step + 0.07 per signature. A separate heavy-contact draw uses 0.09 + 0.20 at a loose pen + 0.05 per proximity step + 0.03 per signature. A dart clears a small contact. With an empty carbine the runner clears a small contact by movement 48% of the time. It evades a heavy contact 65% of the time. Otherwise an escort intercepts or the run ends. These draws approximate short-range pressure and skip continuous patrol movement. Median times sum traversal and action allowances, with no human playtime data.
- For the shape test take the most successful rehearsal build per family, with the same tie break, then race them on 16 **J** additional common seeds per matched site. A ribbon is an acyclic public path, a fork an acyclic graph with a junction, a circuit any graph with a cycle. Geometry, pen order, terrain, fences, stations, tunnel, console and errands vary within a family. The test can detect a repeatable shape advantage within the sampled editor choices.
- Surviving Random runs had a median crossing of 35.9 minutes **M**, mean surveyed junctions visited 79.5% **M**.
- Surviving Valuation runs had a median crossing of 35.4 minutes **M**, mean surveyed junctions visited 79.4% **M**.
- Surviving Twist-aware runs had a median crossing of 34.1 minutes **M**, mean surveyed junctions visited 77.9% **M**.
