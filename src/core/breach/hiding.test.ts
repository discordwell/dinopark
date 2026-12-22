// R233 (2026-12-22): what hides you is what stands between, by how tall it stands and how low you are, whatever it is.
import { describe, expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import type { Collider } from '../geom/shapes.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { PROWLERS } from '../data/prowl.ts'
import { seenShare } from './hiding.ts'

const { stand, crouch } = PROWLERS.eyes.you
const HALF = PROWLERS.eyes.halfWidth
const EYE = { x: 60, z: 400 }
const YOU = { x: 60, z: 412 }
/** A level with nothing on it but `things`. */
const level = (...things: Partial<Collider>[]): BreachLevel => ({ ...corridorLevel(), geometry: { ...corridorLevel().geometry, colliders: things.map((t, i) => ({ id: `made:${i}`, blocksMove: true, blocksSight: false, shape: { kind: 'box', min: { x: 58, z: 410 }, max: { x: 62, z: 411 } }, ...t }) as Collider) } })
const seen = (l: BreachLevel, tall: number, eyeTall = 1.35): number => seenShare(l, EYE, eyeTall, YOU, tall, HALF)

describe('hiding asks the geometry what stands between', () => {
  it('a thing as tall as you crouch hides you crouched behind it, and not standing', () => {
    const crate = level({ tall: 1.2 })
    expect(seen(crate, crouch)).toBe(0)
    expect(seen(crate, stand)).toBe(1)
  })
  it('a lower thing hides nobody, a taller one hides you standing, and one with no height given hides as its sight does', () => {
    expect(seen(level({ tall: 0.7 }), crouch)).toBe(1)
    expect(seen(level({ tall: 2.4 }), stand)).toBe(0)
    expect(seen(level({ blocksSight: true }), stand)).toBe(0)
    expect(seen(level({}), crouch)).toBe(1)
  })
  it('a tall eye looks over what is between when you are not close behind it', () => {
    const wall = (z: number): BreachLevel => level({ tall: 1.2, shape: { kind: 'box', min: { x: 58, z }, max: { x: 62, z: z + 0.4 } } })
    expect(seen(wall(411), crouch, 2.3)).toBe(0)
    expect(seen(wall(404), crouch, 2.3)).toBe(1)
  })
  it('a post hides a part of you at most, and what stops no walk hides all the same', () => {
    expect(seen(level({ blocksSight: true, shape: { kind: 'circle', center: { x: 60, z: 409 }, radius: 0.12 } }), stand)).toBeGreaterThan(0.6)
    expect(seen(level({ blocksMove: false, tall: 1 }), crouch)).toBe(0)
  })
})
