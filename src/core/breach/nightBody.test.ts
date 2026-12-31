/**
 * 2026-12-24. Playtest far-2, 272 to 280: a dilophosaurus came low along his track, 0.65 m lower than he, and stood; he, crouched, had its throat and its chest
 * under the middle of the picture and fired three times. The rules' body stood upright in the air over the drawn one, and all three lines passed under it: from the
 * eye he would have missed as he did from the hip. And two-4, 2594: at arm's length a round "a good way beside it" killed.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachEvent, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { advanceBreach } from '../acts/breach.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { gaveGround } from './nightBody.ts'
import { lineReach, yourEye } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'

const night = oneNight('exposed')
/** How he stood to it, and how he looked at each shot, as the replay of his kept steps has them. */
const IT: Vec2 = { x: 501.0067, z: 335.8678 }, HE: Vec2 = { x: 506.382, z: 333.2617 }
const LOOKS = [[2.0213, -0.0907], [2.0288, -0.1057], [2.0138, -0.1357]] as const

/** A level place of this park with nothing in the way about it. */
const open = ((): Vec2 => {
  const { level } = night
  for (let x = 80; x < 900; x += 9) for (let z = 80; z < 900; z += 9) {
    const at = { x, z }, eye = { ...at, y: groundAt(level, at) + 1.4 }
    const round = Array.from({ length: 24 }, (_, i) => ({ x: Math.sin((i * Math.PI) / 12), z: Math.cos((i * Math.PI) / 12) }))
    if (round.every((d) => lineReach(level, eye, d, 0, 16) >= 16 && [3, 6, 9].every((r) => Math.abs(groundAt(level, { x: x + d.x * r, z: z + d.z * r }) - eye.y + 1.4) < 0.15))) return at
  }
  throw new Error('no open place')
})()

/** One round from the raised gun, its hammer back, at an animal that stands `from` you, its feet `lower` than yours; the hand's sway, 0.3 of a degree, is left in. */
function shot(from: Vec2, look: readonly [number, number], it: Partial<Actor>, lower: number, crouched: boolean): Extract<BreachEvent, { kind: 'shot' }> {
  const { level, breach: b } = night
  const ground = groundAt(level, open)
  const pack = level.packs[0]!.id, tick = 9000 as BreachState['tick'], since = 8900 as BreachState['tick']
  const actor = { id: 0, kind: 'dilophosaurus', at: { x: open.x + from.x, z: open.z + from.z }, feet: ground - lower, facing: 0, mode: 'prowl', timer: 0, rounds: 1, pack, pen: null, cause: null, prowl: { does: 'goes', since }, ...it } as unknown as Actor
  const breach = {
    ...b, phase: 'crossing', opening: null, armed: true, rounds: 6, tick, withYou: [], actors: [actor], shotTrail: [],
    attention: [{ state: 'ignoring', seconds: 0, by: null, noticed: 0.001 }], prowl: [{ pack, knows: 'searching', since, sure: 0, along: 0 }],
    player: { ...b.player, at: open, feet: ground, yaw: look[0], pitch: look[1], stance: crouched ? 'crouch' : 'walk', stoop: crouched ? 1 : 0, underground: null, inside: null, cooldown: 0, sprintLeft: 6 },
    mapNight: { ...b.mapNight!, gun: 'pistol' }, hands: { ...b.hands!, raised: 1, steady: 1, hammer: 1, kick: { yaw: 0, pitch: 0 }, stir: 0, open: 0 },
  } as unknown as BreachState
  const next = advanceBreach({ ...night, breach } as BreachAct, { ...IDLE_INPUT, fire: true, aim: true, crouch: crouched } as never)
  if (!next.ok) throw new Error('refused')
  const fired = next.events.find((e) => e.kind === 'shot')
  if (fired?.kind !== 'shot') throw new Error('no round was fired')
  return fired
}

describe('a round meets the body the picture shows', () => {
  it.each(LOOKS)('far-2: low on his track 6 m off, its throat and chest under the middle of the picture (%f, %f)', (yaw, pitch) => {
    const e = shot({ x: IT.x - HE.x, z: IT.z - HE.z }, [yaw, pitch], { facing: -1.1077 }, 0.6502, true)
    expect(e.hit).toBe(0)
    expect(e.ends?.in).toBeNull()
  })

  it('and not the air over it: a metre over the back of one that goes low is a miss, and says where it went', () => {
    const e = shot({ x: IT.x - HE.x, z: IT.z - HE.z }, [2.0213, 0.13], { facing: -1.1077 }, 0.6502, true)
    expect(e.hit).toBeNull()
    expect(e.ends).toBeDefined()
  })

  it('at arm\'s length a round well beside a dilophosaurus passes it, and one at it does not', () => {
    // It stands 2 m before you, facing you; you look 50 degrees to its side, and then at its breast.
    const at = { x: 0, z: -2 }, it_ = { facing: Math.PI, prowl: { does: 'looks', since: 8900 } } as unknown as Partial<Actor>
    expect(shot(at, [0.87, 0], it_, 0, false).hit).toBeNull()
    expect(shot(at, [0, -0.03], it_, 0, false).hit).toBe(0)
  })

  it('a round into the ground says so, there', () => {
    const e = shot({ x: 0, z: -14 }, [Math.PI / 2, -0.3], {}, 0, false)
    expect(e.hit).toBeNull()
    expect(e.ends?.in).toMatch(/earth|water|stone|wood|metal/)
    expect(Math.hypot(e.ends!.at.x - open.x, e.ends!.at.z - open.z)).toBeLessThan(12)
  })
})

// 2026-12-31: a diplodocus that stood on an iron grate with him in the tunnel under it was drawn beside it, and the light fell in as if nothing were there.
it('one that stands over him in a tunnel is drawn where it stands; one he stands in, on its own ground, gives him room', () => {
  const e = { asset: 'animal.diplodocus', at: { x: 0, y: -2.1, z: 0 }, scale: 1 } as const, him = { x: 0.4, z: 1.5 }
  expect(gaveGround(e, e.at, 0.3, { ...him, y: -2.1 - 0.9 })).toEqual(e.at)
  const off = gaveGround(e, e.at, 0.3, { ...him, y: -2.1 + 1.65 })
  expect(Math.hypot(off.x - him.x, off.z - him.z)).toBeGreaterThan(2)
})
