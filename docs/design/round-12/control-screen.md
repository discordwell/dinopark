# The control screen: a small escape, and the turn of the chair

**The fight described here is gone since 2026-12-27 (home/contain): [round-15/small-break.md](../round-15/small-break.md). The turn of the chair, the call and the look of the glass stand.**

Made behind `?desk=2` (`home/control-screen`, 2026-12-22; rulings R248, R249, R250). Since `home/one-day` it is where the
running zoo's small escapes are played, and nothing else opens it: `/?day=run`, or `/?day=run&park=compact&escape=hunter` for
one kind after another (`first`, `hunter`, `runner`, `pair`, `rain`, `large`, `two`; also `sprawling`, `exposed`). The response
screen's prototype it replaced is gone. When an escape comes and what it leaves in the zoo:
[round-13/one-day.md](../round-13/one-day.md).

The owner: "a (small) RTS-like for dealing with smaller breakouts where your character has to switch their focus from the
builder screen to the control screen and back; this acts as foreshadowning."

## One escape, start to end

| Seconds | On the screen |
|---|---|
| 0 to 2 | The siren. The builder's picture tears and shrinks into a monitor on a side desk. The view goes round to the right past a mug, a steel door ajar on a lit passage and a jacket on its hook, to a console with a second screen, and into it |
| 2 | The park as pale lines on black, from the builder's own angle, the player's names on the pens. Rings close on the animal that is out. In the corner a camera's picture of it |
| to 60 or 120 | A unit's card (or the unit itself) is dragged to a place or onto the animal. Before it is let go the screen shows the road it will take, where its people will take cover, how far they shoot and how far their engine will be heard |
| the end | When every animal is home, asleep on the cart, dead or gone it ends by itself: each animal and what became of it, who was hurt, the money |
| and 2 | The chair turns back the same way. The money is gone, the pen stands broken until its keepers mend it, and in a lost animal's place stands a new one under another name |

By the scripts below a handled escape lasts half a minute to two minutes (the quiet first and the runner are the short
ones), one left alone up to three. Nothing in it pauses. The picture is one frame of ground that steps out to a wider one
when an animal comes to its edge; it is never moved by hand.

## The one idea

**An animal goes to the last thing it saw or heard, never to what the player knows.** So the player's tools are sound,
sight and where people stand:

- A truck's engine is heard 105 m off, and 85 m off while it stands. What hunts comes to it; what grazes runs from it.
  Every sound is a ring that opens to where it is heard, and the animal it reaches turns its head.
- Men on foot make no sound. Under trees or against a wall they are not seen until they shoot, and they shoot far better
  at what has not seen them (6 in 10 at a running animal against 1 in 7).
- People who see a hunter run and scream, and are heard. People sent out in time walk, and are not.
- An animal nobody and no camera sees is a dashed ring about where it last was, opening as time passes; now and then it
  is heard and the ring starts again there.

Stun is slow and kind: a dart takes four seconds, the animal runs meanwhile, and the keepers must fetch it before it
wakes. Lethal reaches twice as far and is over at once, is heard by everything, and costs a third of the animal's price
and its name. It never kills a large animal: hurt, that one makes for its pen through whoever is in the way.

## What each kind asks

| Kind | The animal | The question | The poor answer |
|---|---|---|---|
| first | A plant-eater on the path, people pressing round it | How do you come near something quiet? | A truck: it runs through the people |
| hunter | One raptor or dilophosaurus | Do you chase it, or wait where it will come? | Chasing: it leaves the men behind and comes round to the crowd |
| runner | A gallimimus making for the gate | Where will it be? | Behind it: that only sends it on |
| pair | Two hunters | Which one are you being shown? | Everybody at the one that stands in the open |
| rain | A hunter; the helicopter grounded, sight and hearing at 0.6 | What can you still know? | Waiting to see it |
| large | The tyrannosaurus | How do you move what you cannot stop? | Standing in front of it |
| two | A hunter, and a quiet one far off | Who first? | Both at once, half each |

