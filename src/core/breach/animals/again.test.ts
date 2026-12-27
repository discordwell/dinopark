/** The same ones come again (R431): where he owns too few nobody is made up for him, and whom he left behind he meets again farther on, on its own feet; "I own one Basil: where do the others come from?" (day-6). */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { advanceBreach } from '../../acts/breach.ts'
import type { Isle } from '../../areas/state.ts'
import { AGAIN } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { PASSES } from '../../data/stirs.ts'
import { distance } from '../../geom/vec2.ts'
import { tickOf } from '../../ids.ts'
import { NOWHERE } from '../../journey/byRoad.ts'
import { hadAfter } from '../../journey/hunters.ts'
import { cutJourney, layLeg, layingOf, legAfter, onToLeg, stepInto } from '../../journey/legs.ts'
import { atTheDoor } from '../../testing/cut.ts'
import { isleWith } from '../../testing/isleWith.ts'
import { withOneNight } from '../oneNight.ts'
import { bringsNear } from './prowl.ts'
import { roundOf } from './prowlRounds.ts'
import { whoIs } from './spawn.ts'

const hunts = (s: string | undefined): boolean => s === 'velociraptor' || s === 'dilophosaurus'
/** How many of an island's hunters can walk by night. */
const canWalk = (i: Isle): number => i.areas.reduce((n, a) => n + a.site.pens.filter((p) => hunts(p.species) && p.fence !== 'moat').length + a.ranges.reduce((m, r) => m + (hunts(r.pack?.kind) ? r.pack!.n : 0), 0), 0)

let isle: Isle, landing: BreachAct
beforeAll(() => {
  isle = isleWith((i) => canWalk(i) >= 3 && canWalk(i) < 8)
  const cut = cutJourney(isle)!, laid = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  // Armed and out in the crossing, as from the guard post; nobody large about him.
  landing = onToLeg(isle, laid, 0)
}, 300_000)

const nameOf = (act: BreachAct, a: Actor): string | undefined => { const h = whoIs(act.level, a); return h == null ? undefined : h.name ?? `${h.area}${h.home}:${a.id}` }
/** The free pairs of a ground: those out of doors, with a round. */
const freeOnes = ({ level, breach }: BreachAct): readonly PairMind[] => breach.prowl!.filter((m) => roundOf(level, m)!.pen === undefined && breach.actors.some((a) => a.pack === m.pack && a.mode !== 'dead'))
/** One second after another with his hands still; what `each` tick shows. Nothing bites him: he stands in a hut. */
function idle(from: BreachAct, seconds: number, each: (act: BreachAct, was: BreachAct) => void): BreachAct {
  let act = from
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(act, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('it ended')
    each(next.state, act)
    act = next.state
  }
  return act
}

