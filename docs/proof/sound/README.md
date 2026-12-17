# The park's sound, measured

Every sound in Dinopark is made in WebAudio while it plays: there are no audio files and no samples. This page lists each sound with the meter readings of its render and one sentence that says what a listener hears. A person with ears can check that sentence against the render.

## How to hear it without ears

```
node tools/sound/render.ts samples [match]          # each sound alone, volume 1, 6 m ahead
node tools/sound/render.ts scene day-seed day-open cut night sprint death
node tools/sound/record.ts start|day2|cut|night|death [persona] [seed] [profile]
node tools/sound/render.ts timeline .audit/sound/play/<recording>.json --cues
```

`render.ts` runs the game's own engine (`src/game/sound/engine.ts`) through an OfflineAudioContext in headless Chromium. It advances the engine in 50 ms slices, the same way the frames drive it live, and writes `<name>.wav` and `<name>.meter.json` under `.audit/sound/` (git-ignored). `record.ts` plays the real rules in Node with the scripted players. For each advance it records the cues the screen would start, the scene the beds hear and where you stand. The page `sounds.html` (built with the game, linked from nowhere) plays the same samples and scenes in a browser.

The meter (`tools/sound/meter.ts`, tested in `meter.test.ts`) reports these readings:
- **LUFS**: the integrated loudness (BS.1770, K-weighted, gated). `max` is the loudest 400 ms moment.
- **peak**: the sample peak in dBFS.
- **attack**: the time from the first sound to within 3 dB of the loudest moment.
- **band**: the octave band with the most energy.
- **side**: the left/right level difference in dB. Positive is right.
- **rough**: how much the envelope flutters at about 40 Hz, from 0 (smooth) to 1 (a rasp).

The limiter sits at -4 dBFS. No render here clipped.

## Real play (careful, seed 1, the first-timer at night)

From `node tools/sound/record.ts <window> careful 1 firstTimer`, then `node tools/sound/render.ts timeline .audit/sound/play/*.json --cues` (output kept in `.audit/sound/play-render-5.txt`). The loudness list has one value per second.

| window | length | LUFS | max | peak | what the meter shows |
|---|---|---|---|---|---|
| the first two minutes | 119.8 s | -30.9 | -21.6 | -8.8 | A bed of -32 to -35, birds and a breeze with the tune's bass and marimba. Each placement reads -24 against -31 to -34 before it, and the cards -21.6. No crowd before the park opens. |
| a minute of day two | 60.0 s | -26.9 | -18.1 | -10.4 | A steady -27/-28 with the crowd and the full tune. The day's chime and crowd swell read -18 to -20. The till at the day's end reads -18. |
| the cut and the minute after | 60.0 s | -26.0 | -13.6 | -2.0 | The IPO card's tune at -28. The claw at 9.0 s (roar and door) reads -13.8, and the tune stops under it. The room runs -23 to -27 with the chitter. A door is slammed at 18 s. The bite's roar is placed left (-10.1 dB side) at -14.6. The roll call reads -21. Then the night's floor at -33. |
| a minute of night | 59.9 s | -37.4 | -30.0 | -19.6 | -33 while walking (your steps and the wind), -38 to -40 standing still. A far call reads -30 once. |
| a death with its warning | 23.8 s | -15.0 | -10.8 | -0.7 | The bed at -34 to -39. The pack's warning starts at 7.4 s: two hisses at most, each followed by a rest, measured as -19 to -21 dB RMS in 0.1 s windows with gaps to -32. Your death at 20.0 s reads -12 dB RMS, the loudest moment after the first hiss. The ducked world after it reads -44. |
| a death (thrill-seeker) | 23.8 s | -16.2 | -12.5 | -4.8 | The bed at -33. The hisses from 15.7 s read -13 to -15. The death reads -16 LUFS and is followed by the ducked world at -40. |

The death's LUFS (-16) reads lower than the hisses (-13), because K-weighting favours the hiss's 4 kHz band. In plain RMS the death is the louder of the two.

## Scripted scenes

`node tools/sound/render.ts scene day-seed day-open cut night sprint death` (output kept in `.audit/sound/scenes-5.txt`):

| scene | LUFS | max | the sentence to check |
|---|---|---|---|
| day-seed | -32.5 | -21.6 | Before the park opens: birds, a breeze, the tune's two lowest layers, and clicks and set-downs as you build. There is no crowd. |
| day-open | -26.4 | -19.2 | The open park: a crowd that murmurs and sometimes laughs, the full waltz with bells and shaker, and a far animal call now and then. |
| cut | -22.6 | -14.0 | The tune stops in the middle of a bar with the claw. A dry close room follows, then the open night (the readings drop to -45 at 22 s). |
| night | -34.6 | -27.3 | Wind and crickets with far calls. At 49 s a hunter comes within 26 m and the insects hush to a floor at -46. |
| sprint | -30.9 | -27.5 | Sprinting steps on paving, with breath that builds over about 4 s (-31 to -27) and eases when you stop. |
| death | -18.2 | -14.0 | A hiss from the left (side -7.1 dB), then nearer hisses, then your death over a ducked world. |

