# The night's sounds, struck as meant

## night: struck sounds as meant against as now

Confusable now: 3; as meant: 10.

### Become confusable as meant (10)

- animal.fall:triceratops / stun:triceratops@25m: now colour 2.6 + shape 7.1, as meant colour 1.3 + shape 3.7
- animal.fall:triceratops / relay.breaker: now colour 5.6 + shape 4.0, as meant colour 3.6 + shape 3.7
- job:0 / pack.follow:3: now colour 2.4 + shape 5.8, as meant colour 2.9 + shape 4.7
- animal.rise:triceratops / way.out@30m: now colour 3.3 + shape 5.3, as meant colour 2.9 + shape 4.7
- animal.rise:triceratops / job:1: now colour 4.7 + shape 7.7, as meant colour 3.2 + shape 4.5
- animal.rise:triceratops / way.out@120m: now colour 3.2 + shape 5.3, as meant colour 3.1 + shape 4.7
- animal.flinch:stegosaurus / door.open@0.5: now colour 3.8 + shape 8.1, as meant colour 3.2 + shape 4.6
- job:letGo / stun:triceratops@25m: now colour 3.9 + shape 6.8, as meant colour 3.5 + shape 4.5
- animal.fall:triceratops / job:letGo: now colour 3.9 + shape 7.4, as meant colour 3.6 + shape 4.9
- animal.flinch:triceratops / door.open@0.5: now colour 2.8 + shape 9.1, as meant colour 4.0 + shape 4.9

### Stop being confusable as meant (3)

- save:large:triceratops / save:saveSide:velociraptor: now colour 2.3 + shape 1.8, as meant colour 5.1 + shape 2.6
- save:large:triceratops / save:saveAhead:velociraptor: now colour 2.3 + shape 2.2, as meant colour 4.9 + shape 3.0
- save:large:triceratops / save:saveShoulder:velociraptor: now colour 3.2 + shape 2.0, as meant colour 4.1 + shape 2.8

### Confusable either way (0)


