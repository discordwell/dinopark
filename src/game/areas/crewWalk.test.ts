/** How the men who came home with him get about (R408): on foot where he looks, and there where he does not; never across a pen. */
import { describe, expect, it } from 'vitest'
import type { Isle } from '../../core/areas/state.ts'
import { CREW } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, N, W, type FbPark } from '../../core/frontback/park.ts'
import { wayOnFoot } from '../../core/areas/onFoot.ts'
import { createCrewWalk } from './crewWalk.ts'

/** Open ground with a wall of pens down column 12, a gap in it at the bottom; a yard at the left, the command center at the right with Okafor's wreath. */
const kind = Array.from({ length: N }, (_, c) => (c % W === 12 && Math.floor(c / W) < 17 ? KIND.pen : KIND.free))
const house = (id: number, k: string, x: number) => ({ id, kind: k, corner: 5 * W + x, turn: 'south', armoury: false, weapons: 0 })
const site = { kind, terrain: new Array(N).fill('grass'), decor: [], buildings: [house(1, 'yard', 3), house(2, 'control', 20)], fallen: [{ name: 'Okafor', building: 2 }] } as unknown as FbPark
const isle = { day: 10, areas: [{ id: 'landing', site }], crew: { day: 9, men: ['Reyes', 'Dana'].map((name) => ({ name, post: { area: 'landing', building: 1 } })), lost: [{ name: 'Okafor', how: 'fell' }] } } as unknown as Isle
const NOON = CREW.visits.from - 1, LATER = CREW.visits.from + 1

describe('the way on foot', () => {
  it('goes round what is no ground to walk on', () => {
    const way = wayOnFoot(site, { x: 8.5 * M, z: 6.5 * M }, { x: 16.5 * M, z: 6.5 * M })!
    expect(way.every((p) => kind[Math.floor(p.z / M) * W + Math.floor(p.x / M)] === KIND.free)).toBe(true)
    expect(Math.max(...way.map((p) => p.z))).toBeGreaterThan(17 * M)
    expect(wayOnFoot({ ...site, kind: kind.map((k, c) => (c % W === 12 ? KIND.pen : k)) } as unknown as FbPark, { x: 8.5 * M, z: 6.5 * M }, { x: 16.5 * M, z: 6.5 * M })).toBeNull()
  })
})

describe('Dana, of an afternoon', () => {
  const at = (c: ReturnType<typeof createCrewWalk>) => c.where().find((m) => m.name === 'Dana')!
  it('is at the wreath where nobody looked, and Reyes at his post', () => {
    const c = createCrewWalk()
    c.frame(isle, 'landing', NOON, 0, () => false, 0.1)
    expect(at(c).at).toBe('post')
    c.frame(isle, 'landing', LATER, 0, () => false, 0.1)
    expect(at(c).at).toBe('wreath')
    expect(c.where().find((m) => m.name === 'Reyes')!.at).toBe('post')
  })
  it('comes in at the edge of the view and stands there soon; seen as she sets out she goes on foot, and is there once she is out of sight', () => {
    const c = createCrewWalk(), byTheWreath = (x: number): boolean => x > 15 * M
    c.frame(isle, 'landing', NOON, 0, byTheWreath, 0.1)
    c.frame(isle, 'landing', LATER, 0, byTheWreath, 0.1)
    expect(at(c)).toMatchObject({ at: 'on the way to wreath' })
    expect(at(c).x).toBeGreaterThan(13 * M)
    for (let i = 0; i < 300; i++) c.frame(isle, 'landing', LATER, 0, byTheWreath, 0.1)
    expect(at(c).at).toBe('wreath')
    const d = createCrewWalk(), byTheYard = (x: number): boolean => x < 9 * M
    d.frame(isle, 'landing', NOON, 0, byTheYard, 0.1)
    d.frame(isle, 'landing', LATER, 0, byTheYard, 0.1)
    expect(at(d).at).toBe('on the way to wreath')
    for (let i = 0; i < 160; i++) d.frame(isle, 'landing', LATER, 0, byTheYard, 0.1)
    expect(at(d).at).toBe('wreath')
  })
})
