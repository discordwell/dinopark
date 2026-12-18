# The night's sounds, measured

Rendered by `node tools/sound/table.ts`: each row alone in the night's space, a placed one 10 m ahead (heard at its own volume), at 44100 Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts `Deserves`).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animal.call:velociraptor@0.6` | It is coming for you | attention (hostile) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.27 | -12.4 | -33.6 | -29.6 | -26.3 | -26.4 | 1000 | 924 | 5 | `animal.die:velociraptor` 4.9 + 5.9 | [png](night/animal.call_velociraptor@0.6.png) |
| `pack.chitter` | The whole pack has turned | packAlerted | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.57 | -13.5 | -33.7 | -26.1 | -23.7 | -24.1 | 4000 | 3006 | 150 | `rack.empty` 3.8 + 4.7 | [png](night/pack.chitter.png) |
| `pack.chitter:leap@0.8` | It is in the air | leap | at you | 2 | 1.57 | -15.4 | -35.6 | -28.1 | -25.6 | -26.0 | 4000 | 3006 | 150 | `rack.empty` 3.8 + 4.7 | [png](night/pack.chitter_leap@0.8.png) |
| `animal.call:tyrannosaurus` | The big one is out | headlineCall | heard from anywhere (05: the big one hears horns 200 m off) | 1 | 2.52 | -4.3 | -21.9 | -19.7 | -17.5 | -21.0 | 63 | 156 | 331 | `animal.roar:tyrannosaurus` 0.3 + 3.8 | [png](night/animal.call_tyrannosaurus.png) |
| `animal.roar:tyrannosaurus` | The big one hunts you | strikeStart | the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells) | 1 | 2.87 | -1.3 | -17.5 | -15.5 | -13.5 | -17.2 | 63 | 156 | 130 | `animal.call:tyrannosaurus` 0.3 + 3.8 | [png](night/animal.roar_tyrannosaurus.png) |
| `animal.roar:triceratops@0.8` | It is about to charge | windup (charge) | within 6 m of it (TRUCE.blunderMetres) | 2 | 2.37 | -9.3 | -26.5 | -22.2 | -20.3 | -20.6 | 500 | 428 | 371 | `station.save` 4.5 + 2.9 | [png](night/animal.roar_triceratops@0.8.png) |
| `animal.charge:triceratops` | It is running at you | charge | within 6 m of it | 2 | 2.28 | -7.7 | -26.5 | -23.5 | -19.1 | -20.9 | 250 | 184 | 962 | `station.save` 4.2 + 5.4 | [png](night/animal.charge_triceratops.png) |
| `animal.die:velociraptor` | That one is dead now | actorDown | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.49 | -3.9 | -27.0 | -23.1 | -19.8 | -19.8 | 1000 | 716 | 236 | `animal.call:velociraptor@0.6` 4.9 + 5.9 | [png](night/animal.die_velociraptor.png) |
| `animal.step:triceratops` | Something heavy walks there | the view, each footfall | the view | 4 | 1.36 | -9.8 | -26.3 | -24.2 | -20.0 | -21.7 | 250 | 171 | 5 | `member.hit` 7.0 + 6.6 | [png](night/animal.step_triceratops.png) |
| `step.sprint:scatter@0.3` | Small things fled your noise | scatter | each small one in a loud act's reach | 5 | 1.00 | -29.5 | -52.4 | -46.0 | -43.3 | -44.5 | 4000 | 1657 | 25 | `rifle.shot` 6.1 + 9.9 | [png](night/step.sprint_scatter@0.3.png) |
| `relay.on@2.5` | Everything heard that. Get ready | noise (relay): a hold begins | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 3.69 | -5.2 | -16.3 | -12.4 | -11.4 | -11.7 | 250 | 417 | 296 | `contain.failed` 2.7 + 8.5 | [png](night/relay.on@2.5.png) |
| `relay.breaker` | The power is on now | relayOn | at the box | 3 | 2.13 | -10.5 | -29.2 | -28.1 | -22.1 | -24.6 | 63 | 161 | 15 | `animal.charge:triceratops` 4.3 + 5.5 | [png](night/relay.breaker.png) |
| `relay.already` | This one is already on | relayAlreadyOn | at the box | 4 | 1.43 | -14.0 | -32.1 | -28.1 | -24.9 | -28.1 | 125 | 185 | 10 | `member.die` 6.5 + 3.4 | [png](night/relay.already.png) |
| `station.dead` | No power here | stationDead | at the station | 4 | 0.92 | -8.2 | -37.2 | -30.0 | -27.3 | -27.8 | 4000 | 3505 | 5 | `rifle.dry` 1.3 + 13.8 | [png](night/station.dead.png) |
| `rack.empty` | Nothing left to take here | rackEmpty | at the station | 4 | 1.45 | -18.0 | -36.8 | -28.4 | -25.5 | -26.0 | 4000 | 3041 | 135 | `pack.chitter` 3.8 + 4.7 | [png](night/rack.empty.png) |
| `door.open@0.5` | A door opens | saved (with station.save) | at the station | 4 | 1.82 | -17.4 | -34.4 | -30.8 | -27.3 | -31.3 | 63 | 143 | 366 | `relay.already` 2.3 + 8.9 | [png](night/door.open@0.5.png) |
| `station.save` | Safe here; you will wake here | saved | at the station | 4 | 2.42 | -19.8 | -32.7 | -29.1 | -26.0 | -31.8 | 125 | 173 | 421 | `animal.roar:triceratops@0.8` 4.5 + 2.9 | [png](night/station.save.png) |
| `door.barred` | Locked. Not yet | doorBarred | at your hand | 4 | 1.16 | -10.2 | -26.9 | -21.4 | -19.5 | -19.8 | 1000 | 995 | 125 | `member.shout` 4.5 + 5.8 | [png](night/door.barred.png) |
| `door.open` | The way out is open | doorOpen | at your hand | 3 | 1.45 | -9.9 | -25.8 | -22.0 | -19.2 | -23.0 | 63 | 150 | 351 | `player.die` 3.9 + 7.7 | [png](night/door.open.png) |
| `rifle.shot` | You fired. Everything heard | shot | a shot wakes a pack 72 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 0.96 | -0.7 | -17.0 | -12.6 | -10.6 | -15.5 | 63 | 130 | 5 | `animal.step:triceratops` 9.0 + 5.8 | [png](night/rifle.shot.png) |
| `rifle.dry` | Empty | dryFire | at your hand | 3 | 0.47 | -10.2 | -33.5 | -26.6 | -26.6 | -27.1 | 4000 | 3340 | 5 | `station.dead` 1.3 + 13.8 | [png](night/rifle.dry.png) |
| `rifle.reload` | Rounds into the rifle | refilled (armed), reloaded (armed) | at your hand | 4 | 0.88 | -12.1 | -32.0 | -26.5 | -23.9 | -24.2 | 2000 | 2295 | 5 | `animal.tell:velociraptor` 1.4 + 13.9 | [png](night/rifle.reload.png) |
| `station.refill` | Rounds taken from the rack | refilled | at your hand | 4 | 0.84 | -13.3 | -34.4 | -27.1 | -25.4 | -25.8 | 4000 | 3113 | 180 | `station.dead` 1.1 + 14.4 | [png](night/station.refill.png) |
| `flare.throw` | You threw a flare | flareThrown | lands 12 m ahead | 4 | 0.91 | -11.0 | -30.9 | -25.1 | -24.0 | -24.2 | 500 | 737 | 135 | `door.barred` 4.6 + 9.5 | [png](night/flare.throw.png) |
| `flare.burn@0.7` | Your flare burns over there | flareThrown | wakes a pack 72 m off (TRUCE.noise.flare) | 4 | 3.60 | -25.5 | -37.8 | -30.7 | -30.0 | -32.4 | 8000 | 8273 | 100 | `animal.hiss:roused` 7.4 + 8.7 | [png](night/flare.burn@0.7.png) |
| `step.walk` | You are walking | footstep (walk) | no animal hears a walk | 5 | 0.74 | -25.1 | -42.1 | -36.7 | -36.7 | -41.5 | 125 | 214 | 0 | `step.sprint` 0.7 + 0.1 | [png](night/step.walk.png) |
| `step.sprint` | You are running, and heard | footstep (sprint) | wakes a pack 36 m off (TRUCE.noise.sprint) | 4 | 1.01 | -23.0 | -40.3 | -34.4 | -34.4 | -39.3 | 125 | 203 | 0 | `step.walk` 0.7 + 0.1 | [png](night/step.sprint.png) |
| `player.die` | You are dead | hit (you) | you | 1 | 1.51 | -6.0 | -23.3 | -18.8 | -15.9 | -19.2 | 63 | 192 | 271 | `player.wake` 2.0 + 9.4 | [png](night/player.die.png) |
| `player.wake` | You are back | reloaded | you | 3 | 1.65 | -7.7 | -24.7 | -21.5 | -19.1 | -21.5 | 63 | 177 | 611 | `player.die` 2.0 + 9.4 | [png](night/player.wake.png) |
| `member.shout` | A man steps in front of you | steppedIn | beside you | 2 | 1.46 | -12.1 | -29.4 | -24.4 | -21.7 | -21.9 | 500 | 518 | 20 | `member.die` 2.4 + 4.4 | [png](night/member.shout.png) |
| `member.hit` | He took it for you | hit (a member) | beside you | 1 | 1.25 | -8.0 | -22.7 | -19.8 | -17.0 | -21.1 | 63 | 180 | 65 | `relay.already` 5.0 + 6.7 | [png](night/member.hit.png) |
| `member.die` | He is dead | hit (a member, died) | beside you | 2 | 1.25 | -10.6 | -26.0 | -22.1 | -19.1 | -19.2 | 1000 | 708 | 30 | `member.shout` 2.4 + 4.4 | [png](night/member.die.png) |
| `radio.rollCall` | Your detail answering | rollCall | your radio | 4 | 2.14 | -15.4 | -26.8 | -22.7 | -21.7 | -21.7 | 500 | 734 | 200 | `animal.roar:triceratops@0.8` 6.2 + 7.9 | [png](night/radio.rollCall.png) |
| `contain.failed` | The contain has failed | containFailed | you | 2 | 3.02 | -11.7 | -26.2 | -23.4 | -20.3 | -20.4 | 250 | 362 | 296 | `animal.roar:tyrannosaurus` 5.5 + 5.2 | [png](night/contain.failed.png) |
| `sting.ending` | It is over | ended | you | 3 | 2.72 | -12.7 | -27.6 | -23.2 | -20.0 | -20.4 | 250 | 293 | 291 | `animal.call:tyrannosaurus` 4.0 + 6.0 | [png](night/sting.ending.png) |
| `animal.hiss:found` | It has seen you. Freeze or back off | attention (warning), and the view repeating it | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 5.80 | -6.9 | -27.0 | -18.5 | -12.0 | -13.6 | 4000 | 4471 | 2761 | `animal.tell:velociraptor` 4.1 + 19.5 | [png](night/animal.hiss_found.png) |
| `animal.hiss:roused` | Something loud woke it, and it is up | attention (warning) after a loud act, and the view repeating it | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 5.08 | -4.6 | -23.4 | -15.1 | -11.9 | -13.5 | 4000 | 3350 | 10 | `flare.burn@0.7` 7.4 + 8.7 | [png](night/animal.hiss_roused.png) |
| `animal.feed:velociraptor` | Something is eating over there | the scene: a pack feeding, heads down | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 4 | 7.80 | -5.6 | -34.6 | -29.6 | -22.9 | -23.4 | 2000 | 1174 | 491 | `animal.tell:velociraptor` 8.8 + 11.1 | [png](night/animal.feed_velociraptor.png) |
| `animal.tell:velociraptor` | It leaps this very second | the scene: a raptor crouched to leap | at you | 2 | 1.69 | -6.6 | -28.8 | -22.5 | -19.5 | -19.9 | 2000 | 2579 | 95 | `pack.chitter:leap@0.8` 3.5 + 7.4 | [png](night/animal.tell_velociraptor.png) |
| `relay.hold` | Keep holding: it is working | the scene: a hold counting, half held | at the box | 4 | 5.98 | -15.9 | -26.0 | -24.4 | -24.3 | -29.5 | 125 | 147 | 311 | `relay.on@2.5` 7.3 + 4.2 | [png](night/relay.hold.png) |
| `bed:night` | The night, nothing happening | outside at night | everywhere | 5 | 39.93 | -17.5 | -38.9 | -36.4 | -27.8 | -28.3 | 500 | 383 | 14157 |  | [png](night/bed_night.png) |
| `bed:floor` | The night's floor | outside at night | everywhere | 5 | 39.97 | -31.0 | -44.8 | -44.9 | -41.9 | -43.9 | 63 | 150 | 1148 |  | [png](night/bed_floor.png) |
| `bed:wind` | The night's wind | outside at night | everywhere | 5 | 39.93 | -29.1 | -43.7 | -41.9 | -38.1 | -39.1 | 250 | 301 | 4746 |  | [png](night/bed_wind.png) |
| `bed:insects` | The night's insects | outside at night | everywhere | 5 | 39.92 | -25.7 | -47.5 | -40.8 | -35.8 | -36.5 | 4000 | 4426 | 1288 |  | [png](night/bed_insects.png) |
| `bed:calls` | The night's calls | outside at night | everywhere | 5 | 22.49 | -17.8 | -41.2 | -30.9 | -28.2 | -28.7 | 500 | 382 | 812 |  | [png](night/bed_calls.png) |

