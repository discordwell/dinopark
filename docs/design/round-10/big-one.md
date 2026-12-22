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
- **What it buys:** @@BUYS@@
- **What it costs:** @@COSTS@@
- **To turn it off:** `BIG_ONE_NIGHT.on` to false in `src/core/data/animals.ts`. Today's night (the plain address) has it off.

## What a player meets

1. **Control comes back** (night second 20). The animal that looked up from its kill walks off, its back to them, 30 m out,
   and goes black in the fog. Its feet are heard for about ten seconds, getting fainter.
2. **The first sensor.** Its call, far off, from its side.
3. **Each sensor after it but the last.** Its call again, nearer. Then on the way to the next sensor its feet, and a shape as
   tall as the lamps crosses the way 25 to 40 m ahead and goes on. It is not hunting: it sees a player only within 14 m (7
   crouched), and turns aside from one who stands where it is about to walk.
4. **The last sensor.** Its call, from between the player and the gate. It goes to stand on the way out, 50 to 120 m
   ahead, never nearer the gate than 40 m. Then it comes down the way, its feet heard from 60 m, to near where the player was.
   It looks round for six seconds, and begins again from where the player is then, five times at most.
5. **It sees them** (as every hunter does: 18 m in the dark, 9 crouched, 36 in a lamp's light or at a run). It stops,
   turns, and roars for two and a half seconds. Then it runs, faster than a walk and slower than a sprint, and growls before
   it bites.

What a player can do: wait in the dark off the way while it goes past; go round; step into a lit station, where it cannot come
and is heard breathing outside, and leave when its feet go; get behind something, or away from it into the dark, for three
seconds, and it has lost them; put three rounds in it, which turn it home for good; or run. Through the gate the night is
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

@@TABLES@@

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
  reactions, which the night must not be. It now roars for 2.5 seconds first.

## Not done

- No person has played it. The scripted players do not hear: they walk into it, and shoot, run for a station or are bitten.
- The headline of a careful park is a tyrannosaur behind a moat. The night has always left that animal out of its pen and
  nowhere else. It is still so.
- The full opening from the cut (`attack=1`) still has the headline's claw through the dome. On a park whose headline is a
  raptor and whose big one is a triceratops those are two animals. The test door's `attack=door` starts after it.
