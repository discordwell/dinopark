# The hunters prowl (R231, R232, R233)

**Joined, 2026-12-22 (`home/night-rules`, R260 to R262).** This night is now `&way=map&night=one`, over the land and through the houses, with the keepers' rooms under it;
`&prowl=1` is gone, and so is `Collider.tall` (now `Collider.band`). What was kept and what gave way:
[`../round-13/night-rules.md`](../round-13/night-rules.md). The numbers below are the prowl's own, on flat ground.

For: whoever plays, tunes or merges the night's animals. Written by the coordinating session's prowl lane, 2026-12-22. The
rulings are R231 to R233 in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md): the session's, not the
owner's, and reversible. To play it: `/?park=compact&attack=door&way=map&prowl=1` (or `sprawling`, `exposed`). Without
`&prowl=1` nothing changes.

## In short

- Before, every pair of hunters stood at food until a shot, a horn or nearness woke it. There was nothing to watch, so nobody
  crouched.
- Now most pairs walk a round a player can watch and learn. Each knows only what its own two animals saw and heard, and it
  shows and says so before it costs anything. What stands between hides you.
- A scripted player who sneaks passes 57 of 100 meetings unnoticed and is hurt 1.9 times a night. One who walks upright
  passes 16 and is hurt 4.8 times; without the switch he was hurt 2.6 times. Every scripted night got out.
- By hand, sneaking: two sensors on each of two parks, in twelve and ten minutes, unhurt.
- **To turn it off:** leave `&prowl=1` out. Nothing else reads its fields.

## What a player meets

1. **Heard first.** Feet on the paving, from one side, 26 m off. At 45 m two soft clicks and a purr, where the pair stops.
2. **Seen.** Two low shapes against the fog, one behind the other, heads down as they walk. They stop at a kiosk, a pen's
   fence, the water, a sensor. Their heads come up. They look out, then to one side, then to the other, six to nine seconds in
   all, and walk on. The same places in the same order, once round in one to two minutes.
3. **It noticed something.** One short note, going up like a question. Both go low and still, pale eyes on the place. Go down
   now, or step behind something. After two seconds one of them comes up to eight metres toward it, puts its nose down, looks
   left and right, snorts, and goes back to its mate. It is wary for the next 25 seconds: a second time it does not wonder,
   it goes and looks.
4. **It looks for you.** After a shot, a sensor's horn, running feet near by, or losing sight of you: a clicking in its
   throat. It goes at a trot to where it last had you, sniffs, and the two share out what lies round there: behind the
   nearest things that could hide a person, then wider. About half a minute.
5. **It is sure of you.** Two barks. It runs at you. From there it is the night's hunter as before: one at a time, a growl
   before every bite (R182).
6. **You lose it.** Two and a half seconds out of its sight, and quiet, and it is looking for you again (4).
7. **It gives you up.** One long low call, falling away, and it walks home.

About one pair in seven eats (tearing and chewing, heard 48 m; now and then one lifts its head and looks round) and one in
seven sleeps on its side, breathing. Asleep it sees nothing and hears half as well.

## The rules

| | |
|---|---|
| Its eyes, in front of it (55 degrees either side; falling to a third at 115; nothing behind) | 21 m standing or walking in the dark, 9 crouched and moving, 6 crouched and still; 1.7 times that within 12 m of a lamp that burns; 34 running |
| Its head down at its food | a third as far |
| What hides you | whatever stands across the line from its eye to the top of you higher than the line passes: 1.7 m standing, 0.86 crouched. Three lines are drawn, so a lamp post hides none of you and a corner hides half |
| How sure it gets | 0.22 a second at the edge of its sight to 1.7 at its nose; at 0.2 it notices, at 1 it comes, never sooner than 1.1 s after it noticed |
| Its ears | walking feet 9 m on paving, 6 on grass; running 28 and 23; walking into something 10, running into it 18; a keeper's gate 24; a shot 48; a sensor's horn 48. Crouched feet: nothing. Near for its reach it goes to look; far for it, it lifts its head |
| A shot or a horn | sends one pair, the nearest; after a shot the next nearest lifts its head |
| A bark | makes the nearest other calm pair within 34 m lift its head |
| Fair | the quickest of 109 first bites came 3.8 s after the barks, half of them 5 s or more, and its growl comes first. In no scripted night did a blow land without a bark or a growl before it |
| Too quiet | after 100 s with no hunter within 48 m, the nearest calm pair walks over to 30 m from you, knowing nothing of you, looks round for 9 s and goes home; the next times 26, 22, 20 m |

All numbers are in `src/core/data/prowl.ts` with what each means.

**Rounds.** `src/core/breach/animals/prowlRounds.ts` reads the level as it stands. It walks the night's ways (from the
checkpoint to each ringed place, and between them), puts a post at every sensor and about every 115 m, and gives each post to
the pair that lives nearest. A round is three or four places near its post, joined over the walking grid. No pair is added,
none starts within 42 m of the checkpoint, and none stands within 13 m of a station's door.

**Crouching** sinks the eye to 0.8 m, just under the top of you: what you can see over can see you over it. Your own feet
are heard softly. A tap of C keeps you down until the next tap or a run; a hold works as before.

## Measured

`node tools/play/prowl.ts` plays a night with a scripted player and counts its meetings: a pair within 28 m with nothing
walling it from you, or within 14 m however you stand. `sneak` (`src/core/scripted/sneakBot.ts`) looks, waits and crosses;
`firstTimer` walks upright; `runner` runs whenever he can. They read the rules' state: no row is what a person would do.

