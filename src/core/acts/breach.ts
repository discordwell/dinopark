/**
 * Unit `breach-core`. The breach act at 30 Hz (r61 to r94): the bunker and roll call, walking,
 * the rifle, stations, relays, the detail as lives, reloads, the strongpoint and the
 * ending. The animals and the headline come from `stepAnimals` (unit `breach-animals`).
 */
import { leadOf, leadPlaceOf, warmLead } from '../breach/lead.ts'
import type { ActorId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { Actor, ActorAttention, BodyPart, BreachEvent, BreachState, FirstPersonInput, Grazed, Noise, NoiseKind, PlayerState, RoundEnds } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { Advance, BreachAct, EndingAct, GameEvent } from '../../contract/game.ts'
import { doorstepOf, levelColliders } from '../../level/geometry.ts'
import { bigOneHears, jobWakes, sirenWakes } from '../breach/animals/step.ts'
import { packEventsOf, preyOf, stepPackAnimals } from '../breach/animals/pack.ts'
import { standClear } from '../breach/animals/standClear.ts'
import { goesAbout } from '../breach/animals/knowsHim.ts'
import { begunAgain, doneBy } from '../journey/deeds.ts'
import { sameOnes, stepAgain } from '../breach/animals/again.ts'
import { stepQuiet } from '../breach/animals/quiet.ts'
import { bigOneBody } from '../breach/animals/spawn.ts'
import { droppedMetres, hushed, prowls, soundsOf } from '../breach/animals/prowl.ts'
import { haveSeenIt, learnedOf, taught } from '../breach/animals/learned.ts'
import { trailOf } from '../breach/animals/ends.ts'
import { stooped } from '../breach/stoop.ts'
import { bigOneLeavesTheDoor, bigOneStirs, huntsTheNight, stepBigOne, warmHome } from '../breach/animals/bigOneNight.ts'
import { endingCard } from '../breach/ending.ts'
import { followScene, landingNow, lastBiteOf, sceneOf, seeTheFallen, mend, mindedNow, nightLost, playerDied, resolveHits, shielded, spellNow } from '../breach/hits.ts'
import { doorOpen, holdSecondsOf, jobsLeft, wayOut, packsInEarshot, rackAt, rackInReach, rackPoint, refugeDark, relayInReach, relayOnInReach, socketsDone, socketsOf } from '../breach/power.ts'
import { climbs, insideOf, movePlayer, stopAtBodies, stoppedShort } from '../breach/player.ts'
import { underGround, offTheGround } from '../breach/aloft.ts'
import { armWants, goesOnTo, handIsAt, heldFor, usableOf, wantsHold, type Usable } from '../breach/usable.ts'
import { opensChest } from '../breach/keeperChest.ts'
import { punches } from '../breach/timeClock.ts'
import { cableHolds, fallen, hornHeard, humsOf, inCabinLight, stepCables, upStep } from '../breach/ride.ts'
import { seenFromHigh } from '../breach/fromHigh.ts'
import { asTheyHaveHim, hidesInSeat, ridesIt } from '../breach/seat.ts'
import { asideOfTrain, drowned, inBrakeLight, rumblesOf } from '../breach/train.ts'
import { springsAtHim, trainWakes } from '../breach/animals/alongside.ts'
import { bitesAtTrain } from '../breach/animals/atTrain.ts'
import { goesToLook } from '../breach/animals/prowl.ts'
import { shouldered } from '../breach/shoulder.ts'
import { stepCrates } from '../breach/crates.ts'
import { stepFelt } from '../breach/felt.ts'
import { goneNow, outOf, stepTide } from '../breach/tide.ts'
import { stepGlass, thisSide } from '../breach/tunnels.ts'
import { GLASS_NIGHT } from '../data/ownNight.ts'
import { advanceOpening } from '../breach/opening.ts'
import { detailAtDoor } from '../breach/party.ts'
import { pickUpMap, stepMap } from '../breach/map.ts'
import { stepFirstTimes, tellsRoll } from '../breach/firstTimes.ts'
import { stepJokes } from '../breach/houseMovers.ts'
import { bangsNow } from '../breach/animals/knowsHim.ts'
import { phoneSpeaks, pipeAnswers, stepMenHeard } from '../breach/menHeard.ts'
import { inMoon, stepMoon } from '../breach/moon.ts'
import { beginsTheirs, stepOfTheirs } from '../breach/ofTheirs.ts'
import { lifts } from '../breach/phone.ts'
import { looksIn, withScope } from '../breach/scope.ts'
import { stepLeft } from '../journey/byHand.ts'
import { stepStirs } from '../breach/stirs.ts'
import { stepFinds } from '../journey/finds.ts'
import { stepPassing } from '../journey/passing.ts'
import { nightNow, snapshotOf } from '../breach/begunAgain.ts'
import { stepReached } from '../breach/reached.ts'
import { barredUnder, shortOfShut, roomsHold, roomsInput, stepRooms, stepsUp } from '../breach/rooms.ts'
import { atTheWires, stepTerminal } from '../breach/terminal.ts'
import { atLeaf, pensIn } from '../breach/roomPlace.ts'
import { takeBottle, withBottle } from '../breach/bottles.ts'
import { roundYoung, underDin } from '../breach/hallAt.ts'
import { stepBehind } from '../breach/behindHim.ts'
import { stepHallWork } from '../breach/hallWork.ts'
import { roundCart, stepTunnels } from '../breach/tunnelHappens.ts'
import { stepGrates } from '../breach/breaksIn.ts'
import { asideOfHoles } from '../breach/holes.ts'
import { roundSleepers, stepWayIn, wayInput } from '../breach/wayIn.ts'
import { chairOver, stepUnder } from '../breach/underChair.ts'
import { animalsAtGate, atDeckGate } from '../breach/deckGate.ts'
import { rideInput } from '../breach/rails.ts'
import { layTrolley, roundTrolley, stepTrolleys, trolleyStep } from '../breach/trolley.ts'
import { dinnerInput, dinnerStep, roundDinner, stepDinner } from '../breach/dinner.ts'
import { stepPens } from '../breach/animals/holders.ts'
import { armUnderMap, drawOther, heldMapInput, knocksMap, mapNightOn, mapUpNow, nothingAfterHim, outAtTheGate, stepMapNight } from '../breach/mapNight.ts'
import { passGate, stepLeave, throughTheGap, underGate } from '../breach/gateLeave.ts'
import { lockedBehind, stepsInto, stepThrough, through, wentThrough } from '../journey/gates.ts'
import { stoodBefore } from '../journey/stood.ts'
import { trailOn } from '../breach/shotTrail.ts'
import { byJeeps, crossing, inJeepLight, jeepHolds, jeepStep, motorOf, jeepHeard, stepJeeps, struckBy } from '../journey/jeep.ts'
import { goesOffTheRoad } from '../journey/inTheRoad.ts'
import { stepCarScene } from '../journey/carScenes.ts'
import { atTheJeep } from '../journey/jeepCalls.ts'
import { atTheWindow } from '../journey/jeepWindow.ts'
import { atTheGlass } from '../journey/atTheGlass.ts'
import { doorHeard, hidesHim } from '../journey/shutCar.ts'
import { rackRifle } from '../breach/hands.ts'
import { litAt } from '../breach/sight.ts'
import { inLampLight, inTheLight } from '../breach/wayLamps.ts'
import { keepsPress } from '../breach/keptPress.ts'
import { comingUp, fillsOn, handsInput, pressedOpen, pulledBy, shotCells, sprungBack, stepOwnHands, takeLoose, tryLocked } from '../breach/ownHands.ts'
import { knowsOfOne, stepArm, stepAsked, stepBinding, takeAid } from '../breach/aid.ts'
import { takeFlares, throwFlare } from '../breach/flare.ts'
import { lampBurns, stepLamp } from '../breach/handLamp.ts'
import { byHisOwn, stepField } from '../breach/field.ts'
import { inItsPeace, stepDears } from '../breach/dear.ts'
import { homePlaces, stepHomes } from '../breach/atHome.ts'
import { stepUnasked } from '../breach/unasked.ts'
import { stepPalm } from '../breach/treats.ts'
import { stepYoung } from '../breach/youngOne.ts'
import { knocks } from '../breach/knocker.ts'
import { manNear } from '../breach/hits.ts'
import { offLook } from '../breach/usable.ts'
import { postsOf } from '../breach/posts.ts'
import { BODY_REACH, middleOf, roundMeets, type Seen } from '../breach/nightBody.ts'
import { groundAhead, shotMeets, sightOnMiddle } from '../breach/shot.ts'
import { clear, eyeHeightOf, leavesOnTheWay, roundStop, roundIn, topOfYou, yourEye, youSee } from '../ground/sight.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { footingOf } from '../ground/ways.ts'
import { HEIGHTS } from '../data/ground.ts'
import { ARM, SLIPS } from '../data/ownHands.ts'
import { AGAIN, GRAZE } from '../data/prowl.ts'
import { AMMO, DOOR, HELI_BOARD, HOLDS, JOB, MAP, PLAYER, RACK, WAKE } from '../data/breach.ts'
import { BIG_ONE_NIGHT, FODDER, TRUCE } from '../data/animals.ts'
import { SITE, TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld, tickOf } from '../ids.ts'
import { lineOfSight, raycast } from '../geom/ray.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { drawnActor, drawnBigOne } from '../view/firstPersonView.ts'
import * as exact from '../geom/exactMath.ts'

/** A hold that has run this long has run its full time; sums of tick lengths fall a hair short. */
const HOLD_EPSILON = 1e-9

/** One tick. When the breach ends it moves to the ending act with `endingCard`. */
export function advanceBreach(act: BreachAct, input: FirstPersonInput): Advance {
  const hurries = input.sprint || input.use || input.aim === true
  const { level } = act
  if (act.breach.phase === 'ended') return toEnding(act, [])
  // Round twenty-two (the hitch): a little of the lead's fields each tick, before it asks for them (lead.ts warmLead).
  warmLead(level)
  const events: GameEvent[] = []
  let b: BreachState = { ...act.breach, tick: tickOf(act.breach.tick + 1) }

  // ---- R51: the opening scene, until you pick the map up; the park waits for it
  if (b.opening !== null) {
    warmHome(level)
    const scene = advanceOpening(level, b, input)
    events.push(...scene.events)
    if (!scene.done) return { ok: true, state: { ...act, breach: scene.state }, events }
    return { ok: true, state: { ...act, breach: startSneak(level, scene.state, events) }, events }
  }

  // ---- R222: out through the town's gate, the night closing by itself (GATE_LEAVE): nothing lands, and on the one night your steps are your own (R335)
  if (b.leaving !== undefined && mapNightOn(level)) {
    const left = stepLeave(level, b, b.leaving, events, input)
    return left.done ? end(act, left.state, 'escape', events) : { ok: true, state: { ...act, breach: left.state }, events }
  }

  // ---- R339: through a leg's gate, its leaves shutting behind you: the next leg begins as soon as it is laid (core/journey/legs.ts)
  if (act.journey?.through !== undefined) return { ok: true, state: stepThrough({ ...act, breach: b }, input, events), events }

  // ---- R80: the waking after a death: your input is ignored while the screen shows the death and its red beat
  const waking = b.wokeAt !== undefined && b.tick - b.wokeAt <= Math.round((WAKE.holdSeconds + WAKE.darkSeconds + WAKE.redSeconds) * TICK_HZ)
  // Round nineteen, step 5 (HELI_BOARD): boarding the helicopter, likewise.
  if (waking || b.boarding !== undefined) input = IDLE_INPUT
  // What E was held for is done, and it is down yet: nothing else begins by it (far-7, 2026-12-26: his arm bound, "the hand went over to the SIREN by itself
  // and began to wind: I had not decided to").
  // And what E was put to it stays with: from the stove's damper the same press went on to the siren, and in the stables as he turned round (far-9, 2026-12-27: twice it "began a siren I did not mean to").
  if (input.use && b.useDone !== true && b.hands !== undefined) {
    const at = usableOf(level, b), on = at === null ? null : handIsAt(at)
    if (on !== null && b.useOn === undefined) b = { ...b, useOn: on, useFrom: b.tick }
    else if (on !== null && on !== b.useOn && heldFor(at!) && !goesOnTo(b.useOn!, at!)) b = { ...b, useDone: true }
  } else if (!input.use && b.useOn !== undefined) {
    const { useOn, useFrom, ...free } = b, at = usableOf(level, free), tapped = useFrom !== undefined && b.tick - useFrom <= SLIPS.within * TICK_HZ && b.useDone !== true
    b = free
    // 592: tapped at what wants it held.
    if (tapped && at !== null && b.hands !== undefined && wantsHold(at) && handIsAt(at) === useOn) {
      b = { ...b, hands: { ...b.hands, slips: b.tick } }
      events.push({ kind: 'handSlips' })
    }
  }
  if (b.useDone === true) {
    if (input.use) input = { ...input, use: false }
    else { const { useDone: _let, ...free } = b; b = free }
  }
  // lane/way (08 section 2.2): under the map's night, with the map up you walk and cannot run.
  // lane/no-screen (R238): the gun or its cylinder asked for puts the paper down, and nobody runs with either.
  b = stepLamp(b, input, events)
  const wantsGun = input.fire || input.aim === true
  ;[b, input] = keepsPress(b, input)
  input = dinnerInput(b, rideInput(b, input))
  ;[b, input] = withBottle(level, b, input, events)
  ;[b, input] = withScope(b, input)
  ;[b, input] = fillsOn(level, b, input)
  b = pressedOpen(b, input)
  input = heldMapInput(b, handsInput(b, input))
  // A press at a hatch's wheel turns it as holding it does.
  // R447: with his arm behind a hall's terminal his feet are still, and his head goes round by itself.
  ;[b, input] = atTheWires(level, b, input, input.use && !act.breach.useHeld, events)
  // home/rooms: in a gate, on a ladder or under a lid your feet are not your own (rooms.ts reads what you asked).
  const asked = input
  const stood = roomsInput(b, wayInput(level, b, input))
  input = stepsUp(level, b, stood)
  const lastStep = input !== stood

  // ---- walking (r74, r80), and the strongpoint's door shut until every relay is on (r75; R90: every relay the way out needs)
  // R294: his gondola first: what it carries him by is no step of his.
  b = stepCables(level, b, input, events)
  // R340: and a jeep on the road, with him in it.
  if (b.jeeps !== undefined) b = stepJeeps(level, b, input, input.use ? ((u) => (u?.kind === 'jeep' ? u.use : u?.kind === 'arm' ? 'arm' : null))(usableOf(level, b)) : null, events)
  // R384: and a trolley under the ground.
  if (b.rooms !== undefined && b.player.underground !== null) b = stepTrolleys(level, b, input, input.use && !b.useHeld && b.rooms.move === undefined && usableOf(level, b)?.kind === 'trolley', events)
  const before = b.player
  // R435: and her dinner, under his hands and in her pen.
  if (b.rooms !== undefined) { const u = input.use && underGround(level, b.player) && b.rooms.move === undefined ? usableOf(level, b) : null; b = stepDinner(level, b, input, u?.kind === 'dinner' ? u.part : null, !b.useHeld, wantsGun, events) }
  const moved = trolleyStep(level, b, input, TICK_SECONDS) ?? dinnerStep(level, b, input, TICK_SECONDS) ?? jeepStep(level, b, input, TICK_SECONDS) ?? upStep(level, b, input, TICK_SECONDS) ?? throughTheGap(level, b, input) ?? movePlayer(level, before, input, TICK_SECONDS, b.rooms?.move !== undefined, goneNow(level, b), barredUnder(level, b), !nothingAfterHim(b))
  // Round eleven (BODY): you stop at a living animal's body.
  const free = !underGround(level, moved.player) && moved.player.up === undefined && moved.player.jeep === undefined
  const stopped = free ? byJeeps(b, stopAtBodies(level, before.at, moved.player.at, b.glass === undefined ? b.actors : thisSide(b.actors, b.glass), level.heights === undefined ? undefined : moved.player.feet)) : moved.player.at
  let player = stopped === moved.player.at ? moved.player : { ...moved.player, at: stopped, inside: offTheGround(level, { ...moved.player, at: stopped }) ? null : insideOf(level, stopped) }
  if (b.glass !== undefined) player = asideOfTrain(level, b, player)
  if (b.rooms !== undefined && b.rooms.move === undefined) player = shortOfShut(level, b.rooms, before.at, asideOfHoles(level, b.rooms, before.at, roundTrolley(level, b, before.at, roundDinner(level, b, before.at, roundCart(level, b, before.at, roundSleepers(level, b, before.at, roundYoung(level, b, before.at, atDeckGate(level, b, before.at, player))))))))
  let walkedCells = moved.walkedCells
  const barred = !doorOpen(level, b.relaysOn)
  if (player.inside === level.strongpoint && before.inside !== level.strongpoint && barred) {
    player = { ...player, at: before.at, inside: before.inside, underground: before.underground, walkedMetres: before.walkedMetres }
    walkedCells = 0
  }
  // R233: crouched, your feet are heard too, by you alone (soundsOf).
  if (((player.stance !== 'crouch' || level.prowl !== undefined) && Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) || stepsInto(act, b.tick, before, player)) {
    events.push({ kind: 'footstep', stance: player.stance })
  }
  // R371: his foot has found an edge: he checks.
  if (player.brink !== undefined && before.brink === undefined && player.lip !== undefined) {
    events.push({ kind: 'brink', at: player.at })
    player = { ...player, landed: { at: b.tick, metres: 0.6 } }
  }
  // 2027-01-01: the ground goes from under him, or the rock does not give, and he comes round (turnedBack.ts).
  if (player.turnedBack !== undefined && before.turnedBack === undefined) {
    events.push({ kind: 'turnedBack', by: player.turnedBack.by })
    if (player.turnedBack.by === 'water') player = { ...player, landed: { at: b.tick, metres: 2.4 } }
  }
  const over = player.jeep === undefined ? underGate(level, b, player.at) : null
  if (over !== null && underGate(level, b, before.at) === null) events.push({ kind: 'gateUnder', at: over })
  // Sound's ask of 2026-12-19T03:40Z: a step that went nowhere is heard.
  const stop: ReturnType<typeof stoppedShort> = player.up === undefined && player.jeep === undefined && player.turnedBack === undefined ? stoppedShort(level, before, player, input, TICK_SECONDS) : { stoppedMetres: undefined, bump: null }
  // R213: walked into the town's gate before it opens, it is heard locked.
  const locked = stop.blocker === 'townGate' && b.mapNight?.gateOpens === undefined && b.mapNight?.gateUnlocked === undefined
  // R213 as amended (2026-12-22; the cold check: a moat pen's concrete wall sounded as "a wire fence shaking").
  const walled = stop.pen !== undefined && act.park.pens.find((p) => p.id === stop.pen)?.tier === 3
  // 541: and a keepers' gate in its fence as what hangs there.
  const blocker = walled ? 'penWall' : stop.bump === 'solid' && pensIn(level).some((x) => x.h.hold !== 'out' && atLeaf(x.h.gate, player.at)) ? 'penGate' : stop.blocker
  if (climbs(level, before, player)) events.push({ kind: 'climbs' })
  if (stop.bump !== null) events.push({ kind: 'blocked', stance: player.stance, against: stop.bump, ...(blocker === undefined ? {} : { blocker }), ...(locked ? { locked: true as const } : {}) })
  const { fireHeld: _held, stoppedMetres: _stopped, ...walked } = player
  player = { ...walked, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }), ...(level.prowl === undefined ? {} : stooped(before, player.stance)), cooldown: Math.max(0, before.cooldown - 1) }
  if (level.prowl !== undefined && (player.stance === 'crouch') !== (before.stance === 'crouch')) events.push({ kind: 'stooped', down: player.stance === 'crouch' })
  // home/rooms (R234 to R236, src/core/breach/rooms.ts): the zones' gates, hatches and rooms (the one night's).
  if (b.rooms !== undefined) {
    b = layTrolley(level, stepTunnels(level, stepRooms(level, act.breach, { ...b, player }, asked, events), act.journey === undefined ? 1 : act.journey.areas.length - act.journey.seen.length + 1, events))
    // R402: what lives in the area's own way down.
    b = stepUnder(level, stepWayIn(level, b, before, events), before, events)
    // R418: what there is to see from under a lid.
    player = b.player
  }

  // ---- the rifle (r81): the ray meets the first standing actor within range, short of any wall
  let shotFrom: Vec2 | null = null
  let shotHit: ActorId | null = null
  let shotPart: Grazed['where'] | undefined
  let shotBigOne = false
  let rounds = b.rounds
  // The feel lane (strangers local-3, -4: "about one press in three did not fire"): a press inside the rate is held
  // in hand, one and not a queue, and fires the tick the rate allows. Waking drops it with the rest of your input.
  // The feel lane (stranger local-3 put four rounds into a relay's box, "my own hands on the relay looked like a
  // raptor's claws"): while use is held at a relay both hands are on its handle and the rifle is lowered: no press counts.
  const atJob = (input.use && !shielded(b) && relayInReach(level, { ...b, player }) !== null) || roomsHold(level, { ...b, player }, input.use) || cableHolds(level, { ...b, player }, input.use) || jeepHolds({ ...b, player }, input)
  // lane/way (08 section 2.2): under the map's night, with the map up the gun is lowered and does not fire; a click shows the points of interest.
  const lowered = b.mapNight !== undefined && mapUpNow(b, input)
  const clicked = lowered && input.fire
  const pressed = !atJob && !lowered && (input.fire || (!waking && before.fireHeld === true))
  // R207 (the coordinating session's): the gun in hand empty and its last shot over, the hands change to the other by
  // themselves if it holds rounds (drawOther), before any press, so no dry click is heard while the other is loaded.
  // lane/no-screen (R238): with your own hands the hammer falls on nothing first; they change guns at the click (stepOwnHands).
  if (b.hands !== undefined) {
    b = stepOwnHands({ ...b, player }, input, {
      busy: waking || b.boarding !== undefined || atJob || lowered || b.hands.binding !== undefined || b.bottles?.held !== undefined,
      moving: player.walkedMetres > before.walkedMetres,
      hurries,
      pressed,
      seed: level.seed,
      fire(line, sure) {
        const shot = fireRay(level, b, line, sure)
        shotFrom = player.at
        shotHit = shot.hit
        shotPart = shot.part
        shotBigOne = shot.bigOne
        const heavy = b.mapNight?.gun === 'pistol' ? { heavy: true as const } : {}
        events.push({ kind: 'shot', from: player.at, to: shot.to, hit: shot.hit, ...(shot.part === undefined ? {} : { part: shot.part }), ...(shot.bigOne ? { bigOne: true as const } : {}), ...(b.mapNight === undefined ? {} : { gun: b.mapNight.gun, rounds: b.rounds - 1 }), ...heavy, ...(shot.ends === undefined ? {} : { ends: shot.ends }) })
      },
    }, events)
    player = b.player
    rounds = b.rounds
  } else if (b.armed && rounds === 0 && player.cooldown === 0) {
    const other = drawOther({ ...b, player }, events)
    if (other !== null) {
      b = other
      rounds = other.rounds
    }
  }
  if (b.hands === undefined && pressed && b.armed && player.cooldown > 0) player = { ...player, fireHeld: true }
  // R53: unarmed, the fire key does nothing.
  if (b.hands === undefined && pressed && b.armed && player.cooldown === 0) {
    if (rounds > 0) {
      rounds -= 1
      player = { ...player, cooldown: Math.round(AMMO.fireSeconds * TICK_HZ) }
      const shot = fireRay(level, b, player)
      shotFrom = player.at
      shotHit = shot.hit
      shotPart = shot.part
      shotBigOne = shot.bigOne
      events.push({ kind: 'shot', from: player.at, to: shot.to, hit: shot.hit, ...(shot.part === undefined ? {} : { part: shot.part }), ...(shot.bigOne ? { bigOne: true as const } : {}), ...(b.mapNight === undefined ? {} : { gun: b.mapNight.gun, rounds }), ...(shot.ends === undefined ? {} : { ends: shot.ends }) })
    } else events.push({ kind: 'dryFire' })
  }

  b = { ...b, player, rounds }
  // ---- Round twenty-four (Addendum 25, FLARE, behind FLARE.on): F throws a flare where you look; it burns its seconds.
  b = throwFlare(level, b, input, events)

  // ---- 05 rule 6: the job you pull. R132 (1) (2026-12-18, over R123's let-go): "Every 'member.hit' broke the
  // hold". Nothing breaks a pull but letting go or going down: it runs on while use is held, whatever happens.
  const shield = shielded(b)
  const relay = input.use ? relayInReach(level, b) : null
  // 05 rule 6: a pulled job's horn calls the packs that were in its earshot, one a blast (`horn`).
  const blast = b.horn !== undefined && b.tick >= b.horn.next ? b.horn : null
  if (b.horn !== undefined && blast !== null) {
    const { horn: _done, ...quiet } = b
    b = b.horn.left > 1 ? { ...b, horn: { ...b.horn, left: b.horn.left - 1, next: tickOf(b.tick + Math.round(JOB.callGapSeconds * TICK_HZ)) } } : quiet
  }

  // ---- R54: the loud acts of this tick
  const noises = loudActs(level, player, shotFrom, blast, shotFrom === null ? 0 : shotCells(b))
  // A drop off an edge is heard as you land, as a run's footfall is; into water a lower one too, by you.
  const dropped = droppedMetres(before, player), wet = level.heights !== undefined && dropped >= HEIGHTS.fall.wet && !underGround(level, player) && footingOf(level, player.at, feetOf(level, player)) === 'water' ? { wet: true as const } : {}
  if (wet.wet === true && dropped < HEIGHTS.fall.loud) events.push({ kind: 'landed', at: player.at, metres: dropped, ...wet })
  if (droppedMetres(before, player) >= HEIGHTS.fall.loud) {
    noises.push({ kind: 'sprint', at: player.at, cells: TRUCE.noise.sprint.cells })
    const metres = droppedMetres(before, player)
    events.push({ kind: 'footstep', stance: 'sprint' }, { kind: 'landed', at: player.at, metres, ...wet })
    b = fallen(before, { ...b, player: { ...b.player, landed: { at: b.tick, metres } } }, events)
    player = b.player
  }
  b = { ...b, noises }
  // What a hunter's nose finds of your way (animals/ends.ts).
  if (level.prowl !== undefined) b = { ...b, trail: trailOf(level, b.trail, player, b.hurt !== undefined && b.hands?.arm === undefined && b.hands?.binding === undefined) }
  // home/rooms (R235): what the pens' animals hear of you, before they step.
  if (b.rooms !== undefined) b = stepPens(level, act.breach.player, b, events)
  // R326: and of the train of his coaster.
  const trains = rumblesOf(level, b), rides = ridesIt(b)
  b = trainWakes(level, b, trains, events)

  // ---- R30: once you have the map, or restart at the door, no pack hunts you until you leave the
  // door's cell or 10 seconds pass
  const doorSince = b.doorSince ?? null
  const doorGrace =
    (doorSince !== null && cellOfWorld(player.at, level.cellWorldMetres) === level.door && b.tick - doorSince < DOOR.graceSeconds * TICK_HZ)
  if (!doorGrace && doorSince !== null) b = { ...b, doorSince: null }

  // ---- R95(d): nothing answers use with nothing (R116: no detail waits at a station's door to be called)
  // An early press counts: E pressed a step before a thing is in reach takes it as it comes to hand, while it is held (day-4, 2026-12-26, a rifle on its
  // rack: "Holding E down did nothing, letting go and pressing again did; four seconds lost with raptors coming"). Only what is taken with one press. And what is shut rattles as it comes under his hand, each thing once, and the press
  // goes on for what comes after it (2027-01-01: a hall's shut gun rack on the way to a dressing had taken it, and nothing said so; a crate gave no sound for eight seconds with two hunters on him).
  const there = input.use ? usableOf(level, b) : null, reach = there?.kind ?? null, shut = there?.kind === 'locked' ? String(there.thing.id).replace(/#\d+$/, '') : undefined
  // What E was pressed for it stays with: a lid left ajar over the foot of its ladder took it from his arm on the very next tick, and who had come down bitten held E there for
  // five seconds with a dressing in his pocket and believed he had none (far-9, 2026-12-27).
  const onArm = reach === 'arm'
  const early = b.useEarly === true && (reach !== null && TAKEN.has(reach) || (shut !== undefined && shut !== b.useRattled))
  // (The press that took a battery out of a wreck does not rattle the wreck as well.)
  if (input.use && (!b.useHeld || early) && b.partAt !== b.tick) b = answerUse(level, b, events)
  // ---- R90: use pressed at the strongpoint's barred door sounds a locked door (05 step 4: its step no longer saves)
  // lane/way: under the map's night the shelter is the airstrip's, shut all night; use there is the radio's (stepMapNight).
  if (barred && level.way === undefined && player.inside === null && player.underground === null) {
    const step = (p: PlayerState): boolean => distance(nearestOfRefuge(level, level.strongpoint, p.at), p.at) <= PLAYER.useRangeMetres
    if (input.use && !b.useHeld && step(player)) events.push({ kind: 'doorBarred' })
  }
  const waits = input.use && b.hands !== undefined && (reach === null || shut !== undefined) && (!b.useHeld || b.useEarly === true)
  const { useEarly: _was, useRattled: rattled, ...rest } = b, last = shut ?? rattled
  b = { ...rest, useHeld: input.use, ...(waits ? { useEarly: true as const, ...(last === undefined ? {} : { useRattled: last }) } : {}) }

  // ---- R108: you do not see the detail. Nobody walks your trail and no companion clock runs: the
  // members with you (`withYou`) are lives that take a lethal hit for you (r84), seen only then.
  const lit = litAt(level, player.at)

  // ---- the animals and the headline (unit breach-animals)
  // lane/pack, 2026-12-19: under the second fight (BreachState.fight) the turned pairs are stepped by pack.ts; otherwise this is stepAnimals.
  const stepped = stepPackAnimals(level, {
    tick: b.tick,
    ...(act.journey?.hunters?.heads === undefined ? {} : { same: sameOnes(level, b) }),
    player: asTheyHaveHim(level, b, player),
    from: before.at,
    shotFrom,
    shotHit,
    ...(shotPart === undefined ? {} : { shotPart }),
    noises: b.noises,
    ...(b.rooms === undefined ? {} : { rooms: b.rooms }),
    ...(b.glass === undefined ? {} : { glass: b.glass }),
    ...(b.tide === undefined ? {} : { out: outOf(b)! }),
    actors: b.actors,
    attention: b.attention,
    headline: b.headline,
    walkedCells,
    ...(shotBigOne ? { shotBigOne: true as const } : {}),
    unarmed: !b.armed,
    // R438: held in the front seat of his coaster nobody gets at him, nor finds him there as he sits still in the dark of it.
    doorGrace: doorGrace || waking || rides || hidesInSeat(b) || inItsPeace(level, b) || byHisOwn(level, b),
    lit,
    // R232: a prowling pair hears what you did this tick.
    ...(b.prowl !== undefined && haveSeenIt(b) ? { wary: true as const } : {}),
    ...((learned) => (learned === undefined ? {} : { learned }))(level.prowl === undefined ? undefined : learnedOf(level, b, (at) => inTheLight(level, act.park, b, { ...at, y: at.y + 1 }, b.tick))),
    ...(act.journey === undefined ? {} : { area: act.journey.seen.length }),
    ...(b.hands !== undefined && b.hands.hurtOne !== true && b.armed ? { quiet: true as const } : {}), ...(bangsNow(b.hands, b.tick) > 0 ? { bangs: bangsNow(b.hands, b.tick) } : {}),
    ...(b.prowl === undefined ? {} : { prowl: b.prowl, trail: b.trail, sounds: [...drowned(hushed(soundsOf(level, before, player, b.rooms?.acts ?? [], events, shotFrom, blast === null ? null : { at: blast.at, metres: blast.metres ?? JOB.earshotMetres }, b.rooms), underDin(level, b, player.at)), trains, player.at), ...hornHeard(events), ...jeepHeard(events, level.road, b.jeeps), ...doorHeard(events)] }),
    ...(b.cables === undefined ? {} : { hums: humsOf(level, b)! }),
    ...(trains === undefined ? {} : { trains }),
    ...((homes) => (homes === undefined ? {} : { homes }))(homePlaces(level, b)),
    ...((chair) => (chair === undefined ? {} : { chair }))(chairOver(level, b)),
    ...((motor) => (motor === undefined ? {} : { motor }))(motorOf(level, b)),
    ...(hidesHim(b) ? { shutIn: true as const } : {}),
    ...(huntsTheNight(level) || b.prowl !== undefined ? { inLight: () => (level.heights === undefined ? inLampLight(level, act.park, b.relaysOn, player.at, BIG_ONE_NIGHT.lampMetres) : inCabinLight(b) || inBrakeLight(level, b.player) || inJeepLight(b) || inTheLight(level, act.park, b, topOfYou(level, player), b.tick) || inMoon(level, b, topOfYou(level, player))) } : {}),
    ...(lampBurns(b) && !underGround(level, b.player) ? { beam: b.player.yaw } : {}),
    ...(b.longerWindow === true ? { longerWindow: true } : {}),
    ...(shield ? { shielded: true } : {}),
    landing: landingNow(level, b),
    ...(spellNow(b) === undefined ? {} : { spell: spellNow(b) }),
    cover: () => postsOf(act),
    ...sceneOf(b),
    ...lastBiteOf(b),
    ...(b.flare === undefined ? {} : { flare: b.flare }),
    // R182 (1), rule 7: what you cannot break off: the waking after a death, boarding.
    ...(waking || b.boarding !== undefined ? { helpless: true } : {}),
    ...(b.rooms !== undefined && b.useHeld && landingNow(level, b) !== 'kills' && usableOf(level, b)?.kind === 'arch' ? { busy: true as const } : {}),
  }, b.fight, preyOf(b))
  const cleared = { ...stepped, actors: animalsAtGate(level, b, standClear(level, b, player, goesAbout(level, b.prowl, player, b.actors, stepped.actors, b.tick))) }
  // R371: a large one that walks on shoulders him aside.
  const put = shouldered(level, b, { player, actors: cleared.actors, headline: cleared.headline }, b.tick, events), animals = { ...cleared, actors: put.actors, headline: put.headline }
  if (put.player !== player) b = { ...b, player: (player = put.player) }
  // R381: whoever of his is at its fence by the road.
  b = stepDears(level, b, shotFrom !== null)
  // R434: and of the open land's.
  if (level.road?.field !== undefined) { b = stepField(level, b, shotFrom !== null); player = b.player }
  // For sound (asked by look): each loud act, and each actor whose attention turned this tick.
  for (const noise of b.noises) events.push({ kind: 'noise', noise })
  // R81: an animal near you that begins to warn knocks the map down (under the map's night, R183 (1): `knocksMap`).
  let warnedNear = false
  animals.attention.forEach((now, id) => {
    const actor = animals.actors[id]
    const was = b.attention[id]?.state ?? 'ignoring'
    // R232: a prowling pair says for itself what it does (its 'prowl' events).
    if (actor !== undefined && now.state !== was && !prowls(b, actor.pack)) events.push({ kind: 'attention', actor: actor.id, at: actor.at, state: now.state, by: now.by })
    if (actor !== undefined && now.state === 'warning' && was === 'ignoring' && distance(actor.at, b.player.at) <= MAP.warningLowersMetres) warnedNear = true
  })
  // 05 rule 3: the longer window is spent on the first raptor to crouch after the man.
  const crouched = animals.actors.some((a, i) => a.mode === 'crouch' && b.actors[i]?.mode !== 'crouch')
  const { longerWindow: _spent, ...unspent } = b
  // R135 (2): the actors as they stood this tick join the trail a round reads.
  const shotTrail = trailOn(b)
  const unstepped = b
  b = { ...(crouched ? unspent : b), actors: animals.actors, attention: animals.attention, headline: animals.headline, shotTrail, ...(animals.prowl === undefined ? {} : { prowl: animals.prowl }) }
  // R389: what nobody asks of him; and whoever of his has its pen where he stands.
  if (input.use && !act.breach.useHeld && usableOf(level, b)?.kind === 'pipe') b = knocks(b, manNear(level, b), events)
  if (input.use && usableOf(level, b)?.kind === 'left') b = stepLeft(level, b, true, !act.breach.useHeld, events)
  if (input.use && !act.breach.useHeld && usableOf(level, b)?.kind === 'phone') b = lifts(level, b, events)
  if (input.use && !act.breach.useHeld && usableOf(level, b)?.kind === 'scope') b = looksIn(level, b)
  b = phoneSpeaks(pipeAnswers(b, events), events)
  b = stepPalm(level, stepUnasked(level, b, input.use, shotFrom !== null, events), input.use, events)
  b = stepYoung(level, b, before.at, events)
  b = stepHomes(level, b, before.at, shotFrom !== null, events)
  events.push(...animals.events)
  if (rides) b = springsAtHim(level, b, trains, events as BreachEvent[])
  // R372: how many of those that hunt him have fallen to his guns: by that the others know them (animals/learned.ts).
  const fell = b.hands === undefined ? 0 : animals.events.filter((e) => e.kind === 'actorDown' && e.by === 'you' && prowls(b, unstepped.actors[e.actor]?.pack ?? null)).length
  // R431: with next to none of them left one that falls is known to them all.
  if (fell > 0) b = { ...b, hands: taught(b.hands!, fell * (act.journey?.hunters?.heads !== undefined && sameOnes(level, unstepped).few ? AGAIN.fewTeach : 1), b.tick) }
  // R401: and that he has hurt one is known of him, not that he has fired.
  if ((shotHit !== null || shotBigOne) && b.hands !== undefined && b.hands.hurtOne !== true) b = { ...b, hands: { ...b.hands, hurtOne: true } }
  else if (shotFrom !== null && shotHit === null && !shotBigOne && b.hands !== undefined) b = { ...b, hands: { ...b.hands, bangs: { n: bangsNow(b.hands, b.tick) + 1, at: b.tick } } }
  // R351: the glass he is in, and what it has taken; one that goes is heard about the park.
  if (b.glass !== undefined) {
    const from = events.length
    b = stepGlass(level, b, animals.blows ?? [], events.flatMap((e) => (e.kind === 'shot' ? [{ from: e.from, to: e.to }] : [])), events)
    for (const e of events.slice(from)) if (e.kind === 'pane' && e.what === 'gone') b = { ...b, prowl: goesToLook(level, b, e.at, GLASS_NIGHT.heardCells * level.cellWorldMetres) ?? b.prowl! }
  }
  // lane/pack, 2026-12-19: the second fight's wounds, runs, follows and rises, from this tick's change (none under today's).
  events.push(...packEventsOf(unstepped, b))

  // R340: no blow lands on one who is driven; and what came to the jeep where it stands strikes that.
  b = stepCarScene(level, goesOffTheRoad(level, crossing(level, b)), events)
  const his = b.player.jeep === undefined ? undefined : b.jeeps![b.player.jeep.id]!
  const driven = his !== undefined && (Math.abs(his.road?.pace ?? 0) > 1.5 || (his.met !== undefined && his.met.gone !== true))
  b = struckBy(b, atTheJeep(motorOf(level, b), b.prowl, b.actors), events)

  // ---- 05 rule 3: the detail as lives; with nobody with you the hit lands on you, and the night begins
  // again at the door, whole (R129 (2)). There are no saves (05 step 4).
  const sill = atTheWindow(b, motorOf(level, b), events)
  // R430: and those that look for him through the glass of one that does not go.
  const glass = atTheGlass(level, sill.state, events)
  b = glass.state
  // R438: nor on one who rides his own coaster.
  const hit = resolveHits(followScene(b), level, glass.hits.length > 0 ? glass.hits : driven || rides || sill.hits.length > 0 ? sill.hits : animals.hits)
  events.push(...hit.events)
  if (playerDied(b, hit.state)) {
    // R97, kept as built by 05 (contain stays): dying on the contain walk is the contain failed, not a
    // lost night. You are back in the strongpoint, which now offers only escape.
    if (b.phase === 'contain') {
      events.push({ kind: 'containFailed', at: b.player.at })
      const strongpoint = { ...hit.state.player, at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), inside: level.strongpoint, underground: null }
      const back: BreachState = { ...hit.state, player: strongpoint, phase: 'atStrongpoint', holding: null, headline: { ...hit.state.headline, phase: 'away' }, containFailed: hit.state.tick, wokeAt: hit.state.tick }
      return { ok: true, state: { ...act, breach: back }, events }
    }
    const again = nightLost(hit.state, level)
    events.push({ kind: 'reloaded', at: 'door', armed: again.armed, nightLost: true, ...(again.hands === undefined || again.mapNight === undefined ? {} : { has: { gun: again.mapNight.gun, live: again.rounds > 0 } }) })
    return { ok: true, state: { ...act, breach: again, ...(act.journey === undefined ? {} : { journey: begunAgain(act.journey, again.reached?.at(-1)?.deeds) }) }, events }
  }
  const bodies = hit.state.hits.slice(b.hits.length).filter((h) => h.takenBy !== 'player' && h.died).length
  // R160: a man down is seen dead only once his body stands in your frame.
  b = seeTheFallen(hit.state, level)

  // ---- stations (r83): refill, save and hand over every time you enter; the strongpoint counts
  const entered = b.player.inside !== null && b.player.inside !== before.inside ? b.player.inside : null
  if (entered !== null) b = enterStation(level, b, entered, events)
  // 05 rule 3, Addendum 15: hurt mends in a lit station, or after a stretch with nothing landing.
  const inside = b.player.inside
  // R333: in the one night by hand, from the box in the huts that have one (aid.ts), and not for standing on a hut's ground.
  const mended = mend(b, inside !== null && inside !== level.strongpoint && level.stations.some((s) => s.cell === inside && s.aid === undefined) && !refugeDark(level, b.relaysOn, inside), b.hands === undefined ? mindedNow(b) : knowsOfOne(level, b))
  b = mended.state
  events.push(...mended.events)
  const bled = b.hurt !== undefined
  // Hurt, with nothing in his reach or a step from it and no dressing on him, E pressed and held is asked of his coat, whatever is about (608).
  const feels = reach === null && !lastStep && b.hurt !== undefined && b.hands !== undefined && b.hands.roll !== true && (!act.breach.useHeld || b.hands.arm !== undefined) && b.rooms?.move === undefined
  b = stepArm(stepBinding(b, events), input.use && (onArm || feels || usableOf(level, b)?.kind === 'arm'), events)
  b = stepAsked(b, b.hurt !== undefined && armWants(b))
  if (bled && b.hurt === undefined && input.use) b = { ...b, useDone: true }

  // ---- relays (r77, R19) and the strongpoint door (r75)
  const onBefore = b.relaysOn
  const heardBefore = events.length
  b = holdRelay(level, b, relay, events)
  // home/rooms (R236, R447): a zone's sensor, its wires torn out behind the terminal in its room, is its job. E pressed a step too early and held takes it as it comes to hand.
  b = stepHallWork(level, stepBehind(level, b, stepTerminal(level, b, input.use && (!act.breach.useHeld || act.breach.useEarly === true), events), events), input.use, events)
  // ---- 05 rules 8 and 11: the big one hears the pulled job's horn, and the last socket's siren wakes the way home
  for (const e of events.slice(heardBefore)) {
    if (e.kind !== 'jobPulled') continue
    const siren = e.done >= e.needed && events.slice(heardBefore).some((x) => x.kind === 'lastSocket')
    // R219: on the map's night each sensor done stirs it, however far off it is.
    const heard = huntsTheNight(level) ? bigOneStirs(level, b, e.done) : bigOneHears(level, b.headline, b.tick, e.at, e.done, siren)
    events.push(...heard.events)
    b = { ...b, headline: heard.headline }
    if (siren) b = { ...b, ...sirenWakes(level, b.actors, b.attention, b.player.at) }
    // 09 rule 10, step 1: every job done short of the last the night needs wakes the pairs nearest the jobs left.
    else if (e.done < e.needed) b = { ...b, actors: jobWakes(level, b.actors, b.attention, jobsLeft(level, b.relaysOn), b.player.at, wayOut(level), JOB.wakes[level.way === undefined ? 'today' : 'map']) }
  }

  // ---- R215: the quiet sends a pair (QUIET_SENDS; nothing on a night it is off for)
  b = stepQuiet(level, b, (at) => inTheLight(level, act.park, b, at, b.tick))
  // R431: those he left behind go on to where he will come by.
  if (act.journey?.hunters?.heads !== undefined) b = stepAgain(level, b)
  // 2026-12-23: where nothing hunts near you, something of your own park stirs (STIRS).
  b = stepStirs(level, b, events)
  b = stepFinds(level, b, events)
  b = stepPassing(level, b, events)
  if (act.journey !== undefined) b = stepCrates(level, b)
  events.push(...lockedBehind(act, b.tick))
  // ---- R219, R220: the big one's errands on the map's night (nothing on today's)
  // R377: after the last sensor none of it is here any more.
  b = stepTide(level, b, events)
  if (b.tide === undefined) b = stepBigOne(level, b, events as BreachEvent[])
  // R465: and what of all of them is heavy, on the iron grates over his tunnels.
  b = stepGrates(level, act.breach, b, events)
  // R438: and whoever lives where the train he rides goes through in glass.
  if (rides) b = bitesAtTrain(level, b, trains, events)
  // R371: once in an area he comes to by road he knows that its largest hunter is near.
  b = stepFelt(level, b, act.journey, events)

  // ---- R42, R56: the map up or down, and the blue ink
  const restored = level.relays.filter((r) => b.relaysOn[r.id] && !onBefore[r.id]).map((r) => r.cell)
  b = { ...b, map: stepMap(level, b, input.map === true, restored, bodies, knocksMap(level, warnedNear, hit.events.length > 0)) }
  // lane/way: the map's night's bearings, the map up and down, the points of interest (absent on today's night).
  b = seenFromHigh(level, stepMapNight(level, act.breach, b, clicked, events, input.use && !act.breach.useHeld), events)
  // home/rooms (R236; 09 rule 8): coming into a room, the night as it is now is where a lost one begins again.
  if (b.rooms !== undefined && events.some((e) => e.kind === 'roomEntered')) {
    const zone = b.rooms.zones.findIndex((z) => z.enteredAt === b.tick)
    if (zone >= 0) { const { reached: _behind, ...rest } = b; b = { ...rest, rooms: { ...b.rooms, last: { zone, ...nightNow(b) } } } }
  }
  // R436: and coming to a thing above ground that he can name, at that.
  b = stepReached(level, b, act.journey)
  // R266: what you meet for the first time.
  b = stepJokes(level, stepMenHeard(level, stepFirstTimes(level, tellsRoll(b, events), events), level.seed, events))
  b = stepMoon(level, b, act.journey)
  // R413: and what his men say of the animals they look after by day, once everybody else has had the word.
  b = stepOfTheirs(level, b, events)
  // R339: on the journey an area's gate leads to a road, and a road's far ends to the next area.
  const on = act.journey === undefined ? null : wentThrough(level, b)
  if (on !== null) return { ok: true, state: through(act, b, on, events), events }
  // lane/way (R178 (4)): under the map's night the night ends at the town's gate, open; R222: as it shuts behind you.
  if (mapNightOn(level) && level.onward !== true && outAtTheGate(level, b)) {
    const leaving = passGate(level, b, events)
    return leaving === null ? end(act, b, 'escape', events) : { ok: true, state: { ...act, breach: leaving }, events }
  }

  // ---- the strongpoint (r92) and contain (r93)
  if (b.phase === 'atStrongpoint') {
    // R97: a failed contain is not offered again.
    // R97: escaping after contain was chosen is the contain failed too (walked back with the detail
    // gone, r92), one event as a death on the walk is; once failed it is not said again.
    if (input.choose === 'escape' && b.containFrom !== undefined && b.containFailed === undefined) {
      events.push({ kind: 'containFailed', at: b.player.at })
      b = { ...b, containFailed: b.tick }
    }
    // Round nineteen, step 5 (HELI_BOARD): the escape is the helicopter, seen: you board it, then the night ends.
    if (b.boarding !== undefined) {
      if (b.tick - b.boarding >= Math.round(HELI_BOARD.seconds * TICK_HZ)) return end(act, b, 'escape', events)
    } else if (!level.ending.containOffered || b.containFailed !== undefined || input.choose === 'escape') {
      if (HELI_BOARD.seconds <= 0) return end(act, b, 'escape', events)
      b = { ...b, boarding: b.tick }
    }
    if (input.choose === 'contain') b = { ...b, phase: 'contain', holding: null, headline: { ...b.headline, phase: 'contain' }, containFrom: b.containFrom ?? b.tick }
  } else if (b.phase === 'contain') {
    const held = holdContain(level, b, input, events)
    if (held === 'contained') return end(act, b, 'contain', events)
    b = held
  }

  // ---- round sixteen: the lead holds the place it names and the way it chose round an obstacle (leadOf)
  // lane/way (08 section 2.1): under the map's night nothing points the way: no lead.
  const lead = level.way === undefined ? leadOf(level, b) : null
  if (lead !== null) b = { ...b, leadHeld: { place: leadPlaceOf(lead), via: lead.toward } }

  return { ok: true, state: { ...act, breach: b, ...(act.journey === undefined ? {} : { journey: doneBy(act.journey, stoodBefore(act.journey, b), level, b, events) }) }, events }
}

