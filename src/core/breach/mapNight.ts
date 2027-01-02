/**
 * Unit `breach-core`, lane/way, 2026-12-19. The map's night (R173 to R175; notes/design/08-finding-your-way-out.md
 * sections 2 to 4), built beside today's behind one field, `BreachState.way`: the switch (`withWay`, the test door's
 * `&way=map` and nothing else), the level's things (`wayLevelOf`), and the night's own state (`MapNight`). The owner,
 * 2026-12-19: "we do not want a guiding arrow. It should indicate that you need to look at the map."
 */
import { huntsBySight } from './sight.ts'
import type { Actor, BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { PenId, RelayId, SiteCell, Tick } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal } from '../../contract/level.ts'
import type { Bearings, Gun, MapNight, Way, WayLevel, WaySign } from '../../contract/way.ts'
import { underGround, offTheGround } from './aloft.ts'
import { FIELD_MAKES } from '../data/field.ts'
import { GATE_LEAVE, GATE_WARNS, LESSON, BEARINGS, boardHalf, CHECKPOINT, MAP_LIE, PISTOL, PLACE_SIGNS, RADIO, TOWN_GATE, WAY_BODIES } from '../data/mapNight.ts'
import { AMMO, PLAYER } from '../data/breach.ts'
import { BIG_ONE_NIGHT } from '../data/animals.ts'
import { biteOf } from '../data/opening.ts'
import { SPECIES } from '../data/species.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { wrapAngle } from './player.ts'
import { blockerKindOf, buildingDoor, gateInside, levelColliders } from '../../level/geometry.ts'
import { stairFootOf } from './lead.ts'
import { radioPlace } from './radioPlace.ts'
import { doorRelaysOf, rackPoint, socketsDone, socketsOf } from './power.ts'
import { openBetween } from '../ground/sight.ts'
import { strikesOut } from '../journey/struckOut.ts'
import { penOut, strikesHarm } from './struck.ts'
import { moveCircle } from '../geom/move.ts'
import { costFrom, fieldTo } from './way.ts'
import { openingPoint } from './opening.ts'
import { penCentre, spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'
import { groundWaysOut, mendApproaches } from './wayApproach.ts'
import type { Kind } from '../data/areas.ts'
import type { Silence } from '../data/silences.ts'
import { layZones, sleepsIn, type ZonesAsked } from './zones.ts'
import { railsNear } from './coasters.ts'
import { startRooms } from './rooms.ts'
import { clearTheGatesWay, gateFrame, gateParted } from './gateWay.ts'
import { allNightLamps, burningAt, jobLamps } from './wayLamps.ts'
import { byAName } from './roomPlace.ts'
import { cabinGone } from './chair.ts'
import { atTheGate, gateNameInView, inView, onThing, signPosts, wayColliders } from './wayBodies.ts'
import { beforeBodies, withBodies } from './bodies.ts'
import { handGunHolds } from './ownHands.ts'
import { usableOf } from './usable.ts'
import { signedDistance, type Shape } from '../geom/shapes.ts'
import { penCells } from '../park/footprint.ts'
import { createColliderSet } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { offLine } from '../journey/roadLine.ts'
import { ROAD_LIES } from '../data/journey.ts'

/** Whether the level is laid for the map's night (`withWay`): the one question every rule asks of it. */
export const mapNightOn = (level: Pick<BreachLevel, 'way'>): level is BreachLevel & { readonly way: WayLevel } => level.way !== undefined

/** The yaw that looks from `from` toward `to` (PlayerState.yaw: 0 faces north, -z; positive turns left). */
const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

/**
 * R369 (far-5, 580 to 590: its blade through a pen's wire, and six loud seconds between the two): a wreck that would lie closer than MAP_LIE.wireMetres to a
 * fence lies at the nearest place that is so far off every one, and one goes by; where there is none within MAP_LIE.shiftMetres, at the clearest there is. `open`: what is come to between the two.
 */
function clearOfWire({ park, level }: Pick<BreachAct, 'park' | 'level'>, wreck: WayLevel['airfield']['wrecks'][number], i: number, open: readonly Vec2[]): WayLevel['airfield']['wrecks'][number] {
  // The ground of every pen and range, whose fence stands on its edge: which of them stand tonight is settled after this (zones.ts).
  const m = level.cellWorldMetres, reach = MAP_LIE.shiftMetres + 12, half = { x: m / 2, z: m / 2 }
  const fenced = [...park.pens.flatMap((p) => penCells(p)), ...(park.grounds ?? []).flatMap((g) => g.cells)].map((c): Shape => { const mid = cellCentreWorld(c, m); return { kind: 'box', min: sub(mid, half), max: add(mid, half) } }).filter((b) => signedDistance(b, wreck.at).distance < reach)
  const body = (WAY_BODIES.wrecks[i % 2] ?? []).flatMap((w) => [w.a, w.b])
  const off = (at: Vec2): number => Math.min(Infinity, ...body.flatMap((p) => { const q = onThing(at, wreck.yaw, p); return fenced.map((b) => signedDistance(b, q).distance) }))
  if (off(wreck.at) >= MAP_LIE.wireMetres) return wreck
  // And moved, it leaves the radio and the way to it as open as they were laid.
  const both = (at: Vec2): number => Math.min(off(at), ...body.flatMap((p) => { const q = onThing(at, wreck.yaw, p); return open.map((o) => distance(o, q) + MAP_LIE.wireMetres - MAP_LIE.openMetres) }))
  let best = { at: wreck.at, off: both(wreck.at) }
  for (let metres = 0.5; best.off < MAP_LIE.wireMetres && metres <= MAP_LIE.shiftMetres; metres += 0.5) for (let k = 0; k < 16; k++) {
    const at = add(wreck.at, scale(forward((k * Math.PI) / 8), metres)), d = both(at)
    if (d > best.off + 1e-9) best = { at, off: d }
  }
  return best.at === wreck.at ? wreck : { ...wreck, at: best.at }
}

/**
 * The map's night's things, from the park at the cut: the checkpoint where the tunnel comes out, the pad with its wrecks,
 * the radio, the town with its locked gate, and the named things that settle the circle.
 */
export function wayLevelOf(act: Pick<BreachAct, 'park' | 'level'>, /** Whether leaves hide the radio (radioPlace.ts). */ leaves = true): WayLevel {
  const { park, level } = act
  const m = level.cellWorldMetres
  // The checkpoint: its booth beside the tunnel's door, its +Z the tunnel's way out (the accepted art's placement).
  const desk = openingPoint(level, CHECKPOINT.desk)
  const checkpoint = { desk, facing: level.opening.outward, back: null }
  // The airstrip: the helicopter's pad, today's shelter; the wrecks on an apron out past its step, which faces the way you come (its stair's
  // foot); the apron's +X, its left as it faces you, is right(along) reversed. The radio outside the shelter's door.
  const pad = cellCentreWorld(level.strongpoint, m)
  const foot = stairFootOf(level)
  const along = yawTo(pad, foot)
  const step = cellCentreWorld(level.strongpointStep, m)
  const apron = add(step, scale(forward(yawTo(pad, step)), MAP_LIE.apronOutMetres))
  const byStep = add(step, scale(forward(yawTo(step, pad)), -MAP_LIE.radioOutMetres))
  const wrecks = MAP_LIE.wrecks.map((w) => ({ at: add(add(apron, scale(forward(along), w.z)), scale(right(along), -w.x)), yaw: along + w.yaw })).map((w, i) => clearOfWire(act, w, i, [byStep, step]))
  // The town: the guests' way in, outside the visitor center's door; its gate across the road, facing the park. R199 (F):
  // the gate has a body, so where you stand at it is out on the park's side of its leaves.
  const door = buildingDoor(park, 'visitorCenter', park.visitorCenter)
  const inside = cellCentreWorld(door.inside, m)
  const townAt = cellCentreWorld(door.outside, m)
  const gate = { at: townAt, yaw: yawTo(inside, townAt) }
  const town = { cell: door.outside, at: add(townAt, scale(forward(gate.yaw), WAY_BODIES.gateFrontMetres)), gate }
  // There, or where he can come to it and see it (radioPlace.ts).
  const stands = radioPlace(act, step, byStep, gate, wayColliders({ checkpoint, airfield: { cell: level.strongpoint, at: pad, wrecks, radio: byStep }, town }), leaves), { radio } = stands
  // R194 (A): the airfield's sign on the apron's middle line, facing the way you come, where nothing stops a walk round
  // it (the wrecks' bodies counted); the town's name on its gate.
  const things = { checkpoint, airfield: { cell: level.strongpoint, at: pad, wrecks, ...stands, ...(park.aviary ? { met: true as const } : {}) }, town }
  // R212 (ruling S): placed on the park's layout, as without the night's bodies: a walk lamp's post on the straight walk
  // from the radio moved optimiser 1's sign 3 m and its ring's reading under its floor; what has a body gives way to the
  // sign's words instead (WORDS_CLEAR).
  const solid = [...beforeBodies(level).geometry.colliders.filter((c) => c.blocksMove), ...wayColliders(things)]
  const solidSet = createColliderSet(solid)
  // On the site, nothing that stops a walk near it, and walked to straight from the radio (the same open ground).
  // R208 (O): and its box clear of every building, PLACE_SIGNS.clearMetres round it (careful 68's stood half in the visitor center).
  const buildings = level.geometry.colliders.filter((c) => blockerKindOf(c)?.kind === 'building')
  const half = PLACE_SIGNS.names === null ? 0 : boardHalf(PLACE_SIGNS.names.airfield)
  const boxClear = (p: Vec2): boolean => {
    const n = Math.ceil(2 * half)
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const q = onThing(p, along, [-half + (2 * half * i) / n, -half + (2 * half * j) / n])
        if (buildings.some((c) => signedDistance(c.shape, q).distance <= PLACE_SIGNS.clearMetres)) return false
      }
    return true
  }
  const clear = (p: Vec2): boolean => cellOfWorld(p, m) !== null && solid.every((c) => signedDistance(c.shape, p).distance > PLACE_SIGNS.clearMetres) &&
    !moveCircle(solidSet, radio, sub(p, radio), PLAYER.radius).touched && boxClear(p) &&
    // R438: nor where a train of his comes by at its height.
    !railsNear(level, park, p, half + 1.2, PLACE_SIGNS.board.y.airfield + 3)
  const out = PLACE_SIGNS.airfieldOut.map((z) => onThing(apron, along, [0, z]))
  const signs = PLACE_SIGNS.names === null ? undefined : [
    { place: 'airfield' as const, at: out.find(clear) ?? out[out.length - 1]!, yaw: along },
    { place: 'town' as const, at: gate.at, yaw: gate.yaw },
  ]
  const named: WayLevel['named'][number][] = [
    { kind: 'checkpoint', at: desk },
    { kind: 'airfield', at: signs?.[0]!.at ?? pad },
    { kind: 'town', at: townAt },
    ...level.stations.map((s) => ({ kind: 'station' as const, at: cellCentreWorld(s.cell, m) })),
    ...park.pens.map((pen) => {
      const g = gateInside(park, pen)
      const a = cellCentreWorld(g.inside, m)
      const b = cellCentreWorld(g.outside, m)
      return { kind: 'penGate' as const, at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } }
    }),
  ]
  return { ...things, named, ...(signs === undefined ? {} : { signs }) }
}

