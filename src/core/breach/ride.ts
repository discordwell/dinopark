/**
 * Unit `breach-core`. The night's one ride (R294; notes/design/round-13/night-uses.md): the lever of his own gondola, the cabin that comes, and what he
 * does off the ground. One tick at a time and before the walk: `stepCables` works the levers, ladders and the cable and carries whoever is in a
 * cabin with it; `upStep` is his own step up there. The cabin is a number (`CableNight.run`), and what it carries him by is
 * taken out of his walk, so nobody hears or sees him walk who is only carried.
 *
 * It goes where he built stations and nowhere else, always goes on by itself, and opens nothing. Geometry: cableways.ts.
 */
import type { BreachEvent, BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Aloft, CableNight, Cableway } from '../../contract/ownPark.ts'
import type { MadeSound } from '../../contract/prowl.ts'
import type { Hum } from './animals/follows.ts'
import { JOB } from '../data/breach.ts'
import { CABLE, CABLE_HEARD, CABLE_RUNS as R, CLIMBS, FALL_HURTS } from '../data/ownNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { hash } from '../land/ground.ts'
import { CHAIR } from '../data/chair.ts'
import { besideCabin, intoCabin, isInCabin, outOfCabin, sillAt, type Pose } from './cabin.ts'
import { cabinNow, cabinSpot } from './cableways.ts'
import { handAt, isLift, letDown, startChair, stepChair } from './chair.ts'
import { chairHeard } from './underChair.ts'
import { pulledBy, sprungBack } from './ownHands.ts'
import { movePlayer, stride, wrapAngle } from './player.ts'
import { droppedMetres } from './animals/prowl.ts'
import { carried, readyToGo, stepSeat, type SeatInput } from './seat.ts'
import { cabinInHisWay } from './seatWay.ts'
import { stepCoasters } from './train.ts'
import { usableOf, type UsableFrom } from './usable.ts'
import { underGround } from './aloft.ts'

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
export const linesOf = (level: Pick<BreachLevel, 'own'>): readonly Cableway[] => level.own?.lines ?? []

/** Every line still, its cabins hanging where they stopped: none in a station. */
export function startCables(level: BreachLevel, tick: Tick): readonly CableNight[] | undefined {
  if (linesOf(level).length === 0) return undefined
  return linesOf(level).map((c, i): CableNight => (isLift(c) ? startChair(c, tick) : { run: stoppedAt(level, c, (0.25 + 0.5 * hash(level.seed, c.line.id * 7 + i)) * (c.long / c.line.cabins)), speed: 0, phase: 'still', since: tick, station: 0, cabin: 0, to: 0, rides: 0 }))
}
/** R438: where its cabins stopped: at `run`, or as near that as none of them hangs over the rails of a coaster of his at the height of who sits in it. */
function stoppedAt(level: BreachLevel, c: Cableway, run: number): number {
  const rails = level.own?.coasters ?? [], apart = c.long / c.line.cabins
  if (rails.length === 0) return run
  const free = (at: number): boolean => Array.from({ length: c.line.cabins }, (_, k) => cabinSpot(c, at, k)).every((p) => !rails.some((q) => cabinInHisWay(q, p)))
  for (let by = 0; by < apart / 2; by += 1.5) for (const at of by === 0 ? [run] : [run + by, run - by]) if (free(at)) return at
  return run
}

/** Whether its door stands open: only the one that waits at a deck. */
export const doorOpenOf = (n: CableNight, cabin: number): boolean => n.cabin === cabin && (n.phase === 'waits' || n.chair?.does === 'stands' || n.chair?.does === 'there')
/** Whether its lamp burns: while the cable is meant to run; in the high land's (R402) till he puts it out. */
export const cabinLit = (n: CableNight, cabin: number): boolean => cabin === n.cabin && (n.chair?.lit === true || n.phase === 'comes' || n.phase === 'waits' || n.phase === 'carries')
/** Whether the motor of a line runs. */
export const motorRuns = (n: CableNight): boolean => n.phase === 'comes' || n.phase === 'waits' || n.phase === 'carries'

// ---------------------------------------------------------------- the cable

