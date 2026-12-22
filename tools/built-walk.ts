// Usage: node tools/built-walk.ts [--who straight|watcher] [--way street|over|staff|shed] [--starts 12]
// Round eleven, the built world (docs/design/round-11/world-levels.md): scripted walkers through the zone in the rules alone,
// from the guard's post into a pen, down, the lever, up and out by the town's gate, begun at `starts` moments ten seconds
// apart so each meets the rounds at another place. `straight` walks on whatever is near. `watcher` crouches and stands still
// behind what is by it while a hunter it could see or hear is near and not going away, then goes on; it never fires.
// Prints what each cost: seconds, times noticed (a pair warned), hurts, men lost, nights lost.
import { nightOf } from '../src/core/frontback/night.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { withLevels } from '../src/core/breach/levels.ts'
import { eyesMeet } from '../src/core/breach/rounds.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../src/contract/breach.ts'
import type { BreachAct } from '../src/contract/game.ts'
import { H } from '../src/core/data/levels/build.ts'
import { builtNav, fitsAt, wayBetween, worldOf } from '../src/level/built.ts'
import { LEVELS } from '../src/core/data/levels/tuning.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'

const args = process.argv.slice(2)
const opt = (name: string, otherwise: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : otherwise)
const who = opt('--who', 'straight')
const wayName = opt('--way', 'street')
const starts = Number(opt('--starts', '12'))

type Stop = readonly [x: number, z: number, feet?: number, how?: 'crouch' | 'raw' | 'use']
/** The four ways to a pen's hatch. */
const WAYS: Readonly<Record<string, readonly Stop[]>> = {
  street: [[217, 116], [209.4, 134], [217, 155], [190, 156.4], [178, 166], [176, 211], [172.8, 262.8], [176, 268], [178, 330], [189, 355.5], [194, 355.5, 0, 'raw'], [199.6, 353, 0, 'raw']],
  over: [[217, 116], [204.8, 131], [204.8, 155.4], [201.4, 156.4], [170, 200], [162, 187, H.floor], [159.5, 250, H.floor], [181.5, 298, H.floor], [181, 312], [176, 336], [165, 378], [157, 363.4, H.floor], [188, 364, H.floor], [195.3, 347, H.floor], [195.6, 343.6, 0, 'raw'], [199.6, 353, 0, 'raw']],
  staff: [[217, 116], [204.8, 131], [204.8, 155.4], [201.4, 156.4], [184.8, 172.4], [188.6, 178, 0, 'crouch'], [188.6, 212, 0, 'crouch'], [188.6, 256, 0, 'crouch'], [184.4, 260], [170.9, 270], [170.9, 279, 0, 'crouch'], [170, 285, 0, 'crouch'], [170, 300], [170, 300, 0, 'use'], [157.8, 304, 0, 'raw']],
  shed: [[217, 116], [209.4, 134], [217, 155], [190, 156.4], [178, 166], [176, 211], [172.8, 262.8], [176, 268], [178, 330], [165, 378], [131, 383], [131.6, 397], [121, 404], [97.2, 393], [97.2, 393, 0, 'use'], [94.8, 393, 0, 'raw'], [86, 398, 0, 'raw']],
}
const pen = wayName === 'staff' ? 2 : wayName === 'shed' ? 6 : 18
const OUT: readonly Stop[] = [...(pen === 6 ? [] : [[165, 378], [131, 383], [131.6, 397], [121, 404]] as const), [108, 417.6]]

