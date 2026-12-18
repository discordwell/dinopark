import { assetSpec, type AssetName, type ClipName } from '../../../contract/asset-names.ts'
import type { Rounds } from '../../../contract/park.ts'
import type { EntityView, PenPlan } from '../../../contract/view.ts'
import type { Resident } from './exhibits.ts'
import { PI } from './ink.ts'
import { clamp as limit, ease } from './motion.ts'

type Point = { x: number; z: number }
type Door = Point & { facing: number }
function slide(a: Point, b: Point, t: number) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
}
function offset(p: Point, yaw: number, forward: number, right = 0) {
  return {
    x: p.x + Math.sin(yaw) * forward + Math.cos(yaw) * right,
    z: p.z + Math.cos(yaw) * forward - Math.sin(yaw) * right,
  }
}

/** Run once on the undecorated plan per alarm. An alarm displaced off the
 * gate by a viewing stop gets the nearest full outward-facing bay instead. */
export function escapeBay(entities: readonly EntityView[], pen: Pick<PenPlan, 'pen'>, at: Point) {
  const key = 'pen:' + pen.pen + ':'
  const door = entities.find((e) => e.key === key + 'gate')
  const pieces = entities.slice()
  if (door && Math.hypot(at.x - door.at.x, at.z - door.at.z) <= 13) {
    pieces[pieces.indexOf(door)] = { ...door, key: door.key + ':out', clip: 'open' }
    return { pieces, exit: { x: door.at.x, z: door.at.z, facing: door.facing } }
  }
  let best = Infinity,
    bay: { e: EntityView; start: number; point: Point } | undefined
  for (const e of pieces) {
    if (!e.key.startsWith(key + 'fence:') || !e.asset.startsWith('fence.')) continue
    const length = e.length ?? 8
    for (let i = 0; i + 8 <= length; i += 8) {
      const point = offset(e.at, e.facing, 0, i + 4 - length / 2)
      const d = Math.hypot(at.x - point.x, at.z - point.z)
      if (d < best) {
        best = d
        bay = { e, start: i, point }
      }
    }
  }
  if (!bay) {
    if (door) {
      pieces[pieces.indexOf(door)] = { ...door, key: door.key + ':out', clip: 'open' }
      return { pieces, exit: { x: door.at.x, z: door.at.z, facing: door.facing } }
    }
    throw Error('No fence or gate for ' + key)
  }
  const { e, start, point } = bay,
    length = e.length ?? 8
  const side = (a: number, b: number): EntityView[] =>
    b <= a
      ? []
      : [
          {
            ...e,
            key: e.key + ':cut:' + a,
            length: b - a,
            at: { ...offset(e.at, e.facing, 0, (a + b - length) / 2), y: e.at.y },
          },
        ]
  pieces.splice(
    pieces.indexOf(e),
    1,
    ...side(0, start),
    {
      ...e,
      key: e.key + ':broken',
      asset: 'fence.broken',
      at: { ...point, y: e.at.y },
      length: null,
      clip: null,
      variant: 0,
    },
    ...side(start + 8, length),
  )
  return { pieces, exit: { ...point, facing: e.facing } }
}

export interface DayOrder {
  /** Full centreline, station first. Progress counts edges AFTER the head start. */
  route: readonly Point[]
  progress: number
  seconds: number
  early?: { center: Point; cells: number }
  rounds: Rounds
  /** Actual accompanying member, or null for an unaccompanied team. */
  member: number | null
  result?: { seconds: number; injured: boolean }
}

export interface DayLoose {
  key: string
  species: Resident
  exit: Door
  at: Point
  halfHeight: number
  seconds: number
  order?: DayOrder
}

// Desired plan lengths at the opening lens. Pack mates are smaller so
// each tail, lifted heel and line of sight has some clear ground around it.
const herd: Record<Resident, [number, number]> = {
  compy: [5, 8.25],
  velociraptor: [3, 12.1],
  dilophosaurus: [3, 12.4],
  gallimimus: [3, 11.5],
  stegosaurus: [1, 15],
  triceratops: [1, 15],
  diplodocus: [1, 25],
  tyrannosaurus: [1, 19],
}

