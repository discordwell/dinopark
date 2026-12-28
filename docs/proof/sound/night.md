# The night's sounds, measured

Rendered by `node tools/sound/table.ts`: each row alone in the night's space, a placed one 10 m ahead (heard at its own volume), at 44100 Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts `Deserves`).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animal.call:velociraptor` | It is coming for you | attention (hostile) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.27 | -8.0 | -29.2 | -25.8 | -21.9 | -21.9 | 1000 | 924 | 5 | `animal.hurt:velociraptor` 4.4 + 1.3 | [png](night/animal.call_velociraptor.png) |
| `pack.chitter` | The whole pack has turned | packAlerted | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.56 | -7.2 | -27.7 | -19.5 | -17.8 | -18.3 | 4000 | 3398 | 210 | `field.umbrella` 4.9 + 3.0 | [png](night/pack.chitter.png) |
| `pack.chitter@4m` | It is on you | packAlerted, leap, the opening's raptor 4 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 1.61 | -10.1 | -27.7 | -20.0 | -18.1 | -18.6 | 4000 | 3538 | 50 | `field.whirls` 3.7 + 4.3 | [png](night/pack.chitter@4m.png) |
| `pack.chitter@20m` | They are out there, not near yet | packAlerted, leap, the opening's raptor 20 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.94 | -16.2 | -35.7 | -28.1 | -25.6 | -25.9 | 2000 | 2584 | 110 | `hall.peep` 1.7 + 5.8 | [png](night/pack.chitter@20m.png) |
| `pack.chitter:leap` | It is in the air | leap | at you | 2 | 1.56 | -7.2 | -27.7 | -19.5 | -17.8 | -18.3 | 4000 | 3398 | 210 | `field.umbrella` 4.9 + 3.0 | [png](night/pack.chitter_leap.png) |
| `big.call:triceratops:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 3.78 | -1.2 | -20.1 | -16.3 | -11.5 | -11.8 | 500 | 442 | 461 | `animal.slur:triceratops` 0.6 + 8.8 | [png](night/big.call_triceratops_10s.png) |
| `big.call:triceratops:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 3.90 | -7.2 | -25.0 | -21.4 | -16.2 | -16.3 | 500 | 497 | 611 | `animal.slur:triceratops` 1.6 + 8.9 | [png](night/big.call_triceratops_20s.png) |
| `big.call:triceratops:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 3.91 | -13.0 | -30.8 | -27.1 | -21.8 | -21.8 | 500 | 537 | 601 | `find.tune` 2.2 + 7.5 | [png](night/big.call_triceratops_35s.png) |
| `big.call:tyrannosaurus:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 4.49 | -0.3 | -15.1 | -13.4 | -9.9 | -13.0 | 250 | 168 | 246 | `over.answer` 2.6 + 5.2 | [png](night/big.call_tyrannosaurus_10s.png) |
| `big.call:tyrannosaurus:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 4.49 | -5.8 | -22.2 | -19.7 | -15.8 | -17.3 | 250 | 247 | 351 | `over.answer` 1.4 + 5.0 | [png](night/big.call_tyrannosaurus_20s.png) |
| `big.call:tyrannosaurus:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 4.40 | -13.3 | -30.3 | -27.3 | -23.5 | -24.0 | 500 | 376 | 376 | `over.answer` 1.9 + 5.1 | [png](night/big.call_tyrannosaurus_35s.png) |
| `animal.near:velociraptor` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 1.97 | -2.1 | -21.2 | -17.2 | -14.9 | -16.0 | 63 | 220 | 371 | `animal.growl:velociraptor@9m-behind` 2.8 + 7.9 | [png](night/animal.near_velociraptor.png) |
| `animal.near:tyrannosaurus` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 1.89 | -1.2 | -21.5 | -17.7 | -14.8 | -16.3 | 63 | 204 | 366 | `jeep.stops` 2.9 + 6.8 | [png](night/animal.near_tyrannosaurus.png) |
| `animal.roar:tyrannosaurus` | The big one hunts you | strikeStart | the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells) | 1 | 2.87 | -1.3 | -17.5 | -15.5 | -13.5 | -17.2 | 63 | 156 | 130 | `jeep.catches` 1.1 + 4.0 | [png](night/animal.roar_tyrannosaurus.png) |
| `animal.near:triceratops` | Back off, or it charges | windup (charge); sound eight, R150: a snort and a stamp, not a roar | within 6 m of it (TRUCE.blunderMetres) | 2 | 2.31 | -9.7 | -28.6 | -23.4 | -19.9 | -20.9 | 63 | 466 | 366 | `animal.growl:velociraptor@6m` 2.6 + 5.0 | [png](night/animal.near_triceratops.png) |
| `animal.hurt:velociraptor` | I hit it and it lives | shot with hit and no actorDown (sound eight, R150) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.26 | -9.3 | -30.9 | -27.0 | -23.2 | -23.3 | 1000 | 855 | 5 | `animal.call:velociraptor` 4.4 + 1.3 | [png](night/animal.hurt_velociraptor.png) |
| `pack.cry` | You killed its mate, and it is coming for that | packCries (the second fight, R162 (1): the mate of a hunter you killed, a second in your frame) | in your frame, 16 m or nearer | 2 | 2.88 | -8.8 | -26.0 | -21.5 | -18.9 | -19.0 | 1000 | 995 | 396 | `field.trough` 1.7 + 5.2 | [png](night/pack.cry.png) |
| `pack.wound` | My round met it: it is hurt | packWounded (the second fight) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.58 | -9.3 | -29.4 | -23.9 | -21.7 | -21.8 | 2000 | 1318 | 5 | `field.gives` 3.2 + 5.4 | [png](night/pack.wound.png) |
| `pack.wound@60m` | My round met it, far off | packWounded at 60 m | 60 m | 3 | 1.97 | -16.0 | -33.0 | -27.1 | -25.1 | -25.3 | 2000 | 1248 | 160 | `still.tap` 3.8 + 3.2 | [png](night/pack.wound@60m.png) |
| `pack.flee` | They are running from me | packRuns (the second fight: a pair shot turns and runs) | within a shot's earshot (48 m) | 3 | 1.36 | -18.7 | -35.9 | -28.3 | -25.5 | -25.8 | 2000 | 2330 | 50 | `bottle.taken` 0.9 + 4.5 | [png](night/pack.flee.png) |
| `animal.flinch:triceratops` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.60 | -9.6 | -27.4 | -23.8 | -21.0 | -21.6 | 500 | 261 | 0 | `trolley.bangs` 3.7 + 5.3 | [png](night/animal.flinch_triceratops.png) |
| `animal.flinch:stegosaurus` | I hit it, it hurt, and it is still standing | flinch (a round in a large animal; gameplay round eighteen) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.67 | -9.6 | -27.7 | -24.6 | -21.4 | -22.5 | 63 | 220 | 0 | `jeep.groans` 1.8 + 6.8 | [png](night/animal.flinch_stegosaurus.png) |
| `animal.flinch:tyrannosaurus` | I hit the big one, and it is still coming | shot with bigOne (05 rule 8) | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.69 | -9.6 | -27.8 | -25.3 | -22.3 | -24.0 | 63 | 182 | 0 | `trolley.bangs` 3.8 + 5.8 | [png](night/animal.flinch_tyrannosaurus.png) |
| `animal.settle:stegosaurus` | It lets you be | backedOff (sound nine) | a swing or stamp wound up that found you out of reach | 3 | 2.64 | -14.2 | -32.6 | -29.6 | -26.1 | -28.0 | 500 | 269 | 1303 | `relay.breaker` 2.7 + 7.0 | [png](night/animal.settle_stegosaurus.png) |
| `animal.charge:triceratops` | It is running at you | charge | within 6 m of it | 2 | 2.28 | -7.7 | -26.5 | -23.5 | -19.1 | -20.9 | 250 | 184 | 962 | `field.skiff` 3.0 + 5.6 | [png](night/animal.charge_triceratops.png) |
| `animal.die:velociraptor` | That one is dead now | actorDown | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.49 | -3.9 | -27.0 | -23.1 | -19.8 | -19.8 | 1000 | 717 | 236 | `animal.hurt:velociraptor` 2.4 + 6.1 | [png](night/animal.die_velociraptor.png) |
| `animal.step:triceratops` | Something heavy walks there | the view, each footfall | the view | 4 | 1.36 | -9.7 | -26.3 | -24.2 | -20.0 | -21.7 | 250 | 171 | 5 | `animal.overhead:triceratops` 2.3 + 0.4 | [png](night/animal.step_triceratops.png) |
| `animal.step:triceratops:limp` | Something heavy walks there, hurt | the view, each footfall of a large animal walking home stunned once (sound nine: Actor.mode rest and damaged) | the view | 4 | 1.42 | -9.0 | -27.2 | -25.5 | -20.9 | -22.3 | 250 | 192 | 5 | `animal.overhead:triceratops` 3.4 + 3.7 | [png](night/animal.step_triceratops_limp.png) |
| `animal.step:scatter` | Small things fled your noise | scatter | each small one in a loud act's reach | 5 | 1.12 | -22.2 | -44.7 | -39.3 | -35.8 | -36.1 | 2000 | 1944 | 5 | `hatch.ratchet` 6.2 + 3.8 | [png](night/animal.step_scatter.png) |
| `job.horn` | It called a pack. Get ready | noise (relay): one blast, one pack | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 2.04 | -12.7 | -26.3 | -21.6 | -18.8 | -19.2 | 250 | 402 | 241 | `hall.hooks` 3.3 + 4.3 | [png](night/job.horn.png) |
| `job.done` | A job done; the door counted it | jobPulled | at the lever; the bolt at the shelter | 3 | 3.18 | -12.0 | -27.7 | -24.3 | -22.3 | -22.4 | 1000 | 441 | 246 | `animal.coming:triceratops@12m` 3.1 + 6.3 | [png](night/job.done.png) |
| `night.siren` | The last one. Go home, and it is waiting | lastSocket | everywhere: it wakes the packs on your way home (05 rule 11) | 2 | 12.60 | -9.0 | -23.8 | -19.8 | -16.2 | -16.3 | 1000 | 741 | 1804 | `way.speaker` 2.5 + 6.4 | [png](night/night.siren.png) |
| `night.siren:200m` | The last one, from far off: go home, that way | lastSocket | everywhere (VOICES.siren.law) | 2 | 12.64 | -11.3 | -26.2 | -22.3 | -19.3 | -19.3 | 1000 | 719 | 1799 | `way.speaker` 2.5 + 6.3 | [png](night/night.siren_200m.png) |
| `relay.breaker` | The power is on now | relayOn | at the box | 3 | 2.13 | -10.5 | -29.2 | -28.1 | -22.1 | -24.6 | 63 | 161 | 15 | `player.mend.station` 3.0 + 5.3 | [png](night/relay.breaker.png) |
| `relay.already` | This one is already on | relayAlreadyOn | at the box | 4 | 1.43 | -14.0 | -32.1 | -28.1 | -24.9 | -28.1 | 125 | 186 | 10 | `gate.slam` 3.1 + 2.7 | [png](night/relay.already.png) |
| `station.dead` | No power here | stationDead | at the station | 4 | 0.92 | -8.0 | -37.0 | -30.0 | -27.3 | -27.8 | 4000 | 3515 | 5 | `animal.step:scatter` 5.6 + 8.9 | [png](night/station.dead.png) |
| `rack.empty` | Nothing left to take here | rackEmpty | at the station | 4 | 1.24 | -13.7 | -36.0 | -31.5 | -28.5 | -28.6 | 500 | 563 | 5 | `hatch.handle:1` 2.6 + 7.7 | [png](night/rack.empty.png) |
| `rack.full` | Rounds here, but my rifle is full | rifleFull | at the station | 4 | 1.87 | -14.4 | -37.1 | -31.4 | -28.6 | -28.8 | 2000 | 1494 | 0 | `jeep.wipes` 3.5 + 6.9 | [png](night/rack.full.png) |
| `door.open@0.5` | A door opens | saved (with station.save) | at the station | 4 | 1.82 | -17.3 | -34.4 | -30.8 | -27.3 | -31.3 | 63 | 143 | 366 | `gate.hit` 2.3 + 6.6 | [png](night/door.open@0.5.png) |
| `station.save` | Safe here; you will wake here | saved | at the station | 4 | 2.42 | -19.8 | -32.7 | -29.1 | -26.0 | -31.8 | 125 | 173 | 421 | `jeep.rolls` 3.7 + 2.8 | [png](night/station.save.png) |
| `door.barred` | Locked. Not yet | doorBarred | at your hand | 4 | 1.16 | -16.2 | -32.9 | -27.5 | -25.5 | -25.8 | 1000 | 995 | 125 | `behind.stamps` 3.4 + 6.5 | [png](night/door.barred.png) |
| `gate.bell` | The great gate is about to move | gateWarns (the map's night) | at the gate | 3 | 1.78 | -8.9 | -29.4 | -25.1 | -21.9 | -22.0 | 1000 | 1013 | 5 | `jeep.bell` 3.8 + 4.8 | [png](night/gate.bell.png) |
| `gate.roll` | The gate is closing behind you | gateCloses (the map's night) | behind you, out through the town's gate | 3 | 1.60 | -7.3 | -28.8 | -23.9 | -20.6 | -21.1 | 500 | 508 | 481 | `player.die` 6.1 + 5.1 | [png](night/gate.roll.png) |
| `gate.slam` | It is shut. You are out | gateCloses, as its leaves meet | behind you, out through the town's gate | 2 | 1.61 | -1.1 | -16.0 | -14.8 | -11.2 | -15.1 | 63 | 158 | 5 | `relay.already` 3.1 + 2.7 | [png](night/gate.slam.png) |
| `gate.hit` | Something huge was right behind you, and cannot get through | gateStruck, heavy | behind the shut gate | 1 | 1.71 | -0.3 | -13.3 | -14.2 | -10.5 | -15.1 | 63 | 147 | 5 | `relay.already` 3.2 + 3.1 | [png](night/gate.hit.png) |
| `gate.claws` | They were right behind you, and cannot get through | gateStruck | behind the shut gate | 2 | 1.72 | -5.8 | -19.6 | -15.7 | -13.6 | -16.5 | 63 | 144 | 85 | `gate.under` 2.5 + 6.1 | [png](night/gate.claws.png) |
| `door.open` | The way out is open | doorOpen | at your hand | 3 | 1.45 | -9.9 | -25.8 | -22.0 | -19.2 | -23.0 | 63 | 150 | 351 | `dinner.squeaks` 3.0 + 6.5 | [png](night/door.open.png) |
| `rifle.shot` | You fired. Everything heard | shot | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.73 | -0.6 | -18.0 | -15.1 | -10.1 | -15.2 | 63 | 119 | 5 | `trolley.strikes` 3.0 + 3.3 | [png](night/rifle.shot.png) |
| `rifle.dry` | Empty (and in the second fight, the followers come in) | dryFire | at your hand | 2 | 0.97 | -10.2 | -26.0 | -18.9 | -17.1 | -17.3 | 2000 | 1575 | 45 | `find.lets` 4.1 + 6.0 | [png](night/rifle.dry.png) |
| `pistol.shot` | You fired the pistol | shot, gun 'pistol' (the way lane; waiting) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 0.67 | -1.1 | -22.0 | -17.9 | -15.0 | -17.9 | 125 | 718 | 0 | `pistol.lock` 0.3 + 2.5 | [png](night/pistol.shot.png) |
| `pistol.lock` | You fired its last round; it is empty | shot, gun 'pistol', its last round (the way lane; waiting) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 2 | 0.68 | -1.1 | -21.7 | -19.0 | -14.8 | -17.5 | 125 | 789 | 0 | `pistol.shot` 0.3 + 2.5 | [png](night/pistol.lock.png) |
| `pistol.take` | You took the pistol | checkpoint, beat 'pistol' (the map's night) | at your hand | 4 | 1.02 | -11.9 | -34.9 | -28.2 | -26.9 | -27.3 | 2000 | 2362 | 301 | `radio.rollCall:0` 3.6 + 14.1 | [png](night/pistol.take.png) |
| `gun.draw` | That one was dry; you drew the other | drawn (the map's night) | at your hand | 3 | 0.86 | -11.7 | -31.8 | -25.4 | -24.2 | -24.5 | 2000 | 1670 | 65 | `animal.step:scatter` 3.1 + 8.0 | [png](night/gun.draw.png) |
| `map.up` | The map is up | mapUp; checkpoint, beat 'map' | at your hand | 4 | 1.00 | -19.0 | -36.1 | -28.7 | -26.7 | -27.5 | 4000 | 3461 | 160 | `way.straw` 1.3 + 2.5 | [png](night/map.up.png) |
| `map.down` | The map is down | mapDown | at your hand | 5 | 0.96 | -15.5 | -34.1 | -27.4 | -25.3 | -25.9 | 4000 | 2630 | 100 | `jeep.dead` 2.7 + 5.7 | [png](night/map.down.png) |
| `map.pencil` | A ring drawn or crossed on the map | rings | at your hand | 4 | 0.88 | -17.4 | -34.8 | -27.0 | -25.3 | -26.3 | 4000 | 5145 | 35 | `way.straw` 3.6 + 9.1 | [png](night/map.pencil.png) |
| `wreck.creak` | Wrecks: nothing flies out of here | wrecksFound | from the wrecks, found in sight of them | 3 | 2.57 | -17.3 | -34.1 | -29.0 | -24.5 | -24.7 | 2000 | 882 | 917 | `field.trough` 5.2 + 4.0 | [png](night/wreck.creak.png) |
| `rifle.reload` | Rounds into the rifle | refilled (armed), reloaded (armed) | at your hand | 4 | 0.88 | -12.1 | -32.0 | -26.5 | -23.9 | -24.2 | 2000 | 2295 | 5 | `animal.step:scatter` 2.7 + 8.0 | [png](night/rifle.reload.png) |
| `rack.take:6` | Six rounds into the rifle | refilled (05: with the rounds taken) | at your hand | 4 | 2.81 | -12.0 | -37.0 | -30.9 | -24.2 | -24.6 | 2000 | 2332 | 1954 | `animal.tell:velociraptor` 1.5 + 15.5 | [png](night/rack.take_6.png) |
| `step.walk` | You are walking | footstep (walk) | no animal hears a walk | 5 | 0.74 | -25.1 | -42.1 | -36.7 | -36.7 | -41.5 | 125 | 214 | 0 | `step.sprint` 6.0 + 5.2 | [png](night/step.walk.png) |
| `step.sprint` | You are running, and heard | footstep (sprint) | wakes a pack 36 m off (TRUCE.noise.sprint) | 4 | 0.67 | -14.3 | -34.0 | -28.6 | -27.1 | -28.7 | 4000 | 987 | 15 | `step.walk` 6.0 + 5.2 | [png](night/step.sprint.png) |
| `step.bump` | Something is in the way | blocked (solid, walking) | at your feet | 4 | 0.98 | -12.6 | -29.5 | -24.8 | -24.1 | -30.5 | 125 | 130 | 35 | `jeep.door` 2.2 + 6.7 | [png](night/step.bump.png) |
| `step.bump.gate` | A held pen's gate: shut, no way through | blocked (penGate, walking) | at your feet | 4 | 1.03 | -13.2 | -30.3 | -26.0 | -23.8 | -25.2 | 1000 | 383 | 35 | `step.bump.metal` 3.7 + 3.9 | [png](night/step.bump.gate.png) |
| `step.bump.water` | Water: no way on here | blocked (water, walking) | at your feet | 4 | 1.16 | -16.6 | -33.8 | -27.2 | -25.2 | -25.3 | 2000 | 1597 | 155 | `bottle.taken` 4.1 + 8.9 | [png](night/step.bump.water.png) |
| `step.bump.fence` | A wire fence: a pen's or a ground's; along it to a gate | blocked (penFence, groundFence, groundGate, openGate, walking) | at your feet | 4 | 0.80 | -10.6 | -30.2 | -25.0 | -22.3 | -22.9 | 2000 | 1760 | 35 | `train.ready` 4.5 + 4.5 | [png](night/step.bump.fence.png) |
| `step.bump.wall` | A wall: a building, a station, a booth, a kiosk, a moat pen's | blocked (building, station, penWall, booth, relayCase, stall, walking) | at your feet | 4 | 1.21 | -14.8 | -26.8 | -23.3 | -21.7 | -36.6 | 125 | 114 | 25 | `lift.lands` 2.0 + 7.0 | [png](night/step.bump.wall.png) |
| `step.bump.post` | A post, a trunk or a sign in the way | blocked (post, trunk, signpost, sign, platform, walking) | at your feet | 4 | 1.04 | -14.4 | -28.5 | -23.9 | -23.0 | -23.0 | 500 | 445 | 25 | `hatch.handle:0` 5.4 + 5.2 | [png](night/step.bump.post.png) |
| `step.bump.metal` | A wreck, a jeep or a crate in the way | blocked (wreck, cover, walking) | at your feet | 4 | 1.14 | -14.0 | -31.7 | -27.9 | -25.3 | -27.3 | 125 | 259 | 35 | `step.bump.gate` 3.7 + 3.9 | [png](night/step.bump.metal.png) |
| `step.bump.glass` | Glass: a tunnel you see through | blocked (glass, walking) | at your feet | 4 | 0.91 | -17.7 | -33.9 | -26.4 | -24.4 | -25.3 | 4000 | 2694 | 30 | `way.straw` 8.7 + 4.8 | [png](night/step.bump.glass.png) |
| `step.bump.rail` | The park's edge: its rail | blocked (siteEdge, walking) | at your feet | 4 | 1.43 | -19.2 | -29.5 | -24.4 | -22.3 | -22.4 | 1000 | 881 | 30 | `cable.creak` 3.7 + 7.6 | [png](night/step.bump.rail.png) |
| `step.bump.table` | A table's stools in the way | blocked (table, walking) | at your feet | 4 | 0.79 | -11.3 | -31.6 | -26.7 | -24.7 | -25.7 | 2000 | 729 | 65 | `step.bump.fence` 4.1 + 6.6 | [png](night/step.bump.table.png) |
| `step.bump.locked` | The town's gate is locked | blocked (townGate, locked, walking) | at your feet | 4 | 1.54 | -13.0 | -21.9 | -21.1 | -19.2 | -37.4 | 63 | 61 | 35 | `felt.tread` 0.6 + 8.4 | [png](night/step.bump.locked.png) |
| `step.crouch` | You are creeping | footstep (crouch) | seen at half the distance (HUNTER_SIGHT.crouchShare 0.5) | 5 | 1.23 | -40.9 | -53.7 | -50.2 | -48.4 | -54.2 | 125 | 178 | 0 | `crank.torn` 2.1 + 9.1 | [png](night/step.crouch.png) |
| `player.die` | You are dead | hit (you) | you | 1 | 1.51 | -6.0 | -23.3 | -18.8 | -15.9 | -19.2 | 63 | 192 | 271 | `animal.flinch:stegosaurus` 4.1 + 6.7 | [png](night/player.die.png) |
| `player.thrown` | You are on your back and cannot breathe | hit (you), the blow | you | 1 | 1.76 | -3.9 | -20.2 | -16.0 | -14.6 | -23.9 | 63 | 106 | 5 | `train.chain` 5.0 + 8.5 | [png](night/player.thrown.png) |
| `player.wake` | You are back | reloaded | you | 3 | 1.65 | -7.7 | -24.7 | -21.5 | -19.1 | -21.5 | 63 | 177 | 611 | `animal.flinch:tyrannosaurus` 2.9 + 8.4 | [png](night/player.wake.png) |
| `member.step` | A man steps in front of you | steppedIn | beside you | 2 | 1.55 | -10.7 | -29.5 | -23.5 | -21.3 | -21.5 | 500 | 647 | 180 | `jeep.horn` 2.6 + 3.4 | [png](night/member.step.png) |
| `member.hit` | He took it for you | hit (a member) | beside you | 1 | 1.25 | -2.9 | -17.6 | -14.7 | -11.9 | -16.0 | 63 | 180 | 65 | `trolley.bangs` 4.2 + 4.7 | [png](night/member.hit.png) |
| `member.die` | He is dead | hit (a member, died), after member.hit | beside you | 3 | 2.58 | -16.1 | -34.7 | -31.5 | -24.9 | -25.1 | 1000 | 1030 | 50 | `field.washing` 2.1 + 6.8 | [png](night/member.die.png) |
| `player.hurt` | You are hurt: the next one kills | hurt | you | 1 | 1.42 | -7.0 | -19.2 | -18.3 | -14.1 | -23.6 | 63 | 99 | 25 | `trolley.bangs` 4.1 + 5.2 | [png](night/player.hurt.png) |
| `player.mend.station` | Safe here, and whole again | mended (station) | you, in a lit station | 3 | 1.69 | -9.1 | -28.1 | -25.1 | -22.4 | -25.2 | 125 | 229 | 626 | `animal.stumble:velociraptor` 4.0 + 3.7 | [png](night/player.mend.station.png) |
| `player.mend.quiet` | You have your breath back | mended (quiet), and a man's scene ending | you, after 60 s with nothing landing | 3 | 1.48 | -13.4 | -31.3 | -27.5 | -25.3 | -26.2 | 1000 | 510 | 110 | `jeep.wipes` 4.5 + 4.3 | [png](night/player.mend.quiet.png) |
| `member.rifle` | One of yours fired, there | guardSaves (his first shot, from shotFrom) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.15 | -0.5 | -23.8 | -19.1 | -15.1 | -17.9 | 125 | 386 | 0 | `eat.takes` 2.5 + 3.8 | [png](night/member.rifle.png) |
| `member.boot` | Someone running in | guardSaves (his run) | beside you | 3 | 1.13 | -8.2 | -27.5 | -26.2 | -21.8 | -36.6 | 125 | 110 | 5 | `cable.clunk` 2.6 + 2.9 | [png](night/member.boot.png) |
| `animal.turn:velociraptor` | It turned off you, onto him | guardSaves (it turns) | at you | 2 | 1.20 | -2.0 | -25.0 | -20.8 | -18.3 | -18.8 | 1000 | 669 | 5 | `animal.hurt:velociraptor` 3.2 + 5.3 | [png](night/animal.turn_velociraptor.png) |
| `animal.fall:triceratops` | It is down | guardSaves (a large animal, at both down) | beside you | 2 | 2.54 | -1.7 | -22.3 | -20.4 | -15.6 | -17.6 | 250 | 178 | 321 | `behind.bears` 3.3 + 3.5 | [png](night/animal.fall_triceratops.png) |
| `animal.rise:triceratops` | It is getting up | the scene: a stunned animal, its last GUARD_SCENE.riseSeconds | where it lies | 1 | 4.95 | -0.5 | -16.9 | -15.2 | -10.2 | -12.2 | 250 | 180 | 1102 | `stun:triceratops@25m` 0.9 + 7.8 | [png](night/animal.rise_triceratops.png) |
| `radio.rollCall` | Three of yours answering | rollCall | your radio | 4 | 2.80 | -14.3 | -30.6 | -26.4 | -24.3 | -24.3 | 500 | 737 | 636 | `breath.spent` 1.9 + 13.0 | [png](night/radio.rollCall.png) |
| `radio.rollCall:0` | One of yours not answering | rollCall (a man taken or not answering) | your radio | 4 | 2.23 | -20.9 | -36.8 | -33.9 | -27.0 | -27.1 | 2000 | 1674 | 5 | `field.cage` 2.3 + 7.8 | [png](night/radio.rollCall_0.png) |
| `contain.failed` | The contain has failed | containFailed | you | 2 | 3.02 | -11.7 | -26.2 | -23.4 | -20.3 | -20.4 | 250 | 362 | 296 | `gate.leans` 2.4 + 4.4 | [png](night/contain.failed.png) |
| `sting.ending` | It is over | ended | you | 3 | 2.72 | -12.7 | -27.6 | -23.2 | -20.0 | -20.4 | 250 | 293 | 291 | `field.doves` 2.9 + 4.1 | [png](night/sting.ending.png) |
| `gate.clack` | A gate, through it | keeperGate | at your hand | 4 | 1.32 | -12.4 | -34.2 | -28.1 | -26.1 | -29.0 | 63 | 289 | 241 | `gate.claws` 2.1 + 8.8 | [png](night/gate.clack.png) |
| `hatch.handle:0` | The handle comes up out of its lid | wheel (one grain; the engine lets one in each ROOM_SOUND.handle.everySeconds) | at your hand | 4 | 1.25 | -10.1 | -27.7 | -24.9 | -21.7 | -29.8 | 125 | 116 | 15 | `lift.lands` 3.1 + 2.8 | [png](night/hatch.handle_0.png) |
| `hatch.handle:1` | It is nearly round | wheel, share 1 | at your hand | 4 | 1.04 | -12.3 | -32.2 | -28.8 | -25.4 | -25.5 | 500 | 654 | 20 | `still.stops` 2.4 + 2.9 | [png](night/hatch.handle_1.png) |
| `door.plate` | The door takes your hand | doorPlate | at your hand | 4 | 1.22 | -11.0 | -27.2 | -24.6 | -20.8 | -26.5 | 125 | 191 | 5 | `animal.shoulders` 3.1 + 2.7 | [png](night/door.plate.png) |
| `hatch.ratchet` | The staff door is dogged home | opening (its wheel), a sling wound down (unaskedView.ts) | at your hand | 4 | 0.91 | -14.7 | -35.1 | -28.8 | -25.9 | -26.1 | 2000 | 1799 | 0 | `animal.step:scatter` 6.2 + 3.8 | [png](night/hatch.ratchet.png) |
| `hatch.ajar` | It is open a crack | hatchAjar | at your hand | 3 | 1.35 | -14.2 | -34.7 | -29.0 | -23.8 | -25.9 | 16000 | 3006 | 15 | `member.rifle` 7.6 + 4.0 | [png](night/hatch.ajar.png) |
| `hatch.open` | It is open: a way down | hatchDown, hatchUp (before the ladder) | at your hand | 3 | 2.36 | -7.8 | -23.9 | -19.7 | -15.1 | -27.2 | 125 | 133 | 987 | `town.door` 4.0 + 6.4 | [png](night/hatch.open.png) |
| `ladder.climb` | Climbing | hatchDown, hatchUp (after the lid, ROOM_SOUND.open.clangAt) | you | 5 | 2.60 | -12.8 | -34.2 | -30.9 | -28.1 | -28.2 | 500 | 700 | 431 | `member.die` 3.4 + 11.6 | [png](night/ladder.climb.png) |
| `room.hum` | Inside, with power | the scene: below.inRoom (held; this row is six seconds of it) | the room | 5 | 6.55 | -16.9 | -23.5 | -23.0 | -22.4 | -33.2 | 63 | 80 | 621 | `hall.warm` 2.8 + 0.5 | [png](night/room.hum.png) |
| `jeep.bell` | A jeep stands there with its door open and its key in it | every 2.6 s within 55 m of one nobody has started | 55 m | 3 | 1.65 | -12.6 | -26.7 | -22.3 | -20.4 | -20.4 | 1000 | 1172 | 0 | `still.telescope` 1.2 + 5.0 | [png](night/jeep.bell.png) |
| `jeep.door` | In, or out | jeep in, out | at your side | 4 | 1.13 | -6.4 | -26.0 | -23.6 | -20.0 | -25.2 | 125 | 168 | 55 | `hatch.handle:0` 3.5 + 4.1 | [png](night/jeep.door.png) |
| `jeep.fits` | What it wanted is in it | jeep fits | at your hands | 3 | 2.00 | -3.1 | -23.4 | -20.1 | -15.5 | -16.9 | 250 | 245 | 827 | `animal.charge:triceratops` 2.8 + 7.0 | [png](night/jeep.fits.png) |
| `gate.under` | He is in the gate: steel under him, a roof of it over him | gateUnder, once as he goes out | at you | 3 | 1.73 | -5.5 | -18.0 | -16.6 | -14.2 | -20.9 | 63 | 108 | 15 | `gate.claws` 2.5 + 6.1 | [png](night/gate.under.png) |
| `town.shutter` | There are people down there | townWindow, the first five | the town past its gate | 3 | 1.90 | -7.5 | -24.6 | -20.2 | -16.8 | -19.7 | 250 | 223 | 541 | `hall.damper` 2.4 + 6.6 | [png](night/town.shutter.png) |
| `town.door` | Somebody opens to you | townDoor, where nobody is left | the town past its gate | 3 | 1.90 | -10.1 | -25.7 | -23.3 | -18.5 | -29.3 | 125 | 116 | 967 | `hatch.open` 4.0 + 6.4 | [png](night/town.door.png) |
| `gate.scrapes` | They are still there | now and then, once the first dark is over | 44 m down the way | 3 | 3.25 | -14.3 | -34.8 | -29.0 | -25.6 | -25.8 | 2000 | 1724 | 205 | `behind.rain` 3.9 + 5.8 | [png](night/gate.scrapes.png) |
| `gate.leans` | It is still there | now and then, once the first dark is over | 44 m down the way | 3 | 2.92 | -11.5 | -30.4 | -27.1 | -23.7 | -24.8 | 500 | 315 | 536 | `far.call` 2.2 + 2.3 | [png](night/gate.leans.png) |
| `find.tune` | Somebody left it playing | every 4.1 s till he comes to it | 62 m | 4 | 4.38 | -11.8 | -26.5 | -22.9 | -18.5 | -18.5 | 500 | 639 | 1032 | `way.speaker` 1.0 + 3.9 | [png](night/find.tune.png) |
| `find.dies` | And now it stops | once, as he comes | at it | 3 | 6.61 | -12.7 | -27.3 | -24.5 | -20.1 | -20.1 | 500 | 572 | 276 | `still.record` 1.7 + 3.2 | [png](night/find.dies.png) |
| `find.flare` | Somebody was here a moment ago | every 1.1 s | 34 m | 5 | 2.08 | -10.6 | -28.8 | -21.3 | -19.7 | -20.5 | 4000 | 3789 | 210 | `wire.spits` 3.8 + 2.5 | [png](night/find.flare.png) |
| `find.lets` | It has come loose | once, as he comes | near it | 4 | 1.28 | -14.9 | -36.0 | -29.8 | -26.8 | -27.0 | 2000 | 1431 | 30 | `pack.flee` 4.6 + 1.5 | [png](night/find.lets.png) |
| `still.bicycle` | Somebody was here a minute ago | every 1.5 s, till he comes to it | 26 m | 3 | 1.90 | -23.6 | -41.1 | -34.5 | -33.3 | -33.8 | 4000 | 3375 | 5 | `pack.chitter@20m` 2.8 + 8.0 | [png](night/still.bicycle.png) |
| `still.kettle` | Somebody was here a minute ago | every 2.2 s, till he comes to it | 38 m | 3 | 2.90 | -21.1 | -32.8 | -27.1 | -26.3 | -26.4 | 2000 | 1841 | 281 | `train.bell` 3.0 + 5.6 | [png](night/still.kettle.png) |
| `still.swing` | Somebody was here a minute ago | every 2.7 s, till he comes to it | 40 m | 3 | 2.84 | -28.8 | -45.7 | -41.1 | -37.8 | -37.9 | 500 | 430 | 170 | `field.cart` 2.3 + 8.5 | [png](night/still.swing.png) |
| `still.telephone` | Somebody was here a minute ago | every 2 s, till he comes to it | 30 m | 3 | 2.90 | -22.6 | -32.9 | -29.2 | -28.6 | -28.6 | 500 | 430 | 45 | `hall.bell` 4.2 + 4.8 | [png](night/still.telephone.png) |
| `still.raincoat` | Somebody was here a minute ago | every 1.9 s, till he comes to it | 16 m | 3 | 0.80 | -28.0 | -45.4 | -42.9 | -41.7 | -41.8 | 1000 | 900 | 5 | `animal.slur:velociraptor` 2.2 + 6.6 | [png](night/still.raincoat.png) |
| `still.telescope` | Somebody was here a minute ago | every 7.5 s, till he comes to it | 24 m | 3 | 1.83 | -27.2 | -45.7 | -40.5 | -38.2 | -38.2 | 1000 | 1149 | 291 | `jeep.bell` 1.2 + 5.0 | [png](night/still.telescope.png) |
| `still.easel` | Somebody was here a minute ago | every 0.9 s, till he comes to it | 18 m | 3 | 1.17 | -22.7 | -43.4 | -38.6 | -35.5 | -35.7 | 1000 | 920 | 5 | `field.latch` 2.8 + 3.7 | [png](night/still.easel.png) |
| `still.gramophone` | Somebody was here a minute ago | every 1.35 s, till he comes to it | 34 m | 3 | 1.61 | -21.2 | -43.5 | -36.8 | -33.1 | -33.6 | 2000 | 2892 | 175 | `jeep.cools` 4.9 + 3.5 | [png](night/still.gramophone.png) |
| `still.tap` | Somebody was here a minute ago | every 1.1 s, till he comes to it | 28 m | 3 | 1.89 | -24.4 | -41.6 | -35.8 | -33.9 | -34.2 | 1000 | 1063 | 205 | `train.rush` 2.0 + 2.2 | [png](night/still.tap.png) |
| `still.kite` | Somebody was here a minute ago | every 2.6 s, till he comes to it | 44 m | 3 | 2.90 | -19.2 | -31.0 | -28.3 | -27.2 | -29.9 | 125 | 276 | 50 | `field.hives` 2.9 + 2.0 | [png](night/still.kite.png) |
| `still.stops` | And now it stops | once, as he comes to it | at it | 3 | 0.90 | -26.6 | -47.2 | -43.7 | -41.0 | -41.2 | 500 | 600 | 5 | `hatch.handle:1` 2.4 + 2.9 | [png](night/still.stops.png) |
| `still.record` | It plays its record, for him | once he has wound it, half a minute | far over the wet land | 3 | 4.90 | -15.2 | -29.3 | -26.5 | -24.5 | -24.6 | 500 | 600 | 326 | `still.again` 1.2 + 1.2 | [png](night/still.record.png) |
| `still.again` | And goes on | every other phrase of it | far over the wet land | 3 | 4.90 | -15.5 | -28.9 | -26.2 | -24.9 | -25.0 | 500 | 543 | 311 | `still.record` 1.2 + 1.2 | [png](night/still.again.png) |
| `field.hives` | Hives, and they are at home | every 2.6 s | 16 m | 2 | 2.90 | -25.4 | -37.6 | -34.7 | -33.8 | -34.8 | 250 | 354 | 135 | `still.kite` 2.9 + 2.0 | [png](night/field.hives.png) |
| `field.coat` | Something hangs there and moves | every 2.3 s | 24 m | 3 | 1.80 | -23.1 | -42.8 | -38.1 | -33.8 | -34.0 | 1000 | 962 | 251 | `trolley.aside` 1.6 + 5.9 | [png](night/field.coat.png) |
| `field.washing` | Somebody lived here | every 1.7 s | 46 m | 3 | 1.89 | -15.8 | -35.8 | -31.4 | -27.9 | -28.2 | 1000 | 1121 | 516 | `train.rush` 2.0 + 5.9 | [png](night/field.washing.png) |
| `field.trough` | Water runs somewhere | every 1.9 s | 34 m | 2 | 2.73 | -29.0 | -45.4 | -41.1 | -39.4 | -39.5 | 1000 | 854 | 241 | `pack.cry` 1.7 + 5.2 | [png](night/field.trough.png) |
| `field.skiff` | Rain on something hollow | every 1.3 s | 26 m | 2 | 1.90 | -32.6 | -48.7 | -45.1 | -43.8 | -44.7 | 250 | 290 | 226 | `shutter.gives` 2.9 + 4.8 | [png](night/field.skiff.png) |
| `field.latch` | A gate, somewhere before me | every 5.3 s | 42 m | 3 | 0.85 | -22.4 | -42.4 | -38.0 | -35.4 | -35.5 | 2000 | 1198 | 40 | `still.easel` 2.8 + 3.7 | [png](night/field.latch.png) |
| `field.balloon` | A visitor was here | every 3.7 s | 20 m | 3 | 1.90 | -35.9 | -53.8 | -48.9 | -46.5 | -46.6 | 2000 | 1125 | 45 | `pack.wound@60m` 3.6 + 6.7 | [png](night/field.balloon.png) |
| `field.vane` | Something high up turns | every 4.3 s | 52 m | 3 | 2.89 | -34.2 | -49.4 | -45.9 | -42.6 | -42.6 | 1000 | 761 | 195 | `hall.bell` 1.6 + 9.6 | [png](night/field.vane.png) |
| `field.sheet` | Something large and covered | every 2.9 s | 30 m | 2 | 1.89 | -24.5 | -40.2 | -35.8 | -34.1 | -34.6 | 500 | 570 | 231 | `cable.rain` 1.2 + 5.3 | [png](night/field.sheet.png) |
| `field.wire` | The old wire | every 3.1 s | 44 m | 3 | 3.89 | -23.5 | -35.5 | -32.8 | -30.9 | -33.5 | 250 | 223 | 411 | `hall.dims` 4.4 + 2.0 | [png](night/field.wire.png) |
| `field.doves` | They are at home | every 4.9 s | 22 m | 3 | 1.90 | -20.1 | -33.1 | -30.4 | -27.0 | -27.1 | 500 | 365 | 431 | `sting.ending` 2.9 + 4.1 | [png](night/field.doves.png) |
| `field.umbrella` | Something rolls in the grass | every 2.7 s | 26 m | 3 | 0.90 | -24.2 | -38.7 | -32.7 | -31.2 | -31.6 | 2000 | 2412 | 215 | `field.whirls` 2.0 + 4.7 | [png](night/field.umbrella.png) |
| `field.cart` | A wheel, and nobody | every 4.6 s | 34 m | 2 | 2.89 | -34.1 | -49.1 | -45.3 | -41.7 | -41.9 | 250 | 356 | 175 | `contain.failed` 2.8 + 7.3 | [png](night/field.cart.png) |
| `field.whirls` | A child was here | every 1.4 s | 24 m | 3 | 0.90 | -23.5 | -38.5 | -32.4 | -30.9 | -31.5 | 4000 | 3157 | 5 | `field.umbrella` 2.0 + 4.7 | [png](night/field.whirls.png) |
| `field.cage` | Something small is open | every 3.3 s | 32 m | 3 | 1.90 | -30.8 | -47.5 | -41.9 | -39.7 | -39.8 | 2000 | 1900 | 60 | `radio.rollCall:0` 2.3 + 7.8 | [png](night/field.cage.png) |
| `field.irons` | A saddle, and nobody in it | every 3.7 s | 38 m | 4 | 0.85 | -27.8 | -45.8 | -40.3 | -38.0 | -38.4 | 4000 | 2584 | 5 | `pack.flee` 2.5 + 4.7 | [png](night/field.irons.png) |
| `field.gives` | It lets me through | once, as he walks at it | 40 m | 3 | 0.90 | -26.7 | -44.3 | -41.3 | -38.8 | -38.9 | 500 | 874 | 5 | `lamp.falls` 5.6 + 2.5 | [png](night/field.gives.png) |
| `field.falls` | And it has fallen to behind me | once, after him | 40 m | 3 | 0.90 | -20.3 | -38.6 | -35.0 | -32.0 | -32.4 | 2000 | 714 | 45 | `trolley.takes` 3.4 + 4.3 | [png](night/field.falls.png) |
| `hall.warm` | A warm room with many small lamps in it | the hatchery's hall, by itself | in it | 2 | 4.70 | -13.5 | -22.0 | -21.7 | -20.6 | -42.3 | 63 | 65 | 621 | `room.hum` 2.8 + 0.5 | [png](night/hall.warm.png) |
| `hall.grain` | Something still trickles in the pipes | the stables' hall, by itself | in it | 2 | 4.53 | -14.9 | -33.4 | -30.4 | -28.0 | -30.0 | 125 | 281 | 100 | `job:2` 4.2 + 2.8 | [png](night/hall.grain.png) |
| `hall.wind` | There is a hole to the sky somewhere | the high land's hall until the damper is shut | in it | 2 | 5.23 | -11.5 | -24.5 | -22.3 | -19.1 | -31.2 | 125 | 108 | 1513 | `mast.drone` 2.4 + 4.7 | [png](night/hall.wind.png) |
| `hall.cold` | It is kept cold in here | the range's hall, by itself | in it | 2 | 4.88 | -18.5 | -27.4 | -26.3 | -25.2 | -34.7 | 63 | 87 | 571 | `room.hum` 3.2 + 0.6 | [png](night/hall.cold.png) |
| `hall.sea` | There is a drop behind those bars | the cliffs' hall, by itself | in it | 2 | 6.08 | -15.3 | -32.6 | -26.9 | -22.6 | -24.6 | 500 | 880 | 2185 | `job:3` 5.7 + 3.1 | [png](night/hall.sea.png) |
| `hall.give` | It gives | a hall's lever as it is taken | at his hand | 2 | 1.22 | -17.9 | -37.8 | -32.2 | -30.3 | -30.5 | 500 | 602 | 50 | `jeep.fogs` 4.2 + 3.4 | [png](night/hall.give.png) |
| `hall.cord` | The lamp comes on | the cord pulled | at his hand | 3 | 2.25 | -12.7 | -29.4 | -26.1 | -23.2 | -25.4 | 250 | 229 | 5 | `hall.beam` 2.5 + 5.2 | [png](night/hall.cord.png) |
| `hall.feed` | It goes to every pen at once | the feed's lever thrown | at his hand | 4 | 7.59 | -9.2 | -22.5 | -18.1 | -17.0 | -18.6 | 125 | 677 | 356 | `way.gust` 4.2 + 1.7 | [png](night/hall.feed.png) |
| `hall.damper` | That was the wind | the damper shut | at his hand | 4 | 2.06 | -4.8 | -22.4 | -18.6 | -14.8 | -20.0 | 125 | 203 | 621 | `town.shutter` 2.4 + 6.6 | [png](night/hall.damper.png) |
| `hall.hoist` | All of it goes up | the hoist | at his hand | 4 | 9.56 | -13.2 | -23.7 | -22.6 | -21.2 | -26.9 | 63 | 96 | 576 | `hall.cold` 3.2 + 1.6 | [png](night/hall.hoist.png) |
| `hall.beam` | Now it is lit out there | the lamp turned | at his hand | 3 | 2.28 | -10.7 | -28.0 | -24.5 | -22.1 | -22.2 | 1000 | 365 | 551 | `shutter.bursts` 4.3 + 2.6 | [png](night/hall.beam.png) |
| `felt.tread` | Something that size is walking | once in an area with a tyrannosaurus | 15 m off, the way it is | 5 | 1.72 | -1.2 | -15.0 | -15.0 | -10.9 | -35.9 | 63 | 61 | 10 | `step.bump.locked` 0.6 + 8.4 | [png](night/felt.tread.png) |
| `felt.breath` | It is right there | once in an area with a tyrannosaurus, in the hush | 13 m off, the way it is | 5 | 4.81 | -6.6 | -23.5 | -20.6 | -16.1 | -17.9 | 250 | 285 | 1964 | `job:3` 2.7 + 5.5 | [png](night/felt.breath.png) |
| `animal.shoulders` | It did not even look | shouldered | against him | 5 | 1.71 | -4.1 | -20.9 | -19.3 | -13.6 | -17.7 | 125 | 211 | 5 | `door.plate` 3.1 + 2.7 | [png](night/animal.shoulders.png) |
| `hall.bolts` | Not that way again | the door he came by, its current gone with the wires | the hall | 4 | 2.20 | -0.8 | -16.1 | -12.3 | -10.3 | -20.4 | 125 | 138 | 296 | `cable.hum` 2.5 + 8.2 | [png](night/hall.bolts.png) |
| `hall.dims` | The light hangs on the same wires | the cliffs, as he begins to pull | the hall | 4 | 4.73 | -9.3 | -20.5 | -19.1 | -16.5 | -25.8 | 63 | 92 | 476 | `hall.cold` 2.3 + 2.6 | [png](night/hall.dims.png) |
| `hall.lit` | And gives it back | the cliffs, once the wires are out | the hall | 3 | 2.76 | -5.4 | -22.0 | -19.2 | -17.3 | -18.9 | 250 | 239 | 5 | `job:letGo` 3.1 + 4.4 | [png](night/hall.lit.png) |
| `behind.tooth` | Something is being weighed | the stables' terminal, as he pulls (R418) | beside him | 4 | 0.86 | -8.9 | -34.7 | -30.9 | -28.1 | -28.2 | 500 | 873 | 5 | `cable.rung` 1.9 + 5.6 | [png](night/behind.tooth.png) |
| `behind.bears` | It stands on the plate behind him | the stables' terminal, as he begins to pull | the far end of the hall | 4 | 2.65 | -7.6 | -23.4 | -22.2 | -17.2 | -23.7 | 63 | 119 | 5 | `animal.fall:triceratops` 3.3 + 3.5 | [png](night/behind.bears.png) |
| `behind.off` | And has stepped off it | once, after he has looked round or the note holds | the far end of the hall | 4 | 1.95 | -5.8 | -24.3 | -21.3 | -17.7 | -24.7 | 63 | 91 | 341 | `train.rolls` 1.5 + 5.0 | [png](night/behind.off.png) |
| `behind.rain` | The sky is open up there | the high land's hall, until something stands over its shaft (R418) | the hall | 5 | 2.88 | -14.6 | -31.3 | -25.4 | -23.8 | -24.3 | 2000 | 2216 | 1549 | `animal.hiss:roused` 3.1 + 5.0 | [png](night/behind.rain.png) |
| `behind.drop` | And now it does not rain | something stands over the shaft | the hall | 4 | 1.14 | -4.8 | -24.7 | -22.1 | -17.9 | -18.0 | 1000 | 710 | 25 | `animal.call:velociraptor` 3.1 + 5.9 | [png](night/behind.drop.png) |
| `behind.leans` | Something leans on the tree | the old woods' terminal, as he pulls | the hall | 4 | 2.88 | -2.4 | -20.7 | -16.1 | -12.8 | -14.3 | 250 | 514 | 862 | `animal.growl:velociraptor@9m-ahead-left` 6.3 + 3.2 | [png](night/behind.leans.png) |
| `behind.stamps` | It is the end of the shift | the town road's terminal, as he pulls, once for each who lives | the hall | 3 | 1.41 | -2.7 | -22.2 | -18.1 | -14.2 | -15.4 | 2000 | 631 | 55 | `field.latch` 5.6 + 2.9 | [png](night/behind.stamps.png) |
| `lid.trot` | Something small is coming | from under a lid (R418), each step of it | to some 15 m | 4 | 0.89 | -12.6 | -33.9 | -31.0 | -28.4 | -33.1 | 125 | 195 | 5 | `bottle.down` 3.3 + 5.3 | [png](night/lid.trot.png) |
| `lid.sniffs` | Its nose is in the gap | from under a lid | at his face | 4 | 1.65 | -12.6 | -32.0 | -25.3 | -22.5 | -23.0 | 2000 | 2846 | 40 | `still.gramophone` 1.2 + 7.7 | [png](night/lid.sniffs.png) |
| `lid.sneezes` | It meant no harm | from under a lid | at his face | 3 | 0.89 | -5.4 | -26.1 | -18.3 | -17.3 | -18.0 | 4000 | 2632 | 120 | `jeep.grips` 4.3 + 3.3 | [png](night/lid.sneezes.png) |
| `lid.rolls` | Something comes, with no feet | from under a lid | to some 10 m | 4 | 5.89 | -10.8 | -29.2 | -24.9 | -22.6 | -24.0 | 2000 | 697 | 55 | `animal.growl:velociraptor@9m-ahead` 1.8 + 7.7 | [png](night/lid.rolls.png) |
| `lid.touches` | It has come to him | the ball at the lid | at his face | 3 | 0.90 | -7.7 | -26.1 | -23.2 | -20.5 | -22.1 | 250 | 248 | 5 | `bottle.butts` 3.5 + 1.8 | [png](night/lid.touches.png) |
| `over.answer` | They have heard it stop | the third terminal, once the wires are out | all over the island | 4 | 3.45 | -0.6 | -14.0 | -10.6 | -8.1 | -9.6 | 125 | 257 | 401 | `big.call:tyrannosaurus:20s` 1.4 + 5.0 | [png](night/over.answer.png) |
| `far.call` | They are all over there, and going | after the last terminal | all over the last area and the last road | 4 | 2.90 | -7.4 | -22.1 | -18.2 | -15.1 | -16.3 | 500 | 357 | 391 | `gate.leans` 2.2 + 2.3 | [png](night/far.call.png) |
| `over.roof` | And it is here | the last of the answers | right over him | 5 | 6.02 | 0.0 | -15.7 | -13.8 | -10.7 | -12.0 | 63 | 189 | 5 | `way.out@120m` 3.9 + 5.1 | [png](night/over.roof.png) |
| `hall.smoke` | It draws: that goes up everywhere | the flue opened | at his hand | 3 | 7.35 | -8.4 | -29.0 | -26.3 | -21.0 | -23.2 | 250 | 306 | 812 | `lift.wheel` 4.4 + 4.9 | [png](night/hall.smoke.png) |
| `hall.bell` | All of them heard that | the bell rung | at his hand | 4 | 3.85 | -13.2 | -26.8 | -22.7 | -20.0 | -20.0 | 1000 | 737 | 541 | `way.bells` 5.0 + 2.6 | [png](night/hall.bell.png) |
| `crank.torn` | The wind has it | the winch of the landing's sling let go of | at his hand | 4 | 1.40 | -6.2 | -24.4 | -23.2 | -17.6 | -28.1 | 125 | 151 | 5 | `cable.clunk` 3.6 + 1.6 | [png](night/crank.torn.png) |
| `hall.tap` | One of them is awake in there | every 6 s in the hatchery's hall | in it | 2 | 1.43 | -11.7 | -35.2 | -30.3 | -27.5 | -27.6 | 500 | 811 | 5 | `animal.call:velociraptor` 2.3 + 6.2 | [png](night/hall.tap.png) |
| `hall.peep` | Something very young wants something | every 5.5 s until its lamp burns | 60 m, down the tunnels | 4 | 1.89 | -11.0 | -25.1 | -17.9 | -15.8 | -16.0 | 2000 | 2174 | 25 | `pack.chitter@20m` 1.7 + 5.8 | [png](night/hall.peep.png) |
| `bottle.taken` | Glass, and it has heard that | a feeding bottle off its shelf in the hatchery's hall | at his hand | 3 | 0.90 | -17.3 | -33.2 | -26.7 | -24.4 | -24.6 | 2000 | 2494 | 105 | `pack.flee` 0.9 + 4.5 | [png](night/bottle.taken.png) |
| `bottle.down` | He has his hand free again | the bottle put down | at his feet | 2 | 0.90 | -10.2 | -32.4 | -29.0 | -26.2 | -27.7 | 250 | 338 | 5 | `lid.touches` 3.7 + 3.3 | [png](night/bottle.down.png) |
| `bottle.sucks` | It was that hungry | every 0.9 s while it drinks | at his hand | 4 | 0.89 | -16.0 | -30.8 | -28.7 | -27.2 | -30.3 | 250 | 231 | 125 | `train.chain` 4.2 + 6.9 | [png](night/bottle.sucks.png) |
| `bottle.butts` | It wants it to come faster | every 1.9 s while it drinks | against his hand | 3 | 0.90 | -11.8 | -30.8 | -28.3 | -25.5 | -33.7 | 125 | 162 | 5 | `lid.touches` 3.5 + 1.8 | [png](night/bottle.butts.png) |
| `bottle.empty` | That was all of it | the bottle drunk empty | at his hand | 3 | 1.80 | -17.9 | -34.5 | -29.0 | -26.8 | -27.1 | 500 | 912 | 215 | `field.gives` 3.3 + 5.6 | [png](night/bottle.empty.png) |
| `wire.hum` | It is on, and has been for years | a hall, till its wires are out | the hall | 3 | 2.89 | -20.5 | -28.9 | -27.5 | -26.5 | -37.5 | 125 | 105 | 386 | `hall.cold` 1.8 + 3.4 | [png](night/wire.hum.png) |
| `wire.bell` | It rang, and somebody had enough of it | every 7 s, till its wires are out | the hall | 2 | 0.90 | -21.5 | -33.4 | -29.6 | -28.4 | -28.5 | 1000 | 1260 | 10 | `jeep.bell` 0.9 + 6.7 | [png](night/wire.bell.png) |
| `wire.in` | My arm is in behind it | E at a terminal | at his hand | 3 | 0.90 | -17.4 | -32.1 | -26.4 | -24.8 | -25.3 | 2000 | 1999 | 135 | `trolley.aside` 4.7 + 2.4 | [png](night/wire.in.png) |
| `wire.feels` | There is something ribbed back there | feeling about | at his hand | 3 | 0.90 | -20.7 | -36.4 | -29.9 | -28.1 | -28.6 | 2000 | 2384 | 100 | `wire.slides` 0.9 + 2.0 | [png](night/wire.feels.png) |
| `wire.gives` | It gives a little | the first and second pull | at his hand | 4 | 0.89 | -9.3 | -25.6 | -21.8 | -20.0 | -20.3 | 1000 | 871 | 60 | `trolley.aside` 2.8 + 2.3 | [png](night/wire.gives.png) |
| `wire.stings` | It bit me | the first pull with the rain behind it | at his hand | 4 | 0.90 | -4.3 | -24.2 | -19.3 | -17.5 | -19.4 | 250 | 362 | 5 | `train.ready` 3.9 + 2.6 | [png](night/wire.stings.png) |
| `wire.spits` | It is wet back there | every 3 s until the damper is shut | down the tunnels, 90 m | 3 | 1.79 | -16.4 | -33.0 | -25.5 | -24.2 | -26.4 | 16000 | 6814 | 5 | `find.flare` 3.8 + 2.5 | [png](night/wire.spits.png) |
| `wire.slides` | I have let go of it | he lets go | at his hand | 2 | 0.90 | -16.4 | -32.1 | -26.0 | -23.9 | -24.4 | 2000 | 2209 | 55 | `wire.feels` 0.9 + 2.0 | [png](night/wire.slides.png) |
| `wire.out` | It is out, and the thing is dead | the third pull | at his hand | 5 | 1.53 | -5.8 | -23.2 | -16.9 | -14.6 | -16.5 | 125 | 485 | 276 | `trolley.rolls` 4.4 + 2.5 | [png](night/wire.out.png) |
| `wire.relay` | Something has let go, in the wall | after the wires | the hall | 4 | 0.90 | -6.1 | -23.9 | -22.3 | -18.8 | -27.7 | 125 | 140 | 35 | `member.boot` 2.1 + 4.6 | [png](night/wire.relay.png) |
| `wire.slat` | One less on the gate | after the relay | beside him | 4 | 0.90 | -12.4 | -28.2 | -25.2 | -22.9 | -22.9 | 500 | 684 | 130 | `way.tap` 1.0 + 7.2 | [png](night/wire.slat.png) |
| `mast.drone` | That thing over the pens again | above ground, till its wires are out | 42 m from a mast | 2 | 4.88 | -20.3 | -29.2 | -27.6 | -25.8 | -33.0 | 125 | 129 | 767 | `hall.dims` 1.9 + 3.1 | [png](night/mast.drone.png) |
| `mast.barks` | They heard that | each pull | overhead; the pens over it | 5 | 0.90 | -7.4 | -19.3 | -16.9 | -15.8 | -18.1 | 125 | 273 | 10 | `relay.already` 3.3 + 4.2 | [png](night/mast.barks.png) |
| `mast.dies` | And now they hear nothing | the third pull | overhead; the pens over it | 5 | 2.83 | -8.3 | -20.8 | -18.7 | -15.8 | -21.8 | 63 | 117 | 30 | `lift.hangs` 1.1 + 2.5 | [png](night/mast.dies.png) |
| `hall.hooks` | They hang from something | every 7 s in the range's hall | in it | 2 | 1.74 | -15.7 | -33.0 | -28.1 | -25.5 | -25.6 | 500 | 639 | 185 | `cable.creak` 2.0 + 5.6 | [png](night/hall.hooks.png) |
| `hall.wing` | Something large folds itself again | every 8 s in the cliffs' hall | in it | 2 | 1.44 | -13.9 | -33.4 | -27.0 | -24.6 | -24.9 | 1000 | 1204 | 85 | `trolley.aside` 1.8 + 5.3 | [png](night/hall.wing.png) |
| `over.herd` | A crowd of big ones over him | the horns over the stables, and going over a tunnel | overhead | 4 | 3.35 | -4.6 | -18.8 | -17.1 | -14.7 | -34.4 | 63 | 83 | 366 | `shutter.blow` 4.2 + 8.5 | [png](night/over.herd.png) |
| `over.mother` | One big one, up and down, and calling | the horns over the hatchery, its young one cold | overhead | 4 | 4.14 | -3.6 | -19.2 | -17.7 | -14.2 | -19.8 | 63 | 93 | 10 | `stun:triceratops@8m` 4.2 + 8.0 | [png](night/over.mother.png) |
| `over.looks` | It has come and stands there, and breathes | the horns over the high land | overhead | 4 | 5.57 | -4.1 | -23.9 | -22.5 | -16.4 | -27.5 | 63 | 79 | 1308 | `stun:triceratops@25m` 4.8 + 10.1 | [png](night/over.looks.png) |
| `over.pack` | They are all over the roof | the horns over the range, and going over a tunnel | overhead | 4 | 2.84 | -7.4 | -23.4 | -20.7 | -17.8 | -21.1 | 125 | 207 | 521 | `way.hoist` 3.3 + 8.5 | [png](night/over.pack.png) |
| `over.wings` | And something lands | the horns over the cliffs, and going over a tunnel | overhead | 4 | 2.17 | -7.8 | -27.8 | -25.6 | -20.6 | -30.3 | 125 | 125 | 922 | `hatch.open` 3.2 + 8.7 | [png](night/over.wings.png) |
| `way.paces` | It walks when he walks | a step for a step of his, once on the landing | overhead | 4 | 1.26 | -4.9 | -20.4 | -19.9 | -15.7 | -34.0 | 63 | 77 | 5 | `lift.lands` 2.5 + 2.1 | [png](night/way.paces.png) |
| `way.hoist` | The barn is at work, by itself | every 9 s at the stables | from its gate on | 2 | 2.90 | -14.1 | -30.1 | -26.7 | -24.6 | -28.4 | 250 | 204 | 205 | `job:letGo` 4.6 + 3.9 | [png](night/way.hoist.png) |
| `way.brood` | There are small ones in there, and somebody with them | every 9 s at the hatchery | from its gate on | 2 | 3.54 | -13.7 | -30.8 | -24.8 | -23.1 | -23.3 | 2000 | 1542 | 115 | `way.bells` 5.4 + 2.9 | [png](night/way.brood.png) |
| `way.bells` | The nets, over there | every 9 s at the cliffs | from its gate on | 2 | 3.55 | -13.5 | -28.9 | -23.9 | -20.6 | -20.7 | 1000 | 1284 | 170 | `hall.bell` 5.0 + 2.6 | [png](night/way.bells.png) |
| `way.claw` | It is on the boards over him | each step of a hunter over the way under the barn | close over him | 3 | 0.89 | -8.3 | -27.2 | -24.2 | -21.3 | -27.9 | 125 | 178 | 5 | `door.plate` 4.4 + 3.1 | [png](night/way.claw.png) |
| `way.gust` | Now nothing hears him | every 12.5 s along the nets | all of the way | 2 | 5.87 | -12.1 | -26.2 | -21.8 | -20.2 | -20.5 | 1000 | 941 | 887 | `hall.feed` 4.2 + 1.7 | [png](night/way.gust.png) |
| `way.scream` | He has woken one | one that hung over the planks lets go | all of the way | 5 | 1.87 | -3.8 | -19.4 | -12.6 | -10.8 | -11.8 | 1000 | 2016 | 55 | `still.tap` 5.5 + 2.2 | [png](night/way.scream.png) |
| `way.beats` | It goes past him | and beats along the way | close by | 4 | 1.85 | -11.1 | -29.1 | -25.6 | -23.1 | -24.1 | 500 | 331 | 35 | `shutter.gives` 3.0 + 6.1 | [png](night/way.beats.png) |
| `way.treads` | She is over him | two heaps of small ones up at once | over him | 5 | 1.77 | -2.3 | -17.9 | -16.6 | -12.5 | -17.7 | 63 | 117 | 10 | `trolley.strikes` 4.6 + 1.2 | [png](night/way.treads.png) |
| `way.straw` | He goes on his knees | each of his steps in the nest | at him | 1 | 0.90 | -21.5 | -38.0 | -30.3 | -28.5 | -29.4 | 4000 | 3891 | 75 | `map.up` 1.3 + 2.5 | [png](night/way.straw.png) |
| `way.scurry` | Small feet, in there, beside him | every 1.2 s for a while, once at the hatchery | in the duct | 3 | 1.85 | -14.6 | -33.7 | -27.9 | -26.5 | -26.7 | 2000 | 1555 | 110 | `still.telescope` 2.0 + 5.9 | [png](night/way.scurry.png) |
| `way.knock` | Somebody knocks | three times, once a night | 24 m ahead, then behind | 4 | 1.95 | -6.1 | -23.2 | -19.1 | -18.0 | -18.0 | 500 | 738 | 5 | `jeep.bell` 3.8 + 5.4 | [png](night/way.knock.png) |
| `way.tap` | And who was that | he has knocked, and none of his men is left to answer | at the pipe | 3 | 1.30 | -15.8 | -31.9 | -28.5 | -24.5 | -24.5 | 500 | 646 | 5 | `wire.slat` 1.0 + 7.2 | [png](night/way.tap.png) |
| `way.steam` | A pipe has gone | once a night, before him | across the walk | 5 | 3.60 | -9.5 | -23.4 | -16.5 | -15.1 | -17.3 | 16000 | 7563 | 45 | `still.kettle` 8.6 + 6.4 | [png](night/way.steam.png) |
| `way.speaker` | The park says good night, and somebody breathes | once a night | on the wall | 4 | 6.41 | -11.8 | -25.3 | -20.8 | -16.5 | -16.5 | 500 | 626 | 682 | `find.tune` 1.0 + 3.9 | [png](night/way.speaker.png) |
| `dinner.squeaks` | It is heavy, and it is old | every metre and a bit he pushes it | at your hands; 18 m, to an animal over it | 3 | 1.70 | -21.5 | -37.4 | -33.4 | -31.0 | -34.5 | 125 | 225 | 180 | `gate.hit` 2.7 + 4.6 | [png](night/dinner.squeaks.png) |
| `dinner.eats` | She has come home, and to nothing else | every three seconds and a half, for a minute and a half | through the ground, and beside her | 5 | 2.89 | -9.2 | -26.6 | -24.3 | -20.9 | -24.3 | 125 | 175 | 0 | `relay.breaker` 2.3 + 8.1 | [png](night/dinner.eats.png) |
| `trolley.rolls` | He goes fast, and all the tunnel says so | every half second it rolls, by its pace | under his boots; 52 m, to an animal over it | 2 | 0.90 | -13.9 | -26.0 | -23.2 | -21.5 | -22.7 | 125 | 317 | 5 | `wire.out` 4.4 + 2.5 | [png](night/trolley.rolls.png) |
| `trolley.joint` | How fast | every six metres | under his boots | 4 | 0.90 | -8.0 | -25.8 | -21.3 | -20.5 | -27.3 | 125 | 172 | 5 | `crank.torn` 2.7 + 5.1 | [png](night/trolley.joint.png) |
| `trolley.takes` | It is in his hands | E at its bar | at your hand | 4 | 0.90 | -18.0 | -36.0 | -33.1 | -30.4 | -30.6 | 500 | 545 | 20 | `field.falls` 3.4 + 4.3 | [png](night/trolley.takes.png) |
| `trolley.swings` | And back the other way | E at its other end | at your hand | 4 | 1.83 | -13.3 | -34.2 | -29.9 | -25.5 | -25.6 | 500 | 502 | 722 | `cable.mast` 2.7 + 10.4 | [png](night/trolley.swings.png) |
| `trolley.shrieks` | It does not stop at once, and something heard that | braked, and in the corner | 60 m, to an animal | 2 | 0.90 | -15.1 | -30.9 | -23.4 | -21.5 | -23.3 | 8000 | 5433 | 130 | `way.straw` 2.6 + 4.8 | [png](night/trolley.shrieks.png) |
| `trolley.bangs` | Everything over him knows where he is | run against its stop | 80 m, to an animal | 1 | 1.58 | -0.3 | -17.4 | -14.5 | -10.3 | -14.0 | 125 | 189 | 5 | `jeep.struck` 4.4 + 1.5 | [png](night/trolley.bangs.png) |
| `trolley.strikes` | Was that somebody | run into what lies on the rails | 80 m, to an animal | 1 | 1.55 | -2.4 | -18.6 | -15.5 | -11.9 | -16.3 | 63 | 256 | 0 | `way.treads` 4.6 + 1.2 | [png](night/trolley.strikes.png) |
| `trolley.aside` | Sacks | pushed off the rails | before you | 4 | 0.90 | -17.7 | -32.7 | -28.6 | -26.5 | -26.8 | 1000 | 946 | 115 | `wire.gives` 2.8 + 2.3 | [png](night/trolley.aside.png) |
| `way.cart` | Nobody pushed that | once a night | 14 m ahead | 3 | 3.86 | -10.3 | -24.9 | -21.0 | -19.2 | -19.7 | 1000 | 790 | 185 | `job:0` 3.8 + 4.8 | [png](night/way.cart.png) |
| `way.phone` | It rings for somebody | every 2.7 s till he answers it, once a night | 22 m | 4 | 2.67 | -7.6 | -23.0 | -17.5 | -15.9 | -16.1 | 1000 | 1563 | 15 | `way.bells` 2.9 + 5.9 | [png](night/way.phone.png) |
| `way.breath` | Somebody is on the line | he has lifted the telephone that rang, once a night | at his ear | 3 | 2.33 | -11.5 | -28.7 | -23.7 | -20.3 | -20.4 | 1000 | 1425 | 536 | `way.phone` 3.4 + 5.9 | [png](night/way.breath.png) |
| `shutter.falls` | Something has come down between me and the night | the cut | the room | 3 | 2.74 | -1.2 | -17.0 | -14.6 | -11.0 | -16.4 | 125 | 144 | 707 | `train.wind` 1.6 + 3.3 | [png](night/shutter.falls.png) |
| `shutter.blow` | It is out there, and it is large | TEARS.blows | the room | 1 | 2.84 | -0.9 | -13.4 | -11.7 | -9.0 | -15.4 | 63 | 106 | 0 | `mast.dies` 2.4 + 2.9 | [png](night/shutter.blow.png) |
| `shutter.screw` | It is coming apart | a screw lets go | the room | 4 | 1.60 | -9.9 | -26.1 | -19.5 | -15.6 | -16.1 | 2000 | 3320 | 5 | `pack.chitter:leap` 2.1 + 5.9 | [png](night/shutter.screw.png) |
| `shutter.finds` | It has found the seam | TEARS.finds | the room | 3 | 1.62 | -4.6 | -23.1 | -18.0 | -15.2 | -16.4 | 250 | 330 | 85 | `jeep.claws` 4.3 + 3.3 | [png](night/shutter.finds.png) |
| `shutter.bends` | It is prising it open | TEARS.bends | the room | 2 | 2.07 | -5.6 | -23.9 | -18.3 | -15.8 | -16.6 | 500 | 711 | 236 | `field.sheet` 4.7 + 3.2 | [png](night/shutter.bends.png) |
| `shutter.gives` | It gives | TEARS.gives | the room | 2 | 1.92 | -1.0 | -16.0 | -12.8 | -10.1 | -13.3 | 125 | 190 | 5 | `gate.hit` 1.8 + 5.1 | [png](night/shutter.gives.png) |
| `shutter.peels` | Steel will not hold it | TEARS.peels | the room | 1 | 3.90 | -2.7 | -16.4 | -12.8 | -10.2 | -11.7 | 125 | 529 | 25 | `hall.feed` 2.7 + 5.7 | [png](night/shutter.peels.png) |
| `shutter.bursts` | Go | TEARS.snout, shoulders, through | the room | 1 | 2.55 | -0.6 | -13.4 | -10.4 | -8.7 | -11.4 | 125 | 163 | 0 | `hall.beam` 4.3 + 2.6 | [png](night/shutter.bursts.png) |
| `mug.breaks` | They are going | the two run | the room | 4 | 0.90 | -2.1 | -21.9 | -16.9 | -12.8 | -14.2 | 4000 | 4544 | 5 | `jeep.glass` 2.1 + 6.6 | [png](night/mug.breaks.png) |
| `eat.takes` | He is dead | the man outside | 29 m | 1 | 1.60 | -7.1 | -24.5 | -19.8 | -16.3 | -19.2 | 63 | 290 | 5 | `member.rifle` 2.5 + 3.8 | [png](night/eat.takes.png) |
| `eat.shakes` | It has him | the man outside | 29 m | 3 | 0.89 | -7.4 | -25.6 | -23.1 | -20.5 | -25.6 | 125 | 183 | 140 | `trolley.bangs` 3.5 + 5.1 | [png](night/eat.shakes.png) |
| `eat.swallows` | There is nothing left of him | the man outside | 29 m | 3 | 1.85 | -5.7 | -20.4 | -16.5 | -13.1 | -25.0 | 125 | 130 | 261 | `train.rolls` 2.1 + 3.8 | [png](night/eat.swallows.png) |
| `lamp.falls` | His lamp | the man outside | 29 m | 4 | 1.62 | -8.9 | -27.2 | -23.0 | -19.2 | -19.9 | 250 | 489 | 0 | `jeep.claws` 3.2 + 4.4 | [png](night/lamp.falls.png) |
| `jeep.ticks` | It turns off at the fork | jeep signal | at your hand | 2 | 0.90 | -17.4 | -35.9 | -27.5 | -26.4 | -27.9 | 8000 | 4725 | 0 | `dart.pop` 4.6 + 3.9 | [png](night/jeep.ticks.png) |
| `jeep.dead` | It wants something | jeep dead | at your hand | 3 | 1.10 | -11.2 | -30.7 | -24.5 | -21.7 | -22.1 | 1000 | 1693 | 5 | `still.easel` 4.0 + 2.9 | [png](night/jeep.dead.png) |
| `jeep.starter` | It turns over, and everything near hears it | jeep turns | 45 m, to an animal | 3 | 2.23 | -8.1 | -27.7 | -23.8 | -22.5 | -23.7 | 500 | 348 | 55 | `hall.beam` 3.1 + 4.9 | [png](night/jeep.starter.png) |
| `jeep.coughs` | Nearly | jeep coughs | 45 m, to an animal | 3 | 1.54 | -7.8 | -22.3 | -21.1 | -18.4 | -25.1 | 125 | 126 | 5 | `jeep.struck` 2.4 + 4.0 | [png](night/jeep.coughs.png) |
| `jeep.catches` | It runs | jeep catches | 100 m, to an animal | 2 | 2.65 | -1.5 | -14.0 | -14.3 | -11.0 | -16.8 | 63 | 124 | 581 | `animal.roar:tyrannosaurus` 1.1 + 4.0 | [png](night/jeep.catches.png) |
| `jeep.idles` | It runs, and stands | every 1.4 s while it stands running | 100 m, to an animal | 5 | 2.52 | -7.8 | -20.5 | -21.5 | -18.5 | -25.5 | 63 | 103 | 606 | `cable.stops` 0.4 + 4.6 | [png](night/jeep.idles.png) |
| `jeep.rolls` | It goes slowly | every 1.1 s | 100 m, to an animal | 5 | 2.43 | -6.9 | -19.2 | -18.8 | -16.0 | -22.0 | 63 | 113 | 516 | `jeep.idles` 1.9 + 3.6 | [png](night/jeep.rolls.png) |
| `jeep.drives` | It goes | every 0.9 s | 100 m, to an animal | 5 | 2.33 | -6.0 | -17.8 | -16.2 | -13.7 | -17.9 | 63 | 136 | 361 | `jeep.rolls` 2.3 + 3.8 | [png](night/jeep.drives.png) |
| `jeep.bites` | It goes where I turn it | the wheel over at a pace | under him, on that side | 3 | 0.90 | -9.1 | -26.3 | -20.2 | -18.3 | -18.7 | 2000 | 1825 | 50 | `wire.slides` 1.4 + 2.7 | [png](night/jeep.bites.png) |
| `jeep.wipes` | He is alone with it | the night's fourth car, as its motor catches (R418) | at his hand | 5 | 1.85 | -17.5 | -35.5 | -30.2 | -28.2 | -28.5 | 1000 | 832 | 381 | `cable.rain` 2.3 + 6.0 | [png](night/jeep.wipes.png) |
| `jeep.verge` | It is off the road on this side | the first jeep drawing to the verge | under him, on that side | 3 | 1.89 | -6.2 | -21.3 | -18.6 | -17.2 | -22.3 | 63 | 127 | 15 | `animal.stumble:triceratops` 3.1 + 4.7 | [png](night/jeep.verge.png) |
| `jeep.horn` | That was me, and everything has heard it | a click at the wheel | 110 m, by what hunts | 4 | 0.90 | -4.2 | -16.2 | -12.8 | -11.3 | -11.4 | 500 | 740 | 20 | `member.step` 2.6 + 3.4 | [png](night/jeep.horn.png) |
| `jeep.brakes` | Something is in the way | jeep brakes | you, in it | 4 | 1.49 | -21.9 | -39.1 | -32.2 | -30.0 | -30.2 | 2000 | 1433 | 120 | `wire.feels` 3.7 + 1.9 | [png](night/jeep.brakes.png) |
| `jeep.stops` | It goes no farther | jeep stops | you, in it | 2 | 1.96 | -3.6 | -18.7 | -18.0 | -15.3 | -18.8 | 63 | 227 | 296 | `animal.near:tyrannosaurus` 2.9 + 6.8 | [png](night/jeep.stops.png) |
| `jeep.cools` | It is dead, and hot | every 1.7 s for half a minute | near it | 5 | 1.99 | -12.1 | -32.9 | -25.5 | -21.3 | -21.7 | 4000 | 3380 | 246 | `still.gramophone` 4.9 + 3.5 | [png](night/jeep.cools.png) |
| `jeep.struck` | They are at it | jeep struck | 60 m | 2 | 1.61 | -3.2 | -20.3 | -17.1 | -13.2 | -18.7 | 125 | 135 | 5 | `jeep.springs` 1.5 + 2.9 | [png](night/jeep.struck.png) |
| `jeep.groans` | It will not start, and that was heard | R430, jeep groans: the key of a flat one held on | 45 m, to an animal | 2 | 1.60 | -10.6 | -32.6 | -29.1 | -25.2 | -26.4 | 500 | 276 | 45 | `animal.flinch:stegosaurus` 1.8 + 6.8 | [png](night/jeep.groans.png) |
| `jeep.sways` | The door beside me stands open | R430, every 2.7 s in one that does not go, while something comes | you, in it | 5 | 0.90 | -23.8 | -41.2 | -36.5 | -34.0 | -34.1 | 2000 | 1613 | 130 | `find.lets` 2.2 + 6.1 | [png](night/jeep.sways.png) |
| `jeep.shuts` | It is shut, and that was heard | R430, jeep shuts: E let go of on the way | 13 m, to an animal | 3 | 0.90 | -2.2 | -19.2 | -14.4 | -13.1 | -15.4 | 125 | 310 | 70 | `step.bump.metal` 4.4 + 3.4 | [png](night/jeep.shuts.png) |
| `jeep.clicks` | It is shut, and nobody heard it | jeep clicks: E held till it is to | you, in it | 4 | 0.87 | -9.1 | -29.2 | -23.0 | -21.3 | -21.9 | 1000 | 1547 | 291 | `hall.wing` 4.3 + 8.8 | [png](night/jeep.clicks.png) |
| `jeep.grips` | My hand is on the handle; held, it opens | jeep grips: E tapped with one at the glass | you, in it | 5 | 0.90 | -23.7 | -42.8 | -34.5 | -33.8 | -34.7 | 8000 | 3168 | 125 | `lid.sneezes` 4.3 + 3.3 | [png](night/jeep.grips.png) |
| `jeep.mounts` | It is up on the bonnet | jeep mounts | 40 m | 2 | 1.54 | -2.9 | -18.4 | -15.0 | -12.1 | -20.1 | 63 | 105 | 15 | `jeep.struck` 3.4 + 3.1 | [png](night/jeep.mounts.png) |
| `jeep.treads` | It stands there and shifts its feet | jeep treads | 20 m | 4 | 0.89 | -12.1 | -28.5 | -23.8 | -21.5 | -22.5 | 2000 | 668 | 115 | `behind.stamps` 3.1 + 6.3 | [png](night/jeep.treads.png) |
| `jeep.springs` | It has got down | jeep dismounts | 20 m | 3 | 1.46 | -12.6 | -28.0 | -25.1 | -21.6 | -29.9 | 125 | 117 | 10 | `jeep.struck` 1.5 + 2.9 | [png](night/jeep.springs.png) |
| `jeep.claws` | It tries the door | jeep claws | 20 m | 2 | 0.90 | -14.0 | -28.8 | -24.9 | -22.7 | -23.5 | 250 | 543 | 65 | `wire.gives` 4.5 + 2.5 | [png](night/jeep.claws.png) |
| `jeep.fogs` | Its nose is at the glass | jeep fogs | you, in it | 2 | 0.90 | -12.1 | -27.7 | -22.9 | -21.5 | -21.7 | 500 | 597 | 30 | `hall.give` 4.2 + 3.4 | [png](night/jeep.fogs.png) |
| `jeep.glass` | One of its lamps is gone | jeep dark | 60 m | 3 | 1.49 | -4.9 | -23.6 | -16.1 | -12.0 | -13.6 | 4000 | 5640 | 25 | `mug.breaks` 2.1 + 6.6 | [png](night/jeep.glass.png) |
| `cable.horn` | The gondola is about to move, and everything near knows it | cable horn (the lever is home) | 80 m, to an animal | 2 | 2.53 | -8.0 | -19.6 | -15.1 | -14.0 | -14.3 | 250 | 448 | 65 | `jeep.starter` 4.7 + 3.4 | [png](night/cable.horn.png) |
| `cable.starts` | The motor runs | cable starts, wakes | 45 m, to an animal | 3 | 2.75 | -7.5 | -19.1 | -21.4 | -19.2 | -26.8 | 63 | 104 | 5 | `mast.dies` 1.2 + 4.0 | [png](night/cable.starts.png) |
| `cable.stops` | The motor has stopped | cable stops | the deck | 4 | 2.39 | -11.1 | -22.0 | -23.9 | -21.2 | -29.3 | 63 | 103 | 120 | `jeep.idles` 0.4 + 4.6 | [png](night/cable.stops.png) |
| `cable.dies` | It has died between two towers | cable dies | you, in it | 2 | 2.93 | -5.0 | -15.4 | -18.0 | -14.0 | -22.4 | 63 | 107 | 5 | `lift.hangs` 1.2 + 3.5 | [png](night/cable.dies.png) |
| `cable.hum` | It carries you | every 0.75 s while it runs (cableView.ts ownMoments) | 45 m, to an animal | 5 | 1.89 | -16.5 | -30.6 | -28.6 | -25.8 | -32.4 | 63 | 94 | 461 | `cable.idles` 1.5 + 1.6 | [png](night/cable.hum.png) |
| `cable.idles` | It stands with its door open | every 0.75 s while it waits | 26 m, to an animal | 5 | 1.88 | -18.3 | -32.1 | -30.0 | -27.2 | -34.7 | 63 | 102 | 386 | `cable.hum` 1.5 + 1.6 | [png](night/cable.idles.png) |
| `cable.motor` | The motor under the deck | every 0.75 s under a station | the station | 4 | 1.88 | -12.5 | -24.3 | -23.7 | -21.4 | -29.2 | 63 | 107 | 256 | `cable.idles` 1.5 + 1.9 | [png](night/cable.motor.png) |
| `cable.clunk` | It has come to rest, or leaves | cable stands, goes | the deck | 4 | 1.23 | -12.3 | -31.0 | -29.6 | -25.4 | -33.7 | 125 | 128 | 5 | `lift.lets` 1.8 + 1.3 | [png](night/cable.clunk.png) |
| `cable.mast` | You go over a tower | cable mast | you, in it | 4 | 2.14 | -14.3 | -33.9 | -30.5 | -26.7 | -26.7 | 500 | 457 | 0 | `field.skiff` 3.9 + 5.6 | [png](night/cable.mast.png) |
| `cable.creak` | A cabin hangs and swings | now and then within 24 m of one | near it | 5 | 1.51 | -21.6 | -41.1 | -35.8 | -33.5 | -33.6 | 500 | 607 | 185 | `hall.hooks` 2.0 + 5.6 | [png](night/cable.creak.png) |
| `cable.rung` | A hand on a rung | cable rung | at your hand | 5 | 0.87 | -17.7 | -41.0 | -37.7 | -34.9 | -34.9 | 1000 | 842 | 0 | `behind.tooth` 1.9 + 5.6 | [png](night/cable.rung.png) |
| `cable.rain` | A roof over your head | every 0.7 s in a cabin and on a deck | you | 5 | 1.86 | -26.2 | -44.9 | -39.5 | -36.9 | -37.2 | 500 | 706 | 346 | `field.sheet` 1.2 + 5.3 | [png](night/cable.rain.png) |
| `fountain.falls` | Water that covers your steps | every 0.8 s within 26 m of one that runs | near it | 5 | 1.89 | -18.7 | -35.6 | -28.7 | -26.2 | -27.4 | 1000 | 1918 | 361 | `train.rush` 3.7 + 1.7 | [png](night/fountain.falls.png) |
| `lift.wheel` | A cable hangs over there | every 9 s on the high land | from its gate on | 3 | 3.66 | -10.5 | -29.0 | -25.7 | -21.7 | -22.9 | 1000 | 409 | 2215 | `hall.smoke` 4.4 + 4.9 | [png](night/lift.wheel.png) |
| `lift.lets` | The brake is off | the brake let go by hand | at your hand | 3 | 1.21 | -7.8 | -27.2 | -26.9 | -22.1 | -27.9 | 125 | 137 | 5 | `cable.clunk` 1.8 + 1.3 | [png](night/lift.lets.png) |
| `lift.runs` | It goes, and how fast | every 0.5 s as it runs | over you | 4 | 0.90 | -19.3 | -30.3 | -27.5 | -25.7 | -30.7 | 125 | 196 | 241 | `relay.already` 3.7 + 4.3 | [png](night/lift.runs.png) |
| `lift.bites` | It stops | he stands on the brake, and at the shaft | far | 2 | 1.88 | -10.2 | -29.6 | -26.1 | -22.7 | -25.3 | 63 | 217 | 717 | `player.mend.station` 3.5 + 7.2 | [png](night/lift.bites.png) |
| `lift.hangs` | It has run out, and hangs | in the dip | far | 2 | 2.96 | -10.1 | -22.0 | -22.0 | -18.9 | -25.6 | 63 | 102 | 150 | `mast.dies` 1.1 + 2.5 | [png](night/lift.hangs.png) |
| `lift.leans` | It is right under his feet | twice while it stands under him | under you | 3 | 2.34 | -12.4 | -31.7 | -28.4 | -26.2 | -27.3 | 250 | 316 | 20 | `relay.breaker` 4.4 + 5.2 | [png](night/lift.leans.png) |
| `lift.knock` | It has struck | three seconds and more after it growled | under you | 1 | 1.29 | -3.1 | -19.3 | -19.1 | -14.1 | -26.2 | 63 | 96 | 5 | `lift.lands` 1.8 + 2.2 | [png](night/lift.knock.png) |
| `lift.tooth` | The crank has a tooth more, and all below heard it | as he winds | 45 m, to a pair | 3 | 0.85 | -9.9 | -32.8 | -30.6 | -27.7 | -30.4 | 125 | 285 | 0 | `bottle.down` 5.7 + 3.4 | [png](night/lift.tooth.png) |
| `lift.lowers` | He is let down | every 0.62 s in the shaft | over you | 4 | 0.90 | -11.9 | -29.4 | -27.7 | -25.8 | -30.9 | 125 | 154 | 5 | `train.chain` 1.5 + 6.5 | [png](night/lift.lowers.png) |
| `lift.lands` | He is down | on the hall's floor | the hall | 3 | 1.33 | -5.7 | -22.2 | -21.9 | -16.8 | -30.9 | 63 | 90 | 5 | `lift.knock` 1.8 + 2.2 | [png](night/lift.lands.png) |
| `lift.thunder` | That was lightning | half a second after it | all of the area | 1 | 5.02 | -8.8 | -25.7 | -23.4 | -20.2 | -24.5 | 63 | 94 | 236 | `lift.hangs` 3.3 + 5.6 | [png](night/lift.thunder.png) |
| `train.off` | The brake has let go | coaster off | far | 2 | 1.83 | -6.6 | -23.1 | -18.6 | -14.7 | -16.6 | 4000 | 696 | 5 | `trolley.strikes` 4.9 + 1.8 | [png](night/train.off.png) |
| `train.bell` | The train is about to leave, as by day | every 1.25 s from the lever to the brake (trainView.ts coasterMoments) | far | 2 | 2.90 | -6.4 | -20.8 | -16.1 | -13.3 | -13.5 | 1000 | 1515 | 717 | `way.bells` 3.3 + 4.5 | [png](night/train.bell.png) |
| `train.sits` | You sit in it, and the bar comes down | coaster sits | you | 3 | 1.26 | -11.1 | -29.2 | -26.4 | -23.1 | -26.8 | 63 | 189 | 5 | `door.plate` 3.6 + 4.3 | [png](night/train.sits.png) |
| `train.bar` | The bar is shut over your knees | coaster bar | you | 2 | 0.97 | -5.1 | -26.6 | -25.2 | -21.4 | -25.6 | 125 | 182 | 0 | `animal.overhead:velociraptor` 2.4 + 2.8 | [png](night/train.bar.png) |
| `train.still` | The chain has let go, at the top | before the largest fall; the world is gone for a second (engine.ts) | you | 2 | 0.25 | -9.3 | -25.7 | -26.1 | -26.1 | -32.7 | 125 | 139 | 5 | `train.bar` 4.0 + 2.5 | [png](night/train.still.png) |
| `train.down` | Down | after that second (seatView.ts seatMoments) | you | 2 | 3.83 | -7.5 | -24.1 | -18.7 | -15.1 | -15.4 | 2000 | 1163 | 1318 | `way.gust` 1.7 + 4.5 | [png](night/train.down.png) |
| `train.snaps` | It has sprung at you and fallen short | coaster springs | near | 3 | 0.89 | -5.3 | -28.9 | -24.9 | -22.6 | -24.5 | 250 | 378 | 0 | `still.stops` 4.4 + 4.5 | [png](night/train.snaps.png) |
| `train.chain` | It is on the climb | every 0.62 s on a chain (trainView.ts coasterMoments) | far | 3 | 1.66 | -5.2 | -24.3 | -20.8 | -18.3 | -24.3 | 125 | 164 | 5 | `lift.lowers` 1.5 + 6.5 | [png](night/train.chain.png) |
| `train.rolls` | Where it is now | every 0.55 s while it is out, louder the faster | 58 m, to an animal; far, to you | 3 | 1.78 | -8.4 | -25.4 | -22.3 | -20.0 | -28.0 | 125 | 113 | 316 | `eat.swallows` 2.1 + 3.8 | [png](night/train.rolls.png) |
| `train.rush` | It comes fast | every 0.7 s off a chain, louder the faster | far | 3 | 1.88 | -12.5 | -28.8 | -22.7 | -19.4 | -19.8 | 1000 | 1441 | 351 | `still.tap` 2.0 + 2.2 | [png](night/train.rush.png) |
| `train.falls` | It has gone over a crest | coaster falls | far | 2 | 3.59 | -9.4 | -27.2 | -23.1 | -18.6 | -18.9 | 1000 | 647 | 1584 | `job:3` 3.5 + 6.0 | [png](night/train.falls.png) |
| `train.brakes` | It is home, and what followed it with it | coaster brakes | far | 2 | 3.60 | -8.9 | -27.9 | -24.9 | -18.9 | -24.8 | 125 | 225 | 1689 | `hall.smoke` 3.4 + 6.4 | [png](night/train.brakes.png) |
| `train.fills` | Its brake has no air yet | every 0.5 s within 26 m of the station until it has | the station | 4 | 0.90 | -9.7 | -27.0 | -24.8 | -22.8 | -32.5 | 63 | 100 | 5 | `train.sits` 3.9 + 5.9 | [png](night/train.fills.png) |
| `train.ready` | It can be let off again | coaster ready | the station | 3 | 1.14 | -10.3 | -30.9 | -24.9 | -22.3 | -23.7 | 250 | 743 | 120 | `wire.stings` 3.9 + 2.6 | [png](night/train.ready.png) |
| `train.creaks` | Tall timber stands over you | now and then within 22 m of a foot of it | near it | 5 | 1.88 | -16.9 | -34.5 | -30.1 | -27.3 | -27.5 | 500 | 402 | 261 | `job.horn` 4.8 + 3.8 | [png](night/train.creaks.png) |
| `pane.struck` | It is at the glass, and the glass has a star in it | pane struck | near, and to what else is in the pen | 2 | 1.66 | -2.1 | -14.8 | -13.6 | -10.7 | -21.5 | 63 | 74 | 15 | `jeep.mounts` 4.7 + 4.4 | [png](night/pane.struck.png) |
| `pane.gives` | It will not hold another | pane gives: its second blow, and every 2.2 s after | near | 1 | 2.38 | -10.2 | -27.7 | -22.2 | -19.4 | -20.1 | 500 | 848 | 697 | `animal.growl:velociraptor@6m` 6.6 + 3.1 | [png](night/pane.gives.png) |
| `pane.gone` | It can come in now | pane gone | far, to an animal | 1 | 1.68 | -0.1 | -15.4 | -9.9 | -6.2 | -8.7 | 63 | 1008 | 0 | `train.off` 5.9 + 4.0 | [png](night/pane.gone.png) |
| `train.wind` | How high you are | every 1.3 s up on the climb | you | 4 | 2.78 | -16.9 | -32.9 | -30.1 | -27.2 | -30.5 | 250 | 183 | 822 | `shutter.falls` 1.6 + 3.3 | [png](night/train.wind.png) |
| `dart.pop` | A dart away | the dart gun fired (rule 5; not in the room lane yet) | quieter than a shot | 2 | 0.61 | -9.1 | -27.2 | -21.6 | -19.3 | -21.2 | 8000 | 4967 | 5 | `jeep.ticks` 4.6 + 3.9 | [png](night/dart.pop.png) |
| `dart.reload` | Loading, slowly | the dart gun reloaded (rule 5; not in the room lane yet) | at your hand | 4 | 2.63 | -19.6 | -37.5 | -29.2 | -24.0 | -26.6 | 8000 | 6534 | 1719 | `animal.tell:velociraptor` 4.4 + 12.3 | [png](night/dart.reload.png) |
| `animal.stumble:velociraptor` | The dart took it: it is going down | a darted animal (rule 5; not in the room lane yet) | where it stands | 3 | 2.17 | -14.0 | -31.1 | -27.4 | -25.1 | -26.4 | 500 | 331 | 5 | `player.mend.station` 4.0 + 3.7 | [png](night/animal.stumble_velociraptor.png) |
| `animal.slur:velociraptor` | It is drugged | a darted animal (rule 5; not in the room lane yet) | where it stands | 3 | 1.56 | -9.2 | -30.2 | -26.0 | -22.3 | -22.4 | 1000 | 891 | 296 | `animal.call:velociraptor` 0.7 + 6.5 | [png](night/animal.slur_velociraptor.png) |
| `animal.overhead:velociraptor` | Something walks up there, over you | the scene: below, an animal moving within ROOM_SOUND.overhead.metres | within 14 m | 4 | 1.09 | -11.7 | -33.2 | -31.5 | -27.2 | -29.8 | 125 | 200 | 5 | `lift.lets` 2.3 + 1.9 | [png](night/animal.overhead_velociraptor.png) |
| `hatch.rumble:velociraptor` | Something is waiting on the other side | the scene: below at a hatch, an animal standing over it (held; this row is five seconds of it) | within 4 m of the hatch | 2 | 5.01 | -10.3 | -31.0 | -29.9 | -23.9 | -31.1 | 63 | 120 | 1173 | `animal.rise:triceratops` 4.0 + 6.5 | [png](night/hatch.rumble_velociraptor.png) |
| `animal.stumble:triceratops` | The dart took it: it is going down | a darted animal (rule 5; not in the room lane yet) | where it stands | 3 | 2.05 | -5.7 | -22.8 | -20.5 | -16.8 | -18.4 | 250 | 176 | 175 | `animal.fall:triceratops` 0.9 + 6.6 | [png](night/animal.stumble_triceratops.png) |
| `animal.slur:triceratops` | It is drugged | a darted animal (rule 5; not in the room lane yet) | where it stands | 3 | 3.02 | -13.6 | -30.3 | -26.4 | -24.5 | -24.7 | 500 | 431 | 466 | `over.answer` 3.8 + 3.6 | [png](night/animal.slur_triceratops.png) |
| `animal.overhead:triceratops` | Something walks up there, over you | the scene: below, an animal moving within ROOM_SOUND.overhead.metres | within 14 m | 4 | 1.29 | -6.3 | -22.3 | -20.4 | -16.1 | -17.6 | 250 | 174 | 5 | `animal.step:triceratops` 2.3 + 0.4 | [png](night/animal.overhead_triceratops.png) |
| `hatch.rumble:triceratops` | Something is waiting on the other side | the scene: below at a hatch, an animal standing over it (held; this row is five seconds of it) | within 4 m of the hatch | 2 | 5.22 | -9.0 | -30.3 | -30.3 | -23.5 | -32.3 | 63 | 140 | 1148 | `animal.charge:triceratops` 3.0 + 8.4 | [png](night/hatch.rumble_triceratops.png) |
| `animal.growl:velociraptor@9m-behind` | It is behind you and will bite in two seconds | the rules' growl (tell, R182 (1)), out of your view | from where it stands, to its bite | 1 | 2.78 | -4.4 | -20.3 | -17.4 | -13.6 | -17.1 | 63 | 208 | 441 | `animal.growl:velociraptor@9m-behind-left` 2.1 + 1.4 | [png](night/animal.growl_velociraptor@9m-behind.png) |
| `animal.growl:velociraptor@9m-ahead` | It is in front of you and will bite in two seconds | the rules' growl (tell), ahead: the mirror of the one behind | from where it stands, to its bite | 1 | 3.03 | -3.2 | -21.4 | -16.4 | -13.5 | -14.3 | 2000 | 726 | 436 | `animal.growl:velociraptor@9m-ahead-left` 0.7 + 0.2 | [png](night/animal.growl_velociraptor@9m-ahead.png) |
| `animal.growl:velociraptor@9m-behind-left` | It is behind you on your left | the rules' growl, behind and to the left (45 degrees) | from where it stands, to its bite | 1 | 2.78 | -2.0 | -21.0 | -17.2 | -14.1 | -15.2 | 125 | 306 | 441 | `animal.growl:velociraptor@9m-behind` 2.1 + 1.4 | [png](night/animal.growl_velociraptor@9m-behind-left.png) |
| `animal.growl:velociraptor@9m-ahead-left` | It is ahead of you on your left | the rules' growl, ahead and to the left (45 degrees): the mirror of the one behind-left | from where it stands, to its bite | 1 | 2.94 | -1.4 | -21.5 | -16.5 | -13.6 | -14.4 | 2000 | 695 | 100 | `animal.growl:velociraptor@9m-ahead` 0.7 + 0.2 | [png](night/animal.growl_velociraptor@9m-ahead-left.png) |
| `animal.growl:velociraptor@6m` | It can bite you, and will in a second | the rules' growl, in your view, in biting reach (GROWL.reachMetres) | from where it stands, to its bite | 1 | 2.06 | -3.0 | -19.4 | -14.1 | -12.2 | -12.9 | 2000 | 775 | 266 | `animal.growl:velociraptor@9m-ahead` 0.2 + 6.8 | [png](night/animal.growl_velociraptor@6m.png) |
| `animal.growl:tyrannosaurus@12m-behind` | Something huge is behind you and will strike | the rules' growl, the big one out of your view | from where it stands, to its bite | 1 | 2.92 | -0.7 | -14.4 | -12.2 | -10.7 | -15.2 | 63 | 153 | 451 | `train.wind` 3.0 + 5.3 | [png](night/animal.growl_tyrannosaurus@12m-behind.png) |
| `animal.prowl:velociraptor@10m` | Something awake to you is prowling there | the scene: an animal awake to you within EARS.nearMetres (PROWL) | within 18 m | 2 | 7.98 | -10.4 | -33.5 | -28.1 | -24.4 | -26.0 | 125 | 385 | 180 | `hall.smoke` 2.9 + 8.2 | [png](night/animal.prowl_velociraptor@10m.png) |
| `breath.short` | I cannot run much longer | the scene: a run with under BREATH_LEFT.short seconds left | you | 4 | 1.87 | -14.6 | -29.6 | -26.3 | -24.0 | -24.0 | 1000 | 902 | 175 | `breath.spent` 0.5 + 9.8 | [png](night/breath.short.png) |
| `breath.spent` | I am out of breath: I cannot run | the scene: PlayerState.winded | you, until PLAYER.secondWindSeconds are back | 3 | 2.37 | -9.9 | -27.0 | -23.6 | -18.8 | -18.8 | 1000 | 884 | 155 | `breath.short` 0.5 + 9.8 | [png](night/breath.spent.png) |
| `breath.spent+growl` | It is behind me and will bite, and I cannot run | the scene, with the rules' growl | you; and 9 m behind | 1 | 2.37 | -4.6 | -19.7 | -17.1 | -13.6 | -17.3 | 63 | 221 | 742 | `animal.growl:velociraptor@9m-behind` 0.4 + 4.9 | [png](night/breath.spent_growl.png) |
| `player.hurt:breath` | You are hurt, still: the next one kills (your breath, and your heart pounding on the blood's pulse) | the scene: hurt (BreachState.hurt) | you, until you mend | 4 | 19.90 | -11.0 | -29.2 | -29.1 | -26.8 | -31.0 | 63 | 96 | 586 | `hatch.rumble:velociraptor` 3.3 + 9.3 | [png](night/player.hurt_breath.png) |
| `save:saveSide:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | -0.1 | -22.4 | -18.2 | -12.8 | -15.4 | 63 | 236 | 2501 | `save:large:triceratops` 2.3 + 1.8 | [png](night/save_saveSide_velociraptor.png) |
| `save:saveShoulder:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 6.93 | -1.4 | -20.6 | -16.6 | -10.9 | -16.7 | 125 | 151 | 2506 | `save:large:triceratops` 5.5 + 2.6 | [png](night/save_saveShoulder_velociraptor.png) |
| `save:saveAhead:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 7.00 | -0.1 | -22.1 | -18.4 | -12.8 | -15.4 | 63 | 233 | 2501 | `save:large:triceratops` 2.3 + 2.3 | [png](night/save_saveAhead_velociraptor.png) |
| `save:large:triceratops` | One of yours saved you; it is down, not dead | guardSaves | in front of you | 1 | 7.00 | -0.1 | -20.3 | -16.8 | -12.1 | -15.1 | 63 | 196 | 2501 | `save:saveSide:velociraptor` 2.3 + 1.8 | [png](night/save_large_triceratops.png) |
| `stun:triceratops@8m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 8 m behind you | 2 | 21.46 | -0.7 | -18.9 | -19.0 | -11.6 | -13.6 | 63 | 137 | 326 | `animal.fall:triceratops` 1.4 + 6.6 | [png](night/stun_triceratops@8m.png) |
| `stun:triceratops@25m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 25 m behind you | 2 | 21.46 | -7.1 | -28.1 | -27.7 | -19.1 | -21.3 | 63 | 140 | 326 | `animal.fall:triceratops` 1.4 + 5.7 | [png](night/stun_triceratops@25m.png) |
| `animal.coming:velociraptor@2m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 2 m ahead | 1 | 2.93 | -2.7 | -20.7 | -15.6 | -11.7 | -12.1 | 1000 | 1175 | 1253 | `animal.growl:velociraptor@9m-ahead-left` 4.2 + 5.7 | [png](night/animal.coming_velociraptor@2m.png) |
| `animal.coming:velociraptor@6m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 6 m ahead | 1 | 2.94 | -6.1 | -24.1 | -19.0 | -15.1 | -15.5 | 1000 | 1167 | 1253 | `animal.growl:velociraptor@9m-ahead-left` 4.2 + 5.5 | [png](night/animal.coming_velociraptor@6m.png) |
| `animal.coming:triceratops@12m` | It is coming at you: it strikes now | the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139) | 12 m ahead | 1 | 2.94 | -5.5 | -22.7 | -19.7 | -16.3 | -17.5 | 1000 | 340 | 1158 | `breath.spent+growl` 3.7 + 5.2 | [png](night/animal.coming_triceratops@12m.png) |
| `way.out@120m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 120 m off | 2 | 14.92 | -8.6 | -25.1 | -23.3 | -20.7 | -21.4 | 500 | 342 | 6299 | `over.roof` 3.9 + 5.1 | [png](night/way.out@120m.png) |
| `way.out@30m` | The way out is there, and it is coming | the scene: every door relay on (sound eight, R152) | the shelter, 30 m off | 2 | 14.92 | -9.5 | -26.1 | -24.1 | -21.6 | -22.3 | 500 | 352 | 6124 | `job:0` 3.8 + 5.2 | [png](night/way.out@30m.png) |
| `animal.hiss:found` | It has seen you. Freeze or back off | attention (warning), and the view repeating it | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 5.52 | -8.0 | -26.0 | -17.3 | -13.1 | -14.9 | 4000 | 4609 | 2746 | `animal.tell:velociraptor` 4.5 + 12.5 | [png](night/animal.hiss_found.png) |
| `animal.hiss:roused` | Something loud woke it, and it is up | attention (warning) after a loud act, and the view repeating it | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 5.72 | -4.4 | -26.1 | -18.2 | -14.2 | -15.8 | 1000 | 2386 | 10 | `behind.rain` 3.1 + 5.0 | [png](night/animal.hiss_roused.png) |
| `animal.feed:velociraptor` | Something is eating over there | the scene: a pack feeding, heads down | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 4 | 7.16 | -9.2 | -34.8 | -30.7 | -23.0 | -25.0 | 63 | 250 | 3102 | `lift.bites` 1.8 + 11.8 | [png](night/animal.feed_velociraptor.png) |
| `animal.tell:velociraptor` | It leaps this very second | the scene: a raptor crouched to leap | at you | 2 | 2.99 | -5.8 | -25.2 | -19.7 | -17.1 | -17.5 | 2000 | 2502 | 95 | `train.bell` 4.4 + 8.4 | [png](night/animal.tell_velociraptor.png) |
| `animal.limp:triceratops` | Something heavy and hurt is walking away behind you | the scene: a damaged large animal walking (Actor.damaged; the view draws its limp) | behind you, from 3 m, going | 4 | 7.85 | -4.6 | -22.7 | -20.9 | -17.4 | -19.6 | 250 | 143 | 596 | `player.hurt:breath` 4.0 + 10.7 | [png](night/animal.limp_triceratops.png) |
| `animal.limp:velociraptor:run` | A hunter you hurt is running away behind you | the scene: a wounded pack hunter running (the second fight's packRuns; Actor.damaged) | behind you, from 3 m, going | 3 | 3.85 | -3.0 | -23.2 | -21.3 | -18.3 | -21.7 | 125 | 187 | 195 | `job:letGo` 2.5 + 9.8 | [png](night/animal.limp_velociraptor_run.png) |
| `pack.follow:3` | Three of them keep with you, out there, and are not coming | the scene: followers (the second fight's packFollows; Actor.turned.phase 'keep') | behind you and to the sides, 16, 20, 24 m | 4 | 15.34 | -12.2 | -31.6 | -28.3 | -24.6 | -27.6 | 125 | 205 | 2105 | `job:letGo` 3.0 + 9.0 | [png](night/pack.follow_3.png) |
| `pack.follow@16m:ahead` | One of them keeps with you, in front | the scene: one follower (Actor.turned.phase 'keep') | 16 m ahead | 4 | 7.50 | -17.4 | -35.1 | -29.6 | -26.1 | -30.9 | 125 | 175 | 105 | `pack.follow@16m:behind` 3.3 + 5.0 | [png](night/pack.follow@16m_ahead.png) |
| `pack.follow@16m:behind` | One of them keeps with you, behind you | the scene: one follower (Actor.turned.phase 'keep') | 16 m behind | 4 | 7.68 | -15.1 | -32.5 | -27.2 | -24.0 | -29.2 | 125 | 189 | 105 | `pack.follow@16m:ahead` 3.3 + 5.0 | [png](night/pack.follow@16m_behind.png) |
| `pack.rise:2` | They are coming in now | packRises (the rifle empty or you hurt; the hiss of attention 'warning' answers it) | where each follower stands | 2 | 1.88 | -7.8 | -35.2 | -27.7 | -23.7 | -24.2 | 4000 | 3030 | 782 | `still.gramophone` 3.2 + 7.9 | [png](night/pack.rise_2.png) |
| `relay.hold` | Keep holding: it is working | the scene: a hold counting, half held | at the box | 4 | 5.98 | -15.9 | -26.0 | -24.4 | -24.3 | -29.5 | 125 | 147 | 311 | `hall.cold` 2.6 + 2.3 | [png](night/relay.hold.png) |
| `job:letGo` | Let go: the pull kept, stopped | the scene: a hold that stops short (holding null, no jobPulled) | at the lever | 4 | 3.53 | -11.6 | -30.9 | -28.8 | -23.2 | -29.0 | 125 | 176 | 1584 | `shutter.falls` 2.8 + 3.4 | [png](night/job_letGo.png) |
| `job:0` | Pulled home, and nothing is coming | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 3 | 8.03 | -11.7 | -27.3 | -23.9 | -20.6 | -22.3 | 125 | 231 | 2410 | `way.cart` 3.8 + 4.8 | [png](night/job_0.png) |
| `job:1` | Pulled home; one pack called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 7.98 | -6.6 | -25.6 | -21.7 | -17.7 | -18.0 | 125 | 301 | 4646 | `hall.grain` 5.0 + 2.8 | [png](night/job_1.png) |
| `job:2` | Pulled home; 2 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 11.98 | -6.6 | -26.2 | -21.9 | -17.7 | -18.0 | 250 | 344 | 4646 | `hall.grain` 4.2 + 2.8 | [png](night/job_2.png) |
| `job:3` | Pulled home; 3 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 15.98 | -6.6 | -26.5 | -22.3 | -17.7 | -18.0 | 250 | 370 | 4646 | `hall.grain` 4.3 + 2.9 | [png](night/job_3.png) |
| `margin:hiss-24m` | A pack that has seen you, over the night | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -10.3 | -32.8 | -22.5 | -17.5 | -18.2 | 4000 | 1618 | 13957 |  | [png](night/margin_hiss-24m.png) |
| `margin:bed-24m` | The night with that pack silent | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.95 | -22.7 | -40.3 | -39.0 | -33.2 | -33.9 | 250 | 244 | 14127 |  | [png](night/margin_bed-24m.png) |
| `mask:siren+call:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.55 | -1.0 | -20.7 | -16.1 | -10.7 | -10.9 | 500 | 562 | 1919 |  | [png](night/mask_siren_call_triceratops.png) |
| `mask:siren-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.68 | -9.2 | -24.5 | -20.4 | -16.4 | -16.5 | 1000 | 726 | 1729 |  | [png](night/mask_siren-alone_triceratops.png) |
| `mask:call-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 3.78 | -0.8 | -20.2 | -16.6 | -11.7 | -12.0 | 500 | 442 | 416 |  | [png](night/mask_call-alone_triceratops.png) |
| `bed:night` | The night, nothing happening | outside at night | everywhere | 5 | 39.93 | -17.5 | -39.3 | -36.8 | -27.8 | -28.6 | 250 | 378 | 33791 |  | [png](night/bed_night.png) |
| `bed:rain` | The night, raining | the storm night (RAIN.on; none yet) | everywhere | 5 | 39.93 | -14.5 | -28.1 | -22.5 | -22.0 | -22.9 | 4000 | 2963 | 2481 |  | [png](night/bed_rain.png) |
| `rain:animal.growl:velociraptor@9m-behind` | It is behind you, through the rain | the rules' growl in the storm's rain | from where it stands, to its bite | 1 | 3.07 | -4.5 | -20.9 | -18.3 | -13.5 | -17.2 | 63 | 223 | 441 |  | [png](night/rain_animal.growl_velociraptor@9m-behind.png) |
| `rain:animal.growl:velociraptor@9m-ahead` | It is in front of you, through the rain | the rules' growl in the storm's rain | from where it stands, to its bite | 1 | 3.07 | -3.6 | -21.3 | -17.3 | -13.6 | -14.4 | 2000 | 756 | 120 |  | [png](night/rain_animal.growl_velociraptor@9m-ahead.png) |
| `rain:animal.call:velociraptor@30m` | One calls out there, through the rain | a call in the storm (08: the call carries) | far | 3 | 3.03 | -12.0 | -30.2 | -25.3 | -23.4 | -24.3 | 4000 | 2412 | 190 |  | [png](night/rain_animal.call_velociraptor@30m.png) |
| `bed:floor` | The night's floor | outside at night | everywhere | 5 | 39.97 | -31.0 | -44.8 | -44.9 | -41.9 | -43.9 | 63 | 150 | 1148 |  | [png](night/bed_floor.png) |
| `bed:wind` | The night's wind | outside at night | everywhere | 5 | 39.93 | -29.1 | -43.7 | -41.9 | -38.1 | -39.1 | 250 | 301 | 4746 |  | [png](night/bed_wind.png) |
| `bed:insects` | The night's insects | outside at night | everywhere | 5 | 39.92 | -25.7 | -47.5 | -40.8 | -35.8 | -36.5 | 4000 | 4426 | 1288 |  | [png](night/bed_insects.png) |
| `bed:calls` | The night's calls | outside at night | everywhere | 5 | 22.49 | -17.8 | -42.6 | -31.9 | -28.2 | -28.8 | 500 | 360 | 20226 |  | [png](night/bed_calls.png) |

### Pairs a person could confuse (212)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.

- `animal.growl:velociraptor@9m-ahead` and `animal.growl:velociraptor@9m-ahead-left`: colour 0.7 dB, shape 0.2 dB apart
- `still.record` and `still.again`: colour 1.2 dB, shape 1.2 dB apart
- `animal.step:triceratops` and `animal.overhead:triceratops`: colour 2.3 dB, shape 0.4 dB apart
- `pistol.shot` and `pistol.lock`: colour 0.3 dB, shape 2.5 dB apart
- `wire.feels` and `wire.slides`: colour 0.9 dB, shape 2.0 dB apart
- `cable.clunk` and `lift.lets`: colour 1.8 dB, shape 1.3 dB apart
- `cable.hum` and `cable.idles`: colour 1.5 dB, shape 1.6 dB apart
- `room.hum` and `hall.warm`: colour 2.8 dB, shape 0.5 dB apart
- `cable.idles` and `cable.motor`: colour 1.5 dB, shape 1.9 dB apart
- `animal.growl:velociraptor@9m-behind` and `animal.growl:velociraptor@9m-behind-left`: colour 2.1 dB, shape 1.4 dB apart
- `cable.hum` and `cable.motor`: colour 1.7 dB, shape 1.8 dB apart
- `mast.dies` and `lift.hangs`: colour 1.1 dB, shape 2.5 dB apart
- `map.up` and `way.straw`: colour 1.3 dB, shape 2.5 dB apart
- `room.hum` and `hall.cold`: colour 3.2 dB, shape 0.6 dB apart
- `lift.knock` and `lift.lands`: colour 1.8 dB, shape 2.2 dB apart
- `save:saveSide:velociraptor` and `save:large:triceratops`: colour 2.3 dB, shape 1.8 dB apart
- `wire.slides` and `jeep.bites`: colour 1.4 dB, shape 2.7 dB apart
- `still.tap` and `train.rush`: colour 2.0 dB, shape 2.2 dB apart
- `lift.lets` and `animal.overhead:velociraptor`: colour 2.3 dB, shape 1.9 dB apart
- `jeep.struck` and `jeep.springs`: colour 1.5 dB, shape 2.9 dB apart
- `gate.leans` and `far.call`: colour 2.2 dB, shape 2.3 dB apart
- `save:saveAhead:velociraptor` and `save:large:triceratops`: colour 2.3 dB, shape 2.3 dB apart
- `way.paces` and `lift.lands`: colour 2.5 dB, shape 2.1 dB apart
- `cable.dies` and `lift.hangs`: colour 1.2 dB, shape 3.5 dB apart
- `hall.cold` and `hall.hoist`: colour 3.2 dB, shape 1.6 dB apart
- `find.tune` and `way.speaker`: colour 1.0 dB, shape 3.9 dB apart
- `find.dies` and `still.record`: colour 1.7 dB, shape 3.2 dB apart
- `shutter.falls` and `train.wind`: colour 1.6 dB, shape 3.3 dB apart
- `hall.cold` and `hall.dims`: colour 2.3 dB, shape 2.6 dB apart
- `still.kite` and `field.hives`: colour 2.9 dB, shape 2.0 dB apart
- `room.hum` and `hall.hoist`: colour 3.3 dB, shape 1.6 dB apart
- `way.paces` and `lift.knock`: colour 2.6 dB, shape 2.4 dB apart
- `hall.cold` and `relay.hold`: colour 2.6 dB, shape 2.3 dB apart
- `jeep.idles` and `cable.stops`: colour 0.4 dB, shape 4.6 dB apart
- `hall.dims` and `mast.drone`: colour 1.9 dB, shape 3.1 dB apart
- `hall.cold` and `mast.drone`: colour 3.2 dB, shape 1.9 dB apart
- `wire.gives` and `trolley.aside`: colour 2.8 dB, shape 2.3 dB apart
- `hall.cold` and `wire.hum`: colour 1.8 dB, shape 3.4 dB apart
- `animal.roar:tyrannosaurus` and `jeep.catches`: colour 1.1 dB, shape 4.0 dB apart
- `mast.dies` and `cable.starts`: colour 1.2 dB, shape 4.0 dB apart
- `train.bar` and `animal.overhead:velociraptor`: colour 2.4 dB, shape 2.8 dB apart
- `crank.torn` and `cable.clunk`: colour 3.6 dB, shape 1.6 dB apart
- `hatch.handle:1` and `still.stops`: colour 2.4 dB, shape 2.9 dB apart
- `animal.roar:tyrannosaurus` and `lift.hangs`: colour 2.8 dB, shape 2.5 dB apart
- `find.dies` and `still.again`: colour 2.1 dB, shape 3.2 dB apart
- `mast.dies` and `shutter.blow`: colour 2.4 dB, shape 2.9 dB apart
- `animal.growl:velociraptor@9m-behind` and `breath.spent+growl`: colour 0.4 dB, shape 4.9 dB apart
- `lid.touches` and `bottle.butts`: colour 3.5 dB, shape 1.8 dB apart
- `pack.flee` and `bottle.taken`: colour 0.9 dB, shape 4.5 dB apart
- `jeep.idles` and `cable.starts`: colour 0.5 dB, shape 4.9 dB apart
- `fountain.falls` and `train.rush`: colour 3.7 dB, shape 1.7 dB apart
- `cable.starts` and `lift.hangs`: colour 1.3 dB, shape 4.1 dB apart
- `member.boot` and `cable.clunk`: colour 2.6 dB, shape 2.9 dB apart
- `jeep.idles` and `jeep.rolls`: colour 1.9 dB, shape 3.6 dB apart
- `hall.warm` and `hall.hoist`: colour 3.9 dB, shape 1.7 dB apart
- `wire.feels` and `jeep.brakes`: colour 3.7 dB, shape 1.9 dB apart
- `crank.torn` and `bottle.butts`: colour 1.6 dB, shape 4.0 dB apart
- `mast.dies` and `cable.dies`: colour 1.1 dB, shape 4.5 dB apart
- `room.hum` and `hall.dims`: colour 2.9 dB, shape 2.8 dB apart
- `door.plate` and `animal.shoulders`: colour 3.1 dB, shape 2.7 dB apart
- `lid.touches` and `lift.lets`: colour 3.5 dB, shape 2.2 dB apart
- `relay.already` and `gate.slam`: colour 3.1 dB, shape 2.7 dB apart
- `hall.dims` and `relay.hold`: colour 3.0 dB, shape 2.9 dB apart
- `bottle.butts` and `cable.clunk`: colour 2.8 dB, shape 3.0 dB apart
- `animal.roar:tyrannosaurus` and `mast.dies`: colour 3.1 dB, shape 2.8 dB apart
- `eat.swallows` and `train.rolls`: colour 2.1 dB, shape 3.8 dB apart
- `room.hum` and `wire.hum`: colour 2.3 dB, shape 3.6 dB apart
- `member.step` and `jeep.horn`: colour 2.6 dB, shape 3.4 dB apart
- `hatch.handle:0` and `lift.lands`: colour 3.1 dB, shape 2.8 dB apart
- `cable.clunk` and `animal.overhead:velociraptor`: colour 3.5 dB, shape 2.5 dB apart
- `jeep.catches` and `cable.starts`: colour 2.6 dB, shape 3.4 dB apart
- `jeep.rolls` and `jeep.drives`: colour 2.3 dB, shape 3.8 dB apart
- `hall.hoist` and `wire.hum`: colour 2.9 dB, shape 3.2 dB apart
- `wire.gives` and `jeep.horn`: colour 2.9 dB, shape 3.2 dB apart
- `member.boot` and `crank.torn`: colour 3.4 dB, shape 2.8 dB apart
- `member.boot` and `lift.lands`: colour 2.2 dB, shape 4.1 dB apart
- `way.gust` and `train.down`: colour 1.7 dB, shape 4.5 dB apart
- `find.flare` and `wire.spits`: colour 3.8 dB, shape 2.5 dB apart
- `shutter.falls` and `job:letGo`: colour 2.8 dB, shape 3.4 dB apart
- `shutter.blow` and `lift.hangs`: colour 2.7 dB, shape 3.6 dB apart
- `relay.already` and `gate.hit`: colour 3.2 dB, shape 3.1 dB apart
- `member.rifle` and `eat.takes`: colour 2.5 dB, shape 3.8 dB apart
- `rifle.shot` and `trolley.strikes`: colour 3.0 dB, shape 3.3 dB apart
- `mast.dies` and `cable.stops`: colour 1.5 dB, shape 4.9 dB apart
- `jeep.coughs` and `jeep.struck`: colour 2.4 dB, shape 4.0 dB apart
- `bottle.butts` and `lift.lets`: colour 3.7 dB, shape 2.7 dB apart
- `find.tune` and `find.dies`: colour 3.1 dB, shape 3.3 dB apart
- `mast.drone` and `relay.hold`: colour 2.4 dB, shape 4.0 dB apart
- `station.save` and `jeep.rolls`: colour 3.7 dB, shape 2.8 dB apart
- `lift.knock` and `animal.overhead:triceratops`: colour 3.2 dB, shape 3.3 dB apart
- `jeep.rolls` and `cable.stops`: colour 1.9 dB, shape 4.6 dB apart
- `gate.leans` and `train.wind`: colour 3.5 dB, shape 3.0 dB apart
- `mast.dies` and `jeep.catches`: colour 2.3 dB, shape 4.2 dB apart
- `hall.dims` and `wire.hum`: colour 2.9 dB, shape 3.6 dB apart
- `train.bar` and `train.still`: colour 4.0 dB, shape 2.5 dB apart
- `jeep.struck` and `jeep.mounts`: colour 3.4 dB, shape 3.1 dB apart
- `wire.stings` and `train.ready`: colour 3.9 dB, shape 2.6 dB apart
- `still.easel` and `field.latch`: colour 2.8 dB, shape 3.7 dB apart
- `field.wire` and `relay.hold`: colour 3.9 dB, shape 2.6 dB apart
- `trolley.aside` and `jeep.horn`: colour 3.6 dB, shape 3.0 dB apart
- `animal.roar:tyrannosaurus` and `train.wind`: colour 3.0 dB, shape 3.7 dB apart
- `member.boot` and `wire.relay`: colour 2.1 dB, shape 4.6 dB apart
- `animal.growl:velociraptor@9m-behind-left` and `breath.spent+growl`: colour 1.8 dB, shape 4.9 dB apart
- `member.boot` and `way.paces`: colour 3.1 dB, shape 3.7 dB apart
- `animal.fall:triceratops` and `behind.bears`: colour 3.3 dB, shape 3.5 dB apart
- `animal.growl:velociraptor@9m-behind-left` and `animal.growl:velociraptor@9m-ahead-left`: colour 2.8 dB, shape 3.9 dB apart
- `hatch.handle:0` and `lift.knock`: colour 2.9 dB, shape 3.9 dB apart
- `field.umbrella` and `field.whirls`: colour 2.0 dB, shape 4.7 dB apart
- `member.boot` and `lift.lets`: colour 3.9 dB, shape 2.9 dB apart
- `bottle.butts` and `train.still`: colour 3.3 dB, shape 3.5 dB apart
- `hatch.handle:0` and `cable.clunk`: colour 2.9 dB, shape 3.9 dB apart
- `contain.failed` and `gate.leans`: colour 2.4 dB, shape 4.4 dB apart
- `animal.step:triceratops` and `jeep.struck`: colour 3.0 dB, shape 3.8 dB apart
- `lift.lands` and `animal.overhead:triceratops`: colour 3.6 dB, shape 3.3 dB apart
- `train.wind` and `job:letGo`: colour 2.6 dB, shape 4.3 dB apart
- `animal.roar:tyrannosaurus` and `cable.starts`: colour 3.3 dB, shape 3.6 dB apart
- `member.boot` and `lift.knock`: colour 2.7 dB, shape 4.3 dB apart
- `wire.feels` and `jeep.bites`: colour 2.2 dB, shape 4.8 dB apart
- `hatch.handle:0` and `lift.lets`: colour 2.6 dB, shape 4.4 dB apart
- `lid.touches` and `bottle.down`: colour 3.7 dB, shape 3.3 dB apart
- `sting.ending` and `field.doves`: colour 2.9 dB, shape 4.1 dB apart
- `cable.clunk` and `lift.lands`: colour 2.7 dB, shape 4.4 dB apart
- `jeep.catches` and `jeep.idles`: colour 3.1 dB, shape 4.0 dB apart
- `pack.wound@60m` and `still.tap`: colour 3.8 dB, shape 3.2 dB apart
- `jeep.catches` and `train.wind`: colour 3.0 dB, shape 4.0 dB apart
- `animal.step:triceratops:limp` and `animal.overhead:triceratops`: colour 3.4 dB, shape 3.7 dB apart
- `member.step` and `wire.gives`: colour 2.2 dB, shape 4.9 dB apart
- `hall.wind` and `mast.drone`: colour 2.4 dB, shape 4.7 dB apart
- `rifle.shot` and `way.treads`: colour 3.8 dB, shape 3.3 dB apart
- `animal.step:triceratops` and `jeep.springs`: colour 3.4 dB, shape 3.7 dB apart
- `jeep.drives` and `cable.motor`: colour 3.8 dB, shape 3.3 dB apart
- `animal.growl:velociraptor@9m-ahead` and `animal.growl:velociraptor@9m-behind-left`: colour 3.3 dB, shape 3.8 dB apart
- `jeep.coughs` and `jeep.mounts`: colour 3.7 dB, shape 3.5 dB apart
- `crank.torn` and `wire.relay`: colour 2.5 dB, shape 4.7 dB apart
- `member.step` and `trolley.aside`: colour 3.0 dB, shape 4.2 dB apart
- `pack.flee` and `field.irons`: colour 2.5 dB, shape 4.7 dB apart
- `eat.takes` and `train.off`: colour 3.0 dB, shape 4.2 dB apart
- `shutter.blow` and `cable.starts`: colour 2.4 dB, shape 4.8 dB apart
- `gate.hit` and `dinner.squeaks`: colour 2.7 dB, shape 4.6 dB apart
- `jeep.springs` and `animal.overhead:triceratops`: colour 3.4 dB, shape 3.9 dB apart
- `wire.slides` and `jeep.brakes`: colour 3.8 dB, shape 3.6 dB apart
- `lift.lets` and `train.bar`: colour 3.1 dB, shape 4.3 dB apart
- `over.answer` and `animal.slur:triceratops`: colour 3.8 dB, shape 3.6 dB apart
- `still.tap` and `cable.rain`: colour 4.0 dB, shape 3.5 dB apart
- `gate.slam` and `jeep.coughs`: colour 3.7 dB, shape 3.7 dB apart
- `way.straw` and `trolley.shrieks`: colour 2.6 dB, shape 4.8 dB apart
- `cable.clunk` and `lift.knock`: colour 3.1 dB, shape 4.4 dB apart
- `hall.lit` and `job:letGo`: colour 3.1 dB, shape 4.4 dB apart
- `animal.hurt:velociraptor` and `still.easel`: colour 3.9 dB, shape 3.6 dB apart
- `animal.step:triceratops:limp` and `jeep.struck`: colour 3.7 dB, shape 3.7 dB apart
- `relay.already` and `mast.barks`: colour 3.3 dB, shape 4.2 dB apart
- `hatch.handle:1` and `still.easel`: colour 3.6 dB, shape 3.9 dB apart
- `far.call` and `animal.slur:triceratops`: colour 2.9 dB, shape 4.6 dB apart
- `trolley.bangs` and `jeep.coughs`: colour 3.2 dB, shape 4.4 dB apart
- `wire.relay` and `cable.clunk`: colour 3.2 dB, shape 4.4 dB apart
- `member.boot` and `hatch.handle:0`: colour 3.6 dB, shape 4.0 dB apart
- `step.bump.gate` and `step.bump.metal`: colour 3.7 dB, shape 3.9 dB apart
- `wire.in` and `wire.feels`: colour 3.4 dB, shape 4.2 dB apart
- `shutter.falls` and `jeep.catches`: colour 3.0 dB, shape 4.6 dB apart
- `lamp.falls` and `jeep.claws`: colour 3.2 dB, shape 4.4 dB apart
- `hatch.handle:0` and `jeep.door`: colour 3.5 dB, shape 4.1 dB apart
- `field.falls` and `trolley.takes`: colour 3.4 dB, shape 4.3 dB apart
- `job.horn` and `hall.hooks`: colour 3.3 dB, shape 4.3 dB apart
- `gate.slam` and `gate.hit`: colour 3.0 dB, shape 4.7 dB apart
- `hall.wing` and `jeep.bites`: colour 3.4 dB, shape 4.3 dB apart
- `way.bells` and `train.bell`: colour 3.3 dB, shape 4.5 dB apart
- `gate.slam` and `mast.barks`: colour 3.6 dB, shape 4.1 dB apart
- `player.mend.station` and `animal.stumble:velociraptor`: colour 4.0 dB, shape 3.7 dB apart
- `animal.step:triceratops:limp` and `jeep.springs`: colour 4.0 dB, shape 3.8 dB apart
- `field.skiff` and `shutter.gives`: colour 2.9 dB, shape 4.8 dB apart
- `animal.roar:tyrannosaurus` and `cable.dies`: colour 3.1 dB, shape 4.7 dB apart
- `jeep.struck` and `animal.overhead:triceratops`: colour 3.5 dB, shape 4.3 dB apart
- `find.tune` and `still.record`: colour 3.8 dB, shape 4.1 dB apart
- `jeep.mounts` and `jeep.springs`: colour 4.0 dB, shape 3.8 dB apart
- `jeep.verge` and `animal.stumble:triceratops`: colour 3.1 dB, shape 4.7 dB apart
- `door.plate` and `train.sits`: colour 3.6 dB, shape 4.3 dB apart
- `shutter.finds` and `lamp.falls`: colour 3.2 dB, shape 4.7 dB apart
- `hall.beam` and `jeep.starter`: colour 3.1 dB, shape 4.9 dB apart
- `lift.lets` and `lift.knock`: colour 3.7 dB, shape 4.3 dB apart
- `gate.leans` and `animal.slur:triceratops`: colour 3.6 dB, shape 4.4 dB apart
- `pack.chitter` and `field.whirls`: colour 3.9 dB, shape 4.1 dB apart
- `pack.chitter:leap` and `field.whirls`: colour 3.9 dB, shape 4.1 dB apart
- `pack.chitter@4m` and `field.whirls`: colour 3.7 dB, shape 4.3 dB apart
- `dinner.squeaks` and `trolley.rolls`: colour 3.7 dB, shape 4.3 dB apart
- `wire.hum` and `mast.drone`: colour 3.7 dB, shape 4.3 dB apart
- `behind.rain` and `animal.hiss:roused`: colour 3.1 dB, shape 5.0 dB apart
- `wire.hum` and `relay.hold`: colour 3.2 dB, shape 4.8 dB apart
- `relay.already` and `lift.runs`: colour 3.7 dB, shape 4.3 dB apart
- `still.easel` and `still.stops`: colour 3.4 dB, shape 4.7 dB apart
- `gate.leans` and `shutter.falls`: colour 3.6 dB, shape 4.5 dB apart
- `find.tune` and `still.again`: colour 3.6 dB, shape 4.5 dB apart
- `field.gives` and `wire.gives`: colour 3.7 dB, shape 4.5 dB apart
- `gate.slam` and `shutter.finds`: colour 3.7 dB, shape 4.5 dB apart
- `pack.follow@16m:ahead` and `pack.follow@16m:behind`: colour 3.3 dB, shape 5.0 dB apart
- `wire.gives` and `hall.wing`: colour 3.3 dB, shape 4.9 dB apart
- `cable.clunk` and `train.bar`: colour 3.6 dB, shape 4.7 dB apart
- `find.dies` and `way.speaker`: colour 3.6 dB, shape 4.8 dB apart
- `still.record` and `field.hives`: colour 3.6 dB, shape 4.8 dB apart
- `lift.lets` and `lift.lands`: colour 3.7 dB, shape 4.8 dB apart
- `lift.hangs` and `train.wind`: colour 3.9 dB, shape 4.6 dB apart
- `field.latch` and `field.falls`: colour 3.8 dB, shape 4.6 dB apart
- `shutter.gives` and `animal.stumble:triceratops`: colour 3.9 dB, shape 4.5 dB apart
- `jeep.door` and `cable.clunk`: colour 3.6 dB, shape 4.9 dB apart
- `still.again` and `field.hives`: colour 3.6 dB, shape 5.0 dB apart
- `lamp.falls` and `jeep.horn`: colour 3.8 dB, shape 4.7 dB apart
- `gate.bell` and `jeep.bell`: colour 3.8 dB, shape 4.8 dB apart
- `way.cart` and `job:0`: colour 3.8 dB, shape 4.8 dB apart
- `animal.shoulders` and `trolley.bangs`: colour 3.9 dB, shape 4.9 dB apart
- `field.gives` and `jeep.brakes`: colour 3.7 dB, shape 5.0 dB apart
- `relay.already` and `shutter.finds`: colour 3.7 dB, shape 5.0 dB apart
- `gate.claws` and `rifle.shot`: colour 3.9 dB, shape 5.0 dB apart
- `animal.step:triceratops` and `jeep.door`: colour 3.9 dB, shape 5.0 dB apart

### Louder than they deserve (308)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `animal.call:velociraptor` is 21.9 LU over `field.skiff` (and 16 more)
- `pack.chitter` is 26.0 LU over `field.skiff` (and 35 more)
- `pack.chitter@4m` is 10.5 LU over `way.straw` (and 0 more)
- `pack.chitter@20m` is 18.2 LU over `field.skiff` (and 5 more)
- `pack.chitter:leap` is 10.7 LU over `way.straw` (and 0 more)
- `big.call:triceratops:20s` is 12.4 LU over `way.straw` (and 2 more)
- `big.call:triceratops:35s` is 6.7 LU over `way.straw` (and 0 more)
- `big.call:tyrannosaurus:20s` is 12.8 LU over `way.straw` (and 2 more)
- `big.call:tyrannosaurus:35s` is 5.1 LU over `way.straw` (and 0 more)
- `animal.near:triceratops` is 8.6 LU over `way.straw` (and 0 more)
- `animal.hurt:velociraptor` is 20.6 LU over `field.skiff` (and 11 more)
- `pack.cry` is 9.6 LU over `way.straw` (and 0 more)
- `pack.wound` is 22.1 LU over `field.skiff` (and 16 more)
- `pack.wound@60m` is 18.6 LU over `field.skiff` (and 7 more)
- `pack.flee` is 18.3 LU over `field.skiff` (and 6 more)
- `animal.flinch:triceratops` is 22.8 LU over `field.skiff` (and 19 more)
- `animal.flinch:stegosaurus` is 22.4 LU over `field.skiff` (and 19 more)
- `animal.flinch:tyrannosaurus` is 21.5 LU over `field.skiff` (and 14 more)
- `animal.settle:stegosaurus` is 17.7 LU over `field.skiff` (and 5 more)
- `animal.charge:triceratops` is 9.4 LU over `way.straw` (and 0 more)
- `animal.die:velociraptor` is 24.0 LU over `field.skiff` (and 25 more)
- `animal.step:triceratops` is 26.5 LU over `field.balloon` (and 78 more)
- `animal.step:triceratops:limp` is 25.6 LU over `field.balloon` (and 67 more)
- `animal.step:scatter` is 10.7 LU over `field.balloon` (and 8 more)
- `job.horn` is 9.7 LU over `way.straw` (and 0 more)
- `job.done` is 21.5 LU over `field.skiff` (and 14 more)
- `night.siren` is 12.3 LU over `way.straw` (and 2 more)
- `night.siren:200m` is 9.2 LU over `way.straw` (and 0 more)
- `relay.breaker` is 21.7 LU over `field.skiff` (and 16 more)
- `relay.already` is 21.6 LU over `field.balloon` (and 29 more)
- `station.dead` is 19.2 LU over `field.balloon` (and 24 more)
- `rack.empty` is 18.0 LU over `field.balloon` (and 19 more)
- `rack.full` is 17.9 LU over `field.balloon` (and 19 more)
- `door.open@0.5` is 19.2 LU over `field.balloon` (and 24 more)
- `station.save` is 20.5 LU over `field.balloon` (and 24 more)
- `door.barred` is 21.0 LU over `field.balloon` (and 26 more)
- `gate.bell` is 21.9 LU over `field.skiff` (and 16 more)
- `gate.roll` is 23.2 LU over `field.skiff` (and 22 more)
- `gate.slam` is 17.4 LU over `way.straw` (and 11 more)
- `gate.claws` is 15.0 LU over `way.straw` (and 2 more)
- `door.open` is 24.6 LU over `field.skiff` (and 28 more)
- `rifle.dry` is 11.4 LU over `way.straw` (and 1 more)
- `pistol.lock` is 13.7 LU over `way.straw` (and 2 more)
- `pistol.take` is 19.6 LU over `field.balloon` (and 24 more)
- `gun.draw` is 19.6 LU over `field.skiff` (and 9 more)
- `map.up` is 19.8 LU over `field.balloon` (and 24 more)
- `map.down` is 21.2 LU over `field.balloon` (and 33 more)
- `map.pencil` is 21.2 LU over `field.balloon` (and 27 more)
- `wreck.creak` is 19.2 LU over `field.skiff` (and 8 more)
- `rifle.reload` is 22.6 LU over `field.balloon` (and 34 more)
- `rack.take:6` is 22.3 LU over `field.balloon` (and 32 more)
- `step.walk` is 9.8 LU over `field.balloon` (and 6 more)
- `step.sprint` is 19.4 LU over `field.balloon` (and 24 more)
- `step.bump` is 22.4 LU over `field.balloon` (and 33 more)
- `step.bump.gate` is 22.7 LU over `field.balloon` (and 35 more)
- `step.bump.water` is 21.3 LU over `field.balloon` (and 27 more)
- `step.bump.fence` is 24.2 LU over `field.balloon` (and 50 more)
- `step.bump.wall` is 24.8 LU over `field.balloon` (and 57 more)
- `step.bump.post` is 23.5 LU over `field.balloon` (and 43 more)
- `step.bump.metal` is 21.2 LU over `field.balloon` (and 27 more)
- `step.bump.glass` is 22.1 LU over `field.balloon` (and 32 more)
- `step.bump.rail` is 24.2 LU over `field.balloon` (and 49 more)
- `step.bump.table` is 21.8 LU over `field.balloon` (and 31 more)
- `step.bump.locked` is 27.3 LU over `field.balloon` (and 88 more)
- `player.wake` is 24.7 LU over `field.skiff` (and 28 more)
- `member.step` is 7.3 LU over `way.straw` (and 0 more)
- `member.die` is 18.9 LU over `field.skiff` (and 8 more)
- `player.mend.station` is 21.4 LU over `field.skiff` (and 14 more)
- `player.mend.quiet` is 18.5 LU over `field.skiff` (and 7 more)
- `member.boot` is 22.0 LU over `field.skiff` (and 16 more)
- `animal.turn:velociraptor` is 10.2 LU over `way.straw` (and 0 more)
- `animal.fall:triceratops` is 12.9 LU over `way.straw` (and 2 more)
- `radio.rollCall` is 22.2 LU over `field.balloon` (and 32 more)
- `radio.rollCall:0` is 19.5 LU over `field.balloon` (and 24 more)
- `contain.failed` is 8.2 LU over `way.straw` (and 0 more)
- `sting.ending` is 23.8 LU over `field.skiff` (and 25 more)
- `gate.clack` is 20.4 LU over `field.balloon` (and 24 more)
- `hatch.handle:0` is 24.8 LU over `field.balloon` (and 57 more)
- `hatch.handle:1` is 21.1 LU over `field.balloon` (and 26 more)
- `door.plate` is 25.7 LU over `field.balloon` (and 69 more)
- `hatch.ratchet` is 20.6 LU over `field.balloon` (and 24 more)
- `hatch.ajar` is 20.0 LU over `field.skiff` (and 9 more)
- `hatch.open` is 28.7 LU over `field.skiff` (and 54 more)
- `ladder.climb` is 18.4 LU over `field.balloon` (and 21 more)
- `room.hum` is 24.1 LU over `field.balloon` (and 77 more)
- `jeep.bell` is 23.4 LU over `field.skiff` (and 24 more)
- `jeep.door` is 26.5 LU over `field.balloon` (and 78 more)
- `jeep.fits` is 28.3 LU over `field.skiff` (and 53 more)
- `gate.under` is 29.6 LU over `field.skiff` (and 59 more)
- `town.shutter` is 27.0 LU over `field.skiff` (and 42 more)
- `town.door` is 25.3 LU over `field.skiff` (and 32 more)
- `gate.scrapes` is 18.2 LU over `field.skiff` (and 5 more)
- `gate.leans` is 20.1 LU over `field.skiff` (and 9 more)
- `find.tune` is 28.0 LU over `field.balloon` (and 101 more)
- `find.dies` is 23.7 LU over `field.skiff` (and 24 more)
- `find.flare` is 26.8 LU over `field.balloon` (and 132 more)
- `find.lets` is 19.7 LU over `field.balloon` (and 24 more)
- `still.bicycle` is 10.5 LU over `field.skiff` (and 2 more)
- `still.kettle` is 17.5 LU over `field.skiff` (and 5 more)
- `still.swing` is 6.0 LU over `field.skiff` (and 1 more)
- `still.telephone` is 15.2 LU over `field.skiff` (and 4 more)
- `still.telescope` is 5.6 LU over `field.skiff` (and 1 more)
- `still.easel` is 8.3 LU over `field.skiff` (and 2 more)
- `still.gramophone` is 10.7 LU over `field.skiff` (and 2 more)
- `still.tap` is 9.8 LU over `field.skiff` (and 2 more)
- `still.kite` is 16.6 LU over `field.skiff` (and 5 more)
- `still.record` is 19.3 LU over `field.skiff` (and 8 more)
- `still.again` is 18.9 LU over `field.skiff` (and 8 more)
- `field.coat` is 10.0 LU over `field.skiff` (and 2 more)
- `field.washing` is 15.9 LU over `field.skiff` (and 4 more)
- `field.latch` is 8.4 LU over `field.skiff` (and 2 more)
- `field.wire` is 12.9 LU over `field.skiff` (and 3 more)
- `field.doves` is 16.7 LU over `field.skiff` (and 5 more)
- `field.umbrella` is 12.6 LU over `field.skiff` (and 2 more)
- `field.whirls` is 12.9 LU over `field.skiff` (and 3 more)
- `field.cage` is 4.1 LU over `field.skiff` (and 0 more)
- `field.irons` is 8.5 LU over `field.balloon` (and 5 more)
- `field.gives` is 5.0 LU over `field.skiff` (and 0 more)
- `field.falls` is 11.8 LU over `field.skiff` (and 2 more)
- `hall.warm` is 8.0 LU over `way.straw` (and 0 more)
- `hall.wind` is 9.4 LU over `way.straw` (and 0 more)
- `hall.cold` is 3.3 LU over `way.straw` (and 0 more)
- `hall.sea` is 5.9 LU over `way.straw` (and 0 more)
- `hall.cord` is 20.6 LU over `field.skiff` (and 10 more)
- `hall.feed` is 29.5 LU over `field.balloon` (and 122 more)
- `hall.damper` is 31.7 LU over `field.balloon` (and 150 more)
- `hall.hoist` is 25.3 LU over `field.balloon` (and 67 more)
- `hall.beam` is 21.6 LU over `field.skiff` (and 16 more)
- `felt.tread` is 35.6 LU over `field.balloon` (and 288 more)
- `felt.breath` is 30.4 LU over `field.balloon` (and 208 more)
- `animal.shoulders` is 32.9 LU over `field.balloon` (and 247 more)
- `hall.bolts` is 36.2 LU over `field.balloon` (and 199 more)
- `hall.dims` is 30.0 LU over `field.balloon` (and 126 more)
- `hall.lit` is 26.5 LU over `field.skiff` (and 39 more)
- `behind.tooth` is 18.4 LU over `field.balloon` (and 20 more)
- `behind.bears` is 29.3 LU over `field.balloon` (and 120 more)
- `behind.off` is 28.8 LU over `field.balloon` (and 109 more)
- `behind.rain` is 22.7 LU over `field.balloon` (and 52 more)
- `behind.drop` is 28.5 LU over `field.balloon` (and 109 more)
- `behind.leans` is 33.7 LU over `field.balloon` (and 168 more)
- `behind.stamps` is 29.6 LU over `field.skiff` (and 59 more)
- `lid.trot` is 18.1 LU over `field.balloon` (and 19 more)
- `lid.sniffs` is 24.0 LU over `field.balloon` (and 48 more)
- `lid.sneezes` is 26.5 LU over `field.skiff` (and 38 more)
- `lid.rolls` is 23.9 LU over `field.balloon` (and 45 more)
- `lid.touches` is 23.3 LU over `field.skiff` (and 23 more)
- `over.answer` is 38.4 LU over `field.balloon` (and 215 more)
- `far.call` is 31.4 LU over `field.balloon` (and 149 more)
- `over.roof` is 35.8 LU over `field.balloon` (and 288 more)
- `hall.smoke` is 22.8 LU over `field.skiff` (and 19 more)
- `hall.bell` is 26.5 LU over `field.balloon` (and 78 more)
- `crank.torn` is 28.9 LU over `field.balloon` (and 112 more)
- `hall.peep` is 30.7 LU over `field.balloon` (and 142 more)
- `bottle.taken` is 19.4 LU over `field.skiff` (and 9 more)
- `bottle.sucks` is 19.3 LU over `field.balloon` (and 24 more)
- `bottle.butts` is 18.3 LU over `field.skiff` (and 5 more)
- `bottle.empty` is 17.0 LU over `field.skiff` (and 5 more)
- `wire.hum` is 17.2 LU over `field.skiff` (and 5 more)
- `wire.in` is 19.0 LU over `field.skiff` (and 8 more)
- `wire.feels` is 15.7 LU over `field.skiff` (and 4 more)
- `wire.gives` is 26.5 LU over `field.balloon` (and 78 more)
- `wire.stings` is 29.0 LU over `field.balloon` (and 116 more)
- `wire.spits` is 19.5 LU over `field.skiff` (and 9 more)
- `wire.slides` is 4.6 LU over `way.straw` (and 0 more)
- `wire.out` is 31.9 LU over `field.balloon` (and 235 more)
- `wire.relay` is 27.7 LU over `field.balloon` (and 93 more)
- `wire.slat` is 23.6 LU over `field.balloon` (and 43 more)
- `mast.barks` is 30.7 LU over `field.balloon` (and 213 more)
- `mast.dies` is 30.7 LU over `field.balloon` (and 215 more)
- `hall.hooks` is 3.1 LU over `way.straw` (and 0 more)
- `hall.wing` is 4.0 LU over `way.straw` (and 0 more)
- `over.herd` is 31.8 LU over `field.balloon` (and 155 more)
- `over.mother` is 32.3 LU over `field.balloon` (and 157 more)
- `over.looks` is 30.1 LU over `field.balloon` (and 126 more)
- `over.pack` is 28.7 LU over `field.balloon` (and 109 more)
- `over.wings` is 25.9 LU over `field.balloon` (and 72 more)
- `way.paces` is 30.8 LU over `field.balloon` (and 142 more)
- `way.hoist` is 3.9 LU over `way.straw` (and 0 more)
- `way.brood` is 5.4 LU over `way.straw` (and 0 more)
- `way.bells` is 7.9 LU over `way.straw` (and 0 more)
- `way.claw` is 22.4 LU over `field.skiff` (and 19 more)
- `way.gust` is 8.4 LU over `way.straw` (and 0 more)
- `way.scream` is 35.7 LU over `field.balloon` (and 288 more)
- `way.beats` is 23.4 LU over `field.balloon` (and 41 more)
- `way.treads` is 34.0 LU over `field.balloon` (and 263 more)
- `way.scurry` is 17.2 LU over `field.skiff` (and 5 more)
- `way.knock` is 28.5 LU over `field.balloon` (and 108 more)
- `way.tap` is 19.3 LU over `field.skiff` (and 9 more)
- `way.steam` is 31.4 LU over `field.balloon` (and 224 more)
- `way.speaker` is 30.0 LU over `field.balloon` (and 126 more)
- `dinner.squeaks` is 12.8 LU over `field.skiff` (and 3 more)
- `dinner.eats` is 25.6 LU over `field.balloon` (and 111 more)
- `trolley.rolls` is 7.1 LU over `way.straw` (and 0 more)
- `trolley.joint` is 26.0 LU over `field.balloon` (and 74 more)
- `trolley.takes` is 16.1 LU over `field.balloon` (and 16 more)
- `trolley.swings` is 21.0 LU over `field.balloon` (and 25 more)
- `trolley.shrieks` is 7.1 LU over `way.straw` (and 0 more)
- `trolley.aside` is 20.0 LU over `field.balloon` (and 24 more)
- `way.cart` is 24.5 LU over `field.skiff` (and 28 more)
- `way.phone` is 30.6 LU over `field.balloon` (and 137 more)
- `way.breath` is 23.5 LU over `field.skiff` (and 24 more)
- `shutter.falls` is 32.8 LU over `field.skiff` (and 84 more)
- `shutter.screw` is 30.9 LU over `field.balloon` (and 142 more)
- `shutter.finds` is 28.6 LU over `field.skiff` (and 54 more)
- `shutter.bends` is 12.8 LU over `way.straw` (and 2 more)
- `shutter.gives` is 18.5 LU over `way.straw` (and 19 more)
- `mug.breaks` is 33.7 LU over `field.balloon` (and 168 more)
- `eat.shakes` is 23.3 LU over `field.skiff` (and 23 more)
- `eat.swallows` is 30.7 LU over `field.skiff` (and 65 more)
- `lamp.falls` is 27.3 LU over `field.balloon` (and 88 more)
- `jeep.dead` is 22.1 LU over `field.skiff` (and 16 more)
- `jeep.starter` is 21.3 LU over `field.skiff` (and 13 more)
- `jeep.coughs` is 25.4 LU over `field.skiff` (and 34 more)
- `jeep.catches` is 17.5 LU over `way.straw` (and 14 more)
- `jeep.idles` is 28.0 LU over `field.balloon` (and 161 more)
- `jeep.rolls` is 30.5 LU over `field.balloon` (and 210 more)
- `jeep.drives` is 32.8 LU over `field.balloon` (and 247 more)
- `jeep.bites` is 25.5 LU over `field.skiff` (and 34 more)
- `jeep.wipes` is 18.2 LU over `field.balloon` (and 20 more)
- `jeep.verge` is 26.6 LU over `field.skiff` (and 40 more)
- `jeep.horn` is 35.2 LU over `field.balloon` (and 184 more)
- `jeep.brakes` is 16.5 LU over `field.balloon` (and 18 more)
- `jeep.stops` is 13.2 LU over `way.straw` (and 2 more)
- `jeep.cools` is 25.2 LU over `field.balloon` (and 103 more)
- `jeep.struck` is 15.3 LU over `way.straw` (and 4 more)
- `jeep.groans` is 3.3 LU over `way.straw` (and 0 more)
- `jeep.sways` is 12.5 LU over `field.balloon` (and 11 more)
- `jeep.shuts` is 30.7 LU over `field.skiff` (and 65 more)
- `jeep.clicks` is 25.2 LU over `field.balloon` (and 65 more)
- `jeep.grips` is 12.7 LU over `field.balloon` (and 11 more)
- `jeep.mounts` is 16.4 LU over `way.straw` (and 6 more)
- `jeep.treads` is 25.0 LU over `field.balloon` (and 60 more)
- `jeep.springs` is 22.2 LU over `field.skiff` (and 17 more)
- `jeep.claws` is 5.8 LU over `way.straw` (and 0 more)
- `jeep.fogs` is 7.0 LU over `way.straw` (and 0 more)
- `jeep.glass` is 31.8 LU over `field.skiff` (and 74 more)
- `cable.horn` is 14.5 LU over `way.straw` (and 2 more)
- `cable.starts` is 24.6 LU over `field.skiff` (and 28 more)
- `cable.stops` is 25.3 LU over `field.balloon` (and 67 more)
- `cable.dies` is 14.5 LU over `way.straw` (and 2 more)
- `cable.hum` is 20.7 LU over `field.balloon` (and 27 more)
- `cable.idles` is 19.3 LU over `field.balloon` (and 26 more)
- `cable.motor` is 25.1 LU over `field.balloon` (and 63 more)
- `cable.clunk` is 21.1 LU over `field.balloon` (and 27 more)
- `cable.mast` is 19.8 LU over `field.balloon` (and 24 more)
- `cable.creak` is 13.0 LU over `field.balloon` (and 11 more)
- `cable.rung` is 11.6 LU over `field.balloon` (and 10 more)
- `cable.rain` is 9.6 LU over `field.balloon` (and 5 more)
- `fountain.falls` is 20.3 LU over `field.balloon` (and 27 more)
- `lift.wheel` is 22.1 LU over `field.skiff` (and 16 more)
- `lift.lets` is 21.7 LU over `field.skiff` (and 16 more)
- `lift.runs` is 20.8 LU over `field.balloon` (and 24 more)
- `lift.bites` is 5.9 LU over `way.straw` (and 0 more)
- `lift.hangs` is 9.6 LU over `way.straw` (and 0 more)
- `lift.leans` is 17.6 LU over `field.skiff` (and 5 more)
- `lift.tooth` is 16.1 LU over `field.skiff` (and 4 more)
- `lift.lowers` is 20.7 LU over `field.balloon` (and 24 more)
- `lift.lands` is 27.0 LU over `field.skiff` (and 42 more)
- `train.off` is 13.8 LU over `way.straw` (and 2 more)
- `train.bell` is 15.2 LU over `way.straw` (and 4 more)
- `train.sits` is 20.6 LU over `field.skiff` (and 11 more)
- `train.bar` is 7.1 LU over `way.straw` (and 0 more)
- `train.down` is 13.5 LU over `way.straw` (and 2 more)
- `train.snaps` is 21.2 LU over `field.skiff` (and 13 more)
- `train.chain` is 25.5 LU over `field.skiff` (and 34 more)
- `train.rolls` is 23.8 LU over `field.skiff` (and 25 more)
- `train.rush` is 24.4 LU over `field.skiff` (and 28 more)
- `train.falls` is 10.0 LU over `way.straw` (and 0 more)
- `train.brakes` is 9.6 LU over `way.straw` (and 0 more)
- `train.fills` is 23.7 LU over `field.balloon` (and 44 more)
- `train.ready` is 21.5 LU over `field.skiff` (and 14 more)
- `train.creaks` is 19.2 LU over `field.balloon` (and 26 more)
- `pane.struck` is 17.8 LU over `way.straw` (and 14 more)
- `train.wind` is 19.3 LU over `field.balloon` (and 24 more)
- `dart.pop` is 9.3 LU over `way.straw` (and 0 more)
- `dart.reload` is 22.5 LU over `field.balloon` (and 34 more)
- `animal.stumble:velociraptor` is 18.7 LU over `field.skiff` (and 7 more)
- `animal.slur:velociraptor` is 21.5 LU over `field.skiff` (and 14 more)
- `animal.overhead:velociraptor` is 19.3 LU over `field.balloon` (and 24 more)
- `hatch.rumble:velociraptor` is 4.7 LU over `way.straw` (and 0 more)
- `animal.stumble:triceratops` is 27.0 LU over `field.skiff` (and 42 more)
- `animal.slur:triceratops` is 19.3 LU over `field.skiff` (and 9 more)
- `animal.overhead:triceratops` is 30.4 LU over `field.balloon` (and 135 more)
- `hatch.rumble:triceratops` is 5.0 LU over `way.straw` (and 0 more)
- `animal.prowl:velociraptor@10m` is 4.1 LU over `way.straw` (and 0 more)
- `breath.short` is 22.5 LU over `field.balloon` (and 34 more)
- `breath.spent` is 25.0 LU over `field.skiff` (and 29 more)
- `player.hurt:breath` is 19.7 LU over `field.balloon` (and 24 more)
- `stun:triceratops@8m` is 16.9 LU over `way.straw` (and 11 more)
- `stun:triceratops@25m` is 9.4 LU over `way.straw` (and 0 more)
- `way.out@120m` is 7.9 LU over `way.straw` (and 0 more)
- `way.out@30m` is 6.9 LU over `way.straw` (and 0 more)
- `animal.hiss:found` is 15.4 LU over `way.straw` (and 4 more)
- `animal.hiss:roused` is 14.3 LU over `way.straw` (and 2 more)
- `animal.feed:velociraptor` is 23.5 LU over `field.balloon` (and 43 more)
- `animal.tell:velociraptor` is 11.4 LU over `way.straw` (and 1 more)
- `animal.limp:triceratops` is 29.1 LU over `field.balloon` (and 117 more)
- `animal.limp:velociraptor:run` is 25.5 LU over `field.skiff` (and 34 more)
- `pack.follow:3` is 21.9 LU over `field.balloon` (and 31 more)
- `pack.follow@16m:ahead` is 20.4 LU over `field.balloon` (and 24 more)
- `pack.follow@16m:behind` is 22.5 LU over `field.balloon` (and 34 more)
- `pack.rise:2` is 4.8 LU over `way.straw` (and 0 more)
- `relay.hold` is 22.2 LU over `field.balloon` (and 32 more)
- `job:letGo` is 23.3 LU over `field.balloon` (and 40 more)
- `job:0` is 23.1 LU over `field.skiff` (and 22 more)
- `job:1` is 10.8 LU over `way.straw` (and 0 more)
- `job:2` is 10.8 LU over `way.straw` (and 0 more)
- `job:3` is 10.8 LU over `way.straw` (and 0 more)
