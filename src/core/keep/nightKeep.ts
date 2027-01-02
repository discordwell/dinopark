/**
 * A night in a save, and out of one (keep.ts): what was done in it and what is in it, and nothing of the ground, which is laid again from the
 * island it was cut from (written whole a night is 3.2 MB, and a browser keeps about 5). On the ground it was left on it goes on to the bit.
 * Where the ground is another now, laid by a newer version, all he has done and has on him stands, he stands where he stood or as near as one
 * can, and what is alive is back at its place, as when a night begins again in a room (breach/rooms.ts atTheRoomAgain).
 *
 * A field that must be there (none with a `?`) is named below, and `tsc` fails until a new one is: a night from before it has the fresh night's.
 */
import { IDLE_INPUT, type Actor, type BreachSnapshot, type BreachState, type PlayerState, type Reached } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { HandsState } from '../../contract/ownHands.ts'
import type { Journey } from '../../contract/journey.ts'
import type { RoomsNight, ZoneNight } from '../../contract/room.ts'
import type { MapNight } from '../../contract/way.ts'
import { advanceBreach } from '../acts/breach.ts'
import type { Isle } from '../areas/state.ts'
import { startJourney } from '../journey/areas.ts'
import { wayOutWhole } from '../breach/animals/bigOneNight.ts'
import { hurtStill } from '../breach/animals/grazed.ts'
import { laidWith } from '../breach/animals/spawn.ts'
import { insideOf, movePlayer } from '../breach/player.ts'
import { standYet } from '../breach/reached.ts'
import { goneAgain } from '../breach/tide.ts'
import { townGround } from '../breach/townWall.ts'
import { clearBelow, inTheRoom, penOf, stoodIn, wayOf, zoneBelow } from '../breach/roomPlace.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LEG_GATE } from '../data/journey.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { isReached, openNear, PERSON, reached } from '../ground/ways.ts'
import { nearFirst } from '../journey/kept.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'
import { fitsAt, floorAt, groundAt, worldOf } from '../ground/world.ts'
import { keepNegativeZero, restoreNegativeZero } from '../save.ts'
import { KEPT } from './keep.ts'

/**
 * Which writing of a night this is. 2, 2026-12-27: a road in it turns as the paper has it (R437), but one marked `byChance`; in 1 none did. 3, 2026-12-29: a zone's ground is his park at its gate
 * and at his decks and ways too, and no gate of a road stands in another; the leg that one of 2 was left on is marked (`Leg.laidBy`, `RoadSpec.laidBy`) and laid as it was.
 * 4, the same day: no hut of a road stands where its land ends; a road that one of 3 was left on is marked.
 * 5, 2026-12-30: the guests' walk lies square by square as by day (land/place/paths.ts `layWalks`), and the town's wall stands across no
 * other gate of its road, and a road that one of 4 was left on is marked. (Live: 303 and 304 wrote 2, 305 wrote 3, 306 to 308 wrote 4.)
 * 6, the same day: a ramp of his tunnels does not come up against the end of the land where another side of its square is free, and has more ground at its head where none is (land/place/below.ts `rampOf`), and a coaster's girder goes on
 * where the ground comes up under it. That is a zone's ground, on which he goes on as on any other that is laid anew; a road is laid as under 5, and one that was left under it has no mark. (Live: 309 to 324 wrote 5.)
 * 7, 2026-12-31: the radio stands where he sees it (breach/radioPlace.ts), and a person's way breaks off nowhere (ground/ways.ts `spread`), so that what is laid along it lies along the whole of it. A zone that one of 5 or 6 was left in is
 * marked and laid by the two rules of then; of a road nothing is laid otherwise. (Live: 325 wrote 6.)
 * 8, the same day: `OVER_GRATES`. (Live: 326 to 334 wrote 7.)
 */
const WRITTEN = 8
/** Since which writing a road is laid as it is today: only one left under an older one is marked. */
const ROADS_SINCE = 5
/** The first writing whose pens' rounds go over the iron grates of the tunnels under them (breach/overGrates.ts): a zone that one of before was left in is marked, and laid with the rounds it had. */
const OVER_GRATES = 8
export const encodeNight = (act: BreachAct, savedAt: number): string => JSON.stringify({ night: WRITTEN, kept: KEPT, ground: act.ground, savedAt, ...(act.journey === undefined ? {} : { journey: act.journey }), breach: act.breach }, keepNegativeZero)