const mod = (x: number, m: number): number => ((x % m) + m) % m
/** Metres a cabin has to go to the next stop of the line, and whose it is; past at least `past` metres. */
function nextStop(c: Cableway, m: number, past = 1, only?: number): { readonly metres: number; readonly station: number } {
  let best = { metres: Infinity, station: 0 }
  c.stations.forEach((s, station) => {
    if (only !== undefined && only !== station) return
    for (const at of s.stops) { const d = mod(at - m, c.long), metres = d < past ? d + c.long : d; if (metres < best.metres) best = { metres, station } }
  })
  return best
}
const alongOf = (c: Cableway, n: Pick<CableNight, 'run'>, cabin: number): number => mod(n.run + (cabin * c.long) / c.line.cabins, c.long)

/** The spans between where a cabin stands and `metres` on: how many towers it passes, each by how far on it is. */
const mastsAhead = (c: Cableway, m: number, metres: number): number[] => c.masts.flatMap((t) => t.ms.map((at) => mod(at - m, c.long))).filter((d) => d < metres).sort((a, b) => a - b)

/** One tick of a line. `in`: the cabin he is in, if he is in one of its. */
function stepCable(level: BreachLevel, c: Cableway, n: CableNight, line: number, tick: Tick, inCabin: number | null, anyDied: boolean, events: GameEvent[]): CableNight {
  const since = (tick as number) - (n.since as number)
  const say = (what: Extract<BreachEvent, { kind: 'cable' }>['what'], at: Spot): void => void events.push({ kind: 'cable', line, at: { x: at.x, z: at.z, y: at.y }, what })
  const station = (i: number): Spot => ({ ...c.stations[i]!.at, y: c.stations[i]!.deck })
  const cabin = (): Pose => cabinSpot(c, n.run, n.cabin)
  /** The cable's way on toward `to`, gathering and slowing. */
  const runs = (cruise: number, to: number): { readonly run: number; readonly speed: number; readonly there: boolean } => {
    const left = to - n.run
    const speed = Math.min(cruise, n.speed + R.gathers * TICK_SECONDS, Math.max(0.25, Math.sqrt(2 * R.gathers * Math.max(0, left))))
    const step = speed * TICK_SECONDS
    return step >= left ? { run: to, speed: 0, there: true } : { run: n.run + step, speed, there: false }
  }
  switch (n.phase) {
    case 'still':
      return n
    case 'horn': {
      if (since < ticks(R.hornSeconds)) return n
      say('starts', station(n.station))
      return { ...n, phase: 'comes', since: tick, speed: 0 }
    }
    case 'comes': {
      const on = runs(R.comes, n.to)
      if (!on.there) return { ...n, run: on.run, speed: on.speed }
      say('stands', cabin())
      const { came: _c, boarded: _b, ...rest } = n
      return { ...rest, run: on.run, speed: 0, phase: 'waits', since: tick }
    }
    case 'waits': {
      if (inCabin === n.cabin) {
        const boarded = n.boarded ?? tick
        const goes = (tick as number) - (boarded as number) >= ticks(R.leaves) && (n.came !== true || since >= ticks(R.stands))
        if (!goes) return n.boarded === undefined ? { ...n, boarded } : n
        const m = alongOf(c, n, n.cabin), next = nextStop(c, m), towers = mastsAhead(c, m, next.metres)
        const { came: _c, boarded: _b, ...rest } = n
        say('goes', cabin())
        const dies = anyDied || towers.length === 0 || (towers.length + 1 < R.dies.spans && n.rides === 0) ? undefined : diesAt(level, c, n, towers, next.metres)
        return { ...rest, phase: 'carries', since: tick, speed: 0, station: next.station, to: n.run + next.metres, rides: n.rides + (n.came === true ? 0 : 1), ...(dies === undefined ? {} : { dies: n.run + dies }) }
      }
      // Nobody in it: it waits its time for him; when it brought him, the motor runs on a little and stops.
      if (since < ticks(n.came === true ? R.runsOn : R.boards)) return n.boarded === undefined ? n : without(n, 'boarded')
      say('stops', station(n.station))
      return { ...without(without(n, 'boarded'), 'came'), phase: 'still', since: tick, speed: 0 }
    }
    case 'carries': {
      const on = runs(R.carries, n.to), m = alongOf(c, n, n.cabin)
      if (n.dies !== undefined && on.run >= n.dies) {
        say('dies', cabin())
        const [least, most] = R.dies.seconds
        return { ...without(n, 'dies'), run: n.dies, speed: 0, phase: 'stuck', since: tick, died: true, until: tickOf(tick + ticks(least + (most - least) * hash(level.seed + 3, c.line.id))) }
      }
      if (mastsAhead(c, m, Math.max(0, on.run - n.run)).length > 0) say('mast', cabin())
      if (!on.there) return { ...n, run: on.run, speed: on.speed }
      say('stands', cabin())
      return { ...n, run: on.run, speed: 0, phase: 'waits', since: tick, came: true }
    }
    case 'stuck': {
      if (tick < n.until!) return n
      say('wakes', cabin())
      return { ...without(n, 'until'), phase: 'carries', since: tick, speed: 0 }
    }
  }
}
function without<K extends keyof CableNight>(n: CableNight, key: K): CableNight {
  const { [key]: _gone, ...rest } = n
  return rest as CableNight
}

