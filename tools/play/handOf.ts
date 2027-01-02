/**
 * Whether his hand does what he wants of it, on one leg as it is laid (openShutOf.ts asks it with the rest): he stands at each thing that is his to have or to use, his look on it, and E is for that and for nothing farther off; what he takes is seen in
 * his hand; and the wheel answers the other hand at once. (The four nights of 2027-01-02: a cupboard, and E knocked on a pipe three metres behind it; cartridges under him in a hall, a jeep's open door before his eyes, and E dead.)
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { chestUses } from '../../src/core/breach/keeperChest.ts'
import { looseNow } from '../../src/core/breach/looseRounds.ts'
import { rackAt, rackPoint } from '../../src/core/breach/power.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { clearBelow } from '../../src/core/breach/roomPlace.ts'
import { usableOf, type Usable } from '../../src/core/breach/usable.ts'
import { JEEP } from '../../src/core/data/journey.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { ARM } from '../../src/core/data/ownHands.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { metresOf, offLine, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'

/** What he wants and has not: where he stands, where it is, and what E is for there. */
export interface Dead { readonly what: string; readonly at: Spot; readonly to: Spot }

const H = {
  /** So far from a thing he is asked, metres: over it, and an arm off. */
  from: [0.2, 1, 1.45],
  /** So much nearer may what E is for lie, and be as good: two cartridges side by side. */
  beside: 0.35,
  /** The wheel: turned so far round first, radians; the other hand then has so many seconds, and has brought it so far. */
  wheel: { round: 2.1, seconds: 0.3, by: 0.1 },
} as const
const round = (n: number): readonly Vec2[] => Array.from({ length: n }, (_, k) => ({ x: Math.cos((2 * Math.PI * k) / n), z: Math.sin((2 * Math.PI * k) / n) }))

