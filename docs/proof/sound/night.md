# The night's sounds, measured

Rendered by `node tools/sound/table.ts`: each row alone in the night's space, a placed one 10 m ahead (heard at its own volume), at 44100 Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts `Deserves`).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animal.call:velociraptor` | It is coming for you | attention (hostile) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.27 | -8.0 | -29.2 | -25.8 | -21.9 | -21.9 | 1000 | 924 | 5 | `animal.hurt:velociraptor` 4.4 + 1.3 | [png](night/animal.call_velociraptor.png) |
| `pack.chitter` | The whole pack has turned | packAlerted | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.56 | -7.2 | -27.7 | -19.5 | -17.8 | -18.3 | 4000 | 3398 | 210 | `pack.flee` 3.1 + 7.6 | [png](night/pack.chitter.png) |
| `pack.chitter@4m` | It is on you | packAlerted, leap, the opening's raptor 4 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 1.61 | -10.1 | -27.7 | -20.0 | -18.1 | -18.6 | 4000 | 3538 | 50 | `animal.tell:velociraptor` 4.1 + 7.7 | [png](night/pack.chitter@4m.png) |
| `pack.chitter@20m` | They are out there, not near yet | packAlerted, leap, the opening's raptor 20 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.94 | -16.2 | -35.7 | -28.1 | -25.6 | -25.9 | 2000 | 2584 | 110 | `pack.wound@60m` 8.5 + 2.5 | [png](night/pack.chitter@20m.png) |
| `pack.chitter:leap` | It is in the air | leap | at you | 2 | 1.56 | -7.2 | -27.7 | -19.5 | -17.8 | -18.3 | 4000 | 3398 | 210 | `pack.flee` 3.1 + 7.6 | [png](night/pack.chitter_leap.png) |
| `big.call:triceratops:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 3.78 | -1.2 | -20.1 | -16.3 | -11.5 | -11.8 | 500 | 442 | 461 | `contain.failed` 2.7 + 8.2 | [png](night/big.call_triceratops_10s.png) |
| `big.call:triceratops:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 3.90 | -7.2 | -25.0 | -21.4 | -16.2 | -16.3 | 500 | 497 | 611 | `contain.failed` 3.8 + 8.0 | [png](night/big.call_triceratops_20s.png) |
| `big.call:triceratops:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 3.91 | -13.0 | -30.8 | -27.1 | -21.8 | -21.8 | 500 | 537 | 601 | `contain.failed` 4.7 + 7.7 | [png](night/big.call_triceratops_35s.png) |
| `big.call:tyrannosaurus:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 4.49 | -0.3 | -15.1 | -13.4 | -9.9 | -13.0 | 250 | 168 | 246 | `animal.roar:tyrannosaurus` 0.7 + 7.9 | [png](night/big.call_tyrannosaurus_10s.png) |
| `big.call:tyrannosaurus:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 4.49 | -5.8 | -22.2 | -19.7 | -15.8 | -17.3 | 250 | 247 | 351 | `animal.roar:tyrannosaurus` 2.3 + 7.8 | [png](night/big.call_tyrannosaurus_20s.png) |
| `big.call:tyrannosaurus:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 4.40 | -13.3 | -30.3 | -27.3 | -23.5 | -24.0 | 500 | 376 | 376 | `contain.failed` 2.2 + 7.5 | [png](night/big.call_tyrannosaurus_35s.png) |
| `animal.near:velociraptor` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 1.97 | -2.1 | -21.2 | -17.2 | -14.9 | -16.0 | 63 | 220 | 371 | `animal.growl:velociraptor@9m-behind` 2.8 + 7.9 | [png](night/animal.near_velociraptor.png) |
| `animal.near:tyrannosaurus` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 1.89 | -1.2 | -21.5 | -17.7 | -14.8 | -16.3 | 63 | 204 | 366 | `animal.charge:triceratops` 5.5 + 5.1 | [png](night/animal.near_tyrannosaurus.png) |
| `animal.roar:tyrannosaurus` | The big one hunts you | strikeStart | the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells) | 1 | 2.87 | -1.3 | -17.5 | -15.5 | -13.5 | -17.2 | 63 | 156 | 130 | `wreck.creak` 2.6 + 5.7 | [png](night/animal.roar_tyrannosaurus.png) |
| `animal.near:triceratops` | Back off, or it charges | windup (charge); sound eight, R150: a snort and a stamp, not a roar | within 6 m of it (TRUCE.blunderMetres) | 2 | 2.31 | -9.7 | -28.6 | -23.4 | -19.9 | -20.9 | 63 | 466 | 366 | `animal.growl:velociraptor@6m` 2.6 + 5.0 | [png](night/animal.near_triceratops.png) |
| `animal.hurt:velociraptor` | I hit it and it lives | shot with hit and no actorDown (sound eight, R150) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.26 | -9.3 | -30.9 | -27.0 | -23.2 | -23.3 | 1000 | 855 | 5 | `animal.call:velociraptor` 4.4 + 1.3 | [png](night/animal.hurt_velociraptor.png) |
| `pack.cry` | You killed its mate, and it is coming for that | packCries (the second fight, R162 (1): the mate of a hunter you killed, a second in your frame) | in your frame, 16 m or nearer | 2 | 2.88 | -8.8 | -26.0 | -21.5 | -18.9 | -19.0 | 1000 | 995 | 396 | `member.die` 5.4 + 5.6 | [png](night/pack.cry.png) |
| `pack.wound` | My round met it: it is hurt | packWounded (the second fight) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.58 | -9.3 | -29.4 | -23.9 | -21.7 | -21.8 | 2000 | 1318 | 5 | `animal.hurt:velociraptor` 2.4 + 6.5 | [png](night/pack.wound.png) |
| `pack.wound@60m` | My round met it, far off | packWounded at 60 m | 60 m | 3 | 1.97 | -16.0 | -33.0 | -27.1 | -25.1 | -25.3 | 2000 | 1248 | 160 | `job.horn` 6.3 + 3.4 | [png](night/pack.wound@60m.png) |
| `pack.flee` | They are running from me | packRuns (the second fight: a pair shot turns and runs) | within a shot's earshot (48 m) | 3 | 1.36 | -18.7 | -35.9 | -28.3 | -25.5 | -25.8 | 2000 | 2330 | 50 | `map.up` 5.5 + 5.2 | [png](night/pack.flee.png) |
| `animal.flinch:triceratops` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.60 | -9.6 | -27.4 | -23.8 | -21.0 | -21.6 | 500 | 261 | 0 | `animal.die:velociraptor` 4.3 + 6.4 | [png](night/animal.flinch_triceratops.png) |
| `animal.flinch:stegosaurus` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.67 | -9.6 | -27.7 | -24.6 | -21.4 | -22.5 | 63 | 220 | 0 | `relay.breaker` 1.2 + 9.1 | [png](night/animal.flinch_stegosaurus.png) |
| `animal.flinch:tyrannosaurus` | I hit the big one, and it is still coming | shot with bigOne (05 rule 8) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.69 | -9.6 | -27.8 | -25.3 | -22.3 | -24.0 | 63 | 182 | 0 | `relay.breaker` 0.8 + 9.4 | [png](night/animal.flinch_tyrannosaurus.png) |
| `animal.settle:stegosaurus` | It lets you be | backedOff (sound nine) | a swing or stamp wound up that found you out of reach | 3 | 2.64 | -14.2 | -32.6 | -29.6 | -26.1 | -28.0 | 500 | 269 | 1303 | `relay.breaker` 2.7 + 7.0 | [png](night/animal.settle_stegosaurus.png) |
| `animal.charge:triceratops` | It is running at you | charge | within 6 m of it | 2 | 2.28 | -7.7 | -26.5 | -23.5 | -19.1 | -20.9 | 250 | 184 | 962 | `animal.fall:triceratops` 2.1 + 6.7 | [png](night/animal.charge_triceratops.png) |
| `animal.die:velociraptor` | That one is dead now | actorDown | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.49 | -3.9 | -27.0 | -23.1 | -19.8 | -19.8 | 1000 | 717 | 236 | `animal.hurt:velociraptor` 2.4 + 6.1 | [png](night/animal.die_velociraptor.png) |
| `animal.step:triceratops` | Something heavy walks there | the view, each footfall | the view | 4 | 1.36 | -9.7 | -26.3 | -24.2 | -20.0 | -21.7 | 250 | 171 | 5 | `player.hurt` 4.0 + 6.4 | [png](night/animal.step_triceratops.png) |
| `animal.step:triceratops:limp` | Something heavy walks there, hurt | the view, each footfall of a large animal walking home stunned once (sound nine: Actor.mode rest and damaged) | the view | 4 | 1.42 | -9.0 | -27.2 | -25.5 | -20.9 | -22.3 | 250 | 192 | 5 | `player.hurt` 4.2 + 6.1 | [png](night/animal.step_triceratops_limp.png) |
| `animal.step:scatter` | Small things fled your noise | scatter | each small one in a loud act's reach | 5 | 1.12 | -22.2 | -44.7 | -39.3 | -35.8 | -36.1 | 2000 | 1944 | 5 | `rifle.reload` 2.7 + 8.0 | [png](night/animal.step_scatter.png) |
| `job.horn` | It called a pack. Get ready | noise (relay): one blast, one pack | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 2.04 | -12.7 | -26.3 | -21.6 | -18.8 | -19.2 | 250 | 402 | 241 | `sting.ending` 4.4 + 4.6 | [png](night/job.horn.png) |
| `job.done` | A job done; the door counted it | jobPulled | at the lever; the bolt at the shelter | 3 | 3.18 | -12.0 | -27.7 | -24.3 | -22.3 | -22.4 | 1000 | 441 | 246 | `job:1` 3.5 + 6.8 | [png](night/job.done.png) |
| `night.siren` | The last one. Go home, and it is waiting | lastSocket | everywhere: it wakes the packs on your way home (05 rule 11) | 2 | 12.60 | -9.0 | -23.8 | -19.8 | -16.2 | -16.3 | 1000 | 741 | 1804 | `way.out@120m` 6.6 + 4.3 | [png](night/night.siren.png) |
| `night.siren:200m` | The last one, from far off: go home, that way | lastSocket | everywhere (VOICES.siren.law) | 2 | 12.64 | -11.3 | -26.2 | -22.3 | -19.3 | -19.3 | 1000 | 719 | 1799 | `way.out@120m` 6.7 + 4.5 | [png](night/night.siren_200m.png) |
| `relay.breaker` | The power is on now | relayOn | at the box | 3 | 2.13 | -10.5 | -29.2 | -28.1 | -22.1 | -24.6 | 63 | 161 | 15 | `player.mend.station` 3.0 + 5.3 | [png](night/relay.breaker.png) |
| `relay.already` | This one is already on | relayAlreadyOn | at the box | 4 | 1.43 | -14.0 | -32.1 | -28.1 | -24.9 | -28.1 | 125 | 186 | 10 | `player.hurt` 3.5 + 6.3 | [png](night/relay.already.png) |
| `station.dead` | No power here | stationDead | at the station | 4 | 0.92 | -8.0 | -37.0 | -30.0 | -27.3 | -27.8 | 4000 | 3515 | 5 | `animal.step:scatter` 5.6 + 8.9 | [png](night/station.dead.png) |
| `rack.empty` | Nothing left to take here | rackEmpty | at the station | 4 | 1.24 | -13.7 | -36.0 | -31.5 | -28.5 | -28.6 | 500 | 563 | 5 | `animal.call:velociraptor` 4.1 + 6.5 | [png](night/rack.empty.png) |
| `rack.full` | Rounds here, but my rifle is full | rifleFull | at the station | 4 | 1.87 | -14.4 | -37.1 | -31.4 | -28.6 | -28.8 | 2000 | 1494 | 0 | `pack.wound` 3.8 + 7.7 | [png](night/rack.full.png) |
| `door.open@0.5` | A door opens | saved (with station.save) | at the station | 4 | 1.82 | -17.3 | -34.4 | -30.8 | -27.3 | -31.3 | 63 | 143 | 366 | `relay.already` 2.3 + 8.9 | [png](night/door.open@0.5.png) |
| `station.save` | Safe here; you will wake here | saved | at the station | 4 | 2.42 | -19.8 | -32.7 | -29.1 | -26.0 | -31.8 | 125 | 173 | 421 | `wreck.creak` 1.7 + 3.3 | [png](night/station.save.png) |
| `door.barred` | Locked. Not yet | doorBarred | at your hand | 4 | 1.16 | -16.2 | -32.9 | -27.5 | -25.5 | -25.8 | 1000 | 995 | 125 | `member.hit` 5.2 + 7.7 | [png](night/door.barred.png) |
| `door.open` | The way out is open | doorOpen | at your hand | 3 | 1.45 | -9.9 | -25.8 | -22.0 | -19.2 | -23.0 | 63 | 150 | 351 | `animal.flinch:tyrannosaurus` 2.6 + 8.6 | [png](night/door.open.png) |
| `rifle.shot` | You fired. Everything heard | shot | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.73 | -0.6 | -18.0 | -15.1 | -10.1 | -15.2 | 63 | 119 | 5 | `member.rifle` 5.8 + 4.6 | [png](night/rifle.shot.png) |
| `rifle.dry` | Empty (and in the second fight, the followers come in) | dryFire | at your hand | 2 | 0.97 | -10.2 | -26.0 | -18.9 | -17.1 | -17.3 | 2000 | 1575 | 45 | `pack.flee` 5.3 + 6.9 | [png](night/rifle.dry.png) |
| `pistol.shot` | You fired the pistol | shot, gun 'pistol' (the way lane; waiting) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 0.67 | -1.1 | -22.0 | -17.9 | -15.0 | -17.9 | 125 | 718 | 0 | `step.sprint` 4.1 + 7.2 | [png](night/pistol.shot.png) |
| `pistol.lock` | You fired its last round; it is empty | shot, gun 'pistol', its last round (the way lane; waiting) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 2 | 0.81 | -1.1 | -20.4 | -14.6 | -12.0 | -13.5 | 4000 | 1458 | 0 | `member.rifle` 3.0 + 5.6 | [png](night/pistol.lock.png) |
| `pistol.take` | You took the pistol | checkpoint, beat 'pistol' (the map's night) | at your hand | 4 | 1.02 | -18.5 | -41.5 | -34.8 | -33.6 | -33.9 | 2000 | 2362 | 301 | `radio.rollCall:0` 3.6 + 14.1 | [png](night/pistol.take.png) |
| `gun.draw` | That one was dry; you drew the other | drawn (the map's night) | at your hand | 3 | 0.86 | -19.9 | -40.0 | -33.6 | -32.4 | -32.7 | 2000 | 1670 | 65 | `animal.step:scatter` 3.1 + 8.0 | [png](night/gun.draw.png) |
| `map.up` | The map is up | mapUp; checkpoint, beat 'map' | at your hand | 4 | 1.00 | -13.5 | -30.6 | -23.2 | -21.2 | -22.0 | 4000 | 3461 | 160 | `pack.flee` 5.5 + 5.2 | [png](night/map.up.png) |
| `map.down` | The map is down | mapDown | at your hand | 5 | 0.96 | -15.2 | -33.8 | -27.1 | -24.9 | -25.6 | 4000 | 2630 | 100 | `map.up` 4.7 + 7.7 | [png](night/map.down.png) |
| `map.pencil` | A ring drawn or crossed on the map | rings | at your hand | 4 | 0.88 | -17.4 | -34.8 | -27.0 | -25.3 | -26.3 | 4000 | 5145 | 35 | `map.up` 4.7 + 9.3 | [png](night/map.pencil.png) |
| `wreck.creak` | Wrecks: nothing flies out of here | wrecksFound | from the wrecks, found in sight of them | 3 | 2.55 | -16.9 | -33.1 | -29.8 | -26.5 | -29.0 | 125 | 220 | 491 | `station.save` 1.7 + 3.3 | [png](night/wreck.creak.png) |
| `rifle.reload` | Rounds into the rifle | refilled (armed), reloaded (armed) | at your hand | 4 | 0.88 | -12.1 | -32.0 | -26.5 | -23.9 | -24.2 | 2000 | 2295 | 5 | `animal.step:scatter` 2.7 + 8.0 | [png](night/rifle.reload.png) |
| `rack.take:6` | Six rounds into the rifle | refilled (05: with the rounds taken) | at your hand | 4 | 2.81 | -12.0 | -37.0 | -30.9 | -24.2 | -24.6 | 2000 | 2332 | 1954 | `animal.tell:velociraptor` 1.8 + 15.7 | [png](night/rack.take_6.png) |
| `step.walk` | You are walking | footstep (walk) | no animal hears a walk | 5 | 0.74 | -25.1 | -42.1 | -36.7 | -36.7 | -41.5 | 125 | 214 | 0 | `step.sprint` 6.0 + 5.2 | [png](night/step.walk.png) |
| `step.sprint` | You are running, and heard | footstep (sprint) | wakes a pack 36 m off (TRUCE.noise.sprint) | 4 | 0.86 | -14.3 | -35.0 | -28.6 | -27.1 | -28.7 | 4000 | 987 | 15 | `step.walk` 6.0 + 5.2 | [png](night/step.sprint.png) |
| `step.bump` | Something is in the way | blocked (solid, walking) | at your feet | 4 | 0.98 | -12.6 | -29.5 | -24.8 | -24.1 | -30.5 | 125 | 130 | 35 | `animal.step:triceratops` 4.4 + 9.6 | [png](night/step.bump.png) |
| `step.bump.gate` | A held pen's gate: shut, no way through | blocked (penGate, walking) | at your feet | 4 | 1.03 | -13.2 | -30.3 | -26.0 | -23.8 | -25.2 | 1000 | 383 | 35 | `member.rifle` 6.2 + 5.7 | [png](night/step.bump.gate.png) |
| `step.bump.water` | Water: no way on here | blocked (water, walking) | at your feet | 4 | 1.16 | -16.6 | -33.8 | -27.2 | -25.2 | -25.3 | 2000 | 1597 | 155 | `animal.call:velociraptor` 4.8 + 9.6 | [png](night/step.bump.water.png) |
| `step.crouch` | You are creeping | footstep (crouch) | seen at half the distance (HUNTER_SIGHT.crouchShare 0.5) | 5 | 1.23 | -40.9 | -53.7 | -50.2 | -48.4 | -54.2 | 125 | 178 | 0 | `member.boot` 4.1 + 7.5 | [png](night/step.crouch.png) |
| `player.die` | You are dead | hit (you) | you | 1 | 1.51 | -6.0 | -23.3 | -18.8 | -15.9 | -19.2 | 63 | 192 | 271 | `animal.flinch:stegosaurus` 4.1 + 6.7 | [png](night/player.die.png) |
| `player.wake` | You are back | reloaded | you | 3 | 1.65 | -7.7 | -24.7 | -21.5 | -19.1 | -21.5 | 63 | 177 | 611 | `animal.flinch:tyrannosaurus` 2.9 + 8.4 | [png](night/player.wake.png) |
| `member.step` | A man steps in front of you | steppedIn | beside you | 2 | 1.55 | -10.7 | -29.5 | -23.5 | -21.3 | -21.5 | 500 | 647 | 180 | `pack.wound@60m` 4.1 + 7.1 | [png](night/member.step.png) |
| `member.hit` | He took it for you | hit (a member) | beside you | 1 | 1.25 | -2.9 | -17.6 | -14.7 | -11.9 | -16.0 | 63 | 180 | 65 | `player.hurt` 3.9 + 6.0 | [png](night/member.hit.png) |
| `member.die` | He is dead | hit (a member, died), after member.hit | beside you | 3 | 2.58 | -16.1 | -34.7 | -31.5 | -24.9 | -25.1 | 1000 | 1030 | 50 | `pack.cry` 5.4 + 5.6 | [png](night/member.die.png) |
| `player.hurt` | You are hurt: the next one kills | hurt | you | 1 | 1.42 | -7.0 | -19.2 | -18.3 | -14.1 | -23.6 | 63 | 99 | 25 | `relay.already` 3.5 + 6.3 | [png](night/player.hurt.png) |
| `player.mend.station` | Safe here, and whole again | mended (station) | you, in a lit station | 3 | 1.69 | -9.1 | -28.1 | -25.1 | -22.4 | -25.2 | 125 | 229 | 626 | `relay.breaker` 3.0 + 5.3 | [png](night/player.mend.station.png) |
| `player.mend.quiet` | You have your breath back | mended (quiet), and a man's scene ending | you, after 60 s with nothing landing | 3 | 1.48 | -13.4 | -31.3 | -27.5 | -25.3 | -26.2 | 1000 | 510 | 110 | `animal.flinch:stegosaurus` 5.5 + 6.6 | [png](night/player.mend.quiet.png) |
| `member.rifle` | One of yours fired, there | guardSaves (his first shot, from shotFrom) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.15 | -0.5 | -23.8 | -19.1 | -15.1 | -17.9 | 125 | 386 | 0 | `pistol.lock` 3.0 + 5.6 | [png](night/member.rifle.png) |
| `member.boot` | Someone running in | guardSaves (his run) | beside you | 3 | 1.13 | -8.2 | -27.5 | -26.2 | -21.8 | -36.6 | 125 | 110 | 5 | `step.crouch` 4.1 + 7.5 | [png](night/member.boot.png) |
| `animal.turn:velociraptor` | It turned off you, onto him | guardSaves (it turns) | at you | 2 | 1.20 | -2.0 | -25.0 | -20.8 | -18.3 | -18.8 | 1000 | 669 | 5 | `animal.hurt:velociraptor` 3.2 + 5.3 | [png](night/animal.turn_velociraptor.png) |
| `animal.fall:triceratops` | It is down | guardSaves (a large animal, at both down) | beside you | 2 | 2.54 | -1.7 | -22.3 | -20.4 | -15.6 | -17.6 | 250 | 178 | 321 | `stun:triceratops@25m` 1.4 + 5.7 | [png](night/animal.fall_triceratops.png) |
| `animal.rise:triceratops` | It is getting up | the scene: a stunned animal, its last GUARD_SCENE.riseSeconds | where it lies | 1 | 4.95 | -0.5 | -16.9 | -15.2 | -10.2 | -12.2 | 250 | 180 | 1102 | `stun:triceratops@25m` 0.9 + 7.8 | [png](night/animal.rise_triceratops.png) |
| `radio.rollCall` | Three of yours answering | rollCall | your radio | 4 | 2.80 | -14.3 | -30.6 | -26.4 | -24.3 | -24.3 | 500 | 737 | 636 | `member.die` 3.8 + 12.1 | [png](night/radio.rollCall.png) |
| `radio.rollCall:0` | One of yours not answering | rollCall (a man taken or not answering) | your radio | 4 | 2.23 | -20.9 | -36.8 | -33.9 | -27.0 | -27.1 | 2000 | 1674 | 5 | `animal.tell:velociraptor` 4.4 + 9.1 | [png](night/radio.rollCall_0.png) |
| `contain.failed` | The contain has failed | containFailed | you | 2 | 3.02 | -11.7 | -26.2 | -23.4 | -20.3 | -20.4 | 250 | 362 | 296 | `big.call:tyrannosaurus:35s` 2.2 + 7.5 | [png](night/contain.failed.png) |
| `sting.ending` | It is over | ended | you | 3 | 2.72 | -12.7 | -27.6 | -23.2 | -20.0 | -20.4 | 250 | 293 | 291 | `job.horn` 4.4 + 4.6 | [png](night/sting.ending.png) |
| `animal.growl:velociraptor@9m-behind` | It is behind you and will bite in two seconds | the rules' growl (tell, R182 (1)), out of your view | from where it stands, to its bite | 1 | 2.78 | -4.4 | -20.3 | -17.4 | -13.6 | -17.1 | 63 | 208 | 441 | `animal.growl:velociraptor@9m-behind-left` 2.1 + 1.4 | [png](night/animal.growl_velociraptor@9m-behind.png) |
| `animal.growl:velociraptor@9m-ahead` | It is in front of you and will bite in two seconds | the rules' growl (tell), ahead: the mirror of the one behind | from where it stands, to its bite | 1 | 3.03 | -3.2 | -21.4 | -16.4 | -13.5 | -14.3 | 2000 | 726 | 436 | `animal.growl:velociraptor@9m-ahead-left` 0.7 + 0.2 | [png](night/animal.growl_velociraptor@9m-ahead.png) |
| `animal.growl:velociraptor@9m-behind-left` | It is behind you on your left | the rules' growl, behind and to the left (45 degrees) | from where it stands, to its bite | 1 | 2.78 | -2.0 | -21.0 | -17.2 | -14.1 | -15.2 | 125 | 306 | 441 | `animal.growl:velociraptor@9m-behind` 2.1 + 1.4 | [png](night/animal.growl_velociraptor@9m-behind-left.png) |
| `animal.growl:velociraptor@9m-ahead-left` | It is ahead of you on your left | the rules' growl, ahead and to the left (45 degrees): the mirror of the one behind-left | from where it stands, to its bite | 1 | 2.94 | -1.4 | -21.5 | -16.5 | -13.6 | -14.4 | 2000 | 695 | 100 | `animal.growl:velociraptor@9m-ahead` 0.7 + 0.2 | [png](night/animal.growl_velociraptor@9m-ahead-left.png) |
| `animal.growl:velociraptor@6m` | It can bite you, and will in a second | the rules' growl, in your view, in biting reach (GROWL.reachMetres) | from where it stands, to its bite | 1 | 2.06 | -3.0 | -19.4 | -14.1 | -12.2 | -12.9 | 2000 | 775 | 266 | `animal.growl:velociraptor@9m-ahead` 0.2 + 6.8 | [png](night/animal.growl_velociraptor@6m.png) |
| `animal.growl:tyrannosaurus@12m-behind` | Something huge is behind you and will strike | the rules' growl, the big one out of your view | from where it stands, to its bite | 1 | 2.94 | -2.6 | -19.0 | -15.8 | -13.7 | -16.4 | 63 | 257 | 436 | `animal.growl:velociraptor@9m-behind-left` 2.5 + 2.8 | [png](night/animal.growl_tyrannosaurus@12m-behind.png) |
| `animal.prowl:velociraptor@10m` | Something awake to you is prowling there | the scene: an animal awake to you within EARS.nearMetres (PROWL) | within 18 m | 2 | 7.98 | -10.4 | -33.5 | -28.1 | -24.4 | -26.0 | 125 | 385 | 180 | `job:3` 2.0 + 13.2 | [png](night/animal.prowl_velociraptor@10m.png) |
| `player.hurt:breath` | You are hurt, still: the next one kills (your breath, and your heart pounding on the blood's pulse) | the scene: hurt (BreachState.hurt) | you, until you mend | 4 | 19.90 | -11.0 | -29.2 | -29.1 | -26.8 | -31.0 | 63 | 96 | 586 | `stun:triceratops@25m` 3.3 + 9.7 | [png](night/player.hurt_breath.png) |
| `save:saveSide:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | -0.1 | -22.4 | -18.2 | -12.8 | -15.4 | 63 | 236 | 2501 | `save:large:triceratops` 2.3 + 1.8 | [png](night/save_saveSide_velociraptor.png) |
| `save:saveShoulder:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 6.93 | -1.4 | -20.6 | -16.6 | -10.9 | -16.7 | 125 | 151 | 2506 | `save:large:triceratops` 5.5 + 2.6 | [png](night/save_saveShoulder_velociraptor.png) |
| `save:saveAhead:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | -0.1 | -22.1 | -18.4 | -12.8 | -15.4 | 63 | 233 | 2501 | `save:large:triceratops` 2.3 + 2.3 | [png](night/save_saveAhead_velociraptor.png) |
| `save:large:triceratops` | One of yours saved you; it is down, not dead | guardSaves | in front of you | 1 | 7.00 | -0.1 | -20.3 | -16.8 | -12.1 | -15.1 | 63 | 196 | 2501 | `save:saveSide:velociraptor` 2.3 + 1.8 | [png](night/save_large_triceratops.png) |
| `stun:triceratops@8m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 8 m behind you | 2 | 21.46 | -0.7 | -18.9 | -19.0 | -11.6 | -13.6 | 63 | 137 | 326 | `animal.fall:triceratops` 1.4 + 6.6 | [png](night/stun_triceratops@8m.png) |
| `stun:triceratops@25m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 25 m behind you | 2 | 21.46 | -7.1 | -28.1 | -27.7 | -19.1 | -21.3 | 63 | 140 | 326 | `animal.fall:triceratops` 1.4 + 5.7 | [png](night/stun_triceratops@25m.png) |
| `animal.coming:velociraptor@2m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 2 m ahead | 1 | 2.93 | -2.7 | -20.7 | -15.6 | -11.7 | -12.1 | 1000 | 1175 | 1253 | `animal.growl:velociraptor@9m-ahead-left` 4.2 + 5.7 | [png](night/animal.coming_velociraptor@2m.png) |
| `animal.coming:velociraptor@6m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 6 m ahead | 1 | 2.94 | -6.1 | -24.1 | -19.0 | -15.1 | -15.5 | 1000 | 1167 | 1253 | `animal.growl:velociraptor@9m-ahead-left` 4.2 + 5.5 | [png](night/animal.coming_velociraptor@6m.png) |
| `animal.coming:triceratops@12m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 12 m ahead | 1 | 2.93 | -3.5 | -23.2 | -18.5 | -14.5 | -14.8 | 1000 | 1054 | 1518 | `animal.growl:tyrannosaurus@12m-behind` 5.0 + 4.9 | [png](night/animal.coming_triceratops@12m.png) |
| `way.out@120m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 120 m off | 2 | 14.92 | -8.6 | -25.1 | -23.3 | -20.7 | -21.4 | 500 | 342 | 6299 | `job:0` 3.8 + 5.4 | [png](night/way.out@120m.png) |
| `way.out@30m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 30 m off | 2 | 14.92 | -9.5 | -26.1 | -24.1 | -21.6 | -22.3 | 500 | 352 | 6124 | `job:0` 3.8 + 5.2 | [png](night/way.out@30m.png) |
| `animal.hiss:found` | It has seen you. Freeze or back off | attention (warning), and the view repeating it | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 5.52 | -8.0 | -26.0 | -17.3 | -13.1 | -14.9 | 4000 | 4609 | 2746 | `night.siren` 10.3 + 10.8 | [png](night/animal.hiss_found.png) |
| `animal.hiss:roused` | Something loud woke it, and it is up | attention (warning) after a loud act, and the view repeating it | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 5.72 | -4.4 | -26.1 | -18.2 | -14.2 | -15.8 | 1000 | 2386 | 10 | `pack.cry` 6.3 + 7.3 | [png](night/animal.hiss_roused.png) |
| `animal.feed:velociraptor` | Something is eating over there | the scene: a pack feeding, heads down | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 4 | 7.16 | -9.2 | -34.8 | -30.7 | -23.0 | -25.0 | 63 | 250 | 3102 | `save:saveAhead:velociraptor` 3.6 + 12.0 | [png](night/animal.feed_velociraptor.png) |
| `animal.tell:velociraptor` | It leaps this very second | the scene: a raptor crouched to leap | at you | 2 | 1.69 | -6.5 | -28.7 | -22.4 | -19.5 | -19.9 | 2000 | 2592 | 95 | `pack.chitter@4m` 4.1 + 7.7 | [png](night/animal.tell_velociraptor.png) |
| `animal.limp:triceratops` | Something heavy and hurt is walking away behind you | the scene: a damaged large animal walking (Actor.damaged; the view draws its limp) | behind you, from 3 m, going | 4 | 7.85 | -4.6 | -22.7 | -20.9 | -17.4 | -19.6 | 250 | 143 | 596 | `player.hurt:breath` 4.0 + 10.7 | [png](night/animal.limp_triceratops.png) |
| `animal.limp:velociraptor:run` | A hunter you hurt is running away behind you | the scene: a wounded pack hunter running (the second fight's packRuns; Actor.damaged) | behind you, from 3 m, going | 3 | 3.85 | -3.0 | -23.2 | -21.3 | -18.3 | -21.7 | 125 | 187 | 195 | `job:letGo` 2.5 + 9.8 | [png](night/animal.limp_velociraptor_run.png) |
| `pack.follow:3` | Three of them keep with you, out there, and are not coming | the scene: followers (the second fight's packFollows; Actor.turned.phase 'keep') | behind you and to the sides, 16, 20, 24 m | 4 | 15.34 | -12.2 | -31.6 | -28.3 | -24.6 | -27.6 | 125 | 205 | 2105 | `job:letGo` 3.0 + 9.0 | [png](night/pack.follow_3.png) |
| `pack.follow@16m:ahead` | One of them keeps with you, in front | the scene: one follower (Actor.turned.phase 'keep') | 16 m ahead | 4 | 7.50 | -17.4 | -35.1 | -29.6 | -26.1 | -30.9 | 125 | 175 | 105 | `pack.follow@16m:behind` 3.3 + 5.0 | [png](night/pack.follow@16m_ahead.png) |
| `pack.follow@16m:behind` | One of them keeps with you, behind you | the scene: one follower (Actor.turned.phase 'keep') | 16 m behind | 4 | 7.68 | -15.1 | -32.5 | -27.2 | -24.0 | -29.2 | 125 | 189 | 105 | `pack.follow@16m:ahead` 3.3 + 5.0 | [png](night/pack.follow@16m_behind.png) |
| `pack.rise:2` | They are coming in now | packRises (the rifle empty or you hurt; the hiss of attention 'warning' answers it) | where each follower stands | 2 | 1.88 | -7.8 | -35.2 | -27.7 | -23.7 | -24.2 | 4000 | 3030 | 782 | `pack.chitter@20m` 2.2 + 9.6 | [png](night/pack.rise_2.png) |
| `relay.hold` | Keep holding: it is working | the scene: a hold counting, half held | at the box | 4 | 5.98 | -15.9 | -26.0 | -24.4 | -24.3 | -29.5 | 125 | 147 | 311 | `big.call:tyrannosaurus:10s` 4.9 + 5.9 | [png](night/relay.hold.png) |
| `job:letGo` | Let go: the pull kept, stopped | the scene: a hold that stops short (holding null, no jobPulled) | at the lever | 4 | 3.53 | -11.6 | -30.9 | -28.8 | -23.2 | -29.0 | 125 | 176 | 1584 | `animal.growl:velociraptor@9m-behind` 4.9 + 4.6 | [png](night/job_letGo.png) |
| `job:0` | Pulled home, and nothing is coming | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 3 | 8.03 | -11.7 | -27.3 | -23.9 | -20.6 | -22.3 | 125 | 231 | 2410 | `way.out@30m` 3.8 + 5.2 | [png](night/job_0.png) |
| `job:1` | Pulled home; one pack called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 7.98 | -6.6 | -25.6 | -21.7 | -17.7 | -18.0 | 125 | 301 | 4646 | `way.out@30m` 4.7 + 4.7 | [png](night/job_1.png) |
| `job:2` | Pulled home; 2 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 11.98 | -6.6 | -26.2 | -21.9 | -17.7 | -18.0 | 250 | 344 | 4646 | `way.out@30m` 5.6 + 4.7 | [png](night/job_2.png) |
| `job:3` | Pulled home; 3 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 15.98 | -6.6 | -26.5 | -22.3 | -17.7 | -18.0 | 250 | 370 | 4646 | `way.out@30m` 5.8 + 4.5 | [png](night/job_3.png) |
| `margin:hiss-24m` | A pack that has seen you, over the night | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -10.3 | -32.8 | -22.5 | -17.5 | -18.2 | 4000 | 1618 | 13957 |  | [png](night/margin_hiss-24m.png) |
| `margin:bed-24m` | The night with that pack silent | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.95 | -22.7 | -40.3 | -39.0 | -33.2 | -33.9 | 250 | 244 | 14127 |  | [png](night/margin_bed-24m.png) |
| `mask:siren+call:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.55 | -1.0 | -20.7 | -16.1 | -10.7 | -10.9 | 500 | 562 | 1919 |  | [png](night/mask_siren_call_triceratops.png) |
| `mask:siren-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.68 | -9.2 | -24.5 | -20.4 | -16.4 | -16.5 | 1000 | 726 | 1729 |  | [png](night/mask_siren-alone_triceratops.png) |
| `mask:call-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 3.78 | -0.8 | -20.2 | -16.6 | -11.7 | -12.0 | 500 | 442 | 416 |  | [png](night/mask_call-alone_triceratops.png) |
| `bed:night` | The night, nothing happening | outside at night | everywhere | 5 | 39.93 | -17.5 | -39.3 | -36.8 | -27.8 | -28.6 | 250 | 378 | 33791 |  | [png](night/bed_night.png) |
| `bed:floor` | The night's floor | outside at night | everywhere | 5 | 39.97 | -31.0 | -44.8 | -44.9 | -41.9 | -43.9 | 63 | 150 | 1148 |  | [png](night/bed_floor.png) |
| `bed:wind` | The night's wind | outside at night | everywhere | 5 | 39.93 | -29.1 | -43.7 | -41.9 | -38.1 | -39.1 | 250 | 301 | 4746 |  | [png](night/bed_wind.png) |
| `bed:insects` | The night's insects | outside at night | everywhere | 5 | 39.92 | -25.7 | -47.5 | -40.8 | -35.8 | -36.5 | 4000 | 4426 | 1288 |  | [png](night/bed_insects.png) |
| `bed:calls` | The night's calls | outside at night | everywhere | 5 | 22.49 | -17.8 | -42.6 | -31.9 | -28.2 | -28.8 | 500 | 360 | 20226 |  | [png](night/bed_calls.png) |

### Pairs a person could confuse (12)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `animal.growl:velociraptor@9m-ahead` and `animal.growl:velociraptor@9m-ahead-left`: colour 0.7 dB, shape 0.2 dB apart
- `animal.growl:velociraptor@9m-behind` and `animal.growl:velociraptor@9m-behind-left`: colour 2.1 dB, shape 1.4 dB apart
- `save:saveSide:velociraptor` and `save:large:triceratops`: colour 2.3 dB, shape 1.8 dB apart
- `save:saveAhead:velociraptor` and `save:large:triceratops`: colour 2.3 dB, shape 2.3 dB apart
- `station.save` and `wreck.creak`: colour 1.7 dB, shape 3.3 dB apart
- `animal.growl:velociraptor@9m-behind-left` and `animal.growl:tyrannosaurus@12m-behind`: colour 2.5 dB, shape 2.8 dB apart
- `animal.growl:velociraptor@9m-ahead-left` and `animal.growl:tyrannosaurus@12m-behind`: colour 3.3 dB, shape 2.9 dB apart
- `animal.growl:velociraptor@9m-ahead` and `animal.growl:tyrannosaurus@12m-behind`: colour 3.7 dB, shape 2.8 dB apart
- `animal.growl:velociraptor@9m-behind` and `animal.growl:tyrannosaurus@12m-behind`: colour 3.1 dB, shape 3.5 dB apart
- `animal.growl:velociraptor@9m-behind-left` and `animal.growl:velociraptor@9m-ahead-left`: colour 2.8 dB, shape 3.9 dB apart
- `animal.growl:velociraptor@9m-ahead` and `animal.growl:velociraptor@9m-behind-left`: colour 3.3 dB, shape 3.8 dB apart
- `pack.follow@16m:ahead` and `pack.follow@16m:behind`: colour 3.3 dB, shape 5.0 dB apart

### Louder than they deserve (39)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `pack.chitter` is 6.6 LU over `animal.prowl:velociraptor@10m` (and 5 more)
- `animal.flinch:triceratops` is 3.4 LU over `animal.prowl:velociraptor@10m` (and 0 more)
- `animal.flinch:stegosaurus` is 3.0 LU over `animal.prowl:velociraptor@10m` (and 0 more)
- `animal.die:velociraptor` is 4.6 LU over `animal.prowl:velociraptor@10m` (and 2 more)
- `animal.step:triceratops` is 12.4 LU over `gun.draw` (and 11 more)
- `animal.step:triceratops:limp` is 11.5 LU over `gun.draw` (and 8 more)
- `relay.already` is 7.5 LU over `gun.draw` (and 0 more)
- `station.dead` is 5.1 LU over `gun.draw` (and 0 more)
- `rack.empty` is 4.0 LU over `gun.draw` (and 0 more)
- `rack.full` is 3.8 LU over `gun.draw` (and 0 more)
- `door.open@0.5` is 5.1 LU over `gun.draw` (and 0 more)
- `station.save` is 6.4 LU over `gun.draw` (and 0 more)
- `door.barred` is 6.9 LU over `gun.draw` (and 0 more)
- `door.open` is 5.2 LU over `animal.prowl:velociraptor@10m` (and 2 more)
- `pistol.lock` is 3.8 LU over `player.die` (and 3 more)
- `map.up` is 11.2 LU over `gun.draw` (and 8 more)
- `map.down` is 8.6 LU over `pistol.take` (and 3 more)
- `map.pencil` is 7.2 LU over `gun.draw` (and 0 more)
- `rifle.reload` is 8.5 LU over `gun.draw` (and 0 more)
- `rack.take:6` is 8.2 LU over `gun.draw` (and 0 more)
- `step.sprint` is 5.3 LU over `gun.draw` (and 0 more)
- `step.bump` is 8.3 LU over `gun.draw` (and 0 more)
- `step.bump.gate` is 8.6 LU over `gun.draw` (and 0 more)
- `step.bump.water` is 7.2 LU over `gun.draw` (and 0 more)
- `player.wake` is 5.3 LU over `animal.prowl:velociraptor@10m` (and 2 more)
- `radio.rollCall` is 8.2 LU over `gun.draw` (and 0 more)
- `radio.rollCall:0` is 5.5 LU over `gun.draw` (and 0 more)
- `sting.ending` is 4.4 LU over `animal.prowl:velociraptor@10m` (and 2 more)
- `player.hurt:breath` is 5.6 LU over `gun.draw` (and 0 more)
- `stun:triceratops@8m` is 4.3 LU over `player.die` (and 5 more)
- `animal.feed:velociraptor` is 9.4 LU over `gun.draw` (and 2 more)
- `animal.limp:triceratops` is 15.1 LU over `gun.draw` (and 25 more)
- `animal.limp:velociraptor:run` is 6.2 LU over `animal.prowl:velociraptor@10m` (and 4 more)
- `pack.follow:3` is 7.8 LU over `gun.draw` (and 0 more)
- `pack.follow@16m:ahead` is 6.3 LU over `gun.draw` (and 0 more)
- `pack.follow@16m:behind` is 8.4 LU over `gun.draw` (and 0 more)
- `relay.hold` is 8.1 LU over `gun.draw` (and 0 more)
- `job:letGo` is 9.2 LU over `gun.draw` (and 1 more)
- `job:0` is 3.8 LU over `animal.prowl:velociraptor@10m` (and 1 more)
