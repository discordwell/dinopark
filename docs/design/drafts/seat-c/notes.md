# Seat C notes

Angle: twist-resistance-first. Progress log, newest last.

## 2026-12-16 start

- Read worker.md, the brief, owner-notes.md, 00-frame.md. No earlier notes: fresh start.
- Plan: (1) fix the rule set v1 with numbers, (2) write sim/ (plain node, worker_threads for 8 cores),
  (3) run 500+ seeds x 3 builders, (4) if the twist-aware builder finds a dominant build, change rules and rerun,
  (5) render the three example parks and their levels from the sim, (6) write design.md from the real output.

## Core decisions (v1)

- Grid 32 x 20 tiles, 50 m per tile. 500 m = 10 tiles straight line.
- Headliner = the species with the highest Danger. Valuation x (1 + 0.05 x Danger of headliner).
  The headliner is also the animal that breaks into the bunker and stalks you. One object, both halves.
- Breakages = half the pens, rounded up, at the pens with the highest thrill. The places that earn the
  valuation are the places you must visit.
- Wire fences fail when the power fails. Walls hold strength <= 2, moats hold all. A fence that only just
  holds fails 1 in 4. Unfound hidden faults fail.
- Inspection walk (risk +1): reveals the pen's hidden fault, +10% exhibit thrill, posts one member at the
  nearest station, habituates the animal (double encounter rate in the breach).
- Cull: 3 / 2 / 1 by bunker distance to the headliner pen (< 400 m / < 800 m / beyond).
- Stations: finite lockers (24 shells, 1 dart). Posted members wait at stations.
- Tunnels safe except raptors open doors.
- Gunfire draws the headliner.

## Dominance tests (defined before running)

- A, safe and sufficient: a pick reaches the IPO in >= 95% of ops rolls and survives >= 90% of breach rolls.
- B, no price: twist-aware valuation >= 90% of greedy valuation on the same seed (median over seeds).
- C, one answer: one archetype (shape x headliner) >= 60% of twist-aware picks.

## Sim built (sim/rules.js, rng.js, park.js, breach.js, builders.js, run.js, report.js)

- Smoke test bug: scripted player looped forever when full on shells, empty on darts, and a station held only
  shells. Fixed the detour condition; added a step guard.
- v1, 16 seeds: twist-aware passes test A on 10/16 seeds (IPO ~99%, survival ~91%). Greedy survival 26%.
- What the twist-aware does in v1: takes enough risk (inspections + VIP) to post every member away from the
  bunker, so the cull kills nobody; members wait at stations and are picked up. Never inspects its own
  headliner (no habituation of the stalker). Greedy hires the minimum 2 and starts the breach with 0 members.
- Perf: cached static level graph and precomputed hazards; outputs identical for greedy/random/careful.
- Full v1 run (500 seeds, 200 trials) launched in background -> sim/out/v1.md.

## v2 plan (changes because of v1)

1. The cull kills members wherever they are (location independent); risk decides how many of the
   survivors are scattered. Matches the frame line "risk score sets how scattered the detail is".
2. The detail is a fixed six. No hiring. Removes a buyable life and the degenerate 2-hire greedy.
3. Every pen is a breakage (not the top half). Pillar 3 coverage; park size = level length.

## Iterations v2-v14 (24-seed checks, 100 trials; full runs only for v1 and the final)

Each row: twist surv / test A seeds / greedy surv, reloads / careful surv, reloads.
- v1 full 500: twist 86.9% IPO 99.5%, test A DOMINANT; greedy 24.8%.
- v2 cull anywhere + fixed 6 + all pens break: twist 90.2%, A 16/24. Breach too easy (1-2.4 lethal/run); scatter decided everything.
- v3 threats x2, lockers 12, keep one member: twist 81.5%, A 7/24; greedy 1%, careful 16%. Too steep.
- v4 cull by headliner Danger, bunker trade moved to ops: twist 84%, A 10/24; greedy 12%.
- v5 Fear = average: no real change (A 8/24).
- v6 tunnels carry their pens' animals; stalker base + slope; scatter per 2 risk: twist 69%, A 1/24 pass; greedy 1.7%.
- v7 Spectacle follows Danger (Brachio 8->5 etc.), habit x1.25; reload metric added: twist 67%, A 1/24; greedy 11 reloads.
- v8 carcass/noise softer, lockers 18: twist 77.5%, A 3/24 fail; greedy 7.8 reloads.
- v9 reload member, lockers 12: A 2/24 fail; greedy 8.7 reloads.
- v10 fodder cap 15%, dry fights 45%: twist 79.6%, A 4/24 fail; greedy 22.8%/3.9; careful 58.9%/1.2.
- v11 home ambush, species cull (allo 3): twist 70.3%, A 0/24; greedy 16%/5.6; careful 41%/2.2.
- v12 total encounter cap 15%/tile: twist 75.1%, A 1/24; greedy 21.3%/4.6; careful 46.6%/1.8.
- v13 stalker base 1.5%: twist 73.8%, A 0/24; greedy 19.3%/5.1; careful 44.4%/2.1.
- v14 save at restored keeper rooms (no change to clean survival): greedy 3.0 reloads, careful 1.5.
- Final run v14 500 seeds x 200 trials launched -> sim/out/v14.md.

