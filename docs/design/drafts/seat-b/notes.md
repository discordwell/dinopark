# seat-b notes

Angle: breach-first. Derive the builder from what a frightening, fair breach needs.

## 2026-12-16 start
- Read worker.md, brief, owner notes, frame. Folder was empty: fresh start.
- Plan: (1) decide breach rules, (2) derive builder parts, (3) write sim in plain node
  (grid park, ratings, ops, level generator, abstract breach, 3 builders + careful example),
  (4) run >=500 seeds/builder, iterate if twist-aware dominates, (5) write design.md from
  measured output, (6) wc -w check.

## Core decisions (breach-first)
- Breakage at the keeper gate of every pen; strongpoint door opens when all are fixed.
- Fence tier decides where the animal is in the breach: wire = roams park, electric =
  lurks within 200 m of pen, wall = stays home (gate is inside an occupied pen).
- Keeper tunnel: staff building -> pen gate; safe approach to the gate.
- Apex (most dangerous species) always breaks out and starts at the bunker.
- Lab hatchery = guaranteed fodder pack.
- Viewing points = kill sites: scavenger fodder proportional to guests served.
- Stations: ammo refill, checkpoint, scattered members wait there (farthest from bunker first).
- Cull: apex cull number, -1 if bunker >= 300 m from apex pen, -1 if apex pen walled.
  Cull draws from the whole detail of 6; then risk score many survivors are scattered.
- Risk actions: seed pen walk (mandatory), pen inspection (reveals hidden flaw),
  front-row test (+15% thrill at a viewing point). Each +1 risk.
- Ops: stun keeps the animal but it "knows the way out" (roams in breach regardless of fence);
  lethal costs the species price.
- Death -> reload at last station touched. Sim survival = clean run (no death).
- Contain ending unlocked by a Strong IPO (valuation >= 1.4x gate).

## Dominance test (pre-registered before first run)
- Dominant if the twist-aware builder's median build survives >= 75% of breaches,
  or one archetype (shape x apex x carnivore fence majority) is > 50% of its builds.

## 2026-12-16 sim progress
- Sim built: sim/{rules,rng,park,breach,builders,run,examples}.js. Parallel via child_process fork.
- Calibration changes before v1 freeze (not rule-vs-twist changes): demand driven by each viewing
  point's own thrill (overlook capacity farms were degenerate), unclamped search value, stun vs lethal
  pricing (stun = slower = extra injuries; kill = replacement + 4% bad press), one founder's footage
  action instead of per-VP front-row, opening escape (forced apex encounter at the bunker),
  density-scaled roaming hazard, pacing with relays, compound search moves, gate 260.
- v1 500 runs DONE (sim/out/v1.md): twist median build survives 92%, 81% of its IPO builds >= 75%.
  Verdict DOMINANT BUILD: recipe = skip personal risk (keep the detail with you) + one tunnel.
- v2 rule changes: founder premium (+0.5 multiple per risk point); breakages at most thrilling
  exhibits first; comfort band 50-80; incidents [0.03,0.15,0.40]; injury 4%; electric vis 0.9
  cost 0.1, wall vis 0.75 cost 0.15; gate 340 (greedy p12); pacing 18-22 walk-minutes, min 2 objectives.
- v2 32-seed check: greedy 44% clean, twist 57%, median twist build 60%, no dominant build.
- v2 500 runs launched in background -> sim/out/v2.md. Do not edit sim/*.js (except examples.js)
  until the twist workers have forked.
- Known weaknesses: walls almost never chosen by greedy; careful first-timer misses the gate
  (founder premium) -> needs bridge round in design; random builder never reaches IPO.
- v2 500 runs DONE (sim/out/v2.md): greedy 44% clean, twist 58% (median 60%), 6% of twist IPO builds
  >= 75%. No dominant build.
- Paper playtest (v2 trace, island 11, thrill-seeker) found a death loop at the bunker door: alone,
  killed by the apex three times in a row. First fix tried: a bodyguard who never scatters -> 40-seed
  check: twist median 88% = dominant again. Dropped. Second fix: the door happens once (a death there
  restarts you outside). 40-seed check: greedy 45%, twist 57%, median 58%. That is v3.
- v3 500 runs launched -> sim/out/v3.md. Then: twist3 robustness (3x search) on 50 seeds, examples on
  island 11 with v3 + trace, fill design.md sections 4-6 and placeholders, write results.md.
- design.md drafted: sections 1-3, the seven decisions, 7, 8. Placeholders {..} to fill from v3.
- 22:20 design.md sections 4-6 written from sim/out/examples.md and example-linear.md (v3).
  Bodyguard text replaced by the door-once rule (preface, section 1, rules 54-56, Q4, Q6, Q7,
  BreachLevel shape). Trimmed Q1/Q3/Q4/Q5/section 5 to stay under 8,000 words (7,905 before numbers).
  Fixed: the contain-ending claim in 5.3/Q6 (neither example reaches $425M).
- 22:36 v3 500 runs DONE (sim/out/v3.md, 1435 s): greedy IPO 91%, clean 44%; twist IPO 87%, clean 58%,
  median build 59%, 5% of IPO builds >= 75%, 26 archetypes, top 16%. Verdict: no dominant build.
  Door-once barely moves clean survival (door death was already a death); deaths 1.1 -> 1.0 (greedy).
- Added sim/extras.js (shape shares among IPO parks, reloads, contain, survival gain = 14 points).
- design.md placeholders filled from v3/v1/examples. Gate is the 9th percentile over 500 runs (was
  set at the 12th in calibration); text updated. Section 1 breach act now 20 to 60 minutes.
- twist3 robustness (3x search, 50 seeds, 60 replays) launched -> sim/out/v3-twist3.md.
- 22:50 twist3 (3x search, seeds 1-50): median 63%, 11% >= 75%. twist9 (9x): median 67%, 31% >= 75%,
  top archetype 20%. Not dominant by the pre-registered test, but survival climbs with search budget.
  Seed-by-seed (sim/out/v3-twist9.json): 7 of 45 twist9 IPO parks skip risk actions (risk 2-5) and keep
  1-2 members with them: 82-100% survival. The v1 recipe comes back once the search can find a park
  valuable enough to pay for the lost founder premium. Other gains: tunnels 0.3 -> 1.1, cull 1.9 -> 1.5.
- Candidate v4: nobody leaves the bunker with you; members the risk points did not scatter wait at the
  station nearest the bunker (rules.js restWaitNear). Running 50-seed twist/twist9 check under v4.
- 23:08 v4 adopted (rules.js VERSIONS.v4 = v3 + restWaitNear). Why: under v3 the 9x twist search found
  the v1 recipe on 7 of 45 islands (82-100% survival). v4 50-seed check: twist9 median 67% (unchanged),
  best 100% -> 83%, >=75% 31% -> 24%, low-risk parks 7 -> 1 (at 40%). Remaining gain comes from tunnels,
  far bunker, walls: the intended, priced prepared-player levers.
- v4 500 runs DONE (sim/out/v4.md, 374 s): greedy identical to v3 (44%), twist median 59%, best 79%,
  3% >= 75%, top archetype 16%. No dominant build. twist3 v4: 63%, best 83%.
- Examples re-run under v4: identical to v3 (all three example parks scatter every survivor).
- design.md: rules 54-55 (alone; unscattered wait at nearest station), Q6 evidence, risk 2 (search
  trend), data shape. results.md rewritten around v4 with v1-v3 history and both robustness tables.