/** R194 (A): where the paper rings a place the map names at the start: at its sign (the pad's or the gate's cell without names). */
export const placeCell = (level: Pick<BreachLevel, 'cellWorldMetres'>, way: WayLevel, place: 'airfield' | 'town'): SiteCell => {
  const sign = way.signs?.find((s) => s.place === place)
  return (sign === undefined ? null : cellOfWorld(sign.at, level.cellWorldMetres)) ?? (place === 'airfield' ? way.airfield.cell : way.town.cell)
}

/** R174, R198: the night's first bearings, tight (the character knows where the tunnel comes out), with where the truth lies inside them drawn from the night's seed. */
export function firstBearings(seed: number): Bearings {
  const { circleMetres, fanDegrees } = BEARINGS.tightestStanding
  const span = BEARINGS.truthMost - BEARINGS.truthLeast
  const side = unit(seed, 0, 3) < 0.5 ? -1 : 1
  return {
    circleMetres,
    fanDegrees,
    off: { share: BEARINGS.truthLeast + span * unit(seed, 0, 1), angle: 2 * Math.PI * unit(seed, 0, 2) },
    turn: side * (BEARINGS.truthLeast + span * unit(seed, 0, 4)),
  }
}

/** The bearings made as tight as at the checkpoint, where the truth lies inside them kept (R198). */
export const tightened = (b: Bearings): Bearings => {
  const { shakenUntil: _s, ...rest } = b
  return { ...rest, circleMetres: BEARINGS.tightestStanding.circleMetres, fanDegrees: BEARINGS.tightestStanding.fanDegrees }
}

/** The map's night as it stands before the checkpoint's scene: tight bearings (the character knows where the tunnel comes out), the pistol to come, no rings yet. */
export function startMapNight(tick: Tick, seed: number): MapNight {
  return { bearings: firstBearings(seed), gun: 'pistol', rings: [], newAt: tick, upSeconds: 0 }
}

/**
 * The night chosen at the test door (`&way=map`), as `withFight` chooses the second fight: its field, its state and its
 * level's things. The plain address never calls it. Called on a night at its cut or at the door (the opening not yet
 * over); `way` absent leaves the act as it is.
 */
