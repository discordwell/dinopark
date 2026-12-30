// 2026-12-24 (new-2, 2073 to 2088: four raptors shot at one fence, "each dying where the last had died, none ran away or learnt from it"; far-2: "they walk up one by one and stop,
// a little like targets"; new-1: the mate that stood behind the body). One falls to his gun: the rest come no more by that way, and together or not at all.
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { ActorId, PackId } from '../../../contract/ids.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear, eyeOf, yourEye } from '../../ground/sight.ts'
import { comesTo, HUNTER, openNear, shutIn } from '../../ground/ways.ts'
import { feetOf, fitsAt, groundAt, worldOf } from '../../ground/world.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { yawOf } from './prowlRounds.ts'
import type { Collider } from '../../geom/shapes.ts'

/** Compact's night, its opening behind him and the paper down. */
const begun = ((): BreachAct => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  for (let i = 0; i < 2 * TICK_HZ; i++) act = stepNight(act).act
  return { ...act, breach: { ...act.breach, doorSince: null } }
})()
const { level } = begun
const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
const free = level.prowl!.rounds.filter((r) => r.pen === undefined && r.habit === 'rounds' && begun.breach.actors.filter((a) => a.pack === r.pack).length === 2).map((r) => r.pack)
const mind = (a: BreachAct, pack: PackId): PairMind => a.breach.prowl!.find((m) => m.pack === pack)!
const alive = (a: BreachAct, pack: PackId): Actor[] => a.breach.actors.filter((x) => x.pack === pack && x.mode !== 'dead')
const apart = (a: number, b: number): number => (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180) / Math.PI

/** Places he can stand at with a free way out to `metres` one side, and the way that side lies. */
function places(metres: number): { readonly at: Spot; readonly out: Spot }[] {
  const found: { at: Spot; out: Spot }[] = []
  for (const r of level.prowl!.rounds) for (const p of r.places) for (let k = 0; k < 8; k++) {
    const at = spot(p.at), out = openNear(level, 'small', spot({ x: at.x + Math.sin((k * Math.PI) / 4) * metres, z: at.z + Math.cos((k * Math.PI) / 4) * metres }), 1)
    if (out === null || found.some((f) => distance(f.at, at) < 12) || shutIn(level, at) !== 0 || !fitsAt(worldOf(level), at, at.y, 0.6, HEIGHTS.you.stand)) continue
    if (clear(level, { ...at, y: at.y + 1.65 }, { ...out, y: out.y + 0.8 }) && comesTo(level, HUNTER('velociraptor'), out, at)) found.push({ at, out })
  }
  return found
}

/** He stands at `at` with the gun up; of the first pair one is at `out` and the other two steps behind it, hunting him; any other pair is at `far`, looking for him. */
function scene(at: Spot, out: Spot, far: Spot | null): BreachAct {
  const b = begun.breach, [near, other] = free as [PackId, PackId], from = yawOf(at, out)
  const behind = openNear(level, 'small', spot({ x: out.x - Math.sin(from) * 3, z: out.z - Math.cos(from) * 3 }), 2) ?? out
  const placed = (a: Actor, p: Vec2): Actor => ({ ...a, at: { x: p.x, z: p.z }, feet: groundAt(level, p), facing: yawOf(p, at) })
  let [i, j] = [0, 0]
  // Every other animal is out of it.
  const actors = b.actors.map((a): Actor => (a.pack === near ? placed(a, i++ === 0 ? out : behind) : far !== null && a.pack === other ? placed(a, { x: far.x + j++, z: far.z }) : { ...a, at: { x: 5, z: 5 }, mode: 'dead' }))
  const prowl = b.prowl!.map((m): PairMind => (m.pack === near || (far !== null && m.pack === other) ? { pack: m.pack, along: m.along, sure: 0.5, knows: 'searching', since: b.tick, sensed: at } : m))
  return {
    ...begun,
    breach: {
      ...b, actors, prowl, armed: true, rounds: 6,
      player: { ...b.player, at: { x: at.x, z: at.z }, feet: at.y, yaw: from, pitch: 0, stance: 'walk', underground: null, inside: null, cooldown: 0 },
      hands: { ...b.hands!, chambers: b.hands!.chambers.map(() => 'live' as const), raised: 1 },
    },
  }
}
/** The same with four things as high as a hut some metres round him, to lie behind. (Till 2026-12-30 the park's trenches were that; on the island there is as little to be behind as here, on main as well: 0 of 64 pairs came.) */
function covered(act: BreachAct, at: Spot, away: number): BreachAct {
  const colliders = [1.3, -1.3, 2.2, -2.2].map((by, k): Collider => { const c = { x: at.x - Math.sin(away + by) * 7.5, z: at.z - Math.cos(away + by) * 7.5 }; return { id: `cover:${k}`, shape: { kind: 'box', min: { x: c.x - 1.6, z: c.z - 1.6 }, max: { x: c.x + 1.6, z: c.z + 1.6 } }, blocksMove: true, blocksSight: true, band: { from: groundAt(level, c) - 1, to: groundAt(level, c) + 3 } } })
  return { ...act, level: { ...act.level, geometry: { ...act.level.geometry, colliders: [...act.level.geometry.colliders, ...colliders] } } }
}
/** He keeps his sights on `id` and fires until one falls; whom, and when, or null. */
function fells(act: BreachAct, id: ActorId): { readonly act: BreachAct; readonly dead: Actor } | null {
  let a = act
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const it = a.breach.actors[id]!, you = a.breach.player, yaw = yawOf(you.at, it.at)
    const pitch = Math.atan2(feetOf(level, it) + 1.2 - yourEye(level, you).y, distance(it.at, you.at))
    const input: FirstPersonInput = { ...IDLE_INPUT, aim: true, yawDelta: Math.atan2(Math.sin(yaw - you.yaw), Math.cos(yaw - you.yaw)), pitchDelta: pitch - you.pitch, fire: you.cooldown === 0 && i > 2 }
    const s = stepNight(a, input)
    a = s.act
    const down = s.events.find((e): e is Extract<GameEvent, { kind: 'actorDown' }> => e.kind === 'actorDown')
    if (down !== undefined) return { act: a, dead: a.breach.actors[down.actor as number]! }
  }
  return null
}

