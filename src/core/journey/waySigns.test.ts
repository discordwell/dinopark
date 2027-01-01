/** The keepers' boards on the way to a zone's own way down (waySigns.ts): each can be read by whoever comes along it. */
import { describe, expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { firstWith, isleWith, legInto } from '../testing/isleWith.ts'
import { readsFrom, withWaySigns } from './waySigns.ts'

/** A stables' night with more than one board on the way to its trough. */
const { act } = firstWith(5, (n) => { const there = legInto(isleWith(() => true, 10, n), 'stables'); return (there.act.level.waySigns?.length ?? 0) > 1 ? there : null }, 12)
/** The same ground with nothing laid on it yet, and with this besides. */
const without = (more: readonly Collider[] = []): BreachLevel => { const { waySigns: _, ...level } = act.level; return { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders.filter((c) => !c.id.startsWith('waysign')), ...more] } } }
type Sign = NonNullable<BreachLevel['waySigns']>[number]
const before = ({ at, facing }: Sign, metres: number): Vec2 => add(at, scale({ x: Math.sin(facing), z: Math.cos(facing) }, metres))

describe('a board on the way to a zone’s own way down', () => {
  it('is read from nine metres by whoever comes along the way', () => {
    for (const s of act.level.waySigns!) expect(readsFrom(act.level, before(s, 9), s), `the board at ${s.at.x},${s.at.z}`).toBe(true)
  })
  it('never stands behind a wreck (2027-01-01: the first of three two metres behind a jeep on its side): with one there it stands elsewhere, or is left out', () => {
    for (const s of act.level.waySigns!) {
      // As a wreck is: a solid lower half, and an upper one that only hides.
      const mid = before(s, 2), side = { x: Math.cos(s.facing), z: -Math.sin(s.facing) }, y = groundAt(act.level, mid), wall = { kind: 'wall' as const, a: add(mid, scale(side, -2)), b: add(mid, scale(side, 2)), thickness: 0.4 }
      const wreck = [{ id: 'land:wreck', shape: wall, blocksMove: true, blocksSight: true, band: { from: y, to: y + 2.2 } }, { id: 'seen:land:wreck', shape: wall, blocksMove: false, blocksSight: false, band: { from: y + 1.4, to: y + 3.9 } }] as unknown as Collider[]
      const level = without(wreck)
      expect(readsFrom(level, before(s, 9), s)).toBe(false)
      const laid = withWaySigns(level).waySigns ?? []
      for (const t of laid) expect(readsFrom(level, before(t, 9), t), `the board at ${t.at.x},${t.at.z} with a wreck before ${s.at.x},${s.at.z}`).toBe(true)
      expect(laid.length).toBeGreaterThan(0)
    }
  })
})