### Pairs a person could confuse (6)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss) are not compared.

- `step.walk` and `step.sprint`: colour 0.7 dB, shape 0.1 dB apart
- `animal.call:tyrannosaurus` and `animal.roar:tyrannosaurus`: colour 0.3 dB, shape 3.8 dB apart
- `member.shout` and `member.die`: colour 2.4 dB, shape 4.4 dB apart
- `animal.call:tyrannosaurus` and `station.save`: colour 3.4 dB, shape 4.2 dB apart
- `pack.chitter` and `rack.empty`: colour 3.8 dB, shape 4.7 dB apart
- `pack.chitter:leap@0.8` and `rack.empty`: colour 3.8 dB, shape 4.7 dB apart

### Louder than they deserve (12)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `animal.die:velociraptor` is 5.8 LU over `pack.chitter:leap@0.8` (and 0 more)
- `animal.step:triceratops` is 6.6 LU over `rifle.dry` (and 3 more)
- `relay.on@2.5` is 6.1 LU over `animal.call:tyrannosaurus` (and 2 more)
- `relay.breaker` is 3.5 LU over `pack.chitter:leap@0.8` (and 0 more)
- `door.barred` is 7.1 LU over `rifle.dry` (and 3 more)
- `door.open` is 6.4 LU over `pack.chitter:leap@0.8` (and 0 more)
- `player.wake` is 6.6 LU over `pack.chitter:leap@0.8` (and 0 more)
- `radio.rollCall` is 4.9 LU over `rifle.dry` (and 2 more)
- `sting.ending` is 5.6 LU over `pack.chitter:leap@0.8` (and 0 more)
- `animal.hiss:found` is 5.5 LU over `animal.call:tyrannosaurus` (and 2 more)
- `animal.hiss:roused` is 5.6 LU over `animal.call:tyrannosaurus` (and 2 more)
- `animal.feed:velociraptor` is 3.7 LU over `rifle.dry` (and 1 more)
