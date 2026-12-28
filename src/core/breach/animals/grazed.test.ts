/**
 * R423, 2026-12-27. Two players of one night, neither knowing of the other: far-11 (184), "fired once as it passed to my right; the sights were NOT on it, only its tail there, yet it died. Not sure I believe
 * it"; far-10 (1823), "shot past the tail killed it". A round met whatever of an animal had been under the sight at any moment of the last quarter second, and all of it was one body: behind the tail of one that
 * runs by that was its breast. What is met decides, and it is what he last had under his sight.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { AMMO } from '../../data/breach.ts'
import { GRAZE } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { clear, lineReach, yourEye } from '../../ground/sight.ts'
import { HUNTER, netOf, walksStraight } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { drawnActor } from '../../view/firstPersonView.ts'
import { bodyOf, type Bar } from '../nightBody.ts'

const night = oneNight('exposed'), { level } = night

/** A place of this park with nothing in the way between him and where one runs by, no bush either (2026-12-28: behind one a pair that came at him stood about, the one that saw him not the one whose turn it was), that a raptor walks over to from there. */
const open = ((): Vec2 => {
  const net = netOf(level), gait = HUNTER('velociraptor'), stands = (p: Vec2) => ({ ...p, y: groundAt(level, p) })
  for (let x = 80; x < 900; x += 6) for (let z = 80; z < 900; z += 6) {
    const at = { x, z }, eye = { ...at, y: groundAt(level, at) + 1.4 }
    const before = [-3, -2, -1, 0, 1, 2, 3].map((dx) => ({ x: x + dx, z: z - 7 }))
    if (before.every((p) => clear(level, eye, { ...p, y: groundAt(level, p) + 0.6 }) && lineReach(level, eye, { x: (p.x - x) / distance(p, at), z: (p.z - z) / distance(p, at) }, 0, 10) >= 10 && Math.abs(groundAt(level, p) - eye.y + 1.4) < 0.1 && walksStraight(net, gait, stands(p), stands(at)))) return at
  }
  throw new Error('no open place')
})()

const TICK = 9000, PACE = 7, ground = groundAt(level, open), pack = level.packs.find((p) => p.species === 'velociraptor')!.id
/** Its other, and what else there is, a good way off. */
const mate: Actor = { id: 1, kind: 'velociraptor', at: { x: open.x + 9, z: open.z - 9 }, facing: 0, mode: 'prowl', timer: 0, rounds: 1, pack, pen: null, cause: null, prowl: { does: 'goes', since: TICK - 90 } } as unknown as Actor
/** A raptor that runs by from his left to his right, seven metres before him, where it is `ago` ticks before he fires. */
const runs = (ago: number): Actor => ({ ...mate, id: 0, at: { x: open.x - (ago / TICK_HZ) * PACE, z: open.z - 7 }, feet: ground, facing: -Math.PI / 2, prowl: { does: 'runs', since: TICK - 90 } }) as Actor

function at(yaw: number, pitch: number, two = false): BreachAct {
  const { breach: b } = night, others = two ? [mate] : []
  return {
    ...night,
    breach: {
      ...b, phase: 'crossing', opening: null, armed: true, rounds: 6, tick: TICK, withYou: [], actors: [runs(0), ...others], shotTrail: Array.from({ length: Math.round(AMMO.trailSeconds * TICK_HZ) }, (_, k) => [runs(k + 1), ...others]),
      attention: [0, 1].slice(0, 1 + others.length).map(() => ({ state: 'ignoring', seconds: 0, by: null, noticed: 0.001 })), prowl: [{ pack, knows: 'searching', since: TICK - 100, sure: 0, along: 0, sensed: { ...open, y: ground } }],
      player: { ...b.player, at: open, feet: ground, yaw, pitch, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0, sprintLeft: 6 },
      mapNight: { ...b.mapNight!, gun: 'pistol' }, hands: { ...b.hands!, raised: 1, steady: 1, hammer: 1, kick: { yaw: 0, pitch: 0 }, stir: 0, open: 0 },
    } as unknown as BreachState,
  }
}