/**
 * R54: a shot (where you fire from), a sprint's footfalls (where you are) and (05 rule 6) a blast of a pulled job's horn (at its lever), which carries `JOB.earshotMetres` and calls
 * one pack. The rest carry as far as the truce table says. R63: a station's door is quiet.
 */
function loudActs(level: BreachLevel, player: PlayerState, shotFrom: Vec2 | null, horn: BreachState['horn'] | null, heardCells: number): Noise[] {
  const out: Noise[] = []
  const noise = (kind: NoiseKind, at: Vec2): void => {
    out.push({ kind, at, cells: TRUCE.noise[kind].cells })
  }
  // lane/no-screen (R238): the revolver's carries farther than the rifle's (REVOLVER.heardCells).
  if (shotFrom !== null) out.push({ kind: 'shot', at: shotFrom, cells: heardCells })
  if (player.stance === 'sprint') noise('sprint', player.at)
  if (horn != null) out.push({ kind: 'relay', at: horn.at, cells: (horn.metres ?? JOB.earshotMetres) / level.cellWorldMetres, ...(horn.metres === undefined ? {} : { horns: true as const }) })
  return out
}

/** What one press of E takes. */
const TAKEN: ReadonlySet<Usable['kind']> = new Set(['rack', 'rounds', 'aid', 'card', 'chest'])
/**
 * R95(d): use pressed where nothing it can do happens is answered all the same: at a relay already on
 * (`relayAlreadyOn`); inside a refuge with no power, or at its door (`stationDead`, with the relay it
 * waits for); inside a lit station, whose rack you emptied coming in (`rackEmpty`). The strongpoint's
 * barred door answers for itself (R90, `doorBarred`), and a station's door with your detail at it is R62's.
 */
