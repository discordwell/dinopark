import { describe, expect, it } from 'vitest'
import { SHELTER_SOCKETS } from '../../../core/data/look.ts'
import { atTheDoor, cutAt } from '../../../core/testing/cut.ts'
import { breachView } from '../../../core/view/firstPersonView.ts'
import { jobsOf, shelterVariant } from '../../../core/view/jobs.ts'
import { buildReferencePark } from '../../../../tools/test-door/parks.ts'
import { jobShapes, socketVariant } from './index.ts'
import { socketIds } from './jobs.ts'

// Round sixteen: the night's view writes the shelter door's sockets in the kit's own numbering; the kit reads them back.
describe('the shelter door\'s sockets, from the view to the kit', () => {
  it('numbers the shapes in the kit\'s order', () => {
    expect([...SHELTER_SOCKETS.shapes]).toEqual(jobShapes)
  })

  for (const name of ['compact', 'sprawling'] as const) {
    const act = atTheDoor(cutAt(buildReferencePark(name)).act)
    it(`${name}: each pulled job fills the next socket with its shape, the rest stay needed`, () => {
      for (const pulled of [0, 1, 3]) {
        const relaysOn = act.breach.relaysOn.map((_, i) => i < pulled)
        const pulledAct = { ...act, breach: { ...act.breach, relaysOn } }
        const jobs = jobsOf(pulledAct)
        const done = jobs.jobs.filter((j) => j.done).map((j) => j.shape)
        const expected = socketVariant([...done, ...Array(jobs.sockets - done.length).fill(null)] as Parameters<typeof socketVariant>[0])
        expect(shelterVariant(jobs)).toBe(expected)
        const door = breachView(pulledAct, []).entities.find((e) => e.key === 'building:strongpoint')!
        expect(door.variant).toBe(expected)
        expect(socketIds(door.variant!).filter((id) => id > 0).map((id) => jobShapes[id - 1])).toEqual(done)
        expect(socketIds(door.variant!)).toHaveLength(jobs.sockets)
      }
    })
  }

  // art/night-far b7b9e3ef: "Its fallback to old lamp bits loses a lever or compy".
  it('numbers a board with a lever or a compy pulled as the kit does, in pull order, repeats kept', () => {
    for (const done of [['lever'], ['compy', 'gallimimus'], ['yard', 'lever', 'lever', 'compy']] as const) {
      const jobs = { sockets: 4, jobs: [...done.map((shape) => ({ shape, done: true })), { shape: 'lab' as const, done: false }] }
      const expected = socketVariant([...done, ...Array(4 - done.length).fill(null)] as Parameters<typeof socketVariant>[0])
      expect(shelterVariant(jobs as Parameters<typeof shelterVariant>[0])).toBe(expected)
    }
  })
})