/** The journey a night was left on (R339), with what one of an older version had not from one begun today on the same island; null: it was on the landing alone. */
export function journeyIn(text: string, isle: Isle): Journey | null {
  try {
    const { journey, breach, night } = JSON.parse(text, restoreNegativeZero) as { journey?: Journey; breach?: BreachState; night?: number }
    if (journey === undefined || !Array.isArray(journey.areas)) return null
    const kept = filled(journey, startJourney(isle), JOURNEY)
    // R446: one left in the first scene as it was before the shutters begins again (`onOtherGround`), and so with them.
    const begun: Journey = breach?.phase === 'bunker' && kept.opens === undefined ? { ...kept, opens: 'shutters' } : kept
    // A zone that one of 5 or 6 was left in is laid by the rules of then, and so for as long as he is in it. Of one before nothing of the ground has a rule any more, whatever mark it has: he goes on in it on today's (`onOtherGround`). A road goes on as it was laid.
    if (begun.leg.kind === 'area') {
      const { laidBy: was, ...leg } = begun.leg, by = night ?? 1
      return { ...begun, leg: { ...leg, ...(by === 5 || by === 6 || (by > 6 && was === 6) ? { laidBy: 6 as const } : {}), ...(by < OVER_GRATES ? { rounds: 'beside' as const } : {}) } }
    }
    const was = begun as Journey & { readonly leg: Extract<Journey['leg'], { kind: 'road' }> }
    if ((night ?? 1) >= ROADS_SINCE) return was
    // It may have an older one's mark already: it was left on that leg by the version before.
    if (night === 3 || night === 4) return { ...was, leg: { ...was.leg, road: { laidBy: night, ...was.leg.road } } }
    return { ...was, leg: { ...was.leg, road: { ...was.leg.road, laidBy: 2, ...((night ?? 1) < 2 ? { byChance: true as const } : {}) } } }
  } catch { return null }
}

// ---------------------------------------------------------------- what an older night lacks

/** Every field of T that is always there. */
type Always<T> = { readonly [K in keyof T as Record<never, never> extends Pick<T, K> ? never : K]: 1 }
const NIGHT: Always<BreachState> = {
  tick: 1, player: 1, armed: 1, rounds: 1, withYou: 1, waiting: 1, dead: 1, relaysOn: 1, relayProgress: 1, racksTaken: 1, racksLeft: 1, headline: 1, actors: 1, attention: 1, save: 1, hits: 1, reloads: 1, phase: 1, holding: 1, ending: 1,
  nextId: 1, noises: 1, opening: 1, party: 1, trail: 1, companion: 1, useHeld: 1, map: 1,
}
const YOU: Always<PlayerState> = { at: 1, yaw: 1, pitch: 1, stance: 1, sprintLeft: 1, underground: 1, inside: 1, walkedMetres: 1, cooldown: 1 }
const ACTOR: Always<Actor> = { id: 1, kind: 1, at: 1, facing: 1, mode: 1, timer: 1, rounds: 1, pack: 1, pen: 1, cause: 1 }
const HANDS: Always<HandsState> = { chambers: 1, turned: 1, loose: 1, raised: 1, steady: 1, hammer: 1, stir: 1, kick: 1, open: 1, looked: 1, taken: 1 }
const ROOMS: Always<RoomsNight> = { zones: 1 }
const ZONE: Always<ZoneNight> = { stirred: 1, risen: 1, lever: 1, gates: 1 }
const JOURNEY: Always<Journey> = { areas: 1, owns: 1, zones: 1, seen: 1, done: 1, leg: 1, before: 1, past: 1 }
const WAY: Always<MapNight> = { bearings: 1, gun: 1, rings: 1, newAt: 1, upSeconds: 1 }
/** The names of all of it, for old.ts. */
export const NIGHT_IS = JSON.stringify([NIGHT, YOU, ACTOR, HANDS, ROOMS, ZONE, WAY])
/** What the one night always has, though other nights do without, and what of his own runs in it (R326): one that lacks it is from before it. */
const ORGANS = ['hands', 'rooms', 'stirs', 'prowl', 'mapNight', 'way', 'quiet', 'coasters', 'glass'] as const satisfies readonly (keyof BreachState)[]

