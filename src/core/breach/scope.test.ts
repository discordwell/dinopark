/** R439, 651 (playtest day-6: "A telescope on three legs turning to and fro by itself in the rain: somebody was going to look at stars. Tried E: nothing"): his eye goes to it. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { SCOPE } from '../data/scope.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { atScope } from './scope.ts'
import { usableOf } from './usable.ts'

const road = (bad: number): BreachAct => roadNight({ seed: 17, zones: ZONES, from: 'landing', to: [AT.hatchery, AT.stables, AT.high], late: 0, bad: [bad, bad, bad], hunters: ['velociraptor'], wild: 'triceratops', stray: null } as never, oneNight('compact'))
const burning = road(2), quiet = road(0)
/** He before the telescope that stands where the first of the stills lies, with his face to it, and nobody of those that hunt but these. */
function before(act: BreachAct, hunters: readonly Partial<Actor>[] = [], more: Partial<BreachState> = {}): BreachAct {
  const i = act.level.finds!.findIndex((f) => f.kind !== 'brood'), f = act.level.finds![i]!, level = { ...act.level, finds: act.level.finds!.map((x, k) => (k === i ? { ...f, kind: 'telescope' as const } : x)) }, b = act.breach
  const you: Vec2 = { x: f.at.x + 1.2 * Math.sin(f.facing), z: f.at.z + 1.2 * Math.cos(f.facing) }
  let n = 0
  const actors = b.actors.map((a) => { const h = a.kind === 'velociraptor' ? hunters[n++] : undefined; return h === undefined ? { ...a, mode: 'dead' as const } : { ...a, mode: 'wander' as const, pack: null, ...h } })
  return { ...act, level, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors, player: { ...b.player, at: you, yaw: Math.atan2(you.x - f.at.x, you.z - f.at.z), pitch: 0, stance: 'walk', underground: null, inside: null }, ...more } as BreachState }
}
const goes = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): BreachAct => { let a = act; for (let t = 0; t < seconds * TICK_HZ; t++) a = stepNight(a, { ...IDLE_INPUT, ...input }).act; return a }
const looks = (act: BreachAct): BreachAct => goes(goes(act, 0.2, { use: true }), 0.1)
const eyeOf = (act: BreachAct): { x: number; y: number; z: number } => looks(act).breach.scope!.eye
/** A place in plain sight from the telescope, about so far off, clear of him. */
function open(act: BreachAct, far: number): Vec2 {
  const eye = eyeOf(act)
  for (let k = 0; k < 720; k++) { const a = (k % 90) * 0.07, d = far + Math.floor(k / 90) * 2, p = { x: eye.x + d * Math.sin(a), z: eye.z + d * Math.cos(a) }; if (clear(act.level, eye, { ...p, y: groundAt(act.level, p) + SCOPE.hunter.over })) return p }
  throw new Error('nothing lies open')
}

describe('a telescope by a road', () => {
  it('takes his eye at a press of E, and shows him the fire over an area, with none of his own hands before it', () => {
    const act = before(burning)
    expect(usableOf(act.level, act.breach)?.kind).toBe('scope')
    const at = looks(act), view = breachView(at, [])
    expect(atScope(at.breach)).toBe(true)
    expect(view.scope?.shows).toBe('fire')
    expect(view.entities.some((e) => e.key.startsWith('held:'))).toBe(false)
    // Where no area burns it is the cloud.
    expect(breachView(looks(before(quiet)), []).scope?.shows).toBe('cloud')
  })

  it('lets him go as he likes: by a step, by E again, by his gun, and that press does nothing else', () => {
    const at = goes(looks(before(burning)), 3)
    expect(atScope(at.breach)).toBe(true)
    // The mouse turns him nowhere while his eye is there.
    expect(goes(at, 0.5, { yawDelta: 0.1 }).breach.player.yaw).toBe(at.breach.player.yaw)
    expect(atScope(goes(at, 0.1, { moveX: 1 }).breach)).toBe(false)
    const again = goes(at, 0.5, { use: true })
    expect(atScope(again.breach)).toBe(false)
    const shot = goes(at, 1 / TICK_HZ, { fire: true })
    expect([atScope(shot.breach), shot.breach.rounds]).toEqual([false, at.breach.rounds])
    // And he may look again.
    expect(atScope(looks(goes(again, 0.2)).breach)).toBe(true)
  })

  it('has the moon in it while she is out', () => {
    const { player } = burning.breach, act = before(burning, [], { tick: (20 * TICK_HZ) as Tick, moon: { from: 10 * TICK_HZ, at: player.at, yaw: 0.7 } }), { scope } = breachView(looks(act), [])
    expect(scope?.shows).toBe('moon')
    expect(scope!.yaw).toBe(0.7)
    expect(Math.sin(scope!.pitch)).toBeCloseTo(0.31, 2)
  })

  it('shows one that hunts in plain sight, which lifts its head and turns to him, and the fire the next time', () => {
    const p = open(before(burning), 50), act = looks(before(burning, [{ at: p }])), { actor: id, facing } = act.breach.scope!.hunter!, key = `actor:${id}`, eye = act.breach.scope!.eye
    const still = (a: BreachAct): BreachAct => ({ ...a, breach: { ...a.breach, actors: a.breach.actors.map((x) => (x.id === id ? { ...x, at: p } : x)) } })
    const first = breachView(still(act), []), seen = first.entities.find((e) => e.key === key)!
    expect(first.scope?.shows).toBe('hunter')
    expect([seen.clip, seen.facing]).toEqual(['sniff', facing])
    // From near it, on the way between.
    expect(distance(first.scope!.at, p)).toBeCloseTo(SCOPE.hunter.before, 0)
    const later = breachView(still(goes(act, SCOPE.hunter.lifts + SCOPE.hunter.turns + 0.4)), []).entities.find((e) => e.key === key)!
    expect(later.clip).toBe('listen')
    expect(Math.cos(later.facing - Math.atan2(eye.x - p.x, eye.z - p.z))).toBeGreaterThan(0.999)
    // Where it comes for him its head is up at once, and then the place is empty, wherever it is by now.
    const coming = (a: BreachAct, comes: number): BreachAct => ({ ...a, breach: { ...a.breach, scope: { ...a.breach.scope!, hunter: { ...a.breach.scope!.hunter!, comes: comes as Tick } } } }), { tick } = act.breach
    expect(breachView(coming(still(act), tick), []).entities.find((e) => e.key === key)?.clip).toBe('listen')
    const on = goes(act, SCOPE.hunter.stays + 0.3)
    expect(breachView(coming(still(on), tick), []).entities.some((e) => e.key === key)).toBe(false)
    const stalks = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((x) => (x.id === id ? { ...x, mode: 'stalk' as const } : x)) } }
    expect(goes(stalks, 0.1).breach.scope!.hunter!.comes).toBeDefined()
    const next = looks(goes(still(goes(act, 0.2, { use: true })), 0.2))
    expect(breachView(next, []).scope?.shows).toBe('fire')
  })

  it('shows none that is behind something, too near, or after him', () => {
    const act = before(burning), p = open(act, 50), near = open(act, 8)
    for (const h of [{ at: near }, { at: p, mode: 'stalk' as const }, { at: p, mode: 'dead' as const }]) expect(looks(before(burning, [h])).breach.scope!.hunter, JSON.stringify(h)).toBeUndefined()
  })
})
