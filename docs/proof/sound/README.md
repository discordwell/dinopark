# The park's sound, measured

Every sound in Dinopark is made in WebAudio while it plays: there are no audio files and no samples. This page lists each sound with the meter readings of its render, as it is and through a laptop's speakers, and one sentence that says what a listener hears. A person with ears can check that sentence against the render.

## The first half, sound by sound (round five)

The builder of 04 was silent until round five: [day.md](day.md) says why, lists every moment a stranger met with what it now sounds like, and measures every row of `src/soundpage/day.ts` the same way as the night's (`node tools/sound/table.ts day`; the page's section "Every sound of the first half, measured"). It also measures the cut on three scripted players (`tools/sound/fb-record.ts`, `cut-table.ts`) and on the built page (`tools/sound/fb-heard.ts`).

## The night's core, sound by sound (round four)

`notes/design/05-night-core.md` lets sound carry counts and distance with almost no words. Each sound has a row in `src/soundpage/night.ts`, which records what it tells, the event that raises it, how far the rules reach, and how loud it deserves to be (1: your life or a man's, a shot, the big one near; 5: your feet, a horn that calls nothing, the floor). Run `node tools/sound/table.ts` to render every row offline in the night's space. A placed sound is rendered 10 m ahead, a held sound from its scene, and a bed for 40 s. The tool writes [night.md](night.md) (the table), `night.json` (the same rows for the page), a spectrogram per row in `night/`, and a wav per row in `.audit/s4/table/`. The page `test/sounds.html` sits behind the test door and nothing in the game links to it. Its section "Every sound of the night, measured" lists every row with a button, its line of the table and its picture.

The table finds two kinds of trouble:

- **Pairs a person could confuse.** Two sounds are a pair when their third-octave profiles are within 4 dB on average and their 20 ms loudness envelopes are within 5 dB on average.
- **Sounds louder than they deserve.** A row is flagged when its loudest 400 ms is more than 3 LU over a row that deserves more.

| | before (`.audit/s4/before-night.md`) | after |
| --- | --- | --- |
| pairs a person could confuse | 6 | 4 |
| louder than deserved | 12 | 11, mostly 3 to 4.4 LU over the big one 35 s off or a man's death |
| loudest act | `relay.on` at 2.5, max -11.4 LUFS, 6.1 LU over the T. rex's call (J 21) | the shot, -10.1 |

Of the 4 pairs left:

- The first two are the same feet at three efforts. The steps are apart by level: crouch -50.6, walk -36.7, sprint -28.9 LUFS at their loudest.
- The other two are the chitter against the empty rack. They were in the baseline, and their colour is 3.8 dB apart. They never meet: one is a pack that has turned, the other your hand at a rack.

The hiss ladders sit 3.8 to 4.0 LU over your own death on purpose. A round-three test holds the warning at least as loud as the death it warns of (strangers D, E, H and J named it the best sound in the game).

### What each sound is now (loudest 400 ms, LUFS, 10 m ahead)

- **The job's horn** (05 rule 6) blasts once for each pack in its earshot, which is the noise rule's 3 cells, 72 m. Each blast is 1.5 dB louder than the one before. Horn 0, 1, 2 and 3 read -31.5, -18.8, -17.3 and -15.8. A horn that calls nothing coughs once on a dead reed and is over, which sounds like nothing coming. The relay's 2.5 is gone, so the first hold keeps its dread and is no longer the loudest sound or the one heard most (J 21).
- **The big one's call** (05 rule 8) has its own distance law. It is full up to 40 m, falls off at d^1.8 out to 170 m, and is quiet beyond that, at 4.8 m a second. Its chest (a low shelf at 220 Hz) fades with distance, so its centre rises: from 441 to 537 Hz for the triceratops and from 168 to 376 Hz for the tyrannosaurus. It calls twice, the second time lower, so it is not taken for the same animal's roar (a confusable pair in the baseline).

  | | 10 s off | 20 s off | 35 s off | 10 s against 35 s |
  | --- | --- | --- | --- | --- |
  | triceratops | -11.5 | -16.2 | -21.8 | 10.3 LU |
  | tyrannosaurus | -9.9 | -15.8 | -23.5 | 13.6 LU |

  **The threshold taken: 10 LU.** That is about half as loud by ear, more than "just noticeable" (about 1 dB) and enough to judge without comparing. A test (`sound.test.ts`) holds the law to 10 dB or more between 10 s and 35 s off.
- **The pack** rises and hisses, with J's ladder kept: five warnings 1.2 s apart, -12.0 found and -11.9 roused. A pack drawn by a flare calls as it goes at -20.7 and does not warn you (J 23; 05 deletes flares, and these sounds go with them).
- **The rifle.** The shot is -10.1 and 1.73 s long, thrown back by the park. The empty click is -21.7. A round taken at a rack is one click and ping per round, then the bolt: -23.9 for six.
- **A man of the detail** skids in and shouts (-21.3), is hit (-11.9), and dies with his breath and his radio left open (-24.9).
- **The siren at the last socket** (05 rule 11) is high, 180 to 780 Hz through a high-pass at 520 Hz, and reads -17.6 at 60 m. It steps aside, echo and all, under the big one's call. With the siren at 60 m and the triceratops' call from 48 m, the octaves from 250 Hz to 8 kHz of the two together sit within 0.5 dB of the call alone (`node tools/sound/band.ts 2.1 4.6`), so the siren does not mask the call.
- **A job done** is a bolt shot home and three falling notes, -19.6 (-26.0 on a laptop).

### Silence

The night floor is wind, insects, far calls, and the dead tannoy and turnstile. The whole bed is -36.4 LUFS, and its loudest 400 ms is -27.8. Over the same window, a pack's ladder at 24 m stands above the bed with the pack silent:

- 20.5 dB at 2 kHz and 32 dB at 4 kHz, the hiss's own octaves (`node tools/sound/band.ts 12 18.5`)
- -17.4 LUFS against -35.5

Your feet tell how you go: crouch -50.6 (heard, barely), walk -36.7, sprint -28.9.

### What gameplay must raise

The sounds and their mapping are in place (`src/core/view/sounds.ts`). The events not yet in the rules are asked of gameplay (`asks/gameplay.md`, 20:00Z):

- `jobPulled {job, at, packs}`, for the horn, its count and the job done
- `bigOneCalls {from}`, today `headlineCall`
- `lastSocket {at}`, for the siren
- `refilled.taken`, for the count of rounds taken from a rack (until then it counts `rounds`)

`member.step` plays on `steppedIn`, and `step.crouch` on a crouched footstep.

## Five things to listen for first

Open `test/sounds.html` (built with the game, behind the test door, linked from nowhere). Its first row, "Listen to these first", has one button for each. Listen on the laptop's own speakers first, then on headphones.

1. **"1 · ten minutes of an open park"**. Does the waltz stay pleasant for ten minutes? Each song has three themes: A, B in another key, A again, C on another instrument, then A. The melody moves between celesta, flute, a musette and the marimba, and every so often the tune rests for 11 to 25 s so the park is heard alone. Check whether the musette sounds like a fairground accordion or like a buzzer.
2. **"2 · the park between the tune"**. A child shouting with delight, a camera shutter and its film winding on, a far cheer at a pen and gulls over the island. Check whether each one reads as what it is. The child and the cheer are formant voices and could sound like a synthesiser.
3. **"3 · the night on a laptop"**. On a laptop's speakers, are the far sea on the reef (the floor), the wind and the crickets all still there while you stand still? It should be quiet, not empty.
4. **"4 · the diplodocus walking"**. A blow the ground takes, with stones skittering and trees shaking after it. On a laptop the sub thump is gone, so check whether what is left still reads as enormous.
5. **"5 · a stegosaurus dying"**. The animal's own groan, drawn out and falling, then its body coming down. Every animal now has its own hurt and its own death. The rows `animal.hurt` and `animal.die` have all eight, and `animal.step` has all eight footfalls. Check whether each one fits how the animal looks (`docs/art/looks/brochure/herd/`, `pack/`).

## The night, sound by sound (round three)

`test/sounds.html` has a second row, "The night: listen to these first": (a) walking away from a raptor eating and back, and the moment it looks up (the eating stops dead); (b) a pack that saw you and (c) a pack the horn woke, the same timing, so the two can be told apart; (d) holding E at a relay, letting go and holding again; (e) a death and the waking at the red beat. Only ears can say whether (b) and (c) read as two different moods, whether the tell before the leap (in both, at 4.6 s) can be learnt, and whether the hold reads as a machine working rather than a fault.

Every event of the night that makes a sound, what a player who has read nothing should take from it, and how loud it is at the listener: the loudest 400 ms in LUFS, as it is / through a laptop's speakers, with the sound 10 m and 40 m ahead and nothing else playing (the night's own bed is about -36 LUFS integrated and -28 at its loudest moment, far calls included). Sounds from your own body, hands and radio, and your death and waking, have no place: one reading, at you. Rendered with `node tools/sound/render.ts scene $(node -e "import('./src/soundpage/scenes.ts').then(m=>console.log(Object.keys(m.MEASURES).filter(k=>k.startsWith('table:')).join(' ')))")`; the rows are `MEASURES` `table:*` in `src/soundpage/scenes.ts`, played at the volume the event plays them.