export function deadHands(act: BreachAct, near: (p: Vec2) => boolean = () => true): readonly Dead[] {
  const { level } = act, out: Dead[] = [], w = worldOf(level)
  /** He alone, somebody's hall under him or the open ground, at a place with his look on another. */
  const stood = (at: Vec2, to: Spot, zone?: number): BreachAct => {
    const { feet: _f, up: _u, jeep: _j, ...you } = act.breach.player, room = zone === undefined ? undefined : level.rooms![zone]!, y = groundAt(level, at), eye = (room === undefined ? y : to.y - 0.7) + PLAYER.eyeHeight, tick = (act.breach.tick + 100 * TICK_HZ) as typeof act.breach.tick
    return { ...act, breach: { ...act.breach, tick, opening: null, holding: null, hurt: undefined, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), useHeld: false, ...(room === undefined || act.breach.rooms === undefined ? {} : { rooms: { ...act.breach.rooms, zones: act.breach.rooms.zones.map((z, i) => (i === zone ? { ...z, enteredAt: (tick - 60 * TICK_HZ) as typeof tick } : z)) } }), player: { ...you, at, ...(room === undefined ? { feet: y } : {}), yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: Math.max(-1.2, Math.min(0.5, Math.atan2(to.y - eye, Math.max(0.3, distance(at, to))))), stance: 'walk', inside: null, underground: room?.ways[0]?.id ?? null } } } as BreachAct
  }
  const stands = (p: Vec2, zone?: number): boolean => (zone === undefined ? fitsAt(w, p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand) : clearBelow(level.rooms![zone]!, p))
  /** From each side he can stand on: E is for the thing. One line a thing, however many sides. */
  const asks = (what: string, thing: Spot, its: (u: Usable) => boolean, zone?: number, sides = 8): void => {
    if (!near(thing)) return
    for (const r of H.from) for (const d of round(sides)) {
      const at = { x: thing.x + d.x * r, z: thing.z + d.z * r }
      if (!stands(at, zone) || (zone === undefined && !clear(level, { ...at, y: groundAt(level, at) + PLAYER.eyeHeight }, { ...thing, y: thing.y + 0.15 }))) continue
      // Farther under his feet, down a bank, his arm does not go: he takes a step.
      if (zone === undefined && groundAt(level, at) - thing.y > ARM.rounds.under) continue
      const u = usableOf(level, stood(at, thing, zone).breach)
      if (u !== null && (its(u) || distance(u.at, at) <= r + H.beside)) continue
      out.push({ what: `E at ${what} is for ${u === null ? 'nothing' : `a ${u.kind} ${distance(u.at, at).toFixed(0)} m away`}`, at: { ...at, y: zone === undefined ? groundAt(level, at) : thing.y }, to: thing })
      return
    }
  }
  for (const r of looseNow(level, act.breach)) {
    if (act.breach.hands?.taken.includes(r.id) || r.what === 'roll' || r.what === 'lamp') continue
    const y = r.on ?? groundAt(level, r.at)
    asks(r.zone === undefined ? 'cartridges' : 'cartridges in a hall', { ...r.at, y }, (u) => u.kind === 'rounds', r.zone)
    // Over them he may look anywhere, and E is for them or for what he looks at.
    for (const d of r.zone === undefined ? [] : round(6)) { const at = add(r.at, { x: 0.15, z: 0.1 }), b = stood(at, { x: at.x + d.x * 3, z: at.z + d.z * 3, y }, r.zone).breach; if (stands(at, r.zone) && near(at) && usableOf(level, b) === null) { out.push({ what: 'E over cartridges in a hall is for nothing', at: { ...at, y }, to: { ...r.at, y } }); break } }
  }
  for (const [zone] of (level.rooms ?? []).entries()) for (const use of chestUses(level, act.breach, zone)) {
    asks('the keepers’ cupboard', { ...use.at, y: use.high }, (u) => u.kind === 'chest', zone, 16)
    // With nothing shut in it any more it is a cupboard still, and no pipe.
    for (const d of round(16)) {
      const at = { x: use.at.x + d.x * 1.2, z: use.at.z + d.z * 1.2 }
      if (!near(at) || !stands(at, zone)) continue
      const night = stood(at, { ...use.at, y: use.high }, zone), b = night.breach, u = usableOf(level, { ...b, hands: { ...b.hands!, taken: looseNow(level, b).map((r) => r.id) }, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z, i) => (i === zone ? { ...z, opened: [0, 1, 2].map((which) => ({ which, at: b.tick })) } : z)) } })
      if (u?.kind === 'pipe' && distance(u.at, at) > 2.5) { out.push({ what: 'E at the keepers’ cupboard, open and empty, is for a pipe behind it', at: { ...at, y: use.high }, to: { ...use.at, y: use.high } }); break }
    }
  }
  for (const s of level.stations) {
    const p = rackPoint(level, s.cell)
    if (!near(p) || rackAt(level, act.breach, s.cell) === 0) continue
    for (const d of round(16)) {
      const at = { x: p.x + d.x * 1.3, z: p.z + d.z * 1.3 }, before = stood(at, { ...p, y: groundAt(level, p) + 1 }), b = before.breach
      if (!stands(at) || b.mapNight === undefined || b.hands === undefined) continue
      const { took: _t, ...hands } = b.hands, night = { ...before, breach: { ...b, rounds: Math.max(1, b.rounds), hands, mapNight: { ...b.mapNight, gun: 'pistol' as const, holstered: { gun: 'rifle' as const, rounds: 0 } } } } as BreachAct
      if (usableOf(level, night.breach)?.kind !== 'rack') continue
      const r = advanceBreach(night, { ...IDLE_INPUT, use: true })
      if (r.ok && r.state.act === 'breach' && r.events.some((e) => e.kind === 'refilled') && r.state.breach.hands?.took === undefined) out.push({ what: 'a round out of a hut’s crate is not seen in his hand', at: { ...at, y: groundAt(level, at) }, to: { ...p, y: groundAt(level, p) + 1 } })
      break
    }
  }
  act.breach.jeeps?.forEach((n, id) => {
    if (!near(n.at)) return
    const jeep = { ...n, has: true as const }, { half } = JEEP, one = { ...act, breach: { ...act.breach, jeeps: act.breach.jeeps!.map((x, i) => (i === id ? jeep : x)) } } as BreachAct
    places: for (const side of [-1, 1]) for (const ahead of [-1.5, -0.7, 0.4, 1.3]) for (const q of [...(side < 0 ? [{ ahead: 0.58, right: -1.2 }] : []), { ahead: half.long, right: side * half.wide }, { ahead: -half.long, right: side * half.wide }]) {
      const at = onJeep(n, { ahead, right: side * (half.wide + 0.42) }), to = onJeep(n, q), y = groundAt(level, at)
      if (!stands(at)) continue
      const u = usableOf(level, { ...stood(at, { ...to, y: y + 1.2 }).breach, jeeps: one.breach.jeeps! })
      if (u?.kind !== 'jeep') { out.push({ what: 'E beside a jeep he looks at is for nothing', at: { ...at, y }, to: { ...to, y: y + 1.2 } }); break places }
    }
  })
  const lazy = wheel()
  if (lazy !== null) out.push(lazy)
  return out

  /** A jeep that has come most of the way round in the road, and the wheel over to the other hand: does its nose go there at once? */
  function wheel(): Dead | null {
    const { road } = level, first = act.breach.jeeps?.[0]
    if (road === undefined || first === undefined) return null
    const line = road.lines[0]!, long = metresOf(line)
    if (!near(first.at) && !road.ends.some((e) => near(e.at))) return null
    // Where it has room to come round: not on a bridge, nor by what stands beside the road.
    for (const along of [road.fork === null ? long / 2 : offLine(line, road.fork).along + 60, long * 0.35, long * 0.62, long * 0.75]) for (const hand of [1, -1] as const) {
      const q = pointAlong(line, Math.min(long - 60, along)), yaw = yawAlong(q.along)
      const n = { at: q.at, yaw, runs: true, struck: 0, took: true as const, shells: true as const, turned: 9, road: { arm: 0, along: Math.min(long - 60, along), off: 0, pace: 0 } }, seat = onJeep(n, JEEP.seat)
      const { jeep: _j, up: _u, ...you } = act.breach.player
      let now = { ...act, breach: { ...act.breach, opening: null, armed: true, phase: 'crossing', actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), jeeps: act.breach.jeeps!.map((x, i) => (i === 0 ? n : x)), player: { ...you, at: seat, feet: groundAt(level, seat), yaw, underground: null, inside: null, jeep: { id: 0, since: act.breach.tick - 200, door: seat } } } } as unknown as BreachAct
      const keys = (input: Partial<FirstPersonInput>, seconds: number, till: () => boolean = () => false): void => { for (let t = 0; t < seconds * TICK_HZ && !till(); t++) { const r = advanceBreach(now, { ...IDLE_INPUT, ...input }); if (!r.ok || r.state.act !== 'breach') return; now = r.state } }
      const nose = (): number => now.breach.jeeps![0]!.yaw
      keys({ moveZ: 1, moveX: hand }, 4, () => Math.abs(wrapAngle(nose() - yaw)) > H.wheel.round)
      if (Math.abs(wrapAngle(nose() - yaw)) <= H.wheel.round) continue
      const was = nose()
      keys({ moveZ: 1, moveX: hand === 1 ? -1 : 1 }, H.wheel.seconds)
      // To the right its nose goes down in yaw.
      if (wrapAngle(nose() - was) * hand < H.wheel.by) return { what: 'a jeep turns on against the wheel', at: { ...q.at, y: groundAt(level, q.at) }, to: { ...add(q.at, { x: -Math.sin(was) * 5, z: -Math.cos(was) * 5 }), y: groundAt(level, q.at) + 1 } }
    }
    return null
  }
}