const found = referencePark('compact')
const fresh = withLevels(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map'))
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

interface Told { seconds: number; noticed: number; hurts: number; men: number; lost: number; waited: number; ended: boolean; stuck?: string }

function walk(delay: number): Told {
  let act: BreachAct = fresh
  const told: Told = { seconds: 0, noticed: 0, hurts: 0, men: 0, lost: 0, waited: 0, ended: false }
  let over = false
  const warned = new Set<number>()
  const tick = (input: Partial<FirstPersonInput>): void => {
    if (over) return
    const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!r.ok) throw new Error('refused')
    for (const e of r.events) {
      if (process.env.WHY && ['hurt', 'hit', 'reloaded', 'leap'].includes(e.kind)) console.log(`${(act.breach.tick / 30).toFixed(1)} ${e.kind} at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)},${(act.breach.player.feet ?? 0).toFixed(1)}`)
      if (e.kind === 'hurt') told.hurts++
      if (e.kind === 'hit' && e.hit.takenBy !== 'player') told.men++
      if (e.kind === 'reloaded') told.lost++
    }
    if (r.state.act !== 'breach') {
      told.ended = over = true
      return
    }
    act = r.state
    told.seconds = act.breach.tick / TICK_HZ
    // A pair is noticed of once from its first warning to when all of it lets you be.
    const minding = new Set(act.breach.actors.flatMap((a, i) => (a.pack !== null && (act.breach.attention[i]?.state ?? 'ignoring') !== 'ignoring' ? [a.pack as number] : [])))
    for (const p of minding) if (!warned.has(p)) {
      warned.add(p)
      told.noticed++
      if (process.env.WHY) console.log(`${told.seconds.toFixed(1)} pair ${p} warns, you at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`)
    }
    for (const p of warned) if (!minding.has(p)) warned.delete(p)
  }
  const nav = builtNav(fresh.level, 'person')
  const w = worldOf(fresh.level)
  /** A watcher's reason to stay down: a hunter within 17 m its eyes could meet, or within 9 m heard through a wall, that is not walking away. */
  const minds = (): boolean => {
    const p = act.breach.player
    return act.breach.actors.some((a) => {
      if (a.mode === 'dead' || (a.kind !== 'velociraptor' && a.kind !== 'dilophosaurus')) return false
      const gap = distance(a.at, p.at)
      if (gap > 17) return false
      const [fx, fz] = [-Math.sin(a.facing), -Math.cos(a.facing)]
      const facing = (fx * (p.at.x - a.at.x) + fz * (p.at.z - a.at.z)) / Math.max(gap, 1e-6)
      return facing > -0.3 && gap > 0 && (gap < 9 || eyesMeet(act.level, a, { ...p, eye: 1.65 }))
    })
  }
  /** Metres from a place to the way a pair walks its round on the same floor: what somebody who watched it knows. */
  const offTheirWay = (at: Vec2, feet: number): number => {
    let least = Infinity
    for (const round of act.level.levels!.rounds) for (let i = 1; i < round.way.length; i++) {
      const [a, b] = [round.way[i - 1]!, round.way[i]!]
      if (Math.abs(a.feet - feet) > 1.5 && Math.abs(b.feet - feet) > 1.5) continue
      const n = Math.max(1, Math.ceil(distance(a.at, b.at)))
      for (let k = 0; k <= n; k++) least = Math.min(least, distance(at, { x: a.at.x + ((b.at.x - a.at.x) * k) / n, z: a.at.z + ((b.at.z - a.at.z) * k) / n }))
    }
    return least
  }
  /** Out of its sight and off its way: the nearest place within 8 m where no such hunter's eyes meet a crouching person's. */
  const hide = (): Vec2 | null => {
    const p = act.breach.player
    const near = act.breach.actors.filter((a) => a.mode !== 'dead' && (a.kind === 'velociraptor' || a.kind === 'dilophosaurus') && distance(a.at, p.at) < 24)
    const hidden = (at: Vec2): boolean => near.every((a) => !eyesMeet(act.level, a, { ...p, at, eye: LEVELS.crouchedEye })) && offTheirWay(at, p.feet ?? 0) > LEVELS.round.nearMetres + 0.5
    if (hidden(p.at)) return null
    for (const r of [1, 2, 3, 4, 5, 6, 7, 8]) for (let k = 0; k < 12; k++) {
      const at = { x: p.at.x + r * Math.sin((k * Math.PI) / 6), z: p.at.z + r * Math.cos((k * Math.PI) / 6) }
      if (fitsAt(w, at, p.feet ?? 0, 0.36, LEVELS.crouched) && hidden(at) && wayBetween(nav, { at: p.at, feet: p.feet ?? 0 }, { at, feet: p.feet ?? 0 }).metres < 14) return at
    }
    return null
  }
  const toward = (q: Vec2, crouch: boolean): void => {
    const p = act.breach.player
    tick({ moveZ: 1, crouch, yawDelta: wrap(Math.atan2(-(q.x - p.at.x), -(q.z - p.at.z)) - p.yaw) })
  }
  const go = ([x, z, feet = 0, how]: Stop): void => {
    if (how === 'use') {
      tick({ use: true })
      return tick({})
    }
    let patience = 0
    // Hiding ends with its patience (100 s a stop); after that it walks on whatever is near, so it always arrives or is stuck.
    while (!over) {
      const p = act.breach.player
      if (distance(p.at, { x, z }) < 0.6 && Math.abs((p.feet ?? 0) - feet) < 0.6) return
      const pts = how === 'raw' ? [{ at: { x, z }, feet }] : wayBetween(nav, { at: p.at, feet: p.feet ?? 0 }, { at: { x, z }, feet }).way.slice(1)
      let left = false
      for (const q of pts) {
        for (let walked = 0; !over && distance(act.breach.player.at, q.at) > 0.35; ) {
          if (walked > 40 * TICK_HZ) {
            told.stuck = `${act.breach.player.at.x.toFixed(1)},${act.breach.player.at.z.toFixed(1)} for ${x},${z}`
            over = true
            return
          }
          if (who === 'watcher' && how !== 'raw' && patience < 100 * TICK_HZ && minds()) {
            const at = hide()
            patience++
            told.waited += 1 / TICK_HZ
            if (at === null) tick({ crouch: true })
            else {
              left = true
              toward(at, true)
            }
            continue
          }
          if (left) break
          walked++
          toward(q.at, how === 'crouch')
        }
        if (left || over) break
      }
      if (!left && how === 'raw') return
    }
  }
  while (act.breach.opening !== null) tick({})
  for (let i = 0; i < delay * TICK_HZ; i++) tick({ crouch: true })
  const lostBefore = (): number => told.lost
  for (let nights = 0; nights < 6 && !over; nights++) {
    const was = lostBefore()
    const steps = (): boolean => told.lost === was && !over
    for (const s of WAYS[wayName]!) if (steps()) go(s)
    const use = (seconds: number): void => {
      for (let i = 0; i < seconds * TICK_HZ && steps(); i++) tick({ use: true })
      if (steps()) tick({})
    }
    if (act.breach.room?.thrownAt === undefined) {
      use(6)
      const room = act.level.room!
      const h = room.hatches.find((x) => (x.pen as number) === pen)!
      const into = { x: h.mouth.x + (room.room.at.x - h.mouth.x) * 0.3, z: h.mouth.z + (room.room.at.z - h.mouth.z) * 0.3 }
      for (const p of [h.mouth, into, room.lever.at]) if (steps()) go([p.x, p.z, 0, 'raw'])
      use(4)
      for (const p of [into, h.mouth, h.at]) if (steps()) go([p.x, p.z, 0, 'raw'])
      use(2)
      if (steps()) go([h.gate.inside.x, h.gate.inside.z, 0, 'raw'])
      if (pen !== 18 && steps()) go([0, 0, 0, 'use'])
      else if (steps()) go([h.gate.outside.x, h.gate.outside.z, 0, 'raw'])
    }
    for (const s of OUT) if (steps()) go(s)
    for (let i = 0; i < 8 * TICK_HZ && steps(); i++) tick({})
    if (told.lost === was) break
  }
  return told
}

const all = Array.from({ length: starts }, (_, i) => walk(i * 10))
const sum = (f: (t: Told) => number): string => (all.reduce((s, t) => s + f(t), 0) / all.length).toFixed(1)
all.forEach((t, i) => console.log(`${who} by the ${wayName}, ${i * 10} s in: ${t.ended ? 'out' : 'not out'} at ${(t.seconds / 60).toFixed(1)} min, waited ${t.waited.toFixed(0)} s, noticed ${t.noticed}, hurt ${t.hurts}, men lost ${t.men}, nights lost ${t.lost}${t.stuck === undefined ? '' : `, stuck at ${t.stuck}`}`))
console.log(`mean: ${sum((t) => t.seconds / 60)} min, noticed ${sum((t) => t.noticed)}, hurt ${sum((t) => t.hurts)}, men lost ${sum((t) => t.men)}, nights lost ${sum((t) => t.lost)}; out ${all.filter((t) => t.ended).length} of ${all.length}`)