/** How far on, on this ride, it dies between two towers: a little way before or past one of those it passes, near enough to climb along to. */
function diesAt(level: BreachLevel, c: Cableway, n: CableNight, towers: readonly number[], metres: number): number | undefined {
  const pick = towers[Math.min(towers.length - 1, Math.floor(hash(level.seed, c.line.id + n.rides * 5) * towers.length))]!
  const [near, far] = R.dies.offMetres, off = near + (far - near) * hash(level.seed + 1, c.line.id)
  // Past it where there is room before the next stop, so that he has come over it and knows it is there.
  const at = pick + off + 14 < metres ? pick + off : pick - off
  return at > 12 && at < metres - 12 ? at : undefined
}

// ---------------------------------------------------------------- what his hands do up there

/** The two hands on a lever or a brake, on rungs or on the cable: no gun. */
export const cableHolds = (level: BreachLevel, b: UsableFrom, use: boolean): boolean =>
  (b.cables !== undefined || b.coasters !== undefined) && (b.player.up?.on === 'climb' || onTheBar(b.player.up) || (use && ['cable', 'brake', 'chair'].includes(usableOf(level, b)?.kind ?? '')))
/** R438: and on the bar over his knees, or on the gate he gets over; let go by it, he has them again, and the gun. */
export const onTheBar = (up: Aloft | undefined): boolean => up?.on === 'seat' && up.does !== 'open'

const climb = (b: BreachState, how: Extract<Aloft, { on: 'climb' }>['how'], line: number, from: Spot, to: Spot, mast: number | null): Aloft => {
  const metres = exact.hypot2(distance(from, to), to.y - from.y)
  return { on: 'climb', how, line, from, to, since: b.tick, ticks: Math.max(1, ticks(metres / CLIMBS[how])), mast }
}