| Event (rules or view) | Sound | What it tells you | 10 m | 40 m |
| --- | --- | --- | --- | --- |
| an animal eating with its head down (scene, round three) | `animal.feed`, held while it eats | Something is eating over there | -23.9 / -24.3 | -37.2 / -37.4 |
| its head comes up (its sight clock runs) | the eating stops dead | It has looked up at you | silence | silence |
| `attention` warning, and the view's re-hiss while it shadows you | `animal.hiss` at 2, drawn per pack: hiss, rattle, huff, clack (roused: yips, an alarm first) | It has seen you. Freeze | -12.1 / -13.7 | -21.1 / -21.8 |
| a raptor crouched to leap (scene, round three) | the tell: an intake, clicks quickening, a snap | It leaps this very second | -19.5 / -19.9 | -25.4 / -25.7 |
| `attention` hostile | `animal.call` at 0.6 | It is coming for you | -26.3 / -26.4 | -31.9 / -32.0 |
| `packAlerted` | `pack.chitter` at 1 | The whole pack has turned | -23.7 / -24.1 | -30.4 / -30.7 |
| `leap` | `pack.chitter` at 0.8 | It is in the air | -25.6 / -26.0 | -32.3 / -32.7 |
| `headlineCall` | `animal.call`, the tyrannosaurus | The big one is out | -17.5 / -21.0 | -22.5 / -26.1 |
| `strikeStart` | `animal.roar`, the tyrannosaurus (no sting now) | The big one hunts you | -13.5 / -17.2 | -18.5 / -21.8 |
| `windup` (a charge) | `animal.roar` at 0.8, the triceratops | It is about to charge | -20.3 / -20.6 | -25.1 / -25.4 |
| `charge` | `animal.charge` | It is running at you | -19.1 / -20.9 | -24.7 / -26.2 |
| `actorDown` | `animal.die`, in its own voice where it fell | That one is dead now | -19.8 / -19.8 | -25.9 / -26.0 |
| the view's footfalls | `animal.step`, the diplodocus | Something huge walks there | -20.4 / -24.1 | -26.8 / -30.3 |
| `scatter` | `step.sprint` at 0.3, where each stood | Small things fled your noise | -43.3 / -44.5 | -51.1 / -52.2 |
| `noise` of kind relay (R115: the hold begins) | `relay.on` at 2.5, the horn on the box | Everything heard that. Get ready | -11.4 / -11.7 | -16.4 / -16.7 |
| a hold counting (scene, round three) | the box's motor winding, ratchet, hum, by the share held (half held here) | Keep holding: it is working | -24.3 / -29.5 | -35.4 / -40.7 |
| the hold stops counting | the ratchet stops, the motor runs down | You let go: it stopped | silence | silence |
| `relayOn` (every relay, the lead too) | `relay.breaker` | The power is on now | -22.1 / -24.6 | -28.1 / -30.4 |
| `relayAlreadyOn` | `relay.already` | This one is already on | -24.9 / -28.1 | -30.2 / -34.2 |
| `stationDead` | `station.dead` | No power here yet | -27.3 / -27.8 | -34.7 / -35.2 |
| `rackEmpty` | `rack.empty` | Nothing left to take here | -25.5 / -26.0 | -33.3 / -33.8 |
| `saved` | `door.open` at 0.5 and `station.save` | Safe here; you will wake here | -27.3 / -31.3 and -26.0 / -31.8 | -33.1 / -37.3 and -31.0 / -37.8 |
| `flareThrown` | `flare.throw` (at you) and `flare.burn` at 0.7 where it lands | Your flare burns over there | -30.0 / -32.4 | -41.8 / -43.7 |