/** Where he looks to have the middle of a length of it under the sight. */
function onIt(pick: (bars: readonly Bar[]) => Bar, past = 0): readonly [number, number] {
  const act = at(0, 0), eye = yourEye(level, act.breach.player), body = bodyOf(drawnActor(level, act.breach, act.breach.actors[0]!), eye), bar = pick(body.bars)
  const [x, y, z] = [0, 1, 2].map((i) => ((bar.a[i]! + bar.b[i]!) / 2) * body.scale) as [number, number, number], z_ = z - past
  const p = { x: body.at.x + x * Math.cos(body.yaw) + z_ * Math.sin(body.yaw), y: body.at.y + y, z: body.at.z - x * Math.sin(body.yaw) + z_ * Math.cos(body.yaw) }
  return [Math.atan2(-(p.x - eye.x), -(p.z - eye.z)), Math.atan2(p.y - eye.y, Math.hypot(p.x - eye.x, p.z - eye.z))]
}
const TAIL = (bars: readonly Bar[]): Bar => bars.filter((b) => b.part === 'tail')[1]!, TIP = (bars: readonly Bar[]): Bar => bars.find((b) => b.part === 'tail')!
const TRUNK = (bars: readonly Bar[]): Bar => bars.reduce((a, b) => (b.ra + b.rb > a.ra + a.rb ? b : a))
const SHINS = (bars: readonly Bar[]): readonly Bar[] => bars.filter((b) => b.part === 'left' || b.part === 'right')
const TOES = (bars: readonly Bar[]): Bar => SHINS(bars).reduce((a, b) => (b.a[1] + b.b[1] < a.a[1] + a.b[1] ? b : a))
/** Under the knee of the leg that is under its hips, where the thighs of its swing are behind it: three bars a leg at each of five places of that, the third of them the middle (on the page, 2026-12-27). */
const SHIN = (bars: readonly Bar[]): Bar => SHINS(bars)[6]!

function fires(act: BreachAct): { readonly act: BreachAct; readonly shot: Extract<GameEvent, { kind: 'shot' }>; readonly events: readonly GameEvent[] } {
  const r = advanceBreach(act, { ...IDLE_INPUT, fire: true, aim: true } as never)
  if (!r.ok) throw new Error('refused')
  const shot = r.events.find((e) => e.kind === 'shot')
  if (shot?.kind !== 'shot') throw new Error('no round was fired')
  return { act: r.state as BreachAct, shot, events: r.events }
}
/** `seconds` on, he standing where he is; `each` after every tick. */
function on(from: BreachAct, seconds: number, each: (act: BreachAct) => void = () => {}): BreachAct {
  let act = from
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, aim: true } as never)
    if (!r.ok || r.state.act !== 'breach') throw new Error('over')
    each((act = r.state))
  }
  return act
}

describe('what a round meets of one that runs by', () => {
  it('its trunk: it falls', () => {
    const { act, shot } = fires(at(...onIt(TRUNK)))
    expect([shot.hit, shot.part, act.breach.actors[0]!.mode]).toEqual([0, undefined, 'dead'])
  })
  it('its tail, where its breast was a moment ago: it lives', () => {
    const { act, shot } = fires(at(...onIt(TAIL)))
    expect([shot.hit, shot.part]).toEqual([0, 'tail'])
    expect(act.breach.actors[0]!.mode).not.toBe('dead')
  })
  it('the air a hand behind the end of its tail: no more than that', () => {
    const { act, shot } = fires(at(...onIt(TIP, 0.5)))
    expect(shot.part ?? null).toBe(shot.hit === null ? null : 'tail')
    expect(act.breach.actors[0]!.mode).not.toBe('dead')
  })
  it.each([['its toes', TOES], ['its shin, under the knee', SHIN]] as const)('a foot, at %s: it lives', (_where, pick) => {
    const { act, shot } = fires(at(...onIt(pick)))
    expect(shot.hit).toBe(0)
    expect(shot.part).toMatch(/left|right/)
    expect(act.breach.actors[0]!.mode).not.toBe('dead')
  })
})