57 nights each: seeds 1 to 15 on the three test parks, and 12 parks a scripted builder made (seeds 1 to 15, less three with no
such night). `today` is the same first-timer without the switch. A meeting's end is the worst that came of it.

| | sneaks | walks upright | runs | today, walks upright |
|---|---|---|---|---|
| meetings a night | 9.1 | 9.2 | 8.5 | 7.3 |
| never knew | 57% | 16% | 6% | 9% |
| looked, and let it go | 2% | 2% | 1% | 13% |
| searched or came, and lost him | 5% | 4% | 4% | 12% |
| shot, and he unhurt | 25% | 35% | 38% | 38% |
| hurt him | 12% | 42% | 51% | 28% |
| hurts a night | 1.93 | 4.77 | 5.18 | 2.61 |
| colleagues lost a night | 0.35 | 0.96 | 1.21 | 0.44 |
| nights lost / nights out | 0 / 57 | 0 / 57 | 0 / 57 | 0 / 57 |
| minutes, the middle night | 18.5 | 14.6 | 12.4 | 15.6 |
| hurts a night, built parks only | 2.17 | 5.92 | 6.17 | 4.42 |

With the switch off nothing changes: twelve nights played on this branch and on `home/big-one` wrote the same file, byte for
byte.

- **Passing unnoticed is the commonest end for one who sneaks, on every park** (compact 47%, sprawling 56, exposed 66, built 58).
- **Being lost is rare.** The scripted sneaker breaks away badly. By hand on compact it worked once and failed once.
- **A lost player**, who wanders and pulls nothing, has one long silence a night: 2.7 minutes on compact, 2.0 on exposed, 4.0 on
  sprawling (three nights each), and 6.6 in the worst. Before a pair was sent to him it was up to 7.7 on sprawling.
- **Cost.** The rules take 0.12 ms a tick on a laptop, for 0.08 without the prowl; thirty ticks are a second. Laying the rounds
  takes 0.1 to 0.4 s once, as the night loads. Nothing more is drawn. Frames a second were not measured.

## Played by hand

On the real screen, stepped (`docs/play/HOW.md`), sneaking, by the agent who built it.

- **Exposed, 12 minutes.** Two sensors done, both unseen. Passed six pairs: behind a kiosk as one came by at 13 m, behind a
  pen's gate, past two asleep at 19 m, behind a parasol's block as one stopped to look 18 m off. Once searched for after my own
  shot: they went by at 3 m, though the station's refuge covered me there. Two fights, each after I walked at a pair upright;
  five rounds in all. Unhurt.
- **Compact, 10 minutes** (the last 45 seconds only waiting). Two sensors done. Passed three pairs that never
  knew. After the first sensor's horn a pair came to the box, put its nose where I had stood, looked behind the hedge beside me and gave up after 36 s. After the
  second I stayed in a burning lamp's light, and it found me. Two fights, both my own mistakes, four rounds. Unhurt.
- An earlier play of compact, four minutes: the airfield's sensor with no shot fired, and one bite, when I stood up 13 m from a
  pair that ate.
- These were played on builds a few fixes apart. The last fix (a searching pair is no quicker to be sure of you) was measured and
  not played.

What playing changed: a pair now goes low when it notices something, no longer upright; the search is told by ear as it goes on;
the two share one list of places, where both used to end at the same bush. And one bug, found at exposed's second sensor: each
glimpse of you used up one of the places a pair still had to look behind, so it called its search off four seconds after the
horn, looking at me. `prowl.test.ts` holds that.

## For a new world

- **Say how tall a thing stands.** Put `tall` (metres) on its collider. `blocksSight: true` with no `tall` hides at any
  height; `blocksSight: false` with no `tall` hides nothing. A thing one walks through can hide too: `blocksMove: false`.
- **Ground with height** goes into one function, `hides` in `src/core/breach/hiding.ts`; everything the animals ask follows.
- **Lay the prowl last.** `withProwl(act)` reads the colliders and the walking grid as they stand, so call it after
  `withWay`, `withRoom` and the world.
- **A pen's holder** keeps its own rule: a pair in `level.room`'s hatches is left out (`holderOf`).

## What was tried and dropped

- **Rounds where the pairs lived.** On compact the first minute and a half met nobody. The rounds moved to the night's ways:
  6 meetings a night became 9.
- **Sure in half a second.** The question and the barks came together, so there was nothing to answer. Now 1.1 s at least
  lies between them.
- **Standing tall to look.** An upright pose with bright eyes read as a cartoon. What has noticed something now goes low.
- **A line on the screen, "Press C to crouch."** Written, and taken out the same hour: the owner's "You don't ever get a GUI
  when you're in 1st person mode".

## Not done

- **Nobody is told that C crouches**, or that a tap stays down. First person has no words on it now, so the keeper's notebook
  or the menu's list of keys has to say it.
- **A station's whole cell is the refuge**, 24 m across. A searching pair walks past you at 3 m beside the station's sign.
  That reads as hiding, and it is not. The refuge should be the building.
- **One who never sneaks is hurt nearly twice as often as before.** That is the point, and it may be too much for a first
  night. `eyes.stand` in `src/core/data/prowl.ts` (21 m) is the number to turn first.
- **Sprawling stays too quiet for a lost player.** The pair that is sent walks to where he was, and he has gone on.
- **Nothing checks that a round leaves a gap to cross** by its sensor. Every scripted night found one.
- **A raptor seen from the front** still looks like a toy at 8 m. That is the model's, not the prowl's.