| Event (at you) | Sound | What it tells you | At you |
| --- | --- | --- | --- |
| `hit` taken by you | `player.die`, the same every time | You are dead | -15.9 / -19.2 |
| `reloaded` (at the red beat, 1.1 s after) | `player.wake`, the same every time, and `rifle.reload` if armed | You are back. Again | -19.1 / -21.5 and -23.9 / -24.2 |
| `hit` taken by a member (R108, R116) | `member.hit`, and `member.die` if it killed them | Someone paid for you | -17.0 / -21.1 and -19.1 / -19.2 |
| `containFailed` (at the red beat) | `contain.failed` | The contain has failed | -20.3 / -20.4 |
| `shot` | `rifle.shot` | You fired. Everything heard | -10.6 / -15.5 |
| `dryFire` | `rifle.dry` | Empty. Reload or run | -26.6 / -27.1 |
| `flareThrown` | `flare.throw` | You threw a flare | -24.0 / -24.2 |
| `footstep` (walk; a crouch is silent) | `step.walk` at 0.4 | You are walking, and heard | -36.7 / -41.5 |
| `refilled` | `station.refill` | Rounds and flares topped up | -25.4 / -25.8 |
| `doorOpen` | `door.open` | The strongpoint door is open | -19.2 / -23.0 |
| `doorBarred` | `door.barred` | Locked. Not yet | -19.5 / -19.8 |
| `rollCall` | `radio.rollCall` | Your detail answering you | -21.7 / -21.7 |
| `ended` | `sting.ending` | It is over | -20.0 / -20.4 |

Silent on purpose: `animalLooks` and `pairLooks` (the eating stopping is the look), `riskTaken` (R39's seat; it played the refusal with every day's chime until round three), `noise` of any kind but a relay's (its sound is the act's own), `strikeEnd`, `keepersCaught`, `holdProgress` (the hold is heard from the scene).

### Round three, measured

- **Eating is a place.** A tyrannosaurus eating, alone, loudest moment / integrated: 10 m -20.5 / -32.2, 20 m -27.5 / -39.1, 40 m -34.0 / -45.5, 60 m -37.5 / -49.2, 80 m -39.8 / -51.5 LUFS (`render.ts scene eat:10m eat:20m eat:40m eat:60m eat:80m`). Until round three it was the same three-second sample every three seconds, cut off past 25 m: 10 m -26.4 / -30.7, 20 m -30.5 / -34.7, nothing at 40 m. Three minutes at 20 m (`node tools/sound/repeat.ts`): no period (most alike at 41.9 s, r 0.14), the longest stretch that comes back exactly 0.32 s, its 1 s levels from -63.6 to -39.7 dB (10th to 90th percentile); before, a wall from -42.0 to -38.6. Its head coming up (`eat:up`): the voice is cut in 30 ms, the night's reverb rings about a second.
- **A pack is never twice the same.** The same recorded night (`record.ts hit careful 1 firstTimer`, `render.ts timeline --played`), seeds 1, 2, 3, its first four warnings: huff, hiss, rattle, hiss / huff, rattle, huff, clack / huff, hiss, hiss, hiss; before round three every one was the hiss. Two packs on the same seed (`pack:found:1`, `pack:found:2`): hiss, rattle, rattle, clack / hiss, rattle, hiss, hiss, each pack a different pitch (up to 260 cents) and rattle.
- **The horn no longer masks the warning.** Horn and a roused pack's first warnings in the same instant, the warning against the horn by octave in the first second (`band.ts`, `.audit` smr): 1 kHz -14.1 dB before, -1.8 after; 2 kHz -4.1, +1.8; 4 kHz +7.6, +13.3. The horn ducks by 16 dB under any warning, call, chitter or tell and comes back over 0.8 s.
- **Hands at work.** Holding E 1.5 m from a box on a 45 s hold (`hold:relay`, 0.5 s steps): -30 LUFS at the start, rising to -24 by a share of 0.49; let go and it is back to the night's -36 within one step.
- **A death is a death.** `player.die` rendered on two seeds: its 10 ms envelope differs by at most 0.79 dB (mean 0.17): the same sound. The scripted death (`scene death`, 0.2 s steps): the bite at -17 to -14, the ears ringing under the duck at -31, the waking at the red beat at -25 to -19 over the ducked night.
- **By day**, a day begun in a seat no longer plays the refusal with the chime (regression test in `src/game/sound/sound.test.ts`).

