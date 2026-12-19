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

Per park: `node tools/pack-table.ts` over the same rows (lane/pack .audit/p2/rowsE). Two finisher nights (compact 9, sprawling 10) and one skilled night (sprawling 4) ran to the 60-minute cap: each player stood empty at a station door with no rack left, and a follower rose and came about every 40 s without landing. Seconds from a kill to its mate's cry: finisher median 2.9 (116 cries, the longest 457 s, a mate that never had the player in view); first-timer 25.5 (2 cries).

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
