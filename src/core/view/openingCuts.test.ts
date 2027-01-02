/**
 * What stands in one picture of the opening stands in the next (446, far-10, 2026-12-27, who cuts films: "THE CUT CHEATED: the lamp and the raptor the triceratops killed under it are not outside the
 * booth when I step out"), his hand at the door is alive and says whose it is to shut (445), and one key works things from the first second (461). Since R446 what he sees out there is a man eaten
 * under that lamp (core/breach/outThere.ts), and what tore the shutters comes down the tunnel after him only where it fits.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { biteStage } from '../breach/biteStage.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { openingPoint, planPoint } from '../breach/opening.ts'
import { openingGround } from '../breach/outPlace.ts'
import { inTheLight } from '../breach/wayLamps.ts'
import { BITE_STAGE, DOOR_WHEEL } from '../data/look.ts'
import { DOOR_TRIES } from '../data/opening.ts'
import { SHUTTERS } from '../data/openingNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark, type ReferenceParkName } from '../testing/referenceParks.ts'
import { breachScenery, breachView } from './firstPersonView.ts'
import { doorTry, doorWheel, SET } from './opening.ts'

const cutOf = (name: ReferenceParkName): BreachAct => { const { park, seed } = referencePark(name); return withOneNight(nightOf(park, seed as Seed).act as BreachAct) }
const cut = cutOf('compact'), { level } = cut
/** The same night, with one at the shutters that is no wider than the tunnel. */
const slim: BreachAct = { ...cut, level: { ...level, opening: { ...level.opening, pair: { ...level.opening.pair, large: 'dilophosaurus' } } } }
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const has = (v: FirstPersonView, key: string): EntityView | undefined => v.entities.find((e) => e.key === key)

/** He sits for `sits` seconds and runs for the door, and there does as `atDoor` says; a frame is looked at every `every` ticks. */
function play(atDoor: (act: BreachAct) => FirstPersonInput, look: (act: BreachAct, v: FirstPersonView) => void = () => {}, { every = 2, from = cut, sits = 4.8 }: { readonly every?: number; readonly from?: BreachAct; readonly sits?: number } = {}): BreachAct {
  let act = from
  for (let i = 0; i < 130 * TICK_HZ && act.breach.opening !== null; i++) {
    const o = act.breach.opening, here = planPoint(level, act.breach.player.at)
    const runs = { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: yawTo(act.breach.player.at, here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door) - act.breach.player.yaw }
    act = stepNight(act, o.beat === 'door' ? atDoor(act) : o.sinceCut < sits || o.beat === 'outside' || o.beat === 'map' ? IDLE_INPUT : runs).act
    if (i % every === 0) look(act, breachView(act, []))
  }
  return act
}
const holds: FirstPersonInput = { ...IDLE_INPUT, use: true }

describe('446: what he saw from the door is there when he steps out', () => {
  let post: EntityView | undefined, lamp: EntityView | undefined
  const after = play(() => holds, (_a, v) => { post = has(v, 'opening:post') ?? post; lamp = has(v, 'opening:lamp') ?? lamp }), out = level.opening.out!, v = breachView(after, [])
  test('the lamp over it, and the dead man\'s own, where the picture had them', () => {
    expect(after.breach.opening).toBeNull()
    const [over, his] = [has(v, 'opening:post')!, has(v, 'opening:lamp')!]
    expect([over.at.x, over.at.z, over.facing, over.clip]).toEqual([post!.at.x, post!.at.z, post!.facing, 'on'])
    expect(distance(his.at, lamp!.at)).toBeLessThan(0.05)
    expect(distance(his.at, out.mark)).toBeLessThan(2.5)
  })
  test('for as long as he is on that ground, whoever walks off and comes back', () => {
    const far = { ...after, breach: { ...after.breach, player: { ...after.breach.player, at: openingPoint(level, { u: 0, v: -70 }) } } }
    expect(has(breachView(far, []), 'opening:post')).toBeDefined()
    const later = { ...after, breach: { ...after.breach, tick: (after.breach.tick + 600 * TICK_HZ) as typeof after.breach.tick } }
    expect(has(breachView(later, []), 'opening:lamp')).toBeDefined()
  })
  test('it is a lamp as any: it lights whoever stands under it, and nobody goes through its post', () => {
    expect(level.land!.lamps.filter((l) => l.bite === true).map((l) => l.at)).toEqual([out.lamp.at])
    expect(inTheLight(level, cut.park, after.breach, { ...out.mark, y: groundAt(level, out.mark) + 1.6 }, after.breach.tick)).toBe(true)
    expect(level.geometry.colliders.some((c) => c.blocksMove && c.shape.kind === 'circle' && distance(c.shape.center, out.lamp.at) < 1e-6)).toBe(true)
  })
  // On 8 islands of 24 a thicket, a stack of crates or a rock stood within a metre and a half of the old scene's mark, and on one a ditch two metres deep ran under it.
  test.each(['compact', 'sprawling', 'exposed'] as const)('and nothing stands or is dug where it is played, nor on the way he sees it over: %s', (name) => {
    const on = name === 'compact' ? level : cutOf(name).level, { mark, stands } = on.opening.out!
    for (const s of on.land!.stands) if (s.kind !== 'mark') for (const g of openingGround(on)) expect(distance(s.at, g.at), s.id).toBeGreaterThan(g.radius * 0.6)
    for (const k of [-0.6, 0, 0.5, 1]) expect(Math.abs(groundAt(on, { x: mark.x + (stands.x - mark.x) * k, z: mark.z + (stands.z - mark.z) * k })), `${name} ${k}`).toBeLessThan(0.5)
  })
})