export function withWay(given: BreachAct, way: Way | undefined, more: ZonesAsked & { /** With keepers' rooms in place of the sensors, and how they are laid. */ readonly rooms?: boolean; /** False: the radio stands where no leaves were asked. */ readonly leaves?: boolean } = {}): BreachAct {
  if (way === undefined) return given
  const act = withBigOne(given)
  // 08 section 3.3: the night starts with the pistol's rounds (level.start, read where the door's load is: startSneak, doorSnapshot).
  // Addendum 30 (2): no place the night sends you to is reached only round the back (wayApproach.ts).
  // R199 (F): the booth, the wrecks and the town's gate stop a walk, laid before anything below walks the level.
  // On a night without rooms nothing grows.
  const things = wayLevelOf(act, more.rooms === true && more.leaves !== false)
  const reach = [...act.level.relays.map((r) => r.box), ...act.level.stations.map((s) => rackPoint(act.level, s.cell)), things.airfield.radio]
  const geometry = { ...act.level.geometry, colliders: [...act.level.geometry.colliders, ...wayColliders(things, reach)] }
  // R214: and no viewing platform in the town gate's way (gateWay.ts).
  const cleared = clearTheGatesWay({ ...act.level, way: things, geometry, start: { ...act.level.start, rounds: PISTOL.rounds } })
  // home/rooms (R234): every zone's keeper room in place of the sensors (zones.ts); nothing of a sensor is laid below then.
  const zoned = more.rooms === true ? layZones(act, cleared, more) : null
  const laid = zoned ?? cleared
  // Round three, step 3: the sensors the gate waits for, MAP_LIE.jobsRung of the jobs (`jobsRung`).
  const approached = mendApproaches(zoned ?? { ...laid, doorRelays: jobsRung(laid) })
  // R214: and from inside a fenced ground, a way out where you come to its fence on the way to each ringed place.
  const mended = groundWaysOut(approached, [things.airfield.radio, things.town.at, ...doorRelaysOf(approached).flatMap((job) => approached.relays.filter((r) => r.id === job).map((r) => r.box))])
  // R182 (5): from every point of the walk a burning lamp in view as the night starts (wayLamps.ts).
  // Addendum 33 item 1, R191 (1): and at each job the gate waits for, a lamp of its own burning all night (jobLamps).
  // R202 (ruling I): at each sensor the gate waits for, its sign on two posts behind its box.
  const signed = zoned === null ? withSensorSigns(mended) : mended
  const atJobs = zoned === null ? jobLamps(signed, act.park) : []
  const lamps = [...atJobs, ...allNightLamps(signed, act.park, atJobs)]
  const lit: BreachLevel & { readonly way: WayLevel } = lamps.length === 0 ? signed : { ...signed, way: { ...signed.way, lamps } }
  // R212 (ruling S): the map's night's signs and jobs change which banners and pieces of the walk stand; their bodies are
  // laid again, and the way control comes back facing is chosen clear of them, not of the bodies the cut laid for today's
  // night (on sprawling a banner post kept from before a place's name went up 7 m into the first walk, where today's
  // night has none). Laid once more with where control comes back among the places nothing may cut off (bodies.ts).
  const bodied = withBodies(lit, act.park, act.risk) as BreachLevel & { readonly way: WayLevel }
  const level: BreachLevel = { ...lit, way: { ...lit.way, checkpoint: { ...lit.way.checkpoint, back: backAtTheCheckpoint(bodied, act.breach.actors) } } }
  const breach: BreachState = { ...act.breach, way, mapNight: startMapNight(act.breach.tick, act.level.seed) }
  const whole = withBodies(level, act.park, act.risk)
  return { ...act, level: whole, breach: zoned === null ? breach : asTheZonesHaveIt(whole, breach) }
}

/** home/rooms: the night's state for a level with its zones laid: its animals where each pen's night has them, a job a zone, every wheel unturned. */
function asTheZonesHaveIt(level: BreachLevel, b: BreachState): BreachState {
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING), headline: startHeadline(level), relaysOn: level.relays.map(() => false), relayProgress: level.relays.map(() => 0) }
  return { ...b, ...fresh, save: { ...b.save, snapshot: { ...b.save.snapshot, ...fresh } }, rooms: startRooms(level.rooms ?? [], b.tick) }
}

/**
 * R221 (the coordinating session's, 2026-12-22, reversible): the map's night's big one, and the opening's animal the same
 * one. 05 rule 8 has it "the headline, if it is a large animal and no moat holds it; otherwise the strongest large animal
 * out", and the band read "large" from the Act's list of large predators (FB_SPECIES.large: the tyrannosaur alone), so a
 * park with no tyrannosaur out had none: 96 of 180 scripted builders' parks at the game's cut (tools/big-one-parks.ts), each
 * of them with a triceratops loose. Here it is the strongest that is large at night (SPECIES' breach role), one that comes
 * at you before one that only swings, the nearest the door on a tie. Today's night keeps the band's. Undo: `act` as given.
 */
function withBigOne(act: BreachAct): BreachAct {
  const { level } = act
  const door = cellCentreWorld(level.door, level.cellWorldMetres)
  const rank = (a: LevelAnimal): readonly [number, number, number] => {
    const { role, strength } = SPECIES[a.species].breach
    return [-strength, role.kind === 'large' && role.attack !== 'tailSwing' ? 0 : 1, distance(penCentre(level, a.pen), door)]
  }
  const strongest = (from: readonly LevelAnimal[]): LevelAnimal | undefined => from.map((a) => ({ a, r: rank(a) })).sort((x, y) => x.r[0] - y.r[0] || x.r[1] - y.r[1] || x.r[2] - y.r[2] || x.a.pen - y.a.pen)[0]?.a
  // R279: the stall under his stables and the bed by the nest are for one of his own large animals, asleep. Where he has no more of them here than there are such beds, they stay for those and are not the
  // big one: a zone of three squares has often one, and on five nights of six it was that one which was out, and straw lay in the stall (tools/play/stalls.ts, 2026-12-28).
  const beds = (level.houses?.stalls ?? []).filter((s) => s.who === 'mount').length, sleepers = level.animals.filter((a) => sleepsIn(a) && a.state !== 'headline'), abed = new Set(sleepers.length <= beds ? sleepers.map((a) => a.pen) : [])
  // R335: it is there on every park: with no large one out (the island `fenced`), the strongest hunter that is, alone.
  const out = strongest(level.animals.filter((a) => a.state === 'loose' && SPECIES[a.species].breach.role.kind === 'large' && !abed.has(a.pen)))
    ?? strongest(level.animals.filter((a) => a.state !== 'held' && huntsBySight(a.species)))
  const big = level.bigOne ?? (out === undefined ? undefined : { pen: out.pen, species: out.species })
  if (!BIG_ONE_NIGHT.on || big === undefined || (level.bigOne !== undefined && level.opening.pair.large === big.species)) return act
  const next: BreachLevel = { ...level, bigOne: big, opening: { ...level.opening, pair: { large: big.species, small: biteOf(big.species) } } }
  // Its pen's animal is the big one now and no actor of its own; nobody has moved yet (the park waits for the opening).
  const spawned = { actors: spawnActors(next), headline: startHeadline(next) }
  const fresh = { ...spawned, attention: spawned.actors.map(() => IGNORING) }
  return { ...act, level: next, breach: { ...act.breach, ...fresh, save: { ...act.breach.save, snapshot: { ...act.breach.save.snapshot, ...fresh } } } }
}

/**
 * R202 (ruling I): each sensor's sign (the jobs the gate waits for, `level.doorRelays`): on the line through its box's
 * middle, its posts PLACE_SIGNS.sensorInside inside the case's back face, so the board rises from the box over the
 * thing E works and nothing new stops a walk; its face
 * looks out the box's front (LevelRelay.facing, three.js's turn of local +Z; as PlayerState.yaw, half a turn on). None
 * while PLACE_SIGNS.names.sensor is null. Map night round five (PLACE_SIGNS.board): within besideMetres of the town's
 * gate, its box high (`beside`).
 */
export function sensorSigns(level: BreachLevel): WaySign[] {
  if (PLACE_SIGNS.names === null || PLACE_SIGNS.names.sensor === null) return []
  const back = LEVEL_WORLD.relayCase.minZ + PLACE_SIGNS.sensorInside
  const town = level.way?.signs?.find((s) => s.place === 'town')
  return doorRelaysOf(level).map((job): WaySign => {
    const r = level.relays.find((x) => x.id === job)!
    const f = r.facing ?? 0
    const at = { x: r.box.x + back * exact.sin(f), z: r.box.z + back * exact.cos(f) }
    const beside = town !== undefined && distance(at, town.at) <= PLACE_SIGNS.board.besideMetres
    return { place: 'sensor', job, at, yaw: wrapAngle(f + Math.PI), ...(beside ? { beside: true as const } : {}) }
  })
}

/**
 * The level with its sensors' signs (sensorSigns): among its signs and named things, and their posts among its colliders.
 * Map night round five (PLACE_SIGNS.board): the airfield's sign within besideMetres of a sensor's stands on the nearest such
 * sensor's mast, its box over the sensor's (`beside`), its own posts gone, the place it names there with it.
 */
