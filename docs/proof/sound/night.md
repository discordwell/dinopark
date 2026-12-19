# The night's sounds, measured

Rendered by `node tools/sound/table.ts`: each row alone in the night's space, a placed one 10 m ahead (heard at its own volume), at 44100 Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts `Deserves`).

| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animal.call:velociraptor` | It is coming for you | attention (hostile) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.27 | -8.0 | -29.2 | -25.8 | -21.9 | -21.9 | 1000 | 924 | 5 | `animal.hiss:lured` 0.3 + 3.7 | [png](night/animal.call_velociraptor.png) |
| `pack.chitter` | The whole pack has turned | packAlerted | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.56 | -7.3 | -27.7 | -19.5 | -17.9 | -18.3 | 4000 | 3390 | 210 | `rack.empty` 3.7 + 4.2 | [png](night/pack.chitter.png) |
| `pack.chitter@4m` | It is on you | packAlerted, leap, the opening's raptor 4 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 1.61 | -10.2 | -27.8 | -20.0 | -18.1 | -18.6 | 4000 | 3530 | 50 | `rack.empty` 3.8 + 5.2 | [png](night/pack.chitter@4m.png) |
| `pack.chitter@20m` | They are out there, not near yet | packAlerted, leap, the opening's raptor 20 m off | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 3 | 1.94 | -16.2 | -35.7 | -28.1 | -25.6 | -25.9 | 2000 | 2583 | 110 | `rack.take:6` 3.3 + 7.3 | [png](night/pack.chitter@20m.png) |
| `pack.chitter:leap` | It is in the air | leap | at you | 2 | 1.56 | -7.3 | -27.7 | -19.5 | -17.9 | -18.3 | 4000 | 3390 | 210 | `rack.empty` 3.7 + 4.2 | [png](night/pack.chitter_leap.png) |
| `big.call:triceratops:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 3.78 | -1.2 | -20.1 | -16.3 | -11.5 | -11.8 | 500 | 441 | 461 | `animal.roar:triceratops@0.8` 0.5 + 9.0 | [png](night/big.call_triceratops_10s.png) |
| `big.call:triceratops:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 3.90 | -7.2 | -25.0 | -21.4 | -16.2 | -16.3 | 500 | 497 | 611 | `animal.roar:triceratops@0.8` 1.7 + 8.9 | [png](night/big.call_triceratops_20s.png) |
| `big.call:triceratops:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 3.91 | -13.0 | -30.8 | -27.1 | -21.8 | -21.8 | 500 | 537 | 601 | `animal.roar:triceratops@0.8` 2.5 + 9.0 | [png](night/big.call_triceratops_35s.png) |
| `big.call:tyrannosaurus:10s` | The big one is close | headlineCall (05: the big one calls) | 10 s off at 4.8 m a second: 48 m (05 rule 8: hears horns 200 m off) | 1 | 4.49 | -0.3 | -15.1 | -13.4 | -9.9 | -13.0 | 250 | 168 | 246 | `animal.roar:tyrannosaurus` 0.7 + 7.9 | [png](night/big.call_tyrannosaurus_10s.png) |
| `big.call:tyrannosaurus:20s` | The big one is out, far off | headlineCall (05: the big one calls) | 20 s off at 4.8 m a second: 96 m (05 rule 8: hears horns 200 m off) | 2 | 4.49 | -5.8 | -22.2 | -19.7 | -15.8 | -17.3 | 250 | 247 | 351 | `animal.roar:tyrannosaurus` 2.3 + 7.8 | [png](night/big.call_tyrannosaurus_20s.png) |
| `big.call:tyrannosaurus:35s` | The big one is out, far off | headlineCall (05: the big one calls) | 35 s off at 4.8 m a second: 168 m (05 rule 8: hears horns 200 m off) | 2 | 4.40 | -13.3 | -30.3 | -27.3 | -23.5 | -24.0 | 500 | 376 | 376 | `contain.failed` 2.2 + 7.5 | [png](night/big.call_tyrannosaurus_35s.png) |
| `animal.near:velociraptor` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 2.08 | -2.0 | -23.5 | -17.9 | -14.5 | -15.4 | 63 | 435 | 30 | `player.mend.station` 4.1 + 6.8 | [png](night/animal.near_velociraptor.png) |
| `animal.near:tyrannosaurus` | It is right behind you, and about to strike | R139's tell (its event with gameplay) | a striker out of the frame, 1.5 s before its hit | 1 | 2.19 | -1.5 | -23.0 | -18.3 | -14.6 | -15.6 | 63 | 376 | 366 | `relay.breaker` 5.8 + 5.6 | [png](night/animal.near_tyrannosaurus.png) |
| `animal.roar:tyrannosaurus` | The big one hunts you | strikeStart | the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells) | 1 | 2.87 | -1.3 | -17.5 | -15.5 | -13.5 | -17.2 | 63 | 156 | 130 | `big.call:tyrannosaurus:10s` 0.7 + 7.9 | [png](night/animal.roar_tyrannosaurus.png) |
| `animal.roar:triceratops@0.8` | It is about to charge | windup (charge) | within 6 m of it (TRUCE.blunderMetres) | 2 | 2.37 | -9.3 | -26.5 | -22.2 | -20.3 | -20.6 | 500 | 428 | 371 | `station.save` 4.5 + 2.9 | [png](night/animal.roar_triceratops@0.8.png) |
| `animal.charge:triceratops` | It is running at you | charge | within 6 m of it | 2 | 2.28 | -7.7 | -26.5 | -23.5 | -19.1 | -20.9 | 250 | 184 | 962 | `animal.fall:triceratops` 2.1 + 6.7 | [png](night/animal.charge_triceratops.png) |
| `animal.die:velociraptor` | That one is dead now | actorDown | a shot reaches 72 m (AMMO.rangeCells) | 3 | 1.49 | -3.9 | -27.0 | -23.1 | -19.8 | -19.8 | 1000 | 716 | 236 | `animal.turn:velociraptor` 2.7 + 7.1 | [png](night/animal.die_velociraptor.png) |
| `animal.step:triceratops` | Something heavy walks there | the view, each footfall | the view | 4 | 1.36 | -9.8 | -26.3 | -24.2 | -20.0 | -21.7 | 250 | 171 | 5 | `player.hurt` 4.0 + 6.4 | [png](night/animal.step_triceratops.png) |
| `step.sprint:scatter@0.3` | Small things fled your noise | scatter | each small one in a loud act's reach | 5 | 0.95 | -22.5 | -45.8 | -40.1 | -36.4 | -37.5 | 4000 | 2145 | 30 | `member.rifle` 4.9 + 8.3 | [png](night/step.sprint_scatter@0.3.png) |
| `job.horn` | It called a pack. Get ready | noise (relay): one blast, one pack | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 2.04 | -12.8 | -26.3 | -21.6 | -18.8 | -19.2 | 250 | 402 | 241 | `sting.ending` 4.4 + 4.6 | [png](night/job.horn.png) |
| `job.done` | A job done; the door counted it | jobPulled | at the lever; the bolt at the shelter | 3 | 3.18 | -12.0 | -27.7 | -24.3 | -22.3 | -22.4 | 1000 | 441 | 246 | `job:1` 3.5 + 6.8 | [png](night/job.done.png) |
| `night.siren` | The last one. Go home, and it is waiting | lastSocket | everywhere: it wakes the packs on your way home (05 rule 11) | 2 | 12.60 | -9.0 | -23.8 | -19.8 | -16.2 | -16.3 | 1000 | 741 | 1804 | `job:0` 7.8 + 4.6 | [png](night/night.siren.png) |
| `night.siren:200m` | The last one, from far off: go home, that way | lastSocket | everywhere (VOICES.siren.law) | 2 | 12.64 | -11.3 | -26.2 | -22.3 | -19.3 | -19.3 | 1000 | 719 | 1799 | `job:0` 7.8 + 4.4 | [png](night/night.siren_200m.png) |
| `relay.breaker` | The power is on now | relayOn | at the box | 3 | 2.13 | -10.5 | -29.2 | -28.1 | -22.1 | -24.6 | 63 | 161 | 15 | `animal.fall:triceratops` 5.6 + 4.0 | [png](night/relay.breaker.png) |
| `relay.already` | This one is already on | relayAlreadyOn | at the box | 4 | 1.43 | -14.0 | -32.1 | -28.1 | -24.9 | -28.1 | 125 | 185 | 10 | `player.hurt` 3.5 + 6.3 | [png](night/relay.already.png) |
| `station.dead` | No power here | stationDead | at the station | 4 | 0.92 | -8.2 | -37.2 | -30.0 | -27.3 | -27.8 | 4000 | 3505 | 5 | `pack.chitter` 0.5 + 16.1 | [png](night/station.dead.png) |
| `rack.empty` | Nothing left to take here | rackEmpty | at the station | 4 | 1.45 | -18.0 | -36.8 | -28.4 | -25.5 | -26.0 | 4000 | 3041 | 135 | `pack.chitter:leap` 3.7 + 4.2 | [png](night/rack.empty.png) |
| `door.open@0.5` | A door opens | saved (with station.save) | at the station | 4 | 1.82 | -17.4 | -34.4 | -30.8 | -27.3 | -31.3 | 63 | 143 | 366 | `relay.already` 2.3 + 8.9 | [png](night/door.open@0.5.png) |
| `station.save` | Safe here; you will wake here | saved | at the station | 4 | 2.42 | -19.8 | -32.7 | -29.1 | -26.0 | -31.8 | 125 | 173 | 421 | `animal.roar:triceratops@0.8` 4.5 + 2.9 | [png](night/station.save.png) |
| `door.barred` | Locked. Not yet | doorBarred | at your hand | 4 | 1.16 | -16.2 | -32.9 | -27.5 | -25.5 | -25.8 | 1000 | 995 | 125 | `member.hit` 5.2 + 7.7 | [png](night/door.barred.png) |
| `door.open` | The way out is open | doorOpen | at your hand | 3 | 1.45 | -9.9 | -25.8 | -22.0 | -19.2 | -23.0 | 63 | 150 | 351 | `player.die` 3.9 + 7.7 | [png](night/door.open.png) |
| `rifle.shot` | You fired. Everything heard | shot | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.73 | -0.6 | -18.0 | -15.1 | -10.1 | -15.2 | 63 | 119 | 5 | `player.hurt` 5.8 + 4.8 | [png](night/rifle.shot.png) |
| `rifle.dry` | Empty | dryFire | at your hand | 3 | 0.97 | -14.8 | -30.6 | -23.5 | -21.7 | -21.9 | 2000 | 1575 | 45 | `door.barred` 6.8 + 6.4 | [png](night/rifle.dry.png) |
| `rifle.reload` | Rounds into the rifle | refilled (armed), reloaded (armed) | at your hand | 4 | 0.88 | -12.1 | -32.0 | -26.5 | -23.9 | -24.2 | 2000 | 2295 | 5 | `animal.tell:velociraptor` 1.4 + 13.9 | [png](night/rifle.reload.png) |
| `rack.take:6` | Six rounds into the rifle | refilled (05: with the rounds taken) | at your hand | 4 | 2.06 | -13.2 | -33.0 | -26.5 | -23.9 | -24.3 | 4000 | 3378 | 1082 | `animal.tell:velociraptor` 2.0 + 8.4 | [png](night/rack.take_6.png) |
| `flare.throw` | You threw a flare | flareThrown | lands 12 m ahead | 4 | 0.91 | -11.0 | -30.9 | -25.1 | -24.0 | -24.2 | 500 | 737 | 135 | `animal.turn:velociraptor` 3.8 + 9.8 | [png](night/flare.throw.png) |
| `flare.burn@0.7` | Your flare burns over there | flareThrown | wakes a pack 72 m off (TRUCE.noise.flare) | 4 | 3.60 | -25.5 | -37.8 | -30.7 | -30.0 | -32.4 | 8000 | 8273 | 100 | `relay.hold` 19.3 + 2.0 | [png](night/flare.burn@0.7.png) |
| `step.walk` | You are walking | footstep (walk) | no animal hears a walk | 5 | 0.74 | -25.1 | -42.1 | -36.7 | -36.7 | -41.5 | 125 | 214 | 0 | `step.sprint` 1.7 + 0.8 | [png](night/step.walk.png) |
| `step.sprint` | You are running, and heard | footstep (sprint) | wakes a pack 36 m off (TRUCE.noise.sprint) | 4 | 0.85 | -15.3 | -34.9 | -30.6 | -28.9 | -32.7 | 125 | 258 | 15 | `step.walk` 1.7 + 0.8 | [png](night/step.sprint.png) |
| `step.bump` | Something is in the way | blocked (solid, walking) | at your feet | 4 | 0.98 | -12.6 | -29.5 | -24.8 | -24.1 | -30.5 | 125 | 130 | 35 | `animal.step:triceratops` 4.4 + 9.6 | [png](night/step.bump.png) |
| `step.bump.water` | Water: no way on here | blocked (water, walking) | at your feet | 4 | 1.16 | -16.6 | -33.8 | -27.2 | -25.2 | -25.3 | 2000 | 1597 | 155 | `animal.hiss:lured` 5.0 + 7.7 | [png](night/step.bump.water.png) |
| `step.crouch` | You are creeping | footstep (crouch) | seen at half the distance (HUNTER_SIGHT.crouchShare 0.5) | 5 | 1.01 | -40.9 | -55.5 | -50.6 | -50.6 | -56.4 | 125 | 178 | 0 | `step.walk` 3.9 + 0.1 | [png](night/step.crouch.png) |
| `player.die` | You are dead | hit (you) | you | 1 | 1.51 | -6.0 | -23.3 | -18.8 | -15.9 | -19.2 | 63 | 192 | 271 | `player.wake` 2.0 + 9.4 | [png](night/player.die.png) |
| `player.wake` | You are back | reloaded | you | 3 | 1.65 | -7.7 | -24.7 | -21.5 | -19.1 | -21.5 | 63 | 177 | 611 | `player.die` 2.0 + 9.4 | [png](night/player.wake.png) |
| `member.step` | A man steps in front of you | steppedIn | beside you | 2 | 1.55 | -10.7 | -29.5 | -23.5 | -21.3 | -21.5 | 500 | 646 | 180 | `member.die` 3.4 + 9.1 | [png](night/member.step.png) |
| `member.hit` | He took it for you | hit (a member) | beside you | 1 | 1.25 | -2.9 | -17.6 | -14.7 | -11.9 | -16.0 | 63 | 180 | 65 | `player.hurt` 3.9 + 6.0 | [png](night/member.hit.png) |
| `member.die` | He is dead | hit (a member, died), after member.hit | beside you | 3 | 2.58 | -16.1 | -34.7 | -31.5 | -24.9 | -25.1 | 1000 | 1030 | 50 | `player.mend.quiet` 2.5 + 8.6 | [png](night/member.die.png) |
| `player.hurt` | You are hurt: the next one kills | hurt | you | 1 | 1.42 | -7.0 | -19.2 | -18.3 | -14.1 | -23.6 | 63 | 99 | 25 | `relay.already` 3.5 + 6.3 | [png](night/player.hurt.png) |
| `player.mend.station` | Safe here, and whole again | mended (station) | you, in a lit station | 3 | 1.85 | -13.9 | -29.3 | -25.6 | -23.3 | -25.2 | 125 | 278 | 165 | `station.save` 5.1 + 4.7 | [png](night/player.mend.station.png) |
| `player.mend.quiet` | You have your breath back | mended (quiet), and a man's scene ending | you, after 60 s with nothing landing | 3 | 2.96 | -14.6 | -32.0 | -27.3 | -22.9 | -23.2 | 1000 | 989 | 306 | `member.die` 2.5 + 8.6 | [png](night/player.mend.quiet.png) |
| `member.rifle` | One of yours fired, there | guardSaves (his first shot, from shotFrom) | a shot wakes a pack 48 m off (TRUCE.noise.shot; 05: 48 m) | 1 | 1.15 | -0.5 | -23.6 | -18.9 | -14.9 | -17.6 | 125 | 389 | 5 | `rifle.shot` 6.0 + 4.8 | [png](night/member.rifle.png) |
| `member.boot` | Someone running in | guardSaves (his run) | beside you | 3 | 1.13 | -8.3 | -27.5 | -26.2 | -21.8 | -36.7 | 125 | 110 | 5 | `step.crouch` 4.0 + 6.4 | [png](night/member.boot.png) |
| `animal.turn:velociraptor` | It turned off you, onto him | guardSaves (it turns) | at you | 2 | 1.20 | -2.0 | -25.0 | -20.8 | -18.3 | -18.8 | 1000 | 668 | 5 | `animal.die:velociraptor` 2.7 + 7.1 | [png](night/animal.turn_velociraptor.png) |
| `animal.fall:triceratops` | It is down | guardSaves (a large animal, at both down) | beside you | 2 | 2.54 | -1.7 | -22.3 | -20.5 | -15.6 | -17.6 | 250 | 178 | 321 | `animal.charge:triceratops` 2.1 + 6.7 | [png](night/animal.fall_triceratops.png) |
| `animal.rise:triceratops` | It is getting up | the scene: a stunned animal, its last SAVE.riseSeconds | where it lies | 1 | 5.23 | -1.2 | -19.2 | -16.9 | -11.7 | -13.2 | 250 | 234 | 1102 | `stun:triceratops@8m` 1.0 + 6.7 | [png](night/animal.rise_triceratops.png) |
| `radio.rollCall` | Three of yours answering | rollCall | your radio | 4 | 2.35 | -19.4 | -32.0 | -27.4 | -25.8 | -25.9 | 1000 | 1428 | 10 | `rack.take:6` 5.3 + 13.3 | [png](night/radio.rollCall.png) |
| `radio.rollCall:0` | One of yours not answering | rollCall (a man taken or not answering) | your radio | 4 | 2.23 | -20.9 | -36.8 | -33.9 | -27.0 | -27.1 | 2000 | 1674 | 5 | `animal.tell:velociraptor` 4.4 + 9.1 | [png](night/radio.rollCall_0.png) |
| `contain.failed` | The contain has failed | containFailed | you | 2 | 3.02 | -11.7 | -26.2 | -23.4 | -20.3 | -20.4 | 250 | 362 | 296 | `big.call:tyrannosaurus:35s` 2.2 + 7.5 | [png](night/contain.failed.png) |
| `sting.ending` | It is over | ended | you | 3 | 2.72 | -12.7 | -27.6 | -23.2 | -20.0 | -20.4 | 250 | 293 | 291 | `job.horn` 4.4 + 4.6 | [png](night/sting.ending.png) |
| `player.hurt:breath` | You are hurt, still: the next one kills | the scene: hurt (BreachState.hurt) | you, until you mend | 4 | 19.88 | -18.4 | -37.9 | -34.6 | -30.6 | -30.8 | 500 | 541 | 3894 | `contain.failed` 2.3 + 8.7 | [png](night/player.hurt_breath.png) |
| `save:saveSide:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 6.73 | 0.0 | -22.4 | -17.5 | -12.8 | -15.3 | 125 | 273 | 2240 | `save:saveShoulder:velociraptor` 0.6 + 1.8 | [png](night/save_saveSide_velociraptor.png) |
| `save:saveShoulder:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 6.73 | -0.5 | -22.6 | -17.9 | -12.8 | -15.3 | 125 | 262 | 2235 | `save:saveSide:velociraptor` 0.6 + 1.8 | [png](night/save_saveShoulder_velociraptor.png) |
| `save:saveAhead:velociraptor` | One of yours saved you, and died with it | guardSaves | in front of you | 1 | 6.73 | -0.4 | -22.2 | -17.2 | -12.8 | -15.3 | 125 | 265 | 2235 | `save:saveSide:velociraptor` 0.2 + 2.3 | [png](night/save_saveAhead_velociraptor.png) |
| `save:large:triceratops` | One of yours saved you; it is down, not dead | guardSaves | in front of you | 1 | 6.73 | 0.0 | -20.3 | -16.4 | -12.1 | -14.9 | 63 | 211 | 2240 | `save:saveShoulder:velociraptor` 2.3 + 5.6 | [png](night/save_large_triceratops.png) |
| `stun:triceratops@8m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 8 m behind you | 2 | 21.67 | -1.9 | -22.7 | -22.4 | -14.4 | -15.9 | 63 | 183 | 341 | `stun:triceratops@25m` 0.5 + 2.9 | [png](night/stun_triceratops@8m.png) |
| `stun:triceratops@25m` | It is down, breathing; then getting up | the scene: a stunned animal (Actor.mode stunned, its timer) | 25 m behind you | 2 | 21.83 | -9.1 | -30.6 | -29.4 | -19.7 | -21.3 | 63 | 181 | 331 | `stun:triceratops@8m` 0.5 + 2.9 | [png](night/stun_triceratops@25m.png) |
| `animal.hiss:found` | It has seen you. Freeze or back off | attention (warning), and the view repeating it | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 0.89 | -13.4 | -38.7 | -33.4 | -31.6 | -31.8 | 1000 | 1036 | 296 | `member.die` 0.8 + 15.6 | [png](night/animal.hiss_found.png) |
| `animal.hiss:roused` | Something loud woke it, and it is up | attention (warning) after a loud act, and the view repeating it | wakes packs 72 m off (TRUCE.noise.relay; 05: 48 m) | 2 | 1.82 | -4.8 | -22.7 | -16.0 | -13.9 | -15.2 | 1000 | 1965 | 10 | `pack.chitter@20m` 8.3 + 3.9 | [png](night/animal.hiss_roused.png) |
| `animal.feed:velociraptor` | Something is eating over there | the scene: a pack feeding, heads down | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 4 | 7.16 | -9.2 | -34.8 | -30.7 | -23.0 | -25.0 | 63 | 249 | 3102 | `save:saveAhead:velociraptor` 3.4 + 12.5 | [png](night/animal.feed_velociraptor.png) |
| `animal.tell:velociraptor` | It leaps this very second | the scene: a raptor crouched to leap | at you | 2 | 1.69 | -6.6 | -28.8 | -22.5 | -19.5 | -19.9 | 2000 | 2579 | 95 | `rack.take:6` 2.0 + 8.4 | [png](night/animal.tell_velociraptor.png) |
| `relay.hold` | Keep holding: it is working | the scene: a hold counting, half held | at the box | 4 | 5.98 | -15.9 | -26.0 | -24.4 | -24.3 | -29.5 | 125 | 147 | 311 | `big.call:tyrannosaurus:10s` 4.9 + 5.9 | [png](night/relay.hold.png) |
| `job:letGo` | Let go: the pull kept, stopped | the scene: a hold that stops short (holding null, no jobPulled) | at the lever | 4 | 3.53 | -11.6 | -30.9 | -28.8 | -23.2 | -29.0 | 125 | 176 | 1584 | `stun:triceratops@25m` 3.9 + 6.8 | [png](night/job_letGo.png) |
| `job:0` | Pulled home, and nothing is coming | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 3 | 8.03 | -11.7 | -27.3 | -23.9 | -20.6 | -22.3 | 125 | 231 | 2410 | `big.call:tyrannosaurus:20s` 4.9 + 5.6 | [png](night/job_0.png) |
| `job:1` | Pulled home; one pack called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 7.98 | -6.6 | -25.6 | -21.7 | -17.7 | -18.0 | 125 | 301 | 4646 | `job.done` 3.5 + 6.8 | [png](night/job_1.png) |
| `job:2` | Pulled home; 2 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 11.98 | -6.6 | -26.1 | -21.8 | -17.7 | -18.0 | 250 | 348 | 4646 | `job.done` 4.1 + 6.8 | [png](night/job_2.png) |
| `job:3` | Pulled home; 3 packs called, each answering | the scene: a 3 s hold; jobPulled; noise (relay) a blast | the horn calls packs within 48 m (JOB.earshotMetres) | 2 | 15.98 | -6.6 | -26.3 | -22.0 | -17.7 | -18.0 | 250 | 384 | 4646 | `job.done` 4.3 + 6.9 | [png](night/job_3.png) |
| `margin:hiss-24m` | A pack that has seen you, over the night | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -19.1 | -39.3 | -37.6 | -28.0 | -28.5 | 500 | 273 | 14157 |  | [png](night/margin_hiss-24m.png) |
| `margin:bed-24m` | The night with that pack silent | attention (warning) | sees you 18 m off in the dark, 36 m lit (HUNTER_SIGHT) | 2 | 18.93 | -19.1 | -39.3 | -37.7 | -28.0 | -28.5 | 500 | 268 | 14157 |  | [png](night/margin_bed-24m.png) |
| `animal.hiss:lured` | A flare draws them: they call as they go to it | attention (warning) after a flare (r82) | a flare draws them 72 m off | 4 | 1.28 | -8.3 | -28.3 | -23.9 | -20.7 | -20.7 | 1000 | 915 | 10 | `animal.call:velociraptor` 0.3 + 3.7 | [png](night/animal.hiss_lured.png) |
| `mask:siren+call:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.55 | -0.9 | -22.4 | -18.1 | -11.6 | -11.9 | 500 | 464 | 1969 |  | [png](night/mask_siren_call_triceratops.png) |
| `mask:siren-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 7.68 | -9.2 | -24.5 | -20.4 | -16.4 | -16.5 | 1000 | 726 | 1729 |  | [png](night/mask_siren-alone_triceratops.png) |
| `mask:call-alone:triceratops` | The big one calling through the siren | 05: lastSocket and the big one at the shelter | the siren at the shelter, the call 10 s off | 1 | 3.78 | -0.8 | -20.2 | -16.6 | -11.7 | -12.0 | 500 | 442 | 416 |  | [png](night/mask_call-alone_triceratops.png) |
| `bed:night` | The night, nothing happening | outside at night | everywhere | 5 | 39.93 | -17.5 | -38.9 | -36.4 | -27.8 | -28.3 | 500 | 383 | 14157 |  | [png](night/bed_night.png) |
| `bed:floor` | The night's floor | outside at night | everywhere | 5 | 39.97 | -31.0 | -44.8 | -44.9 | -41.9 | -43.9 | 63 | 150 | 1148 |  | [png](night/bed_floor.png) |
| `bed:wind` | The night's wind | outside at night | everywhere | 5 | 39.93 | -29.1 | -43.7 | -41.9 | -38.1 | -39.1 | 250 | 301 | 4746 |  | [png](night/bed_wind.png) |
| `bed:insects` | The night's insects | outside at night | everywhere | 5 | 39.92 | -25.7 | -47.5 | -40.8 | -35.8 | -36.5 | 4000 | 4426 | 1288 |  | [png](night/bed_insects.png) |
| `bed:calls` | The night's calls | outside at night | everywhere | 5 | 22.49 | -17.8 | -41.2 | -30.9 | -28.2 | -28.7 | 500 | 382 | 812 |  | [png](night/bed_calls.png) |

### Pairs a person could confuse (9)

Two rows whose third-octave profiles differ by less than 4 dB on average (colour) and whose loudness every 20 ms from their starts differs by less than 5 dB on average (shape) over the 20 ms steps where either is within 20 dB of its loudest (the sound, not the night's reverb after it), both floored at -30 dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss) are not compared.

- `save:saveSide:velociraptor` and `save:saveShoulder:velociraptor`: colour 0.6 dB, shape 1.8 dB apart
- `step.walk` and `step.sprint`: colour 1.7 dB, shape 0.8 dB apart
- `save:saveSide:velociraptor` and `save:saveAhead:velociraptor`: colour 0.2 dB, shape 2.3 dB apart
- `save:saveShoulder:velociraptor` and `save:saveAhead:velociraptor`: colour 0.7 dB, shape 2.6 dB apart
- `stun:triceratops@8m` and `stun:triceratops@25m`: colour 0.5 dB, shape 2.9 dB apart
- `animal.call:velociraptor` and `animal.hiss:lured`: colour 0.3 dB, shape 3.7 dB apart
- `step.walk` and `step.crouch`: colour 3.9 dB, shape 0.1 dB apart
- `pack.chitter:leap` and `rack.empty`: colour 3.7 dB, shape 4.2 dB apart
- `pack.chitter` and `rack.empty`: colour 3.7 dB, shape 4.2 dB apart

### Louder than they deserve (33)

A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.

- `animal.call:velociraptor` is 9.7 LU over `animal.hiss:found` (and 0 more)
- `pack.chitter` is 13.7 LU over `animal.hiss:found` (and 3 more)
- `pack.chitter@20m` is 6.0 LU over `animal.hiss:found` (and 0 more)
- `animal.die:velociraptor` is 11.8 LU over `animal.hiss:found` (and 1 more)
- `animal.step:triceratops` is 11.5 LU over `animal.hiss:found` (and 4 more)
- `job.done` is 9.3 LU over `animal.hiss:found` (and 0 more)
- `relay.breaker` is 9.5 LU over `animal.hiss:found` (and 0 more)
- `relay.already` is 6.7 LU over `animal.hiss:found` (and 0 more)
- `station.dead` is 4.2 LU over `animal.hiss:found` (and 0 more)
- `rack.empty` is 6.1 LU over `animal.hiss:found` (and 0 more)
- `door.open@0.5` is 4.2 LU over `animal.hiss:found` (and 0 more)
- `station.save` is 5.5 LU over `animal.hiss:found` (and 0 more)
- `door.barred` is 6.1 LU over `animal.hiss:found` (and 0 more)
- `door.open` is 12.4 LU over `animal.hiss:found` (and 1 more)
- `rifle.dry` is 9.9 LU over `animal.hiss:found` (and 0 more)
- `rifle.reload` is 7.7 LU over `animal.hiss:found` (and 0 more)
- `rack.take:6` is 7.7 LU over `animal.hiss:found` (and 0 more)
- `flare.throw` is 7.6 LU over `animal.hiss:found` (and 0 more)
- `step.bump` is 7.5 LU over `animal.hiss:found` (and 0 more)
- `step.bump.water` is 6.3 LU over `animal.hiss:found` (and 0 more)
- `player.wake` is 12.5 LU over `animal.hiss:found` (and 1 more)
- `member.die` is 6.7 LU over `animal.hiss:found` (and 0 more)
- `player.mend.station` is 8.3 LU over `animal.hiss:found` (and 0 more)
- `player.mend.quiet` is 8.7 LU over `animal.hiss:found` (and 0 more)
- `member.boot` is 9.8 LU over `animal.hiss:found` (and 0 more)
- `radio.rollCall` is 5.8 LU over `animal.hiss:found` (and 0 more)
- `radio.rollCall:0` is 4.6 LU over `animal.hiss:found` (and 0 more)
- `sting.ending` is 11.6 LU over `animal.hiss:found` (and 1 more)
- `animal.feed:velociraptor` is 8.6 LU over `animal.hiss:found` (and 0 more)
- `relay.hold` is 7.2 LU over `animal.hiss:found` (and 0 more)
- `job:letGo` is 8.3 LU over `animal.hiss:found` (and 0 more)
- `job:0` is 10.9 LU over `animal.hiss:found` (and 0 more)
- `animal.hiss:lured` is 10.9 LU over `animal.hiss:found` (and 2 more)