The bare beds, rendered alone: night -39.4 LUFS (the crickets' band is 4 kHz), room -29, day at growth 0 -34.8, at growth 1 -30.9, at growth 1 with 120 guests -29.5. Five minutes of the full day read -28.3 integrated, with dips to -29 or -30 when the tune rests.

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
| diplodocus | -19.9 | 621 ms | 63 Hz | 0.19 | A long, slow rumble, felt more than heard. |
| tyrannosaurus | -18.1 | 341 ms | 63 Hz | 0.47 | A deep growling call with a throat in it. |

Roars are each animal's angry call. They read 2 to 5 LU louder than its call. The T-rex's roar is the loudest of them at -13.7.

| sound | max LUFS | band | the sentence to check |
|---|---|---|---|
| animal.hiss | -14.1 to -14.4 | 4 kHz | A hiss that rises for about 0.4 s, holds a breath and is cut off, with a fast rattle in the throat under it. Smaller animals hiss higher. Placed: at 4 m right the side is +17.1 dB, at 12 m left -14.4 dB, at 30 m right -18.1 LUFS and +8.9 dB. Behind you it is duller (-12.9, centred). |
| pack.chitter | -22 to -28 | 2-4 kHz | Several small throats clicking fast, with short rising squeals. It is quieter than a hiss. |
| animal.step | -21.9 | 63 Hz | A heavy footfall: a falling thud with a little crunch. |
| animal.charge | -18.3 | 63 Hz | Footfalls coming faster and louder over 0.8 s, over a swelling rumble, with a breath at the end. |
| animal.hurt | -23 to -26 | 1 kHz | A short yelp that falls. |
| animal.die | -19 to -22 | 500 Hz | A cry that falls, then the body's thud. |

### The night's other sounds

| sound | max LUFS | the sentence to check |
|---|---|---|
| relay.on (the horn) | -11.4 at 8 m, volume 2.5 | A horn that spins up, blares on two sour tones a minor third apart (233 and 277 Hz) and stops. It is placed where the relay is (side +4.0 dB) and is the loudest thing in the night. |
| player.die | -16.0 | A gasp cut off by a crunch with bone cracking in it and a low thud. The rest of the world drops to 18 % for 1.3 s under it. |
| member.shout | -19.0 | A wordless shout of two syllables in a person's register. |
| member.die | -19.1 | A cry that wavers and falls. |
| door.open | -18.8 | A heavy door: a wobbling scrape, then a thunk and a clank. |
| step.walk / step.sprint, your own | -31.0 / -28.9 | Paving is a hard tap (125 Hz). Grass is a soft swish (4 kHz). A sprint is heavier and quicker. |
| step.walk / step.sprint, placed far | -37 to -39 | The same steps, heard from someone else. |
| breath | -31 to -27 over 4 s | Your breath only while you sprint, quickening the longer you run. |
| rifle.shot | -10.6 | A sharp crack over a low boom (peak -0.7 dBFS, under the limiter). |
| rifle.dry | -26.6 | A dry click. |
| rifle.reload | -23.9 | Two clicks with a short metal slide between them. |
| flare.throw / flare.burn | -24.0 / -23.9 | A whoosh that falls in pitch, then a bright hiss (8 kHz) with pops that holds. |
| station.save / station.refill | -22.0 / -25.4 | Bolts shot home, then a low hum that swells and fades. The refill is a quick rattle. |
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
- A crowd grows with the guests on the walk (full at 120) and is silent before the park opens.
- Far animal calls come every 18 to 45 s, from the pens in the park.

The tune (`src/game/sound/tune.ts`) is a waltz at 100 bpm in F major. Its layers come in as the park grows:
- bass and marimba arpeggio from the start
- melody at 0.25
- oom-pah at 0.45
- bells at 0.6
- shaker at 0.75

It rests for 4 to 12 bars now and then. Each upper layer plays a given section with a chance of 0.7.

### The cut and the night's beds

The tune stops dead with the claw, with a 4 ms ramp, in whatever bar it is in. The dome and the tunnel get a close room with a low hum and an electrical spark. Outside, the night has these parts:
- Wind with a thin whistle.
- Crickets that sing for 6 to 18 s and rest for 4 to 16 s. They hush within 26 m of a hunter and take 7 s to come back.
- Far calls from 35 m and beyond.
- The park's own things, heard broken once each: the tannoy chime, detuned, within 45 m of the visitor center, and a turnstile within 30 m.
- A floor of low air, so the silence is never digital silence.

## What a meter cannot judge

- Whether the crowd sounds like people.
- Whether the shout and the radio read as voices.
- Whether the waltz is pleasant after ten minutes.
- Whether each animal's call fits how it looks.

These need ears.