function answerUse(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const { player } = b
  // lane/no-screen (R238): the revolver's rounds lying within reach of the hand.
  const took = takeLoose(level, b, events)
  // R381: the press that takes the hand lamp works nothing beside it (taken from behind the cold tub, it pulled the tub's cord as well).
  if (took !== null) return took.hands!.took!.what === 'lamp' ? { ...took, useDone: true } : took
  const bottle = takeBottle(level, b, events)
  if (bottle !== null) return { ...bottle, useDone: true }
  const dressed = takeAid(level, b, events)
  if (dressed !== null) return dressed
  const u = usableOf(level, b)
  if (u?.kind === 'card') return { ...punches(b, u.use, events), useDone: true }
  if (u?.kind === 'chest') return { ...opensChest(level, b, u.use, events), useDone: true }
  const tried = tryLocked(level, b, events)
  if (tried !== null) return tried
  if (relayInReach(level, b) !== null) return b
  // Round nineteen (RACK): at a rack, use takes its rounds, once; one spent says so. Before a pulled relay's answer:
  // a relay beside a station kept its rack from ever giving (cut.seed2, twistAware seed 2).
  const rack = RACK.onEntering ? null : rackInReach(level, b)
  if (rack !== null) return takeRack(level, b, rack, events)
  const on = relayOnInReach(level, b)
  if (on !== null) return events.push({ kind: 'relayAlreadyOn', relay: on.id }), b
  const refuges = [...level.stations.map((s) => s.cell), ...(level.closedCenters ?? []).map((c) => c.door)]
  const inside = player.inside !== null && refuges.includes(player.inside) ? player.inside : null
  const at = inside ?? (!underGround(level, player) ? refuges.find((c) => distance(nearestOfRefuge(level, c, player.at), player.at) <= PLAYER.useRangeMetres) : undefined) ?? null
  if (at === null) return b
  if (refugeDark(level, b.relaysOn, at)) events.push({ kind: 'stationDead', station: at, relay: null })
  else if (inside !== null && b.hands === undefined) events.push({ kind: 'rackEmpty', station: inside })
  // lane/no-screen (R237): with your own hands no hand goes to an empty case, which is seen to be empty (station.ammo TRAY). Asked of all the same, it answers once,
  // looked at and in reach, and never again: it said so at every press, whichever way one looked, and was tried four times (new-2, 145 to 197).
  else if (inside !== null && b.hands !== undefined && rackAt(level, b, inside) === 0 && atTheCase(level, b, inside) && b.hands.tried?.includes(`rack:${inside}`) !== true) {
    events.push({ kind: 'rackEmpty', station: inside })
    return { ...b, hands: { ...b.hands, tried: [...(b.hands.tried ?? []), `rack:${inside}`] } }
  }
  return b
}