describe('one falls to his gun, and the rest know it', () => {
  it('its mate does not come on into that sight: it breaks off, out of it, and never comes by the place where the first fell', () => {
    let [asked, hid] = [0, 0]
    for (const { at, out } of places(12).slice(0, 8)) {
      const first = scene(at, out, null), shot = fells(first, alive(first, free[0]!)[0]!.id)
      if (shot === null) continue
      let a = shot.act
      const mate = alive(a, free[0]!)[0]!
      if (distance(mate.at, at) <= PROWLERS.gun.pressMetres + 1) continue
      asked++
      let unseen = false
      for (let i = 0; i < 20 * TICK_HZ; i++) {
        a = stepNight(a).act
        const now = a.breach.actors[mate.id]!
        unseen ||= i <= 5 * TICK_HZ && (!clear(level, yourEye(level, a.breach.player), eyeOf(level, now)) || distance(now.at, at) > 24)
        // Out of it, he never sees it on the first one's side again as far in as that came.
        if (i > 5 * TICK_HZ && clear(level, yourEye(level, a.breach.player), eyeOf(level, now)) && distance(now.at, at) < distance(shot.dead.at, at)) expect(apart(yawOf(at, now.at), yawOf(at, shot.dead.at)), `at ${at.x},${at.z} after ${i} ticks`).toBeGreaterThan(25)
      }
      if (unseen) hid++
    }
    expect(asked).toBeGreaterThanOrEqual(4)
    expect(hid).toBe(asked)
  }, 120_000)

  // 24 scripted nights, 2026-12-24: minding the gun still, it began its way home anew every tick, and trod on the spot for two minutes.
  it('done with that gun it goes back to its round and walks it', () => {
    let asked = 0
    for (const { at, out } of places(12).slice(0, 8)) {
      const first = scene(at, out, null), shot = fells(first, alive(first, free[0]!)[0]!.id)
      if (shot === null) continue
      let a = shot.act
      for (let i = 0; i < 110 * TICK_HZ && mind(a, free[0]!).knows !== 'unaware'; i++) {
        a = stepNight(a).act
        // He is off, once it has given him up.
        if (mind(a, free[0]!).knows === 'givingUp') a = { ...a, breach: { ...a.breach, player: { ...a.breach.player, at: { x: 5, z: 5 }, feet: groundAt(level, { x: 5, z: 5 }) } } }
      }
      if (mind(a, free[0]!).knows !== 'unaware') continue
      asked++
      const from = alive(a, free[0]!)[0]!.at
      let most = 0
      for (let i = 0; i < 25 * TICK_HZ; i++) { a = stepNight(a).act; most = Math.max(most, distance(alive(a, free[0]!)[0]!.at, from)) }
      expect(most, `from ${from.x},${from.z}`).toBeGreaterThan(8)
    }
    expect(asked).toBeGreaterThanOrEqual(3)
  }, 120_000)

  it('one that lies in wait comes when it looks round its corner and sees his back; looked at, it stays there', () => {
    const waits = (turnedAway: boolean): number => {
      let came = 0
      for (const { at, out } of places(12).slice(0, 10)) {
        const first = scene(at, out, null), shot = fells(first, alive(first, free[0]!)[0]!.id)
        if (shot === null) continue
        let a = shot.act, lay = false
        for (let i = 0; i < 40 * TICK_HZ && mind(a, free[0]!).knows === 'shy'; i++) {
          const it = alive(a, free[0]!)[0]!, yaw = yawOf(at, it.at) + (turnedAway ? Math.PI : 0)
          a = stepNight({ ...a, breach: { ...a.breach, player: { ...a.breach.player, yaw } } }).act
          lay ||= mind(a, free[0]!).gun?.lain !== undefined
        }
        if (lay && mind(a, free[0]!).knows === 'coming') came++
      }
      return came
    }
    expect(waits(false)).toBe(0)
    expect(waits(true)).toBeGreaterThanOrEqual(2)
  }, 120_000)

  // 24 scripted nights, 2026-12-24: it lay within 34 m without a sound, and for that nothing was sent by him for a minute and more.
  it('one that lies in wait without a sound is no company: his quiet runs on', () => {
    let asked = 0
    for (const { at, out } of places(12).slice(0, 8)) {
      const first = scene(at, out, null), shot = fells(first, alive(first, free[0]!)[0]!.id)
      if (shot === null) continue
      let a = shot.act
      for (let i = 0; i < 25 * TICK_HZ && alive(a, free[0]!)[0]!.prowl?.does !== 'guards'; i++) a = stepNight(a).act
      const it = alive(a, free[0]!)[0]!
      if (it.prowl?.does !== 'guards' || distance(it.at, at) > PROWLERS.visits.nearMetres - 2) continue
      asked++
      a = stepNight(a).act
      const since = a.breach.quiet!.since
      for (let i = 0; i < 2 * TICK_HZ && alive(a, free[0]!)[0]!.prowl?.does === 'guards'; i++) { a = stepNight(a).act; expect(a.breach.quiet!.since).toBe(since) }
    }
    expect(asked).toBeGreaterThanOrEqual(3)
  }, 120_000)

  it('a pair that hears it comes from two other sides within a few seconds of each other, or does not come', () => {
    let [asked, came] = [0, 0]
    for (const { at, out } of places(12)) {
      const away = yawOf(at, out)
      const far = [0.6, -0.6, 1.2, -1.2, 2, -2].map((by) => openNear(level, 'small', spot({ x: at.x - Math.sin(away + by) * 30, z: at.z - Math.cos(away + by) * 30 }), 3)).find((p) => p !== null && comesTo(level, HUNTER('velociraptor'), p, at))
      if (far == null) continue
      const first = covered(scene(at, out, far), at, away), shot = fells(first, alive(first, free[0]!)[0]!.id)
      if (shot === null) continue
      asked++
      // The mate is out of it: only the pair that heard is asked.
      let a: BreachAct = { ...shot.act, breach: { ...shot.act.breach, actors: shot.act.breach.actors.map((x) => (x.pack === free[0] && x.mode !== 'dead' ? { ...x, at: { x: 5, z: 5 }, mode: 'dead' as const } : x)) } }
      expect(mind(a, free[1]!).knows).toBe('shy')
      const sets = new Map<ActorId, number>(), arrives = new Map<ActorId, number>()
      for (let i = 0; i < 50 * TICK_HZ && mind(a, free[1]!).knows !== 'givingUp' && arrives.size < 2; i++) {
        a = stepNight(a).act
        const m = mind(a, free[1]!)
        if (m.gun?.both === undefined || a.breach.tick < m.gun.both) continue
        for (const x of alive(a, free[1]!)) {
          if (!sets.has(x.id)) sets.set(x.id, yawOf(at, x.at))
          if (!arrives.has(x.id) && distance(x.at, at) <= 9) arrives.set(x.id, i)
        }
      }
      if (sets.size === 0) continue
      came++
      const [one, two] = [...sets.values()], [soon, late] = [...arrives.values()]
      expect(late, `both come at ${at.x},${at.z}`).toBeDefined()
      expect(Math.abs(soon! - late!) / TICK_HZ).toBeLessThan(5)
      expect(apart(one!, two!)).toBeGreaterThan(40)
      for (const from of [one!, two!]) expect(apart(from, yawOf(at, shot.dead.at))).toBeGreaterThan(40)
    }
    expect(asked).toBeGreaterThanOrEqual(4)
    expect(came).toBeGreaterThanOrEqual(2)
  }, 180_000)
})
