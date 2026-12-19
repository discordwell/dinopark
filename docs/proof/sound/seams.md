# The first half's seams (sound, round six, step 3)

Three joins are checked on tapes, each for clipping, a click at the join, and the advisor's bloop repeating as a
tic. The joins are the cut (the day's last frame to the night's first), the night's card to the morning, and the
morning to its first day. No agent can hear, so each claim names the measure that stands in for an ear:

- **Clipping:** samples at full scale (|x| at or above 0.999) within 1 s of the join, and over the whole tape.
- **A click at the join:** the loudest 5 ms of the tape above 4 kHz (a bandpass at 8 kHz, Q 0.5) within 20 ms of the join,
  in dB over the median 5 ms of the 2 s before. A step cut into a waveform shows as a broadband spike, and so
  passes this band. A bell or a chime that starts on the join also shows here.
- **A step in level:** LUFS of the last 400 ms before the join against the first 400 ms after it.
- **The advisor's tic:** how often `advisor.say` sounds, and the gaps between bloops.

## Offline tapes (the page's own voices, rendered)

`node tools/sound/fb-record.ts follower 1 cut|morning <json>` plays the follower's run on seed 1 with the
page's own sounds. `node tools/sound/render.ts timeline <json> --out <dir>` renders it through the page's engine
in headless Chromium, and `node tools/sound/seams.ts <dir> <json>...` measures it. The morning tape is the cut by
its part (the Ice Age staked, so the morning has days), with the night's last 5 s and the night's card held 8 s.
The morning then runs through its first day's end and 10 s more.

| tape | seam | at s | 400 ms before: LUFS / peak | 400 ms after: LUFS / peak | step LU | full-scale samples within 1 s | click: loudest 5 ms over 4 kHz at the join, dB over the 2 s before |
|---|---|---|---|---|---|---|---|
| cut-follower-1 | cut | 60.0 | -33.0 / -24.6 | -40.0 / -26.7 | -7.0 | 0 | -4.5 |
| morning-follower-1 | the night's card | 5.0 | -27.6 / -16.5 | -19.8 / -11.4 | +7.8 | 0 | -4.5 |
| morning-follower-1 | the morning | 13.0 | silence | silence (its bed rising) | n/a | 0 | 0.0 |
| morning-follower-1 | its first day | 29.0 | -25.1 / -16.0 | -22.2 / -13.6 | +2.9 | 0 | +5.8 |

Whole tapes: the cut tape is 70 s, with a peak of -1.3 dBFS and 0 samples at full scale. The morning tape is 45 s, with a peak of -5.3 dBFS and 0 samples at full scale. Its loudest 400 ms is -14.0 LUFS, at its first day's end: the till, a star, the chime and three mends. Measured at lane/sound 5cdd691e. The tapes, wavs and meters are in .audit/s6/seams2 (git-ignored).

What it says:

- **No clipping:** 0 samples at full scale on either tape. The loudest peak is -1.3 dBFS, on the cut tape's
  night (an animal's charge and the door).
- **No click:** at the cut and at the card, the join's 5 ms over 4 kHz is 4.5 dB under the 2 s before it. The
  morning starts from silence (0.0). At the first day the join is 5.8 dB over: that is `park.chime`, which
  starts on that frame (its bell strikes in 2 ms). It is not a cut in the waveform: the level step there is
  +2.9 LU, the chime and the crowd coming in.
- **The cut** drops 7 LU, from the park's bed to the night's quiet before its first sound. That is the design
  (round five): the night starts quiet.
- **The card** rises 7.8 LU: that is `sting.ending`, the night's last word. Then the card is quiet until it is
  read, and the morning's bed rises over FB_SOUND.morningRiseSeconds from silence. Nothing is cut off.
- **The advisor:** on round six's first tape his bloop came 0.45 s after every act (5 times in 25 s, 5 to 7 s
  apart, a tic). Now his next line after your own click is read and not announced (fbHandSounds `acted`, test
  in src/core/view/fbSounds.test.ts). He bloops for lines that come by themselves: 2 in the morning's 45 s,
  7 s apart, at a day's end.
- **Mends at a day's end:** the first tape had 9 pens mended at once, 6 s at -12 LUFS momentary. Now at most
  3 sound (DAY_VOICES.mendMost), 0.7 s apart. A mend is now at a pen built's level (day.md).

## The page itself (`fb-heard`, the built site, real clicks in real time)

`node tools/sound/fb-heard.ts 1 follower .audit/s6/heard` was run once, at lane/sound c8372f24 on dinopark-w4. It
builds the site, plays the follower's run on seed 1 in headless Chromium with real clicks at the page's own frame
rate, logs every cue the page starts, and records the page's output around the cut. The cut is marked at the
night's first drawn frame. The page's real figures:

| | figure |
|---|---|
| the run | 68 steps to the cut (the bell, day 16) |
| the cut on the tape | 66.34 s, 13.8 s after the cutting click, 0.77 s after the night's app was made |
| last 400 ms of the day | -36.4 LUFS, peak -26.0 dBFS, 0 samples at full scale |
| first 400 ms of the night | -41.3 LUFS, peak -30.3 dBFS, 0 samples at full scale (a step of -4.9 LU, down into the night's quiet) |
| the minute before the cutting click | -28.1 LUFS integrated, loudest 1 s -17.2, peak -8.0 dBFS, 0 samples at full scale |
| cues from the first screen to the cut | 236 (5 more in the night's first seconds); the night's first cue is `animal.charge`, 706 ms after its first frame |
| the advisor's bloop | 19 times in the run: 13 after a day, 4 after a card read, 2 after a click (the line changed a frame after the click). Gaps between bloops: shortest 5.7 s, median 47.8 s, longest 129 s. No tic |
| the moments of day.md's list | 20 of 21 heard. `build.stake` is silent because the follower stakes no part on seed 1 before the bell (as in round five; the optimiser's and the careful player's runs hold it) |

On the page with real frames, the cut drops less than on the offline tape (-4.9 LU against -7.0). The page's day
was already 3.4 LU quieter in its last 400 ms (-36.4 against -33.0). Neither side of the join holds a full-scale
sample.