const filled = <T extends object>(was: T, fresh: T | undefined, always: Always<T>): T => {
  const lacks = fresh ? (Object.keys(always) as (keyof T)[]).filter((k) => was[k] === undefined) : []
  return lacks.length ? { ...was, ...(Object.fromEntries(lacks.map((k) => [k, fresh![k]])) as Partial<T>) } : was
}
/** The night as it was, with what it had not from the same night fresh laid. */
function asOfToday(read: BreachState, fresh: BreachState): BreachState {
  const was = filled(read, fresh, NIGHT)
  return {
    ...was, player: filled(was.player, fresh.player, YOU), actors: was.actors.map((a) => filled(a, fresh.actors[a.id] ?? fresh.actors[0], ACTOR)),
    ...Object.fromEntries(ORGANS.flatMap((k) => (was[k] === undefined && fresh[k] !== undefined ? [[k, fresh[k]]] : []))),
    ...(was.hands ? { hands: filled(was.hands, fresh.hands, HANDS) } : {}),
    ...(was.rooms ? { rooms: { ...filled(was.rooms, fresh.rooms, ROOMS), zones: was.rooms.zones.map((z, i) => filled(z, fresh.rooms?.zones[i], ZONE)) } } : {}),
    ...(was.mapNight ? { mapNight: filled(was.mapNight, fresh.mapNight, WAY) } : {}),
  }
}

// ---------------------------------------------------------------- on another ground

/** Metres off where he stood that he may be stood again, before the night's beginning is nearer to it than his own place. */
const NEAR = 30
/** Where a leg begins: one come to by road at its gate, as he steps into it (legs.ts `stepInto`); as it is laid nobody is on it yet, and its man stands nowhere. */
function begins(level: BreachLevel, laid: PlayerState): PlayerState {
  const gate = level.road !== undefined ? level.road.ends[0]! : level.byRoad === true ? level.way?.town.gate : undefined
  if (gate === undefined) return laid
  const at = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres))
  return { ...laid, at, yaw: gate.yaw, feet: groundAt(level, at) }
}

/** He who was below the ground when he left it, by a hatch that is no more (before 2026-12-30), stands in the hall of that zone: it is where every one of those tunnels led. */
function below(level: BreachLevel, was: BreachState, you: PlayerState, then: PlayerState = was.player): PlayerState {
  if (then.underground === null || level.rooms === undefined || wayOf(level, then.underground) !== null) return you
  const zone = Math.max(0, penOf(level, then.underground)?.zone ?? 0), room = level.rooms[Math.min(zone, level.rooms.length - 1)]!, { feet: _f, fell: _g, ...on } = you
  return { ...on, at: stoodIn(room, room.room.at), underground: room.ways[0]!.id, inside: null, yaw: then.yaw }
}

/** What of a road's ground hangs together with the gate he came out of. */
const landOfRoad = new WeakMap<BreachLevel, Uint8Array>()
/**
 * R386: the land beside a road ends now (src/core/journey/landEnds.ts), and past its rock and its wire there is ground still, that leads nowhere. Whoever left his night out there, as far-7 stood two hundred metres
 * off every road, stands on the road again, where it is nearest to that place.
 */
function backOnTheRoad(level: BreachLevel, you: PlayerState, start: PlayerState): PlayerState {
  if (level.road === undefined) return you
  const spot = (p: Vec2, y = groundAt(level, p)): Spot => ({ x: p.x, z: p.z, y })
  let land = landOfRoad.get(level)
  if (land === undefined) landOfRoad.set(level, (land = reached(level, PERSON, spot(start.at, start.feet))))
  if (isReached(level, land, spot(you.at, you.feet), 1)) return you
  const { line, on } = level.road.lines.map((l) => ({ line: l, on: offLine(l, you.at) })).sort((a, b) => a.on.d - b.on.d)[0]!, long = metresOf(line)
  // Along it from there to the first place he can stand: where it is nearest may lie in the gate at its end.
  for (let k = 0; k * 3 < long; k++) for (const s of [on.along - k * 3, on.along + k * 3]) {
    if (s < 0 || s > long) continue
    const { at } = pointAlong(line, s)
    if (isReached(level, land, spot(at), 1)) return { ...you, at, feet: groundAt(level, at), inside: null }
  }
  return { ...start, yaw: you.yaw }
}
/** What of an area hangs together with the ground inside its gate, on his feet. */
const insideGate = new WeakMap<BreachLevel, Uint8Array>()
/**
 * 597: till 2026-12-27 an area's gate stood free on the journey, and one walked round it (far-11). Whoever left his night outside it without having gone through would be shut in between the gate and the wall it stands in
 * now (breach/townWall.ts): he stands before it, on the inside.
 */
