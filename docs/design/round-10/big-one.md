# The big one, met again (R219, R220, R221)

For: the owner, who can choose what this costs; and whoever changes the night's animals next. Written by the
coordinating session's big-one lane, 2026-12-22. The rulings are R219 to R221 in
[`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md). They are the session's, not the owner's, and they are
reversible.

## In short

- Three agent playtesters saw a great animal kill in the night's first minute, feared it all night and never met it again:
  "It never came. I waited for it all night." "After the last box nothing hunts me."
- The cause on compact: the tyrannosaur stood in the middle of its pen all night, 300 to 580 m from every sensor, and a
  horn reached it only within 200 m. The cause on the other two test parks: they had no such animal at all. More than half
  of the parks the scripted builders make have none.
- Now, on the map's night, the animal of the opening walks off as control comes back, is about all night out of sight,
  answers each sensor with its call, crosses the way ahead between the sensors, and after the last sensor hunts the walk to
  the gate. On a park with no tyrannosaur out it is a triceratops, in the opening too.
- **What it buys:** on 30 scripted first-timers' nights it was heard in every one between the opening and the second
  sensor, again between the second sensor and the last, and again after the last; it stood in view on 29, 26 and 28 of
  them. Before, it was heard and seen on none.
- **What it costs:** those nights take 69 blows in place of 56 and lose 12 men in place of 8, never more than three in a night.
  Nobody dies, and all 30 end, in 16.0 minutes on average in place of 15.4. All 13 of its own blows fall on the last walk, each with its
  growl first. The skilled scripted player is bitten by it on 7 nights of 30 and turns it with three rounds on 19.
- **To turn it off:** `BIG_ONE_NIGHT.on` to false in `src/core/data/animals.ts`. Today's night (the plain address) has it off.

## What a player meets

1. **Control comes back** (night second 20). The animal that looked up from its kill walks off, its back to them, 30 m out,
   and goes black in the fog. Its feet are heard for about ten seconds, getting fainter.
2. **The first sensor.** Its call, far off, from its side.
3. **Each sensor after it but the last.** Its call again, nearer. Then on the way to the next sensor its feet, and a shape as
   tall as the lamps crosses the way 25 to 40 m ahead and goes on. It is not hunting: it sees a player only within 14 m (7
   crouched), and turns aside from one who stands where it is about to walk.
4. **The last sensor.** Its call, from between the player and the gate. It goes to stand on the way out, 50 to 120 m
   ahead, never nearer the gate than 40 m. Then it comes down the way, its feet heard from 60 m, to near where it last heard
   the player: a step taken upright, a shot, that horn. It looks round for six seconds, and begins again, five times at
   most. One who creeps by it is not followed.
5. **It sees them** (as every hunter does: 18 m in the dark, 9 crouched, 36 in a lamp's pool of light or at a run). It stops,
   turns, and roars for two and a half seconds. Then it runs, faster than a walk and slower than a sprint, and growls before
   it bites.

What a player can do: wait in the dark off the way while it goes past; go round; step into a lit station, where it cannot come
and is heard breathing outside, and leave when its feet go; get behind something, or away from it into the dark, for three
seconds, and it has lost them; put three rounds in it, which turn it home; or run. Through the gate the night is
over with it behind them or not. One bite, or one man, is all it takes in a walk: then it goes home.

## What was wrong

- **It never stirred.** `BIG_ONE.hearMetres` is 200, and it hears from the second sensor on. On compact its pen's middle is
  at (564, 252) and the sensors stand at (355, 28), (172, 220) and (4, 412).
- **No siren on the map's night.** The task's text said the last sensor sends it to the old shelter's door. It does not: the
  shelter's door never opens on this night (R178), so the rules' `lastSocket` never comes, and the last horn was a horn like
  any other. (`sirenWakes`, the pairs by the way home, never runs on this night either. It was left so.)
- **It could not be seen coming.** On both nights the view drew the big one going home, resting and charging, and not while it
  came to a horn or searched there. Its feet were silent then too. In 2 of 30 first-timers' plain
  nights its blow landed with nothing before it but its call and its growl.
- **`large` meant two things.** The band chose "the strongest large animal out" from `FB_SPECIES.large`, which marks the
  investors' large predators: the tyrannosaur alone. So a park with none out had no big one, though a triceratops was loose on
  each. The design (05 section 5) had a triceratops as the big one of all three reference parks.
- **Every board in the night read "Tyrannosaurus".** The view stood each exhibit's sign with no species, and the art
  prints its default. The two players who feared the torn "Tyrannosaurus" fence on sprawling and exposed stood at other animals' pens.
- The opening on sprawling and exposed was not a tyrannosaur: a velociraptor over a compy (the park's headline).
- **The dead called.** A pair shot at warns for three seconds and then turns on you, and turning is its call (R81). A pair
  killed within those seconds turned all the same, and called from where it lay. The dead also held the player's gun up for
  half a minute ("The rifle stayed up from 392 to about 425 though I saw and heard nothing").

## How often a park has one

`node tools/big-one-parks.ts --seeds=1-60`: each scripted builder's park at the game's own cut, seeds 1 to 60.

| Builder | parks | with a tyrannosaur | the big one before | the largest animal out |
|---|---|---|---|---|
| follower | 60 | 44 | tyrannosaur 44, none 16 | tyrannosaur 44, triceratops 16 |
| optimiser | 60 | 40 | tyrannosaur 40, none 20 | tyrannosaur 40, triceratops 20 |
| careful | 60 | 16, all behind a moat, which holds them all night | none 60 | triceratops 60 |

So 96 of 180 nights had no big one, and every one of those 96 parks has a triceratops loose. That is why it is the big one
there: it is the park's own, it is the largest out, it charges (a stegosaurus only swings its tail), the opening's
scene was already drawn for it, and 05 meant it. Its charge is held to the tyrannosaur's 5 m/s on this night (its own is 8, faster
than a sprint).

## Measured

`node tools/play/bigOne.ts` plays a night with a scripted player, hears it through the game's own sound engine and sees it as
the native tool does. Before is the same tool on main's rules.

Three parks (compact, sprawling, exposed), seeds 1 to 10, the scripted first-timer. "After" is the rules at `5f3c545cd`.

| | before | after |
|---|---|---|
| nights that end | 30 of 30 | 30 of 30 |
| minutes, mean (median) | 15.4 (14.3) | 16.0 (14.8) |
| blows (the big one's) | 56 (0) | 69 (13) |
| men lost (most in a night), deaths | 8 (2), 0 | 12 (3), 0 |
| before the second sensor: heard, seen, struck | 0, 0, 0 | 30, 29, 0 |
| from the second to the last: heard, seen, charged, struck | 0, 0, 0, 0 | 30, 26, 1, 0 |
| after the last: heard, seen, charged, struck | 0, 0, 0, 0 | 30, 28, 24, 13 |
| seconds of it heard in a night, by part | 0 | 23, 38, 78 |

How its charges after the last sensor ended there: 24 at a station's door, 11 in a hurt, 2 in a man, 5 lost sight of the
player, 3 were turned. One night with the big one in reach often has more than one.

| Others | before | after |
|---|---|---|
| **skilled**, the same 30 nights | all end, 17.0 min, 1 blow, no man | all end, 16.3 min, 11 blows (7 the big one's), no man; it was turned on 19 |
| **12 built parks** (seeds 1 to 14, two with no land for the grounds), first-timer | all end, 16.1 min, 42 blows, 6 men; 6 of the 12 had no big one | all end, 17.0 min, 53 blows (8), 8 men; heard on 12 in each part, seen on 9, 11 and 12, struck on 0, 0 and 8 |
| **lost** (misreads the map), 15 nights stopped at 40 minutes | 13 end, 50 blows (0), 8 men | 11 end, 57 blows (10), 10 men |

The lost player's nights that do not end are not held by it: once it has gone he walks about the park misreading his map, as
he does without it.

**The three playtesters' own paths**, walked again at their pace (`--policy=replay:`). Before, compact's never met it and the
other two parks had none. Now it is heard for 38, 20 and 37 seconds before the second sensor and 34, 62 and 31 from it to
the last, and seen in both parts on all three. After the last sensor compact's player hears it for 42 of the 57 seconds to
the gate and is not found.

**Its growl.** `node tools/night-growls.ts --way map --check` over 18 nights: "every bite growled the full time before it,
none in a rest, no growl without its attack".


**The plain night is the same.** `tools/play/batch.ts --policy=firstTimer`, the three parks, seeds 1 to 10, on main and on this
branch: all 30 nights the same in every minute, round, blow, man and job. In two of them the last blow is now heard coming:
the big one's own feet.

## What was tried and dropped

- **It walked home from the opening, then waited in its pen.** On compact it was 400 m off when wanted, and arrived after the
  player was out. It now keeps 95 to 125 m from the player, and with one sensor left waits on the walk from it to the gate.
- **Its first place chosen as the nearest one 125 m off.** That was straight ahead on the player's own way, and it walked in
  front of them for a minute. Until the first sensor it now keeps off the side of the first ring.
- **Crossing wherever the ground was open.** The player came round a corner 28 m from it, and it struck 13 of 30 first-timers
  between the sensors. It now crosses only where it can be seen from 42 m down the way, and turns aside from a player who
  walks into its line: 1 of 30.
- **Charging at first sight.** A player walking toward it had 2.3 seconds from being seen to being bitten. That is a test of
  reactions, which the night must not be. It now roars for 2.5 seconds first. Struck on the last walk: 22 of 30, now 13.
- **Being told where the player is, each time it came.** Played on the real screen: crouched in the dark, it went by 19 m off,
  looked round, and then came straight to where the player had crept on to. It now goes by what it last heard (a step taken
  upright, a shot, the last horn) or saw.
- **The night's own idea of light.** Every hunter counts a player as lit anywhere in the 24 m cell of a walk lamp, burning or
  not. Crouched on black grass, the player was seen from 36 m. The big one goes by the lamps the picture shows burning,
  within 12 m. The packs still use the old rule (see Not done).
- **Resting where it was turned, or where it bit.** It stood over the player for a minute, doing nothing. It now goes off at once.
- **Planning the next crossing from beside the player.** On the skilled player's sprawling night, seed 3, it paced in front of a
  refuge for 37 minutes, and the player inside waited for it to go. It now gets 60 m off first.

## The last walk on the real screen

Compact, from the last sensor to the gate, in step mode (`tools/look/big-one-states.ts`, the packs left out so that only the big one
is played). Seconds from the last sensor:

| | heard | seen |
|---|---|---|
| 0 | the clunk, a huge deep call from the left, a heavy door far off | |
| 2 | nothing | turned to the gate: the tyrannosaur in the fog on the way, 65 m |
| 3 to 5 | its feet, coming nearer | it stops under a palm, 40 m off, and faces up the way |
| 9 to 22 | its feet, louder and louder, then to the right | it comes down the way, and goes by 19 m off; the player is crouched in the dark grass |
| 23 to 28 | a low breath, now and then, 16 m to the right | the end of its tail |
| 29 to 40 | its feet going back up the way | it stands ahead again |
| 43 to 55 | its feet coming | it goes down the other bank of the water |
| 65 to 75 | upright now, its feet turn and follow, 30 m behind | |
| 77 | its roar, and a growl held | |
| 81 | its feet behind, faster | TOWN GATE, open |
| 87 | its feet 17 m behind | the card |

Walking on upright as it stood 18 m off, instead of creeping, had it roar and run at once; turned round on it, three
pistol rounds sent it off.

## Not done

- **A hidden player is still lit for the packs.** The light rule above holds for the big one alone. For a raptor pair a
  crouched player is in the light anywhere in a cell with a walk lamp, dead or burning. It is the same bug for them, and it
  would change every night's balance.
- No person has played it. The scripted players do not hear: they walk into it, and shoot, run for a station or are bitten.
- The headline of a careful park is a tyrannosaur behind a moat. The night has always left that animal out of its pen and
  nowhere else. It is still so.
- The full opening from the cut (`attack=1`) still has the headline's claw through the dome. On a park whose headline is a
  raptor and whose big one is a triceratops those are two animals. The test door's `attack=door` starts after it.