function along(route: readonly Point[], progress: number) {
  const end = route.length - 1
  if (end <= 0) return { point: route[0]!, heading: 0 }
  const i = Math.max(0, Math.min(end - 1, Math.floor(progress)))
  const a = route[i]!,
    b = route[i + 1]!
  return { point: slide(a, b, limit(progress - i)), heading: Math.atan2(b.x - a.x, b.z - a.z) }
}

// The parked jeep occupies the west edge of the station. Round the front
// of the building on eastbound runs. Keep the whole detour in the first
// cell of progress and leave room for the animal on the last one.
const apron = (p: Point) => ({ x: p.x - 8.16, z: p.z })
function drive(route: readonly Point[], progress: number, at: Point, k: number) {
  const last = route.length - 1
  const station = route[0]!,
    start = apron(station)
  const approach = route[Math.max(0, last - 1)]!
  const parking = last === 0 ? 1 : limit(progress - (last - 1))
  const toward = (from: Point) => Math.atan2(at.x - from.x, at.z - from.z)
  if (last === 0) return { jeep: start, heading: toward(start), parking }
  if (progress < 1 && (last === 1 ? at : route[1]!).x > station.x) {
    const corner = { x: start.x, z: start.z + 11 }
    const front = { x: station.x + 13, z: corner.z }
    const lane = last === 1 ? [start, corner, front] : [start, corner, front, route[1]!]
    const car = along(lane, progress * (lane.length - 1))
    return { jeep: car.point, heading: car.heading, parking }
  }
  if (last === 1) {
    // A normal stop 19 m short of the incident would be inside the office.
    const stop =
      at.x > station.x
        ? { x: station.x + 13, z: start.z + 11 }
        : at.x < station.x
          ? { x: station.x - 13, z: start.z }
          : { x: start.x, z: start.z + Math.sign(at.z - station.z) * 13 }
    const jeep = slide(start, stop, parking)
    return { jeep, heading: toward(jeep), parking }
  }
  if (parking > 0) {
    const heading = toward(approach)
    const stop = offset(at, heading, -Math.min(21, 19 * k))
    return { jeep: slide(approach, stop, parking), heading, parking }
  }
  const car = along(route, progress)
  const jeep = slide(apron(car.point), car.point, ease((progress - 0.5) / 0.5))
  return { jeep, heading: car.heading, parking }
}

/** One deterministic exposure. Use the screen clock for the actors and
 * the operations clock for route progress. Preserve the last order for
 * the short return. No guest, staffing, injury or route decisions here. */