function backInside(level: BreachLevel, you: PlayerState): PlayerState {
  const gate = level.way?.town.gate, [closed] = townGround(level)
  if (level.road !== undefined || gate === undefined || closed === undefined || you.at.x < closed.min.x - 1 || you.at.x > closed.max.x + 1 || you.at.z < closed.min.z - 1 || you.at.z > closed.max.z + 1) return you
  const at = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), y = groundAt(level, at)
  let land = insideGate.get(level)
  if (land === undefined) insideGate.set(level, (land = reached(level, PERSON, { ...at, y })))
  return isReached(level, land, { ...you.at, y: you.feet ?? groundAt(level, you.at) }, 1) ? you : { ...you, at, feet: y, inside: null }
}
/** You where you stood, on today's ground: in the room or the tunnel you were in, or on the nearest open place; out of a cabin and off a ladder. `out`: he has gone out at the leg's gate, and stands outside it. */
function standing(level: BreachLevel, you: PlayerState, start: PlayerState, out: boolean): PlayerState {
  const { up: _up, fell: _fell, jeep: _jeep, feet, stoppedMetres: _stopped, ...rest } = you, room = zoneBelow(level, you), there = (p: PlayerState): PlayerState => backOnTheRoad(level, out ? p : backInside(level, p), start)
  if (room) return { ...rest, at: clearBelow(room, you.at) ? you.at : stoodIn(room, start.at), inside: null }
  const world = worldOf(level), y = feet ?? groundAt(level, you.at), floor = floorAt(world, you.at, y)
  if (Math.abs(floor - y) <= HEIGHTS.step && fitsAt(world, you.at, floor, PLAYER.radius, HEIGHTS.you.stand)) return there({ ...rest, underground: null, feet: floor, inside: insideOf(level, you.at) })
  const near = openNear(level, 'person', { ...you.at, y }, NEAR)
  if (!near) return { ...start, yaw: you.yaw }
  const at = { x: near.x, z: near.z }
  return there({ ...rest, underground: null, at, feet: near.y, inside: insideOf(level, at) })
}
/** Where he came up to one of the things of `BreachState.reached`, on today's ground. */
function cameBy(level: BreachLevel, { came, snapshot }: Reached, start: PlayerState): Spot {
  const { at, feet } = standing(level, { ...snapshot.player, underground: null, at: { x: came.x, z: came.z }, feet: came.y }, start, false)
  return { x: at.x, z: at.z, y: feet ?? groundAt(level, at) }
}
/** Whether you can take some steps from there. */
const goes = (level: BreachLevel, you: PlayerState): boolean => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([moveX, moveZ]) => {
  let to = you
  for (let i = 0; i < TICK_HZ; i++) to = movePlayer(level, to, { ...IDLE_INPUT, moveX: moveX!, moveZ: moveZ! }, TICK_SECONDS).player
  return distance(to.at, you.at) > 0.8
})

const byPlace = <T>(was: readonly T[], fresh: readonly T[]): readonly T[] => fresh.map((f, i) => was[i] ?? f)