/**
 * R121 (2026-12-18): ammunition is counted out. A rack holds the count the band gave it; you take what the rifle has room
 * for, when you ask at it (round nineteen, RACK). Round twenty (the brief's step 2: "a player is never surprised to have
 * thrown rounds away"): what the rifle has no room for stays in the rack for another time, so no round is ever lost; a
 * rack drawn empty says so (`rackEmpty`), and the rifle full is refused (`rifleFull`), the rack keeping its rounds.
 */
function takeRack(level: BreachLevel, b: BreachState, station: SiteCell, events: GameEvent[]): BreachState {
  const rack = rackAt(level, b, station)
  if (rack === 0) return events.push({ kind: 'rackEmpty', station }), b
  // lane/way (R179 (1)): under the map's night a rack's rounds are the rifle's: the hands draw it first, or (R207) the slung
  // rifle is filled while the pistol in hand has rounds (rackRifle).
  const firstRifle = b.mapNight !== undefined && b.mapNight.gun === 'pistol' && b.mapNight.holstered === undefined
  const drawn: GameEvent[] = []
  const rifle = rackRifle(b, drawn)
  const taken = Math.min(rack, rifle.room)
  if (taken === 0) return events.push({ kind: 'rifleFull', station }), b
  events.push(...drawn)
  const left = rack - taken
  const racksLeft = [...b.racksLeft.filter((r) => r.station !== station), ...(left > 0 ? [{ station, rounds: left }] : [])]
  const filled = rifle.fill(taken)
  let next: BreachState = { ...takeFlares(filled.state, station, events), armed: true, racksTaken: left === 0 ? [...b.racksTaken, station] : b.racksTaken, racksLeft }
  events.push({ kind: 'refilled', rounds: filled.rounds, taken })
  if (firstRifle && next.mapNight?.gun === 'rifle') events.push({ kind: 'rifleTaken', rounds: next.rounds })
  // He has seen the last of it go: an empty case is asked nothing more (answerUse).
  if (left === 0 && next.hands !== undefined) next = { ...next, hands: { ...next.hands, tried: [...(next.hands.tried ?? []), `rack:${station}`] } }
  if (next.hands === undefined) return next
  // lane/no-screen (R238): it comes up into the hands as any change of guns does. And what goes into the rifle he has is seen in his palm first, as all he takes up (2027-01-02: one round out of a crate went into the slung one, and nobody could say what he had been given).
  return { ...next, hands: next.mapNight !== undefined && next.mapNight.gun !== b.mapNight?.gun ? comingUp(next.hands, next.mapNight.gun) : { ...next.hands, took: { tick: b.tick, what: 'rounds', rounds: taken } } }
}

