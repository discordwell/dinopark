# The two fights, measured (lane/pack, round six, step 4)

Each row: 10 nights (seeds 1 to 10) from the door, one bot, one test park; means a night unless said. `today` is 05's one hit one raptor; `wound` is the second fight (docs/design/round-6/pack.md) as committed (`WOUND.risesWhileHurt` false: easy prey is the empty rifle, or the second after a hit). Commands (local, 2026-12-19, at 47a5506f: lane/pack with main f8745a60 merged, gameplay's racks included):

    node tools/pack-fight.ts --fights today > rows-today.jsonl
    node tools/pack-fight.ts --fights wound --who firstTimer --check > rows-wound-ft.jsonl
    node tools/pack-fight.ts --fights wound --who slow,skilled --check > rows-wound-ss.jsonl
    node tools/pack-table.ts <the rows>

`men` the men lost (a man's scene); `deaths` nights lost and begun again; `fired` rounds fired; `dry` clicks on an empty rifle; `lowest` the median night's fewest rounds held, and how many nights of 10 stood at 0; `kills` pack hunters dropped by your rounds; `wounds` hit and living; `ended` nights that reached the ending; `rises` how many times a pair of followers rose, by what brought it; `came in` pairs that rose and came; `landed by turned` hits on you or a man by a turned pair. The `--check` (07 section 19, step 3) passed on all 90 wound nights of each reading: every rise on easy prey, every hit a turned pair landed came after its rise's 3 s warning and a second in the frame.

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills | wounds | minutes | ended | rises empty / hurt | came in | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | firstTimer | compact | 10 | 0.60 | 0.30 | 0.00 | 21.90 | 0.20 | 1.5; 4 | 9.60 | 0.00 | 14.37 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | firstTimer | sprawling | 10 | 0.90 | 0.30 | 0.00 | 25.10 | 0.70 | 0.5; 5 | 13.20 | 0.00 | 19.65 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | firstTimer | exposed | 10 | 0.80 | 0.10 | 0.00 | 15.70 | 0.00 | 2.5; 2 | 8.40 | 0.00 | 12.19 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | slow | compact | 10 | 3.90 | 0.50 | 0.00 | 24.60 | 0.30 | 2; 4 | 10.90 | 0.00 | 15.83 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | slow | sprawling | 10 | 3.20 | 0.80 | 0.00 | 24.90 | 0.20 | 0; 6 | 12.30 | 0.00 | 19.57 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | slow | exposed | 10 | 2.30 | 0.90 | 0.00 | 15.70 | 0.20 | 4; 3 | 8.20 | 0.00 | 11.78 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | skilled | compact | 10 | 0.00 | 0.00 | 0.00 | 7.60 | 0.00 | 6; 0 | 7.00 | 0.00 | 12.80 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | skilled | sprawling | 10 | 0.00 | 0.00 | 0.00 | 9.40 | 0.00 | 4; 1 | 9.40 | 0.00 | 14.28 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| today | skilled | exposed | 10 | 0.00 | 0.00 | 0.00 | 5.10 | 0.00 | 5; 0 | 5.10 | 0.00 | 12.96 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| wound | firstTimer | compact | 10 | 0.60 | 0.30 | 0.00 | 19.90 | 0.00 | 1.5; 1 | 0.40 | 8.30 | 14.22 | 10 | 0.40 / 0.40 | 0.40 | 0.20 |
| wound | firstTimer | sprawling | 10 | 1.30 | 0.60 | 0.00 | 19.20 | 0.10 | 3; 3 | 0.30 | 10.30 | 18.19 | 10 | 2.80 / 0.00 | 3.00 | 1.10 |
| wound | firstTimer | exposed | 10 | 0.80 | 0.30 | 0.00 | 11.80 | 0.00 | 5.5; 1 | 0.20 | 6.00 | 12.55 | 10 | 1.20 / 0.00 | 1.40 | 0.60 |
| wound | slow | compact | 10 | 2.90 | 0.30 | 0.00 | 17.20 | 0.00 | 2.5; 2 | 0.60 | 8.30 | 14.25 | 10 | 1.20 / 0.50 | 1.40 | 0.20 |
| wound | slow | sprawling | 10 | 2.00 | 0.30 | 0.00 | 18.50 | 0.10 | 2.5; 2 | 1.10 | 9.00 | 17.34 | 10 | 1.20 / 0.10 | 1.30 | 0.10 |
| wound | slow | exposed | 10 | 1.40 | 0.20 | 0.00 | 11.50 | 0.00 | 6; 0 | 0.20 | 5.90 | 12.38 | 10 | 0.00 / 0.40 | 0.00 | 0.00 |
| wound | skilled | compact | 10 | 0.00 | 0.00 | 0.00 | 6.00 | 0.00 | 6; 0 | 0.00 | 5.40 | 13.58 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| wound | skilled | sprawling | 10 | 0.00 | 0.00 | 0.00 | 8.00 | 0.00 | 5; 0 | 0.20 | 7.80 | 14.96 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |
| wound | skilled | exposed | 10 | 0.00 | 0.00 | 0.00 | 4.60 | 0.00 | 5; 0 | 0.10 | 4.50 | 13.06 | 10 | 0.00 / 0.00 | 0.00 | 0.00 |

180 nights; check failures: 0

The other reading, measured and not taken (`WOUND.risesWhileHurt` true: easy prey for the whole of a hurt, until you mend); the same commands at eccfa923, where the flag was true:

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills | wounds | minutes | ended | rises empty / hurt | came in | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| wound | firstTimer | compact | 10 | 1.00 | 0.50 | 0.00 | 22.00 | 0.00 | 0.5; 5 | 1.30 | 8.60 | 14.87 | 10 | 2.30 / 2.00 | 4.30 | 0.90 |
| wound | firstTimer | sprawling | 10 | 2.00 | 1.40 | 0.10 | 22.40 | 0.30 | 0; 6 | 1.60 | 10.50 | 19.45 | 10 | 6.10 / 15.60 | 18.80 | 2.10 |
| wound | firstTimer | exposed | 10 | 0.60 | 0.40 | 0.00 | 13.60 | 0.30 | 5.5; 4 | 1.00 | 6.20 | 13.64 | 10 | 2.20 / 4.30 | 5.20 | 0.60 |
| wound | slow | compact | 10 | 3.80 | 2.00 | 0.40 | 28.80 | 0.80 | 0; 7 | 4.40 | 10.40 | 18.16 | 10 | 1.60 / 17.50 | 16.40 | 2.80 |
| wound | slow | sprawling | 10 | 4.20 | 2.70 | 0.40 | 28.60 | 0.80 | 0; 9 | 4.40 | 10.50 | 22.35 | 10 | 8.00 / 36.90 | 36.90 | 4.00 |
| wound | slow | exposed | 10 | 1.80 | 0.90 | 0.00 | 15.60 | 0.30 | 4.5; 3 | 2.40 | 5.90 | 13.22 | 10 | 0.90 / 7.40 | 7.70 | 1.10 |

90 nights; check failures: 0

Per bot over the three parks (30 nights each): today / wound (both at 47a5506f) / wound with the whole hurt as easy prey (at eccfa923, before main's racks).
- first-timer: hurts 0.77 / 0.90 / 1.20; men 0.23 / 0.40 / 0.77; nights lost 0 / 0 / 0.03; fired 20.9 / 17.0 / 19.3; kills 10.4 / 0.3 / 1.3; wounds 0 / 8.2 / 8.4; minutes 15.4 / 15.0 / 16.0; nights at 0 rounds 11 / 5 / 15 of 30.
- slow: hurts 3.13 / 2.10 / 3.27; men 0.73 / 0.27 / 1.87; nights lost 0 / 0 / 0.27; fired 21.7 / 15.7 / 24.3; kills 10.5 / 0.6; wounds 0 / 7.7; minutes 15.7 / 14.7 / 17.9; at 0 rounds 13 / 4 / 19 of 30.
- skilled: hurts 0 / 0; men 0 / 0; fired 7.4 / 6.2; kills 7.2 / 0.1; wounds 0 / 5.9; minutes 13.4 / 13.9; at 0 rounds 1 / 0 of 30.

## Is it a better fight? Ten lines

1. Wounding is not yet a choice: it is what an early shot does, and every bot shot early, so every bot wounded (kills fell from 7 to 10 a night to under 1). A kill needs a round in the leap's 0.67 s; nothing in the rules rewards it enough to try.
2. It is worth doing, and not only for rounds: one round turns a whole pair, so rounds fired fall 16 to 28 percent and the fight ends sooner (the slow player's hurts 3.13 to 2.10, men 0.73 to 0.27). That is the owner's "they'll retreat quickly".
3. When a person would wound on purpose: always, as built. The trade I meant (a kill leaves one fewer to come later) does not bite, because the followers so rarely come.
4. The night does not get more frightening by these numbers; it gets a little easier and about as long (first-timer -0.4 min, slow -1.1, skilled +0.5). Followers came in 0.4 to 3.0 times a night for the first-timer, 0 to 1.4 for the slow player, never for the skilled.
5. What could frighten is the company: 6 to 10 wounded and their mates walking at the frame's edge all night. In the browser at night they are dark shapes at 16 to 24 m with no eyes (pack-frames/following-012.png, rise-002.png); unseen, they are nothing, by the owner's own test.
6. A night nobody can lose: a player who keeps a round in the rifle and is not hit is never come at by a follower, ever. The skilled player is never hurt under either fight.
7. Stalemate, the same thing from the other side: followers are scenery to anyone with rounds; with today's racks (stranger T: never under 2) the rifle is rarely empty, so their teeth are the racks' to give (gameplay's BAND_05), not this fight's.
8. The spiral (the reading not taken): with the whole hurt as easy prey, one hurt brought everything in view in again and again (17 to 37 rises a night, 135 on one night), and the slow player lost 4 nights in 10 on compact and on sprawling. Frightening, but not fair, and not what 07 wrote.
9. Kills no longer count as 05 counts them (its target of 3 for a first-timer and 6 for the skilled is met by neither bot under wound); wounds would have to stand in for them, or the target change.
10. What I would try next, in order: fewer rounds on the racks under this fight (so the empty rifle comes); followers nearer or with eyes (so they are seen); and a wounded one that does not come again, with its mate that does, so a kill in the leap is the choice the owner's "a strat" asks for.
