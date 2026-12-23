# The night's face (R264, R265)

> Since 2026-12-22 (R267) this is a part of the one night, `&way=map&night=one`, and `&face=one` is gone: [`one-night.md`](one-night.md).

For: the owner, and whoever joins it to the night's rules and ground next. Written 2026-12-22. The rulings are in
[`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md); they are the session's and reversible.

## In short

- What the player sees, hears and holds in the night is one thing with one switch: `&face=one` on the map's night,
  `?park=compact&attack=door&way=map&face=one` (also `sprawling`, `exposed`; `attack=1` from the control room). It joins the look of horror
  ([`../round-12/night-look.md`](../round-12/night-look.md)), the night with no screen and its revolver and voices
  ([`../round-12/no-screen.md`](../round-12/no-screen.md)) and the printed map ([`../round-12/paper-map.md`](../round-12/paper-map.md)).
- The hands, the guns, the map and everything that stands in the rain are as cold and as wet as the animals.
- At night the animals are the ones the player raised (R257): the coat he painted shows where a light falls on it or a few metres
  off, and its name is on its pen.
- The plant-eaters and the small ones have bodies of their own, as the hunters had.
- Nobody talks over an animal, and everything stops for a growl.
- **To turn it off:** leave the word out. **To make it the night's own:** `opened` in `src/game/app/testDoor.ts` calls `withFace` without
  asking, and the game's own cut to the night calls it too.

## One switch, one field

The three branches had a switch each and two of them read the address wherever they needed it. `withFace` (`src/core/breach/nightFace.ts`)
now lays all of it on a night, and `BreachState.hands` is the one field that says so. A night saved with its face opens with it, whatever the
address; the sound engine, which lives as long as the page, hushes for that night and not for the day before it.

What was solved twice, and what was kept:

| Twice | Kept | Gone |
|---|---|---|
| Who says the look is on | the night's own state | `&look=`, `&screen=`, `&paper=` and `asked.ts`, which read the address |
| The two printed sheets | the park's brochure | the surveyor's plate, its three typefaces, the choice between them (still on `home/paper-map`) |
| The hands on the map | the player's own hands, in his coat | the kit's pink ones with a red cuff |
| The hurt frame's blood | drawn for this dark (below) | the kit's red branch, darkened with a CSS filter |
| Wet light on a surface | `wetSheen` in `illumination.ts`, for hides, hands, guns and the world | the copy inside the animals' hide |
| The pack of small ones | each its own body | the shared batch, on this night only |

## What is in the hands

- **Everything takes the same light** (`dp.rain` in `illumination.ts`, set by `src/game/horror/storm.ts`): the cold sky along the edges that turn from
  you, a lamp run down them in one line, and very little of its own. What is in the hands gets some of the sky's light besides, for it
  hangs too far off the middle for the light you carry, and was black.
- **Nothing shines of itself but what is lit.** The paints the other nights make brighter than what falls on them, so that they are found in the
  dark (reflective tape, the bank's rail, white panels, the wrecks), give back about a third of that here.
- **The map** is paper in the rain: the night's cold light on it, a little more where the eyes are, a lamp's when one stands within eleven
  metres, dark where the wet has gone in at its edges and folds, drops that catch the sky. Held close it is lighter, for the eyes have only
  it. Its lines stay black on it. Contrast, measured on the frames of a night with no lamp near (4.5 to 1 is what small print is asked for):

  | | At arm's length | Held close |
  |---|---|---|
  | A name | 5.6 to 6.2 | 7 to 8.3; 4.7 in the darkest crop taken |
  | White on the navy labels | 4.5 | |
  | The kind of animal, under its name | 4.0 | |
  | The guard's own ink | 3.4 | |

  So at arm's length the smallest print and his ink are under the mark, and are for holding close.
- **The guard post** (R271): the gun lies on the counter open, its six beside it. The hands bring it up, put a round in each chamber, shut
  it, raise the sights to the eye and let them down. It adds 3.8 seconds to the scene. Nothing is written.
- **Hurt.** The owner: "Red rim should look like blood when you're hurt. It should be like Call of Duty, sort of little blood, like bloodshot
  eyes, all around the screen." The eye fills: a dark red comes in unevenly at the edges, near black in the corners, fine vessels a pixel wide
  run out of it, and it comes and goes with the heart (`src/game/fp/hurtVeins.ts`).

## The animals he raised

**Bodies** (`src/game/horror/beast.ts`, `beasts.ts`, `species.ts`). The day's rig stays the puppeteer, as for the hunters. One skin from the nape to
the tail's end on four legs, the head and what stands on it in the same skin:

| Animal | What the dark leaves of it |
|---|---|
| The plated one | an arch of a back with eleven plates standing on it, one broken; a head no larger than its foot, carried by the ground |
| The horned one | a head a third as long as it is, the shield up behind it, one horn gone; dark bars over its back |
| The long-necked one | ribs the size of a shed on four posts, and a neck that goes up out of the light |
| The runner | two metres of leg and neck under wet feathers; a thin upright shape that was not there before |
| The small ones | a hand high at the hip, all neck and tail, their eyes where your light finds them |

A large one stands on bent legs, sways its weight over, lifts two feet of four at most as it walks, and sets each down where it stays. Its head
is low and does not nod. Come within thirteen metres and it lifts its head, turns one eye on you and keeps it there, and that is all it does.
Threats, charges, falls and stuns keep the day's timing.

**The coat** (`wetHide` in `wetSkin.ts`). In the fog every hide is one more dark wet one. The paint comes up with the light on it, and by
itself from nine metres to three and a half. Three things keep it from being a toy: its darks stay dark, so bars stay bars; there is mud on it;
and the water on it keeps its own colour (tinted, a yellow triceratops was a gold statue: seen, and mended). Horns, beaks and eyes take no paint.

**The name** (`namePlates.ts`): a brass plate over the board at the viewing deck, read from about six metres, and a larger one under the
lintel of the gate. They say what the printed map says.

## The mix

By rule, in the engine (`src/game/sound/speech.ts`, `SPEECH_SOUND.yields`):

- While an animal growls or comes at you, or a hunter awake to you is within 14 metres, no line begins, and the clock of everything still to
  be said stands. What you are saying is broken off in a tenth of a second. Once it has been quiet for 1.4 seconds it goes on from where it stood.
- What matters is said over from the start (the gate, the first hurt, the wreck). What does not is dropped after a few seconds.
- A radio goes down to a sixteenth until it is over. A man shouting as he runs in waits for nobody.
- When a hunter near you growls, the bed goes from -19 dB to -34 in a fifth of a second, and you hold your breath.

Measured with `tools/sound/night-mix.ts`:

**Whole nights** (`nights`; the scripted first-timer, three parks, four nights each, 11 to 25 minutes):

| | Seconds spoken | Under a growl near you | With a hunter awake within 14 m |
|---|---|---|---|
| As the night asks for it | 348 | 1.0 | 16.5 |
| As it is heard | 354 | 0.0 | 4.6, all of it men shouting as they run in |

Three lines were broken off and every one that matters was said in the end: the longest wait was 15 seconds, for the first hurt's. None went
unsaid.

**Five moments** (`moments`; one night on compact, loudness in LUFS, the loudest 400 ms of each half second):

| Moment | The whole | Voices | Animals | Your own body | The bed |
|---|---|---|---|---|---|
| The roll call, men speaking in turn | -15 to -23 | -15 to -26 | -25 to -27 | -21 to -33 | -31 |
| A hunter comes round you, 6 s before its growl | -14 to -26 | none | -14 to -27 | -34 to -37 | from -32 down to -50 |
| Its growl | -12 to -15 | none | -12 to -15 | -35 | -56, then -64 |
| The bite | -11 | none | -12 to -15 | -14 | -57 to -44 |
| Your line, 2.2 s after it | -22 | -23 to -25 | -45 to -48 | -27 | -34 to -32 |
| A man runs in for you: the growl | -12 to -15 | none | -12 to -15 | -28 to -35 | -51, then -65 |
| then his shout | -12 | -14 to -19 | -18 to -38 | under -50 | -53 to -56 |
| The radio at the airfield | -19 to -26 | -19 to -28 | -42 to -58 | under -54 | -30 |
| A lever pulled | -16 to -25 | none | far off or none | -16 to -27 | -30 to -32 |
| "That's one." | -15 | -16 | -26 to -32, a pack far off | under -59 | -30 |

From three seconds in to the growl, six seconds, there is the animal and nothing else: the whole is as loud as the animal alone. In these sixteen seconds
only the bite is louder than the growl, which stands 45 dB over the bed.

## Seen in play

**By hand**, step by step on the real screen, from the pictures and the list of sounds alone (step mode, a quarter second's reaction):

- *Compact*, a whole night, from the guard post to the card: 13 minutes 49 seconds, 1,033 steps, out through the town's gate. All three levers. Six shots, six
  hunters, and no more rounds found after them. The cylinder, opened, answered how many were left (four struck, two bright) and that there were no more to put in.
  Bitten four times, once with nothing but a chitter before it; mended twice by time and once by a station. Chased three times with the gun empty and got away
  by ear: the growl behind, then the breath in it, then to one side. A man never seen before ran in and was killed: "Abara. Abara!", and the others
  answering on the radio one after another. "That's the last of them. The gate. Go to the gate." began as the pack woke, and came again whole
  34 seconds later, as the gate's name came out of the fog.
  The first 578 steps were played on one build and given again to the next, with what they had shown mended: the same night to the picture.
- *Compact* again, a minute and a half, and *sprawling*, 3 minutes 20 seconds, 255 steps, to its first lever: six more shots, two of the animals met behind a
  lit kiosk with the park's grinning mascot on its front, heard on the left and not seen, and "No. No, no" broken off in the player's mouth as they came.
  The board that says Gallimimus, with Biscuit's name over it and three gouges through the park's.

No other park has been played by eye to its end.

**Two older plays again.** The inputs of two nights played by hand on the no-screen branch, all 508 of compact's and the first 319 of exposed's 765,
were given to this build and their pictures laid beside the old ones. Compact's stand at the same places at step 400 and end in a field, where the old one ended at the gate;
exposed's are the same at step 180 and elsewhere by 240. Why they part was not looked into.

**Whole nights to the card.** `tools/look/night-reel.ts` gives the built page a scripted player's every input from the door to the ending and photographs it every
three seconds; the pictures were then looked over on contact sheets. Compact, 13.1 minutes, 277 pictures; sprawling, 26.4 minutes, 549 pictures; and on
the last build, merged with main, exposed, 15.6 minutes, a picture every twenty seconds. All three end with the player
out, on the page and in the rules on the same tick. The player there is a program that reads the rules, so these nights show what the screen shows
and not what a person would make of it.

What the pictures showed and was mended: the bank's rail glowed orange where no lamp was; a white toy on the ground shone at fifteen metres; the
helicopters were pale blue models; bare earth under the player's own light went amber; the shot was a star out of a comic; the map on the guard
post's wall was a lit sign; the arm on the lever ended in a hole inside the frame; a painted triceratops under a lamp was gold; two voices spoke
over each other when both had waited; a dead man lay in a clean teal shirt beside an animal as wet as slate; rain fell inside a station; on the map, at the
box just pulled, the mark of where you stand and face was lost under the circle crossed through; five sounds of animals had no words for
a player who reads them; and a raptor that kept its distance ahead of a running player slid backwards at a sprint, its face to him and its legs out sideways.

## What a player could not know

- **At twelve metres, which of two thin tall shapes hunts.** The crested hunter was taken for the runner, whose pen stands next to where it was, and let come. Its growl
  said so two and a half seconds before the bite; its head says so on a whole screen. Laid side by side at the screen's own size, ten and twelve metres off, the heads part
  them, a blunt crested one and a thin beak; the player had looked at pictures of half that size.
- **Which way he had turned while running.** The map puts it right in three seconds, and it was not looked at for a minute.
- **That a dark station has nothing in it.** His own line says "somewhere with a light on". It was walked into all the same.
- **That a step on the left is behind a wall.** It is duller through one, but a player who does not know the sound does not know that.
- **Where on a sensor's box the lever is.** Its lit face is on one side; walking up from behind took twelve seconds to go round it. The hand
  goes out only once you stand before it.
- **That the feeding deck stands in front of the sensor.** FEED is nearer and larger than SENSOR from the west; the player ran past both.
- **Whose the far call is** after a lever. It is the big one's. It is not explained and should not be.
- **What is past 25 metres.** Nothing is drawn there but lights, signs and buildings. With hunters that walk rounds this will matter more:
  `far` in `storm.ts`.

## What it costs

Counted on the same park at the same places, today's map night against this one (`tools/look/horror-moments.ts --looks today,face --cost`):

| | Draw calls, today | with its face | Triangles, today | with its face |
|---|---|---|---|---|
| The control room | 85 | 68 | 31,100 | 27,100 |
| The tunnel door | 58 | 58 | 29,300 | 33,900 |
| The big one's kill | 86 | 81 | 29,600 | 32,700 |
| Two in the rain | 87 | 88 | 24,900 | 26,500 |
| One close | 53 | 57 | 19,100 | 20,000 |
| One hit | 81 | 87 | 22,800 | 23,900 |
| One past you | 52 | 56 | 18,700 | 19,600 |
| Nobody there | 71 | 82 | 19,800 | 21,100 |

**No frame rate is known.** Every machine these were drawn on draws in software. There a tool since taken into `tools/look/night-cost.ts` found a step of the clock no longer with the
face than without (compact, standing: medians 30 and 39 ms, five of each, their ranges overlapping), which says that the scripts and what they hand over are not dearer. What it
cannot say is what the wet light costs a graphics card in each pixel. That is to be read on a player's own machine before it becomes the night's own.

The night's scene in the guard post is 3.8 seconds longer. The map's four typefaces are 89 kB, fetched when the map is; the other sheet's three are gone.

## Not settled

- No fresh player has seen it, and nobody has listened to it. The mix is by meter.
- The voices are the drafts of `home/no-screen`; only the two radio lines are the owner's words.
- The day's own bodies still pose the night's. A clip that does not exist by day (a hunter that sniffs a hatch, one that gives up) needs a hold in
  `pose.ts` and nothing else.
- A fence pressed against the eye is drawn over the map and the guns, as before.
- The touch controls still draw their buttons.