## How to hear it without ears

```
node tools/sound/render.ts samples [match]          # each sound alone, volume 1, 6 m ahead
node tools/sound/render.ts scene day-seed day-open cut night sprint death
node tools/sound/render.ts parts [match]            # the beds part by part, and ten minutes of the day (--step 0.2)
node tools/sound/record.ts cut|night|death|hit [persona] [seed] [profile]
node tools/sound/render.ts timeline .audit/sound/play/<recording>.json --cues
node tools/sound/compare.ts <before dir> <after dir> [--markdown]   # the sounds that carry meaning, both readings
node tools/sound/tune-report.ts [minutes] [growth] [seed]           # the tune read as music
node tools/sound/events.ts <name.meter.json> [rise]                 # what stands out of a bed, and how often
node tools/sound/record.ts hit [persona] [seed] [profile]           # the 20 s before the night's first blow, whoever takes it
node tools/sound/render.ts scene eat:20m eat:3min eat:up hold:relay pack:found:1 ... --played   # round three's scenes (MEASURES), and what the engine played
node tools/sound/repeat.ts <file.wav>...                            # how much a long render repeats itself
node tools/sound/band.ts <from s> <to s> <file.wav>...              # octave levels in a window (one sound heard through another)
node tools/sound/scene-json.ts <scene> <out.json>                   # a scene as a timeline file, to render the same scene on an older build
```

`render.ts` runs the game's own engine (`src/game/sound/engine.ts`) through an OfflineAudioContext in headless Chromium. It advances the engine in 50 ms slices, the same way the frames drive it live, and writes `<name>.wav` and `<name>.meter.json` under `.audit/sound/` (git-ignored). `record.ts` plays the real rules in Node with the scripted players. For each advance it records the cues the screen would start, the scene the beds hear and where you stand. The page `test/sounds.html` (built with the game, behind the test door, linked from nowhere) plays the same samples and scenes in a browser.

The meter (`tools/sound/meter.ts`, tested in `meter.test.ts`) reports these readings:
- **LUFS**: the integrated loudness (BS.1770, K-weighted, gated). `max` is the loudest 400 ms moment.
- **peak**: the sample peak in dBFS.
- **attack**: the time from the first sound to within 3 dB of the loudest moment.
- **band**: the octave band with the most energy.
- **side**: the left/right level difference in dB. Positive is right.
- **rough**: how much the envelope flutters at about 40 Hz, from 0 (smooth) to 1 (a rasp).
- **small**: the same loudness through a laptop's speakers. The meter runs the render through a fourth-order high-pass at 200 Hz and a one-pole roll-off above 10 kHz, then reads it again. Through that filter a 100 Hz tone loses 24 dB, a 50 Hz tone 40 dB, a 1 kHz tone nothing and a 12 kHz tone 3 dB (`meter.test.ts`).

The limiter sits at -4 dBFS. No render here clipped.

## On a laptop's speakers

A sound that carries meaning holds on a laptop when its loudest moment through the small-speaker filter is within 6 LU of its loudest moment as it is (`tools/sound/compare.ts`, `MOST_LOST`). In round one, 18 of these sounds lost more than 6 LU. Now none does. "Before" is trunk d15f3ba's sounds, rendered through the same meter. "After" is this branch. The values are the loudest 400 ms, in LUFS, each sound alone at volume 1 and 6 m ahead (the beds standing still), from `node tools/sound/render.ts samples` and `parts`, then `node tools/sound/compare.ts`.

