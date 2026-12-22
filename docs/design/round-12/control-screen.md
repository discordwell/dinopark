# The control screen: a small escape, and the turn of the chair

Behind `?desk=2` (`home/control-screen`, 2026-12-22; rulings R248, R249, R250). It replaces the prototype behind
`?desk=1`, which stays until this one is chosen. Play it at `/?park=compact&desk=2` (also `sprawling`, `exposed`): run a
day, and an animal gets out. `&escape=first|hunter|runner|pair|rain|large|two` gives that kind every day.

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

An escape lasts one to two minutes, three at most. Nothing in it pauses.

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
a unit is sent; it stops at the first order. No words.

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

So doing nothing costs four to five times what a clumsy answer does, and a clumsy answer about ten times what the best
one would. The good script is no better than the first-timer against one hunter and against a pair, where many units
sent straight at it keep it running: it plans once and does not watch. What a person who has understood it does lies
between the third column and the last (played by hand, below).

Speed: on a machine with no graphics card the control screen draws 6 to 8 frames a second where the builder behind it
draws 1 to 1.4. The turn draws one small room.

## Played by hand

Ten escapes on the real screen on the three test parks and a new zoo (`docs/proof/control-1`): first (compact, and a new
zoo's own), hunter (compact, twice), pair (exposed, sprawling), runner and rain (sprawling), large (compact, twice), two
(exposed). What they changed:

- Two stations' trucks could not be told apart: they carry a numeral, the same on card and map.
- Men set down thirty-seven metres from a guest being pulled down stood and watched: they step out to it now.
- Men in the middle of a wood saw nothing out of it: they lie at its edge.
- A truck went half round the park to the far side of a wood by the crowd: it stops where its men are there soonest.
- An animal darted and out of sight was a growing ring: it stays on the map.
- What is left once nothing is loose (the fetching, the walk home) was half a minute of waiting: it runs by at three times
  the pace.
- A hunter kept the place it had hidden in as where it was going, and stood there. It thinks again.
- The first escape of a new zoo began with the animal unseen under trees: the first is always in plain sight.

The worst of them (compact, a hunter, ambushes in the wrong woods, no evacuation until five were hurt, then rounds) came to
six hurt and $9.1M, and the park had a new animal under another name. The best (sprawling, a pair: the helicopter drove
one onto hidden men, the other came in after it) to one hurt and $1.4M.

## The call for the running day

```ts
import { caseFrom, nextCase } from 'src/core/control/cases.ts'
import { openControl } from 'src/game/control/controlScreen.ts'
import { playEscape } from 'src/core/control/escape.ts'
import { afterEscape, resultOf } from 'src/core/control/result.ts'

const c = caseFrom(park, penTheDiceChose)          // that pen's own escape: its result is that pen's
// or nextCase(park): the one the park has come to, whichever pens it takes
const view = openControl({ stage, overlay }, park, c, (result) => { /* the chair turns back now */ })
// each frame: if (view.frame(seconds) === 'closed') view.dispose();  the page draws;  view.rendered()
// while view.holds(), the host's clock stands: its picture is the one the chair turns back to
const result = resultOf(playEscape(park, c, orders))   // the same without a screen
park = afterEscape(park, result)                       // the broken pens and the new names; the bill is the caller's to take
```

`EscapeResult` begins with the running day's own five names (`pen`, `billM`, `rounds`, `team`, `hurt`) and carries the
rest beside them. A save keeps the result. While the screen is up it draws the page itself (`Stage.setPrint`) and the
host's sound is to be left out (`view.hushes`).

## Where things are

- `src/core/data/control.ts`: every number. `src/core/control/`: `ground.ts` (what stops a walk and a look, the ways),
  `minds.ts` (the four natures), `crew.ts`, `crowd.ts`, `escape.ts` (start, orders, a tick, play), `cases.ts`,
  `result.ts`, `commanders.ts`. Ten ticks a second, seeded, the same bits everywhere.
- `src/game/control/`: `turn.ts` (the room and the chair), `controlScreen.ts` (the beats and the hand), `map.ts` (the
  still park), `picture.ts` (what moves), `figures.ts` (the game's own animals and crews taken into small pictures once),
  `bar.ts` (cards, switch, button, cameras, bill), `hear.ts`, `look.ts`.

The clumps of trees on open ground are this screen's own (`groundOf(park).groves`, by the map's seed): the builder draws
its open meadow without them today.
