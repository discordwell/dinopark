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
| `day.stun` | Darted; they are relieved | a breakout answered with Stun | the builder | 2 | 1.85 | -11.1 | -27.4 | -24.5 | -19.2 | -23.1 | 125 | 256 | 55 | `sky.rocket` 5.8 + 11.4 | [png](day/day.stun.png) |
| `day.lethal` | Shot, far off; they are hushed | a breakout answered with Lethal | the builder | 2 | 1.67 | -10.7 | -25.3 | -23.2 | -19.7 | -25.6 | 63 | 141 | 40 | `build.yard` 4.6 + 4.6 | [png](day/day.lethal.png) |
| `verdict.met` | Done | a round met | the builder | 1 | 1.49 | -9.7 | -22.3 | -19.6 | -16.8 | -16.8 | 1000 | 759 | 476 | `park.plot` 3.9 + 6.1 | [png](day/verdict.met.png) |
| `verdict.metLate` | Done, a day late | a round met a day late, for the fee | the builder | 1 | 2.00 | -10.9 | -22.8 | -20.7 | -17.9 | -18.0 | 500 | 355 | 421 | `ui.lost` 5.6 + 3.3 | [png](day/verdict.metLate.png) |
| `verdict.late` | Not yet: one more day | a round short by a little on its day | the builder | 1 | 1.06 | -11.2 | -20.8 | -18.7 | -17.1 | -17.2 | 500 | 359 | 226 | `move.lobby` 1.1 + 7.3 | [png](day/verdict.late.png) |
| `verdict.bridge` | Not yet: more days | a round missed, bridged | the builder | 1 | 1.52 | -12.5 | -20.8 | -18.6 | -16.7 | -17.5 | 500 | 279 | 210 | `ui.lost` 2.9 + 7.9 | [png](day/verdict.bridge.png) |
| `verdict.missed` | Missed, on to the next | a round missed | the builder | 1 | 2.41 | -9.8 | -21.1 | -19.2 | -17.5 | -18.7 | 250 | 239 | 501 | `verdict.metLate` 3.9 + 5.4 | [png](day/verdict.missed.png) |
| `ui.lost` | One of ours, lost here | R137: a lost one's sign clicked, their card open | the builder | 3 | 1.87 | -13.1 | -23.0 | -21.0 | -19.5 | -20.5 | 250 | 238 | 20 | `verdict.metLate` 5.6 + 3.3 | [png](day/ui.lost.png) |
| `park.mammoths` | The mammoths are here | R138: every part staked and the letter's days up, at a day's end | the builder | 1 | 4.29 | -10.8 | -19.4 | -19.6 | -17.5 | -19.3 | 63 | 121 | 15 | `evening.phrase:10` 6.0 + 4.1 | [png](day/park.mammoths.png) |
| `verdict.last` | The end of it | the last card | the builder | 1 | 2.84 | -9.2 | -22.1 | -19.5 | -16.6 | -17.3 | 250 | 459 | 877 | `gates.open` 3.3 + 3.9 | [png](day/verdict.last.png) |
| `build.tower:3` | A themed tower | a pen's platform upgraded (core's FbPen.tower 3) | the builder | 3 | 1.39 | -15.5 | -27.3 | -23.6 | -21.6 | -21.7 | 1000 | 891 | 536 | `park.crowd` 4.5 + 8.2 | [png](day/build.tower_3.png) |
| `build.tower:5` | Its second tier | the tower upgraded again (FbPen.tower 5) | the builder | 3 | 1.52 | -12.4 | -25.4 | -21.7 | -19.2 | -19.2 | 1000 | 1026 | 621 | `park.crowd` 5.3 + 6.8 | [png](day/build.tower_5.png) |
| `park.plot` | Land bought | one of the two plots bought (asked of the builder) | the builder | 3 | 1.41 | -14.4 | -24.9 | -22.2 | -20.0 | -20.0 | 1000 | 532 | 501 | `build.resort` 5.0 + 4.1 | [png](day/park.plot.png) |
| `park.month` | A month gone | the calendar's month turns (asked of the builder) | the builder | 4 | 0.42 | -17.8 | -33.5 | -29.4 | -27.5 | -28.0 | 4000 | 3061 | 30 | `island.coin` 4.6 + 6.3 | [png](day/park.month.png) |
| `chair.roll` | (nothing said: the view moved) | the chair's move, each way (7.4: 0.8 to 1.4 s) | the builder | 5 | 0.69 | -16.7 | -30.8 | -28.2 | -26.4 | -26.6 | 500 | 585 | 110 | `park.gasp` 4.3 + 5.3 | [png](day/chair.roll.png) |
| `radio.chatter` | Your people, talking | an order given or answered (wordless) | the builder | 4 | 0.66 | -20.8 | -30.9 | -28.6 | -26.6 | -26.7 | 500 | 723 | 60 | `sky.cry` 4.8 + 4.8 | [png](day/radio.chatter.png) |
| `truck.arrive` | The station is there | the station truck stops where it was sent | the builder | 3 | 3.37 | -5.5 | -16.2 | -16.9 | -15.3 | -21.9 | 63 | 118 | 812 | `gates.shut` 5.1 + 6.2 | [png](day/truck.arrive.png) |
| `rotor.pass` | The helicopter is there | the helicopter sent | the builder | 3 | 4.41 | -12.1 | -30.6 | -26.1 | -22.8 | -23.0 | 1000 | 1096 | 1844 | `evening.phrase:27` 8.0 + 5.5 | [png](day/rotor.pass.png) |
| `gates.shut` | The main gates are shut | Evacuate (or the first blow): the main gates shut | the builder | 2 | 3.62 | -12.0 | -26.7 | -25.4 | -19.6 | -26.7 | 63 | 184 | 1684 | `evening.phrase:10` 4.2 + 5.9 | [png](day/gates.shut.png) |
| `gates.open` | The main gates are open | the breakout over: the main gates open | the builder | 3 | 2.71 | -14.6 | -28.9 | -26.6 | -25.3 | -26.2 | 500 | 367 | 476 | `verdict.last` 3.3 + 3.9 | [png](day/gates.open.png) |
| `move.good` | Good news | the move's good news card | the builder | 2 | 1.57 | -9.6 | -22.9 | -20.0 | -18.1 | -18.3 | 500 | 685 | 386 | `verdict.met` 5.8 + 4.5 | [png](day/move.good.png) |
| `move.bad` | Bad news (not doom) | the move's bad news card | the builder | 2 | 2.02 | -12.2 | -24.3 | -21.6 | -19.7 | -19.9 | 1000 | 755 | 15 | `line.open` 2.8 + 5.5 | [png](day/move.bad.png) |
| `move.clock` | The clock is running | the move's regulatory clock card | the builder | 2 | 2.50 | -8.6 | -24.1 | -18.5 | -18.0 | -18.1 | 1000 | 1457 | 702 | `evening.phrase:4` 3.2 + 17.7 | [png](day/move.clock.png) |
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
| `line.sight` | It counts | the test cabin passes something worth seeing | the builder | 2 | 0.89 | -20.1 | -27.1 | -24.2 | -23.0 | -23.1 | 1000 | 1028 | 5 | `sky.rises` 3.0 + 5.3 | [png](day/line.sight.png) |
| `line.spoil` | It spoils the ride | the test cabin passes the keepers’ works | the builder | 2 | 0.50 | -15.4 | -25.9 | -25.7 | -24.2 | -32.7 | 125 | 149 | 120 | `build.shelter` 4.0 + 6.0 | [png](day/line.spoil.png) |
| `line.open` | The gondola opens | Open it | the builder | 3 | 1.90 | -10.1 | -22.4 | -19.6 | -17.2 | -17.3 | 1000 | 948 | 226 | `park.chime` 2.7 + 4.1 | [png](day/line.open.png) |
| `line.tune` | A station’s tune | the view is near a station | the builder | 1 | 2.90 | -18.5 | -29.5 | -26.3 | -24.7 | -24.8 | 1000 | 1087 | 727 | `evening.phrase:4` 0.7 + 9.9 | [png](day/line.tune.png) |
| `sky.rocket` | A rocket opens | the evening of the town’s last day | the builder | 2 | 1.45 | -12.3 | -28.1 | -26.0 | -20.7 | -26.6 | 125 | 252 | 5 | `line.tower` 8.6 + 6.1 | [png](day/sky.rocket.png) |
| `sky.rises` | A rocket goes up | the evening of the town’s last day | the builder | 1 | 0.92 | -36.1 | -46.3 | -42.8 | -40.9 | -40.9 | 1000 | 1237 | 115 | `line.sight` 3.0 + 5.3 | [png](day/sky.rises.png) |
| `evening.phrase:4` | The last evening’s waltz, the box alone | the last of them stands before the town | the builder | 4 | 7.75 | -16.6 | -30.7 | -26.8 | -23.2 | -23.3 | 1000 | 1078 | 902 | `line.tune` 0.7 + 9.9 | [png](day/evening.phrase_4.png) |
| `evening.phrase:10` | The last evening’s waltz | his animals go round | the builder | 4 | 7.55 | -14.0 | -27.9 | -25.1 | -22.2 | -23.0 | 1000 | 462 | 902 | `verdict.last` 2.7 + 4.8 | [png](day/evening.phrase_10.png) |
| `evening.phrase:27` | The last evening’s end | all the rockets, and the photograph | the builder | 4 | 13.79 | -10.4 | -25.8 | -22.7 | -17.4 | -17.8 | 125 | 465 | 1203 | `verdict.last` 2.6 + 4.7 | [png](day/evening.phrase_27.png) |
| `evening.camera` | The photograph is taken | the end of the town’s last evening | the builder | 2 | 0.27 | -19.1 | -39.4 | -37.4 | -37.4 | -38.8 | 250 | 525 | 0 | `sky.plunge` 5.6 + 9.9 | [png](day/evening.camera.png) |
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
| `bed:morning` | The morning after: quiet, hammers | the morning after the night | everywhere | 5 | 59.89 | -15.1 | -37.6 | -33.1 | -26.4 | -26.6 | 1000 | 1389 | 13405 |  | [png](day/bed_morning.png) |
| `bed:tune` | The day's tune | by day | everywhere | 5 | 57.93 | -20.0 | -33.5 | -31.3 | -27.9 | -28.9 | 250 | 323 | 1012 |  | [png](day/bed_tune.png) |
| `bed:crowd` | The day's crowd | by day | everywhere | 5 | 59.88 | -22.7 | -42.8 | -38.3 | -33.6 | -34.8 | 2000 | 1383 | 17710 |  | [png](day/bed_crowd.png) |
| `bed:birds` | The day's birds | by day | everywhere | 5 | 58.85 | -24.5 | -48.0 | -40.8 | -35.0 | -35.5 | 4000 | 2044 | 1498 |  | [png](day/bed_birds.png) |
| `bed:calls` | The day's calls | by day | everywhere | 5 | 26.63 | -21.9 | -47.6 | -38.1 | -34.7 | -35.0 | 63 | 168 | 25748 |  | [png](day/bed_calls.png) |
| `bed:river` | The day's river | by day | everywhere | 5 | 59.79 | -24.6 | -48.2 | -44.4 | -36.3 | -36.4 | 2000 | 1101 | 17660 |  | [png](day/bed_river.png) |
| `bed:turnstiles` | The day's turnstiles | by day | everywhere | 5 | 59.81 | -18.4 | -45.8 | -40.9 | -28.8 | -28.9 | 500 | 498 | 14187 |  | [png](day/bed_turnstiles.png) |
| `bed:hammers` | The day's hammers | by day | everywhere | 5 | 56.41 | -20.4 | -45.4 | -39.1 | -29.8 | -29.8 | 250 | 371 | 54589 |  | [png](day/bed_hammers.png) |
| `bed:island-out` | The island from above: sea all round, palms, the town far off | the island zoomed out | everywhere | 5 | 59.88 | -17.0 | -37.8 | -33.1 | -25.3 | -25.6 | 1000 | 1650 | 5407 |  | [png](day/bed_island-out.png) |
| `bed:island-landing` | Close on the landing: its pens, its guests, the sea | the island zoomed in on the landing | everywhere | 5 | 59.89 | -18.8 | -38.8 | -34.6 | -27.1 | -27.2 | 500 | 1392 | 5142 |  | [png](day/bed_island-landing.png) |
| `bed:island-herd` | Close on a herd: its calls and feet | the island zoomed in on a zone with a herd | everywhere | 5 | 59.89 | -19.3 | -39.5 | -35.9 | -27.3 | -27.4 | 500 | 1013 | 5031 |  | [png](day/bed_island-herd.png) |
| `bed:island-town` | Close by the town: its murmur and its band | the island zoomed in by the town | everywhere | 5 | 59.83 | -14.2 | -36.6 | -33.1 | -21.9 | -21.9 | 1000 | 1086 | 5412 |  | [png](day/bed_island-town.png) |
| `bed:island:sea` | The island's sea | the island by day | everywhere | 5 | 59.84 | -20.3 | -40.0 | -34.3 | -29.6 | -30.6 | 1000 | 2109 | 5563 |  | [png](day/bed_island_sea.png) |
| `bed:island:palms` | The island's palms | the island by day | everywhere | 5 | 59.91 | -22.4 | -45.3 | -40.9 | -32.2 | -32.3 | 1000 | 1967 | 1559 |  | [png](day/bed_island_palms.png) |
| `bed:island:town` | The island's town | the island by day | everywhere | 5 | 59.65 | -21.5 | -45.1 | -35.2 | -29.3 | -29.4 | 1000 | 885 | 5613 |  | [png](day/bed_island_town.png) |
| `bed:island:birds` | The island's birds | the island by day | everywhere | 5 | 59.68 | -23.3 | -46.1 | -39.1 | -31.8 | -31.9 | 500 | 795 | 5056 |  | [png](day/bed_island_birds.png) |
| `bed:island:pens` | The island's pens | the island by day | everywhere | 5 | 59.60 | -19.3 | -44.1 | -35.2 | -28.1 | -28.2 | 500 | 678 | 5427 |  | [png](day/bed_island_pens.png) |
| `bed:island:herds` | The island's herds | the island by day | everywhere | 5 | 59.65 | -20.9 | -43.1 | -36.7 | -29.2 | -29.2 | 500 | 617 | 4766 |  | [png](day/bed_island_herds.png) |
| `bed:island:guests` | The island's guests | the island by day | everywhere | 5 | 59.77 | -18.9 | -42.4 | -38.8 | -28.0 | -28.0 | 500 | 1079 | 40507 |  | [png](day/bed_island_guests.png) |

