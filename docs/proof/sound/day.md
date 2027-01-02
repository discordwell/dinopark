# The first half's sounds (round five)

Stranger I played the rebuilt first half cold for 2 h 24 min and heard nothing: "`op=heard` returned nothing from the first screen to the cut, through 14 days, four breakouts and every verdict stamp. The night had sound at once" ([notes/play/first-half-i](../../play/first-half-i/README.md), finding 4).

## Why it was silent

The builder of 04 (`src/game/app/fbGame.ts`) never made a sound player. The only one on the page was the night's (`src/game/app/hooks.ts`, `createSoundPlayer`), so the engine, the day's bed, the tune and every builder cue in `src/core/view/sounds.ts` (`placed`, `dayStarted`, `dayEnded`) were reached by nothing: those cases are the old builder's events, and the new builder's flow (`src/core/view/fbFlow.ts`) raises no `GameEvent`.

The fix, in order:

- `src/game/sound/sound.ts`: one AudioContext and one engine for the page, shared by the builder, the night and the morning after. The night no longer waits for a key to be heard, and the cut is the frame the night is drawn, not the gap while it is made.
- `src/core/view/sounds.ts` `fbSoundsFor(before, after)`: what the builder's flow sounds from one frame to the next, read only from what the flow already returns (the park, the beat, the steps). `fbHandSounds` does the same for the hand and the advisor's line.
- `src/game/sound/dayScene.ts`: the builder's park as the day's bed hears it.
- `src/game/sound/builderSound.ts`: the builder's frame, heard. The builder lane's `fbGame.ts` calls it in five lines (asked in `asks/builder.md`, 20:55Z).

Regression test: `src/core/view/fbSounds.test.ts` plays the follower's first half through the flow and requires a sound at each moment below that the follower meets.

## Every moment that should sound (step 1)

Every row was silent on `f4e069f9`, the build stranger I played. "Cue" is what plays now. The frames are the stranger's.