/** One tick of his gondolas, of him on them or on a ladder, and of his coasters, before he moves. */
export function stepCables(level: BreachLevel, given: BreachState, input: SeatInput, events: GameEvent[]): BreachState {
  if (given.cables === undefined && given.coasters === undefined) return given
  let b = given
  const lines = linesOf(level), pressed = input.use && !b.useHeld

  // ---- the levers
  const works = b.player.up?.on === 'climb' || !input.use ? null : usableOf(level, b)
  let cables = (given.cables ?? []).map((n, i): CableNight => {
    const mine = works?.kind === 'cable' && works.line === i ? works.station : null
    if (n.phase !== 'still') return n.pull === undefined ? n : without(n, 'pull')
    if (mine === null) {
      if (n.pull === undefined) return n
      const seconds = sprungBack(n.pull.seconds, TICK_SECONDS)
      return seconds <= 0 ? without(n, 'pull') : { ...n, pull: { ...n.pull, seconds } }
    }
    const lean = pulledBy(n.pull !== undefined && n.pull.station === mine ? n.pull.seconds : 0, TICK_SECONDS)
    if (lean.event !== null) events.push({ kind: 'hands', did: lean.event, gun: b.mapNight?.gun ?? 'rifle' })
    if (lean.seconds + 1e-9 < JOB.pullSeconds) return { ...n, pull: { station: mine, seconds: lean.seconds } }
    // Home: the horn, and the cabin nearest on its way there is the one that comes.
    const c = lines[i]!
    const near = Array.from({ length: c.line.cabins }, (_, k) => ({ k, metres: nextStop(c, alongOf(c, n, k), 0, mine).metres })).sort((x, y) => x.metres - y.metres || x.k - y.k)[0]!
    events.push({ kind: 'cable', line: i, at: { ...c.stations[mine]!.at, y: c.stations[mine]!.deck }, what: 'horn' })
    return { ...without(n, 'pull'), phase: 'horn', since: b.tick, station: mine, cabin: near.k, to: n.run + near.metres }
  })

  // ---- the cable, and who is carried by it
  const up = b.player.up
  const anyDied = cables.some((n) => n.died === true || n.dies !== undefined)
  const was = cables
  cables = cables.map((n, i) => {
    const c = lines[i]!, inIt = up?.on === 'cabin' && up.line === i ? up.cabin : null
    if (n.chair === undefined || !isLift(c)) return stepCable(level, c, n, i, b.tick, inIt, anyDied, events)
    const on = stepChair(level, c, n, i, b.tick, { inIt: inIt === n.cabin, works: works?.kind === 'chair' && works.line === i ? works.part : null, pressed, low: b.player.stance === 'crouch' })
    events.push(...on.events)
    return on.n
  })
  if (up?.on === 'cabin') {
    const c = lines[up.line]!, before = cabinNow(c, was[up.line]!, up.cabin), now = cabinNow(c, cables[up.line]!, up.cabin)
    // 629: from wherever in it he takes hold of its brake, his feet go round to where one stands at it.
    const goesTo = works?.kind === 'chair' && works.part === 'brake' && was[up.line]!.chair?.does === 'stands' ? atBrake : (l: Vec2): Vec2 => l
    // And he comes round to look at it, as to a trolley's bar (trolley.ts `trolleyStep`).
    const brake = goesTo === atBrake ? handAt(now, 'brake') : null, looks = brake === null ? 0 : wrapAngle(exact.atan2(b.player.at.x - brake.x, b.player.at.z - brake.z) - b.player.yaw) * 0.12
    const at = outOfCabin(now, goesTo(intoCabin(before, b.player.at))), turn = wrapAngle(now.facing - before.facing) + looks
    b = { ...b, player: { ...b.player, at, feet: now.y, yaw: wrapAngle(b.player.yaw + turn), up: { ...up, at: { x: now.x, z: now.z, y: now.y }, facing: now.facing } } }
    // R402: down the shaft, and off it in the hall.
    if (isLift(c)) b = letDown(level, c, cables[up.line]!, b)
  }

  // ---- ladders, and hand over hand to a tower
  if (up?.on === 'climb') {
    const share = Math.min(1, ((b.tick as number) - (up.since as number)) / up.ticks)
    const at = { x: up.from.x + (up.to.x - up.from.x) * share, z: up.from.z + (up.to.z - up.from.z) * share }, feet = up.from.y + (up.to.y - up.from.y) * share
    const { up: _u, fell: _f, ...player } = b.player
    const rung = Math.floor((share * up.ticks) / RUNG_TICKS) > Math.floor((share * up.ticks - 1) / RUNG_TICKS)
    if (rung) events.push({ kind: 'cable', line: up.line, at: { ...at, y: feet }, what: 'rung' })
    b = { ...b, player: { ...player, at, feet, ...(share < 1 ? { up } : up.mast === null ? {} : { up: { on: 'tower', line: up.line, mast: up.mast } }) } }
  } else if (pressed && (works?.kind === 'rungs' || works?.kind === 'rope')) {
    b = { ...b, player: { ...b.player, up: climb(b, works.kind === 'rope' ? 'along' : works.up ? 'up' : 'down', works.line, { ...b.player.at, y: b.player.feet ?? groundAt(level, b.player.at) }, works.to, works.mast) } }
  }
  // R438: into the front seat of his coaster and out of it, the trains, and he with the one he sits in.
  b = stepSeat(level, given.cables === undefined ? b : { ...b, cables }, works, input, events)
  const sat = b
  return carried(level, stepCoasters(level, b, works, (coaster) => readyToGo(sat, coaster), events))
}
/** A hand on the next rung. */
const RUNG_TICKS = 12
/** A tick's way, in the cabin's frame, to where he stands at the brake of the high land's. */
function atBrake(l: Vec2): Vec2 {
  const { x, z, pace } = CHAIR.stands, far = distance(l, { x, z }), by = Math.min(1, (pace * TICK_SECONDS) / Math.max(far, 1e-6))
  return { x: l.x + (x - l.x) * by, z: l.z + (z - l.z) * by }
}