describe('a night on an island with too few', () => {
  it('has each of his once, nobody else, and the other places open', () => {
    let act = landing
    for (let leg = 0; ; leg++) {
      const out = act.breach.actors.filter((a) => a.pack !== null && a.kind !== 'compy'), names = out.map((a) => nameOf(act, a))
      expect(names.every((n) => n !== undefined), `leg ${leg}: each is one of his`).toBe(true)
      expect(new Set(names).size, `leg ${leg}: and each is there once`).toBe(names.length)
      expect(act.level.packs.every((p) => p.species === 'compy' || (p.who!.length === p.count && p.count > 0))).toBe(true)
      if (leg === 0) expect(act.level.prowl!.open!.length).toBeGreaterThan(3)
      // A hatch that names who keeps it has it on the ground.
      for (const h of act.level.rooms?.flatMap((r) => r.hatches) ?? []) if (h.keeps?.pack != null) expect(act.level.packs.some((p) => p.id === h.keeps!.pack)).toBe(true)
      if (leg === 2) break
      act = onToLeg(isle, act, 1)
    }
  }, 300_000)

  it('has one he left behind go on to a place ahead of him, on its feet, wide of him, and take up the round there', () => {
    const { level, breach: b } = landing, gate = level.way!.town.gate.at
    // It is by him, and he is off from there to where the night goes: it stands as far behind him as it was left.
    const m = freeOnes(landing).find((x) => roundOf(level, x)!.habit === 'rounds')!, home = roundOf(level, m)!.home
    const you = level.prowl!.open!.map((r) => r.home).filter((p) => distance(p, home) > 130).sort((p, q) => distance(p, gate) - distance(q, gate)).at(-1)!
    const start: BreachAct = { ...landing, breach: { ...b, tick: tickOf(600), player: { ...b.player, at: { x: you.x, z: you.z }, feet: you.y, inside: null, underground: null }, actors: b.actors.map((a) => (a.pack === null ? { ...a, mode: 'dead' as const } : a)), headline: { ...b.headline, phase: 'away' } } }
    let sets: { readonly on: number; readonly tick: number; readonly from: Actor; readonly pack: number } | undefined, fastest = 0, arrived = false
    idle(start, 110, ({ breach: now }, { breach: was }) => {
      now.actors.forEach((a, k) => { if (a.pack !== null && a.mode === 'prowl' && was.prowl!.find((x) => x.pack === a.pack)?.visits !== undefined) fastest = Math.max(fastest, distance(a.at, was.actors[k]!.at)) })
      const went = now.prowl!.find((x) => x.on !== undefined)
      if (sets === undefined && went !== undefined) {
        const from = now.actors.find((a) => a.pack === went.pack)!
        expect(distance(from.at, now.player.at)).toBeGreaterThan(AGAIN.hears)
        sets = { on: went.on as number, tick: now.tick as number, from, pack: went.pack as number }
      }
      const it_ = sets === undefined ? undefined : now.prowl!.find((x) => (x.pack as number) === sets!.pack)!
      if (it_ === undefined || arrived || (it_.on as number) !== sets!.on) return
      const round = roundOf(level, it_)!, first = now.actors.find((a) => a.pack === it_.pack)!
      if (distance(round.places[0]!.at, first.at) < 2) {
        arrived = true
        // No sooner than it can be there.
        expect(((now.tick as number) - sets!.tick) / TICK_HZ).toBeGreaterThanOrEqual((distance(sets!.from.at, first.at) - 3) / PASSES.hurryPace)
      }
    })
    expect(sets, 'somebody sets off').toBeDefined()
    expect(arrived, 'and is there').toBe(true)
    expect(fastest, 'on its feet').toBeLessThan((PASSES.hurryPace * 1.5) / TICK_HZ)
  }, 300_000)
})

it('has none run over him in the tunnel that cannot have come there (R384): not one he had by him just now, far off', () => {
  const { level, breach: b } = landing, tick = tickOf(600 * TICK_HZ), far = level.prowl!.open!.map((r) => r.home).find((p) => freeOnes(landing).every((m) => distance(p, b.actors.find((a) => a.pack === m.pack)!.at) > 90))!
  const over = (about: number) => bringsNear(level, { ...b, tick, prowl: b.prowl!.map((m) => ({ ...m, about: tickOf(about) })) }, far, 40, 30)
  expect(over(tick as number)).toBeNull()
  const came = over(0)!, one = came.state.actors.find((a) => a.pack === came.pack)!
  expect(distance(one.at, far)).toBeLessThan(45)
}, 300_000)