function onOtherGround(was: BreachState, act: BreachAct): BreachState {
  const { level, breach: laid } = act
  // Still in its first scene: that begins again.
  if (was.phase === 'bunker') return laid
  const fresh = { ...laid, player: begins(level, laid.player) }
  const out = act.journey?.through !== undefined
  const you = below(level, was, standing(level, was.player, fresh.player, out)), player = goes(level, you) ? you : { ...fresh.player, yaw: was.player.yaw }
  const actors = fresh.actors.map((a): Actor => {
    const then = was.actors[a.id]
    if (then === undefined || then.kind !== a.kind || laidWith(then) !== a.pack) return a
    return then.mode === 'dead' ? { ...a, ...then } : { ...a, ...(then.damaged ? { damaged: true as const } : {}), ...hurtStill(then) }
  })
  const lives = { actors, attention: fresh.attention, headline: { ...fresh.headline, ...(was.headline.damaged ? { damaged: true as const } : {}) } }
  const jobs = { relaysOn: byPlace(was.relaysOn, fresh.relaysOn), relayProgress: byPlace(was.relayProgress, fresh.relayProgress) }
  const { horn: _horn, spell: _spell, leadHeld: _lead, shotTrail: _trail, doorSince: _door, boarding: _board, flare: _flare, longerWindow: _longer, coasters: _trains, glass: _glass, dears: _dears, field: _field, homes: _homes, tide, ...rest } = was
  const { rooms, mapNight } = was, zones = fresh.rooms?.zones.map((f, i): ZoneNight => {
    const z = rooms?.zones[i]
    if (z === undefined) return f
    // What he has done in a hall is done. Its pens' animals and doors are told by their place, and where there are other pens now (before 2026-12-30 only those with a hatch) they are as the night begins. No door is bolted: it may be the last way out there is.
    const { bolted: _b, shut: _s, cameBy: _c, left: _l, gates, stirred, risen, ...done } = z as typeof z & { readonly bolted?: unknown }, same = gates.length === f.gates.length
    const { wheels: _w, hatches: _h, ...its } = done as typeof done & { readonly wheels?: unknown; readonly hatches?: unknown }
    return { ...f, ...its, ...(same ? { gates, stirred, risen: f.risen.map((r, k) => (level.rooms![i]!.pens[k]!.keeps === undefined ? null : risen[k] ?? r)) } : {}) }
  })
  // What went on in passages that are no more is over: a ride, a barrow, what ran over him, a hand on a lid.
  const { move: _move, acts: _acts, ride: _ride, trolleys: _tr, dinner: _d, way: _way, doors: _do, plates: _pl, arm: _arm, last, ...kept_ } = rooms ?? { zones: [] }
  const { peek: _peek, turns: _turns, lids: _lids, below: _below, arches, ...kept } = kept_ as typeof kept_ & { readonly peek?: unknown; readonly turns?: unknown; readonly lids?: unknown }
  // Which he has wound up is told by their place: where there is another number of them now it would be another's bars that stand open.
  const wound = arches !== undefined && arches.length === level.land?.below?.mouths.length ? { arches } : {}
  const snapshot = (s: BreachSnapshot): BreachSnapshot => ({ ...s, ...lives, ...jobs, player: below(level, was, standing(level, s.player, fresh.player, out), s.player) })
  return goneAgain(level, {
    ...rest, ...lives, ...jobs, player, holding: null, noises: [], party: [], trail: [], companion: fresh.companion,
    save: { at: was.save.at, snapshot: snapshot(was.save.snapshot) },
    // R340: where he comes in again on this leg, and the road's jeeps where they stand.
    ...(was.arrived ? { arrived: { ...was.arrived, snapshot: snapshot(was.arrived.snapshot) } } : {}),
    ...(fresh.jeeps ? { jeeps: fresh.jeeps } : {}),
    // R436: and the things he came to that stand there yet.
    ...(was.reached ? { reached: standYet(level, fresh.jeeps, was.reached).map((r) => ({ ...r, came: cameBy(level, r, fresh.player), snapshot: snapshot(r.snapshot), ...(fresh.jeeps ? { jeeps: fresh.jeeps } : {}) })) } : {}),
    ...(was.cut ? { cut: { ...was.cut, player: standing(level, was.cut.player, fresh.player, out) } } : {}),
    ...(zones ? { rooms: { ...kept, ...wound, zones, ...(last && last.zone < zones.length ? { last: { ...last, snapshot: snapshot(last.snapshot) } } : {}) } } : {}),
    ...(fresh.prowl ? { prowl: fresh.prowl.map((m) => ({ ...m, since: was.tick })) } : {}),
    ...(fresh.cables ? { cables: fresh.cables } : {}),
    ...(fresh.coasters ? { coasters: fresh.coasters } : {}),
    ...(fresh.glass ? { glass: fresh.glass } : {}),
    ...(was.stirs ? { stirs: { since: was.stirs.since, waits: was.stirs.waits, count: was.stirs.count, used: was.stirs.used, last: was.stirs.last } } : {}),
    ...(was.quiet ? { quiet: { since: was.tick, sent: was.quiet.sent } } : {}),
    ...(mapNight ? { mapNight: { ...mapNight, rings: mapNight.rings.map((r) => (r.job === undefined ? r : { ...r, cell: level.relays.find((q) => q.id === r.job)?.cell ?? r.cell })) } } : {}),
  }, tide)
}

// ---------------------------------------------------------------- opened

/** Whether today's rules can play it: some seconds of it. */
function plays(act: BreachAct): boolean {
  let at = act
  for (let i = 0; i < 3 * TICK_HZ; i++) {
    const next = advanceBreach(at, IDLE_INPUT)
    if (!next.ok) return false
    // Over within them, as one left at the town's gate is.
    if (next.state.act !== 'breach') return true
    at = next.state
  }
  return [at.breach.player, ...at.breach.actors].every((b) => Number.isFinite(b.at.x) && Number.isFinite(b.at.z))
}