function withSensorSigns<L extends BreachLevel & { readonly way: WayLevel }>(level: L): L {
  const signs = sensorSigns(level)
  if (signs.length === 0) return level
  const named = signs.map((s) => ({ kind: 'sensor' as const, at: s.at, job: s.job! }))
  const was = level.way.signs ?? []
  const airfield = was.find((s) => s.place === 'airfield')
  // Not a sensor whose own box stands high by the town's gate: two boxes would stand at one height on one mast.
  const near = airfield === undefined ? [] : signs.filter((s) => s.beside !== true && distance(s.at, airfield.at) <= PLACE_SIGNS.board.besideMetres).sort((a, b) => distance(a.at, airfield.at) - distance(b.at, airfield.at))
  const mast = near[0]
  const moved = (s: WaySign): WaySign => (s.place === 'airfield' && mast !== undefined ? { place: 'airfield', at: mast.at, yaw: mast.yaw, beside: true } : s)
  const colliders = mast === undefined ? level.geometry.colliders : level.geometry.colliders.filter((c) => !c.id.startsWith('way:sign:airfield:'))
  const geometry = { ...level.geometry, colliders: [...colliders, ...signPosts(signs)] }
  const kept = mast === undefined ? level.way.named : level.way.named.map((n) => (n.kind === 'airfield' ? { ...n, at: mast.at } : n))
  return { ...level, geometry, way: { ...level.way, signs: [...was.map(moved), ...signs], named: [...kept, ...named] } }
}

/** Whether a walk of CHECKPOINT.face.clearSeconds at PLAYER.walk from `at` facing `yaw` meets nothing that stops you. */
export function clearAhead(level: BreachLevel, at: Vec2, yaw: number): boolean {
  const seconds = CHECKPOINT.face?.clearSeconds ?? 0
  return !moveCircle(levelColliders(level), at, scale(forward(yaw), PLAYER.walk * seconds), PLAYER.radius).touched
}

/**
 * Where control comes back when the checkpoint's scene has played (CHECKPOINT.back, at the counter) and the way you face
 * (CHECKPOINT.face): open ground toward the nearer ring, the booth beside or behind. Null when CHECKPOINT.back is.
 */
export function backAtTheCheckpoint(level: BreachLevel & { readonly way: WayLevel }, actors: readonly Pick<Actor, 'at' | 'mode'>[] = []): WayLevel['checkpoint']['back'] {
  if (CHECKPOINT.back === null) return null
  const at = openingPoint(level, CHECKPOINT.back)
  const face = CHECKPOINT.face
  if (face === null) return { at, yaw: wrapAngle(level.opening.outward + Math.PI) }
  const rings = [level.way.airfield.at, level.way.town.at]
  const ring = distance(at, rings[0]!) <= distance(at, rings[1]!) ? rings[0]! : rings[1]!
  const toRing = yawTo(at, ring)
  const set = levelColliders(level)
  const metres = PLAYER.walk * face.clearSeconds
  const step = (face.stepDegrees * Math.PI) / 180
  const most = Math.floor(face.mostDegrees / face.stepDegrees + 1e-9)
  const yaws: number[] = []
  for (let k = -most; k <= most; k++) yaws.push(wrapAngle(level.opening.outward + k * step))
  // Nearest the ring first; of two as near, the one nearer the booth's front.
  yaws.sort((a, b) => Math.abs(wrapAngle(a - toRing)) - Math.abs(wrapAngle(b - toRing)) || Math.abs(wrapAngle(a - level.opening.outward)) - Math.abs(wrapAngle(b - level.opening.outward)))
  // The night's animals (the feeding pair the scene showed stands 21 to 27 m out past the booth's front): a walk that
  // passes one nearer than face.pairMetres is taken only when no clear walk passes them all wider.
  const animals = actors.filter((a) => a.mode !== 'dead').map((a) => a.at)
  const wide = (yaw: number): boolean => {
    const ahead = forward(yaw)
    return animals.every((p) => {
      const along = Math.max(0, Math.min(metres, (p.x - at.x) * ahead.x + (p.z - at.z) * ahead.z))
      return distance(p, add(at, scale(ahead, along))) >= face.pairMetres
    })
  }
  let best = { yaw: yaws[0]!, walked: -1 }
  let clear: number | null = null
  for (const yaw of yaws) {
    const went = moveCircle(set, at, scale(forward(yaw), metres), PLAYER.radius)
    if (!went.touched) {
      if (wide(yaw)) return { at, yaw }
      clear ??= yaw
      continue
    }
    const walked = distance(at, went.position)
    if (walked > best.walked) best = { yaw, walked }
  }
  return { at, yaw: clear ?? best.yaw }
}

/**
 * The jobs the lockdown rings and the town's gate waits for (MAP_LIE.rung): those least out of the way from the airstrip's
 * radio to the town's gate, taken one by one while the walk from the radio through them, each next the nearest, to the gate
 * stays within its tourMetres (never fewer than its least), in the board's order. Every job when MAP_LIE.rung is null.
 */
export function jobsRung(level: BreachLevel & { readonly way: WayLevel }): readonly RelayId[] {
  const all = doorRelaysOf(level)
  const rung = MAP_LIE.rung
  if (rung === null) return all
  const { radio } = level.way.airfield
  const gate = level.way.town.at
  const box = (id: RelayId): Vec2 => level.relays.find((r) => r.id === id)!.box
  // R212 (ruling S): which jobs are out of the way is the park's layout; the walk round a kiosk or a post does not change
  // it (with the night's bodies 7 sensor rings of 208 fell out of the 63 way parks' tours by a few metres).
  const plan = beforeBodies(level)
  const walk = (from: Vec2, to: Vec2): number => costFrom(plan, fieldTo(plan, to, 1), from)
  const out = new Map(all.map((id) => [id, walk(radio, box(id)) + walk(box(id), gate)] as const))
  const order = [...all].sort((a, b) => out.get(a)! - out.get(b)! || a - b)
  const tour = (jobs: readonly RelayId[]): number => {
    let left = [...jobs]
    let at = radio
    let metres = 0
    while (left.length > 0) {
      const next = left.reduce((a, b) => (walk(at, box(b)) < walk(at, box(a)) ? b : a))
      metres += walk(at, box(next))
      at = box(next)
      left = left.filter((id) => id !== next)
    }
    return metres + walk(at, gate)
  }
  let k = Math.min(all.length, Math.max(1, rung.least))
  while (k < all.length && tour(order.slice(0, k + 1)) <= rung.tourMetres) k++
  const kept = new Set(order.slice(0, k))
  return all.filter((id) => kept.has(id))
}

/**
 * The named thing nearest `at` within BEARINGS.signMetres, or null. R202 (ruling I): a sensor's sign is a named thing once
 * its name is on the paper, from the lockdown's moment (`sensorsNamed`).
 */
export function signNear(way: WayLevel, at: Vec2, sensorsNamed = true): WayLevel['named'][number] | null {
  let best: WayLevel['named'][number] | null = null
  for (const n of way.named) {
    if (n.kind === 'sensor' && !sensorsNamed) continue
    if (distance(n.at, at) <= BEARINGS.signMetres && (best === null || distance(n.at, at) < distance(best.at, at))) best = n
  }
  return best
}

/**
 * R434, 616 (playtest far-11: "off the road the ring is wide: honest, but it cost me 40 s"): whether he stands on a road's land at something he can name and find again: a thing that stands alone there, a bridge, a made place, a tall mark, what
 * somebody left at a light. His pen draws the ring in to it then, as it does at a hut.
 */
