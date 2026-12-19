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


# R162 measured: restraint against finishing (lane/pack, round seven)

R162 (docs/design/03-rulings-from-the-owner.md) built into the second fight: (1) a kill ends its pair's caution: the mate comes round into your frame, stands a second, cries (`packCries`), shows R81's warning and comes (`packComes`), whatever the rifle holds (`WOUND.mateAvenges`); hit before its leap it is wounded and follows alone. (2) A follower may rise only if it stood in your frame within 25 m (R139's own frame test, step.ts `framedAfter`) or its pair made a sound, in the last 5 s (`WOUND.seenSeconds`, `seenMetres`). Two bots beside the three: `finisher`, the first-timer that puts a second round in every animal it has wounded while it limps away or follows; `holder`, the first-timer that never shoots a wounded one unless it leaps (BREACH_PROFILES[...].wounded).

Base: these nights need pairs, and main's door nights have almost none (compact seed 1: 26 single raptors, 2 pairs; `node .audit/p2/dbg/packs.ts`). Gameplay's round nineteen (lane/gameplay 5a2feda0: the pacing two to a pair; a rack gives when asked, once) makes every pack a pair, so every number below is lane/pack merged with lane/gameplay 5a2feda0 in a scratch tree (view files on gameplay's side), not main. Commands, on dinopark-w4, 30 nights a row (compact, sprawling, exposed x seeds 1-10):

    node tools/pack-fight.ts --fights wound --who firstTimer,holder --check
    node tools/pack-fight.ts --fights wound --who finisher --check
    node tools/pack-fight.ts --fights wound --who slow,skilled --check
    node tools/pack-fight.ts --fights today --who firstTimer,slow,skilled     (today's fight, unchanged by this round)
    node tools/pack-table.ts <the rows>

New columns: `kills (leap / 2nd round)`: pack hunters dropped by your rounds, and of them those in the leap and those already wounded; `mate cried`: avenging mates that cried; `mate came / landed`: those that came in, and the hits they landed on you or a man; `followers came in (empty / hit)`: pairs that rose and came on the empty rifle, or the second after a hit; `landed by turned`: every hit a turned pair landed. `--check` passed on all 150 wound nights: every rise on easy prey, every landing after its warning and a second in the frame.

The final reading (lane/pack 211745a5 rules; today's rows from the first run, whose fight this round does not touch):

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| wound | firstTimer | all | 30 | 0.70 | 0.33 | 0.10 | 10.67 | 0.07 | 5; 3 | 0.27 (0.20 / 0.07) | 4.83 | 15.04 | 30 | 0.07 | 0.03 / 0.00 | 0.37 / 0.00 | 0.73 |
| wound | holder | all | 30 | 0.70 | 0.33 | 0.10 | 10.67 | 0.07 | 5; 3 | 0.27 (0.20 / 0.07) | 4.83 | 15.04 | 30 | 0.07 | 0.03 / 0.00 | 0.37 / 0.00 | 0.73 |
| wound | finisher | all | 30 | 5.23 | 3.80 | 0.60 | 27.37 | 0.57 | 0; 29 | 6.97 (0.30 / 6.63) | 7.93 | 23.67 | 28 | 3.87 | 3.27 / 1.67 | 6.50 / 0.00 | 6.60 |
| wound | slow | all | 30 | 1.30 | 0.37 | 0.07 | 9.73 | 0.00 | 5; 2 | 0.43 (0.33 / 0.00) | 4.87 | 14.42 | 30 | 0.00 | 0.00 / 0.00 | 0.17 / 0.00 | 0.40 |
| wound | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 4.37 | 0.00 | 5; 1 | 0.33 (0.00 / 0.33) | 3.73 | 15.10 | 29 | 0.23 | 0.17 / 0.00 | 2.93 / 0.00 | 0.00 |
| today | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 7.50 | 0.00 | 4; 0 | 7.20 (0.00 / 0.00) | 0.00 | 13.65 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | all | 30 | 2.17 | 1.10 | 0.07 | 17.57 | 0.60 | 0; 18 | 9.53 (0.43 / 0.00) | 0.00 | 14.62 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 2.97 | 1.30 | 0.03 | 16.13 | 0.33 | 0; 16 | 9.03 (0.63 / 0.00) | 0.00 | 14.81 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |

240 nights; check failures: 0

Per park: `node tools/pack-table.ts` over the same rows (lane/pack .audit/p2/rowsE). Two finisher nights (compact 9, sprawling 10) and one skilled night (sprawling 4) ran to the 60-minute cap: each player stood empty at a station door with no rack left, and a follower rose and came about every 40 s without landing. Seconds from a kill to its mate's cry: finisher median 2.9 (116 cries, the longest 457 s, a mate that never had the player in view); first-timer 25.5 (2 cries). Corrected in round three (below): the longest is now 22.8 s, bounded by a hunt's 30 s.

The leap, ruled from the numbers. Same commands at 96a41c98's parent with `WOUND.avengesLeap` true (R162 (1) as written) and false:

| bot | leap avenged? | hurts | men | mate came / landed | kills in the leap |
|---|---|---|---|---|---|
| firstTimer | yes | 0.87 | 0.37 | 0.27 / 0.10 | 0.20 |
| firstTimer | no | 0.80 | 0.33 | 0.10 / 0.00 | 0.17 |
| slow | yes | 1.33 | 0.43 | 0.47 / 0.13 | 0.50 |
| slow | no | 1.17 | 0.43 | 0.00 / 0.00 | 0.40 |
| skilled | yes / no | 0 / 0 | 0 / 0 | 0.10 / 0 both | 0 |

A first-timer and a slow player kill in the leap 0.2 to 0.5 times a night, never by choice: the animal is on them. Avenged, that brought the mate on them 0.27 and 0.47 times a night, for 0.07 and 0.16 more hurts, and it was the only kill they made. **Ruled: a kill in the leap is not avenged** (`WOUND.avengesLeap` false, dated in src/core/data/animals.ts; undo true): the mate comes only after a kill you chose, so what a kill costs reads as yours. The coordinator's first thought, and the numbers agree.

## Is restraint better than finishing? Ten lines

1. Yes, by a wide margin. Over 30 nights the finisher is hurt 5.23 times a night against the holder's 0.70 (7.5 times as often), loses 3.80 men against 0.33, loses 0.60 nights against 0.10, fires 27.4 rounds against 10.7, and takes 23.7 minutes against 15.0; 29 of its 30 nights stand at 0 rounds (holder 3), and 2 of 30 never end.
2. The mate is a quarter of that cost: mates came 3.27 times a night and landed 1.67. The rest is the audience: finishing spends the rifle (a first-timer's second round at a follower 16 to 24 m off misses half the time), and on the empty rifle the followers came in 6.50 times a night and landed the rest of its 6.60.
3. The holder is the first-timer, shot for shot, on all 30 nights: a wounded pair turns away and nothing in the first-timer's rules aims at a turned animal, so it already plays restraint. "Fire once and hold" is what any player does who shoots only what comes at them.
4. Does a player have a reason to kill? By these numbers, no. A kill costs a mate and the rounds to make it; it buys nothing (a wounded animal comes back only on easy prey, and only when seen). 05's kill target (3 a night for a first-timer) is now met only by the finisher; wounds (4.8 a night) would have to stand for it.
5. The leap is the one kill nobody chooses, and it is no longer punished (the table above).
6. Against today's fight the second is kinder to the first-timer: hurts 0.70 against 2.17, men 0.33 against 1.10, at the same 15 minutes. It is harsher only to the player who finishes.
7. The followers came in 0.37 times a night for the first-timer (median 0), 0.17 for the slow player, and only on stranded nights for the skilled one: under twice a night, so step 4's proposal (asks/gameplay.md and asks/coordinator.md): BAND_05.roundsPerFight 1.2 to 0.75 for the second fight only, measured below.
8. By the seen rule every rise counted here came from a follower in the frame or heard in the last 5 s (I did not measure the fight without the rule). Through the hand the followers' eyes read at the frame's edge as two pairs of points (pack-frames/r162-hand-015.jpg).
9. What the bots overstate: they aim in a tick. Through the hand a follower stepped back to 20 degrees off the look as the player turned to it and could not be aimed at; fixed (`WOUND.keepSlackMetres` 3: one already in the frame stands), but a person will still finish less often than the finisher, so line 1 is the most finishing can cost.
10. What could still be wrong: a stranded player at a station's door with a follower outside is a night that does not end (3 of 150 here, and 1 of 30 under today's fight at 0.75 rounds a fight); the bots stand there, a person would walk on or be caught. That is the stranded player's, not the fight's, but the second fight makes it louder.

## Step 4: the racks and the empty rifle

Gameplay's round nineteen (a rack gives when asked, once) is not on main yet; measured on lane/gameplay 5a2feda0 as above. Under the second fight the first-timer stood at 0 rounds on 3 nights of 30 and the followers came in 0.37 a night: the racks are sized for today's fight, in which the first-timer fires 17.6 rounds a night, and the second costs 10.7. The one number proposed: `BAND_05.roundsPerFight` 1.2 to 0.75 (1.2 x 10.7 / 17.6), for the second fight only. Measured with it (same commands at the rules before 96a41c98, roundsPerFight 0.75):

| wound | firstTimer | all | 30 | 1.93 | 1.30 | 0.33 | 11.33 | 0.20 | 2; 12 | 0.17 (0.13 / 0.03) | 5.37 | 18.23 | 29 | 0.13 | 0.13 / 0.07 | 12.37 / 0.00 | 3.07 |
| wound | slow | all | 30 | 1.60 | 0.47 | 0.13 | 9.50 | 0.07 | 2.5; 4 | 0.43 (0.40 / 0.00) | 5.10 | 16.38 | 30 | 0.33 | 0.33 / 0.10 | 0.40 / 0.00 | 0.83 |
| today | firstTimer | all | 30 | 3.27 | 2.10 | 0.37 | 15.70 | 1.07 | 0; 26 | 8.87 (0.40 / 0.00) | 0.00 | 18.99 | 29 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 3.47 | 2.10 | 0.27 | 14.27 | 0.67 | 0; 25 | 8.40 (0.47 / 0.00) | 0.00 | 17.10 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |

At 0.75 the first-timer under the second fight stands at 0 rounds on 12 nights of 30, the followers come in 2.48 times a night (over the 29 nights that ended; 12 of 30 have two or more) and it is hurt 1.93 times a night, about today's 2.17 at 1.2; today's fight at 0.75 is too hard (hurts 3.27, men 2.10, 26 of 30 nights at 0). So 0.75 only if the second fight becomes the night's fight.

## Step 5: through the real address

Played `?park=sprawling&attack=door&fight=wound` on dinopark-w4 through the hand (lane/pack with gameplay's pairs, 6.7 frames a second), twice, about 10 minutes of night. Seen: a round on a raptor about 60 m off (r162-hand-011: only a faint hurt and a small square over the rifle); the pair as two specks (012); then the two followers at the frame's left edge, black with teal eye points (015), stepping back to the edge as I turned (019; fixed since, above); the rifle emptied on purpose with both in view, then the rise (heard as two hisses), the riser coming in the frame (022), a man taken (024) and the strike (025). Not seen: a kill and its mate's cry. Each call to the hand let 5 to 50 s of night run, a pause can be left only by a click that fires, and a pair of dilophosaurs took the men's lives before a second round could be put in the one I hit. The cry is drawn by actors (art/second-fight, accepted at 15:50Z) and staged there.


# Round three: R164 built, the table again on main (lane/pack, round eight)

R164 (03, the coordinator's): the racks are sized by the fight, `BAND_05.roundsPerFight` 1.2 for today's and `woundRoundsPerFight` 0.75 for the second, placed by one rule on the same holders (`bandOf`, gameplay's yes at 17:09Z), each station keeping `woundRounds` beside `rounds` and `withFight` laying them in. Today's racks did not move: every station's rounds on 30 door nights (three parks x seeds 1-10, `doorNight`) are what they were at 2cbcb2f6, and the test door's are pinned in `src/core/breach/animals/packRacks.test.ts`; the second fight's are fewer on every night (compact 1: 24 rounds in the night, the rifle's 6 included, against 15; sprawling 1 24 against 15; exposed 1 22 against 14).

Three changes to the second fight since round two's table, each with its test in `pack.test.ts`: a crier or follower stands only well inside the frame (R154's 4 degrees inside its edge: one that stopped at the edge as it came in fell out at the player's next step); a mate that has not stood in your frame within a hunt's anger (`HUNTER_SIGHT.hostileForSeconds`, 30 s) lets go and follows (a mate left behind round buildings cried 244 s after its kill in the first run of this table); the wounded one stands buckled `WOUND.staggerSeconds` (0.47 s, actors' ask) before it runs.

Measured on `main` 3ee30f96 (gameplay's round nineteen) merged into lane/pack, the same commands as round two, on dinopark-w4, 30 nights a row (compact, sprawling, exposed x seeds 1-10): wound rows at 5c2611ca, today's rows at e0de9327 (the same rules for today's fight; nothing since touches it):

    node tools/pack-fight.ts --fights wound --who <bot> --check      (firstTimer, slow, skilled, finisher, holder)
    node tools/pack-fight.ts --fights today --who <bot> --check
    node tools/pack-table.ts <the rows>

`--check` passed on all 300 nights. The holder and the first-timer are the same night shot for shot under both fights again, and under today's fight the finisher and holder are the first-timer (they differ only in what they do with a wounded animal), so those rows are left out:

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | firstTimer | all | 30 | 2.00 | 1.10 | 0.03 | 16.97 | 0.43 | 0; 18 | 9.03 (0.53 / 0.00) | 0.00 | 15.44 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 7.80 | 0.00 | 4; 0 | 7.50 (0.00 / 0.00) | 0.00 | 13.93 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 2.70 | 1.17 | 0.00 | 15.50 | 0.37 | 0; 18 | 8.77 (0.33 / 0.00) | 0.00 | 14.71 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | finisher | all | 30 | 5.77 | 4.33 | 0.77 | 21.97 | 0.63 | 0; 30 | 5.47 (0.13 / 5.33) | 6.93 | 26.72 | 28 | 3.17 | 2.30 / 1.17 | 10.90 / 0.00 | 7.13 |
| wound | firstTimer | all | 30 | 1.33 | 0.90 | 0.23 | 10.40 | 0.13 | 3; 9 | 0.17 (0.07 / 0.10) | 5.17 | 17.14 | 30 | 0.00 | 0.00 / 0.00 | 1.90 / 0.00 | 1.93 |
| wound | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 4.30 | 0.00 | 5; 1 | 0.20 (0.00 / 0.20) | 3.80 | 17.45 | 29 | 0.17 | 0.17 / 0.00 | 4.20 / 0.00 | 0.00 |
| wound | slow | all | 30 | 1.23 | 0.33 | 0.10 | 9.27 | 0.03 | 4; 3 | 0.37 (0.27 / 0.03) | 4.67 | 15.62 | 30 | 0.03 | 0.03 / 0.03 | 0.43 / 0.00 | 0.67 |

Per park (the same rows):

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | firstTimer | compact | 10 | 2.00 | 1.20 | 0.00 | 16.90 | 0.70 | 0; 8 | 9.00 (0.40 / 0.00) | 0.00 | 14.23 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | sprawling | 10 | 2.50 | 1.40 | 0.10 | 18.00 | 0.50 | 0; 6 | 10.10 (0.70 / 0.00) | 0.00 | 19.51 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | exposed | 10 | 1.50 | 0.70 | 0.00 | 16.00 | 0.10 | 1; 4 | 8.00 (0.50 / 0.00) | 0.00 | 12.57 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | compact | 10 | 0.00 | 0.00 | 0.00 | 7.30 | 0.00 | 5; 0 | 6.40 (0.00 / 0.00) | 0.00 | 14.99 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | sprawling | 10 | 0.00 | 0.00 | 0.00 | 9.30 | 0.00 | 4; 0 | 9.30 (0.00 / 0.00) | 0.00 | 14.26 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | exposed | 10 | 0.00 | 0.00 | 0.00 | 6.80 | 0.00 | 5.5; 0 | 6.80 (0.00 / 0.00) | 0.00 | 12.55 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | compact | 10 | 3.30 | 1.80 | 0.00 | 17.00 | 0.70 | 0; 9 | 8.30 (0.50 / 0.00) | 0.00 | 15.35 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | sprawling | 10 | 2.60 | 0.80 | 0.00 | 16.00 | 0.20 | 0.5; 5 | 10.10 (0.30 / 0.00) | 0.00 | 16.36 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | exposed | 10 | 2.20 | 0.90 | 0.00 | 13.50 | 0.20 | 3; 4 | 7.90 (0.20 / 0.00) | 0.00 | 12.42 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | finisher | compact | 10 | 5.20 | 3.60 | 0.80 | 20.20 | 0.80 | 0; 10 | 5.20 (0.00 / 5.20) | 6.50 | 29.74 | 8 | 3.00 | 2.00 / 0.70 | 22.20 / 0.00 | 5.70 |
| wound | finisher | sprawling | 10 | 6.60 | 5.10 | 0.80 | 22.90 | 0.60 | 0; 10 | 5.90 (0.20 / 5.70) | 7.70 | 31.06 | 10 | 3.70 | 2.80 / 2.10 | 7.10 / 0.00 | 8.50 |
| wound | finisher | exposed | 10 | 5.50 | 4.30 | 0.70 | 22.80 | 0.50 | 0; 10 | 5.30 (0.20 / 5.10) | 6.60 | 19.37 | 10 | 2.80 | 2.10 / 0.70 | 3.40 / 0.00 | 7.20 |
| wound | firstTimer | compact | 10 | 2.10 | 1.50 | 0.40 | 13.30 | 0.30 | 0; 6 | 0.40 (0.10 / 0.30) | 5.10 | 17.49 | 10 | 0.00 | 0.00 / 0.00 | 3.20 / 0.00 | 2.90 |
| wound | firstTimer | sprawling | 10 | 1.00 | 0.80 | 0.20 | 9.90 | 0.00 | 4.5; 2 | 0.00 (0.00 / 0.00) | 5.90 | 19.86 | 10 | 0.00 | 0.00 / 0.00 | 1.30 / 0.00 | 2.00 |
| wound | firstTimer | exposed | 10 | 0.90 | 0.40 | 0.10 | 8.00 | 0.10 | 6; 1 | 0.10 (0.10 / 0.00) | 4.50 | 14.07 | 10 | 0.00 | 0.00 / 0.00 | 1.20 / 0.00 | 0.90 |
| wound | skilled | compact | 10 | 0.00 | 0.00 | 0.00 | 4.30 | 0.00 | 5; 0 | 0.20 (0.00 / 0.20) | 3.20 | 15.65 | 10 | 0.20 | 0.20 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | skilled | sprawling | 10 | 0.00 | 0.00 | 0.00 | 5.10 | 0.00 | 5; 1 | 0.30 (0.00 / 0.30) | 4.80 | 20.40 | 9 | 0.30 | 0.30 / 0.00 | 12.60 / 0.00 | 0.00 |
| wound | skilled | exposed | 10 | 0.00 | 0.00 | 0.00 | 3.50 | 0.00 | 6; 0 | 0.10 (0.00 / 0.10) | 3.40 | 16.31 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | slow | compact | 10 | 2.10 | 0.90 | 0.30 | 10.30 | 0.10 | 2; 3 | 0.60 (0.40 / 0.00) | 4.50 | 14.93 | 10 | 0.00 | 0.00 / 0.00 | 1.30 / 0.00 | 1.90 |
| wound | slow | sprawling | 10 | 0.80 | 0.10 | 0.00 | 9.70 | 0.00 | 4; 0 | 0.50 (0.40 / 0.10) | 4.90 | 18.18 | 10 | 0.10 | 0.10 / 0.10 | 0.00 / 0.00 | 0.10 |
| wound | slow | exposed | 10 | 0.80 | 0.00 | 0.00 | 7.80 | 0.00 | 6; 0 | 0.00 (0.00 / 0.00) | 4.60 | 13.76 | 10 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |

## Which of round two's lines moved

Against round two's final reading above (the racks at 1.2 for both fights, on a scratch tree with gameplay's 5a2feda0) and its 0.75 reading (step 4's table):

- **First-timer, second fight**: hurts 0.70 to 1.33 (+0.63), men 0.33 to 0.90 (+0.57), nights lost 0.10 to 0.23, fired 10.67 to 10.40, nights at 0 rounds 3 to 9 of 30, followers came in 0.37 to 1.90 a night, landed by turned 0.73 to 1.93, minutes 15.0 to 17.1. Against round two's 0.75 reading it is kinder: hurts 1.93 to 1.33, men 1.30 to 0.90, nights lost 0.33 to 0.23, at 0 rounds 12 to 9 nights; I read the difference as main itself (gameplay's round nineteen as it reached main, with 4e8026c4: a relay beside a station no longer answers before its rack) and the three changes above, not measured apart.
- **Slow player, second fight**: hurts 1.30 to 1.23, men 0.37 to 0.33, nights lost 0.07 to 0.10, at 0 rounds 2 to 3: barely moved. It reaches the racks and uses few rounds (9.3 a night).
- **Skilled, second fight**: untouched (never hurt, 4.3 rounds a night); followers came in 2.93 to 4.20 a night, all on the one stranded night (sprawling 8, below).
- **Finisher, second fight**: hurts 5.23 to 5.77, men 3.80 to 4.33, nights lost 0.60 to 0.77, fired 27.4 to 22.0 (fewer rounds to fire), all 30 nights at 0 (was 29). Seconds from a kill to its mate's cry: median 2.9 to 3.1, the longest 457 to 22.8 (95 cries).
- **Today's fight** (its racks unchanged): first-timer hurts 2.17 to 2.00, men 1.10 to 1.10, fired 17.6 to 17.0; slow 2.97 to 2.70, men 1.30 to 1.17; skilled 7.5 to 7.8 rounds. These moved only with main.

The first-timer now stands against the owner's one or two men for a first night at 0.90 under the second fight and 1.10 under today's, and is hurt 1.33 against 2.00: the second fight, with its own racks, is no longer much kinder than today's to someone who does not finish, and it is not harsher.

## Nights lost under the second fight: dying, because stranded

`pack-fight.ts` now writes each night lost (`lost`: what killed, the rifle, the rounds left on every rack, how long the rifle had stood empty). The first-timer lost 7 nights in 30 under the second fight (0.23 a night; round two's 0.75 reading had 0.33): all 7 with the rifle empty and **no rack left with a round on it anywhere in the night**, all 7 to a follower that rose and came, after 18 to 98 s empty (98, 98, 20, 36, 48, 33, 18). So the first-timer is stranded first and dies of it; none of its nights lost came with rounds in the rifle or on a rack. The slow player's 3 came with rounds still on racks (2, 3 and 6) it had not reached: empty, not stranded. Under today's fight the first-timer lost 1 night in 30, stranded the same way (empty 373 s, no rack). The finisher lost 23, 15 of them stranded.

One night of 120 among the careful bots, and 2 of 30 for the finisher, ran to the 60-minute cap stranded (skilled sprawling 8; finisher compact 3 and 9): the rifle empty, no rack left, three jobs done, the player at a station's door; a pair rises and comes each time it steps out, and it steps back in. The bot never walks for the exit; a person would have to run for it with followers in tow, which the second fight makes the whole of the night's end. It is the stranded player's, and now the racks' (0.75): it is the case the strangers' nights will show.

Round four (below) built R167 for it; the three nights now end, and one of the three (finisher compact 9) turned out to be a bot turning on the spot with a rack still left, not a door.

## What the bots cannot say

How often a person's round meets (the bots hit 0.51 of their shots as first-timers, 0.93 as skilled), and how many turned pairs come back to a person who walks on: the first-timer's followers came in 57 times over 182 runs (0.31 a run, counting a pair each time it came), the slow player's 13 over 173 (0.08). That is the strangers' to answer (docs/design/round-6/pack-strangers.md, tools/pack-played.ts).

# Round four: R167 built, the table again (lane/pack, round nine)

R167: a following pair refused by a station's door twice running gives the player up for `WOUND.givesUpSeconds`; a bot
empty with no rack left runs for its next job or the way out; a night that does not end fails `--check`. Built at
lane/pack 49d32d50 (main a792922c merged):

- **The door.** A coming in (`Turned.phase` 'in') that finds the player inside a station is marked `shut`; when the hunt
  lets it go, a shut coming in adds one to `Turned.refused`, any other sets it back to 0. At `WOUND.refusedComings` (2)
  the pair is `quit`: it stands where it is facing you, its eyes on you (the 'look' glint), as long as a rise shows its
  warning (`TRUCE.warnBeforeAttackSeconds`, 3 s); then `gone`: it turns from you, its attention at rest so no glint is
  made, and walks back to its pack's food. `givesUpSeconds` after the door refused it, it is a follower (`keep`) again
  and rises only as any follower may (R162 (2)). A mate crying for a kill never counts a refusal. Event `packGivesUp`.
  First built so that it stood until it had been a second in your frame; at 60 s that stood the whole time at the door
  of a bot that stayed inside and rose there again the moment it followed (sprawling 9, the first-timer, to the cap), so
  it now goes after its 3 s whether seen or not (test: "goes though you stay inside and never look at it").
- **The bot.** Under the second fight, stranded (empty, no rack with a round on it): no stops to read the map, a sprint
  whenever its sprint time is whole, and every profile takes a near station's door when a pair comes (the first-timer
  otherwise learns doors only by dying, R27; the opening has taught it one). Followed and dry with a rack left, it now
  goes for the rack: on compact 9 the finisher turned each tick between the rack (while it saw a follower) and its job
  (while it did not), to the cap.
- **The check.** `tools/pack-fight.ts --check` fails a night that ends at the cap; the row carries `givesUp`, and
  `tools/pack-played.ts` counts the pairs that gave a person up.

## How long a pair gives you up

R167: set from the walk between a station and the next job or the way out, starting near 45 s. Measured two ways, at
the walking pace (`walkSecondsTo`, 3 m/s):

- From every station of the 30 door nights to its nearest job: a quarter within 14 s, half 38, three quarters 59, nine
  in ten 65; to the way out, half 125 (330 stations).
- From where a pair actually gave the bot up to its next job not yet done or the way out, whichever is nearer (37
  give-ups, the first-timer's and the finisher's 30 nights each): a quarter 35 s, half 62, three quarters 67, nine in
  ten 101. 45 s covers 15 of the 37, 60 s 17, 90 s 30.

The first-timer, 30 nights each, the second fight (`node tools/pack-fight.ts --fights wound --who firstTimer --check`
at each value, at ae89eb11 with the value changed; the 90 row is the same 30 nights as at 49d32d50):

| givesUpSeconds | nights lost | men | hurts | give-ups a night | followers came in (empty) |
|---|---|---|---|---|---|
| before R167 (46530ea1) | 0.23 | 0.90 | 1.33 | 0 | 1.90 |
| 45 | 0.23 | 0.90 | 1.47 | 1.13 | 3.67 |
| 60 | 0.20 | 0.90 | 1.40 | 1.00 | 3.67 |
| 90 | 0.17 | 0.87 | 1.27 | 0.87 | 3.00 |

So 90 s: it covers nine walks in ten of the ones that mattered, and it is the best of the three for the first-timer.
The empty rifle does not cost nothing (hurts 1.27, over R167's one a night), so the time is not shortened. The slow
player never gave a pair cause to give up (0 give-ups in 30 nights) and is unchanged.

## The table at 49d32d50

Five bots by two fights by 30 nights (the three test parks by seeds 1 to 10), `node tools/pack-fight.ts --fights <fight>
--who <bot> --parks <park> --check` on dinopark-w4, then `node tools/pack-table.ts`. `--check` passed on all 300
nights: every night ended. Today's fight is unchanged from round three to the hundredth (its rows are the same nights).

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | finisher | all | 30 | 2.00 | 1.10 | 0.03 | 16.97 | 0.43 | 0; 18 | 9.03 (0.53 / 0.00) | 0.00 | 15.44 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | all | 30 | 2.00 | 1.10 | 0.03 | 16.97 | 0.43 | 0; 18 | 9.03 (0.53 / 0.00) | 0.00 | 15.44 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | holder | all | 30 | 2.00 | 1.10 | 0.03 | 16.97 | 0.43 | 0; 18 | 9.03 (0.53 / 0.00) | 0.00 | 15.44 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 7.80 | 0.00 | 4; 0 | 7.50 (0.00 / 0.00) | 0.00 | 13.93 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 2.70 | 1.17 | 0.00 | 15.50 | 0.37 | 0; 18 | 8.77 (0.33 / 0.00) | 0.00 | 14.71 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | finisher | all | 30 | 5.57 | 4.20 | 0.80 | 21.93 | 0.43 | 0; 30 | 5.70 (0.17 / 5.53) | 6.97 | 21.51 | 30 | 3.20 | 2.37 / 1.07 | 3.37 / 0.00 | 6.60 |
| wound | firstTimer | all | 30 | 1.27 | 0.87 | 0.17 | 10.17 | 0.10 | 3; 9 | 0.13 (0.07 / 0.07) | 5.13 | 16.62 | 30 | 0.07 | 0.03 / 0.07 | 3.00 / 0.00 | 1.60 |
| wound | holder | all | 30 | 1.27 | 0.87 | 0.17 | 10.17 | 0.10 | 3; 9 | 0.13 (0.07 / 0.07) | 5.13 | 16.62 | 30 | 0.07 | 0.03 / 0.07 | 3.00 / 0.00 | 1.60 |
| wound | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 4.33 | 0.00 | 5; 1 | 0.20 (0.00 / 0.20) | 3.83 | 16.27 | 30 | 0.17 | 0.17 / 0.00 | 0.20 / 0.00 | 0.00 |
| wound | slow | all | 30 | 1.23 | 0.33 | 0.10 | 9.17 | 0.00 | 4; 3 | 0.33 (0.23 / 0.03) | 4.70 | 15.53 | 30 | 0.03 | 0.03 / 0.03 | 0.47 / 0.00 | 0.73 |

Before and after R167, the second fight (before: lane/pack 46530ea1, round three's main, the same 30 nights a bot):

- **First-timer**: nights lost 0.23 to 0.17 (7 to 5), men 0.90 to 0.87, hurts 1.33 to 1.27; followers came in on the
  empty rifle 1.90 to 3.00 a night (a pair turned away at a door comes again later), pairs gave it up 0.87 a night on 6 nights of 30.
  Against today's fight (nights lost 0.03, men 1.10, hurts 2.00), R167's "near today's fight, under 0.10" is **not
  met**: 0.17.
- **Slow**: nights lost 0.10 and 0.10, men 0.33 and 0.33, hurts 1.23 and 1.23: untouched.
- **Skilled**: never hurt either way; its one never-ending night (sprawling 8) now ends in 16.8 minutes, with 3
  give-ups.
- **Finisher**: nights lost 0.77 to 0.80, men 4.33 to 4.20, hurts 5.77 to 5.57; its two nights at the cap end.
- **Nights that never end**: 3 of 150 before (skilled sprawling 8, finisher compact 3 and 9), none after, under either fight.

## Why the first-timer still loses five nights

All five are stranded (empty, no rack left anywhere) and end with a follower coming in the open, not at a door. Two
(compact 5, exposed 1) never reach a door: the bot is caught 95 and 34 s after it ran dry, and no pair gave it up. The
other three (compact 7, sprawling 1 and 9) are the door working and then not being enough: 4, 7 and 6 give-ups, the
rifle empty for 220, 259 and 270 s, and then several pairs (sprawling 9: six pairs turned by the first-timer's own
wounds, each pair a witness) all come back as followers within seconds of each other, catch it between stations and
rise together. The door buys minutes; a player who has turned six pairs and has no round left anywhere has no way to
the end that R167 provides. Under today's fight the same player loses 1 night in 30. What is left to rule, for the
coordinator: the many turned pairs (R162's witnesses: every pair awake within 48 m turns on a wound), or the racks.
R167 adds no round anywhere and this round moved none.


# Round five: R169, on gameplay's walk-sized racks (lane/pack, round ten)

## Step 1: the table again on the walk-sized racks

Measured at lane/pack 9ee47441: main e860cd85 with gameplay's ac694906 merged (the racks sized by the fights the walk
meets, `BAND_05.metresPerFight` 300, `roundsPerFight` 1.7, `woundRoundsPerFight` 1.06), and the rules of round four
unchanged. Five bots by two fights by 30 nights (the three test parks by seeds 1 to 10), `node tools/pack-fight.ts
--fights <fight> --who <bot> --parks <park> --check` on dinopark-w4, then `node tools/pack-table.ts`. `--check` passed on
all 300 nights. The rows now also carry, for each death, the pairs walking with the player then (turned, not given up)
and how many of those it could have seen turn (`seenTurning` at the shot: inside the frame's half of
`NIGHT_PRINT.fovDegrees`, within `NIGHT_PRINT.far`, nothing between; the pair the round met always counts as seen).

The racks at the door are smaller than round four's: `node tools/pack-racks.ts` gives, today's fight against the second,
compact 11 against 5, sprawling 13 against 6, exposed 13 against 6 (round four: 18 against 9, 18 against 9, 16 against 8).

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | finisher | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | holder | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 7.70 | 0.00 | 4; 1 | 7.37 (0.00 / 0.00) | 0.00 | 13.91 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 3.20 | 1.43 | 0.13 | 16.73 | 0.60 | 0; 16 | 9.53 (0.50 / 0.00) | 0.00 | 16.57 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | finisher | all | 30 | 6.60 | 4.50 | 0.83 | 17.43 | 0.30 | 0; 30 | 4.80 (0.13 / 4.67) | 5.97 | 20.24 | 30 | 2.80 | 2.10 / 1.00 | 3.97 / 0.00 | 6.17 |
| wound | firstTimer | all | 30 | 1.60 | 1.10 | 0.27 | 9.37 | 0.17 | 2; 10 | 0.03 (0.03 / 0.00) | 5.13 | 16.19 | 30 | 0.00 | 0.00 / 0.00 | 2.97 / 0.00 | 2.40 |
| wound | holder | all | 30 | 1.60 | 1.10 | 0.27 | 9.37 | 0.17 | 2; 10 | 0.03 (0.03 / 0.00) | 5.13 | 16.19 | 30 | 0.00 | 0.00 / 0.00 | 2.97 / 0.00 | 2.40 |
| wound | skilled | all | 30 | 0.40 | 0.33 | 0.07 | 4.97 | 0.00 | 5; 3 | 0.43 (0.00 / 0.40) | 4.43 | 16.74 | 30 | 0.33 | 0.30 / 0.37 | 0.33 / 0.00 | 0.70 |
| wound | slow | all | 30 | 1.40 | 0.63 | 0.17 | 8.47 | 0.00 | 3; 6 | 0.13 (0.13 / 0.00) | 5.00 | 15.86 | 30 | 0.00 | 0.00 / 0.00 | 1.70 / 0.00 | 1.47 |

At each death (the pairs with the player, and in brackets how many of them it could have seen turn):

| fight | bot | deaths | by | pairs with the player (seen turn) | most at once (mean; max) | witnesses turned (seen) |
|---|---|---|---|---|---|---|
| today | finisher | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | firstTimer | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | holder | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | skilled | 0 | - | - | 0.00; 0 | 0 (0) |
| today | slow | 4 | velociraptor 4 | 0 (0), 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| wound | finisher | 25 | velociraptor 21, follower 4 | 0 (0), 0 (0), 0 (0), 0 (0), 1 (0), 0 (0), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 0 (0), 1 (0), 1 (1), 1 (1), 0 (0), 2 (1), 1 (1), 0 (0), 0 (0), 0 (0), 1 (0), 1 (1) | 1.57; 4 | 18 (4) |
| wound | firstTimer | 8 | follower 7, velociraptor 1 | 2 (2), 6 (6), 3 (3), 6 (5), 4 (3), 3 (3), 8 (7), 5 (5) | 5.17; 10 | 24 (9) |
| wound | holder | 8 | follower 7, velociraptor 1 | 2 (2), 6 (6), 3 (3), 6 (5), 4 (3), 3 (3), 8 (7), 5 (5) | 5.17; 10 | 24 (9) |
| wound | skilled | 2 | follower 2 | 3 (3), 4 (3) | 3.90; 7 | 5 (0) |
| wound | slow | 5 | follower 5 | 2 (2), 3 (3), 6 (6), 2 (2), 8 (7) | 5.40; 9 | 24 (7) |

What moved from round four (the same bots, parks and seeds; round four at 49d32d50):

- **First-timer, second fight**: nights lost 0.17 to **0.27** (5 to 8), men 0.87 to 1.10, hurts 1.27 to 1.60. Not
  under 0.10: step 2 is needed.
- **First-timer, today's fight**: nights lost 0.03 to 0.10 (1 to 3), men 1.10 to 1.47, hurts 2.00 to 2.40. The walk-sized
  racks make today's fight harder too; R167's "near today's fight" now means near 0.10.
- **Slow, second fight**: 0.10 to 0.17. **Skilled, second fight**: hurt for the first time (0.40 a night, 2 nights lost of
  30). **Finisher**: 0.80 to 0.83.
- **Who walks with the player when it dies** (first-timer): 2 to 8 pairs, 37 in all over the 8 deaths, and 34 of those 37 it
  could have seen turn. The many followers are not, on these racks, the witnesses R169 names: they are the pairs the
  first-timer wounded itself (5.13 wounds a night), each of which follows. Of the 24 witnesses that turned over the 30
  nights, 9 could have been seen turning.

`woundRoundsPerFight` stays at gameplay's 1.06 (R164's 0.75 moved by gameplay's 1.7 / 1.2): R169 (3) moves the racks only
after step 2 has been tried, so step 1 sets no new number.


## Step 2: the followers shrink (R169 (2))

Built (lane/pack 12b3ffae, 6ff0028f, 08db458e; tests in src/core/breach/animals/pack.test.ts):

- **A witness turns only where it could be seen turning** (`WOUND.witnessesTurn` 'seen'): a pair awake within
  `witnessMetres` turns with the pair the round met only if one of its animals is inside the frame's half of
  `NIGHT_PRINT.fovDegrees`, within `NIGHT_PRINT.far` (34 m: nothing shows beyond the fog) and in line of sight, at the
  shot (`seenTurning` in pack.ts). Undo: 'all'.
- **No more than `WOUND.followersMost` pairs walk with you at once.** Over it, the farthest pair that is keeping its
  distance goes home as a pair that gives you up goes: it stands facing you 3 s, turns, its eyes out, and walks to its
  food (Actor.turned 'quit', then 'gone', with no `until`). A pair rising or coming in is not called off, nor a mate
  crying for a kill. Undo: Infinity.
- **Where a pair sent home ends up was measured both ways.** First built as a pair of the night again once at its
  food, under the hunt's rules: it hunted the player afresh, and the cap cost nights instead of saving them (seeds 1 to
  10, below: 0.37 at a cap of 3 against 0.27 with none; deaths by an unturned raptor 1 to 4). So it stays `gone` at its
  food, out of the fight, until a round turns it again (6ff0028f).
- With it, actors' ask of 20:35Z: a pair going home stands `WOUND.goneTurnSeconds` (0.9 s) while the view turns it, then
  walks at `PLAYER.walk` (3 m/s), so it is seen leave rather than vanish (82918d7c).

The first-timer under the second fight, `node tools/pack-fight.ts --fights wound --who firstTimer --parks <park> --seeds
<1-10|11-20> --check` on dinopark-w4 at scratch commits off the branch, one data line changed each
(`.audit/p5/bin/variant3.sh`). Before the change: 0.27 a night on seeds 1 to 10 (step 1).

The sent-home pair a pair of the night again (scratch commits off 12b3ffae, seeds 1 to 10):

| witnesses turn | followersMost | woundRoundsPerFight | nights | nights lost (deaths) | by a follower / other | men | hurts | fired | rifle empty, s | followers came in | sent home or gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|
| seen | Infinity | 1.06 | 30 | 0.27 (8) | 7 / 1 | 1.17 | 1.63 | 9.2 | 34 | 4.70 | 0.30 |
| all | 3 | 1.06 | 30 | 0.43 (13) | 8 / 5 | 1.83 | 2.57 | 10.3 | 91 | 4.83 | 2.93 |
| seen | 3 | 1.06 | 30 | 0.37 (11) | 7 / 4 | 1.53 | 2.23 | 10.1 | 99 | 4.53 | 2.60 |
| seen | 2 | 1.06 | 30 | 0.33 (10) | 5 / 5 | 1.70 | 2.33 | 10.3 | 96 | 3.60 | 3.70 |
| all | 2 | 1.06 | 30 | 0.30 (9) | 5 / 4 | 1.70 | 2.47 | 10.5 | 84 | 3.00 | 3.87 |
| seen | 4 | 1.06 | 30 | 0.30 (9) | 7 / 2 | 1.43 | 2.00 | 9.6 | 69 | 5.57 | 1.93 |

The sent-home pair gone for good (scratch commits off 6ff0028f, seeds 1 to 20):

| witnesses turn | followersMost | woundRoundsPerFight | nights | nights lost (deaths) | by a follower / other | men | hurts | fired | rifle empty, s | followers came in | sent home or gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|
| seen | Infinity | 1.06 | 60 | 0.37 (22) | 19 / 3 | 1.43 | 2.05 | 10.1 | 54 | 6.17 | 0.53 |
| all | 2 | 1.06 | 60 | 0.22 (13) | 7 / 6 | 0.92 | 1.47 | 9.3 | 51 | 2.05 | 3.35 |
| all | 1 | 1.06 | 60 | 0.13 (8) | 2 / 6 | 0.83 | 1.28 | 9.4 | 65 | 1.20 | 4.30 |
| seen | 3 | 1.06 | 60 | 0.32 (19) | 15 / 4 | 1.33 | 1.95 | 10.0 | 58 | 3.83 | 2.33 |
| seen | 2 | 1.06 | 60 | 0.28 (17) | 12 / 5 | 1.32 | 1.87 | 10.2 | 80 | 3.05 | 3.35 |
| seen | 1 | 1.06 | 60 | 0.20 (12) | 3 / 9 | 1.10 | 1.68 | 9.8 | 88 | 1.32 | 4.13 |

Each alone and both together (60 nights): the witness rule alone (seen, no cap) 0.37; the cap alone (all, 2 or 1) 0.22
or 0.13; both 0.32, 0.28 and 0.20 at 3, 2 and 1. **No setting reaches 0.10.** Two things this says:

- The witness rule does not lower the count, and with a cap it raises it a little (seen 1: 0.20, all 1: 0.13): a witness
  that turns and is sent home is a pair taken out of the night, so turning more of them helps a bot that is going to be
  stranded anyway. The rule stays for what R169 gives it, that a pair walking with you is one you saw turn; its cost in
  these numbers is inside their noise (8 against 12 deaths in 60 nights).
- The cap does most at 1: deaths by a follower fall from 19 in 60 nights with no cap to 3. What is left is the empty
  rifle itself: at a cap of 1, 9 of the 12 deaths are an unturned raptor hunting a player whose rifle had been empty for
  53 to 302 s, 9 of the 12 with no rack left anywhere.

`WOUND.followersMost` is 1, the most it does and the number a player can count.

## Step 3: the racks (R169 (3))

Step 2 cannot reach 0.10, so the racks move, by `BAND_05.woundRoundsPerFight` alone (the second fight's racks; today's
racks, the rifle's 6 at the door and its 12 unmoved). Each 0.1 is about one round more a test park
(`node tools/pack-racks.ts`: at 1.06 compact 5, sprawling 6, exposed 6; at 1.2 6, 7, 7; at 1.3 7, 8, 8; at 1.5 9, 11, 11;
at 1.7, today's own number, 11, 13, 13).

The first-timer, 60 nights (seeds 1 to 20), with R169 (2) built:

| witnesses turn | followersMost | woundRoundsPerFight | nights | nights lost (deaths) | by a follower / other | men | hurts | fired | rifle empty, s | followers came in | sent home or gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|
| seen | 3 | 1.2 | 60 | 0.23 (14) | 12 / 2 | 0.97 | 1.43 | 10.1 | 28 | 2.47 | 2.32 |
| seen | 3 | 1.4 | 60 | 0.15 (9) | 7 / 2 | 0.75 | 1.18 | 10.4 | 28 | 2.18 | 2.42 |
| seen | 3 | 1.5 | 60 | 0.13 (8) | 7 / 1 | 0.62 | 1.12 | 10.8 | 23 | 1.87 | 2.53 |
| seen | 2 | 1.2 | 60 | 0.18 (11) | 6 / 5 | 0.97 | 1.45 | 10.2 | 61 | 2.15 | 3.40 |
| seen | 2 | 1.3 | 60 | 0.22 (13) | 9 / 4 | 0.90 | 1.50 | 10.5 | 46 | 2.08 | 3.35 |
| seen | 2 | 1.4 | 60 | 0.10 (6) | 4 / 2 | 0.70 | 1.13 | 10.3 | 38 | 1.58 | 3.28 |
| seen | 2 | 1.5 | 60 | 0.13 (8) | 4 / 4 | 0.62 | 1.12 | 10.8 | 38 | 1.53 | 3.42 |
| all | 1 | 1.2 | 60 | 0.10 (6) | 2 / 4 | 0.75 | 1.25 | 9.7 | 68 | 1.18 | 4.45 |
| seen | 1 | 1.4 | 60 | 0.08 (5) | 1 / 4 | 0.58 | 1.13 | 10.3 | 46 | 0.83 | 4.23 |
| seen | 1 | 1.5 | 60 | 0.05 (3) | 1 / 2 | 0.50 | 0.97 | 10.6 | 51 | 0.78 | 4.32 |

The two nearest, 120 nights (seeds 1 to 40):

| witnesses turn | followersMost | woundRoundsPerFight | nights | nights lost (deaths) | by a follower / other | men | hurts | fired | rifle empty, s | followers came in | sent home or gave up |
|---|---|---|---|---|---|---|---|---|---|---|---|
| seen | 1 | 1.2 | 120 | 0.11 (13) | 4 / 9 | 0.91 | 1.38 | 10.3 | 97 | 1.48 | 4.53 |
| seen | 1 | 1.3 | 120 | 0.06 (7) | 1 / 6 | 0.71 | 1.10 | 10.6 | 56 | 0.88 | 4.55 |

**`woundRoundsPerFight` is 1.3** (f0414ba6): the smallest move under 0.10 (0.06 over 120 nights; 1.2 gives 0.11). Two
rounds more a test park, against the 0.24 gameplay's walk-sized racks took from it (round four's racks held 9, 9, 8).

What it does not meet: **men lost is under one** (0.71 over 120 nights at 1.3), and no setting measured that has nights
lost at 0.10 or under keeps men at one (the best, all/1 at 1.2: 0.75). Men lost falls with nights lost as the racks grow,
at every cap. Hurts stay over one a night (1.10). Under today's fight on the same 60 nights the first-timer loses 0.12
nights, 1.62 men, 2.50 hurts: the second fight is now kinder to the player and to the men than today's.

## The table at f0414ba6

Five bots by two fights by 30 nights (seeds 1 to 10), as step 1's. `--check` passed on all 300. Today's fight's 150
rows are byte for byte the same as step 1's (9ee47441): nothing in this round moves today's fight.

| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | finisher | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | firstTimer | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | holder | all | 30 | 2.40 | 1.47 | 0.10 | 16.30 | 0.57 | 0; 21 | 9.63 (0.40 / 0.00) | 0.00 | 16.67 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 7.70 | 0.00 | 4; 1 | 7.37 (0.00 / 0.00) | 0.00 | 13.91 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| today | slow | all | 30 | 3.20 | 1.43 | 0.13 | 16.73 | 0.60 | 0; 16 | 9.53 (0.50 / 0.00) | 0.00 | 16.57 | 30 | 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | finisher | all | 30 | 6.07 | 4.33 | 0.77 | 20.70 | 0.37 | 0; 30 | 5.57 (0.23 / 5.33) | 6.80 | 21.19 | 30 | 3.30 | 2.60 / 1.67 | 2.17 / 0.00 | 5.33 |
| wound | firstTimer | all | 30 | 0.90 | 0.47 | 0.07 | 10.23 | 0.10 | 2; 9 | 0.13 (0.10 / 0.03) | 5.47 | 16.70 | 30 | 0.03 | 0.03 / 0.00 | 0.40 / 0.00 | 0.53 |
| wound | holder | all | 30 | 0.90 | 0.47 | 0.07 | 10.23 | 0.10 | 2; 9 | 0.13 (0.10 / 0.03) | 5.47 | 16.70 | 30 | 0.03 | 0.03 / 0.00 | 0.40 / 0.00 | 0.53 |
| wound | skilled | all | 30 | 0.00 | 0.00 | 0.00 | 4.10 | 0.00 | 5; 0 | 0.17 (0.00 / 0.17) | 3.83 | 15.47 | 30 | 0.13 | 0.07 / 0.00 | 0.00 / 0.00 | 0.00 |
| wound | slow | all | 30 | 1.67 | 0.60 | 0.07 | 9.67 | 0.17 | 2; 7 | 0.23 (0.20 / 0.03) | 5.23 | 16.49 | 30 | 0.00 | 0.00 / 0.00 | 0.40 / 0.00 | 0.73 |

At each death:

| fight | bot | deaths | by | pairs with the player (seen turn) | most at once (mean; max) | witnesses turned (seen) |
|---|---|---|---|---|---|---|
| today | finisher | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | firstTimer | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | holder | 3 | velociraptor 3 | 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| today | skilled | 0 | - | - | 0.00; 0 | 0 (0) |
| today | slow | 4 | velociraptor 4 | 0 (0), 0 (0), 0 (0), 0 (0) | 0.00; 0 | 0 (0) |
| wound | finisher | 23 | velociraptor 18, follower 4, dilophosaurus 1 | 0 (0), 0 (0), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 0 (0), 0 (0), 1 (1), 0 (0), 1 (1), 0 (0), 0 (0), 1 (1), 0 (0), 0 (0), 0 (0), 1 (1) | 1.40; 2 | 9 (8) |
| wound | firstTimer | 2 | velociraptor 2 | 0 (0), 0 (0) | 1.33; 2 | 7 (5) |
| wound | holder | 2 | velociraptor 2 | 0 (0), 0 (0) | 1.33; 2 | 7 (5) |
| wound | skilled | 0 | - | - | 1.17; 2 | 1 (0) |
| wound | slow | 2 | follower 1, velociraptor 1 | 1 (1), 1 (1) | 1.20; 2 | 4 (4) |

From step 1 to here, the second fight:

- **First-timer**: nights lost 0.27 to 0.07 (8 to 2; over 120 nights 0.06), men 1.10 to 0.47 (0.71 over 120), hurts 1.60
  to 0.90 (1.10 over 120), followers came in on the empty rifle 2.97 to 0.40 a night. Both deaths are an unturned raptor,
  with nobody walking with the player.
- **Skilled**: hurt 0.40 to 0.00 a night, nights lost 0.07 to 0. What the racks cost the skilled player's tension:
  under today's fight it is never hurt either, and fires 7.7 rounds against the second fight's 4.1; it never stood at
  0 rounds in 30 nights here (three nights of 30 in step 1). The two rounds more a park reach a player who needs them; the
  skilled player's night was already not about the racks.
- **Slow**: 0.17 to 0.07; men 0.63 to 0.60; hurts 1.40 to 1.67.
- **Finisher**: 0.83 to 0.77, men 4.50 to 4.33, hurts 6.60 to 6.07. The bot that kills what it wounds still loses three
  nights in four: R162's "a kill is what costs" stands, and the gap between restraint and finishing is wider than before
  (first-timer 0.07 against finisher 0.77; step 1: 0.27 against 0.83).
- Most pairs walking with the player at once: 5.17 (max 10) to 1.33 (max 2: a pair that has just turned runs its 3 s
  before the cap sends the farthest keeping home).
