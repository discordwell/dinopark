/** R444: from among them, not from above: people stand on what is drawn under them, go up by the stairs, let him by, and are as many as his guests make them. */
import { Group } from 'three'
import { describe, expect, it } from 'vitest'
import { floorAt, type DrawnWorld, type Stand } from '../../core/geom/drawnWorld.ts'
import { BESIDE, guestsHere, seenBeside } from '../../core/running/besideHim.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { tickRun } from '../../core/running/step.ts'
import type { EntityView } from '../../contract/view.ts'
import { fbEntities } from '../builder/fbScene.ts'
import { createEntityLayer } from '../render/entities.ts'
import { footing } from '../areas/footing.ts'
import { createBeside } from './beside.ts'
import { createPeople } from './people.ts'
import { stairsIn } from './stairs.ts'

/** A zoo's fifth morning, an hour after its gate opened, and what stands in it as it is drawn. */
function morning(): { readonly run: Run; readonly entities: readonly EntityView[]; readonly world: DrawnWorld } {
  const { run } = playRunning(101, 'follower', { days: 4 })
  while (run.tick % DAY_TICKS !== 330) tickRun(run)
  const root = new Group(), entities = fbEntities(run.park).filter((e) => /^(platform|fence|gate|building|station|prop|walk)\./.test(e.asset)).map((e) => ({ ...e, clip: null }))
  createEntityLayer(root, { shareStill: true, instanced: new Set() }).sync(entities)
  const it = footing(root, { x0: 0, z0: 0, x1: 720, z1: 480 })
  let r = it.next()
  while (!r.done) r = it.next()
  return { run, entities, world: r.value }
}
const { run, entities, world } = morning(), stairs = stairsIn(entities, run.park), flat = (): number => 0
const onDeck = stairs.filter((q) => q.high < 4.5)

it('whoever looks from a platform stands on its boards, and not under them', () => {
  const people = createPeople(), { guests } = people.frame(run, 0, 0.1), up = guests.filter((g) => !g.hidden && !g.sits && (g.y ?? 0) > 2)
  expect(up.length).toBeGreaterThan(2)
  for (const g of up) expect(floorAt(world, g.x, g.z, g.y! + 0.2)).toBeCloseTo(g.y!, 1)
})

describe('round him on his feet', () => {
  const far: Stand = { x: 5, z: 5, feet: 0, falls: 0 }
  it('there are as many more of them as he has guests: a full place is full, a poor one thin, and where nobody comes nobody is', () => {
    expect([0, 5, 25, 400].map(seenBeside)).toEqual([0, 5 * BESIDE.each, 25 * BESIDE.each, BESIDE.most])
    const people = createPeople(), beside = createBeside(people)
    for (let i = 0; i < 90; i++) { tickRun(run); beside.notes(run) }
    const count = (r: Run): number => beside.frame(r, 0, 1 / 60, people.frame(r, 0, 0.001).guests, far, world, stairs, flat).filter((g) => !g.hidden).length
    expect(guestsHere(run)).toBeGreaterThan(60)
    expect(count(run)).toBe(BESIDE.most)
    const nobody = { ...run, parties: [] } as Run, alone = createBeside(people)
    alone.notes(nobody)
    expect(alone.frame(nobody, 0, 1 / 60, [], far, world, stairs, flat).filter((g) => !g.hidden)).toHaveLength(0)
  })

  it('one of them goes up to a platform by its stairs, a step at a time, and down again', () => {
    const q = onDeck[0]!, beside = createBeside({ aims: () => { throw new Error('nobody comes along behind') } }), empty = { ...run, parties: [] } as Run, him: Stand = { x: q.foot.x + 9, z: q.foot.z + 9, feet: 0, falls: 0 }
    const spot = { x: q.foot.x + (q.foot.x - q.top.x) * 0.6, z: q.foot.z + (q.foot.z - q.top.z) * 0.6 }, stands = (x: number, z: number, y: number) => [{ x, z, y, facing: 0, variant: 0, clip: 'idle' as const }]
    beside.frame(empty, 0, 1 / 60, stands(spot.x, spot.z, 0), him, world, stairs, flat)
    const goes = (x: number, z: number, y: number): { most: number; through: number; end: number } => {
      let was = beside.frame(empty, 0, 0, stands(x, z, y), him, world, stairs, flat).find((g) => !g.hidden)!, most = 0, through = 0
      for (let t = 0; t < 25; t += 1 / 60) {
        const now = beside.frame(empty, 0, 1 / 60, stands(x, z, y), him, world, stairs, flat).find((g) => !g.hidden)!
        most = Math.max(most, Math.abs(now.y! - was.y!))
        if (Math.abs(floorAt(world, now.x, now.z, now.y!) - now.y!) > 0.02) through++
        was = now
      }
      return { most, through, end: was.y! }
    }
    const up = goes(q.on.x, q.on.z, q.high)
    expect(up.end).toBeCloseTo(q.high, 1)
    expect(up.most).toBeLessThan(0.46)
    expect(up.through).toBe(0)
    const down = goes(spot.x, spot.z, 0)
    expect(down.end).toBeCloseTo(0, 1)
    expect(down.most).toBeLessThan(0.46)
  })

  it('one who would walk through him goes round him', () => {
    const beside = createBeside({ aims: () => { throw new Error('nobody comes along behind') } }), empty = { ...run, parties: [] } as Run, him: Stand = { x: 10, z: 460, feet: 0, falls: 0 }
    let near = Infinity, last = { x: 0, z: 0 }
    for (let t = 0; t < 12; t += 1 / 60) {
      const x = Math.min(17, 4 + t * 1.5), g = beside.frame(empty, 0, 1 / 60, [{ x, z: 460, y: 0, facing: Math.PI / 2, variant: 0 }], him, world, [], flat).find((q) => !q.hidden)!
      near = Math.min(near, Math.hypot(g.x - him.x, g.z - him.z)); last = g
    }
    expect(near).toBeGreaterThan(0.55)
    expect(last.x).toBeCloseTo(17, 0)
  })
})
