# The day's sounds, struck as meant

## day: struck sounds as meant against as now

Confusable now: 0; as meant: 5.

### Become confusable as meant (5)

- move.island / park.gasp: now colour 1.5 + shape 10.7, as meant colour 1.1 + shape 3.2
- park.starLost / ui.card: now colour 1.3 + shape 16.3, as meant colour 1.2 + shape 3.9
- build.pen:stegosaurus / day.lethal: now colour 3.9 + shape 10.5, as meant colour 3.2 + shape 4.5
- build.pen:triceratops / day.lethal: now colour 3.9 + shape 11.9, as meant colour 3.1 + shape 4.9
- build.pen:dilophosaurus / day.lethal: now colour 4.1 + shape 9.8, as meant colour 3.6 + shape 4.6

### Stop being confusable as meant (0)

- none

### Confusable either way (0)


Rendered by `node tools/sound/table.ts day`: each cue alone in the day's space, unplaced (as the builder plays it at the middle of the screen), a pen with its animal; each bed for its first 60 s as the builder's park makes it, at 44100 Hz. "deserves" is 1 (a verdict, the round's moment) to 5 (the hand's ticks, the bed) (src/soundpage/day.ts).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hand.ok` | It would go here | the hand onto ground it takes | the builder | 5 | 0.21 | -19.6 | -37.7 | -37.5 | -37.5 | -37.5 | 1000 | 1321 | 0 | `ui.click` 7.1 + 4.9 | [png](day/hand.ok.png) |
| `hand.no` | Not here | the hand onto ground it refuses | the builder | 5 | 0.16 | -27.7 | -40.9 | -44.7 | -44.7 | -52.1 | 125 | 161 | 0 | `build.armoury` 3.6 + 7.7 | [png](day/hand.no.png) |
| `ui.pick` | In hand | a card picked from the palette, or a pen lifted to move | the builder | 4 | 0.20 | -13.7 | -33.4 | -32.7 | -32.7 | -32.9 | 1000 | 1208 | 20 | `advisor.say` 7.4 + 9.4 | [png](day/ui.pick.png) |
| `ui.turn` | Turned a quarter | R, or the Turn button, with something in hand | the builder | 4 | 0.23 | -16.6 | -36.2 | -36.1 | -34.9 | -35.2 | 250 | 412 | 85 | `ui.refuse` 5.0 + 8.4 | [png](day/ui.turn.png) |
| `ui.refuse` | Refused | a click the rules refuse | the builder | 4 | 0.32 | -11.2 | -25.3 | -25.8 | -24.9 | -25.0 | 500 | 363 | 0 | `ui.turn` 5.0 + 8.4 | [png](day/ui.refuse.png) |
| `ui.click` | Opened, or put back | a pen's card opened; a part put back unplaced | the builder | 4 | 0.13 | -5.4 | -27.6 | -27.9 | -27.9 | -28.1 | 500 | 1024 | 0 | `hand.ok` 7.1 + 4.9 | [png](day/ui.click.png) |
| `ui.card` | To work | a letter or a verdict put away | the builder | 4 | 0.94 | -13.5 | -28.1 | -24.5 | -21.7 | -21.8 | 500 | 651 | 120 | `park.starLost` 1.2 + 3.9 | [png](day/ui.card.png) |
| `advisor.say` | He has something to say | the advisor's line changes | the builder | 4 | 0.33 | -27.6 | -39.2 | -38.7 | -38.7 | -38.7 | 500 | 642 | 5 | `move.seal` 7.1 + 5.6 | [png](day/advisor.say.png) |
| `build.path` | A path laid | a placement that lays a path or a lane | the builder | 4 | 0.57 | -19.5 | -38.8 | -34.9 | -32.0 | -32.5 | 4000 | 3315 | 0 | `ui.cash` 3.1 + 12.6 | [png](day/build.path.png) |
| `ui.place` | Changed | a pen's fence changed | the builder | 4 | 0.22 | -3.0 | -18.6 | -21.2 | -19.5 | -28.5 | 125 | 146 | 35 | `build.armoury` 2.9 + 11.2 | [png](day/ui.place.png) |
| `build.pen:gallimimus` | A pen built, and its gallimimus in it | a pen placed | the builder | 3 | 1.02 | -5.1 | -25.8 | -25.4 | -20.4 | -23.3 | 125 | 240 | 0 | `day.lethal` 3.4 + 8.1 | [png](day/build.pen_gallimimus.png) |
| `build.pen:stegosaurus` | A pen built, and its stegosaurus in it | a pen placed | the builder | 3 | 2.14 | -5.1 | -28.1 | -27.2 | -20.4 | -23.3 | 125 | 245 | 0 | `day.lethal` 3.2 + 4.5 | [png](day/build.pen_stegosaurus.png) |
| `build.pen:triceratops` | A pen built, and its triceratops in it | a pen placed | the builder | 3 | 1.76 | -5.1 | -27.7 | -26.5 | -20.4 | -23.3 | 125 | 245 | 0 | `day.lethal` 3.1 + 4.9 | [png](day/build.pen_triceratops.png) |
| `build.pen:diplodocus` | A pen built, and its diplodocus in it | a pen placed | the builder | 3 | 2.90 | -5.1 | -27.7 | -26.6 | -20.4 | -23.3 | 125 | 157 | 0 | `day.lethal` 3.2 + 9.7 | [png](day/build.pen_diplodocus.png) |
| `build.pen:dilophosaurus` | A pen built, and its dilophosaurus in it | a pen placed | the builder | 3 | 1.44 | -5.1 | -27.1 | -25.8 | -20.4 | -23.3 | 125 | 223 | 0 | `day.lethal` 3.6 + 4.6 | [png](day/build.pen_dilophosaurus.png) |
| `build.pen:velociraptor` | A pen built, and its velociraptor in it | a pen placed | the builder | 3 | 0.91 | -5.1 | -25.2 | -24.7 | -20.4 | -23.3 | 125 | 251 | 0 | `day.lethal` 3.1 + 8.7 | [png](day/build.pen_velociraptor.png) |
| `build.pen:tyrannosaurus` | A pen built, and its tyrannosaurus in it | a pen placed | the builder | 3 | 2.38 | -5.1 | -26.7 | -26.0 | -20.4 | -23.3 | 125 | 186 | 0 | `day.lethal` 3.6 + 8.0 | [png](day/build.pen_tyrannosaurus.png) |
| `build.mend:velociraptor` | Mended, and its animal back | a pen leaves park.broken (a day's end, or mend now) | the builder | 3 | 2.44 | -13.0 | -28.5 | -24.6 | -19.8 | -19.8 | 500 | 613 | 1022 | `move.bad` 2.2 + 12.1 | [png](day/build.mend_velociraptor.png) |
| `build.mend:triceratops` | Mended, and its animal back | a pen leaves park.broken (a day's end, or mend now) | the builder | 3 | 2.78 | -13.0 | -28.8 | -25.7 | -19.8 | -19.8 | 500 | 590 | 1022 | `verdict.last` 6.0 + 8.2 | [png](day/build.mend_triceratops.png) |
| `build.yard` | Feed for the keepers | a keeper yard placed | the builder | 3 | 0.75 | -7.5 | -22.4 | -20.1 | -17.8 | -20.6 | 125 | 250 | 5 | `build.station` 2.5 + 9.6 | [png](day/build.yard.png) |
| `build.station` | A post, switched on | a security station placed | the builder | 3 | 0.57 | -17.9 | -30.9 | -28.9 | -27.1 | -29.1 | 125 | 408 | 5 | `build.shelter` 3.5 + 8.1 | [png](day/build.station.png) |
| `build.control` | The consoles come on | the control room placed | the builder | 3 | 0.60 | -17.3 | -27.5 | -26.4 | -24.5 | -25.3 | 500 | 368 | 0 | `ui.card` 5.1 + 6.4 | [png](day/build.control.png) |
| `build.shelter` | A flag up | the staff shelter placed | the builder | 3 | 0.60 | -17.2 | -33.0 | -33.4 | -30.1 | -38.5 | 125 | 141 | 5 | `build.station` 3.5 + 8.1 | [png](day/build.shelter.png) |
| `build.stake` | Ground marked out | a part of the Ice Age's ground staked | the builder | 3 | 0.86 | -5.5 | -23.4 | -21.1 | -19.5 | -19.5 | 1000 | 648 | 0 | `ui.card` 2.5 + 13.1 | [png](day/build.stake.png) |
| `build.armoury` | Certified, locked | a station certified as the armoury | the builder | 3 | 0.29 | -11.6 | -26.3 | -26.4 | -26.4 | -39.8 | 125 | 116 | 0 | `move.seal` 6.2 + 1.6 | [png](day/build.armoury.png) |
| `build.move` | Moved | a pen or building moved or turned in place | the builder | 3 | 0.58 | -17.1 | -32.6 | -31.3 | -30.3 | -39.7 | 125 | 128 | 296 | `ui.letter` 6.6 + 7.9 | [png](day/build.move.png) |
| `park.star:1` | A star | a pen's star gained | the builder | 3 | 0.92 | -14.4 | -29.3 | -25.4 | -22.3 | -22.4 | 1000 | 1210 | 75 | `ui.card` 6.5 + 1.8 | [png](day/park.star_1.png) |
| `park.star:3` | Stars | three stars gained by one click | the builder | 3 | 1.05 | -12.2 | -26.9 | -21.6 | -18.9 | -19.0 | 2000 | 1483 | 80 | `park.gasp` 7.0 + 3.3 | [png](day/park.star_3.png) |
| `park.starLost` | A star lost | a pen's star lost | the builder | 3 | 0.64 | -18.5 | -25.7 | -23.5 | -21.6 | -21.6 | 1000 | 718 | 15 | `ui.card` 1.2 + 3.9 | [png](day/park.starLost.png) |
| `ui.letter` | A letter | a new round's letter | the builder | 3 | 0.60 | -16.7 | -33.7 | -32.4 | -30.6 | -35.8 | 125 | 175 | 361 | `build.shelter` 2.5 + 11.2 | [png](day/ui.letter.png) |
| `park.chime` | The park opens | a day run | the builder | 3 | 1.86 | -11.9 | -26.3 | -21.9 | -19.9 | -19.9 | 500 | 727 | 10 | `park.crowd` 2.6 + 6.5 | [png](day/park.chime.png) |
| `park.crowd` | They are coming in | a day run | the builder | 4 | 1.69 | -20.6 | -36.1 | -33.1 | -30.2 | -30.3 | 500 | 572 | 496 | `park.chime` 2.6 + 6.5 | [png](day/park.crowd.png) |
| `ui.cash` | The day's takings | a day's end | the builder | 3 | 0.75 | -13.8 | -31.3 | -24.8 | -23.0 | -23.4 | 2000 | 2281 | 120 | `park.star:1` 5.8 + 6.8 | [png](day/ui.cash.png) |
| `park.siren` | Something is out | a breakout stops the day | the builder | 2 | 0.98 | -11.1 | -21.4 | -18.8 | -18.1 | -18.5 | 250 | 448 | 15 | `move.island` 4.2 + 8.6 | [png](day/park.siren.png) |
| `park.gasp` | The crowd saw it | a breakout stops the day | the builder | 2 | 0.80 | -12.1 | -26.1 | -23.3 | -21.2 | -21.2 | 500 | 667 | 70 | `move.island` 1.1 + 3.2 | [png](day/park.gasp.png) |
| `day.stun` | Darted; they are relieved | a breakout answered with Stun | the builder | 2 | 1.85 | -6.8 | -28.1 | -25.2 | -22.4 | -23.2 | 250 | 418 | 321 | `build.pen:stegosaurus` 5.9 + 6.9 | [png](day/day.stun.png) |
| `day.lethal` | Shot, far off; they are hushed | a breakout answered with Lethal | the builder | 2 | 1.68 | -8.1 | -27.9 | -27.8 | -21.2 | -25.5 | 63 | 195 | 0 | `build.pen:stegosaurus` 3.2 + 4.5 | [png](day/day.lethal.png) |
| `verdict.met` | Done | a round met | the builder | 1 | 1.35 | -7.7 | -23.6 | -19.7 | -16.7 | -16.7 | 1000 | 743 | 471 | `verdict.late` 5.7 + 4.3 | [png](day/verdict.met.png) |
| `verdict.metLate` | Done, a day late | a round met a day late, for the fee | the builder | 1 | 1.90 | -9.4 | -22.9 | -20.7 | -17.9 | -18.1 | 250 | 276 | 421 | `verdict.missed` 4.2 + 6.1 | [png](day/verdict.metLate.png) |
| `verdict.late` | Not yet: one more day | a round short by a little on its day | the builder | 1 | 0.92 | -10.3 | -21.4 | -19.4 | -17.0 | -17.1 | 250 | 339 | 0 | `verdict.met` 5.7 + 4.3 | [png](day/verdict.late.png) |
| `verdict.bridge` | Not yet: more days | a round missed, bridged | the builder | 1 | 1.37 | -8.8 | -19.4 | -17.1 | -15.2 | -17.4 | 250 | 233 | 205 | `move.lobby` 3.4 + 10.6 | [png](day/verdict.bridge.png) |
| `verdict.missed` | Missed, on to the next | a round missed | the builder | 1 | 2.33 | -7.8 | -19.5 | -17.4 | -15.6 | -18.7 | 125 | 181 | 226 | `verdict.metLate` 4.2 + 6.1 | [png](day/verdict.missed.png) |
| `ui.lost` | One of ours, lost here | R137: a lost one's sign clicked, their card open | the builder | 3 | 1.50 | -10.5 | -26.8 | -23.5 | -19.4 | -20.7 | 250 | 237 | 5 | `ui.card` 8.3 + 2.4 | [png](day/ui.lost.png) |
| `park.mammoths` | The mammoths are here | R138: every part staked and the letter's days up, at a day's end | the builder | 1 | 4.30 | -13.1 | -24.8 | -22.7 | -19.2 | -19.3 | 1000 | 375 | 0 | `build.pen:diplodocus` 6.9 + 11.5 | [png](day/park.mammoths.png) |
| `verdict.last` | The end of it | the last card | the builder | 1 | 2.70 | -8.6 | -23.2 | -20.3 | -16.9 | -17.5 | 250 | 350 | 416 | `verdict.metLate` 5.3 + 5.4 | [png](day/verdict.last.png) |
| `build.tower:3` | A themed tower | a pen's platform upgraded (core's FbPen.tower 3) | the builder | 3 | 1.17 | -13.2 | -28.6 | -24.6 | -21.5 | -21.5 | 1000 | 906 | 441 | `verdict.met` 6.1 + 6.6 | [png](day/build.tower_3.png) |
| `build.tower:5` | Its second tier | the tower upgraded again (FbPen.tower 5) | the builder | 3 | 1.34 | -12.2 | -27.0 | -22.6 | -19.6 | -19.7 | 1000 | 1032 | 446 | `park.chime` 3.1 + 9.2 | [png](day/build.tower_5.png) |
| `park.plot` | Land bought | one of the two plots bought (asked of the builder) | the builder | 3 | 1.18 | -11.6 | -26.3 | -22.8 | -20.1 | -20.2 | 1000 | 547 | 165 | `build.resort` 4.8 + 6.4 | [png](day/park.plot.png) |
| `park.month` | A month gone | the calendar's month turns (asked of the builder) | the builder | 4 | 0.42 | -17.8 | -33.9 | -28.7 | -27.9 | -28.4 | 4000 | 3091 | 30 | `island.coin` 4.6 + 8.0 | [png](day/park.month.png) |
| `move.good` | Good news | the move's good news card | the builder | 2 | 1.58 | -10.2 | -23.1 | -20.3 | -18.5 | -18.5 | 500 | 659 | 386 | `park.crowd` 2.7 + 7.1 | [png](day/move.good.png) |
| `move.bad` | Bad news (not doom) | the move's bad news card | the builder | 2 | 2.02 | -12.2 | -24.3 | -21.6 | -19.7 | -19.9 | 1000 | 755 | 15 | `move.good` 2.0 + 11.4 | [png](day/move.bad.png) |
| `move.clock` | The clock is running | the move's regulatory clock card | the builder | 2 | 2.35 | -1.0 | -24.4 | -20.0 | -18.2 | -18.3 | 1000 | 1507 | 702 | `park.star:1` 2.1 + 19.1 | [png](day/move.clock.png) |
| `move.lobby` | Asking around | the move's lobby card | the builder | 3 | 1.11 | -12.0 | -24.1 | -22.1 | -19.5 | -19.7 | 250 | 315 | 0 | `verdict.late` 1.1 + 9.8 | [png](day/move.lobby.png) |
| `move.lease` | Signed | the move's lease card | the builder | 2 | 2.21 | -9.0 | -26.0 | -23.0 | -18.6 | -19.0 | 500 | 408 | 506 | `verdict.metLate` 4.3 + 7.0 | [png](day/move.lease.png) |
| `move.island` | Somewhere sunny | the move's card naming the island | the builder | 2 | 0.97 | -11.0 | -23.8 | -20.4 | -18.5 | -18.6 | 1000 | 777 | 100 | `park.gasp` 1.1 + 3.2 | [png](day/move.island.png) |
| `move.seal` | Stamped: no | the move's noDice line, the Ministry's seal on the notice (the builder's picture) | the builder | 3 | 0.24 | -5.2 | -20.8 | -21.8 | -21.8 | -22.6 | 250 | 258 | 0 | `build.armoury` 6.2 + 1.6 | [png](day/move.seal.png) |
| `island.coin` | Money spent | the island: a zone taken or set, a crate's price (07's "the coin sound") | the builder | 3 | 0.41 | -12.7 | -26.9 | -22.9 | -21.2 | -21.6 | 4000 | 3362 | 0 | `park.month` 4.6 + 8.0 | [png](day/island.coin.png) |
| `island.crate:triceratops` | A crate opened, its animal out | the island: a crate dropped on our zone opens into a pen | the builder | 3 | 2.14 | -17.2 | -37.3 | -33.6 | -28.3 | -31.8 | 125 | 309 | 551 | `build.pen:stegosaurus` 3.9 + 9.2 | [png](day/island.crate_triceratops.png) |
| `island.crate:velociraptor` | A crate opened, its animal out | the island: a crate dropped on our zone opens into a pen | the builder | 3 | 1.47 | -17.2 | -35.9 | -32.6 | -28.3 | -31.8 | 125 | 337 | 551 | `day.stun` 4.6 + 12.3 | [png](day/island.crate_velociraptor.png) |
| `build.resort` | A resort built | the island: a resort built (40 beds more) | the builder | 3 | 1.09 | -12.7 | -26.1 | -23.1 | -21.2 | -21.2 | 500 | 424 | 5 | `park.plot` 4.8 + 6.4 | [png](day/build.resort.png) |
| `bed:island` | Before the first pen: wind, sea, birds | the first letter put away | everywhere | 5 | 59.84 | -15.9 | -39.5 | -35.4 | -27.1 | -27.3 | 1000 | 1332 | 13355 |  | [png](day/bed_island.png) |
| `bed:first-pens` | Two pens, a few guests, the tune begins | the founders' round | everywhere | 5 | 59.87 | -17.2 | -39.1 | -35.7 | -26.9 | -27.1 | 500 | 782 | 14087 |  | [png](day/bed_first-pens.png) |
| `bed:park` | The park in full voice | the underwriters' round, 1500 a day | everywhere | 5 | 59.87 | -15.7 | -37.1 | -33.4 | -26.1 | -26.3 | 1000 | 863 | 13390 |  | [png](day/bed_park.png) |
| `bed:day-running` | A day running: the turnstiles | a day run | everywhere | 5 | 59.88 | -17.7 | -36.9 | -33.3 | -26.4 | -26.5 | 500 | 748 | 14037 |  | [png](day/bed_day-running.png) |
| `bed:morning` | The morning after: quiet, hammers | the morning after the night | everywhere | 5 | 59.89 | -15.6 | -38.0 | -33.4 | -26.4 | -26.6 | 1000 | 1571 | 13405 |  | [png](day/bed_morning.png) |
| `bed:tune` | The day's tune | by day | everywhere | 5 | 57.67 | -22.9 | -42.5 | -40.4 | -34.2 | -35.8 | 250 | 292 | 3613 |  | [png](day/bed_tune.png) |
| `bed:crowd` | The day's crowd | by day | everywhere | 5 | 59.88 | -22.7 | -42.7 | -38.3 | -33.6 | -34.8 | 2000 | 1384 | 17710 |  | [png](day/bed_crowd.png) |
| `bed:birds` | The day's birds | by day | everywhere | 5 | 58.85 | -24.5 | -48.0 | -40.8 | -35.0 | -35.5 | 4000 | 2044 | 1498 |  | [png](day/bed_birds.png) |
| `bed:calls` | The day's calls | by day | everywhere | 5 | 26.63 | -21.9 | -47.6 | -38.1 | -34.7 | -35.0 | 63 | 168 | 25748 |  | [png](day/bed_calls.png) |
| `bed:river` | The day's river | by day | everywhere | 5 | 59.79 | -24.6 | -48.2 | -44.4 | -36.3 | -36.4 | 2000 | 1102 | 17660 |  | [png](day/bed_river.png) |
| `bed:turnstiles` | The day's turnstiles | by day | everywhere | 5 | 59.81 | -18.4 | -46.3 | -35.4 | -28.9 | -28.9 | 500 | 579 | 14187 |  | [png](day/bed_turnstiles.png) |
| `bed:hammers` | The day's hammers | by day | everywhere | 5 | 56.29 | -20.4 | -48.7 | -41.7 | -29.8 | -29.8 | 500 | 574 | 54589 |  | [png](day/bed_hammers.png) |

### Pairs a person could confuse (5)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `park.gasp` and `move.island`: colour 1.1 dB, shape 3.2 dB apart
- `ui.card` and `park.starLost`: colour 1.2 dB, shape 3.9 dB apart
- `build.pen:stegosaurus` and `day.lethal`: colour 3.2 dB, shape 4.5 dB apart
- `build.pen:triceratops` and `day.lethal`: colour 3.1 dB, shape 4.9 dB apart
- `build.pen:dilophosaurus` and `day.lethal`: colour 3.6 dB, shape 4.6 dB apart

### Louder than they deserve (6)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `ui.refuse` is 5.6 LU over `ui.letter` (and 4 more)
- `ui.card` is 8.8 LU over `ui.letter` (and 6 more)
- `ui.place` is 11.1 LU over `ui.letter` (and 8 more)
- `build.yard` is 4.6 LU over `day.stun` (and 2 more)
- `park.star:3` is 3.5 LU over `day.stun` (and 0 more)
- `ui.lost` is 3.0 LU over `day.stun` (and 0 more)