// ---------------------------------------------------------------- his own step, off the ground or beside a cabin

/** His step this tick where the ground's walk is not the whole of it; null where it is. */
export function upStep(level: BreachLevel, b: BreachState, input: FirstPersonInput, dt: number): ReturnType<typeof movePlayer> | null {
  if ((b.cables === undefined && b.coasters === undefined) || (underGround(level, b.player) && b.player.up?.on !== 'cabin')) return null
  const { player } = b, { up } = player
  const lines = linesOf(level)
  if (up?.on === 'seat') {
    // R438: only his head is his own; where he is, is the train's (seat.ts carried).
    const { yaw, pitch, sprintLeft, winded } = stride(player, { ...input, moveX: 0, moveZ: 0, sprint: false, crouch: false }, dt), { winded: _w, fell: _f, ...rest } = player
    return { player: { ...rest, yaw, pitch, stance: 'walk', sprintLeft, inside: null, ...(winded ? { winded } : {}) }, walkedCells: 0 }
  }
  if (up?.on === 'climb' || up?.on === 'tower') {
    const { yaw, pitch, dir, stance, sprintLeft, winded, metres } = stride(player, input, dt)
    const { winded: _w, fell: _f, ...rest } = player
    const looks: PlayerState = { ...rest, yaw, pitch, sprintLeft, inside: null, ...(winded ? { winded } : {}) }
    if (up.on === 'climb') return { player: { ...looks, stance: 'walk' }, walkedCells: 0 }
    // On its board, a step and a half each way, the pole at his back.
    const { board, way } = lines[up.line]!.masts[up.mast]!, pose = { ...board, facing: way }
    const l = intoCabin(pose, add(player.at, scale(dir, metres * 0.7)))
    const at = outOfCabin(pose, { x: Math.max(-BOARD.x, Math.min(BOARD.x, l.x)), z: Math.max(-BOARD.z, Math.min(BOARD.z, l.z)) })
    return { player: { ...looks, stance: input.crouch ? 'crouch' : 'walk', at, feet: board.y, walkedMetres: player.walkedMetres + distance(at, player.at) }, walkedCells: 0 }
  }
  if (up?.on === 'cabin') {
    const pose: Pose = { ...up.at, facing: up.facing }, n = b.cables![up.line]!, open = doorOpenOf(n, up.cabin)
    const { yaw, pitch, dir, stance, sprintLeft, winded, metres } = stride(player, { ...input, sprint: false }, dt)
    // R402: down in the hall he does not walk out of it over the basin: he is set down beside that (chair.ts letDown), the look his own.
    if (n.chair?.does === 'there') return { player: { ...player, yaw, pitch, stance, sprintLeft }, walkedCells: 0 }
    const at = besideCabin(pose, player.at, add(player.at, scale(dir, metres)), open)
    const { winded: _w, fell: _f, up: _u, ...rest } = player
    const still = isInCabin(pose, at, up.at.y), feet = (open ? sillAt(pose, at, deckBy(lines[up.line]!, at, up.at.y)) : null) ?? up.at.y
    return { player: { ...rest, yaw, pitch, stance, sprintLeft, at, feet, inside: null, walkedMetres: player.walkedMetres + distance(at, player.at), ...(winded ? { winded } : {}), ...(still ? { up } : {}) }, walkedCells: 0 }
  }
  // On a deck a cabin's sides stop him as a wall does; through the open door he is in it.
  const near = lines.flatMap((c, line) => (c.stations.some((s) => distance(s.at, player.at) < CABLE.deck.half + 6 && (player.feet ?? 0) > s.deck - 1) ? Array.from({ length: c.line.cabins }, (_, k) => ({ line, k, pose: cabinNow(c, b.cables![line]!, k) })).filter((x) => distance(x.pose, player.at) < 4) : []))
  if (near.length === 0) return null
  const walked = movePlayer(level, player, input, dt)
  let next = walked.player
  for (const { line, k, pose } of near) {
    const open = doorOpenOf(b.cables![line]!, k), at = besideCabin(pose, player.at, next.at, open)
    if (at.x !== next.at.x || at.z !== next.at.z) next = { ...next, at }
    const over = open ? sillAt(pose, at, deckBy(lines[line]!, at, pose.y)) : null
    if (over !== null) { const { fell: _f, ...on } = next; next = { ...on, feet: over } }
    if (isInCabin(pose, at, next.feet ?? 0)) { const { fell: _f, ...on } = next; next = { ...on, feet: over ?? pose.y, inside: null, up: { on: 'cabin', line, cabin: k, at: { x: pose.x, z: pose.z, y: pose.y }, facing: pose.facing } } }
  }
  return { ...walked, player: next }
}
/** The deck beside a cabin that stands at one; `or`: none is there. */
const deckBy = (c: Cableway, at: Vec2, or: number): number => c.stations.find((s) => distance(s.at, at) < CABLE.deck.half + 3)?.deck ?? or
const BOARD = { x: CABLE.board.across - 0.3, z: CABLE.board.along - 0.2 }