Rendered by `node tools/sound/table.ts`: each row alone in the night's space, a placed one 10 m ahead (heard at its own volume), at 44100 Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts `Deserves`).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animal.call:velociraptor` | It is coming for you | attention (hostile) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.27 | -8.0 | -29.2 | -25.8 | -21.9 | -21.9 | 1000 | 924 | 5 | `animal.hurt:velociraptor` 4.2 + 1.0 | [png](night/animal.call_velociraptor.png) |
| `pack.chitter` | The whole pack has turned | packAlerted | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.49 | -5.7 | -27.5 | -19.5 | -17.7 | -18.2 | 4000 | 3380 | 220 | `pack.flee` 3.1 + 7.6 | [png](night/pack.chitter.png) |
| `pack.chitter@4m` | It is on you | packAlerted, leap, the opening's raptor 4 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 1.54 | -7.2 | -27.3 | -19.6 | -17.8 | -18.2 | 4000 | 3526 | 95 | `pack.flee` 3.4 + 9.1 | [png](night/pack.chitter@4m.png) |
| `pack.chitter@20m` | They are out there, not near yet | packAlerted, leap, the opening's raptor 20 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.88 | -14.7 | -35.1 | -27.6 | -25.1 | -25.4 | 2000 | 2575 | 65 | `pack.rise:2` 0.6 + 8.9 | [png](night/pack.chitter@20m.png) |
| `pack.chitter:leap` | It is in the air | leap | at you | 2 | 1.49 | -5.7 | -27.5 | -19.5 | -17.7 | -18.2 | 4000 | 3380 | 220 | `pack.flee` 3.1 + 7.6 | [png](night/pack.chitter_leap.png) |
| `big.call:triceratops:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 3.78 | -1.2 | -20.1 | -16.3 | -11.5 | -11.8 | 500 | 441 | 461 | `animal.rise:triceratops` 5.4 + 5.2 | [png](night/big.call_triceratops_10s.png) |
| `big.call:triceratops:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 3.90 | -7.2 | -25.0 | -21.4 | -16.2 | -16.3 | 500 | 497 | 611 | `animal.rise:triceratops` 6.5 + 4.7 | [png](night/big.call_triceratops_20s.png) |
| `big.call:triceratops:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 3.91 | -13.0 | -30.8 | -27.1 | -21.8 | -21.8 | 500 | 537 | 601 | `animal.rise:triceratops` 7.2 + 4.7 | [png](night/big.call_triceratops_35s.png) |
| `big.call:tyrannosaurus:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 4.49 | -0.3 | -15.1 | -13.4 | -9.9 | -13.0 | 250 | 168 | 246 | `animal.roar:tyrannosaurus` 0.7 + 7.9 | [png](night/big.call_tyrannosaurus_10s.png) |
| `big.call:tyrannosaurus:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 4.49 | -5.8 | -22.2 | -19.7 | -15.8 | -17.3 | 250 | 247 | 351 | `animal.roar:tyrannosaurus` 2.3 + 7.8 | [png](night/big.call_tyrannosaurus_20s.png) |
| `big.call:tyrannosaurus:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 4.40 | -13.3 | -30.3 | -27.3 | -23.5 | -24.0 | 500 | 376 | 376 | `job:0` 4.6 + 5.9 | [png](night/big.call_tyrannosaurus_35s.png) |
| `animal.near:velociraptor` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 2.08 | -2.2 | -23.5 | -17.9 | -14.6 | -15.4 | 63 | 434 | 30 | `animal.charge:triceratops` 5.7 + 5.4 | [png](night/animal.near_velociraptor.png) |
| `animal.near:tyrannosaurus` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 2.19 | -1.6 | -23.1 | -18.3 | -14.6 | -15.7 | 63 | 378 | 366 | `animal.charge:triceratops` 6.1 + 4.8 | [png](night/animal.near_tyrannosaurus.png) |
| `animal.roar:tyrannosaurus` | The big one hunts you | strikeStart | the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells) | 1 | 2.87 | -1.3 | -17.5 | -15.5 | -13.5 | -17.2 | 63 | 156 | 130 | `big.call:tyrannosaurus:10s` 0.7 + 7.9 | [png](night/animal.roar_tyrannosaurus.png) |
| `animal.near:triceratops` | Back off, or it charges | windup (charge); sound eight, R150: a snort and a stamp, not a roar | within 6 m of it (TRUCE.blunderMetres) | 2 | 2.31 | -10.1 | -28.8 | -23.6 | -20.2 | -21.3 | 63 | 467 | 55 | `animal.charge:triceratops` 6.8 + 5.2 | [png](night/animal.near_triceratops.png) |
| `animal.hurt:velociraptor` | I hit it and it lives | shot with hit and no actorDown (sound eight, R150) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.26 | -9.3 | -31.0 | -27.1 | -23.3 | -23.4 | 1000 | 863 | 5 | `animal.call:velociraptor` 4.2 + 1.0 | [png](night/animal.hurt_velociraptor.png) |
| `pack.cry` | You killed its mate, and it is coming for that | packCries (the second fight, R162 (1): the mate of a hunter you killed, a second in your frame) | in your frame, 16 m or nearer | 2 | 2.88 | -8.8 | -26.1 | -21.5 | -18.9 | -19.0 | 1000 | 994 | 396 | `member.die` 5.4 + 5.5 | [png](night/pack.cry.png) |
| `pack.flee` | They are running from me | packRuns (the second fight: a pair shot turns and runs) | within a shot's earshot (48 m) | 3 | 1.37 | -18.8 | -36.0 | -28.3 | -25.5 | -25.8 | 2000 | 2328 | 50 | `pack.chitter` 3.1 + 7.6 | [png](night/pack.flee.png) |
| `animal.flinch:triceratops` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.58 | -9.7 | -27.7 | -23.7 | -21.1 | -21.9 | 500 | 258 | 0 | `door.open@0.5` 4.0 + 4.9 | [png](night/animal.flinch_triceratops.png) |
| `animal.flinch:stegosaurus` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.57 | -9.7 | -27.8 | -24.8 | -21.6 | -22.9 | 63 | 208 | 0 | `door.open@0.5` 3.2 + 4.6 | [png](night/animal.flinch_stegosaurus.png) |
| `animal.flinch:tyrannosaurus` | I hit the big one, and it is still coming | shot with bigOne (05 rule 8) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.66 | -9.7 | -27.6 | -25.5 | -22.3 | -24.1 | 63 | 176 | 0 | `door.open@0.5` 3.3 + 5.9 | [png](night/animal.flinch_tyrannosaurus.png) |
| `animal.settle:stegosaurus` | It lets you be | backedOff (sound nine) | a swing or stamp wound up that found you out of reach | 3 | 2.51 | -15.3 | -33.7 | -30.8 | -27.9 | -28.0 | 500 | 258 | 1303 | `animal.charge:triceratops` 4.0 + 6.0 | [png](night/animal.settle_stegosaurus.png) |
| `animal.charge:triceratops` | It is running at you | charge | within 6 m of it | 2 | 2.27 | -5.1 | -24.0 | -21.8 | -17.2 | -20.8 | 63 | 127 | 962 | `relay.breaker` 3.6 + 5.0 | [png](night/animal.charge_triceratops.png) |
| `animal.die:velociraptor` | That one is dead now | actorDown | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.39 | -3.9 | -27.1 | -23.0 | -19.8 | -19.8 | 1000 | 733 | 236 | `animal.hurt:velociraptor` 2.5 + 5.3 | [png](night/animal.die_velociraptor.png) |
| `animal.step:triceratops` | Something heavy walks there | the view, each footfall | the view | 4 | 1.20 | -1.0 | -20.3 | -20.2 | -16.0 | -21.8 | 63 | 82 | 5 | `rifle.shot` 7.6 + 6.3 | [png](night/animal.step_triceratops.png) |
| `animal.step:triceratops:limp` | Something heavy walks there, hurt | the view, each footfall of a large animal walking home stunned once (sound nine: Actor.mode rest and damaged) | the view | 4 | 1.44 | -1.0 | -21.0 | -20.7 | -16.9 | -21.5 | 63 | 116 | 0 | `animal.flinch:triceratops` 4.4 + 5.4 | [png](night/animal.step_triceratops_limp.png) |
| `animal.step:scatter` | Small things fled your noise | scatter | each small one in a loud act's reach | 5 | 0.91 | -13.8 | -40.9 | -35.2 | -31.8 | -32.3 | 2000 | 2351 | 0 | `rifle.reload` 3.7 + 6.8 | [png](night/animal.step_scatter.png) |
| `job.horn` | It called a pack. Get ready | noise (relay): one blast, one pack | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 2.04 | -12.8 | -26.3 | -21.6 | -18.8 | -19.2 | 250 | 402 | 241 | `sting.ending` 4.4 + 4.6 | [png](night/job.horn.png) |
| `job.done` | A job done; the door counted it | jobPulled | at the lever; the bolt at the shelter | 3 | 2.18 | -9.1 | -29.6 | -25.6 | -22.4 | -22.5 | 1000 | 481 | 241 | `player.mend.station` 3.4 + 6.9 | [png](night/job.done.png) |
| `night.siren` | The last one. Go home, and it is waiting | lastSocket | everywhere: it wakes the packs on your way home (05 rule 11) | 2 | 12.60 | -9.0 | -23.8 | -19.8 | -16.2 | -16.3 | 1000 | 741 | 1804 | `way.out@120m` 6.6 + 4.3 | [png](night/night.siren.png) |
| `night.siren:200m` | The last one, from far off: go home, that way | lastSocket | everywhere (VOICES.siren.law) | 2 | 12.64 | -11.3 | -26.2 | -22.3 | -19.3 | -19.3 | 1000 | 719 | 1799 | `way.out@120m` 6.7 + 4.5 | [png](night/night.siren_200m.png) |
| `relay.breaker` | The power is on now | relayOn | at the box | 3 | 2.22 | -5.4 | -24.2 | -22.4 | -20.4 | -24.4 | 125 | 141 | 0 | `animal.fall:triceratops` 3.6 + 3.7 | [png](night/relay.breaker.png) |
| `relay.already` | This one is already on | relayAlreadyOn | at the box | 4 | 1.85 | -15.5 | -29.2 | -25.0 | -22.0 | -28.1 | 125 | 137 | 5 | `player.die` 6.5 + 7.9 | [png](night/relay.already.png) |
| `station.dead` | No power here | stationDead | at the station | 4 | 1.00 | -9.8 | -37.4 | -30.8 | -27.5 | -28.0 | 4000 | 3518 | 0 | `animal.step:scatter` 5.2 + 7.8 | [png](night/station.dead.png) |
| `rack.empty` | Nothing left to take here | rackEmpty | at the station | 4 | 1.24 | -14.0 | -36.4 | -32.0 | -29.1 | -29.2 | 500 | 503 | 105 | `animal.call:velociraptor` 3.9 + 7.4 | [png](night/rack.empty.png) |
| `door.open@0.5` | A door opens | saved (with station.save) | at the station | 4 | 1.46 | -14.7 | -36.6 | -32.5 | -29.4 | -31.4 | 125 | 288 | 346 | `animal.flinch:stegosaurus` 3.2 + 4.6 | [png](night/door.open@0.5.png) |
| `station.save` | Safe here; you will wake here | saved | at the station | 4 | 2.42 | -19.8 | -32.7 | -28.9 | -26.0 | -31.9 | 125 | 168 | 431 | `relay.breaker` 3.4 + 6.1 | [png](night/station.save.png) |
| `door.barred` | Locked. Not yet | doorBarred | at your hand | 4 | 0.95 | -12.6 | -32.5 | -28.0 | -25.7 | -26.0 | 1000 | 1029 | 40 | `animal.hurt:velociraptor` 3.3 + 8.0 | [png](night/door.barred.png) |
| `door.open` | The way out is open | doorOpen | at your hand | 3 | 1.12 | -6.0 | -27.1 | -22.5 | -20.7 | -23.0 | 125 | 278 | 346 | `animal.flinch:stegosaurus` 3.0 + 7.1 | [png](night/door.open.png) |
| `rifle.shot` | You fired. Everything heard | shot | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 2.10 | 0.0 | -23.4 | -20.5 | -14.9 | -20.8 | 63 | 131 | 0 | `member.rifle` 6.6 + 6.0 | [png](night/rifle.shot.png) |
| `rifle.dry` | Empty (and in the second fight, the followers come in) | dryFire | at your hand | 2 | 0.68 | -2.2 | -24.6 | -19.6 | -17.2 | -17.4 | 2000 | 1464 | 45 | `animal.step:scatter` 6.8 + 5.6 | [png](night/rifle.dry.png) |
| `rifle.reload` | Rounds into the rifle | refilled (armed), reloaded (armed) | at your hand | 4 | 0.74 | -11.9 | -32.3 | -27.1 | -24.0 | -24.4 | 2000 | 2801 | 0 | `animal.step:scatter` 3.7 + 6.8 | [png](night/rifle.reload.png) |
| `rack.take:6` | Six rounds into the rifle | refilled (05: with the rounds taken) | at your hand | 4 | 2.69 | -11.2 | -36.8 | -30.6 | -24.2 | -24.7 | 4000 | 2802 | 1954 | `animal.tell:velociraptor` 2.7 + 15.1 | [png](night/rack.take_6.png) |
| `step.walk` | You are walking | footstep (walk) | no animal hears a walk | 5 | 0.51 | -21.3 | -44.4 | -38.2 | -38.2 | -41.4 | 125 | 494 | 0 | `step.bump` 7.8 + 4.5 | [png](night/step.walk.png) |
| `step.sprint` | You are running, and heard | footstep (sprint) | wakes a pack 36 m off (TRUCE.noise.sprint) | 4 | 0.89 | -15.4 | -37.1 | -29.5 | -27.9 | -28.8 | 4000 | 2706 | 15 | `animal.step:scatter` 6.2 + 8.0 | [png](night/step.sprint.png) |
| `step.bump` | Something is in the way | blocked (solid, walking) | at your feet | 4 | 0.65 | -5.7 | -29.3 | -26.7 | -25.0 | -30.4 | 125 | 175 | 35 | `step.walk` 7.8 + 4.5 | [png](night/step.bump.png) |
| `step.bump.water` | Water: no way on here | blocked (water, walking) | at your feet | 4 | 1.07 | -12.9 | -32.6 | -27.3 | -25.5 | -25.5 | 1000 | 1302 | 190 | `animal.call:velociraptor` 3.5 + 8.4 | [png](night/step.bump.water.png) |
| `step.crouch` | You are creeping | footstep (crouch) | seen at half the distance (HUNTER_SIGHT.crouchShare 0.5) | 5 | 0.66 | -32.1 | -53.3 | -50.0 | -49.1 | -54.3 | 125 | 183 | 0 | `member.boot` 2.4 + 6.8 | [png](night/step.crouch.png) |
| `player.die` | You are dead | hit (you) | you | 1 | 1.61 | -1.0 | -17.0 | -14.5 | -10.8 | -19.4 | 63 | 103 | 286 | `player.wake` 3.2 + 8.8 | [png](night/player.die.png) |
| `player.wake` | You are back | reloaded | you | 3 | 1.60 | -7.9 | -25.1 | -21.9 | -19.4 | -21.5 | 63 | 168 | 611 | `player.die` 3.2 + 8.8 | [png](night/player.wake.png) |
| `member.step` | A man steps in front of you | steppedIn | beside you | 2 | 1.55 | -10.7 | -29.5 | -23.5 | -21.3 | -21.5 | 500 | 646 | 180 | `member.hit` 4.8 + 7.4 | [png](night/member.step.png) |
| `member.hit` | He took it for you | hit (a member) | beside you | 1 | 1.34 | -7.5 | -22.1 | -17.4 | -15.9 | -16.2 | 1000 | 710 | 5 | `member.step` 4.8 + 7.4 | [png](night/member.hit.png) |
| `member.die` | He is dead | hit (a member, died), after member.hit | beside you | 3 | 2.53 | -16.1 | -34.6 | -31.4 | -24.9 | -25.1 | 1000 | 1024 | 50 | `pack.cry` 5.4 + 5.5 | [png](night/member.die.png) |
| `player.hurt` | You are hurt: the next one kills | hurt | you | 1 | 1.34 | -8.2 | -26.3 | -24.0 | -21.3 | -23.6 | 125 | 266 | 25 | `animal.flinch:tyrannosaurus` 3.3 + 7.0 | [png](night/player.hurt.png) |
| `player.mend.station` | Safe here, and whole again | mended (station) | you, in a lit station | 3 | 1.69 | -9.1 | -28.1 | -25.1 | -22.4 | -25.2 | 125 | 229 | 626 | `animal.charge:triceratops` 4.2 + 5.6 | [png](night/player.mend.station.png) |
| `player.mend.quiet` | You have your breath back | mended (quiet), and a man's scene ending | you, after 60 s with nothing landing | 3 | 3.03 | -11.9 | -30.6 | -27.1 | -22.9 | -23.2 | 63 | 512 | 361 | `animal.coming:triceratops@12m` 4.9 + 7.9 | [png](night/player.mend.quiet.png) |
| `member.rifle` | One of yours fired, there | guardSaves (his first shot, from shotFrom) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.11 | 0.0 | -27.6 | -23.7 | -19.1 | -21.6 | 125 | 442 | 0 | `animal.turn:velociraptor` 6.9 + 5.1 | [png](night/member.rifle.png) |
| `member.boot` | Someone running in | guardSaves (his run) | beside you | 3 | 0.77 | -7.8 | -32.3 | -31.0 | -27.3 | -36.8 | 125 | 142 | 5 | `step.crouch` 2.4 + 6.8 | [png](night/member.boot.png) |
| `animal.turn:velociraptor` | It turned off you, onto him | guardSaves (it turns) | at you | 2 | 1.20 | -2.1 | -25.5 | -21.3 | -19.0 | -19.5 | 1000 | 682 | 5 | `animal.hurt:velociraptor` 2.5 + 5.7 | [png](night/animal.turn_velociraptor.png) |
| `animal.fall:triceratops` | It is down | guardSaves (a large animal, at both down) | beside you | 2 | 2.69 | -0.1 | -19.0 | -17.4 | -14.6 | -17.5 | 63 | 137 | 5 | `stun:triceratops@25m` 1.3 + 3.7 | [png](night/animal.fall_triceratops.png) |
| `animal.rise:triceratops` | It is getting up | the scene: a stunned animal, its last GUARD_SCENE.riseSeconds | where it lies | 1 | 5.49 | -0.3 | -17.8 | -15.8 | -12.4 | -13.3 | 63 | 225 | 1102 | `way.out@30m` 2.9 + 4.7 | [png](night/animal.rise_triceratops.png) |
| `radio.rollCall` | Three of yours answering | rollCall | your radio | 4 | 2.35 | -19.4 | -32.0 | -27.4 | -25.8 | -25.9 | 1000 | 1423 | 10 | `pack.cry` 4.0 + 12.3 | [png](night/radio.rollCall.png) |
| `radio.rollCall:0` | One of yours not answering | rollCall (a man taken or not answering) | your radio | 4 | 2.16 | -20.9 | -36.9 | -34.0 | -27.0 | -27.1 | 2000 | 1662 | 5 | `pack.rise:2` 4.5 + 8.4 | [png](night/radio.rollCall_0.png) |
| `contain.failed` | The contain has failed | containFailed | you | 2 | 2.82 | -11.7 | -26.2 | -23.3 | -20.3 | -20.4 | 250 | 373 | 296 | `animal.roar:tyrannosaurus` 5.6 + 4.2 | [png](night/contain.failed.png) |
| `sting.ending` | It is over | ended | you | 3 | 2.72 | -12.7 | -27.6 | -23.2 | -20.0 | -20.4 | 250 | 293 | 291 | `job.horn` 4.4 + 4.6 | [png](night/sting.ending.png) |
| `player.hurt:breath` | You are hurt, still: the next one kills (your breath, and your heart racing from the blow) | the scene: hurt (BreachState.hurt) | you, until you mend | 4 | 20.00 | -11.5 | -29.2 | -29.1 | -26.7 | -30.7 | 63 | 97 | 526 | `animal.limp:triceratops` 2.0 + 9.3 | [png](night/player.hurt_breath.png) |
| `save:saveSide:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | 0.0 | -25.3 | -21.5 | -16.0 | -17.9 | 1000 | 430 | 2501 | `save:large:triceratops` 5.1 + 2.6 | [png](night/save_saveSide_velociraptor.png) |
| `save:saveShoulder:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | 0.0 | -25.4 | -21.6 | -15.2 | -17.3 | 1000 | 392 | 2501 | `save:large:triceratops` 4.1 + 2.8 | [png](night/save_saveShoulder_velociraptor.png) |
| `save:saveAhead:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | 0.0 | -25.3 | -21.4 | -16.0 | -17.9 | 1000 | 425 | 2501 | `save:large:triceratops` 4.9 + 3.0 | [png](night/save_saveAhead_velociraptor.png) |
| `save:large:triceratops` | One of yours saved you; it is down, not dead | guardSaves | in front of you | 1 | 7.00 | 0.0 | -20.8 | -18.3 | -14.7 | -18.0 | 63 | 180 | 2501 | `save:saveShoulder:velociraptor` 4.1 + 2.8 | [png](night/save_large_triceratops.png) |
| `stun:triceratops@8m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 8 m behind you | 2 | 21.55 | -1.0 | -22.2 | -22.0 | -13.5 | -17.5 | 63 | 143 | 5 | `animal.fall:triceratops` 1.7 + 5.1 | [png](night/stun_triceratops@8m.png) |
| `stun:triceratops@25m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 25 m behind you | 2 | 21.55 | -5.3 | -29.0 | -27.6 | -17.7 | -22.3 | 63 | 136 | 326 | `animal.fall:triceratops` 1.3 + 3.7 | [png](night/stun_triceratops@25m.png) |
| `animal.coming:velociraptor@2m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 2 m ahead | 1 | 2.92 | -2.0 | -20.9 | -16.1 | -12.2 | -12.5 | 1000 | 1085 | 1123 | `pack.cry` 6.0 + 6.9 | [png](night/animal.coming_velociraptor@2m.png) |
| `animal.coming:velociraptor@6m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 6 m ahead | 1 | 2.94 | -5.5 | -24.4 | -19.5 | -15.6 | -15.9 | 1000 | 1079 | 1123 | `member.die` 3.7 + 9.0 | [png](night/animal.coming_velociraptor@6m.png) |
| `animal.coming:triceratops@12m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 12 m ahead | 1 | 2.94 | -3.5 | -23.2 | -18.6 | -14.5 | -14.8 | 1000 | 1052 | 1523 | `job:3` 4.6 + 7.9 | [png](night/animal.coming_triceratops@12m.png) |
| `way.out@120m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 120 m off | 2 | 14.92 | -8.6 | -25.1 | -23.3 | -20.7 | -21.4 | 500 | 342 | 6299 | `animal.rise:triceratops` 3.1 + 4.7 | [png](night/way.out@120m.png) |
| `way.out@30m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 30 m off | 2 | 14.92 | -9.5 | -26.1 | -24.1 | -21.6 | -22.3 | 500 | 352 | 6124 | `animal.rise:triceratops` 2.9 + 4.7 | [png](night/way.out@30m.png) |
| `animal.hiss:found` | It has seen you. Freeze or back off | attention (warning), and the view repeating it | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 5.66 | -8.2 | -28.3 | -16.8 | -13.0 | -14.7 | 4000 | 5019 | 2761 | `animal.tell:velociraptor` 3.7 + 19.3 | [png](night/animal.hiss_found.png) |
| `animal.hiss:roused` | Something loud woke it, and it is up | attention (warning) after a loud act, and the view repeating it | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 4.90 | -4.4 | -25.6 | -17.4 | -14.3 | -15.8 | 1000 | 2320 | 10 | `pack.cry` 6.2 + 7.5 | [png](night/animal.hiss_roused.png) |
| `animal.feed:velociraptor` | Something is eating over there | the scene: a pack feeding, heads down | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 4 | 7.16 | -9.2 | -35.3 | -31.7 | -23.1 | -28.9 | 63 | 193 | 3157 | `step.bump` 4.3 + 10.8 | [png](night/animal.feed_velociraptor.png) |
| `animal.tell:velociraptor` | It leaps this very second | the scene: a raptor crouched to leap | at you | 2 | 1.43 | -6.6 | -29.7 | -24.7 | -19.6 | -20.0 | 2000 | 2419 | 95 | `animal.step:scatter` 2.3 + 9.0 | [png](night/animal.tell_velociraptor.png) |
| `animal.limp:triceratops` | Something heavy and hurt is walking away behind you | the scene: a damaged large animal walking (Actor.damaged; the view draws its limp) | behind you, from 3 m, going | 4 | 7.85 | -8.7 | -29.7 | -29.4 | -25.4 | -29.8 | 63 | 95 | 596 | `player.hurt:breath` 2.0 + 9.3 | [png](night/animal.limp_triceratops.png) |
| `animal.limp:velociraptor:run` | A hunter you hurt is running away behind you | the scene: a wounded pack hunter running (the second fight's packRuns; Actor.damaged) | behind you, from 3 m, going | 3 | 3.85 | -6.9 | -27.7 | -25.6 | -22.9 | -26.0 | 125 | 230 | 190 | `job:1` 2.8 + 6.0 | [png](night/animal.limp_velociraptor_run.png) |
| `pack.follow:3` | Three of them keep with you, out there, and are not coming | the scene: followers (the second fight's packFollows; Actor.turned.phase 'keep') | behind you and to the sides, 16, 20, 24 m | 4 | 15.34 | -7.0 | -30.8 | -28.4 | -25.3 | -30.1 | 125 | 150 | 2701 | `job:0` 2.9 + 4.7 | [png](night/pack.follow_3.png) |
| `pack.follow@16m:ahead` | One of them keeps with you, in front | the scene: one follower (Actor.turned.phase 'keep') | 16 m ahead | 4 | 7.50 | -17.4 | -35.1 | -29.6 | -26.1 | -30.9 | 125 | 175 | 105 | `pack.follow@16m:behind` 3.2 + 5.6 | [png](night/pack.follow@16m_ahead.png) |
| `pack.follow@16m:behind` | One of them keeps with you, behind you | the scene: one follower (Actor.turned.phase 'keep') | 16 m behind | 4 | 7.83 | -10.3 | -33.3 | -28.7 | -26.1 | -30.9 | 125 | 159 | 2516 | `pack.follow:3` 0.3 + 8.4 | [png](night/pack.follow@16m_behind.png) |
| `pack.rise:2` | They are coming in now | packRises (the rifle empty or you hurt; the hiss of attention 'warning' answers it) | where each follower stands | 2 | 1.94 | -4.9 | -30.8 | -23.4 | -19.4 | -19.7 | 2000 | 2593 | 581 | `pack.chitter@20m` 0.6 + 8.9 | [png](night/pack.rise_2.png) |
| `relay.hold` | Keep holding: it is working | the scene: a hold counting, half held | at the box | 4 | 5.98 | -16.6 | -26.0 | -24.4 | -24.4 | -29.6 | 125 | 146 | 281 | `big.call:tyrannosaurus:10s` 5.2 + 6.0 | [png](night/relay.hold.png) |
| `job:letGo` | Let go: the pull kept, stopped | the scene: a hold that stops short (holding null, no jobPulled) | at the lever | 4 | 3.53 | -11.5 | -30.9 | -28.8 | -23.3 | -29.2 | 125 | 174 | 1584 | `relay.breaker` 2.5 + 5.1 | [png](night/job_letGo.png) |
| `job:0` | Pulled home, and nothing is coming | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 3 | 8.03 | -7.5 | -28.3 | -24.9 | -20.7 | -22.4 | 125 | 199 | 3272 | `pack.follow:3` 2.9 + 4.7 | [png](night/job_0.png) |
| `job:1` | Pulled home; one pack called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 7.98 | -7.2 | -26.2 | -22.4 | -17.7 | -18.0 | 125 | 283 | 3227 | `animal.rise:triceratops` 3.2 + 4.5 | [png](night/job_1.png) |
| `job:2` | Pulled home; 2 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 11.98 | -7.2 | -26.6 | -22.3 | -17.7 | -18.0 | 250 | 340 | 3227 | `animal.rise:triceratops` 4.0 + 4.5 | [png](night/job_2.png) |
| `job:3` | Pulled home; 3 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 15.98 | -7.2 | -26.7 | -22.4 | -17.7 | -18.0 | 250 | 381 | 3227 | `way.out@30m` 6.1 + 3.1 | [png](night/job_3.png) |
| `margin:hiss-24m` | A pack that has seen you, over the night | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -10.2 | -31.2 | -19.9 | -16.8 | -17.6 | 4000 | 2225 | 13896 |  | [png](night/margin_hiss-24m.png) |
| `margin:bed-24m` | The night with that pack silent | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -19.1 | -39.3 | -37.7 | -28.0 | -28.5 | 500 | 268 | 14157 |  | [png](night/margin_bed-24m.png) |
| `mask:siren+call:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.55 | -0.9 | -22.4 | -18.1 | -11.6 | -11.9 | 500 | 464 | 1969 |  | [png](night/mask_siren_call_triceratops.png) |
| `mask:siren-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.68 | -9.2 | -24.5 | -20.4 | -16.4 | -16.5 | 1000 | 726 | 1729 |  | [png](night/mask_siren-alone_triceratops.png) |
| `mask:call-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 3.78 | -0.8 | -20.2 | -16.6 | -11.7 | -12.0 | 500 | 442 | 416 |  | [png](night/mask_call-alone_triceratops.png) |
| `bed:night` | The night, nothing happening | outside at night | everywhere | 5 | 39.93 | -17.5 | -38.9 | -36.4 | -27.8 | -28.3 | 500 | 383 | 14157 |  | [png](night/bed_night.png) |
| `bed:floor` | The night's floor | outside at night | everywhere | 5 | 39.97 | -31.0 | -44.8 | -44.9 | -41.9 | -43.9 | 63 | 150 | 1148 |  | [png](night/bed_floor.png) |
| `bed:wind` | The night's wind | outside at night | everywhere | 5 | 39.93 | -29.1 | -43.7 | -41.9 | -38.1 | -39.1 | 250 | 301 | 4746 |  | [png](night/bed_wind.png) |
| `bed:insects` | The night's insects | outside at night | everywhere | 5 | 39.92 | -25.7 | -47.5 | -40.8 | -35.8 | -36.5 | 4000 | 4426 | 1288 |  | [png](night/bed_insects.png) |
| `bed:calls` | The night's calls | outside at night | everywhere | 5 | 22.49 | -17.8 | -41.2 | -30.9 | -28.2 | -28.7 | 500 | 382 | 812 |  | [png](night/bed_calls.png) |

### Pairs a person could confuse (10)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `animal.fall:triceratops` and `stun:triceratops@25m`: colour 1.3 dB, shape 3.7 dB apart
- `relay.breaker` and `animal.fall:triceratops`: colour 3.6 dB, shape 3.7 dB apart
- `pack.follow:3` and `job:0`: colour 2.9 dB, shape 4.7 dB apart
- `animal.rise:triceratops` and `way.out@30m`: colour 2.9 dB, shape 4.7 dB apart
- `animal.rise:triceratops` and `job:1`: colour 3.2 dB, shape 4.5 dB apart
- `animal.rise:triceratops` and `way.out@120m`: colour 3.1 dB, shape 4.7 dB apart
- `animal.flinch:stegosaurus` and `door.open@0.5`: colour 3.2 dB, shape 4.6 dB apart
- `stun:triceratops@25m` and `job:letGo`: colour 3.5 dB, shape 4.5 dB apart
- `animal.fall:triceratops` and `job:letGo`: colour 3.6 dB, shape 4.9 dB apart
- `animal.flinch:triceratops` and `door.open@0.5`: colour 4.0 dB, shape 4.9 dB apart

### Louder than they deserve (28)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `pack.chitter` is 5.7 LU over `big.call:tyrannosaurus:35s` (and 4 more)
- `pack.chitter@4m` is 3.6 LU over `player.hurt` (and 0 more)
- `pack.chitter:leap` is 3.6 LU over `player.hurt` (and 0 more)
- `big.call:triceratops:20s` is 5.2 LU over `player.hurt` (and 0 more)
- `big.call:tyrannosaurus:20s` is 5.6 LU over `player.hurt` (and 1 more)
- `animal.charge:triceratops` is 4.2 LU over `player.hurt` (and 0 more)
- `animal.die:velociraptor` is 3.7 LU over `big.call:tyrannosaurus:35s` (and 0 more)
- `animal.step:triceratops` is 12.0 LU over `animal.settle:stegosaurus` (and 32 more)
- `animal.step:triceratops:limp` is 11.0 LU over `animal.settle:stegosaurus` (and 25 more)
- `night.siren` is 5.1 LU over `player.hurt` (and 0 more)
- `relay.breaker` is 3.1 LU over `big.call:tyrannosaurus:35s` (and 0 more)
- `relay.already` is 5.9 LU over `animal.settle:stegosaurus` (and 3 more)
- `rifle.dry` is 4.2 LU over `player.hurt` (and 0 more)
- `rifle.reload` is 4.0 LU over `animal.settle:stegosaurus` (and 1 more)
- `rack.take:6` is 3.7 LU over `animal.settle:stegosaurus` (and 1 more)
- `player.wake` is 4.0 LU over `big.call:tyrannosaurus:35s` (and 0 more)
- `animal.fall:triceratops` is 6.7 LU over `player.hurt` (and 1 more)
- `sting.ending` is 3.5 LU over `big.call:tyrannosaurus:35s` (and 0 more)
- `stun:triceratops@8m` is 7.8 LU over `player.hurt` (and 1 more)
- `stun:triceratops@25m` is 3.6 LU over `player.hurt` (and 0 more)
- `animal.hiss:found` is 8.3 LU over `player.hurt` (and 1 more)
- `animal.hiss:roused` is 7.1 LU over `player.hurt` (and 1 more)
- `animal.feed:velociraptor` is 4.9 LU over `animal.settle:stegosaurus` (and 1 more)
- `relay.hold` is 3.6 LU over `animal.settle:stegosaurus` (and 0 more)
- `job:letGo` is 4.6 LU over `animal.settle:stegosaurus` (and 1 more)
- `job:1` is 3.7 LU over `player.hurt` (and 0 more)
- `job:2` is 3.7 LU over `player.hurt` (and 0 more)
- `job:3` is 3.7 LU over `player.hurt` (and 0 more)