/** Whether he looks at a station's case, a hand's reach off and not through the hut's wall (playtest two-4, 1856: "the hand feels an empty rack through the wall"). */
function atTheCase(level: BreachLevel, b: BreachState, station: SiteCell): boolean {
  const p = rackPoint(level, station)
  const gap = distance(p, b.player.at)
  const looks = gap < 0.6 || offLook(b.player.at, b.player.yaw, p) <= (ARM.lookDegrees * Math.PI) / 180
  return looks && gap <= ARM.metres.rack && (level.heights === undefined || (doorstepOf(level, b.player.at) === null && clear(level, yourEye(level, b.player), { ...p, y: groundAt(level, p) + 1 })))
}

/** The nearest point of a cell to `at`: where you stand at its door. */
/** Walls where the building is drawn: a refuge's own safe zone (the strongpoint's square, a dome's room) where it has one, else its cell. */
function nearestOfRefuge(level: BreachLevel, cell: SiteCell, at: Vec2): Vec2 {
  const m = level.cellWorldMetres
  const zone = level.geometry.safeZones.find((z) => z.kind !== 'underground' && z.cell === cell)
  const x0 = zone?.bounds.min.x ?? (cell % SITE.width) * m
  const z0 = zone?.bounds.min.z ?? Math.floor(cell / SITE.width) * m
  const x1 = zone?.bounds.max.x ?? x0 + m
  const z1 = zone?.bounds.max.z ?? z0 + m
  return { x: Math.min(x1, Math.max(x0, at.x)), z: Math.min(z1, Math.max(z0, at.z)) }
}

