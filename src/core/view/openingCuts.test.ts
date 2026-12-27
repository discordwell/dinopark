/**
 * What stands in one picture of the opening stands in the next (446, far-10, 2026-12-27, who cuts films: "THE CUT CHEATED: the lamp and the raptor the triceratops killed under it are not outside the
 * booth when I step out"), his hand at the door is alive and says whose it is to shut (445), and one key works things from the first second (461).
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { biteGround, biteStage } from '../breach/biteStage.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { openingPoint, planPoint } from '../breach/opening.ts'
import { inTheLight } from '../breach/wayLamps.ts'
import { BITE_STAGE } from '../data/look.ts'
import { DOOR_TRIES } from '../data/opening.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark, type ReferenceParkName } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { doorTry } from './opening.ts'

const cutOf = (name: ReferenceParkName): BreachAct => { const { park, seed } = referencePark(name); return withOneNight(nightOf(park, seed as Seed).act as BreachAct) }
const cut = cutOf('compact'), { level } = cut
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const has = (v: FirstPersonView, key: string): EntityView | undefined => v.entities.find((e) => e.key === key)

/** He runs for the door with it behind him, and there does as `atDoor` says; a frame is looked at every `every` ticks. */
function play(atDoor: (act: BreachAct) => FirstPersonInput, look: (act: BreachAct, v: FirstPersonView) => void = () => {}, every = 2): BreachAct {
  let act = cut
  for (let i = 0; i < 90 * TICK_HZ && act.breach.opening !== null; i++) {
    const o = act.breach.opening, here = planPoint(level, act.breach.player.at)
    const runs = { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: yawTo(act.breach.player.at, here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door) - act.breach.player.yaw }
    act = stepNight(act, o.beat === 'door' ? atDoor(act) : i < 4.8 * TICK_HZ || o.beat === 'outside' || o.beat === 'map' ? IDLE_INPUT : runs).act
    if (i % every === 0) look(act, breachView(act, []))
  }
  return act
}
const holds: FirstPersonInput = { ...IDLE_INPUT, use: true }

describe('446: what he saw from the door is there when he steps out', () => {
  let post: EntityView | undefined, small: EntityView | undefined
  const after = play(() => holds, (_a, v) => { post = has(v, 'opening:post') ?? post; small = has(v, 'opening:small') ?? small }), stage = biteStage(level), v = breachView(after, [])
  test('the lamp and the dead one under it, where the picture had them', () => {
    expect(after.breach.opening).toBeNull()
    const [lamp, dead] = [has(v, 'opening:post')!, has(v, 'opening:small')!]
    expect([lamp.at.x, lamp.at.z, lamp.facing, lamp.clip]).toEqual([post!.at.x, post!.at.z, post!.facing, 'on'])
    expect(dead.asset).toBe(small!.asset)
    expect(dead.clip).toBe('death')
    // The kit lets it fall by the mark (BITE_STAGE.falls), which the rules' own entity stands on.
    expect(distance(dead.at, stage.mark)).toBeLessThan(1)
    expect(distance(after.breach.player.at, dead.at)).toBeLessThan(13)
    // And the prints of both.
    expect(v.entities.filter((e) => e.key.startsWith('opening:print:')).length).toBeGreaterThan(6)
  })
  test('for as long as he is on that ground, whoever walks off and comes back', () => {
    const far = { ...after, breach: { ...after.breach, player: { ...after.breach.player, at: openingPoint(level, { u: 0, v: -70 }) } } }
    expect(has(breachView(far, []), 'opening:post')).toBeDefined()
    const later = { ...after, breach: { ...after.breach, tick: (after.breach.tick + 600 * TICK_HZ) as typeof after.breach.tick } }
    expect(has(breachView(later, []), 'opening:small')).toBeDefined()
  })
  test('it is a lamp as any: it lights whoever stands under it, and nobody goes through its post', () => {
    expect(level.land!.lamps.filter((l) => l.bite === true).map((l) => l.at)).toEqual([stage.post.at])
    expect(inTheLight(level, cut.park, after.breach, { ...stage.mark, y: groundAt(level, stage.mark) + 1.6 }, after.breach.tick)).toBe(true)
    expect(level.geometry.colliders.some((c) => c.blocksMove && c.shape.kind === 'circle' && distance(c.shape.center, stage.post.at) < 1e-6)).toBe(true)
  })
  // On 8 islands of 24 a thicket, a stack of crates or a rock stood within a metre and a half of the mark, and on one a ditch two metres deep ran under it.
  test.each(['compact', 'sprawling', 'exposed'] as const)('and nothing stands or is dug where the two meet: %s', (name) => {
    const on = name === 'compact' ? level : cutOf(name).level
    for (const s of on.land!.stands) if (s.kind !== 'mark') for (const g of biteGround(on)) expect(distance(s.at, g.at), s.id).toBeGreaterThan(4.5)
    const { mark, right } = biteStage(on)
    for (const across of [-4, -2, 0, 2, 4, 6, 8]) expect(Math.abs(groundAt(on, { x: mark.x + right.x * across, z: mark.z + right.z * across })), `${name} ${across}`).toBeLessThan(0.5)
  })
})

