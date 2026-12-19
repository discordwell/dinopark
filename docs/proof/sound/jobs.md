# The job by ear (sound, round six, step 1)

05 rule 6: a job is a 3 s pull at a lever; its horn calls the packs within 48 m one at a time, 4 s apart;
the last socket sounds the siren. Gameplay's round thirteen raises `jobPulled {job, at, packs, done, needed}`,
one `noise` of kind `relay` a blast, `lastSocket {at}` and `refilled.taken`. What each now plays
(src/core/view/sounds.ts, src/game/sound/engine.ts, hold.ts):

| moment | heard | from |
|---|---|---|
| holding E (still pulling) | the lever's motor winding up and its ratchet quickening with the share pulled (`relay.hold`, unchanged) | the scene's `hold` |
| let go before 3 s | the pawl drops (one dry click), the lever's slack knocks back and the motor runs down (`relay.hold:letGo`) | the scene: the hold ends and `jobs` did not rise |
| pulled home | the motor stops dead (`relay.hold:caught`) under `job.done`: the ratchet over, the clunk home, and far off the shelter door's bolt, a whole tone higher each socket (`count: done`) | `jobPulled` |
| the horn, a pack called | one blast a `relay` noise, 0.45 s after its tick so the first is heard after the clunk (`count: 1`) | `noise` (relay) |
| the horn, nobody called | the motor coughs and dies, 0.45 s after the clunk (`count: 0`) | `jobPulled` with `packs` 0 |
| the pack answering | its alarm (a hiss and three to five yelps), from its animal nearest you, 1.6 s after the blast's tick, once a blast; whether it was asleep or already watching you | the scene: a pack whose attention turned to `by: 'relay'` (`called`) |
| the last socket | the rotor siren from the shelter, by its own law (whole to 40 m, then falling as the square root of distance) so it is heard across the park and from the side home is; the shelter door makes no sound at your hand | `lastSocket` (`doorOpen` is silent) |
| a rack | one click and ping a round taken, then the bolt (`count: taken`, was the rifle's whole load) | `refilled` |

Found while wiring it (src/game/sound/job.test.ts): on all three reference parks the pack a job's horn calls is a
guard already warning at you (05 rule 12), so its attention never changed and an answer keyed to the attention
event was silent. The answer now comes from the scene's `called` packs.

## Levels, lengths and bands beside their neighbours

Rendered by `node tools/sound/table.ts` (docs/proof/sound/night.json, night.md); a row's metres is where it was
rendered from (0 at you). "nearest other" is the row it is most like by third-octave colour plus 20 ms shape
(night.md's measure; under 4 + 5 dB a person could confuse them). The stand-in for an ear is that measure.

| row | tells | deserves | m | length s | peak dBFS | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `relay.hold` | Keep holding: it is working | 4 | 10 | 5.98 | -15.9 | -24.4 | -24.3 | -29.5 | 125 | 147 | 311 | `job:0` 2.7 + 7.5 |
| `job:letGo` | Let go: the pull kept, stopped | 4 | 1.5 | 3.53 | -11.6 | -28.8 | -23.2 | -29.0 | 125 | 176 | 1584 | `job:0` 1.4 + 8.3 |
| `job.done` | A job done; the door counted it | 3 | 1.5 | 2.41 | -12.0 | -26.9 | -22.4 | -28.7 | 63 | 128 | 246 | `animal.charge:triceratops` 2.3 + 8.1 |
| `job.horn:0` | Nothing heard that | 5 | 10 | 1.52 | -22.9 | -34.1 | -31.5 | -38.3 | 125 | 159 | 150 | `animal.step:triceratops` 3.4 + 6.4 |
| `job.horn` | It called a pack. Get ready | 2 | 10 | 2.04 | -12.8 | -21.6 | -18.8 | -19.2 | 250 | 402 | 241 | `sting.ending` 4.4 + 4.6 |
| `animal.hiss:roused` | Something loud woke it, and it is up | 2 | 10 | 5.08 | -4.6 | -15.1 | -11.9 | -13.5 | 4000 | 3350 | 10 | `member.die` 7.3 + 8.4 |
| `job:1` | Pulled home; one pack called, each answering | 2 | 1.5 | 7.98 | -7.2 | -22.2 | -17.6 | -18.2 | 125 | 252 | 4646 | `big.call:tyrannosaurus:20s` 6.2 + 5.6 |
| `job:2` | Pulled home; 2 packs called, each answering | 2 | 1.5 | 11.98 | -7.2 | -21.9 | -17.2 | -17.9 | 250 | 326 | 4646 | `big.call:tyrannosaurus:35s` 6.9 + 5.7 |
| `job:3` | Pulled home; 3 packs called, each answering | 2 | 1.5 | 15.98 | -7.2 | -21.9 | -17.2 | -17.9 | 250 | 375 | 4646 | `big.call:tyrannosaurus:20s` 7.4 + 5.7 |
| `night.siren` | The last one. Go home, and it is waiting | 2 | 60 | 12.60 | -9.0 | -19.8 | -16.2 | -16.3 | 1000 | 741 | 1804 | `big.call:triceratops:35s` 2.7 + 10.0 |
| `night.siren:200m` | The last one, from far off: go home, that way | 2 | 200 | 12.64 | -11.3 | -22.3 | -19.3 | -19.3 | 1000 | 719 | 1799 | `big.call:triceratops:35s` 2.5 + 10.0 |
| `rack.take:6` | Six rounds into the rifle | 4 | 0 | 2.06 | -13.2 | -26.5 | -23.9 | -24.3 | 4000 | 3378 | 1082 | `animal.tell:velociraptor` 2.0 + 8.4 |
| `door.barred` | Locked. Not yet | 4 | 0 | 1.16 | -16.2 | -27.5 | -25.5 | -25.8 | 1000 | 995 | 125 | `member.hit` 5.2 + 7.7 |
| `rifle.reload` | Rounds into the rifle | 4 | 0 | 0.88 | -12.1 | -26.5 | -23.9 | -24.2 | 2000 | 2295 | 5 | `animal.tell:velociraptor` 1.4 + 13.9 |
| `animal.call:velociraptor` | It is coming for you | 3 | 10 | 1.27 | -8.0 | -25.8 | -21.9 | -21.9 | 1000 | 924 | 5 | `animal.die:velociraptor` 4.9 + 5.9 |
| `player.die` | You are dead | 1 | 0 | 1.51 | -6.0 | -18.8 | -15.9 | -19.2 | 63 | 192 | 271 | `player.wake` 2.0 + 9.4 |
| `rifle.shot` | You fired. Everything heard | 1 | 0 | 1.73 | -0.6 | -15.1 | -10.1 | -15.2 | 63 | 119 | 5 | `member.hit` 5.8 + 6.0 |

Read against round four's deserving ladder: none of these rows is in night.md's "louder than they deserve"
list (that list's twelve rows are older sounds), and none is in its confusable pairs. The siren was at first
-9.0 LUFS max at 60 m, louder than a shot (-10.1); it is now 0.14 (was 0.32) under its law: -16.2 at 60 m,
-19.3 at 200 m, against your death's -15.9.

## The horn counted back from a tape

`node tools/sound/count.ts` renders the page's job rows (src/soundpage/night.ts `job`) through the game's engine,
the lever 1.5 m ahead, the night's bed under it, each called pack (two raptors) on its own side (ahead left,
behind right, behind), and reads back from the sound alone each blast (onsets in a narrow band between the
horn's two tones, 255 Hz Q 4) and each answer (onsets in the hiss band, 3.5 kHz, after a blast), with the side
each answer is louder on. The stand-in for an ear with eyes shut is this onset count.

| tape | blasts read back | at s | answers read back | answers' side |
|---|---|---|---|---|
| `job:letGo` | 0 | - | 0 | - |
| `job:0` | 0 | - | 0 | - |
| `job:1` | 1 | 3.80 | 1 | left 9.8 dB |
| `job:2` | 2 | 3.80, 7.82 | 2 | left 9.8 dB; right 10.0 dB |
| `job:3` | 3 | 3.80, 7.82, 11.82 | 3 | left 9.8 dB; right 10.0 dB; centre 0.7 dB (behind) |

The third pack stands behind: left and right cannot say so; the engine darkens a sound behind you
(PLACE.behindHz), which only a person can judge.