### Pairs a person could confuse (6)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `coaster.scream` and `sky.cry`: colour 2.4 dB, shape 3.1 dB apart
- `park.chime` and `line.open`: colour 2.7 dB, shape 4.1 dB apart
- `build.control` and `glass.thud`: colour 3.8 dB, shape 3.1 dB apart
- `verdict.last` and `gates.open`: colour 3.3 dB, shape 3.9 dB apart
- `verdict.last` and `evening.phrase:27`: colour 2.6 dB, shape 4.7 dB apart
- `verdict.last` and `evening.phrase:10`: colour 2.7 dB, shape 4.8 dB apart

### Louder than they deserve (84)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `hand.ok` is 6.1 LU over `coaster.scream` (and 1 more)
- `ui.pick` is 10.6 LU over `coaster.scream` (and 3 more)
- `ui.turn` is 8.4 LU over `coaster.scream` (and 1 more)
- `ui.refuse` is 18.4 LU over `coaster.scream` (and 6 more)
- `ui.click` is 15.4 LU over `coaster.scream` (and 3 more)
- `ui.card` is 21.6 LU over `coaster.scream` (and 8 more)
- `advisor.say` is 4.7 LU over `coaster.scream` (and 0 more)
- `build.path` is 11.5 LU over `coaster.scream` (and 3 more)
- `ui.place` is 18.3 LU over `coaster.scream` (and 6 more)
- `build.pen:gallimimus` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:stegosaurus` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:triceratops` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:diplodocus` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:dilophosaurus` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:velociraptor` is 20.9 LU over `sky.rises` (and 6 more)
- `build.pen:tyrannosaurus` is 20.9 LU over `sky.rises` (and 6 more)
- `build.mend:velociraptor` is 21.0 LU over `sky.rises` (and 6 more)
- `build.mend:triceratops` is 21.0 LU over `sky.rises` (and 6 more)
- `build.yard` is 21.3 LU over `sky.rises` (and 6 more)
- `build.station` is 19.8 LU over `sky.rises` (and 5 more)
- `build.control` is 21.3 LU over `sky.rises` (and 6 more)
- `build.shelter` is 19.8 LU over `sky.rises` (and 5 more)
- `build.stake` is 21.6 LU over `sky.rises` (and 6 more)
- `build.armoury` is 19.4 LU over `sky.rises` (and 4 more)
- `build.move` is 19.2 LU over `sky.rises` (and 4 more)
- `park.star:1` is 18.5 LU over `sky.rises` (and 3 more)
- `park.star:3` is 21.9 LU over `sky.rises` (and 7 more)
- `park.starLost` is 19.3 LU over `sky.rises` (and 4 more)
- `ui.letter` is 18.0 LU over `sky.rises` (and 3 more)
- `park.chime` is 21.2 LU over `sky.rises` (and 6 more)
- `park.crowd` is 13.2 LU over `coaster.scream` (and 3 more)
- `ui.cash` is 17.8 LU over `sky.rises` (and 3 more)
- `park.siren` is 22.7 LU over `sky.rises` (and 2 more)
- `park.gasp` is 19.8 LU over `sky.rises` (and 1 more)
- `day.stun` is 21.7 LU over `sky.rises` (and 1 more)
- `day.lethal` is 21.1 LU over `sky.rises` (and 1 more)
- `ui.lost` is 21.4 LU over `sky.rises` (and 6 more)
- `build.tower:3` is 19.2 LU over `sky.rises` (and 4 more)
- `build.tower:5` is 21.7 LU over `sky.rises` (and 6 more)
- `park.plot` is 20.9 LU over `sky.rises` (and 6 more)
- `park.month` is 15.9 LU over `coaster.scream` (and 3 more)
- `chair.roll` is 17.0 LU over `coaster.scream` (and 9 more)
- `radio.chatter` is 16.8 LU over `coaster.scream` (and 4 more)
- `truck.arrive` is 25.6 LU over `sky.rises` (and 16 more)
- `rotor.pass` is 18.1 LU over `sky.rises` (and 3 more)
- `gates.shut` is 21.3 LU over `sky.rises` (and 1 more)
- `gates.open` is 15.6 LU over `sky.rises` (and 3 more)
- `move.good` is 22.8 LU over `sky.rises` (and 2 more)
- `move.bad` is 21.2 LU over `sky.rises` (and 1 more)
- `move.clock` is 22.9 LU over `sky.rises` (and 2 more)
- `move.lobby` is 21.0 LU over `sky.rises` (and 6 more)
- `move.lease` is 22.0 LU over `sky.rises` (and 2 more)
- `move.island` is 22.4 LU over `sky.rises` (and 2 more)
- `move.seal` is 20.9 LU over `sky.rises` (and 6 more)
- `island.coin` is 19.5 LU over `sky.rises` (and 4 more)
- `island.crate:triceratops` is 19.2 LU over `sky.rises` (and 4 more)
- `island.crate:velociraptor` is 19.2 LU over `sky.rises` (and 4 more)
- `build.resort` is 19.5 LU over `sky.rises` (and 4 more)
- `island.arrive` is 24.4 LU over `sky.rises` (and 3 more)
- `island.takings:1` is 17.8 LU over `sky.rises` (and 3 more)
- `island.takings:6` is 21.0 LU over `sky.rises` (and 6 more)
- `island.young:gallimimus` is 18.2 LU over `sky.rises` (and 3 more)
- `line.sight` is 17.9 LU over `sky.rises` (and 0 more)
- `line.spoil` is 16.7 LU over `sky.rises` (and 0 more)
- `line.open` is 23.7 LU over `sky.rises` (and 10 more)
- `sky.rocket` is 20.2 LU over `sky.rises` (and 1 more)
- `evening.phrase:4` is 20.2 LU over `coaster.scream` (and 7 more)
- `evening.phrase:10` is 21.2 LU over `coaster.scream` (and 8 more)
- `evening.phrase:27` is 26.0 LU over `coaster.scream` (and 33 more)
- `evening.camera` is 3.5 LU over `sky.rises` (and 0 more)
- `coaster.rush` is 12.1 LU over `sky.rises` (and 0 more)
- `ride.dive:1` is 12.2 LU over `sky.rises` (and 2 more)
- `ride.dive:5` is 13.4 LU over `sky.rises` (and 2 more)
- `glass.thud` is 27.5 LU over `sky.rises` (and 27 more)
- `glass.claws` is 22.8 LU over `sky.rises` (and 7 more)
- `glass.spit` is 11.1 LU over `sky.rises` (and 2 more)
- `sky.cry` is 20.4 LU over `coaster.scream` (and 7 more)
- `sky.plunge` is 18.1 LU over `coaster.scream` (and 6 more)
- `island.build` is 21.7 LU over `sky.rises` (and 6 more)
- `island.set.locked` is 21.0 LU over `sky.rises` (and 6 more)
- `island.set.tours` is 18.4 LU over `sky.rises` (and 3 more)
- `island.set.roam` is 21.1 LU over `sky.rises` (and 6 more)
- `island.set.hunt` is 20.8 LU over `sky.rises` (and 5 more)
- `island.loose:gallimimus` is 18.2 LU over `sky.rises` (and 3 more)