describe('446: the door shut on it', () => {
  test('one that fits the tunnel is seen coming in the little window, and at it, till his look has gone round', () => {
    const at: number[] = []
    let shut = 0
    play(() => holds, (a, v) => { const o = a.breach.opening; if (o === null) return; shut = Math.max(shut, o.deaths); const r = has(v, 'opening:raptor'); if (o.beat === 'outside' && o.raptor !== null) at.push(r === undefined ? NaN : planPoint(level, r.at).v) }, { every: 1, from: slim, sits: 32 })
    expect(shut).toBe(0)
    expect(at.length).toBeGreaterThan(60)
    // Never gone, never through the leaf, and never from one end of the tunnel to the other between two pictures.
    for (const [i, v] of at.entries()) { expect(v).toBeGreaterThan(0.8); if (i > 0) expect(Math.abs(v - at[i - 1]!), `${i}`).toBeLessThan(0.6) }
    expect(at.at(-1)).toBeLessThan(3)
  })
  test('and the eye does not jump from where he pushed it', () => {
    let was: FirstPersonView['camera']['at'] | null = null
    play(() => holds, (a, v) => { const o = a.breach.opening; if (o?.beat === 'door' && o.beatSeconds > 1 || o?.beat === 'outside') { if (was !== null) expect(Math.hypot(v.camera.at.x - was.x, v.camera.at.z - was.z)).toBeLessThan(0.12); was = v.camera.at } }, { every: 1 })
    expect(was).not.toBeNull()
  })
})

describe('445, 461: at the open door', () => {
  test('his own hand grips the wheel, pulls, slides off and tries again; the leaf comes a little and falls back; the key is named; and in the end his own arm has it shut', () => {
    const seen: { grip: number; slip: number; leaf: number; asks: boolean }[] = []
    let act = cut, waits = 0
    for (let i = 0; i < 40 * TICK_HZ && act.breach.opening?.beat !== 'outside'; i++) {
      const o = act.breach.opening!
      act = stepNight(act, o.beat === 'door' || i < 4.8 * TICK_HZ ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: yawTo(act.breach.player.at, level.opening.door) - act.breach.player.yaw }).act
      const now = act.breach.opening!
      if (now.beat === 'door' && now.doorShut === 0) waits++
      const v = breachView(act, []), t = now.beat === 'door' && now.doorShut === 0 ? doorTry(now) : null
      if (t !== null && t.nth >= 0) seen.push({ grip: v.hands!.reach?.tries?.grip ?? 0, slip: v.hands!.reach?.tries?.slip ?? 0, leaf: has(v, 'opening:door')!.clipTime, asks: v.opening?.asks === true })
    }
    expect(Math.max(...seen.map((s) => s.grip))).toBeGreaterThan(0.95)
    expect(Math.max(...seen.map((s) => s.slip))).toBeGreaterThan(0.9)
    expect(Math.max(...seen.map((s) => s.leaf))).toBeCloseTo(DOOR_TRIES.leaf, 2)
    expect(seen[0]!.asks).toBe(false)
    expect(seen.filter((s) => s.asks).length).toBeGreaterThan(seen.length / 3)
    expect(waits / TICK_HZ).toBeCloseTo(SHUTTERS.ownArmAfter, 1)
    expect(act.breach.opening!.doorShut).toBe(1)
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
  test('with one that fits the tunnel behind him and the door pushed and let go, its jaws are in the gap: he is hurt, and slams it', () => {
    const after = play((a) => (a.breach.opening!.beatSeconds < 0.2 ? holds : IDLE_INPUT), () => {}, { from: slim, sits: 32 })
    expect(after.breach.opening).toBeNull()
    expect(after.breach.dead).toEqual([])
    expect(after.breach.hurt !== undefined || after.breach.hurtTold !== undefined).toBe(true)
  })
})

test('the wheel is on the open leaf beside the doorway, and shut, in its frame', () => {
  const on = (shut: number): { readonly u: number; readonly v: number } => planPoint(level, doorWheel(level, shut))
  expect(on(0).u).toBeGreaterThan(1.2)
  expect(on(0).v).toBeLessThan(-0.5)
  expect(on(1).u).toBeCloseTo(DOOR_WHEEL.hinge.x + DOOR_WHEEL.onLeaf.x)
  expect(on(1).v).toBeCloseTo(-(DOOR_WHEEL.hinge.z + DOOR_WHEEL.onLeaf.z))
})

// R160, stranger W: a guard lay before them whose face no row had ever held.
test('from the cut to the way on, every man of his who is drawn dead is one the row holds', () => {
  const unheld: string[] = []
  play(() => holds, (_a, v) => {
    const row = new Set(v.hud.detail.map((d) => `member:${d.member}`))
    for (const e of v.entities) if (e.key.startsWith('member:') && e.clip === 'death' && !row.has(e.key)) unheld.push(e.key)
  })
  expect(unheld).toEqual([])
})

test('nothing of the park stands inside the dome or the tunnel', () => {
  const inside = breachScenery(level, cut.park).entities.filter((e) => {
    if (e.key.startsWith('opening:') || assetSpec(e.asset).size[1] * e.scale <= 0.1) return false
    const p = planPoint(level, e.at)
    return (Math.abs(p.u) < 1.2 && p.v > 0 && p.v < 24) || p.u ** 2 + (p.v - SET.domeCentre) ** 2 < 64
  })
  expect(inside.map((e) => e.key)).toEqual([])
})

test('the mark of a night from before is as far from him as the kit draws it', () => {
  expect(distance(biteStage(level).mark, openingPoint(level, { u: 0, v: -2 }))).toBeCloseTo(BITE_STAGE.markMetres, 6)
})