They are met in that order, each kind once before any comes twice, as far as the park has the animals
(`src/core/control/cases.ts`). The first shows once, by a ghost of the keepers sliding from their card to the animal, how
a unit is sent; it stops at the first order. With it, and only until that first order, each unit calls over its card what
it is for and what a click does (`CREW_CALLS`; added 2026-12-23: two players found the click by trying, one of them asked
what the keepers were for, and neither knew whether the number beside the lying figure was hurt or dead: it says *hurt*).
A click counts from the moment the glass comes up in the chair's turn; one that was on its way as the siren began does nothing in
the park, and is heard as a dull one (`src/game/running/dullClicks.ts`).

## What it teaches for the night, and never says

It goes to what it last heard. What stands between hides you. Running is heard and walking is not. A pair shows you one of
them. It looks before it comes. A large one is led or let past, not stopped. The rain that hides them from you hides you
from them. And, since it is the player's own park from the angle of the map they will hold: which trees, walls, gates and
bridges are where.

The screen itself is the wide display on the command center's wall at the cut; the jacket's red cuffs are the ones on the
player's hands.

## Measured

`node tools/play/control.ts --seeds=3 --parks=late` (18 plays a row, 6 for the large one) and `--seeds=1 --best` (6 and 2):
guests hurt, $M, and the median seconds, on the three test parks. The last column is a ceiling, not a player: at eight
moments of the escape it tries every order worth giving to the end and keeps the cheapest.

| Kind | Nobody at the desk | A first-timer | A good one | The best hand |
|---|---|---|---|---|
| first | 5.9, 4.5 | 1.9, 1.9, 40 s | 1.2, 0.9, 35 s | 0, 0.1, 35 s |
| hunter | 9.8, 7.1 | 0.9, 1.4, 45 s | 1.1, 1.6, 79 s | 0.2, 0.2, 63 s |
| runner (animals lost) | 14 of 18, 2.2 | 10 of 18, 2.1, 27 s | none, 0.3, 58 s | none, 0.05, 24 s |
| pair | 19.6, 14.1 | 2.5, 2.6, 66 s | 2.7, 2.8, 101 s | 0, 0.3, 64 s |
| rain | 10.0, 7.2 | 2.8, 2.4, 53 s | 1.1, 1.3, 63 s | 0, 0.2, 34 s |
| large | 7.8, 6.0 | 0 and 5.5 men, 2.9, 43 s | 1.7 and 2.2 men, 2.5, 106 s | 0 and 0 men, 0.3, 50 s |
| two | 11.6, 9.7 | 1.6, 2.7, 106 s | 1.9, 2.5, 84 s | 0.2, 0.4, 52 s |

In a new zoo (two seeds, two and three rounds in; 15 to 30 plays a row, 6 for the pair):

| Kind | Nobody | A first-timer | A good one |
|---|---|---|---|
| first | 6.3, 4.9 | 0.5, 0.6 | 0.2, 0.2 |
| hunter | 10.0, 7.3 | 1.0, 1.0 | 1.7, 1.7 |
| runner (animals lost) | 30 of 30, 2.9 | 15 of 30, 1.6 | none of 30, 0.2 |
| pair | 18.8, 13.5 | 2.3, 2.1 | 3.7, 3.3 |
| rain | 9.9, 7.2 | 2.1, 1.9 | 2.8, 2.4 |
| two | 12.8, 9.8 | 3.6, 3.4 | 1.6, 1.8 |

What this shows, and what it does not:

- **Somebody at the desk matters.** Left alone an escape costs 1.1 times (the runner) to 5.5 times (the pair) what the
  first-timer's does on the test parks and 1.8 to 7.6 times in a new zoo. Where guests are hurt it hurts 3 to 13 times as
  many. The tyrannosaurus is the exception: the first-timer's men are hurt in the guests' place.
- **There is room to be better.** The best hand's bill is a sixth to a fortieth of the first-timer's. It sees what will
  come, on 6 plays a kind (2 for the large one), so it says how much there is to win and not that a person can.
