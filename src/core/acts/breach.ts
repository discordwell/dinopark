/**
 * Unit `breach-core`. The breach act at 30 Hz (r61 to r94): the bunker and roll call, walking,
 * the rifle and flares, stations, relays, the detail as lives, reloads, the strongpoint and the
 * ending. The animals and the headline come from `stepAnimals` (unit `breach-animals`).
 */
import type { ActorId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { Actor, ActorAttention, BreachSnapshot, BreachState, FirstPersonInput, Flare, Noise, NoiseKind, PlayerState } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { Advance, BreachAct, EndingAct, GameEvent } from '../../contract/game.ts'
import type { PublicPark } from '../../contract/park.ts'
import { levelColliders } from '../../level/geometry.ts'
import { stepAnimals } from '../breach/animals/step.ts'
import { endingCard } from '../breach/ending.ts'
import { fedAt, fedOneTick, losesTheNight, memberLost, nightLost, playerDied, reload, resolveHits, shielded } from '../breach/hits.ts'
import { doorOpen, doorRelaysOf, holdSecondsOf, hornsWhenOn, rackAt, refugeDark, relayInReach, relayOnInReach } from '../breach/power.ts'
import { insideOf, movePlayer, stopAtBodies } from '../breach/player.ts'
import { advanceOpening } from '../breach/opening.ts'
import { pickUpMap, stepMap } from '../breach/map.ts'
import { litAt } from '../breach/sight.ts'
import { AMMO, DOOR, HOLDS, MAP, PLAYER, SECOND_DEATH, SHOT_RADIUS, WAKE } from '../data/breach.ts'
import { FLARE, FODDER, TRUCE } from '../data/animals.ts'
import { SITE, TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld, flareId, tickOf } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { lineOfSight, raycast } from '../geom/ray.ts'
import { rayHit } from '../geom/shapes.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'

/** A hold that has run this long has run its full time; sums of tick lengths fall a hair short. */
const HOLD_EPSILON = 1e-9

/** One tick. When the breach ends it moves to the ending act with `endingCard`. */
export function advanceBreach(act: BreachAct, input: FirstPersonInput): Advance {
  const { level } = act
  if (act.breach.phase === 'ended') return toEnding(act, [])
  const events: GameEvent[] = []
  let b: BreachState = { ...act.breach, tick: tickOf(act.breach.tick + 1) }

  // ---- R51: the opening scene, until you pick the map up; the park waits for it
  if (b.opening !== null) {
    const scene = advanceOpening(level, b, input)
    events.push(...scene.events)
    if (!scene.done) return { ok: true, state: { ...act, breach: scene.state }, events }
    return { ok: true, state: { ...act, breach: startSneak(level, scene.state, events) }, events }
  }

  // ---- R80: the waking after a death: your input is ignored while the screen shows the death and its red beat
  const waking = b.wokeAt !== undefined && b.tick - b.wokeAt <= Math.round((WAKE.holdSeconds + WAKE.redSeconds) * TICK_HZ)
  if (waking) input = IDLE_INPUT

  // ---- walking (r74, r80), and the strongpoint's door shut until every relay is on (r75; R90: every relay the way out needs)
  const before = b.player
  const moved = movePlayer(level, before, input, TICK_SECONDS)
  // Round eleven (BODY): you stop at a living animal's body.
  const stopped = moved.player.underground === null ? stopAtBodies(level, before.at, moved.player.at, b.actors) : moved.player.at
  let player = stopped === moved.player.at ? moved.player : { ...moved.player, at: stopped, inside: insideOf(level, stopped) }
  let walkedCells = moved.walkedCells
  const barred = !doorOpen(level, b.relaysOn)
  if (player.inside === level.strongpoint && before.inside !== level.strongpoint && barred) {
    player = { ...player, at: before.at, inside: before.inside, underground: before.underground, walkedMetres: before.walkedMetres }
    walkedCells = 0
  }
  if (player.stance !== 'crouch' && Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) {
    events.push({ kind: 'footstep', stance: player.stance })
  }
  player = { ...player, cooldown: Math.max(0, before.cooldown - 1) }

  // ---- the rifle (r81): the ray meets the first standing actor within range, short of any wall
  let shotFrom: Vec2 | null = null
  let shotHit: ActorId | null = null
  let rounds = b.rounds
  // R53: unarmed, the fire key does nothing.
  if (input.fire && b.armed && player.cooldown === 0) {
    if (rounds > 0) {
      rounds -= 1
      player = { ...player, cooldown: Math.round(AMMO.fireSeconds * TICK_HZ) }
      const shot = fireRay(level, player, b.actors, b.attention)
      shotFrom = player.at
      shotHit = shot.hit
      events.push({ kind: 'shot', from: player.at, to: shot.to, hit: shot.hit })
    } else {
      events.push({ kind: 'dryFire' })
    }
  }

  // ---- a flare (r82), thrown where you look, short of any wall
  let flareThrown: Flare | null = null
  let flares = b.flares
  let nextId = b.nextId
  if (input.flare && flares > 0) {
    flares -= 1
    flareThrown = { id: flareId(nextId), at: throwPoint(level, player), secondsLeft: FLARE.burnSeconds }
    nextId += 1
    events.push({ kind: 'flareThrown', flare: flareThrown.id, at: flareThrown.at })
  }
  b = { ...b, player, rounds, flares, nextId }

  // ---- R19: the relay you hold use at. R115: the horn sounds the tick the hold begins (R87 had it when it came on)
  // R123: in the moments after a member steps in the hold lets go by itself, keeping what was held.
  const shield = shielded(b)
  const relay = input.use && !shield ? relayInReach(level, b) : null
  // R101: the lead relay comes on quietly.
  const comesOn = relay !== null && hornsWhenOn(relay) && !(b.relaysOn[relay.id] ?? false) && (b.relayProgress[relay.id] ?? 0) <= HOLD_EPSILON ? relay.box : null

  // ---- R54: the loud acts of this tick
  const noises = loudActs(player, shotFrom, flareThrown, comesOn)
  b = { ...b, noises }

  // ---- R30: once you have the map, or restart at the door, no pack hunts you until you leave the
  // door's cell or 10 seconds pass
  const doorSince = b.doorSince ?? null
  const doorGrace =
    (doorSince !== null && cellOfWorld(player.at, level.cellWorldMetres) === level.door && b.tick - doorSince < DOOR.graceSeconds * TICK_HZ)
  if (!doorGrace && doorSince !== null) b = { ...b, doorSince: null }

  // ---- R95(d): nothing answers use with nothing (R116: no detail waits at a station's door to be called)
  if (input.use && !b.useHeld) answerUse(level, b, events)
  // ---- R90: use pressed at the strongpoint's barred door sounds a locked door; its step saves
  if (barred && player.inside === null && player.underground === null) {
    const step = (p: PlayerState): boolean => distance(nearestOfRefuge(level, level.strongpoint, p.at), p.at) <= PLAYER.useRangeMetres
    if (input.use && !b.useHeld && step(player)) events.push({ kind: 'doorBarred' })
    // A step save never holds a hunt under way, or every reload would die in the same leap (seed 59).
    const hunted = b.attention.some((a) => a.state === 'hostile')
    if (step(player) && !step(before) && !hunted) {
      b = { ...b, save: { at: level.strongpoint, snapshot: snapshotOf(b) } }
      events.push({ kind: 'saved', at: level.strongpoint })
    }
  }
  b = { ...b, useHeld: input.use }

  // ---- R108: you do not see the detail. Nobody walks your trail and no companion clock runs: the
  // members with you (`withYou`) are lives that take a lethal hit for you (r84), seen only then.
  const lit = litAt(level, b.relaysOn, player.at)

  // ---- the animals and the headline (unit breach-animals)
  // R91: a feeding's time runs from when you come back to where it killed you.
  const fedNow = fedOneTick(b, player.at)
  if (fedNow !== b.fed) b = { ...b, fed: fedNow }
  const fed = fedAt(b)
  const animals = stepAnimals(level, {
    tick: b.tick,
    player,
    shotFrom,
    shotHit,
    flareThrown,
    noises,
    actors: b.actors,
    attention: b.attention,
    headline: b.headline,
    activeFlares: flareThrown ? [...b.activeFlares, flareThrown] : b.activeFlares,
    walkedCells,
    unarmed: !b.armed,
    doorGrace: doorGrace || waking,
    ...(fed.size > 0 ? { fed } : {}),
    lit,
    ...(shield ? { shielded: true } : {}),
  })
  // For sound (asked by look): each loud act, and each actor whose attention turned this tick.
  for (const noise of noises) events.push({ kind: 'noise', noise })
  // R81: an animal near you that begins to warn knocks the map down.
  let warnedNear = false
  animals.attention.forEach((now, id) => {
    const actor = animals.actors[id]
    const was = b.attention[id]?.state ?? 'ignoring'
    if (actor !== undefined && now.state !== was) events.push({ kind: 'attention', actor: actor.id, at: actor.at, state: now.state, by: now.by })
    if (actor !== undefined && now.state === 'warning' && was === 'ignoring' && distance(actor.at, b.player.at) <= MAP.warningLowersMetres) warnedNear = true
  })
  b = { ...b, actors: animals.actors, attention: animals.attention, headline: animals.headline, activeFlares: animals.activeFlares }
  events.push(...animals.events)

  // ---- the detail as lives (r84 to r87); alone, a hit kills you and you reload (r86, R12)
  const hit = resolveHits(b, level, animals.hits)
  events.push(...hit.events)
  if (playerDied(b, hit.state)) {
    // The clock runs on through a reload so the card times the whole breach.
    const reloaded = reload(hit.state, level)
    // R129 (2) (2026-12-18): with nobody of the detail left, going down loses the night: it begins again at the door, whole.
    if (losesTheNight(hit.state, reloaded)) {
      events.push({ kind: 'reloaded', at: 'door', armed: false, nightLost: true })
      return { ok: true, state: { ...act, breach: nightLost(hit.state, level) }, events }
    }
    // R129 (1): and it costs a man.
    const cost = memberLost(reloaded)
    const restored = cost.state
    // R97: dying on the contain walk, with nobody left to take the blow, is the contain failed. You
    // reload at the save; the strongpoint now offers only escape, and the headline hunts as on the way.
    const failed = b.phase === 'contain'
    const backAtStrongpoint = restored.save.at === level.strongpoint
    const phase = backAtStrongpoint ? ('atStrongpoint' as const) : failed ? ('crossing' as const) : restored.phase
    const headline = restored.headline.phase === 'contain' ? { ...restored.headline, phase: 'away' as const } : restored.headline
    const back = { ...restored, phase, headline, tick: b.tick, wokeAt: b.tick, ...(failed ? { containFailed: b.tick } : {}) }
    if (failed) events.push({ kind: 'containFailed', at: b.player.at })
    events.push({ kind: 'reloaded', at: back.save.at, armed: back.armed, ...(cost.lost === null ? {} : { lost: cost.lost }) })
    const newlyFed = (back.fed ?? []).find((f) => !(hit.state.fed ?? []).includes(f))
    if (newlyFed !== undefined) events.push({ kind: 'fed', by: newlyFed.by, seconds: SECOND_DEATH.fedSeconds })
    // R91 with R74: power switched on since a save made in a station that waited for it stays on, so
    // you wake in a lit station and are given what walking in gives: its people, its locker (found in
    // round seven: twist-aware seed 5's first-timer woke in the south station after its relay came on,
    // and Marsh, waiting there, never came out, for the rest of the night).
    const at = back.save.at
    const lit = at !== 'door' && back.player.inside === at && refugeDark(level, back.save.snapshot.relaysOn, at) && !refugeDark(level, back.relaysOn, at)
    return { ok: true, state: { ...act, breach: lit ? enterStation(level, back, at, events) : back }, events }
  }
  const bodies = hit.state.hits.slice(b.hits.length).filter((h) => h.takenBy !== 'player' && h.died).length
  b = hit.state

  // ---- stations (r83): refill, save and hand over every time you enter; the strongpoint counts
  const entered = b.player.inside !== null && b.player.inside !== before.inside ? b.player.inside : null
  if (entered !== null) b = enterStation(level, b, entered, events)

  // ---- relays (r77, R19) and the strongpoint door (r75)
  const onBefore = b.relaysOn
  b = holdRelay(level, b, relay, events)

  // ---- R42, R56: the map up or down, and the blue ink
  const restored = level.relays.filter((r) => b.relaysOn[r.id] && !onBefore[r.id]).map((r) => r.cell)
  b = { ...b, map: stepMap(level, b, input.map === true, restored, bodies, warnedNear) }

  // ---- the strongpoint (r92) and contain (r93)
  if (b.phase === 'atStrongpoint') {
    // R97: a failed contain is not offered again.
    // R97: escaping after contain was chosen is the contain failed too (walked back with the detail
    // gone, r92), one event as a death on the walk is; once failed it is not said again.
    if (input.choose === 'escape' && b.containFrom !== undefined && b.containFailed === undefined) {
      events.push({ kind: 'containFailed', at: b.player.at })
      b = { ...b, containFailed: b.tick }
    }
    if (!level.ending.containOffered || b.containFailed !== undefined || input.choose === 'escape') return end(act, b, 'escape', events)
    if (input.choose === 'contain') b = { ...b, phase: 'contain', holding: null, headline: { ...b.headline, phase: 'contain' }, containFrom: b.containFrom ?? b.tick }
  } else if (b.phase === 'contain') {
    const held = holdContain(act.park, level, b, input, events)
    if (held === 'contained') return end(act, b, 'contain', events)
    b = held
  }

  return { ok: true, state: { ...act, breach: b }, events }
}

/** What a save stores: the breach less its save, hit log, reloads, phase, hold and ending. */
export function snapshotOf(b: BreachState): BreachSnapshot {
  const { tick, player, armed, rounds, flares, withYou, waiting, dead, relaysOn, relayProgress, flaredStations, racksTaken, racksLeft, headline, actors, attention, activeFlares } = b
  return { tick, player, armed, rounds, flares, withYou, waiting, dead, relaysOn, relayProgress, flaredStations, racksTaken, racksLeft, headline, actors, attention, activeFlares }
}

/**
 * R54: a shot (where you fire from), a sprint's footfalls (where you are), a flare (where it lands)
 * and (R87) a relay coming on (at the relay). Each carries as far as the truce table says. R63: a
 * station's door is quiet.
 */
function loudActs(player: PlayerState, shotFrom: Vec2 | null, flare: Flare | null, relay: Vec2 | null): Noise[] {
  const out: Noise[] = []
  const noise = (kind: NoiseKind, at: Vec2): void => {
    out.push({ kind, at, cells: TRUCE.noise[kind].cells })
  }
  if (shotFrom !== null) noise('shot', shotFrom)
  if (player.stance === 'sprint') noise('sprint', player.at)
  if (flare !== null) noise('flare', flare.at)
  if (relay !== null) noise('relay', relay)
  return out
}

/**
 * The relay a refuge's `stationDead` points to (R126 (b): the lead turns to it): a staffed station's
 * `poweredBy`. Round eleven (stranger H pressed E at four dark stations of sprawling and "E did nothing":
 * one dark from the start, or a closed command center, waits for no relay, so the answer was empty): the
 * relay that wakes the nearest station still waiting for power, the first rifle's first while you are
 * unarmed; with none waiting, the first job on the board not yet on; none once all are on.
 */
function wakingRelayOf(level: BreachLevel, b: BreachState, cell: SiteCell): RelayId | null {
  const own = level.stations.find((s) => s.cell === cell)?.poweredBy
  if (own !== undefined) return own
  const m = level.cellWorldMetres
  const from = cellCentreWorld(cell, m)
  const waiting = level.stations
    .filter((s) => s.poweredBy !== undefined && !(b.relaysOn[s.poweredBy] ?? false))
    .sort((x, y) => Number(!b.armed && y.cell === level.firstRifle) - Number(!b.armed && x.cell === level.firstRifle) || distance(from, cellCentreWorld(x.cell, m)) - distance(from, cellCentreWorld(y.cell, m)) || x.cell - y.cell)
  return waiting[0]?.poweredBy ?? doorRelaysOf(level).find((id) => !(b.relaysOn[id] ?? false)) ?? null
}

/**
 * R95(d): use pressed where nothing it can do happens is answered all the same: at a relay already on
 * (`relayAlreadyOn`); inside a refuge with no power, or at its door (`stationDead`, with the relay it
 * waits for); inside a lit station, whose rack you emptied coming in (`rackEmpty`). The strongpoint's
 * barred door answers for itself (R90, `doorBarred`), and a station's door with your detail at it is R62's.
 */
function answerUse(level: BreachLevel, b: BreachState, events: GameEvent[]): void {
  const { player } = b
  if (relayInReach(level, b) !== null) return
  const on = relayOnInReach(level, b)
  if (on !== null) return void events.push({ kind: 'relayAlreadyOn', relay: on.id })
  const refuges = [...level.stations.map((s) => s.cell), ...(level.closedCenters ?? []).map((c) => c.door)]
  const inside = player.inside !== null && refuges.includes(player.inside) ? player.inside : null
  const at = inside ?? (player.underground === null ? refuges.find((c) => distance(nearestOfRefuge(level, c, player.at), player.at) <= PLAYER.useRangeMetres) : undefined) ?? null
  if (at === null) return
  if (refugeDark(level, b.relaysOn, at)) events.push({ kind: 'stationDead', station: at, relay: wakingRelayOf(level, b, at) })
  else if (inside !== null) events.push({ kind: 'rackEmpty', station: inside })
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
  events.push({ kind: 'rollCall', lines: level.rollCall })
  // Stranger F (round ten, both parks: "just after taking the map, the view pointed at the sky"): the look
  // you took the map with is kept, pitch too; the cut's level look snapped a player looking down at it upward.
  const player = { ...b.save.snapshot.player, at: b.player.at, yaw: b.player.yaw, pitch: b.player.pitch, sprintLeft: b.player.sprintLeft }
  const detail = [...b.withYou, ...b.waiting.flatMap((w) => w.members)]
  // 05 rule 1: the dead man's rifle lies by the map, part loaded; the same hand takes both.
  const sneak: BreachState = {
    ...b, player, armed: true, rounds: level.start.rounds, phase: 'crossing', opening: null, doorSince: b.tick, map: pickUpMap(level, b.tick),
    withYou: detail, waiting: b.waiting.map((w) => ({ ...w, members: [] })),
  }
  // R129 (2): where a lost night begins again (doorSnapshot rebuilds the rest from the level).
  return { ...sneak, save: { at: 'door', snapshot: snapshotOf(sneak) }, cut: { player, tick: b.tick } }
}

/**
 * r81: the ray meets the first standing actor within range, short of any wall. 05 rule 2: a shot fired
 * within `AMMO.sureDegrees` of a one-hit animal that has not seen you (ignoring you, its sight clock at
 * nothing) and nearer than what the ray meets never misses it.
 */
function fireRay(level: BreachLevel, player: PlayerState, actors: readonly Actor[], attention: readonly ActorAttention[]): { to: Vec2; hit: ActorId | null } {
  const dir = forward(player.yaw)
  const range = AMMO.rangeCells * level.cellWorldMetres
  const colliders = levelColliders(level)
  const wall = raycast(colliders, player.at, dir, range, (c) => c.blocksSight)?.distance ?? range
  let best: { id: ActorId; t: number } | null = null
  for (const actor of actors) {
    if (actor.mode === 'dead') continue
    const t = rayHit({ kind: 'circle', center: actor.at, radius: SHOT_RADIUS[actor.kind] }, player.at, dir, best?.t ?? wall)
    if (t !== null && (best === null || t < best.t)) best = { id: actor.id, t }
  }
  const sure = (FODDER.roundsToDrop > 0 ? actors : []).filter((a) => {
    const att = attention[a.id]
    if (a.mode === 'dead' || a.rounds !== FODDER.roundsToDrop || att === undefined || att.state !== 'ignoring' || att.noticed > 0) return false
    const d = distance(player.at, a.at)
    if (d > range || (best !== null && d >= best.t)) return false
    const off = Math.abs(Math.atan2(Math.sin(yawOf(player.at, a.at) - player.yaw), Math.cos(yawOf(player.at, a.at) - player.yaw)))
    return off <= (AMMO.sureDegrees * Math.PI) / 180 && lineOfSight(colliders, player.at, a.at)
  }).sort((x, y) => distance(player.at, x.at) - distance(player.at, y.at))[0]
  if (sure !== undefined) return { to: sure.at, hit: sure.id }
  return { to: add(player.at, scale(dir, best?.t ?? wall)), hit: best?.id ?? null }
}

/** The yaw that faces from `from` to `to` (as `PlayerState.yaw`: 0 faces -z). */
const yawOf = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function throwPoint(level: BreachLevel, player: PlayerState): Vec2 {
  const dir = forward(player.yaw)
  const wall = raycast(levelColliders(level), player.at, dir, AMMO.flareThrowMetres, (c) => c.blocksMove)
  const reach = wall ? Math.max(0, wall.distance - PLAYER.radius) : AMMO.flareThrowMetres
  return add(player.at, scale(dir, reach))
}

function enterStation(level: BreachLevel, b: BreachState, station: SiteCell, events: GameEvent[]): BreachState {
  // R60: a dark station is a refuge that saves, with no one in it and nothing in its locker; so is a
  // command center you did not sit in (R39), and a staffed station before its relay's power (R74).
  if (refugeDark(level, b.relaysOn, station)) {
    // R95(d) (proof's finding of 2026-12-17 20:09Z): it saves, and says it has no power.
    events.push({ kind: 'stationDead', station, relay: wakingRelayOf(level, b, station) })
    events.push({ kind: 'saved', at: station })
    return { ...b, save: { at: station, snapshot: snapshotOf(b) } }
  }
  // R17: a station's one flare is yours the first time you come in with a hand free for it.
  const flare = !b.flaredStations.includes(station) && b.flares < AMMO.maxFlares
  // R121 (2026-12-18): ammunition is counted out. A rack holds the count the band gave it; you take what
  // the rifle has room for, and once it is drawn to nothing it is empty for the night. Nothing refills
  // it. The strongpoint keeps no rack. (Round nine: a rack that gave once and kept nothing back left a
  // park with one lit station a night's count of one load, and first-timers died dry 8 times a night.)
  const rack = rackAt(level, b, station)
  const taken = Math.min(rack, AMMO.stationRounds - b.rounds)
  const left = rack - taken
  const next: BreachState = {
    ...b,
    // R53: the first station gives the rifle.
    armed: true,
    rounds: b.rounds + taken,
    flares: flare ? Math.min(AMMO.maxFlares, b.flares + AMMO.stationFlares) : b.flares,
    flaredStations: flare ? [...b.flaredStations, station] : b.flaredStations,
    racksTaken: taken > 0 && left === 0 ? [...b.racksTaken, station] : b.racksTaken,
    racksLeft: taken > 0 ? [...b.racksLeft.filter((r) => r.station !== station), ...(left > 0 ? [{ station, rounds: left }] : [])] : b.racksLeft,
    // r92: back in the strongpoint on the contain walk, you may choose again.
    phase: station === level.strongpoint && (b.phase === 'crossing' || b.phase === 'contain') ? 'atStrongpoint' : b.phase,
  }
  if (taken > 0 || flare) events.push({ kind: 'refilled', rounds: next.rounds, flares: next.flares })
  // R121: a rack taken before is empty, and says so as you come in (R95(d)'s answer, unasked).
  if (rack === 0 && station !== level.strongpoint) events.push({ kind: 'rackEmpty', station })
  events.push({ kind: 'saved', at: station })
  return { ...next, save: { at: station, snapshot: snapshotOf(next) } }
}

/**
 * r77, R19: holding use at a relay adds to its progress; `holdSecondsOf` it turn it on (R95(a): the
 * lead relay's are short). R87: what
 * nobody holds runs down at `HOLDS.relayFadePerSecond`.
 */
function holdRelay(level: BreachLevel, given: BreachState, relay: LevelRelay | null, events: GameEvent[]): BreachState {
  const fade = HOLDS.relayFadePerSecond * TICK_SECONDS
  const b = given.relayProgress.some((s, id) => s > 0 && id !== relay?.id && !given.relaysOn[id])
    ? { ...given, relayProgress: given.relayProgress.map((s, id) => (id === relay?.id || given.relaysOn[id] ? s : Math.max(0, s - fade))) }
    : given
  const holdingRelay = b.holding !== null && 'relay' in b.holding.target
  if (!relay) return holdingRelay ? { ...b, holding: null } : b
  const seconds = (b.relayProgress[relay.id] ?? 0) + TICK_SECONDS
  const hold = holdSecondsOf(relay)
  const relayProgress = b.relayProgress.map((s, id) => (id === relay.id ? Math.min(seconds, hold) : s))
  if (seconds + HOLD_EPSILON < hold) {
    events.push({ kind: 'holdProgress', share: seconds / hold })
    return { ...b, relayProgress, holding: { target: { relay: relay.id }, seconds } }
  }
  const relaysOn = b.relaysOn.map((on, id) => on || id === relay.id)
  events.push({ kind: 'relayOn', relay: relay.id, horn: hornsWhenOn(relay) })
  if (doorOpen(level, relaysOn) && !doorOpen(level, b.relaysOn)) events.push({ kind: 'doorOpen' })
  return { ...b, relaysOn, relayProgress, holding: null }
}

/** r93: hold use at the headline's gate for 10 seconds while a flare burns in its pen. */
function holdContain(park: PublicPark, level: BreachLevel, b: BreachState, input: FirstPersonInput, events: GameEvent[]): BreachState | 'contained' {
  const gate = level.ending.headlineGate
  const pen = park.pens.find((p) => p.id === level.headline.pen)
  const penSet = new Set(pen ? penCells(pen) : [])
  const lured = b.activeFlares.some((f) => {
    const cell = cellOfWorld(f.at, level.cellWorldMetres)
    return cell !== null && penSet.has(cell)
  })
  const atGate = distance(b.player.at, cellCentreWorld(gate, level.cellWorldMetres)) <= PLAYER.useRangeMetres
  if (!(input.use && atGate && lured)) return b.holding === null ? b : { ...b, holding: null }
  const seconds = (b.holding !== null && 'gate' in b.holding.target ? b.holding.seconds : 0) + TICK_SECONDS
  if (seconds + HOLD_EPSILON >= HOLDS.containSeconds) return 'contained'
  events.push({ kind: 'holdProgress', share: seconds / HOLDS.containSeconds })
  return { ...b, holding: { target: { gate }, seconds } }
}

function end(act: BreachAct, b: BreachState, kind: 'contain' | 'escape', events: GameEvent[]): Advance {
  const ended: BreachAct = { ...act, breach: { ...b, phase: 'ended', holding: null, ending: { kind, sharePercent: 0 } } }
  const card = endingCard(ended)
  const final: BreachAct = { ...ended, breach: { ...ended.breach, ending: { kind, sharePercent: card.sharePercent } } }
  events.push({ kind: 'ended', ending: kind })
  return toEnding(final, events)
}

function toEnding(act: BreachAct, events: GameEvent[]): Advance {
  const ending: EndingAct = { version: act.version, seed: act.seed, act: 'ending', park: act.park, risk: act.risk, card: endingCard(act) }
  return { ok: true, state: ending, events: [...events, { kind: 'actChanged', from: 'breach', to: 'ending' }] }
}
