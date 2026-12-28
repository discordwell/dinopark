/** The drawing of the small rooms (R448, R449) against their plans (core/data/laterHalls.ts): what stops his feet is drawn, what is drawn at his height stops them, and each is within its budget (./seam.ts). */
import type { BufferAttribute, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { LATER, LATER_IDS } from '../../../../../core/data/laterHalls.ts'
import { Cut, type Press } from '../../ink.ts'
import { later } from './index.ts'

const press = { night: true, stock: undefined } as unknown as Press
/** The facets of a piece, each by its three corners. */
function facets(draw: (m: Cut) => void): (readonly [x: number, y: number, z: number])[][] {
  const m = new Cut(press)
  draw(m)
  const p = (m.finish(false) as Mesh).geometry.attributes.position as BufferAttribute
  return Array.from({ length: p.count / 3 }, (_, i) => [0, 1, 2].map((k) => [p.getX(3 * i + k), p.getY(3 * i + k), p.getZ(3 * i + k)] as const))
}

describe.each(LATER_IDS)('the room %s', (id) => {
  const { half, solids, pieces } = LATER[id], room = later[id], shell = facets((m) => room.shell(m))
  it('is within its budget', () => {
    expect(shell.length).toBeLessThanOrEqual(5000)
    expect(facets((m) => room.piece(m)).length).toBeLessThanOrEqual(1200)
    expect(room.stirs === undefined ? 0 : facets((m) => room.stirs!.draw(m)).length).toBeLessThanOrEqual(500)
    for (const t of [0, 1.3, 4.1, 9.7]) expect(room.lamps(t).length).toBeLessThanOrEqual(5)
  })
  it('has nothing at the height of his body where he walks', () => {
    // Between his knee and his eyes, a hand's breadth and a half past the plan's solids; the terminal's own wall is not walked at beside it.
    const free = ([x, , z]: readonly [number, number, number]): boolean => z < half.long - 0.75 && !solids.some((s) => Math.abs(x - s.x) < s.w / 2 + 0.3 && Math.abs(z - s.z) < s.d / 2 + 0.3)
    const out = shell.filter((f) => f.every(([, y]) => y > 0.5 && y < 1.75) && f.every(free)).map((f) => f[0]!.map((n) => n.toFixed(1)).join(','))
    expect([...new Set(out)].slice(0, 8)).toEqual([])
  })
  it('has something drawn on each of its solids, as wide as what stops him', () => {
    for (const s of solids) {
      const on = shell.flat().filter(([x, y, z]) => y > 0.05 && y < 2 && Math.abs(x - s.x) < s.w / 2 + 0.3 && Math.abs(z - s.z) < s.d / 2 + 0.3)
      const across = Math.max(...on.map(([x]) => x)) - Math.min(...on.map(([x]) => x)), deep = Math.max(...on.map(([, , z]) => z)) - Math.min(...on.map(([, , z]) => z))
      expect([across > 0.7 * s.w, deep > 0.7 * s.d], `${s.x}, ${s.z}: ${across.toFixed(1)} by ${deep.toFixed(1)} of ${s.w} by ${s.d}`).toEqual([true, true])
    }
  })
  it('keeps its one piece in its place by the wall', () => {
    for (const f of facets((m) => room.piece(m))) for (const [x, y, z] of f) {
      expect(Math.abs(x)).toBeLessThan(pieces[0]!.wide / 2 + 0.15)
      expect(y).toBeLessThan(3.3)
      expect(z).toBeLessThan(pieces[0]!.deep + 0.15)
    }
  })
})