- **It does not show that waiting beats chasing a hunter.** The good script waits where the animal will come, and does no
  better than sending everything straight at it: about the same on the test parks, worse in a new zoo, for the hunter and
  the pair, and mixed in rain. Several changes to the rules were tried for this and none parted the two; the last two were
  kept (a hunter runs from a truck coming straight at it, and hears men who run) because they read right, not because
  they helped. The script plans once and does not watch, so the fault may be its own. Until a better script or people say
  otherwise, the hunter's "poor answer" in the table above is the intent and not a finding.

Speed is not settled. On a rented machine with no graphics card, shared with other jobs, one run gave the control screen
3 to 8 frames a second and the builder 1 to 1.5; a second gave the control screen 0.9 to 2.2, the builder 0.4 to 1.0
before it and 2.0 to 3.0 after. Nobody has looked on a machine with a graphics card.

## Played by hand

Ten escapes from the siren to the bill, by the hand that wrote the rules, in step mode (time stands between looks, so
nothing here says whether a person keeps up):

| Kind | Park | Guests, men hurt | $M |
|---|---|---|---|
| first | compact (twice, the second on the last build) | 0 | 0.05 |
| first | a new zoo, from the first screen | 0 | 0.05 |
| hunter | compact (an early build) | 6 | 9.1 |
| hunter | exposed | 0 | 1.4 |
| runner | exposed | 0 | 0.6 |
| pair | sprawling | 1 | 1.4 |
| pair | exposed | 1 | 1.4 |
| rain | sprawling | 0 | 1.0 |
| large | compact | 0, and 2 men | 1.2 |
| two | exposed | 0 | 1.2 |

Rain, the runner, the pair and two at once had been met before on an earlier build and left unfinished, so those hands
knew something of what would come. What playing changed:

- Two stations' trucks could not be told apart: they carry a numeral, the same on card and map.
- Men set down thirty-seven metres from a guest being pulled down stood and watched: they step out to it now.
- Men in the middle of a wood saw nothing out of it and never fired: they do.
- A truck went half round the park to the far side of a wood by the crowd: it stops where its men are there soonest.
- An animal darted and out of sight was a growing ring: it stays on the map.
- What is left once nothing is loose (the fetching, the walk home) was half a minute of waiting: it runs by at three times
  the pace.
- A hunter kept the place it had hidden in as where it was going, and stood there. It thinks again.
- The first escape of a new zoo began with the animal unseen under trees: the first is always in plain sight.
- An animal ran off the edge of the picture and slept there. In 42 of 408 scripted plays one was outside for over three
  seconds; the picture now steps out for it, and it is 6, where it is an animal nobody sees and the map will not tell.
- The cameras' pictures covered the ground a chase ran over: they go faint while something is under them.

## The call

`openControl(host, park, case, done)` in `src/game/control/controlScreen.ts`, which `src/game/running/runGame.ts` makes. Each
frame: `frame(seconds)` until it says `closed`, then `dispose()`; the page draws; `rendered()`. While `holds()` the chair is
turning back and the host draws itself as the result leaves it: that picture is the one the chair turns back to. `playEscape`
and `resultOf` do the same without a screen. A save keeps the result.

## Where things are

- `src/core/data/control.ts`: every number. `src/core/control/`: `ground.ts` (what stops a walk and a look, the ways),
  `minds.ts` (the four natures), `crew.ts`, `crowd.ts`, `escape.ts` (start, orders, a tick, play), `cases.ts`,
  `result.ts`, `commanders.ts`. Ten ticks a second, seeded, the same bits everywhere.
- `src/game/control/`: `turn.ts` (the room and the chair), `controlScreen.ts` (the beats and the hand), `map.ts` (the
  still park), `picture.ts` (what moves), `figures.ts` (the game's own animals and crews taken into small pictures once),
  `bar.ts` (cards, switch, button, cameras, bill), `hear.ts`, `look.ts`. `src/core/view/controlFrame.ts`: which ground shows.

The clumps of trees on open ground are this screen's own (`groundOf(park).groves`, by the map's seed): the builder draws
its open meadow without them today.