| sound | before | before, laptop | after | after, laptop | lost |
|---|---|---|---|---|---|
| part.night | -28.3 | -28.5 | -27.8 | -28.3 | 0.4 |
| part.night_floor | -48.3 | -63.8 | -41.9 | -43.9 | 2.0 |
| part.night_wind | -42.7 | -43.7 | -38.1 | -39.1 | 1.1 |
| part.night_insects | -37.3 | -38.0 | -35.8 | -36.5 | 0.7 |
| part.night_calls | -28.1 | -28.6 | -26.2 | -28.7 | 2.5 |
| part.day | -26.5 | -26.8 | -27.8 | -28.0 | 0.1 |
| part.day_tune | -28.8 | -29.1 | -29.2 | -29.8 | 0.6 |
| part.day_crowd | -30.1 | -30.4 | -32.7 | -33.9 | 1.3 |
| part.day_birds | -35.6 | -36.1 | -34.9 | -35.5 | 0.6 |
| part.day_breeze | -38.5 | -38.7 | -35.3 | -37.6 | 2.3 |
| part.day_calls | -37.9 | -38.0 | -34.4 | -36.9 | 2.5 |
| part.day_events |  |  | -27.5 | -27.7 | 0.2 |
| part.day_shore |  |  | -36.0 | -38.7 | 2.7 |
| animal.hiss_velociraptor | -14.3 | -15.9 | -14.3 | -15.9 | 1.6 |
| animal.hiss_right-30m | -18.1 | -18.8 | -18.1 | -18.8 | 0.7 |
| relay.on_at-8m | -11.4 | -11.8 | -11.4 | -11.8 | 0.4 |
| player.die | -16.0 | -19.7 | -16.0 | -19.7 | 3.7 |
| door.open | -18.8 | -35.3 | -19.2 | -23.0 | 3.8 |
| door.barred |  |  | -19.5 | -19.8 | 0.3 |
| station.save | -22.0 | -34.4 | -23.8 | -28.6 | 4.8 |
| sting.strike | -17.1 | -23.1 | -17.1 | -22.8 | 5.7 |
| step.walk_paving | -39.0 | -45.4 | -36.7 | -41.5 | 4.8 |
| step.sprint_paving | -36.9 | -44.2 | -34.4 | -39.3 | 5.0 |
| step.walk_grass | -37.7 | -38.8 | -37.7 | -38.8 | 1.0 |
| animal.charge_triceratops | -18.3 | -27.5 | -19.3 | -21.1 | 1.8 |
| animal.call_compy | -21.0 | -21.2 | -21.0 | -21.2 | 0.2 |
| animal.call_gallimimus | -22.6 | -22.7 | -22.6 | -22.7 | 0.1 |
| animal.call_velociraptor | -22.1 | -22.2 | -22.1 | -22.2 | 0.1 |
| animal.call_dilophosaurus | -21.8 | -21.9 | -21.8 | -21.9 | 0.1 |
| animal.call_stegosaurus | -21.3 | -21.8 | -21.3 | -21.8 | 0.5 |
| animal.call_triceratops | -21.2 | -21.5 | -21.2 | -21.5 | 0.3 |
| animal.call_diplodocus | -19.9 | -37.2 | -18.5 | -24.3 | 5.8 |
| animal.call_tyrannosaurus | -18.1 | -33.8 | -17.8 | -21.3 | 3.5 |
| animal.step_compy | -21.9 | -45.0 | -34.0 | -34.4 | 0.4 |
| animal.step_gallimimus | -21.9 | -45.0 | -29.1 | -30.6 | 1.5 |
| animal.step_velociraptor | -21.9 | -45.0 | -29.4 | -31.2 | 1.9 |
| animal.step_dilophosaurus | -21.9 | -45.0 | -27.1 | -29.2 | 2.1 |
| animal.step_stegosaurus | -21.9 | -45.0 | -19.5 | -22.5 | 3.0 |
| animal.step_triceratops | -21.9 | -45.0 | -20.3 | -22.0 | 1.7 |
| animal.step_diplodocus | -21.9 | -45.0 | -20.6 | -24.3 | 3.7 |
| animal.step_tyrannosaurus | -21.9 | -45.0 | -20.3 | -26.3 | 5.9 |
| animal.hurt_compy | -23.4 | -23.5 | -22.4 | -22.8 | 0.4 |
| animal.hurt_gallimimus | -24.5 | -24.6 | -19.6 | -19.7 | 0.1 |
| animal.hurt_velociraptor | -24.2 | -24.3 | -23.4 | -23.5 | 0.1 |
| animal.hurt_dilophosaurus | -24.9 | -25.0 | -23.5 | -23.6 | 0.2 |
| animal.hurt_stegosaurus | -25.5 | -25.6 | -22.4 | -23.5 | 1.1 |
| animal.hurt_triceratops | -25.6 | -25.6 | -25.1 | -25.7 | 0.6 |
| animal.hurt_diplodocus | -26.0 | -26.1 | -21.4 | -26.2 | 4.8 |
| animal.hurt_tyrannosaurus | -26.0 | -26.1 | -17.4 | -20.8 | 3.4 |
| animal.die_compy | -19.1 | -19.1 | -20.7 | -20.9 | 0.2 |
| animal.die_gallimimus | -20.2 | -20.3 | -20.5 | -20.6 | 0.1 |
| animal.die_velociraptor | -20.0 | -20.1 | -20.0 | -20.0 | 0.1 |
| animal.die_dilophosaurus | -20.6 | -20.7 | -22.1 | -22.3 | 0.2 |
| animal.die_stegosaurus | -21.5 | -21.7 | -16.8 | -19.6 | 2.8 |
| animal.die_triceratops | -21.5 | -21.7 | -17.1 | -18.6 | 1.5 |
| animal.die_diplodocus | -21.8 | -22.0 | -17.5 | -21.3 | 3.8 |
| animal.die_tyrannosaurus | -21.8 | -22.0 | -17.2 | -22.2 | 4.9 |

What changed to get there:
- Each of the eight footfalls now has its own body in the 150 to 1400 Hz range, plus the things it shakes (see the footfalls below). Round one had one footfall for all eight, a 52 to 26 Hz thump that lost 23 LU.
- The diplodocus now has a moan through two formants under its hum, and the tyrannosaur a chest buzz over its 46 Hz bellow.
- The door's panel now knocks at 260 Hz under its 70 Hz thunk.
- The station's hum is a sawtooth through a low-pass, not a triangle.
- Your heel on paving is now at 190 Hz, not 110 Hz.
- Under the night's 70 Hz floor there is now the sea on the island's reef, far off: a wave every 6 to 11 s in a 230 to 480 Hz band. The night's bus went from 0.7 to 0.85, and the wind's gain from 0.14 to 0.17.

## Real play (careful, seed 1, the first-timer at night)

