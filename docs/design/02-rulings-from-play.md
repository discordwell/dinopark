# Rulings from play

Decided by the coordinator on 2026-12-17, after the first whole runs of the real game. They change the rules in [`01-mechanics.md`](01-mechanics.md); the rule numbers in brackets are the ones each ruling amends. R1 to R16 are in [`drafts/judges/rulings.md`](drafts/judges/rulings.md).

## What play showed

Scripted players ran 60 seeds for each of three parks (`pnpm play:node batch all 1 60 4`).

| Finding | Evidence |
|---|---|
| The breach is five to eight minutes long. The design budgets 35. | Median 6.1 to 6.9 game minutes for every persona. A tour is 30 to 50 cells and a cell takes 8 s at a walk. |
| The headline's strikes are no threat. | 115 of 155 strikes ended by a flare in the tick they began. Every station hands out a new flare. |
| The player almost never dies. | 3 player deaths in 180 runs. |
| The tour walks about 40% of the public cells. | 14 of 34 on the thrill-seeker's park. The owner's line (O17) asks for as much of the park as possible. |
| A careful park cannot go public. | The rules value it near $315M to $400M against a $600M gate. Section 8's $630M was a hand figure. |
| Keeper tunnels are never used. | None of the three scripted parks builds one. |

The scripted player is faster and calmer than a person, so its minutes are a lower bound. Even so the breach is several times too short, and the reason is in the rules: walking is the only thing that takes time.

## Rulings

**R17. The flare buys time; it does not end a strike (82, 83, 91).** You carry one flare. The bunker gives you one, and each station gives one the first time you enter it and never again. Rounds refill on every visit, as before. A flare thrown during a strike draws the headline to it for 20 seconds. If by then you are inside a station, underground, or have been out of its sight for 5 seconds, the strike ends. Otherwise it hunts you again. Against a large animal that is not the headline, a flare ends the attack as before.

**R18. Strikes come more often (89).** The distance to the next strike is drawn from 10 to 18 cells walked, not 20 to 36. The list of twelve draws repeats from its start.

**R19. A relay is a stand, not a switch (77, 78).** Turning a relay on takes 30 seconds of holding use, and progress is kept when you let go. The moment you start, every pack waiting at that relay wakes, and any hunting pack within 6 cells comes. A member with you is what makes the stand survivable.

**R20. The tour is the park (76, R11, O17).** Every moment on the guest walk holds a relay, not only each exhibit's best one, up to ten relays. Over ten, the generator drops the lowest-thrill moment of an exhibit that keeps another. Relays are no longer added or dropped to fit a band of minutes. The target is that 70% of public cells lie on the tour or beside it, and the generator reports the share.

**R21. At night you keep to the path (74).** In the breach the guest walk, the service roads and the ground at a station's door are firm. Meadow and pen ground slow you to 70%, forest to 50% as before. The lit walk the player laid out in the builder is the fast way through the park they built.

**R22. What a reload restores (86).** A reload at a station gives back what you had when you saved there. Every animal within 4 cells of that station returns to where the level first put it, and the walking count to the next strike starts again. A member who died stays dead. Before the first station, a reload is the breach's opening state with you outside the bunker door.

**R23. One hit, one member (84).** A member with you takes at most one hit in a tick. A second hit in the same tick goes to another member with you, or to you.

**R24. The gate and the line come from play (economy, R6).** The IPO gate is set where the careful scripted park, with a clean week, goes public on about 70% of seeds. The contain line is set where the thrill-seeker's park passes about half the time. Section 8's hand figures are replaced by what the rules compute.

**R25. Three readings, as built (section 4, 89).** `door` is the cell outside the bunker where you restart, and distances "from the door" are measured from the bunker's own cell. A held pen's fence blocks the edges between cells, not a ring of cells. The strike list repeats.

**R26. Every warning names who pays (44).** The inspection and the test ride name the member, as the errand does.

**R27. A person-shaped scripted player sets the numbers (replaces R15's pass conditions for tuning).** A fourth breach profile, `firstTimer`, plays like someone who has not seen the level: it reacts late, stops to read the map at every waypoint and after every fight, sprints only in a strike, hits with about half its rounds, and follows the lit walk. Targets over 60 seeds for each park:

| Measure | `firstTimer` | The skilled profile |
|---|---|---|
| Breach, median game minutes | 30 to 40 | 15 to 22 |
| Player deaths a run, median | 1 to 3 | under 1 |
| Member deaths a run, median | 1 to 3 | 0 to 2 |
| Deaths that carry a cause | over 80% | over 80% |
| Public cells on or beside the tour | 70% or more | 70% or more |

No counter may stay at zero over a batch: one scripted park builds a keeper tunnel, and its player uses it.

**R28. A relay is held for 45 seconds, and minutes are not bought with holds (amends R19, R27).** Tuning to R27's band, the gameplay lane set the relay hold to 90 seconds: that put the skilled scripted breach at 15.2 minutes, of which 9.1 were spent holding the use key and 4.3 walking. A level that is six tenths holding a key is not the level the owner's notes describe. The hold is 45 seconds: long enough for the packs it wakes to arrive and force you off it once or twice. R27's bands for deaths, causes, coverage and unused counters stand. Its minute bands no longer justify a longer hold or any other wait: the scripted first-timer is only two to four minutes slower than the skilled profile because it walks the same best route, which no person does in the dark. The breach's length is to come from the park's size, from fetching survivors, from strikes that force detours and from slow ground, and it is measured by a person-shaped playtest through the real page and by people. With the hold at 45 seconds, 30 seeds of each park: skilled 10.6 to 10.8 game minutes, first-timer 12.5 to 13.0, every breach ends.

**R29. No relay stands inside a loose animal's pen (amends R20, 76).** The gameplay lane found that the careful park's relay inside the headline's own pen (a glass tunnel's moment) is where both scripted profiles die most, and that every lever which would make skill matter (larger packs, fewer rounds at a station, strikes closer together) first makes that one stand impossible. Because no number of deaths ends the run (R12), an impossible stand is a loop, not a challenge. A relay whose moment lies inside a pen stands at the nearest cell of the walk outside that pen (the tunnel's mouth for a glass tunnel). With that cap gone, the levers are tuned again: the aim is that a player who misses half their shots is in real trouble between stations, and a good shot is not.

**R30. The door is not a killing floor (amends R12, R22).** At the breach's opening and on every restart at the bunker door, no pack begins within 4 cells of the door, and none hunts the player until they have left the door's cell or ten seconds have passed. The lane measured an inaccurate player dying within 6 to 12 seconds of stepping out, with the restart putting every animal back the same way.

## Not changed

- No number of deaths ends the run (R12).
- The headline cannot be killed (R13).
- An operations day keeps its length until a person-shaped playtest in the browser says otherwise.