describe('one with a round in its tail', () => {
  it('screams, has its head round at him at once, does not bite, and is gone, bleeding as it goes; its other stays, and is warned', () => {
    const { act, events } = fires(at(...onIt(TAIL), true)), you = act.breach.player.at
    expect(events.some((e) => e.kind === 'grazed' && e.actor === 0)).toBe(true)
    expect(act.breach.prowl![0]!.knows).toBe('shy')
    let nearest = Infinity, faced = false
    const later = on(act, 14, ({ breach: b }) => {
      const a = b.actors[0]!, to = Math.atan2(-(you.x - a.at.x), -(you.z - a.at.z)), off = Math.abs(Math.atan2(Math.sin(to - a.facing), Math.cos(to - a.facing)))
      if (a.prowl?.does === 'screams' && off < 0.2) { faced = true; nearest = Math.min(nearest, distance(a.at, you)) }
      expect(b.hurt).toBeUndefined()
    })
    expect(faced).toBe(true)
    expect(nearest).toBeLessThan(4)
    const a = later.breach.actors[0]!
    expect(a.pack).toBeNull()
    expect(distance(a.at, you)).toBeGreaterThan(20)
    expect(a.grazed!.drops.length).toBeGreaterThan(8)
    expect(later.breach.actors[1]!.pack).toBe(pack)
  })

  it.each([[true, 1], [false, 0]] as const)('back with the other it leaves the first spring to that, though he has it before his eyes (a round in it: %s)', (hurt, first) => {
    // The one with id 0 stands in the middle of his look, the other to the side of it.
    const stage = at(0, 0, true), b = stage.breach, comes = (a: Actor, x: number): Actor => { const { prowl: _p, ...rest } = a; return { ...rest, at: { x: open.x + x, z: open.z - 7 }, feet: ground, facing: Math.PI, mode: 'stalk' } }
    const [one, other] = [comes(b.actors[0]!, 0), comes(b.actors[1]!, 3)]
    const actors = [hurt ? { ...one, grazed: { where: 'tail' as const, at: b.tick, times: 1, drops: [] } } : one, other]
    const prowl = b.prowl!.map((m) => ({ ...m, knows: 'coming' as const, since: (TICK - 90) as typeof b.tick, hadYou: b.tick, sure: 1 }))
    let springs: number | undefined
    on({ ...stage, breach: { ...b, actors, prowl, shotTrail: [], attention: actors.map(() => ({ state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 })) } }, 8, ({ breach }) => { springs ??= breach.actors.find((a) => a.mode === 'crouch' || a.mode === 'leap')?.id })
    expect(springs).toBe(first)
  })

  it('is one of its pair again after some minutes', () => {
    const act = on(fires(at(...onIt(TAIL), true)).act, 14), b = act.breach, far = { ...act, breach: { ...b, player: { ...b.player, at: { x: open.x, z: open.z + 60 }, feet: groundAt(level, { x: open.x, z: open.z + 60 }) } } }
    const a = far.breach.actors[0]!, soon = { ...far, breach: { ...far.breach, actors: far.breach.actors.map((x) => (x.id === 0 ? { ...a, grazed: { ...a.grazed!, away: { ...a.grazed!.away!, back: (far.breach.tick + TICK_HZ) as typeof b.tick } } } : x)) } }
    expect(((a.grazed!.away!.back as number) - TICK) / TICK_HZ).toBeGreaterThanOrEqual(GRAZE.back.seconds[0] - 1)
    let back = false
    on(soon, 40, ({ breach }) => { const x = breach.actors[0]!; if (x.pack === pack && x.grazed!.away === undefined) back = true })
    expect(back).toBe(true)
  })
})