describe('446: the door shut on it', () => {
  test('it is seen coming in the little window, and at it, till his look has gone round', () => {
    const at: number[] = []
    play(() => holds, (a, v) => { const o = a.breach.opening, r = v.entities.find((e) => e.key === 'opening:raptor' || e.key === 'opening:mate'); if (o?.beat === 'outside' && o.raptor !== null) at.push(r === undefined ? NaN : planPoint(level, r.at).v) }, 1)
    expect(at.length).toBeGreaterThan(100)
    // Never gone, never through the leaf, and never from one end of the tunnel to the other between two pictures.
    for (const [i, v] of at.entries()) { expect(v).toBeGreaterThan(0.8); if (i > 0) expect(Math.abs(v - at[i - 1]!), `${i}`).toBeLessThan(0.6) }
    expect(at.at(-1)).toBeLessThan(3)
  })
  test('and the eye does not jump from where he pushed it', () => {
    let was: FirstPersonView['camera']['at'] | null = null
    play(() => holds, (a, v) => { const o = a.breach.opening; if (o?.beat === 'door' && o.beatSeconds > 1 || o?.beat === 'outside') { if (was !== null) expect(Math.hypot(v.camera.at.x - was.x, v.camera.at.z - was.z)).toBeLessThan(0.12); was = v.camera.at } }, 1)
    expect(was).not.toBeNull()
  })
})

describe('445, 461: at the open door', () => {
  test('his own hand grips the wheel, pulls, slides off and tries again; the leaf comes a little and falls back; and the key is named', () => {
    const seen: { grip: number; slip: number; leaf: number; asks: boolean }[] = []
    let act = cut
    for (let i = 0; i < 40 * TICK_HZ && (act.breach.opening?.beat !== 'door' || act.breach.opening.fallen === undefined); i++) {
      const o = act.breach.opening!
      act = stepNight(act, o.beat === 'door' || i < 4.8 * TICK_HZ ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: yawTo(act.breach.player.at, level.opening.door) - act.breach.player.yaw }).act
      const v = breachView(act, []), t = act.breach.opening === null ? null : doorTry(act.breach.opening)
      if (t !== null && t.nth >= 0) seen.push({ grip: v.hands!.reach?.tries?.grip ?? 0, slip: v.hands!.reach?.tries?.slip ?? 0, leaf: has(v, 'opening:door')!.clipTime, asks: v.opening?.asks === true })
    }
    expect(Math.max(...seen.map((s) => s.grip))).toBeGreaterThan(0.95)
    expect(Math.max(...seen.map((s) => s.slip))).toBeGreaterThan(0.9)
    expect(Math.max(...seen.map((s) => s.leaf))).toBeCloseTo(DOOR_TRIES.leaf, 2)
    expect(Math.min(...seen.map((s) => s.grip))).toBeLessThan(0.05)
    expect(seen[0]!.asks).toBe(false)
    expect(seen.filter((s) => s.asks).length).toBeGreaterThan(seen.length / 2)
    expect(act.breach.opening!.doorShut).toBe(0)
  })
  test('E held names nothing and shuts it; a click there shuts it as well', () => {
    let asked = false
    play(() => holds, (_a, v) => { asked ||= v.opening?.asks === true })
    expect(asked).toBe(false)
    let clicks = 0
    const after = play((a) => ({ ...IDLE_INPUT, fire: a.breach.opening!.beatSeconds > 0.8 && clicks++ === 0 }))
    expect(clicks).toBeGreaterThan(1)
    expect(after.breach.dead).toEqual([])
    expect(after.breach.hurt).toBeUndefined()
  })
})

test('the mark is as far from him as the kit draws it', () => {
  expect(distance(biteStage(level).mark, openingPoint(level, { u: 0, v: -2 }))).toBeCloseTo(BITE_STAGE.markMetres, 6)
})