| moment (frame) | before | what it should be | cue now |
|---|---|---|---|
| The first screen (001) | silent | Nothing can play before the first click: a browser refuses sound until the player acts. | none (the browser's rule) |
| "To work" (003) | silent | The letter put away, and the island coming up: wind, sea, birds. | `ui.card`, the day's bed begins |
| Picking a card from the palette (008) | silent | A light paper flick and a tap: in hand. | `ui.pick` |
| The hand over good ground and over refused ground (009 to 012) | silent | Barely there: a high round tock onto ground it takes, a low dull thup onto ground it refuses, only when that changes. | `hand.ok`, `hand.no` |
| Turning a pen (065 to 067) | silent | A ratchet's three teeth and the catch. | `ui.turn` |
| A click refused | silent | Two soft low wood taps, falling. | `ui.refuse` |
| Placing a pen (013) | silent | Its posts knocked in, its wire drawn, then its animal's own voice from inside. | `build.pen` |
| Placing a keeper yard (025) | silent | Two feed sacks dropped and a pail's clank. | `build.yard` |
| Placing a station (155) | silent | Set down, and its two-tone bleep coming on. | `build.station` |
| The control room (148) | silent | A heavier set-down and its consoles powering up. | `build.control` |
| The shelter (167) | silent | Set down, a flag shaken out. | `build.shelter` |
| A path or lane laid (010, 027) | silent | Gravel raked, longer for a longer path. | `build.path` |
| A move (079, 083) | silent | Slid along the ground, then set down. | `build.move` |
| A star gained (025, 079, 083) | silent | A glockenspiel's quick rise, a note for each star. | `park.star` |
| A star lost (070, 096) | silent | One soft bar note bending down. | `park.starLost` |
| A pen's card opened (047) | silent | A click. | `ui.click` |
| The park opening for a day (018) | silent | The tannoy's three-note chime and the crowd coming in. | `park.chime`, `park.crowd` |
| Guests arriving, the count rising (018, 037) | silent | Turnstiles clicking as they come through, the murmur growing with them. | the bed's turnstiles and crowd |
| The till (019) | silent | The drawer, its bell and a coin. | `ui.cash` |
| A breakout and its card (039, 221) | silent | A park's klaxon, two honks, and the crowd's gasp at the pen. No siren of the night, no roar. | `park.siren`, `park.gasp` |
| Stun (041) | silent | The dart's puff, its hit, and the crowd's relieved aah. | `day.stun` |
| Lethal | silent | One report far off, muffled, and the crowd hushed. | `day.lethal` |
| A verdict: met (020, 043) | silent | The card's stamp and the mallet alone up the major chord quickly, home high and bright. | `verdict.met` |
| A verdict: a day late (126, 298) | silent | Two knocks on one note: not yet. | `verdict.late` |
| A verdict: met a day late, for the fee (135) | silent | Done (a fifth up), then a low reed's shrug. | `verdict.metLate` |
| A verdict: two more days (226) | silent | Three knocks lower and a step up: a question. | `verdict.bridge` |
| A verdict: missed (255) | silent | Down the major scale, low and slowly, home on the low note: oh well, not doom. | `verdict.missed` |
| A new round's letter (021, 044, 136, 176, 256) | silent | The paper slid out and the party's stamp. | `ui.letter` |
| The advisor speaking (003 on) | silent | A soft bubble's bloop a moment after, never over himself. | `advisor.say` |
| The Ice Age's part staked (259) | silent | A mallet on three stakes and the rope pulled taut. | `build.stake` |
| An armoury certified (280) | silent | The certificate's stamp and a padlock. | `build.armoury` |
| The morning after | silent | A different morning: the bed rises from quiet, no tune and no crowd until the player acts, hammers where a pen mends. | the bed's morning |
| The last card | silent | A full close: the low chord rolled, a high bell over it. | `verdict.last` |
| The cut (300) | silence to noise | The day in full voice cut off the frame the night begins, its echo too; the room comes up from a hush. | (step 4) |

<!-- day table -->

Rendered by `node tools/sound/table.ts day`: each cue alone in the day's space, unplaced (as the builder plays it at the middle of the screen), a pen with its animal; each bed for its first 60 s as the builder's park makes it, at 44100 Hz. "deserves" is 1 (a verdict, the round's moment) to 5 (the hand's ticks, the bed) (src/soundpage/day.ts).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hand.ok` | It would go here | the hand onto ground it takes | the builder | 5 | 0.34 | -26.9 | -38.9 | -37.3 | -37.3 | -37.4 | 1000 | 1315 | 0 | `advisor.say` 6.4 + 4.9 | [png](day/hand.ok.png) |
| `hand.no` | Not here | the hand onto ground it refuses | the builder | 5 | 0.17 | -27.7 | -40.9 | -44.7 | -44.7 | -51.8 | 125 | 163 | 0 | `ui.click` 12.9 + 4.4 | [png](day/hand.no.png) |
| `ui.pick` | In hand | a card picked from the palette, or a pen lifted to move | the builder | 4 | 0.27 | -19.6 | -33.3 | -32.8 | -32.8 | -32.9 | 1000 | 946 | 20 | `advisor.say` 4.9 + 5.7 | [png](day/ui.pick.png) |
| `ui.turn` | Turned a quarter | R, or the Turn button, with something in hand | the builder | 4 | 0.38 | -24.0 | -36.5 | -35.3 | -35.0 | -35.4 | 250 | 314 | 85 | `move.seal` 3.9 + 10.9 | [png](day/ui.turn.png) |
| `ui.refuse` | Refused | a click the rules refuse | the builder | 4 | 0.41 | -15.1 | -27.2 | -25.6 | -25.0 | -25.1 | 500 | 364 | 95 | `build.shelter` 7.9 + 4.5 | [png](day/ui.refuse.png) |
| `ui.click` | Opened, or put back | a pen's card opened; a part put back unplaced | the builder | 4 | 0.18 | -11.1 | -27.5 | -28.0 | -28.0 | -28.1 | 500 | 827 | 0 | `hand.ok` 6.3 + 9.2 | [png](day/ui.click.png) |
| `ui.card` | To work | a letter or a verdict put away | the builder | 4 | 1.23 | -16.9 | -25.7 | -23.0 | -21.8 | -21.9 | 500 | 649 | 125 | `move.island` 4.5 + 2.5 | [png](day/ui.card.png) |
| `advisor.say` | He has something to say | the advisor's line changes | the builder | 4 | 0.33 | -27.6 | -39.2 | -38.7 | -38.7 | -38.7 | 500 | 642 | 5 | `ui.pick` 4.9 + 5.7 | [png](day/advisor.say.png) |
| `build.path` | A path laid | a placement that lays a path or a lane | the builder | 4 | 0.58 | -19.8 | -38.5 | -34.5 | -31.9 | -32.4 | 4000 | 3281 | 65 | `park.month` 2.2 + 12.7 | [png](day/build.path.png) |
| `ui.place` | Changed | a pen's fence changed | the builder | 4 | 0.29 | -10.2 | -24.4 | -26.6 | -25.1 | -28.7 | 125 | 218 | 35 | `move.seal` 4.5 + 8.3 | [png](day/ui.place.png) |
| `build.pen:gallimimus` | A pen built, and its gallimimus in it | a pen placed | the builder | 3 | 0.96 | -11.2 | -25.1 | -21.5 | -20.0 | -23.4 | 125 | 165 | 5 | `build.station` 3.9 + 6.0 | [png](day/build.pen_gallimimus.png) |
| `build.pen:stegosaurus` | A pen built, and its stegosaurus in it | a pen placed | the builder | 3 | 2.11 | -11.2 | -28.4 | -26.1 | -20.0 | -23.4 | 125 | 168 | 5 | `build.station` 4.1 + 4.8 | [png](day/build.pen_stegosaurus.png) |
| `build.pen:triceratops` | A pen built, and its triceratops in it | a pen placed | the builder | 3 | 1.76 | -11.2 | -27.7 | -23.8 | -20.0 | -23.4 | 125 | 167 | 5 | `build.station` 4.1 + 4.8 | [png](day/build.pen_triceratops.png) |
| `build.pen:diplodocus` | A pen built, and its diplodocus in it | a pen placed | the builder | 3 | 2.90 | -11.2 | -29.5 | -27.8 | -20.0 | -23.4 | 125 | 158 | 5 | `line.tower` 2.3 + 9.9 | [png](day/build.pen_diplodocus.png) |
| `build.pen:dilophosaurus` | A pen built, and its dilophosaurus in it | a pen placed | the builder | 3 | 1.39 | -11.2 | -25.7 | -21.5 | -20.0 | -23.4 | 125 | 164 | 5 | `build.station` 4.2 + 4.8 | [png](day/build.pen_dilophosaurus.png) |
| `build.pen:velociraptor` | A pen built, and its velociraptor in it | a pen placed | the builder | 3 | 0.90 | -11.2 | -24.7 | -21.5 | -20.0 | -23.4 | 125 | 167 | 5 | `build.station` 4.0 + 6.3 | [png](day/build.pen_velociraptor.png) |
| `build.pen:tyrannosaurus` | A pen built, and its tyrannosaurus in it | a pen placed | the builder | 3 | 2.38 | -11.2 | -28.7 | -27.0 | -20.0 | -23.4 | 125 | 162 | 5 | `line.tower` 2.1 + 10.8 | [png](day/build.pen_tyrannosaurus.png) |
| `build.mend:velociraptor` | Mended, and its animal back | a pen leaves park.broken (a day's end, or mend now) | the builder | 3 | 2.81 | -12.6 | -26.0 | -22.8 | -19.9 | -19.9 | 500 | 612 | 1258 | `gates.open` 4.7 + 6.7 | [png](day/build.mend_velociraptor.png) |
| `build.mend:triceratops` | Mended, and its animal back | a pen leaves park.broken (a day's end, or mend now) | the builder | 3 | 2.82 | -13.0 | -26.0 | -22.8 | -19.9 | -20.0 | 500 | 611 | 1188 | `gates.open` 4.7 + 6.7 | [png](day/build.mend_triceratops.png) |
| `build.yard` | Feed for the keepers | a keeper yard placed | the builder | 3 | 0.90 | -10.6 | -23.0 | -21.3 | -19.6 | -20.8 | 63 | 228 | 301 | `day.lethal` 4.6 + 4.6 | [png](day/build.yard.png) |
| `build.station` | A post, switched on | a security station placed | the builder | 3 | 0.57 | -15.5 | -23.5 | -23.6 | -21.1 | -29.0 | 125 | 121 | 5 | `build.shelter` 3.1 + 5.1 | [png](day/build.station.png) |
| `build.control` | The consoles come on | the control room placed | the builder | 3 | 0.60 | -11.8 | -22.0 | -21.4 | -19.6 | -25.3 | 63 | 121 | 185 | `glass.thud` 3.8 + 3.1 | [png](day/build.control.png) |
| `build.shelter` | A flag up | the staff shelter placed | the builder | 3 | 0.60 | -14.5 | -23.3 | -23.0 | -21.1 | -37.9 | 125 | 95 | 5 | `build.station` 3.1 + 5.1 | [png](day/build.shelter.png) |
| `build.stake` | Ground marked out | a part of the Ice Age's ground staked | the builder | 3 | 0.91 | -14.1 | -23.6 | -20.6 | -19.3 | -19.3 | 1000 | 728 | 0 | `line.sight` 4.2 + 8.1 | [png](day/build.stake.png) |
| `build.armoury` | Certified, locked | a station certified as the armoury | the builder | 3 | 0.49 | -14.1 | -22.4 | -22.6 | -21.5 | -40.1 | 125 | 94 | 5 | `build.shelter` 1.2 + 8.5 | [png](day/build.armoury.png) |
| `build.move` | Moved | a pen or building moved or turned in place | the builder | 3 | 0.76 | -15.5 | -25.2 | -22.7 | -21.7 | -39.0 | 125 | 95 | 291 | `ui.letter` 2.9 + 5.7 | [png](day/build.move.png) |
| `park.star:1` | A star | a pen's star gained | the builder | 3 | 1.17 | -17.7 | -27.0 | -23.7 | -22.4 | -22.5 | 1000 | 1190 | 80 | `ui.card` 6.1 + 1.5 | [png](day/park.star_1.png) |
| `park.star:3` | Stars | three stars gained by one click | the builder | 3 | 1.27 | -13.4 | -24.4 | -20.3 | -18.9 | -19.1 | 2000 | 1466 | 150 | `island.takings:6` 6.7 + 3.1 | [png](day/park.star_3.png) |
| `park.starLost` | A star lost | a pen's star lost | the builder | 3 | 0.64 | -18.5 | -25.7 | -23.5 | -21.6 | -21.6 | 1000 | 718 | 15 | `sky.cry` 6.0 + 2.6 | [png](day/park.starLost.png) |
| `ui.letter` | A letter | a new round's letter | the builder | 3 | 0.78 | -15.0 | -26.4 | -25.2 | -22.9 | -35.5 | 125 | 100 | 361 | `build.move` 2.9 + 5.7 | [png](day/ui.letter.png) |
| `park.chime` | The park opens | a day run | the builder | 3 | 2.13 | -12.8 | -24.5 | -21.7 | -19.7 | -19.7 | 500 | 730 | 331 | `line.open` 2.7 + 4.1 | [png](day/park.chime.png) |
| `park.crowd` | They are coming in | a day run | the builder | 4 | 1.69 | -20.6 | -36.1 | -33.1 | -30.2 | -30.3 | 500 | 572 | 496 | `verdict.met` 5.0 + 5.7 | [png](day/park.crowd.png) |
| `ui.cash` | The day's takings | a day's end | the builder | 3 | 0.97 | -20.7 | -30.1 | -24.7 | -23.1 | -23.5 | 2000 | 2284 | 120 | `island.takings:1` 1.4 + 5.2 | [png](day/ui.cash.png) |
| `park.siren` | Something is out | a breakout stops the day | the builder | 2 | 0.98 | -11.1 | -21.4 | -18.8 | -18.1 | -18.5 | 250 | 448 | 15 | `park.gasp` 4.8 + 9.6 | [png](day/park.siren.png) |
| `park.gasp` | The crowd saw it | a breakout stops the day | the builder | 2 | 0.80 | -11.4 | -26.0 | -23.2 | -21.1 | -21.1 | 500 | 683 | 70 | `chair.roll` 4.3 + 5.3 | [png](day/park.gasp.png) |
| `day.stun` | Darted; they are relieved | a breakout answered with Stun | the builder | 2 | 1.85 | -11.1 | -27.4 | -24.5 | -19.2 | -23.1 | 125 | 256 | 55 | `ride.dive:1` 2.6 + 14.8 | [png](day/day.stun.png) |
| `day.lethal` | Shot, far off; they are hushed | a breakout answered with Lethal | the builder | 2 | 1.67 | -10.7 | -25.3 | -23.2 | -19.7 | -25.6 | 63 | 141 | 40 | `build.yard` 4.6 + 4.6 | [png](day/day.lethal.png) |
| `verdict.met` | Done | a round met | the builder | 1 | 1.49 | -9.7 | -22.3 | -19.6 | -16.8 | -16.8 | 1000 | 759 | 476 | `park.plot` 3.9 + 6.1 | [png](day/verdict.met.png) |
| `verdict.metLate` | Done, a day late | a round met a day late, for the fee | the builder | 1 | 2.00 | -10.9 | -22.8 | -20.7 | -17.9 | -18.0 | 500 | 355 | 421 | `ui.lost` 5.6 + 3.3 | [png](day/verdict.metLate.png) |
| `verdict.late` | Not yet: one more day | a round short by a little on its day | the builder | 1 | 1.06 | -11.2 | -20.8 | -18.7 | -17.1 | -17.2 | 500 | 359 | 226 | `move.lobby` 1.1 + 7.3 | [png](day/verdict.late.png) |
| `verdict.bridge` | Not yet: more days | a round missed, bridged | the builder | 1 | 1.52 | -12.5 | -20.8 | -18.6 | -16.7 | -17.5 | 500 | 279 | 210 | `ui.lost` 2.9 + 7.9 | [png](day/verdict.bridge.png) |
| `verdict.missed` | Missed, on to the next | a round missed | the builder | 1 | 2.41 | -9.8 | -21.1 | -19.2 | -17.5 | -18.7 | 250 | 239 | 501 | `verdict.metLate` 3.9 + 5.4 | [png](day/verdict.missed.png) |
| `ui.lost` | One of ours, lost here | R137: a lost one's sign clicked, their card open | the builder | 3 | 1.87 | -13.1 | -23.0 | -21.0 | -19.5 | -20.5 | 250 | 238 | 20 | `verdict.metLate` 5.6 + 3.3 | [png](day/ui.lost.png) |
| `park.mammoths` | The mammoths are here | R138: every part staked and the letter's days up, at a day's end | the builder | 1 | 4.29 | -10.8 | -19.4 | -19.6 | -17.5 | -19.3 | 63 | 121 | 15 | `gates.shut` 3.9 + 8.5 | [png](day/park.mammoths.png) |
| `verdict.last` | The end of it | the last card | the builder | 1 | 2.84 | -9.2 | -22.1 | -19.5 | -16.6 | -17.3 | 250 | 459 | 877 | `gates.open` 3.3 + 3.9 | [png](day/verdict.last.png) |
| `build.tower:3` | A themed tower | a pen's platform upgraded (core's FbPen.tower 3) | the builder | 3 | 1.39 | -15.5 | -27.3 | -23.6 | -21.6 | -21.7 | 1000 | 891 | 536 | `park.crowd` 4.5 + 8.2 | [png](day/build.tower_3.png) |
| `build.tower:5` | Its second tier | the tower upgraded again (FbPen.tower 5) | the builder | 3 | 1.52 | -12.4 | -25.4 | -21.7 | -19.2 | -19.2 | 1000 | 1026 | 621 | `park.crowd` 5.3 + 6.8 | [png](day/build.tower_5.png) |
| `park.plot` | Land bought | one of the two plots bought (asked of the builder) | the builder | 3 | 1.41 | -14.4 | -24.9 | -22.2 | -20.0 | -20.0 | 1000 | 532 | 501 | `build.resort` 5.0 + 4.1 | [png](day/park.plot.png) |
| `park.month` | A month gone | the calendar's month turns (asked of the builder) | the builder | 4 | 0.42 | -17.8 | -33.5 | -29.4 | -27.5 | -28.0 | 4000 | 3061 | 30 | `island.coin` 4.6 + 6.3 | [png](day/park.month.png) |
| `chair.roll` | (nothing said: the view moved) | the chair's move, each way (7.4: 0.8 to 1.4 s) | the builder | 5 | 0.69 | -16.7 | -30.8 | -28.2 | -26.4 | -26.6 | 500 | 585 | 110 | `park.gasp` 4.3 + 5.3 | [png](day/chair.roll.png) |
| `radio.chatter` | Your people, talking | an order given or answered (wordless) | the builder | 4 | 0.66 | -20.8 | -30.9 | -28.6 | -26.6 | -26.7 | 500 | 723 | 60 | `sky.cry` 4.8 + 4.8 | [png](day/radio.chatter.png) |
| `truck.arrive` | The station is there | the station truck stops where it was sent | the builder | 3 | 3.37 | -5.5 | -16.2 | -16.9 | -15.3 | -21.9 | 63 | 118 | 812 | `gates.shut` 5.1 + 6.2 | [png](day/truck.arrive.png) |
| `rotor.pass` | The helicopter is there | the helicopter sent | the builder | 3 | 4.41 | -12.1 | -30.6 | -26.1 | -22.8 | -23.0 | 1000 | 1096 | 1844 | `line.tune` 6.7 + 8.0 | [png](day/rotor.pass.png) |
| `gates.shut` | The main gates are shut | Evacuate (or the first blow): the main gates shut | the builder | 2 | 3.62 | -12.0 | -26.7 | -25.4 | -19.6 | -26.7 | 63 | 184 | 1684 | `truck.arrive` 5.1 + 6.2 | [png](day/gates.shut.png) |
| `gates.open` | The main gates are open | the breakout over: the main gates open | the builder | 3 | 2.71 | -14.6 | -28.9 | -26.6 | -25.3 | -26.2 | 500 | 367 | 476 | `verdict.last` 3.3 + 3.9 | [png](day/gates.open.png) |
| `move.good` | Good news | the move's good news card | the builder | 2 | 1.57 | -9.6 | -22.9 | -20.0 | -18.1 | -18.3 | 500 | 685 | 386 | `verdict.met` 5.8 + 4.5 | [png](day/move.good.png) |
| `move.bad` | Bad news (not doom) | the move's bad news card | the builder | 2 | 2.02 | -12.2 | -24.3 | -21.6 | -19.7 | -19.9 | 1000 | 755 | 15 | `line.open` 2.8 + 5.5 | [png](day/move.bad.png) |
| `move.clock` | The clock is running | the move's regulatory clock card | the builder | 2 | 2.50 | -8.6 | -24.1 | -18.5 | -18.0 | -18.1 | 1000 | 1457 | 702 | `coaster.scream` 1.6 + 21.5 | [png](day/move.clock.png) |
| `move.lobby` | Asking around | the move's lobby card | the builder | 3 | 1.24 | -11.6 | -23.5 | -21.6 | -19.9 | -20.0 | 500 | 349 | 150 | `verdict.late` 1.1 + 7.3 | [png](day/move.lobby.png) |
| `move.lease` | Signed | the move's lease card | the builder | 2 | 2.36 | -12.2 | -24.4 | -22.1 | -18.9 | -19.1 | 500 | 507 | 506 | `verdict.metLate` 2.8 + 7.6 | [png](day/move.lease.png) |
| `move.island` | Somewhere sunny | the move's card naming the island | the builder | 2 | 1.08 | -10.6 | -23.8 | -20.8 | -18.5 | -18.5 | 1000 | 778 | 256 | `ui.card` 4.5 + 2.5 | [png](day/move.island.png) |
| `move.seal` | Stamped: no | the move's noDice line, the Ministry's seal on the notice (the builder's picture) | the builder | 3 | 0.39 | -11.4 | -21.3 | -21.2 | -19.9 | -22.4 | 250 | 216 | 5 | `build.armoury` 7.0 + 3.4 | [png](day/move.seal.png) |
| `island.coin` | Money spent | the island: a zone taken or set, a crate's price (07's "the coin sound") | the builder | 3 | 0.51 | -16.4 | -28.4 | -22.5 | -21.3 | -21.8 | 4000 | 3365 | 70 | `park.month` 4.6 + 6.3 | [png](day/island.coin.png) |
| `island.crate:triceratops` | A crate opened, its animal out | the island: a crate dropped on our zone opens into a pen | the builder | 3 | 2.11 | -16.4 | -30.0 | -26.9 | -21.7 | -31.2 | 125 | 138 | 551 | `island.loose:gallimimus` 4.3 + 11.5 | [png](day/island.crate_triceratops.png) |
| `island.crate:velociraptor` | A crate opened, its animal out | the island: a crate dropped on our zone opens into a pen | the builder | 3 | 1.47 | -16.4 | -28.2 | -25.6 | -21.7 | -31.2 | 125 | 138 | 551 | `island.loose:gallimimus` 4.3 + 11.2 | [png](day/island.crate_velociraptor.png) |
| `build.resort` | A resort built | the island: a resort built (40 beds more) | the builder | 3 | 1.26 | -13.8 | -26.0 | -23.4 | -21.4 | -21.4 | 500 | 404 | 526 | `move.lobby` 5.3 + 3.5 | [png](day/build.resort.png) |
| `island.arrive` | Arrived somewhere sunny | the island's button: its first frame, nothing yet done | the builder | 2 | 2.56 | -8.0 | -24.2 | -20.8 | -16.4 | -16.5 | 1000 | 918 | 707 | `build.tower:5` 4.2 + 8.0 | [png](day/island.arrive.png) |
| `island.takings:1` | Money in, a little | a month's end with its net up to $7M | the builder | 3 | 0.91 | -18.3 | -29.5 | -24.3 | -23.1 | -23.4 | 2000 | 2490 | 120 | `ui.cash` 1.4 + 5.2 | [png](day/island.takings_1.png) |
| `island.takings:6` | Money in, a lot | a month's end with its net $28M or more | the builder | 3 | 1.21 | -15.5 | -28.0 | -22.7 | -19.9 | -20.4 | 4000 | 3008 | 75 | `park.star:3` 6.7 + 3.1 | [png](day/island.takings_6.png) |
| `island.young:gallimimus` | Young born | a month's end with young born in a zone | the builder | 3 | 1.31 | -19.0 | -28.8 | -24.8 | -22.7 | -22.7 | 1000 | 1080 | 326 | `park.star:1` 2.7 + 6.8 | [png](day/island.young_gallimimus.png) |
| `line.tower` | A tower set down | a click with a gondola in hand | the builder | 1 | 0.59 | -11.1 | -23.1 | -23.7 | -20.5 | -26.8 | 125 | 142 | 35 | `build.control` 2.3 + 6.2 | [png](day/line.tower.png) |
| `line.sight` | It counts | the test cabin passes something worth seeing | the builder | 2 | 0.89 | -20.1 | -27.1 | -24.2 | -23.0 | -23.1 | 1000 | 1028 | 5 | `park.star:1` 1.6 + 8.2 | [png](day/line.sight.png) |
| `line.spoil` | It spoils the ride | the test cabin passes the keepers’ works | the builder | 2 | 0.50 | -15.4 | -25.9 | -25.7 | -24.2 | -32.7 | 125 | 149 | 120 | `build.shelter` 4.0 + 6.0 | [png](day/line.spoil.png) |
| `line.open` | The gondola opens | Open it | the builder | 3 | 1.90 | -10.1 | -22.4 | -19.6 | -17.2 | -17.3 | 1000 | 948 | 226 | `park.chime` 2.7 + 4.1 | [png](day/line.open.png) |
| `line.tune` | A station’s tune | the view is near a station | the builder | 1 | 2.90 | -18.5 | -29.5 | -26.3 | -24.7 | -24.8 | 1000 | 1087 | 727 | `verdict.last` 8.3 + 3.9 | [png](day/line.tune.png) |
| `coaster.piece` | A piece of track laid | a click with a coaster in hand | the builder | 1 | 0.62 | -10.8 | -25.3 | -24.8 | -22.1 | -24.3 | 500 | 316 | 60 | `line.tower` 3.7 + 5.1 | [png](day/coaster.piece.png) |
| `coaster.chain` | A chain takes the train up | a train in view on its chain | the builder | 2 | 1.08 | -27.9 | -40.9 | -38.8 | -38.0 | -42.1 | 250 | 208 | 0 | `island.loose:gallimimus` 1.7 + 15.0 | [png](day/coaster.chain.png) |
| `coaster.rush` | The train goes by | a train in view goes fast | the builder | 2 | 0.90 | -19.6 | -32.3 | -30.6 | -28.8 | -34.3 | 125 | 133 | 150 | `glass.claws` 2.6 + 9.7 | [png](day/coaster.rush.png) |
| `coaster.scream` | They love it | a train in view falls | the builder | 3 | 0.93 | -33.2 | -51.0 | -45.3 | -43.4 | -43.5 | 2000 | 1397 | 170 | `sky.cry` 2.4 + 3.1 | [png](day/coaster.scream.png) |
| `ride.dive:1` | It goes down, a little | a cabin let out from a high tower to a low one | the builder | 3 | 1.54 | -21.0 | -35.2 | -31.9 | -28.6 | -34.7 | 125 | 214 | 606 | `move.lobby` 5.3 + 5.1 | [png](day/ride.dive_1.png) |
| `ride.dive:5` | It goes down and down | a train down its great fall, or a cabin on its longest way between two high towers | the builder | 3 | 2.54 | -20.6 | -35.1 | -31.6 | -27.5 | -33.8 | 125 | 214 | 842 | `verdict.metLate` 4.8 + 6.9 | [png](day/ride.dive_5.png) |
| `glass.thud` | It is at the glass | an animal strikes the glass of a ride that goes through its pen | the builder | 3 | 0.61 | -5.7 | -14.0 | -16.2 | -13.3 | -22.0 | 63 | 84 | 5 | `build.control` 3.8 + 3.1 | [png](day/glass.thud.png) |
| `glass.claws` | It runs along over them | a raptor on the roof of the glass | the builder | 3 | 1.13 | -8.2 | -21.0 | -20.8 | -18.1 | -25.5 | 63 | 102 | 286 | `build.yard` 3.5 + 8.3 | [png](day/glass.claws.png) |
| `glass.spit` | It spat at them | a dilophosaurus at the glass | the builder | 3 | 0.57 | -18.1 | -35.3 | -32.2 | -29.7 | -30.1 | 1000 | 1174 | 0 | `sky.plunge` 4.3 + 10.8 | [png](day/glass.spit.png) |
| `sky.cry` | A pteranodon | one of them cries over the cliffs | the builder | 4 | 0.76 | -13.1 | -29.3 | -25.3 | -23.0 | -23.2 | 1000 | 1293 | 70 | `coaster.scream` 2.4 + 3.1 | [png](day/sky.cry.png) |
| `sky.plunge` | A dive | one goes into the water after a fish | the builder | 4 | 0.79 | -11.3 | -33.2 | -29.9 | -25.3 | -25.8 | 4000 | 2509 | 5 | `glass.spit` 4.3 + 10.8 | [png](day/sky.plunge.png) |
| `island.build` | Something built | a station, fence, shelter, field or the runway goes up | the builder | 3 | 1.82 | -13.0 | -26.6 | -23.6 | -19.1 | -19.2 | 500 | 643 | 1158 | `move.bad` 2.1 + 12.3 | [png](day/island.build.png) |
| `island.set.locked` | Set to locked | a zone's setting switched to locked | the builder | 3 | 0.56 | -11.8 | -25.2 | -21.2 | -19.9 | -20.7 | 1000 | 853 | 140 | `coaster.scream` 5.9 + 10.0 | [png](day/island.set.locked.png) |
| `island.set.tours` | Set to tours | a zone's setting switched to tours | the builder | 3 | 0.73 | -16.5 | -27.8 | -24.5 | -22.5 | -22.6 | 500 | 709 | 145 | `radio.chatter` 3.4 + 12.5 | [png](day/island.set.tours.png) |
| `island.set.roam` | Set to roam | a zone's setting switched to roam | the builder | 3 | 0.99 | -13.0 | -24.4 | -21.7 | -19.8 | -19.8 | 500 | 664 | 145 | `island.set.hunt` 3.2 + 7.2 | [png](day/island.set.roam.png) |
| `island.set.hunt` | Set to hunt | a zone's setting switched to hunt | the builder | 3 | 1.07 | -15.8 | -25.8 | -22.7 | -20.1 | -20.1 | 500 | 726 | 165 | `move.island` 1.7 + 8.5 | [png](day/island.set.hunt.png) |
| `island.loose:gallimimus` | Animals let loose | a herd or pack bought or moved into a zone | the builder | 3 | 1.22 | -13.7 | -28.2 | -25.3 | -22.7 | -25.7 | 250 | 217 | 421 | `glass.claws` 7.5 + 7.0 | [png](day/island.loose_gallimimus.png) |
| `bed:island` | Before the first pen: wind, sea, birds | the first letter put away | everywhere | 5 | 59.84 | -15.9 | -39.5 | -35.4 | -27.1 | -27.3 | 1000 | 1332 | 13355 |  | [png](day/bed_island.png) |
| `bed:first-pens` | Two pens, a few guests, the tune begins | the founders' round | everywhere | 5 | 59.84 | -16.6 | -35.2 | -32.4 | -26.6 | -26.7 | 500 | 507 | 14187 |  | [png](day/bed_first-pens.png) |
| `bed:park` | The park in full voice | the underwriters' round, 1500 a day | everywhere | 5 | 59.81 | -13.6 | -32.6 | -29.7 | -24.7 | -25.1 | 250 | 436 | 13330 |  | [png](day/bed_park.png) |
| `bed:day-running` | A day running: the turnstiles | a day run | everywhere | 5 | 59.91 | -16.2 | -32.5 | -29.7 | -25.1 | -25.6 | 250 | 415 | 13150 |  | [png](day/bed_day-running.png) |
| `bed:morning` | The morning after: quiet, hammers | the morning after the night | everywhere | 5 | 59.89 | -15.1 | -37.6 | -33.1 | -26.3 | -26.6 | 1000 | 1389 | 13405 |  | [png](day/bed_morning.png) |
| `bed:tune` | The day's tune | by day | everywhere | 5 | 57.93 | -20.0 | -33.5 | -31.3 | -27.9 | -28.9 | 250 | 323 | 1012 |  | [png](day/bed_tune.png) |
| `bed:crowd` | The day's crowd | by day | everywhere | 5 | 59.88 | -22.7 | -42.7 | -38.3 | -33.6 | -34.8 | 2000 | 1384 | 17710 |  | [png](day/bed_crowd.png) |
| `bed:birds` | The day's birds | by day | everywhere | 5 | 58.85 | -24.5 | -48.0 | -40.8 | -35.0 | -35.5 | 4000 | 2044 | 1498 |  | [png](day/bed_birds.png) |
| `bed:calls` | The day's calls | by day | everywhere | 5 | 26.63 | -21.9 | -47.6 | -38.1 | -34.7 | -35.0 | 63 | 168 | 25748 |  | [png](day/bed_calls.png) |
| `bed:river` | The day's river | by day | everywhere | 5 | 59.79 | -24.6 | -48.2 | -44.4 | -36.3 | -36.4 | 2000 | 1102 | 17660 |  | [png](day/bed_river.png) |
| `bed:turnstiles` | The day's turnstiles | by day | everywhere | 5 | 59.81 | -18.4 | -45.8 | -40.9 | -28.8 | -28.9 | 500 | 498 | 14187 |  | [png](day/bed_turnstiles.png) |
| `bed:hammers` | The day's hammers | by day | everywhere | 5 | 56.41 | -20.4 | -45.4 | -39.1 | -29.8 | -29.8 | 250 | 371 | 54589 |  | [png](day/bed_hammers.png) |
| `bed:island-out` | The island from above: sea all round, palms, the town far off | the island zoomed out | everywhere | 5 | 59.88 | -17.0 | -37.8 | -33.1 | -25.3 | -25.6 | 1000 | 1649 | 5407 |  | [png](day/bed_island-out.png) |
| `bed:island-landing` | Close on the landing: its pens, its guests, the sea | the island zoomed in on the landing | everywhere | 5 | 59.89 | -18.8 | -38.8 | -34.6 | -27.0 | -27.2 | 500 | 1392 | 5152 |  | [png](day/bed_island-landing.png) |
| `bed:island-herd` | Close on a herd: its calls and feet | the island zoomed in on a zone with a herd | everywhere | 5 | 59.89 | -19.2 | -39.5 | -35.9 | -27.3 | -27.4 | 500 | 1013 | 5031 |  | [png](day/bed_island-herd.png) |
| `bed:island-town` | Close by the town: its murmur and its band | the island zoomed in by the town | everywhere | 5 | 59.83 | -14.2 | -36.6 | -33.1 | -21.9 | -21.9 | 1000 | 1086 | 5412 |  | [png](day/bed_island-town.png) |
| `bed:island:sea` | The island's sea | the island by day | everywhere | 5 | 59.84 | -20.3 | -40.0 | -34.3 | -29.6 | -30.6 | 1000 | 2109 | 5563 |  | [png](day/bed_island_sea.png) |
| `bed:island:palms` | The island's palms | the island by day | everywhere | 5 | 59.91 | -22.4 | -45.3 | -40.9 | -32.1 | -32.3 | 1000 | 1966 | 1559 |  | [png](day/bed_island_palms.png) |
| `bed:island:town` | The island's town | the island by day | everywhere | 5 | 59.65 | -21.5 | -45.1 | -35.2 | -29.3 | -29.4 | 1000 | 885 | 5613 |  | [png](day/bed_island_town.png) |
| `bed:island:birds` | The island's birds | the island by day | everywhere | 5 | 59.68 | -23.2 | -46.1 | -39.1 | -31.8 | -31.9 | 500 | 795 | 5056 |  | [png](day/bed_island_birds.png) |
| `bed:island:pens` | The island's pens | the island by day | everywhere | 5 | 59.60 | -19.3 | -44.0 | -35.2 | -28.1 | -28.2 | 500 | 678 | 5427 |  | [png](day/bed_island_pens.png) |
| `bed:island:herds` | The island's herds | the island by day | everywhere | 5 | 59.65 | -20.9 | -43.1 | -36.6 | -29.2 | -29.2 | 500 | 618 | 4766 |  | [png](day/bed_island_herds.png) |
| `bed:island:guests` | The island's guests | the island by day | everywhere | 5 | 59.77 | -18.9 | -42.4 | -38.8 | -28.0 | -28.0 | 500 | 1079 | 40507 |  | [png](day/bed_island_guests.png) |

### Pairs a person could confuse (4)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `coaster.scream` and `sky.cry`: colour 2.4 dB, shape 3.1 dB apart
- `park.chime` and `line.open`: colour 2.7 dB, shape 4.1 dB apart
- `build.control` and `glass.thud`: colour 3.8 dB, shape 3.1 dB apart
- `verdict.last` and `gates.open`: colour 3.3 dB, shape 3.9 dB apart

### Louder than they deserve (76)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `hand.ok` is 6.1 LU over `coaster.scream` (and 0 more)
- `ui.pick` is 10.6 LU over `coaster.scream` (and 1 more)
- `ui.turn` is 8.4 LU over `coaster.scream` (and 0 more)
- `ui.refuse` is 18.4 LU over `coaster.scream` (and 4 more)
- `ui.click` is 15.4 LU over `coaster.scream` (and 1 more)
- `ui.card` is 21.6 LU over `coaster.scream` (and 6 more)
- `advisor.say` is 4.7 LU over `coaster.scream` (and 0 more)
- `build.path` is 11.5 LU over `coaster.scream` (and 1 more)
- `ui.place` is 18.3 LU over `coaster.scream` (and 4 more)
- `build.pen:gallimimus` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:stegosaurus` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:triceratops` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:diplodocus` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:dilophosaurus` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:velociraptor` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.pen:tyrannosaurus` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.mend:velociraptor` is 18.1 LU over `coaster.chain` (and 4 more)
- `build.mend:triceratops` is 18.0 LU over `coaster.chain` (and 4 more)
- `build.yard` is 18.4 LU over `coaster.chain` (and 4 more)
- `build.station` is 16.9 LU over `coaster.chain` (and 3 more)
- `build.control` is 18.4 LU over `coaster.chain` (and 4 more)
- `build.shelter` is 16.9 LU over `coaster.chain` (and 3 more)
- `build.stake` is 18.7 LU over `coaster.chain` (and 4 more)
- `build.armoury` is 16.4 LU over `coaster.chain` (and 2 more)
- `build.move` is 16.3 LU over `coaster.chain` (and 2 more)
- `park.star:1` is 15.5 LU over `coaster.chain` (and 1 more)
- `park.star:3` is 19.0 LU over `coaster.chain` (and 5 more)
- `park.starLost` is 16.3 LU over `coaster.chain` (and 2 more)
- `ui.letter` is 15.1 LU over `coaster.chain` (and 1 more)
- `park.chime` is 18.3 LU over `coaster.chain` (and 4 more)
- `park.crowd` is 13.2 LU over `coaster.scream` (and 1 more)
- `ui.cash` is 14.9 LU over `coaster.chain` (and 1 more)
- `park.siren` is 6.6 LU over `line.tune` (and 1 more)
- `park.gasp` is 3.7 LU over `line.tune` (and 0 more)
- `day.stun` is 5.5 LU over `line.tune` (and 0 more)
- `day.lethal` is 5.0 LU over `line.tune` (and 0 more)
- `ui.lost` is 18.5 LU over `coaster.chain` (and 4 more)
- `build.tower:3` is 16.3 LU over `coaster.chain` (and 2 more)
- `build.tower:5` is 18.8 LU over `coaster.chain` (and 4 more)
- `park.plot` is 18.0 LU over `coaster.chain` (and 4 more)
- `park.month` is 15.9 LU over `coaster.scream` (and 1 more)
- `chair.roll` is 17.0 LU over `coaster.scream` (and 7 more)
- `radio.chatter` is 16.8 LU over `coaster.scream` (and 2 more)
- `truck.arrive` is 22.6 LU over `coaster.chain` (and 13 more)
- `rotor.pass` is 15.1 LU over `coaster.chain` (and 1 more)
- `gates.shut` is 5.2 LU over `line.tune` (and 0 more)
- `gates.open` is 12.7 LU over `coaster.chain` (and 1 more)
- `move.good` is 6.6 LU over `line.tune` (and 1 more)
- `move.bad` is 5.0 LU over `line.tune` (and 0 more)
- `move.clock` is 6.8 LU over `line.tune` (and 1 more)
- `move.lobby` is 18.1 LU over `coaster.chain` (and 4 more)
- `move.lease` is 5.8 LU over `line.tune` (and 1 more)
- `move.island` is 6.3 LU over `line.tune` (and 1 more)
- `move.seal` is 18.0 LU over `coaster.chain` (and 4 more)
- `island.coin` is 16.6 LU over `coaster.chain` (and 2 more)
- `island.crate:triceratops` is 16.3 LU over `coaster.chain` (and 2 more)
- `island.crate:velociraptor` is 16.3 LU over `coaster.chain` (and 2 more)
- `build.resort` is 16.6 LU over `coaster.chain` (and 2 more)
- `island.arrive` is 8.3 LU over `line.tune` (and 2 more)
- `island.takings:1` is 14.9 LU over `coaster.chain` (and 1 more)
- `island.takings:6` is 18.0 LU over `coaster.chain` (and 4 more)
- `island.young:gallimimus` is 15.3 LU over `coaster.chain` (and 1 more)
- `line.open` is 20.8 LU over `coaster.chain` (and 7 more)
- `ride.dive:1` is 9.3 LU over `coaster.chain` (and 0 more)
- `ride.dive:5` is 10.5 LU over `coaster.chain` (and 0 more)
- `glass.thud` is 24.6 LU over `coaster.chain` (and 24 more)
- `glass.claws` is 19.8 LU over `coaster.chain` (and 5 more)
- `glass.spit` is 8.2 LU over `coaster.chain` (and 0 more)
- `sky.cry` is 20.4 LU over `coaster.scream` (and 5 more)
- `sky.plunge` is 18.1 LU over `coaster.scream` (and 4 more)
- `island.build` is 18.8 LU over `coaster.chain` (and 4 more)
- `island.set.locked` is 18.1 LU over `coaster.chain` (and 4 more)
- `island.set.tours` is 15.5 LU over `coaster.chain` (and 1 more)
- `island.set.roam` is 18.2 LU over `coaster.chain` (and 4 more)
- `island.set.hunt` is 17.9 LU over `coaster.chain` (and 3 more)
- `island.loose:gallimimus` is 15.3 LU over `coaster.chain` (and 1 more)

<!-- /day table -->

## The bed over ten minutes (step 2)

The park between days, as the follower's round five leaves it (six pens, 92 guests, the tune on), its bed alone for ten minutes with no cue (`.audit/s5/play/bed-building-600.json`, from `node tools/sound/fb-record.ts follower 1 ten`; `node tools/sound/render.ts timeline <it> --step 10`): -30.4 LUFS over the ten minutes, its loudest 400 ms -24.8. Each 10 s it reads between -31 and -25: the tune rests and comes back, calls and the crowd swell and settle, and no 10 s is the same as the one before. The tune is the seeded waltz of round two (`tools/sound/tune-report.ts`), so it does not loop.

The follower's whole first half with its cues, at the pace of `FB_RECORD` (407 s to the cut, 145 cues): -25.6 LUFS integrated, loudest 400 ms -16.4 (a verdict).

Before the first pen the bed is wind, sea and birds alone (`bed:island`, -35.4 LUFS); two pens bring the tune and a few guests (`bed:first-pens`, -32.4); a full park is -29.7, its day running the same with the turnstiles; the morning after is back to -34.5, with hammers where a pen mends.

## The cut (step 4)

The last 400 ms of the day against the first 400 ms of the night, on the three scripted players' own parks (`node tools/sound/fb-record.ts <player> 1 cut`, then `node tools/sound/render.ts timeline .audit/s5/play/cut-*-1.json --out .audit/s5/cut --step 1` and `node tools/sound/cut-table.ts .audit/s5/cut .audit/s5/play/cut-*-1.json`). The follower's cut is a breakout's bell (day 16, round 5, 407 s), the optimiser's and the careful player's a part's (day 6 and day 14).

| cut | last 400 ms of day, LUFS / peak dB | first 400 ms of night, LUFS / peak dB | step | octaves 250 Hz, 1 kHz, 4 kHz: day / night, dB | the minute before: each 10 s, loudest 400 ms, LUFS |
|---|---|---|---|---|---|
| follower | -33.0 / -24.6 | -40.0 / -26.7 | -7.0 LU | -49.2 / -52.8, -43.8 / -52.3, -45.4 / -56.0 | -21.0, -19.5, -19.4, -18.8, -19.0, -16.7 |
| optimiser | -34.3 / -25.6 | -40.1 / -27.9 | -5.8 LU | -49.6 / -52.6, -43.9 / -51.3, -45.6 / -55.0 | -16.5, -22.2, -18.9, -19.3, -21.3, -21.1 |
| careful | -36.3 / -28.6 | -41.7 / -30.3 | -5.4 LU | -50.7 / -53.4, -46.5 / -54.5, -46.4 / -59.1 | -22.3, -22.7, -16.8, -21.3, -24.0, -19.6 |

The day stops on the frame the night is drawn: the day's bus, its cues and its echo (each space's reverb return has its own gain now) go to nothing in 4 ms (`MIX.declick`). The room then comes up from a hush over 0.9 s and its first spark waits 1.1 s, so the first 400 ms of night are 5 to 7 LU under the day's last, and the 1 kHz and 4 kHz octaves (the crowd, the birds, the tune) drop 8 to 13 dB. The minute before holds no swell and no sting: its loudest moments are the day's own cues (a verdict, the till, the follower's klaxon and gasp at the breakout that ends the half), each within the -16 to -24 they read on any other day.

The morning after starts from quiet: its bed comes up over 6 s (`FB_SOUND.morningRiseSeconds`), with no tune and no crowd until the player acts.

## The follower's first half, heard on the built page (step 5)

`node tools/sound/fb-heard.ts 1 follower` (on a worker, `~/coordinator/bin/on-worker.sh dinopark-w2 sound '...'`, at 05a87d23, before the levels of step 5) builds the game and plays the follower's 68 steps to the cut on seed 1 by the screen's own controls: a palette tile, R to turn, a click on the map, each button. The page's every cue is logged by the step that raised it, and its output is taped where the engine meets the speakers. 284 cues from the first screen to the cut:

advisor.say 54, ui.turn 31, ui.pick 30, build.path 21, ui.cash 19, build.pen 18, park.chime 15, park.crowd 15, ui.click 13, hand.no 12, park.star 10, ui.card 8, build.yard 6, verdict.met 5, ui.letter 5, build.move 4, build.station 4, park.siren 2, park.gasp 2, day.lethal 1, park.starLost 1, verdict.bridge 1, build.control 1, build.shelter 1, day.stun 1, hand.ok 1, verdict.late 1, verdict.metLate 1, build.armoury 1.

Against the stranger's moments, every one the follower meets is heard: the letter put away (8), a card picked (30), the hand over good and refused ground (13), a turn (31), a pen (18), a keeper yard (6), a station (4), the control room (1), the shelter (1), a path (21), a star (10), the park opening (15), guests arriving (15), the till (19), a breakout's klaxon and gasp (2 each), its stun and its lethal answer (1 each), a verdict (8: met 5, met late 1, late 1, bridged 1), a letter (5), the advisor (54), an armoury (1). The follower stakes no part of the Ice Age before its cut, so `build.stake` is not met here; `fbSounds.test.ts` hears it from the optimiser and the careful player on seed 1 (3 parts each).

The cut on the built page: the follower's last click (the verdict put away) took the builder off the page, and the worker, loaded about four times over, took 23.9 s to make the night, its page frozen meanwhile. Those seconds the day thins to its wind and sea (-39 dB RMS), the bed's next notes unscheduled while the page is busy. The engine then cut the day at 65.74 s of the tape, 0.70 s after the night's app was made, in the task of the night's first frame: from -39 to -65 dB in 5 ms, and the night's door coming up from there. Its first cue, `animal.charge`, came 1.4 s after. The 41 s of play the tape holds before the cutting click read -28.4 LUFS, between -31 and -22 second by second, then -16 for the verdict that ended it. Nothing before the click hints at the night.

Fetched before the cut: the game's own chunks, no file of the test door. The night's code (`night-*.js`, `firstPerson-*.js`) is among them, as it was before round five: `src/game/main.ts` imports the night app statically, and every first-half page has carried it since round twelve. The day's sound adds no chunk: `engine-*.js` and `sound-*.js` were already the night's.

## The island's first screen (sound ten)

07 sections 2 and 21 name what the island's first screen does; each has a sound in the day's hand, never the night's. Only three are new, and none plays on the plain address (the screen is behind the test door):

| moment on the island | cue | why this one |
|---|---|---|
| money going out: a zone taken or set, a crate's price (07: "the coin sound") | `island.coin` (new) | the day's till (`ui.cash`, a bell and a drawer) is money coming in at a day's end; four coins counted off onto wood is money going out |
| a crate dropped on our zone opens into a pen | `island.crate` (new), with the animal's kind | levered, two nails drawn, its side falling flat, then its animal from inside, as `build.pen` |
| a zone's edge turning ours | `park.plot` | the zoo's plot bought: the deed stamped, a coin, a bright third |
| a click refused | `ui.refuse` | the day's refusal |
| the council's letter met | `verdict.met` | a round met is an ask met |
| a resort built | `build.resort` (new) | set down, its door's bell, the first three notes of the island's steel drum (`move.island`) |
| the month | `park.month` | the zoo's calendar |

A zone taken plays `park.plot` alone: its coin is the money going out. The move's noDice line gets `move.seal` (new), the Ministry's seal pressed 0.6 s after the assistant's bloop, as the builder draws it.