/** One left where he had woken inside what stands in a hall (roomPlace.ts stoodIn): he is out of it, on the floor beside. */
function letOut(level: BreachLevel, was: BreachState): BreachState {
  const room = zoneBelow(level, was.player), { at } = was.player
  if (room === undefined || was.rooms?.move !== undefined || !inTheRoom(room, at) || clearBelow(room, at)) return was
  return { ...was, player: { ...was.player, at: stoodIn(room, was.rooms?.last?.snapshot.player.at ?? at) } }
}

/** The night with `of` done to it, and to every earlier moment of it that it may begin again from. */
function everyMoment(was: BreachState, of: <T extends Pick<BreachSnapshot, 'withYou' | 'waiting' | 'dead' | 'armed'>>(s: T) => T): BreachState {
  const last = was.rooms?.last
  return {
    ...of(was), save: { ...was.save, snapshot: of(was.save.snapshot) },
    ...(was.arrived ? { arrived: { ...was.arrived, snapshot: of(was.arrived.snapshot) } } : {}),
    ...(last ? { rooms: { ...was.rooms!, last: { ...last, snapshot: of(last.snapshot) } } } : {}),
  }
}
/** A night kept past its first area before 2026-12-26 has the dead among those with him, or waiting at a hut to join him (legs.ts `stepInto`): they are not. */
const noneBack = (was: BreachState): BreachState => everyMoment(was, (s) => {
  // Each man once: whoever was with him already had joined him again as well (day-4's night: Abara twice, Marsh twice).
  const seen = new Set<MemberId>([...was.dead, ...s.dead])
  const lives = (m: MemberId): boolean => !seen.has(m) && seen.add(m) !== undefined
  return { ...s, withYou: s.withYou.filter(lives), waiting: s.waiting.map((w) => ({ ...w, members: w.members.filter(lives) })) }
})
/**
 * A night across the island begun between 2026-12-27 and 2027-01-02 from a landing without a station of his has none of his men, though the card called them alive: whom the cut did not take and who has not fallen for him since is with
 * him (level `detail.center`).
 */
function menBack(was: BreachState, { level: { detail: { culled, injured }, kept }, park, journey }: BreachAct): BreachState {
  if (journey === undefined || was.opening !== null) return was
  const lives = park.detail.map((m) => m.id).filter((m) => !culled.includes(m) && !injured.includes(m) && !was.dead.includes(m))
  return everyMoment(was, (s) => {
    // Before the guard post nobody is with him yet.
    if (!s.armed) return s
    const missing = lives.filter((m) => !s.withYou.includes(m) && !s.waiting.some((w) => w.members.includes(m)))
    return missing.length === 0 ? s : { ...s, withYou: nearFirst([...s.withYou, ...missing], kept) }
  })
}

/** A night as it was left, on `laid`: the same night fresh laid by today's rules on the island it was cut from. Null where this build can make nothing of it. */
export function openNight(text: string, laid: BreachAct): BreachAct | null {
  try {
    const file = JSON.parse(text, restoreNegativeZero) as { night?: number; ground?: string; breach?: BreachState; state?: { breach?: BreachState } }
    // One from before nights were written so held the whole act.
    const read = file.night === undefined ? file.state?.breach : file.breach
    if (typeof read?.tick !== 'number' || !read.player || !Array.isArray(read.actors)) return null
    const was = menBack(noneBack(asOfToday(read, laid.breach)), laid)
    if (was.opening === null) wayOutWhole(laid.level)
    // One from before the high land's cable went down to its hall (R402) has other cables than hang there now.
    const cables = (b: Pick<BreachState, 'cables'>): string => (b.cables ?? []).map((n) => (n.chair === undefined ? 'line' : 'lift')).join()
    const ways = [...(file.ground !== undefined && file.ground === laid.ground && cables(was) === cables(laid.breach) ? [(): BreachState => letOut(laid.level, was)] : []), (): BreachState => onOtherGround(was, laid)]
    for (const way of ways) {
      try {
        const act = { ...laid, breach: way() }
        if (plays(act)) return act
      } catch { /* on ground of today's, then */ }
    }
  } catch { /* no night at all */ }
  return null
}