/**
 * R51: the map is in your hand and the breach proper (`sneak`) begins where you stand, with the roll
 * call (r66). R116 (2026-12-18): the detail is with you from the door: every member who lived through
 * the attack is `withYou` from the moment the tunnel door shuts, a life that takes a lethal hit, and
 * no station holds anyone to be found. R12: "before the first station, a death restarts you outside the bunker door with what
 * you had there": the door save is the breach's opening state (your kit, the animals, the headline)
 * with you where you picked the map up. R30: the door's grace starts now.
 */
function startSneak(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  // R151: the rifle rises into your hands with its rounds, and the map with it, no key asked: `armed` says so to the screen.
  events.push({ kind: 'armed', rounds: level.start.rounds }, { kind: 'rollCall', lines: level.rollCall })
  // Stranger F (round ten, both parks: "just after taking the map, the view pointed at the sky"): the look
  // you took the map with is kept, pitch too; the cut's level look snapped a player looking down at it upward.
  const player = { ...b.save.snapshot.player, at: b.player.at, yaw: b.player.yaw, pitch: b.player.pitch, sprintLeft: b.player.sprintLeft, ...(b.player.winded === true ? { winded: true as const } : {}) }
  // 05 rule 1: the dead man's rifle lies by the map, part loaded; the same hand takes both. 05 rule 3: the
  // detail is with you, but for a man the cut cut off, who waits at his station.
  const sneak: BreachState = {
    ...b, player, armed: true, rounds: level.start.rounds, phase: 'crossing', opening: null, doorSince: b.tick, map: pickUpMap(level, b.tick),
    ...detailAtDoor(level, b.waiting),
    // R413: from here on his men know their own animals by night.
    ...beginsTheirs(level, b.tick),
    // R219: on the map's night the opening's animal is seen and heard walking off from its bite, not gone.
    ...(huntsTheNight(level) ? { headline: bigOneLeavesTheDoor(level, b.tick) } : {}),
  }
  // R129 (2): where a lost night begins again (doorSnapshot rebuilds the rest from the level).
  // lane/way (R175 (1), (3)): under the map's night the pistol and the map came at the checkpoint, and the two rings are drawn.
  const armedSneak = armUnderMap(level, sneak, events)
  return { ...armedSneak, save: { at: 'door', snapshot: snapshotOf(armedSneak) }, cut: { player, tick: b.tick } }
}