export function loosePieces(input: DayLoose) {
  const { species, exit, at, order, halfHeight: h } = input
  const result = order?.result,
    age = result?.seconds ?? 0
  const end = age >= 2.4
  const pieces: EntityView[] = []
  const put = (
    key: string,
    asset: AssetName,
    p: Point,
    y: number,
    scale: number,
    facing = 0,
    variant = 0,
    clip: ClipName | null = null,
    clipTime = 0,
  ) => {
    pieces.push({
      key: input.key + ':' + key,
      asset,
      at: { x: p.x, y, z: p.z },
      facing,
      variant,
      scale,
      clip,
      clipTime,
      length: null,
      tint: 'none',
    })
  }
  const t = Math.max(0, input.seconds - age)
  // The alarm starts at the breach, reaches the walk, dashes along it,
  // then turns to watch. The longer pause lets the player study a species.
  const cycle = t % 4.8,
    leg = cycle % 2.4,
    dir = cycle < 2.4 ? 1 : -1
  const run = leg < 1.59
  const outward = slide(exit, at, ease(t / 0.66))
  const lateral = t < 1.59 ? 3.5 * limit((t - 0.4) / 1.19) : dir * (7 * limit(leg / 1.59) - 3.5)
  const turn = ease((leg - 1.85) / 0.55)
  const yaw = exit.facing + dir * (PI / 2 + 0.22) * (1 - 2 * turn) * ease(t / 0.86)
  const centre = offset(outward, exit.facing, 1.34 * ease(t / 0.7), lateral)
  if (end) return { pieces, centre, done: true }
  const k = Math.min(1.72, Math.max(1, h / 74))
  const [count, length] = herd[species]
  const asset: AssetName = species === 'tyrannosaurus' ? 'animal.apex' : `animal.${species}`
  const big = species === 'diplodocus'
  const size = assetSpec(asset).size
  const scale = (length / size[2]) * k
  const captured = result && order.rounds === 'stun'
  const secured = captured ? ease((age - 0.47) / 0.67) : 0
  const returning = captured ? ease((age - 0.93) / 1.21) : 0
  const home = offset(exit, exit.facing, -10)
  const current = slide(centre, home, returning)
  const gap = offset(exit, exit.facing, 4.24)
  put('tracks', 'marker.incident', gap, 0.101, 1.83, exit.facing, 3)
  if (!result) {
    // Draw the original alarm face over the point of origin, clear of the
    // digits. It stays behind when the runners change direction.
    put('bell', 'marker.incident', exit, 6.1 + 4.05 * k + 0.34 * Math.sin(t * 9), 0.82, 0, 0)
  }
  if (!result || captured) {
    const r = (count > 1 ? 12.4 : big ? 14.2 : length * 0.66) * k
    put(
      'kerb',
      'marker.incident',
      current,
      0.115,
      (r / 2.77) * (1 + 0.043 * Math.sin(t * 7)),
      t * 0.25,
      captured ? 2 : 1,
    )
  }
  const alive = !result || captured || age < 1.35
  if (alive)
    for (let i = 0; i < count; i++) {
      const flank = i === 0 ? 0 : i % 2 ? 1 : -1
      const row = Math.ceil(i / 2)
      const spread = ease((t - 0.16) / 0.78)
      // The tail of the file follows through the opening. Keep the first
      // frame legible even on a seek into a newly raised alarm.
      if (!result && t < row * 0.14) continue
      const lead = count === 1 ? 0 : count === 5 ? 6.2 : 4.4
      const stride = (lead - row * (count === 5 ? 6.35 : 8.8) + flank * 0.54) * spread * k
      const side = flank * (count === 5 ? 2.8 + row * 0.6 : 4.1) * spread * k
      const heading = yaw + flank * 0.18
      const p = offset(current, yaw, stride - row * 4 * (1 - spread), side)
      const delay = 0.137 * i
      const hunter = species === 'velociraptor' || species === 'dilophosaurus' || species === 'compy'
      let clip: ClipName = run ? 'run' : 'warn'
      let seconds = t + delay
      if (run && species === 'triceratops') {
        clip = 'charge'
        seconds = 0.64 - (seconds % 0.64)
      }
      if (result) {
        clip = captured ? 'stunned' : 'death'
        seconds = captured ? age + delay : hunter ? Math.max(0, 0.84 - age) : age * 2.3
      }
      const shrink = 1 - (count > 1 ? 0.57 : 0.38) * secured
      const ride = slide(p, offset(current, exit.facing, (row - 1) * 1.9 * k, flank * 1.58 * k), secured)
      put(
        'runner:' + i,
        asset,
        ride,
        0.16 + secured * 0.32 * k,
        scale * (i === 0 ? 1 : 0.81) * shrink,
        heading +
          secured * Math.atan2(Math.sin(exit.facing + PI - heading), Math.cos(exit.facing + PI - heading)),
        0,
        clip,
        seconds,
      )
    }
  if (!result && run) {
    const behind = offset(centre, yaw, -(count > 1 ? 10.6 : length * 0.39) * k, -0.6 * k)
    put('sand', 'fx.dust', behind, 0.2 + 1.07 * k, 1.07 * k, 0, 0, 'charge', (t * 1.83) % 1.46)
  }
  if (order && order.route.length) {
    const route = order.route
    const start = Math.min(order.early?.cells ?? 0, route.length - 1)
    const progress = Math.min(route.length - 1, start + order.progress)
    const { jeep, heading, parking } = drive(route, progress, at, k)
    const zoom = Math.max(2.41, Math.min(4.4, h / 24))
    put('jeep', 'prop.jeep', jeep, 0.1, zoom, heading, 0, 'idle')
    const portrait = order.member === null ? 0 : (result?.injured ? 12 : 6) + order.member
    put(
      'shield',
      'marker.team',
      jeep,
      zoom * 3.72,
      portrait ? Math.max(1, Math.min(1.67, 100.2 / h)) : 1.3,
      0,
      portrait,
    )
    if (parking === 0) {
      const dust = offset(jeep, heading, -2.67 * zoom)
      put(
        'wheels',
        'fx.dust',
        dust,
        0.2 + 0.47 * zoom,
        0.47 * zoom,
        0,
        0,
        'charge',
        (order.seconds * 2.19) % 1.46,
      )
    }
    if (order.early && order.seconds < 1.65) {
      // The dispatch runs from the occupied light to the apron, then
      // along only the part of the route the seat has already saved.
      // A trip inside three cells can resolve in the very first tick.
      const signal = [order.early.center, apron(route[0]!), ...route.slice(1, start + 1)]
      for (let i = 0; i < 3; i++) {
        const u = limit((order.seconds - i * 0.12) / 1.36)
        if (u === 0 || u === 1) continue
        const path = u < 0.55 ? u / 0.55 : 1 + ((u - 0.55) * start) / 0.45
        const arrow = along(signal, path)
        put('call:' + i, 'marker.team', arrow.point, 0.2, 3.42, arrow.heading, 4)
      }
    }
    if (parking > 0.27 && order.member !== null && !result?.injured) {
      const dismount = offset(jeep, heading, 6 * k, -2.7 * k)
      const member = slide(jeep, dismount, limit((parking - 0.27) / 0.5))
      put(
        'detail',
        'person.detail',
        member,
        0.13,
        2.68 * k,
        heading,
        6 + order.member,
        result ? 'wave' : 'run',
        result ? age : order.seconds,
      )
    }
    if (result) {
      const high = size[1] * scale
      if (captured) {
        if (age < 0.43)
          put('spark', 'fx.stun', offset(current, yaw, 4 * k), high + 0.7, 2 * k, 0, 0, 'fire', age)
        put('safe', 'marker.team', current, high + 4.74 * k, 1.54, 0, 1)
        if (secured > 0)
          put(
            'carry',
            'marker.incident',
            current,
            0.12,
            Math.max(1.98, length * 0.119) * k * secured,
            exit.facing,
            4,
          )
        if (result.injured) {
          const aid = offset(jeep, heading, 3.48 * k, -7.36 * k)
          put('cot', 'marker.incident', aid, 0.12, 1.79 * k, heading, 5)
          if (order.member !== null) {
            const seated = offset(aid, heading, -1.42 * k)
            put(
              'patient',
              'person.detail',
              seated,
              0.12 + 1.3 * k,
              2.72 * k,
              heading,
              6 + order.member,
              'wait',
              age,
            )
          }
          put('medical', 'marker.team', offset(aid, heading, 2.96 * k), 7.2 * k, 1.4, 0, 2)
        }
      } else {
        put('loss', 'marker.team', current, 9.2 * k, 1.68, 0, 3)
        if (age > 1 && age < 1.96)
          put('settle', 'fx.dust', centre, 0.15 + 2 * k, 2 * k, 0, 0, 'charge', age - 1)
      }
    }
  }
  return { pieces, centre: current, done: false }
}
