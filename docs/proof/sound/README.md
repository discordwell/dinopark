# The park's sound, measured

Every sound in Dinopark is made in WebAudio while it plays: there are no audio files and no samples. This page lists each sound with the meter readings of its render, as it is and through a laptop's speakers, and one sentence that says what a listener hears. A person with ears can check that sentence against the render.

## Five things to listen for first

Open `sounds.html` (built with the game, linked from nowhere). Its first row, "Listen to these first", has one button for each. Listen on the laptop's own speakers first, then on headphones.

1. **"1 · ten minutes of an open park"**. Does the waltz stay pleasant for ten minutes? Each song has three themes: A, B in another key, A again, C on another instrument, then A. The melody moves between celesta, flute, a musette and the marimba, and every so often the tune rests for 11 to 25 s so the park is heard alone. Check whether the musette sounds like a fairground accordion or like a buzzer.
2. **"2 · the park between the tune"**. A child shouting with delight, a camera shutter and its film winding on, a far cheer at a pen and gulls over the island. Check whether each one reads as what it is. The child and the cheer are formant voices and could sound like a synthesiser.
3. **"3 · the night on a laptop"**. On a laptop's speakers, are the far sea on the reef (the floor), the wind and the crickets all still there while you stand still? It should be quiet, not empty.
4. **"4 · the diplodocus walking"**. A blow the ground takes, with stones skittering and trees shaking after it. On a laptop the sub thump is gone, so check whether what is left still reads as enormous.
5. **"5 · a stegosaurus dying"**. The animal's own groan, drawn out and falling, then its body coming down. Every animal now has its own hurt and its own death. The rows `animal.hurt` and `animal.die` have all eight, and `animal.step` has all eight footfalls. Check whether each one fits how the animal looks (`docs/art/looks/brochure/herd/`, `pack/`).

## How to hear it without ears

```
node tools/sound/render.ts samples [match]          # each sound alone, volume 1, 6 m ahead
node tools/sound/render.ts scene day-seed day-open cut night sprint death
node tools/sound/render.ts parts [match]            # the beds part by part, and ten minutes of the day (--step 0.2)
node tools/sound/record.ts start|day2|cut|night|death [persona] [seed] [profile]
node tools/sound/render.ts timeline .audit/sound/play/<recording>.json --cues
node tools/sound/compare.ts <before dir> <after dir> [--markdown]   # the sounds that carry meaning, both readings
node tools/sound/tune-report.ts [minutes] [growth] [seed]           # the tune read as music
node tools/sound/events.ts <name.meter.json> [rise]                 # what stands out of a bed, and how often
```

`render.ts` runs the game's own engine (`src/game/sound/engine.ts`) through an OfflineAudioContext in headless Chromium. It advances the engine in 50 ms slices, the same way the frames drive it live, and writes `<name>.wav` and `<name>.meter.json` under `.audit/sound/` (git-ignored). `record.ts` plays the real rules in Node with the scripted players. For each advance it records the cues the screen would start, the scene the beds hear and where you stand. The page `sounds.html` (built with the game, linked from nowhere) plays the same samples and scenes in a browser.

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
