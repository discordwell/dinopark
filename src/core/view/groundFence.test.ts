/**
 * Look round twenty-one, R149 ("each such pack's cause names the ground or pen it left, and that fence stands broken
 * open"): the night drew no ground at all, so the rules' ground fences (`groundFence:<id>:...`) would have stood as walls
 * nobody could see once the night reads the park's grounds. Each wall is drawn, and where the band's packs came out
 * the fence is broken open with the drag of what left leading out.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { ParkGround } from '../../contract/park.ts'
import { groundsAtCut } from '../frontback/grounds.ts'
import { parkStateOf } from '../frontback/night.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachScenery } from './firstPersonView.ts'

describe('an open ground\'s fence at night (R149)', () => {
  it('stands a bay over every wall the rules put up, and a broken bay with the drag leading out where its packs left', () => {
    const { park } = referencePark('sprawling')
    const grounds: ParkGround[] = groundsAtCut(park).map((g) => ({ id: g.id, name: g.name, cells: g.cells as ParkGround['cells'], front: g.front as ParkGround['front'], back: (g.back >= 0 ? g.back : null) as ParkGround['back'], head: g.head, hunter: g.hunter, out: g.out === 'out' }))
    const act: BuildAct = { version: 1, act: 'build', seed: 1 as Seed, park: { ...parkStateOf(park), grounds }, risk: newRisk(), round: 'seriesA' }
    const night = cutAt(act).act
    const walls = night.level.geometry.colliders.filter((c) => c.id.startsWith('groundFence:'))
    expect(walls.length).toBeGreaterThan(0)
    const drawn = breachScenery(night.level, night.park).entities.filter((e) => e.key.startsWith('ground:'))
    expect(drawn.filter((e) => e.asset === 'fence.wire')).toHaveLength(walls.length)
    // A ground its packs came out of is broken open, its bays unnumbered, the drag leading out of it.
    const left = new Set(night.level.packs.flatMap((p) => (p.cause.kind === 'ground' ? [p.cause.ground] : [])))
    expect(left.size).toBeGreaterThan(0)
    for (const id of left) {
      const bays = drawn.filter((e) => e.key.startsWith(`ground:${id}:broken:`))
      expect(bays.length, `ground ${id}`).toBeGreaterThan(0)
      expect(bays.every((b) => b.asset === 'fence.broken' && (b.variant ?? 0) < 100)).toBe(true)
      expect(drawn.some((e) => e.key === `ground:${id}:spoor` && e.asset === 'prop.spoor')).toBe(true)
    }
  }, 120_000)
})