From `node tools/sound/record.ts <window> careful 1 firstTimer` on this branch (main a66b489), then `node tools/sound/render.ts timeline <recordings> --cues`. That command ran once through trunk d15f3ba's sounds (before) and once through this branch's (after). Both get the same recording.

| window | before LUFS / laptop | after LUFS / laptop | what changed |
|---|---|---|---|
| the first two minutes | -30.9 / -32.4 | -28.2 / -29.3 | The seed round now has a melody: a marimba playing a phrase and resting a phrase. Before, it was a broken chord alone. Each placement reads -22 to -25 against -25 to -32 before it. |
| a minute of day two | -26.9 / -27.3 | -28.3 / -28.5 | The crowd is 5 dB quieter and swells and settles. The day's chime and crowd read -18.8, and the till reads -18.3. |
| the cut and the minute after | -26.0 / -28.7 | -26.0 / -27.8 | On a laptop, the claw (roar, door and charge) reads -16.5, where before it read -20.3. The bite's roar is still placed hard left (-9.9 dB). |
| a minute of night | -37.4 / -40.1 | -35.2 / -37.2 | Walking reads -31 and standing still -35 to -37 (before: -33, and -38 to -40). On a laptop, standing still reads -37 to -39 (before: -40 to -42). |
| a death with its warning | -15.0 / -16.6 | -15.0 / -16.5 | On current main the pack breaks at 18.5 s: a roar and five calls within 0.4 s, reading -11. A shot kills a raptor at 19.7 s, and your death at 20.0 s reads -16 against those -11. The duck takes the world down after it. |

The death that lands under a pack's five calls is a finding, not a fix: see "What a meter cannot judge".

## Ten minutes of the day

The tune is a run of songs written by `src/game/sound/score.ts` and read as music by `node tools/sound/tune-report.ts 10 <growth> <seed>`. Round one's numbers come from the same report run on round one's algorithm before it was replaced.