/**
 * r81: the ray meets the first standing actor within range, short of any wall; R135 (1): and of the ground, and
 * only where it passes the body up and down as well as across (shotMeets; on the one night roundMeets, the body as drawn); R135 (2): where the animal stands or stood in
 * `trail`, the ticks of the quarter second before. 05 rule 2: a shot fired within
 * `AMMO.sureDegrees` of the middle of a one-hit animal that has not seen you (ignoring you, its sight clock at
 * nothing), across and up and down, and nearer than what the ray meets never misses it. R423: `part`, what of one that would fall to it it met, where that is no more than its tail or a foot.
 */
function fireRay(
  level: BreachLevel,
  b: BreachState,
  player: PlayerState,
  aimed = true,
): { to: Vec2; hit: ActorId | null; part?: Grazed['where']; bigOne: boolean; ends?: RoundEnds } {
  const { actors, attention, headline: big } = b
  const trail = b.shotTrail ?? []
  const dir = forward(player.yaw)
  const range = AMMO.rangeCells * level.cellWorldMetres
  const colliders = levelColliders(level)
  // R135 (1): the round flies along the sight, up and down too, to a wall, the ground or its range.
  // On a night with heights it flies over the ground as it lies, to what stands at the height it passes (src/core/ground/sight.ts).
  const slope = exact.tan(player.pitch)
  const stop = level.heights === undefined ? null : roundStop(level, yourEye(level, player), dir, slope, range, goneNow(level, b))
  const wall = stop !== null ? stop.metres : Math.min(raycast(colliders, player.at, dir, range, (c) => c.blocksSight)?.distance ?? range, groundAhead(player.pitch, eyeHeightOf(player)))
  // On the one night it meets the body the picture shows, as that stands (nightBody.ts); metres along the ground, as the wall's.
  const [eye, flat] = [yourEye(level, player), exact.cos(player.pitch)]
  const way: Spot = { x: dir.x * flat, y: exact.sin(player.pitch), z: dir.z * flat }
  const met = (seen: Seen | null, reach: number): { readonly t: number; readonly part: BodyPart } | null => {
    const m = seen === null ? null : roundMeets(seen, eye, way, reach / flat)
    return m === null ? null : { t: m.metres * flat, part: m.part }
  }
  // Whose body, wherever its pose has it, cannot come near the line is not asked for it.
  const far = (a: Actor): boolean => {
    const [x, z] = [a.at.x - player.at.x, a.at.z - player.at.z]
    return Math.abs(x * dir.z - z * dir.x) > BODY_REACH || x * dir.x + z * dir.z < -BODY_REACH
  }
  let best: { id: ActorId; t: number; part: BodyPart } | null = null
  // Round twenty-two (actors' 17:22Z, stranger W n612): an animal a man's scene holds and kills (`busy.dies`) is the
  // scene's; a round passes it, where it stands and where it stood, as it passes the dead.
  const passed = (a: Actor): boolean => a.mode === 'dead' || a.busy?.dies === true
  if (level.heights === undefined) for (const actor of actors) {
    if (passed(actor)) continue
    // R135 (2): where it stands, or where it stood in the quarter second before the press.
    for (const was of [actor, ...trail.map((past) => past[actor.id])]) {
      if (was === undefined || was.id !== actor.id || passed(was)) continue
      const t = shotMeets(player, was, was.at, best?.t ?? wall)
      if (t !== null && (best === null || t < best.t)) best = { id: actor.id, t, part: 'trunk' }
    }
  }
  // R423: where it stands; else what of it he last had in his sight in that quarter second. Until 2026-12-27 any of those moments did, and the nearest of them: a round behind the tail of one that
  // ran by met the breast it had had there before (far-10, 1823; far-11, 184).
  else for (const moment of [actors, ...trail]) {
    for (const was of moment) {
      const now = actors[was.id]
      if (now === undefined || passed(now) || passed(was) || far(was)) continue
      const m = met(drawnActor(level, b, was), wall)
      if (m !== null && (best === null || m.t < best.t)) best = { id: was.id, ...m }
    }
    if (best !== null) break
  }
  // lane/no-screen (R238): a shot from the hip is a guess, never sure (`aimed` false).
  const sure = (FODDER.roundsToDrop > 0 && aimed ? actors : []).filter((a) => {
    const att = attention[a.id]
    if (passed(a) || a.rounds !== FODDER.roundsToDrop || att === undefined || att.state !== 'ignoring' || att.noticed > 0) return false
    const d = distance(player.at, a.at)
    // Its own tail before its own trunk is nothing in the way.
    if (d > range || (best !== null && d >= best.t && !(best.id === a.id && best.part !== 'trunk'))) return false
    const within = (AMMO.sureDegrees * Math.PI) / 180
    if (level.heights !== undefined) {
      const m = middleOf(drawnActor(level, b, a), eye)
      const [x, y, z] = [m.x - eye.x, m.y - eye.y, m.z - eye.z]
      return x * way.x + y * way.y + z * way.z >= exact.hypot(x, y, z) * exact.cos(within) && youSee(level, player, a)
    }
    const off = Math.abs(exact.atan2(exact.sin(yawOf(player.at, a.at) - player.yaw), exact.cos(yawOf(player.at, a.at) - player.yaw)))
    return off <= within && sightOnMiddle(player, a, d, AMMO.sureDegrees) && lineOfSight(colliders, player.at, a.at)
  }).sort((x, y) => distance(player.at, x.at) - distance(player.at, y.at))[0]
  // 05 rule 8: the big one is shot as an animal is, its body as wide as its kind's.
  // R135 (1): its body up and down as well as across, as its kind is drawn.
  const bigT = level.bigOne === undefined ? null : level.heights === undefined ? shotMeets(player, bigOneBody(level.bigOne, big), big.at, best?.t ?? wall) : (met(drawnBigOne(level, b), best?.t ?? wall)?.t ?? null)
  /** Where it ended `metres` along the ground, and in what or in whom, for the eye and the ear; the leaves it went through on the way. */
  const ends = (metres: number, of: ActorId | 'headline' | null): { ends?: RoundEnds } => {
    if (stop === null) return {}
    const over = { x: eye.x + dir.x * metres, z: eye.z + dir.z * metres }, y = eye.y + slope * metres
    // The line is felt along in steps: where it went into the ground is on it, and not under it.
    const at: Spot = { ...over, y: of === null && stop.by === 'ground' ? Math.max(y, groundAt(level, over)) : y }
    const through = leavesOnTheWay(level, eye, dir, slope, metres)
    return { ends: { from: eye, at, ...(of === null ? { in: roundIn(level, stop, at) } : { in: null, of }), ...(through === null ? {} : { leaves: through }) } }
  }
  if (sure !== undefined && (bigT === null || distance(player.at, sure.at) < bigT)) return { to: sure.at, hit: sure.id, bigOne: false, ...ends(distance(player.at, sure.at), sure.id) }
  if (bigT !== null) return { to: add(player.at, scale(dir, bigT)), hit: null, bigOne: true, ...ends(bigT, 'headline') }
  // R423: a round in the tail or a foot of one it would have felled.
  const part = GRAZE.on && best !== null && best.part !== 'trunk' && actors[best.id]!.rounds > 0 ? { part: best.part } : {}
  return { to: add(player.at, scale(dir, best?.t ?? wall)), hit: best?.id ?? null, ...part, bigOne: false, ...ends(best?.t ?? wall, best?.id ?? null) }
}