Lesson: one difficulty dial cannot hold the safest IPO park under 90% and keep the thrill-seeker playable.
What worked was compressing the top (encounter cap, softer carcass/noise) and lifting the floor where only
quiet parks feel it (stalker base, home ambush, tunnels carry their pens, species cull), and moving
winnability to reloads (reload member, save at keeper rooms) which do not touch clean survival.
- v14 full run died at ~50/500 with exit 144 (likely a broad pkill from another process on this shared
  machine; other designers' sims also run as `node run.js`). Renamed the entry to sim/seatc-run.js.
- Paper-playtest beat (thrill-seeker, seed 3): reached the first raptor Deck with 4 shells. Measured on v14:
  first lethal hit before any locker in 57% (greedy) / 47% (careful) of breaches, ~1 in 5 with empty guns.
  - v15a: bunker locker 12 shells -> test A 2/24 FAIL. Rejected.
  - v15: keeper-room staff locker +6 shells on restore -> fixes the beat (empty-gun first hits 19%->12%) but
    twist 81%, test A 3/24 FAIL.
  - v16: v15 + stalker base 1.8%: twist 75.5%, A 0/24, B 0.76, C 25%; greedy 24.1%/2.4 reloads; careful 53.9%/1.0.
- FINAL: v16, 500 seeds x 200 trials launched -> sim/out/v16.md. Examples: seed 3.
- Stopped the v16 full run at 50/500: an ops check showed the scripted operator chose lethal at 100% of
  incidents (greedy, careful, twist). Stun against lethal was a fake decision.
  - v17: a kill costs 2.5 reputation points, an injury 0.6 (was 1.0). Grid on v16 picks: lethal share 25-36%,
    mean reputation within 1 point of v16. 24-seed check: twist 76.7%, test A 2/24 (8.3%) FAIL, B 0.72, C 29%;
    greedy 26.7%/2.23 reloads; careful 49.2%/1.25, careful IPO 38%. Per-seed twist survival swings +-10 points
    between versions from search noise, so 24 seeds cannot place test A near 5%. Probing v17 on 96 seeds.
- v17 96 seeds: test A 7/96 (7.3%) DOMINANT. Passing picks: Velociraptor/Dilophosaurus headliners (5 of 7),
  Wire + Decks on fodder, all pens walked in + VIP, 2-3 tunnels, 44-57 squares walked, 4 lives after cull 2.
  Fodder fights with shells land 4-12%, so a fodder park with lockers on the path is cheap to cross.
  Levers tried on the fixed 96 picks (no re-search; A count / twist / greedy / careful clean survival):
  - base v17: 7 / 74.6 / 24.7 / 29.0
  - stalker in every tunnel: 6 / 68.6 / 20.3 / 26.7 (rejected: hits greedy, misses the archetype)
  - stalker base 2.1%: 4; 2.4%: 4 (rejected: hits everyone about equally)
  - raptor cull 3: 4 / 68.1 / 23.9 / 27.7 (targeted)
  - predator cull 3 (raptor, dilo): 3; + stalker base 2.0%: 2 / 65.0 / 21.9 / 26.0
- v18 = predator cull 3 + stalker base 2.0%. Probing on 96 seeds with re-search.
- v18 96 seeds (re-searched): test A 4/96 (4.2%) pass, thin margin. twist 70.7%, greedy 21.9%/2.41 reloads,
  careful 37.3%. Passing picks now Tyrannosaurus/Allosaurus headliners filled with Dilophosaurus and
  Compsognathus on Wire; twist pens are 27% dilo against greedy 18%.
  Levers on the fixed v18 picks (A / twist / greedy / careful): base 4 / 70.7 / 21.9 / 26.0;
  stalker 2.2%: 1 / 68.4 / 20.2 / 24.0; dilo land 14%: 2 / 67.7 / 20.7 / 25.3;
  dilo 14% + compy 7%: 1 / 66.3 / 19.9 / 24.8 (most targeted at the twist-aware).
- v19 = v18 + dilo land 14%, compy land 7%. Removed the unused stalker-in-every-tunnel flag from breach.js.
  Probing v19 on 96 seeds.
- v19 96 seeds (re-searched): test A 1/96 (1.0%) pass, B 0.73, C pass. twist 66.1%; greedy 19.9%, 2.55 reloads,
  74.9% finish within 3 reloads, 60.9 min with reloads; careful 35.6%.
- FINAL: v19, 500 seeds x 200 trials launched -> sim/out/v19.md (about 50 min). Then: examples seed 3,
  sim/extras.js v19, results.md, fill design.md placeholders.
- FINAL RESULT v19, 500 seeds x 200 trials (sim/out/v19.md), wall time 1352 s:
  random IPO 0.5%; greedy IPO 100%, median $2609M, survival 17.4%, 2.86 reloads, 71.6% within 3;
  twist IPO 97.5%, median $1881M, survival 66.4%, 0.50 reloads; careful IPO 53.2%, survival 33.4%, 83.8% within 3.
  Tests: A 4/500 (0.8%) pass, B 0.73 pass, C sprawling+rex 39.4% pass. No dominant build.
  Frontier 86.9 / 76.3 / 54.7 / 35.7. extras.js: lethal cheaper at 26-36% of incidents; careful bridge 62% (d);
  empty-gun first hit (greedy) 14.9% with the staff locker, 32.5% without.
- Examples re-rendered from the final JSON: identical to the 96-seed render. design.md filled; results.md written.