// ---------------------------------------------------------------- a fall

/** A drop that hurts, landed this tick: he is hurt as by a bite, and nobody can take it for him; hurt already, he is no worse. */
export function fallen(before: PlayerState, b: BreachState, events: GameEvent[]): BreachState {
  if ((b.cables === undefined && b.coasters === undefined) || droppedMetres(before, b.player) < FALL_HURTS) return b
  events.push({ kind: 'fell', at: b.player.at, metres: droppedMetres(before, b.player) })
  return { ...b, hurt: { at: b.tick, by: 'fall' } }
}

// ---------------------------------------------------------------- what is heard of it

/** The cabins whose motor runs, or that hang dead with him in them, for what goes along below (animals/follows.ts). */
export function humsOf(level: BreachLevel, b: Pick<BreachState, 'cables' | 'player'>): readonly Hum[] | undefined {
  if (b.cables === undefined) return undefined
  return b.cables.flatMap((n, line): Hum[] => {
    const own = linesOf(level)[line]!
    // R402: the high land's has no motor: it is heard by its wheels and by the crank, and what goes along below waits for him by the house over the shaft.
    if (n.chair !== undefined && isLift(own)) {
      const up = b.player.up, his = up?.on === 'cabin' && up.line === line
      if (!his || !['goes', 'held', 'hangs'].includes(n.chair.does)) return []
      const at = cabinNow(own, n, n.cabin), { metres, moves, lets } = chairHeard(own, n, b.player.stance === 'crouch')
      return [{ line, at: { x: at.x, z: at.z, y: at.y }, side: { x: exact.cos(at.facing), z: -exact.sin(at.facing) }, moves, metres, stair: own.lift.shaft.at, his, lift: true, ...(lets ? { lets: true as const } : {}) }]
    }
    if (!motorRuns(n) && n.phase !== 'stuck') return []
    const c = linesOf(level)[line]!, at = cabinSpot(c, n.run, n.cabin), up = b.player.up
    return [{ line, at: { x: at.x, z: at.z, y: at.y }, side: { x: exact.cos(at.facing), z: -exact.sin(at.facing) }, moves: n.phase === 'comes' || n.phase === 'carries', metres: n.phase === 'stuck' ? 0 : n.phase === 'waits' ? CABLE_HEARD.waits : CABLE_HEARD.hum, stair: c.stations[n.station]!.stair.foot, his: up?.on === 'cabin' && up.line === line && up.cabin === n.cabin }]
  })
}
/** The horn, as far as an animal hears it: the nearest pair comes to the station to see (prowl.ts, as to a shot). */
export const hornHeard = (events: readonly GameEvent[]): readonly MadeSound[] => events.flatMap((e) => (e.kind === 'cable' && e.what === 'horn' ? [{ kind: 'horn' as const, at: { x: e.at.x, z: e.at.z }, metres: CABLE_HEARD.horn }] : []))
/** Whether he stands in a cabin's own light. */
export const inCabinLight = (b: Pick<BreachState, 'cables' | 'player'>): boolean => b.player.up?.on === 'cabin' && b.cables !== undefined && cabinLit(b.cables[b.player.up.line]!, b.player.up.cabin)