/** The yaw that faces from `from` to `to` (as `PlayerState.yaw`: 0 faces -z). */
const yawOf = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

function enterStation(level: BreachLevel, b: BreachState, station: SiteCell, events: GameEvent[]): BreachState {
  // 05 rule 3: a man the cut cut off, waiting here, joins you (his face lights).
  const here = b.waiting.find((w) => w.station === station)?.members ?? []
  for (const member of here) events.push({ kind: 'memberJoined', member, station })
  const met: BreachState = here.length === 0 ? b : { ...b, withYou: [...b.withYou, ...here], waiting: b.waiting.map((w) => (w.station === station ? { ...w, members: [] } : w)) }
  // R39: a command center you did not sit in is a refuge with nothing in it. 05 rule 10: every station is
  // lit (the power chain and dark stations are gone). 05 step 4: no station saves.
  if (refugeDark(level, met.relaysOn, station)) {
    events.push({ kind: 'stationDead', station, relay: null })
    return met
  }
  // R121 (2026-12-18): ammunition is counted out. A rack holds the count the band gave it; you take what
  // the rifle has room for, and once it is drawn to nothing it is empty for the night. Nothing refills
  // it. The strongpoint keeps no rack.
  // Round nineteen (RACK): a rack gives when you ask at it, not as you walk in.
  const rack = RACK.onEntering ? rackAt(level, met, station) : 0
  const taken = Math.min(rack, AMMO.doorRifle.holds - met.rounds)
  const left = rack - taken
  const next: BreachState = {
    ...met,
    armed: true,
    rounds: met.rounds + taken,
    racksTaken: taken > 0 && left === 0 ? [...met.racksTaken, station] : met.racksTaken,
    racksLeft: taken > 0 ? [...met.racksLeft.filter((r) => r.station !== station), ...(left > 0 ? [{ station, rounds: left }] : [])] : met.racksLeft,
    // r92: back in the strongpoint on the contain walk, you may choose again.
    phase: station === level.strongpoint && (met.phase === 'crossing' || met.phase === 'contain') ? 'atStrongpoint' : met.phase,
  }
  if (taken > 0) events.push({ kind: 'refilled', rounds: next.rounds, taken })
  // R121: a rack taken before is empty, and says so as you come in (R95(d)'s answer, unasked).
  if (RACK.onEntering && rack === 0 && station !== level.strongpoint) events.push({ kind: 'rackEmpty', station })
  return next
}

/**
 * 05 rules 6 and 7: holding use at a job adds to its pull; at `JOB.pullSeconds` it is pulled, its socket fills
 * (`jobPulled`) and its horn begins to call the packs in its earshot, one a blast. R115: letting go keeps what
 * was pulled. The K-th socket opens the shelter's door (`lastSocket`).
 */
function holdRelay(level: BreachLevel, b: BreachState, relay: LevelRelay | null, events: GameEvent[]): BreachState {
  const holdingRelay = b.holding !== null && 'relay' in b.holding.target
  if (!relay) {
    // lane/no-screen (R237): let go, it springs back to the last place it stuck.
    const back = b.hands === undefined ? b.relayProgress : b.relayProgress.map((s, id) => (s > 0 && b.relaysOn[id] !== true ? sprungBack(s, TICK_SECONDS) : s))
    const at = back.some((s, id) => s !== b.relayProgress[id]) ? { ...b, relayProgress: back } : b
    return holdingRelay ? { ...at, holding: null } : at
  }
  // lane/no-screen (R237): with your own hands on it the bar sticks and gives (LEVER_FIGHTS).
  const was = b.relayProgress[relay.id] ?? 0
  const lean = b.hands === undefined ? null : pulledBy(was, TICK_SECONDS)
  const seconds = lean?.seconds ?? was + TICK_SECONDS
  if (lean !== null && lean.event !== null) events.push({ kind: 'hands', did: lean.event, gun: b.mapNight?.gun ?? 'rifle' })
  const hold = holdSecondsOf(relay)
  const relayProgress = b.relayProgress.map((s, id) => (id === relay.id ? Math.min(seconds, hold) : s))
  if (seconds + HOLD_EPSILON < hold) {
    events.push({ kind: 'holdProgress', share: seconds / hold })
    return { ...b, relayProgress, holding: { target: { relay: relay.id }, seconds } }
  }
  const packs = packsInEarshot(b, relay).length
  const relaysOn = b.relaysOn.map((on, id) => on || id === relay.id)
  events.push({ kind: 'jobPulled', job: relay.id, at: relay.box, packs, done: socketsDone(level, relaysOn), needed: socketsOf(level) })
  if (doorOpen(level, relaysOn) && !doorOpen(level, b.relaysOn)) {
    events.push({ kind: 'lastSocket', at: cellCentreWorld(level.strongpoint, level.cellWorldMetres) })
    events.push({ kind: 'doorOpen' })
  }
  const horn = packs > 0 ? { horn: { at: relay.box, left: packs, next: tickOf(b.tick + 1) } } : {}
  return { ...b, relaysOn, relayProgress, holding: null, ...horn, pulls: [...(b.pulls ?? []), { job: relay.id, packs }] }
}

/**
 * r93: hold use at the headline's gate for 10 seconds. R153 (2026-12-19): the flare in its pen that this once needed
 * went with the flares; contain is not offered (`level.ending.containOffered` false) until the shell is built.
 */
function holdContain(level: BreachLevel, b: BreachState, input: FirstPersonInput, events: GameEvent[]): BreachState | 'contained' {
  const gate = level.ending.headlineGate
  const atGate = distance(b.player.at, cellCentreWorld(gate, level.cellWorldMetres)) <= PLAYER.useRangeMetres
  if (!(input.use && atGate)) return b.holding === null ? b : { ...b, holding: null }
  const seconds = (b.holding !== null && 'gate' in b.holding.target ? b.holding.seconds : 0) + TICK_SECONDS
  if (seconds + HOLD_EPSILON >= HOLDS.containSeconds) return 'contained'
  events.push({ kind: 'holdProgress', share: seconds / HOLDS.containSeconds })
  return { ...b, holding: { target: { gate }, seconds } }
}

function end(act: BreachAct, b: BreachState, kind: 'contain' | 'escape', events: GameEvent[]): Advance {
  const ended: BreachAct = { ...act, breach: { ...b, phase: 'ended', holding: null, ending: { kind, sharePercent: 0 } } }
  const card = endingCard(ended)
  const final: BreachAct = { ...ended, breach: { ...ended.breach, ending: { kind, sharePercent: card.sharePercent } } }
  events.push({ kind: 'ended', ending: kind, ...(card.there === undefined ? {} : { town: true as const }) })
  return toEnding(final, events)
}

function toEnding(act: BreachAct, events: GameEvent[]): Advance {
  const ending: EndingAct = { version: act.version, seed: act.seed, act: 'ending', park: act.park, risk: act.risk, card: endingCard(act) }
  return { ok: true, state: ending, events: [...events, { kind: 'actChanged', from: 'breach', to: 'ending' }] }
}