| ten minutes, seed 1 | round one | now |
|---|---|---|
| open park (growth 1): longest melody heard twice note for note | 2 bars | 3 bars (seeds 2 and 3: 2 and 3) |
| open park: longest stretch of everything heard twice | 2 bars | 1 bar |
| open park: different bars of accompaniment | 67 | 154 |
| open park: melody instruments | celesta only | celesta 64 bars, flute 80, musette 76, marimba 22 |
| open park: keys | F only | 7 (F, G, E flat, A flat, and the B and C themes' keys) |
| open park: themes | a new motif each section, none returning | 10 themes over 16 sections, each A returning varied |
| open park: rests | 40 bars, longest 20 s | 83 bars, longest 25 s |
| seed round (growth 0.15): melody | none | marimba, 118 bars, a phrase and a rest |
| seed round: longest stretch heard twice | 20 bars (six bars of broken chord, round and round) | 5 bars |

An hour (`tune-report.ts 60 1 1`): the longest stretch heard twice exactly is 6 bars, and 1 of 329 phrases comes back note for note. `tools/sound/tune-report.test.ts` holds ten minutes of an open park to at most 3 bars of exact repeat, at least three instruments and three keys, themes that return, and a rest of at least 10 s. It also holds the seed round to a melody of its own.

Between the tune's notes the day now has small events of its own: a child's shout of delight, a camera shutter, a far cheer at a pen, and gulls, each one every 5 to 14 s. There are also the island's shore, with waves every 6 to 11 s, and a crowd that swells and settles. Round one's crowd was a flat wall at -30. The test renders ten minutes of an open park without the tune (`render.ts parts ten-park --step 0.2`, then `events.ts`), and counts as an event each moment that rises 2 LU over the median of the ten seconds before it. Round one has 0 such events in ten minutes. Now there are 85, with a median gap of 6.2 s and a longest gap of 21.4 s. At a rise of 3 LU there are 54 (median gap 9.6 s, longest 52 s). Ten minutes of the whole day reads -31.2 LUFS (-31.7 on a laptop), and -34.1 without the tune.

The day is placed by the screen as far as the builder's view tells: by `BuilderView.opening`, the ground the camera frames (`scene.ts` `onScreen`). A pen in a close view is louder (up to 2.5 times) and calls 4 times as often as one off screen. A pen off screen is fainter and is heard to its side. The waves are as near as the framed ground comes to the coast, and never under 0.15. Zooming and panning by hand change nothing until the builder's view gives its camera (asked in `asks/builder.md`).

## Scripted scenes

`node tools/sound/render.ts scene day-seed day-open cut night sprint death`. Each row gives round one's integrated LUFS, then this round's integrated LUFS, then this round's reading on a laptop:

| scene | LUFS, round one | LUFS now | laptop now | the sentence to check |
|---|---|---|---|---|
| day-seed | -32.5 | -30.0 | -31.3 | Before the park opens: birds, a breeze, the shore, the marimba's melody, and clicks and set-downs as you build. There is no crowd. |
| day-open | -26.4 | -27.9 | -28.1 | The open park: a crowd that murmurs, swells and laughs, the tune, gulls, a child, a shutter, a far cheer, and an animal's far call now and then. |
| cut | -22.6 | -22.8 | -25.9 | The tune stops in the middle of a bar with the claw. A dry close room follows, then the open night. |
| night | -34.6 | -34.0 | -35.7 | Wind, crickets and the far sea, with far calls. A hunter comes within 26 m and the insects hush, but the floor stays. |
| sprint | -30.9 | -30.8 | -32.0 | Sprinting steps on paving, with breath that builds over about 4 s and eases when you stop. |
| death | -18.2 | -18.1 | -19.8 | A hiss from the left, then nearer hisses, then your death over a ducked world. |

The beds alone (`render.ts parts`), standing still, integrated LUFS (laptop): the night -36.4 (-37.6); its floor -44.9 (-48.7), wind -41.9 (-43.2) and crickets -40.8 (-41.5). The day at growth 1 with 120 guests -30.5 (-30.8): the tune -32.8, the crowd -36.9, the events -31.3, the birds -39.9, the shore -44.1 (at 0.4 of the coast).

## Each sound

`node tools/sound/render.ts samples` (output kept in `.audit/sound/samples-5.txt`). Each sound plays at volume 1, 6 m ahead, in a quiet scene with its own space.

### The animals (the same voices by day, far off, and by night)

Each animal's call has its own shape, not only its own pitch: a different attack, roughness and band.

| call | max LUFS | attack | band | rough | the sentence to check |
|---|---|---|---|---|---|
| compy | -21.0 | 0 ms | 2 kHz | 0.92 | A quick run of bright chirps. |
| gallimimus | -22.6 | 10 ms | 1 kHz | 0.45 | A honk with a bird's lift at the end, like a goose. |
| velociraptor | -22.1 | 5 ms | 1 kHz | 0.85 | A barking rasp that rattles. |
| dilophosaurus | -21.8 | 90 ms | 250 Hz | 0.13 | A soft warble that rises and falls, smooth and strange. |
| stegosaurus | -21.3 | 210 ms | 500 Hz | 0.53 | A low grunt that comes in two pushes. |
| triceratops | -21.2 | 366 ms | 500 Hz | 0.33 | A bellow like a cow's, slow to build. |
| diplodocus | -18.5 | 636 ms | 63 Hz | 0.20 | A long, slow rumble with a moan in its long throat (310 and 640 Hz), which is what a laptop plays of it. |
| tyrannosaurus | -17.8 | 331 ms | 63 Hz | 0.28 | A deep growling call with a buzz in the chest (up to 650 Hz), which a laptop plays when it cannot play the 46 Hz. |

Roars are each animal's angry call. They read 2 to 5 LU louder than its call. The T-rex's roar is the loudest of them at -13.9 (-17.5 on a laptop).

| sound | max LUFS | band | the sentence to check |
|---|---|---|---|
| animal.hiss | -14.1 to -14.4 | 4 kHz | A hiss that rises for about 0.4 s, holds a breath and is cut off, with a fast rattle in the throat under it. Smaller animals hiss higher. Placed: at 4 m right the side is +17.1 dB, at 12 m left -14.4 dB, at 30 m right -18.1 LUFS and +8.9 dB. Behind you it is duller (-12.9, centred). |
| pack.chitter | -22 to -28 | 2-4 kHz | Several small throats clicking fast, with short rising squeals. It is quieter than a hiss. |
| animal.charge | -19.3 | 250 Hz | The charging animal's own footfalls, coming faster and louder over 0.8 s, over a swelling rumble, with a breath at the end. |
| animal.hurt | -17 to -25 | its call's | Its own angry call, bent up and cut short (0.14 s for the compy, 0.6 s for the diplodocus), and its feet scuffing. |
| animal.die | -17 to -22 | its call's | Its own call, drawn out and falling 5 to 8 semitones as it lets go, then its body down: its own footfall, heavier. |
| animal.feed | -24 to -28 | 500 Hz | New. Three seconds of chewing, tearing and the odd bone cracking, slower and lower for a bigger animal: R89's feeding animal and R91's fed killer, heard before they are seen. |

Each animal's footfall (`FOOTFALLS` in `src/core/data/sound.ts`), at volume 1 and 6 m. These replace round one's single 52 to 26 Hz thump, which all eight shared (-21.9 as it is, -45 on a laptop):

| footfall | max LUFS (laptop) | the sentence to check |
|---|---|---|
| compy | -34.0 (-34.4) | Two little feet pattering, a claw's tick and a rustle of leaves. |
| gallimimus | -29.1 (-30.6) | A runner's light thud, a toe's scrape and a little grit. |
| velociraptor | -29.4 (-31.2) | A soft padded landing, then the sickle claw tapping twice. |
| dilophosaurus | -27.1 (-29.2) | A padded step through the fronds, the leaves shivering. |
| stegosaurus | -19.5 (-22.5) | A heavy pair of feet, fore and hind, and its plates knocking. |
| triceratops | -20.3 (-22.0) | Horned toes striking hard on gravel, a pair, with stones kicked. |
| diplodocus | -20.6 (-24.3) | A blow the ground takes, stones skittering and the trees shaking after. |
| tyrannosaurus | -20.3 (-26.3) | A hammer of a step that rings the fences (2.3 kHz) and shakes loose debris. |

### The night's other sounds

| sound | max LUFS | the sentence to check |
|---|---|---|
| relay.on (the horn) | -11.4 at 8 m, volume 2.5 | A horn that spins up, blares on two sour tones a minor third apart (233 and 277 Hz) and stops. It is placed where the relay is (side +4.0 dB) and is the loudest thing in the night. |
| player.die | -16.0 | A gasp cut off by a crunch with bone cracking in it and a low thud. The rest of the world drops to 18 % for 1.3 s under it. |
| member.shout | -19.0 | A wordless shout of two syllables in a person's register. |
| member.die | -19.1 | A cry that wavers and falls. |
| door.open | -19.2 (-23.0 on a laptop) | A heavy door: a wobbling scrape, then the panel's knock (260 Hz) over the thunk, and a clank. |
| door.barred | -19.5 (-19.8) | New. R90: the strongpoint's door tried. The handle gives, then the bar jumps four times in its iron brackets and holds. |
| step.walk / step.sprint, your own | -28.7 / -26.4 | Paving is a hard tap with a 190 Hz heel. Grass is a soft swish (4 kHz). A sprint is heavier and quicker. |
| step.walk / step.sprint, placed far | -37 to -39 | The same steps, heard from someone else. |
| breath | -31 to -27 over 4 s | Your breath only while you sprint, quickening the longer you run. |
| rifle.shot | -10.6 | A sharp crack over a low boom (peak -0.7 dBFS, under the limiter). |
| rifle.dry | -26.6 | A dry click. |
| rifle.reload | -23.9 | Two clicks with a short metal slide between them. |
| flare.throw / flare.burn | -24.0 / -23.9 | A whoosh that falls in pitch, then a bright hiss (8 kHz) with pops that holds. |
| station.save / station.refill | -23.8 / -25.4 | Bolts shot home, then a low warm hum (a sawtooth through a low-pass) that swells and fades. The refill is a quick rattle. |
| radio.chatter / radio.rollCall | -22.1 / -21.7 | A squelch, then a wordless, wavering voice through a narrow, distorted band. The roll call starts with a beep. |
| sting.strike / sting.ending | -17.1 / -20.0 | A sour low chord (55 to 87 Hz) that swells over a heavy footfall for the strike. For the end, three soft notes rise (G3, D4, G4). |

### The day

| sound | max LUFS | the sentence to check |
|---|---|---|
| ui.click | -28.0 | A small, short click with a little body. |
| ui.place | -25.1 | A set-down: a tick, a soft falling thump and a knock, then small settling ticks. |
| ui.refuse | -25.0 | Two soft falling notes (G4, E4), not a buzzer. |
| ui.cash | -21.2 | A till: the drawer, its bell and a coin. |
| ui.card | -21.8 | A light two-note marimba rise (C5, G5). |
| park.chime | -19.7 | The park's three-note chime, G5, E5, C5. |
| park.crowd | -24.2 | Nine voices murmuring "oh" together, swelling and falling. |
| park.siren | -20.2 | The console's two-tone alarm (620 and 830 Hz), a park's alarm and nothing more. |
| park.ambience | -30.2 | The crowd's bed alone. |

The day's bed (`src/game/sound/beds.ts`) has these parts:
- Birds sing about 0.55 times a second, brighter when near.
- A breeze moves through the trees.
- A crowd grows with the guests on the walk (full at 120). It swells and settles every 3 to 9 s, and it is silent before the park opens.
- The park's small events come one every 5 to 14 s: a child's shout of delight, a camera's shutter and its film winding on, a far cheer at a pen, and gulls. The guests' events start only once the park is open.
- The island's shore: waves wash in every 6 to 11 s and break into foam. They are as loud as the view is near the coast, and never below 0.15 of that.
- Far animal calls come every 18 to 45 s, from the pens. A pen in view calls 4 times as often and is louder the closer the view.

The tune (`src/game/sound/score.ts` writes it, and `tune.ts` plays it) is a waltz at 100 bpm. It is a run of songs, each with three themes in the order A B A C A:
- A is in the song's key. The songs take the keys F, G, E flat and A flat in turn.
- B is a fourth below.
- C is a fourth above, with another instrument on the melody.

A section is four phrases: the theme, then the theme varied or answered, then a cadence home. Each section takes one of five accompaniments, and never the same one twice running: a broken chord, a held chord, a skip, an oom-pah, or rolling quavers. The melody is played on the marimba in the seed round, with a phrase played and a phrase rested. Once the park is being built it can move to the celesta, and once the park is open to the flute or the musette. The bass walks between root and fifth. Bells double the melody on a section's third phrase from growth 0.6, and the shaker joins from 0.75. After 45 % of sections the tune rests for 6 to 14 bars.

### The cut and the night's beds

The tune stops dead with the claw, with a 4 ms ramp, in whatever bar it is in. The dome and the tunnel get a close room with a low hum and an electrical spark. Outside, the night has these parts:
- Wind with a thin whistle.
- Crickets that sing for 6 to 18 s and rest for 4 to 16 s. They hush within 26 m of a hunter and take 7 s to come back.
- Far calls from 35 m and beyond.
- The park's own things, heard broken once each: the tannoy chime, detuned, within 45 m of the visitor center, and a turnstile within 30 m.
- A floor of low air and, far off, the sea on the island's reef (a wave every 6 to 11 s, 230 to 480 Hz, which a laptop plays), so the silence is never digital silence.
- An animal that falls is heard where it fell, in its own voice. Round one heard every death unplaced, in the raptor's voice (regression test in `src/game/sound/scene.test.ts`).
- R91: what killed you twice is heard feeding where it is. R89's look after the bite is silent on purpose.

## What a meter cannot judge

- Whether the crowd sounds like people, and whether the child, the cheer and the gull read as what they are.
- Whether the shout and the radio read as voices.
- Whether the songs are pleasant after an hour, and whether the musette sounds like a fairground accordion or like a buzzer.
- Whether each animal's call, footfall, hurt and death fit how it looks.
- On current main, a pack's break before a death: five calls within 0.4 s read -11, and your death after them reads -16. The order of the cue volumes (horn, then hiss, then death) is the rulings', so the death lands only by the duck. Someone should listen and decide whether the death needs to be louder than a pack's calls.

These need ears.