const placed = new WeakMap<BreachLevel, readonly { readonly at: Vec2; readonly reach: number }[]>()
export function atAPlace(level: BreachLevel, at: Vec2): boolean {
  const { road, land } = level
  if (road === undefined || land === undefined) return false
  let all = placed.get(level)
  if (all === undefined) placed.set(level, (all = [
    ...(road.field?.things ?? []).map((t) => ({ at: t.at, reach: Math.min(3, FIELD_MAKES[t.kind].radius) })), ...land.stands.flatMap((s) => (s.kind === 'place' || s.kind === 'mark' ? [{ at: s.at, reach: s.radius }] : [])),
    ...land.crossings.map((c) => ({ at: { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, reach: distance(c.a, c.b) / 2 })), ...(level.finds ?? []).map((f) => ({ at: f.at, reach: 0.5 })), ...road.posts.map((p) => ({ at: p.at, reach: 0 })),
  ]))
  return all.some((p) => distance(p.at, at) <= p.reach + BEARINGS.signMetres)
}

// ---------------------------------------------------------------- bearings (08 section 2.3)

/** What one tick did that moves the bearings. */
export interface BearingsTick {
  readonly tick: Tick
  /** The map is up this tick. */
  readonly up: boolean
  /** Metres you moved this tick, and the yaw you turned (radians, either way). */
  readonly metres: number
  readonly turned: number
  /** On a run this tick. */
  readonly running: boolean
  /** A hit or a grab (a man's scene) landed this tick. */
  readonly struck: boolean
  /** A named thing is within BEARINGS.signMetres. */
  readonly nearSign: boolean
  /** R182 (3): you stand under a lamp that burns (`burningAt`); in the dark they close at BEARINGS.darkRate. Absent: lit. */
  readonly lit?: boolean
  /** The night's seed: with the tick, each step of the error's wander (R198). */
  readonly seed: number
}

const STANDING_METRES = 1e-6
const circleRate = (BEARINGS.loosest.circleMetres - BEARINGS.tightestStanding.circleMetres) / BEARINGS.tightenSeconds
const fanRate = (BEARINGS.loosest.fanDegrees - BEARINGS.tightestStanding.fanDegrees) / BEARINGS.tightenSeconds

/** `x` folded back into `[lo, hi]` at either end, as a ball off a wall. */
function reflect(x: number, lo: number, hi: number): number {
  const w = hi - lo
  if (w <= 0) return lo
  let y = (x - lo) % (2 * w)
  if (y < 0) y += 2 * w
  return lo + (y <= w ? y : 2 * w - y)
}

/**
 * R198 (ruling E): where the truth lies inside the bearings, wandered by what was done with the map down this tick:
 * `metres` walked and `quarters` turned, each already times BEARINGS.shakenRate on a run or shaken. A random walk from the
 * night's seed and the tick, its spread as the square root of each (BEARINGS.wander). The fan's share is walked folded,
 * its two sides joined at their inner ends, so it can change sides and never stands nearer its middle line than truthLeast.
 */
function wandered(b: Bearings, seed: number, tick: Tick, metres: number, quarters: number): Pick<Bearings, 'off' | 'turn'> {
  const { truthLeast: least, truthMost: most, wander } = BEARINGS
  const swing = (salt: number): number => 2 * unit(seed, tick, salt) - 1
  const off = metres <= 0 ? b.off : {
    share: reflect(b.off.share + swing(5) * wander.sharePerRootMetre * Math.sqrt(metres), least, most),
    angle: wrapAngle(b.off.angle + swing(6) * wander.anglePerRootMetre * Math.sqrt(metres)),
  }
  if (quarters <= 0) return { off, turn: b.turn }
  const span = most - least
  const folded = reflect((b.turn >= 0 ? b.turn - least : b.turn + least) + swing(7) * wander.turnPerRootQuarter * Math.sqrt(quarters), -span, span)
  return { off, turn: folded >= 0 ? least + folded : folded - least }
}

/**
 * One tick of the bearings (R182 (4): in the dark they close at BEARINGS.darkRate). With the map down they loosen: the circle by BEARINGS.circleGrowsMetres for each
 * BEARINGS.metresWalked walked, the fan by BEARINGS.fanGrowsDegrees for each quarter turn, at BEARINGS.shakenRate times
 * that on a run or for BEARINGS.shakenSeconds after a hit or a grab, never past the loosest; and where the truth lies
 * inside them wanders as far (R198). With it up they tighten, from the loosest to the standing tightest in
 * BEARINGS.tightenSeconds, and no tighter than the walking tightest while you move; where the truth lies inside them
 * stays. Up within BEARINGS.signMetres of a named thing, they are as tight as you can be at once.
 *
 * R205 (ruling L, BEARINGS.walkingUp): walking with the map up, the mark goes with you. Tighter than the walking tightest
 * as you set off, they loosen to it as a walk loosens them (the circle by BEARINGS.circleGrowsMetres for each
 * BEARINGS.metresWalked, the fan in step), not at once; looser, the circle closes by no more than
 * BEARINGS.walkingUp.closesPerMetre for each metre walked, so its middle, carried at its share of the radius off you,
 * never stands still or goes back while you walk.
 */
export function stepBearings(was: Bearings, t: BearingsTick, dt: number): Bearings {
  const shakenUntil = t.struck ? ((t.tick + Math.round(BEARINGS.shakenSeconds / dt)) as Tick) : was.shakenUntil
  const shaken = shakenUntil !== undefined && t.tick < shakenUntil
  const kept = shakenUntil === undefined || !shaken ? {} : { shakenUntil }
  const moving = t.metres > STANDING_METRES
  const where = { off: was.off, turn: was.turn }
  if (t.up) {
    const light = t.lit === false ? BEARINGS.darkRate : 1
    if (!moving) {
      const floor = BEARINGS.tightestStanding
      if (t.nearSign) return { ...kept, ...where, circleMetres: floor.circleMetres, fanDegrees: floor.fanDegrees }
      const circleMetres = Math.max(floor.circleMetres, was.circleMetres - circleRate * light * dt)
      const fanDegrees = Math.max(floor.fanDegrees, was.fanDegrees - fanRate * light * dt)
      return { ...kept, ...where, circleMetres, fanDegrees }
    }
    const floor = BEARINGS.tightestWalking
    const walkingUp = BEARINGS.walkingUp
    if (walkingUp === null) {
      if (t.nearSign) return { ...kept, ...where, circleMetres: floor.circleMetres, fanDegrees: floor.fanDegrees }
      return { ...kept, ...where, circleMetres: Math.max(floor.circleMetres, was.circleMetres - circleRate * light * dt), fanDegrees: Math.max(floor.fanDegrees, was.fanDegrees - fanRate * light * dt) }
    }
    // Tighter than walking allows: loosen toward it as walking loosens, the fan in step with the circle.
    const grows = (BEARINGS.circleGrowsMetres * t.metres) / BEARINGS.metresWalked
    const fanPerCircle = (floor.fanDegrees - BEARINGS.tightestStanding.fanDegrees) / (floor.circleMetres - BEARINGS.tightestStanding.circleMetres)
    const circleMetres = was.circleMetres <= floor.circleMetres
      ? Math.min(floor.circleMetres, was.circleMetres + grows)
      : t.nearSign ? floor.circleMetres : Math.max(floor.circleMetres, was.circleMetres - Math.min(circleRate * light * dt, walkingUp.closesPerMetre * t.metres))
    const fanDegrees = was.fanDegrees <= floor.fanDegrees
      ? Math.min(floor.fanDegrees, was.fanDegrees + grows * fanPerCircle)
      : t.nearSign ? floor.fanDegrees : Math.max(floor.fanDegrees, was.fanDegrees - fanRate * light * dt)
    return { ...kept, ...where, circleMetres, fanDegrees }
  }
  const rate = t.running || shaken ? BEARINGS.shakenRate : 1
  const circleMetres = Math.min(BEARINGS.loosest.circleMetres, was.circleMetres + (BEARINGS.circleGrowsMetres * rate * t.metres) / BEARINGS.metresWalked)
  const turnedDegrees = (Math.abs(t.turned) * 180) / Math.PI
  const fanDegrees = Math.min(BEARINGS.loosest.fanDegrees, was.fanDegrees + (BEARINGS.fanGrowsDegrees * rate * turnedDegrees) / BEARINGS.quarterTurnDegrees)
  const metres = moving ? t.metres * rate : 0
  return { ...kept, ...wandered(was, t.seed, t.tick, metres, (turnedDegrees * rate) / BEARINGS.quarterTurnDegrees), circleMetres, fanDegrees }
}

/** A number in [0, 1) from two integers, the same every time (no state, no clock). */
function unit(a: number, b: number, salt: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + salt * 0x27d4eb2f, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * R174, R198: the circle and the fan as drawn, from the truth and where the bearings carry it: the circle's middle off the
 * true place by `off.share` of its radius toward `off.angle`, the fan's middle line off the true facing by `turn` of its
 * half angle, or of BEARINGS.facingOffDegrees where that is less. `centre` world metres; `yaw` the fan's middle line.
 */
export function drawnBearings(bearings: Bearings, at: Vec2, yaw: number): { readonly centre: Vec2; readonly radiusMetres: number; readonly yaw: number; readonly halfAngle: number } {
  const r = bearings.off.share * bearings.circleMetres
  const centre = { x: at.x + exact.cos(bearings.off.angle) * r, z: at.z + exact.sin(bearings.off.angle) * r }
  const halfAngle = (bearings.fanDegrees * Math.PI) / 180
  const off = bearings.turn * Math.min(halfAngle, (BEARINGS.facingOffDegrees * Math.PI) / 180)
  return { centre, radiusMetres: bearings.circleMetres, yaw: wrapAngle(yaw + off), halfAngle }
}

// ---------------------------------------------------------------- the held map (08 section 2.2)

/**
 * R81 and R183 (1): what knocks the map down this tick, until the key is let go. On today's night a warning near you
 * (`warnedNear`); under the map's night anything that lands on you (`landed`: a hurt, a man's scene), and a warning only
 * while BEARINGS.warningKnocks.
 */
export const knocksMap = (level: Pick<BreachLevel, 'way'>, warnedNear: boolean, landed: boolean): boolean =>
  level.way === undefined ? warnedNear : landed || (BEARINGS.warningKnocks && warnedNear)

/** 08 section 2.2: whether the map is up this tick under the map's night: the key held, and not knocked down (R81). */
export const mapUpNow = (b: Pick<BreachState, 'map'>, input: Pick<FirstPersonInput, 'map'>): boolean => input.map === true && b.map !== null && b.map.knocked !== true

/**
 * 08 section 2.2: with the map up you walk and cannot run (the input's sprint is dropped before you move). The gun's
 * lowering is the tick's own (acts/breach.ts reads `mapUpNow` before a press can fire).
 */
export function heldMapInput(b: Pick<BreachState, 'map' | 'mapNight'>, input: FirstPersonInput): FirstPersonInput {
  return b.mapNight !== undefined && mapUpNow(b, input) && input.sprint ? { ...input, sprint: false } : input
}

/** Whether he stands lost with the map never raised (LESSON): about one place a while (`quiet.about`), above ground, nothing after him; once a night, the one night's. */
function standsLost(b: BreachState, night: MapNight): boolean {
  const about = b.quiet?.about
  if (b.prowl === undefined || night.armedAt === undefined || night.lessonAt !== undefined || night.asksAgainAt !== undefined || about === undefined) return false
  const since = (t: number): number => ((b.tick as number) - t) * TICK_SECONDS
  return since(night.armedAt) >= LESSON.againAfterSeconds && since(about.since) >= LESSON.lostSeconds && nothingAfterHim(b)
}

/** Whether no pair is on to him, and nothing has just had hold of him. A pair of which none is left is on to nobody: shot as it came, its mind stands at that for the rest of the leg (2026-12-26). */
export const nothingAfterHim = (b: BreachState): boolean =>
  (b.prowl ?? []).every((m) => m.knows === 'unaware' || m.knows === 'guarding' || m.knows === 'givingUp' || b.actors.every((a) => a.pack !== m.pack || a.mode === 'dead')) && (b.hurt === undefined || b.hurt === null || ((b.tick as number) - (b.hurt.at as number)) * TICK_SECONDS > 6)

/**
 * One tick of the map's night after the rest of the tick: the bearings, the map up and down, the click that shows the
 * points of interest, the lesson's first raise; and R56's circle, which under this night is the bearings circle, drawn
 * from the first frame the map is up. `before` is the state the tick began with; `clicked`, a press of fire made with
 * the map up (it did not fire).
 */
export function stepMapNight(level: BreachLevel, before: BreachState, b: BreachState, clicked: boolean, events: GameEvent[], pressedUse = false): BreachState {
  const night = b.mapNight
  const way = level.way
  if (night === undefined || way === undefined || b.map === null) return b
  const up = b.map.raisedSeconds > 0
  const wasUp = before.map !== null && before.map.raisedSeconds > 0
  const struck = events.some((e) => e.kind === 'hit' || e.kind === 'guardSaves')
  const stepped = stepBearings(night.bearings, {
    tick: b.tick,
    up,
    metres: before.player.underground === b.player.underground ? distance(before.player.at, b.player.at) : 0,
    turned: wrapAngle(b.player.yaw - before.player.yaw),
    running: b.player.stance === 'sprint',
    struck,
    nearSign: !underGround(level, b.player) && (signNear(way, b.player.at, night.lockdown !== undefined) !== null || atAPlace(level, b.player.at)),
    lit: underGround(level, b.player) || b.player.inside !== null || burningAt(level, b.relaysOn, b.player.at),
    seed: level.seed,
  }, TICK_SECONDS)
  // Below ground the name and the picture at a ladder or a tunnel's door tell him, and so his paper, where he is, map up or not (playtest far-3: it had him under the next pen).
  // R375 (far-6, 207): down from a jeep he knows the place, and wherever he stands on a road he knows by it which way he faces.
  const down = before.player.jeep !== undefined && b.player.jeep === undefined, onRoad = !underGround(level, b.player) && level.road?.lines.some((l) => offLine(l, b.player.at).d <= ROAD_LIES.half) === true
  const bearings = byAName(level, b.player) || down ? tightened(stepped) : onRoad ? { ...stepped, fanDegrees: Math.min(stepped.fanDegrees, BEARINGS.onRoadDegrees) } : stepped
  // R182 (6): each hurt is kept with whether the map was up as it landed.
  if (wasUp) events.forEach((e, i) => {
    if (e.kind === 'hit' || e.kind === 'hurt') events[i] = { ...e, mapUp: true }
  })
  if (up && !wasUp) events.push({ kind: 'mapUp' })
  if (!up && wasUp) events.push({ kind: 'mapDown' })
  const pointsShown = clicked ? night.pointsShown !== true : night.pointsShown === true
  if (clicked) events.push({ kind: 'points', shown: pointsShown })
  const raisedNow = up && !wasUp
  const { pointsShown: _p, ...rest } = night
  const next: MapNight = {
    ...rest,
    bearings,
    ...(pointsShown ? { pointsShown: true as const } : {}),
    ...(clicked ? { pointsAsked: true as const } : {}),
    ...(raisedNow ? { readAt: b.tick } : {}),
    ...(raisedNow && night.lessonAt === undefined && night.armedAt !== undefined ? { lessonAt: b.tick } : {}),
    ...(raisedNow && night.lessonAt !== undefined && night.lessonAgainAt === undefined && b.tick - night.lessonAt >= LESSON.secondAfter * TICK_HZ ? { lessonAgainAt: b.tick } : {}),
    ...(standsLost(b, night) ? { asksAgainAt: b.tick } : {}),
    upSeconds: night.upSeconds + (up ? TICK_SECONDS : 0),
  }
  const drawn = drawnBearings(bearings, b.player.at, b.player.yaw)
  const circle = up ? { at: drawn.centre, radiusMetres: drawn.radiusMetres } : null
  const lie = next.armedAt === undefined ? next : stepLie(level, way, b, next, pressedUse, events)
  const heard = events.length
  // The station whose cabin has gone down he strikes out as it goes.
  if (cabinGone(b) && !cabinGone(before)) events.push({ kind: 'rings', why: 'struck' })
  const mapNight = strikesHarm(level, b, strikesOut(level, b, lie, events), events), out = { ...b, mapNight, map: { ...b.map, circle } }
  return events.length > heard ? penOut(out) : out
}

// ---------------------------------------------------------------- the lie (08 section 4, R175 (3), R178)

/** R178 (1): which of his two lines the radio answers with: with an aviary, the rescuers turned back; else the storm. The island's cliffs are the one place that has one (R275). */
export const radioWhy = (way: Pick<WayLevel, 'airfield'>): 'storm' | 'aviary' => (way.airfield.met ? 'aviary' : 'storm')

const ticksOf = (seconds: number): number => Math.round(seconds / TICK_SECONDS)

/** MAP_LIE.seen null (ruling B undone): whether `to` is found from where you stand: within MAP_LIE.findMetres, above ground, nothing walled between `from` and one of `sights`. */
function found(level: BreachLevel, b: BreachState, to: Vec2, sights: readonly Vec2[]): boolean {
  if (underGround(level, b.player) || distance(b.player.at, to) > MAP_LIE.findMetres) return false
  return sights.some((p) => openBetween(level, b.player.at, p))
}

/**
 * R195 (ruling B, MAP_LIE.seen): the first objective at a place turns when its thing has stood in view (`inSight`) for
 * MAP_LIE.seen.holdSeconds together, or you have reached it (`reached`). Returns whether it turns now and the tick it has
 * stood in view since (undefined when it is not in view, or once it has turned).
 */
function turnsNow(level: BreachLevel, b: BreachState, inSight: boolean, since: Tick | undefined, reached: boolean): { readonly now: boolean; readonly since: Tick | undefined } {
  const viewing = inSight ? (since ?? b.tick) : undefined
  const now = (!underGround(level, b.player) && reached) || (viewing !== undefined && b.tick - viewing >= ticksOf(MAP_LIE.seen?.holdSeconds ?? 0))
  return { now, since: now ? undefined : viewing }
}

/** The night with `key` set to `tick`, or without it when `tick` is undefined. */
function withSince(n: MapNight, key: 'wreckInViewSince' | 'gateInViewSince', tick: Tick | undefined): MapNight {
  const { [key]: _was, ...rest } = n
  return tick === undefined ? rest : { ...rest, [key]: tick }
}

/**
 * One tick of the lie. The first objective turns at the airstrip on a wreck seen or the radio reached (R195), at the town
 * on its name read from its front or on standing at it (R200). The radio answers a press with his line; untried, it calls
 * by itself MAP_LIE.lockdownAfterSeconds after the wrecks (R191 (2)), and never for the town's gate (R200). Its first
 * answer crosses the airstrip's ring, so the cross comes with his words (R196). The lockdown's moment comes once: at the
 * town's gate as it is found shut, or else as the radio's first answer ends (R196, R200). It rings every job, all at once
 * (crossed where pulled already), and the character's line stands with it (R197, LOCKDOWN). Each job pulled crosses its
 * ring. When all but MAP_LIE.leftOver are pulled the town's gate begins to open. Every change of the rings is new to the
 * map's prompt.
 */
function stepLie(level: BreachLevel, way: WayLevel, b: BreachState, night: MapNight, pressedUse: boolean, events: GameEvent[]): MapNight {
  const tick = b.tick
  let n = night
  const changed = (): void => {
    n = { ...n, newAt: tick }
  }
  // R195 (B): the wrecks, on seeing one, or on reaching the radio. MAP_LIE.seen null: on coming near, as before it.
  if (n.wrecksFound === undefined) {
    const t = MAP_LIE.seen === null
      ? { now: found(level, b, way.airfield.at, [way.airfield.at, cellCentreWorld(level.strongpointStep, level.cellWorldMetres)]), since: undefined }
      : turnsNow(level, b, inView(level, way, b.player), n.wreckInViewSince, distance(b.player.at, way.airfield.radio) <= PLAYER.useRangeMetres)
    n = withSince(n, 'wreckInViewSince', t.since)
    if (t.now) {
      events.push({ kind: 'wrecksFound', at: way.airfield.at })
      n = { ...n, wrecksFound: tick }
    }
  }
  // The radio answers a press, one answer at a time.
  const answering = n.radioAt !== undefined && tick - n.radioAt < ticksOf(RADIO.answerSeconds)
  // lane/no-screen (R237): with your own hands, when the free hand is out to it.
  const atRadio = b.hands === undefined ? !underGround(level, b.player) && distance(b.player.at, way.airfield.radio) <= PLAYER.useRangeMetres : usableOf(level, b)?.kind === 'radio'
  if (pressedUse && !answering && atRadio) {
    events.push({ kind: 'radio', at: way.airfield.radio, why: radioWhy(way) })
    n = { ...n, radioAt: tick }
  }
  // R200 (G): the town's gate, locked, on its name read from its front or on standing at it, not once it has begun to open.
  let gateFoundNow = false
  if (n.gateFound === undefined && n.gateOpens === undefined && n.gateUnlocked === undefined) {
    // In the one night only at the gate itself: "Locked" was said 25 m before he had touched it (playtest far-1, 279).
    const t = turnsNow(level, b, b.rooms === undefined && gateNameInView(level, way, b.player), n.gateInViewSince, atTheGate(way, b.player.at))
    n = withSince(n, 'gateInViewSince', t.since)
    gateFoundNow = t.now
  }
  if (gateFoundNow) {
    events.push({ kind: 'gateShut', at: way.town.gate.at })
    n = { ...n, gateFound: tick }
  }
  // R191 (2): the lie turns with a sound and his words. Untried, the radio calls on its own, heard from where it stands;
  // R200 (G): only at the airfield, after the wrecks.
  const calls = n.radioAt === undefined && n.wrecksFound !== undefined && tick - n.wrecksFound >= ticksOf(MAP_LIE.lockdownAfterSeconds)
  if (calls) {
    events.push({ kind: 'radio', at: way.airfield.radio, why: radioWhy(way) })
    n = { ...n, radioAt: tick }
  }
  // R196 (C): his words cross the airstrip's ring: the ride out is gone.
  if (n.radioAt === tick && n.rings.some((r) => r.kind === 'airfield' && !r.crossed)) {
    events.push({ kind: 'rings', why: 'crossed' })
    n = { ...n, rings: n.rings.map((r) => (r.kind === 'airfield' ? { ...r, crossed: true, since: tick } : r)) }
    changed()
  }
  // The lockdown's moment, once: at the town's gate as it is found shut (R200), the line about the gate before you; else
  // at the airfield as the radio's answer ends (R196). Told at the gate, the airfield's radio later brings only its words.
  const answered = n.wrecksFound !== undefined && n.radioAt !== undefined && tick - n.radioAt >= ticksOf(RADIO.answerSeconds)
  if (n.lockdown === undefined && (gateFoundNow || answered)) {
    const at = gateFoundNow ? 'town' : 'airfield'
    const jobs = doorRelaysOf(level).map((job) => ({ kind: 'job' as const, cell: level.relays.find((r) => r.id === job)!.cell, job, crossed: b.relaysOn[job] === true, since: tick }))
    events.push({ kind: 'lockdown', at }, { kind: 'rings', why: 'lockdown' })
    n = { ...n, lockdown: { tick, at }, rings: [...n.rings, ...jobs] }
    changed()
  }
  // Told at the airfield what holds the gates, he had nothing said to him at the gate itself, and stood a hundred seconds at it (playtest day-3, 2026-12-26). At the gate, and not in the tunnel two metres and a half under it (2026-12-31).
  if (n.lockdown !== undefined && n.lockdown.tick !== tick && n.gateOpens === undefined && n.gateUnlocked === undefined && b.rooms !== undefined && atTheGate(way, b.player.at) && !underGround(level, b.player)
    && tick - Math.max(n.gateToldAt ?? -Infinity, n.lockdown.at === 'town' ? n.lockdown.tick : -Infinity) >= ticksOf(MAP_LIE.gateStillSeconds)) {
    events.push({ kind: 'gateStill', at: way.town.gate.at })
    n = { ...n, gateToldAt: tick }
  }
  // Each job pulled crosses its ring.
  const pulled = n.rings.some((r) => r.kind === 'job' && !r.crossed && b.relaysOn[r.job!] === true)
  if (pulled) {
    events.push({ kind: 'rings', why: 'crossed' })
    n = { ...n, rings: n.rings.map((r) => (r.kind === 'job' && !r.crossed && b.relaysOn[r.job!] === true ? { ...r, crossed: true, since: tick } : r)) }
    changed()
  }
  // The last sensor, or the last zone's all-clear: the town's gate begins to open.
  const sensorsDone = socketsDone(level, b.relaysOn) >= socketsOf(level)
  const asYouCome = TOWN_GATE.comes.on && b.hands !== undefined
  if (n.gateOpens === undefined && n.gateUnlocked === undefined && sensorsDone) {
    events.push({ kind: asYouCome ? 'gateUnlocks' : 'gateOpens', at: way.town.gate.at })
    n = { ...n, [asYouCome ? 'gateUnlocked' : 'gateOpens']: tick }
    changed()
  }
  if (n.gateOpens === undefined && n.gateUnlocked !== undefined && !underGround(level, b.player) && comesToTheGate(level, b, way.town.gate.at)) {
    events.push({ kind: 'gateWarns', at: way.town.gate.at }, { kind: 'gateOpens', at: way.town.gate.at })
    n = { ...n, gateOpens: tick }
  }
  return n
}

/** R335: whether he is near the gate with it in plain sight, or at it. */
const comesToTheGate = (level: BreachLevel, b: BreachState, gate: Vec2): boolean => {
  const gap = distance(b.player.at, gate)
  return gap <= TOWN_GATE.comes.at || (gap <= TOWN_GATE.comes.metres && openBetween(level, b.player.at, gate, 3.5))
}

/** R178 (4): the night ends at the town's gate once it stands open and you are at it. */
export function outAtTheGate(level: BreachLevel, b: BreachState): boolean {
  const opens = b.mapNight?.gateOpens
  if (level.way === undefined || opens === undefined || b.player.underground !== null || offTheGround(level, b.player)) return false
  // R214: or anywhere in the open gap, its whole width (TOWN_GATE.gap).
  const { across, out } = gateFrame(level.way, b.player.at)
  // On the one night he has gone through between its leaves by his own feet (gateLeave.ts `throughTheGap`) and is a step or two past them.
  if (TOWN_GATE.comes.on && b.hands !== undefined) return gateParted(b) > 0 && Math.abs(across) <= GATE_LEAVE.free.road.half + 0.01 && out <= -TOWN_GATE.comes.past && out >= -TOWN_GATE.comes.beyond
  if (b.tick - opens < ticksOf(GATE_WARNS.seconds + MAP_LIE.gateOpenSeconds)) return false
  return distance(b.player.at, level.way.town.gate.at) <= MAP_LIE.gateReachMetres || (Math.abs(across) <= TOWN_GATE.gap.half && Math.abs(out) <= TOWN_GATE.gap.deep)
}

// ---------------------------------------------------------------- the checkpoint and the pistol (08 section 3)

/** The two rings at the checkpoint (R175 (3), R178 (1)): the airstrip and the town, drawn at `tick`. */
const startRings = (level: BreachLevel, way: WayLevel, tick: Tick): MapNight['rings'] => [
  { kind: 'airfield', cell: placeCell(level, way, 'airfield'), crossed: false, since: tick },
  { kind: 'town', cell: placeCell(level, way, 'town'), crossed: false, since: tick },
]

/**
 * R175 (1), (3): the checkpoint's scene is over: the pistol (level.start's rounds, PISTOL.rounds under this night) and the
 * map are in your hands and control is back; the bearings are tight, for the character knows where the tunnel comes out;
 * the two rings are drawn, and are new. Today's night: as it was.
 */
export function armUnderMap(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const night = b.mapNight
  if (night === undefined || level.way === undefined) return b
  events.push({ kind: 'checkpoint', beat: 'ends' }, { kind: 'rings', why: 'start' })
  return { ...b, mapNight: { ...night, gun: 'pistol', bearings: tightened(night.bearings), rings: startRings(level, level.way, b.tick), newAt: b.tick, armedAt: b.tick } }
}

/** The rounds the gun in your hands holds: the pistol's under the map's night until a rack gives the rifle; else the rifle's. */
export const gunHolds = (b: Pick<BreachState, 'mapNight' | 'hands'>): number => (b.mapNight?.gun === 'pistol' ? handGunHolds(b, PISTOL.holds) : AMMO.doorRifle.holds)

/**
 * 08 section 3.3, R179 (1) ("a rack's rounds are the rifle's, not the pistol's"): a weapon station's rack under the map's
 * night. Holding the pistol, the hands draw the rifle (the station's, or your own holstered one) and the pistol is
 * holstered with what it held; the rack's rounds go into the rifle, as many as it has room for. Holding the rifle, as
 * today. Returns the state with the rifle in hand (before the rack's rounds) and the room in it, or null on today's night.
 */
export function rifleAtRack(b: BreachState, events: GameEvent[]): { readonly state: BreachState; readonly room: number } | null {
  const night = b.mapNight
  if (night === undefined) return null
  if (night.gun === 'rifle' || !PISTOL.rackGivesRifle) return { state: b, room: gunHolds(b) - b.rounds }
  const rifle = night.holstered?.gun === 'rifle' ? night.holstered.rounds : null
  if (rifle !== null) events.push({ kind: 'drawn', gun: 'rifle', rounds: rifle })
  const state: BreachState = { ...b, rounds: rifle ?? 0, mapNight: { ...night, gun: 'rifle', holstered: { gun: 'pistol', rounds: b.rounds } } }
  return { state, room: AMMO.doorRifle.holds - (rifle ?? 0) }
}

/** R179 (1), R207: with the gun in hand dry and its last shot over, the hands draw the holstered one by themselves if it holds rounds (src/core/acts/breach.ts, before any press). Null: nothing to draw. */
export function drawOther(b: BreachState, events: GameEvent[]): BreachState | null {
  const night = b.mapNight
  const other = night?.holstered
  if (night === undefined || other === undefined || other.rounds === 0 || b.rounds > 0) return null
  events.push({ kind: 'drawn', gun: other.gun, rounds: other.rounds })
  return { ...b, rounds: other.rounds, mapNight: { ...night, gun: other.gun, holstered: { gun: night.gun, rounds: b.rounds } } }
}

/** R129 (2), R131 (3) under the map's night: the night begun again at the door has the door's gun, the pistol, and tight bearings; the rings stay as drawn. */
export function mapNightAtTheDoor(night: MapNight, _tick: Tick): MapNight {
  const { holstered: _gone, ...rest } = night
  return { ...rest, gun: 'pistol', bearings: tightened(night.bearings) }
}