describe('from one leg to the next', () => {
  /** The landing as he goes through its gate, `with` something done to it since the road was laid, and the road as he steps on to it. */
  function on(with_: (b: BreachState, packs: readonly number[]) => Partial<BreachState>): { readonly road: BreachAct; readonly left: BreachAct } {
    const { level, breach: b } = landing, gate = level.way!.town.gate.at, tick = tickOf(400 * TICK_HZ), packs = level.packs.filter((p) => p.species !== 'compy' && roundOf(level, p.id)?.pen === undefined).map((p) => p.id as number)
    // As the road was laid each of his was alive and well.
    const laid = layLeg(isle, legAfter(isle, { ...landing.journey!, done: ['landing'], hunters: hadAfter(landing.journey!.hunters!, level, b, 0) }, 'road'))
    const at = { ...b, tick, player: { ...b.player, at: gate, inside: null, underground: null } }, left: BreachAct = { ...landing, breach: { ...at, ...with_(at, packs) } }
    const journey = { ...left.journey!, done: ['landing' as const], hunters: hadAfter(left.journey!.hunters!, level, left.breach, 0), through: { to: 'road' as const, at: tick } }
    return { left, road: stepInto({ ...left, journey }, laid) }
  }
  const one = (act: BreachAct, name: string): Actor | undefined => act.breach.actors.find((a) => a.pack !== null && nameOf(act, a) === name)

  it('has nobody there who fell since that was laid, and whoever was hurt with its hurt and what it knows of him', () => {
    const names: string[] = []
    const { road, left } = on((b, packs) => ({
      actors: b.actors.map((a) => ((a.pack as number) === packs[0] ? { ...a, mode: 'dead' as const } : (a.pack as number) === packs[1] ? { ...a, grazed: { where: 'left' as const, at: tickOf(200), times: 1, drops: [a.at] } } : a)),
      prowl: b.prowl!.map((m) => ((m.pack as number) === packs[1] ? { ...m, his: { times: 2, hurt: true as const }, about: tickOf(100) } : m)),
    }))
    for (const a of left.breach.actors) if (a.mode === 'dead' || a.grazed !== undefined) names.push(nameOf(left, a)!)
    const [fell, hurt] = names.map((n) => one(road, n))
    expect(fell).toMatchObject({ mode: 'dead', at: NOWHERE, gone: {} })
    expect(hurt?.grazed).toMatchObject({ where: 'left', times: 1, drops: [] })
    expect(hurt?.grazed?.away).toBeUndefined()
    expect(road.breach.prowl!.find((m) => m.pack === hurt!.pack)!.his).toMatchObject({ times: 2, hurt: true })
    // And it is not counted twice as fallen, nor as one that was on this road.
    const after = hadAfter(road.journey!.hunters!, road.level, road.breach, 1), h = whoIs(road.level, fell!)!
    expect(after.fell.find((f) => f.area === h.area && f.home === h.home)!.n).toBe(1)
    expect(after.came.find((f) => f.area === h.area && f.home === h.home)!.leg).toBe(0)
  }, 300_000)

  it('has one that was after him at the gate come once it can be there, and never before his eyes', () => {
    const { road, left } = on((b, packs) => ({ prowl: b.prowl!.map((m) => ({ ...m, about: (m.pack as number) === packs[0] ? b.tick : tickOf(10) })), actors: b.actors.map((a) => ((a.pack as number) === packs[0] ? { ...a, at: { x: b.player.at.x + 6, z: b.player.at.z } } : a)) }))
    const { packs } = left.level, pack = packs.filter((p) => p.species !== 'compy' && roundOf(left.level, p.id)?.pen === undefined)[0]!, name = pack.who![0]!.name!, late = one(road, name)!
    const { places } = roundOf(road.level, late.pack)!, from = road.level.road!.ends[0]!.at, metres = Math.min(...places.map((p) => distance(p.at, from)))
    expect(late.gone!.until! / TICK_HZ).toBeGreaterThan((metres - 40) / PASSES.hurryPace)
    // Whoever he had not seen since the first minutes is there.
    expect(road.breach.actors.some((a) => a.pack !== null && a.gone === undefined && nameOf(road, a) !== name)).toBe(true)
    let came: { readonly tick: number; readonly metres: number } | undefined
    idle(road, late.gone!.until! / TICK_HZ + 12, (act) => { const a = one(act, name)!; if (came === undefined && a.gone === undefined) came = { tick: act.breach.tick as number, metres: distance(a.at, act.breach.player.at) } })
    expect(came!.tick).toBeGreaterThanOrEqual(late.gone!.until!)
    expect(came!.metres).toBeGreaterThan(AGAIN.comes - 1)
  }, 300_000)

  it('leaves a night begun before it as it was', () => {
    const { heads: _h, ...before } = landing.journey!.hunters!, { heads: _g, ...had } = (landing.journey!.leg as { had: typeof before & { heads: unknown } }).had, old = { ...landing.journey!, hunters: before, leg: { kind: 'area' as const, area: 'landing' as const, had } }
    const { level } = layLeg(isle, old)
    expect(level.prowl!.open).toBeUndefined()
    expect(level.packs.some((p) => p.who?.includes(null))).toBe(true)
  }, 300_000)
})
