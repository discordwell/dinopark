import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { jobsOf } from './jobs.ts'

// Round fifteen (05 section 2): the door counts today's jobs (the relays the way out needs), each with its place's shape.
describe('the jobs the shelter door counts', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: a socket a job, a pen's job its animal, and a job pulled filled`, () => {
      let act = atTheDoor(cutAt(buildReferencePark(name)).act)
      // The map taken, as the opening's runner takes it.
      for (let i = 0; act.breach.opening !== null && i < 600; i++) {
        const next = advanceBreach(act, nextOpeningInput(act))
        if (next.state.act !== 'breach') throw new Error('the night ended at the door')
        act = next.state
      }
      const jobs = jobsOf(act)
      expect(jobs.sockets).toBe(doorRelaysOf(act.level).length)
      expect(jobs.jobs.every((j) => !j.done)).toBe(true)
      for (const [i, id] of doorRelaysOf(act.level).entries()) {
        const relay = act.level.relays.find((r) => r.id === id)!
        const animal = act.level.animals.find((a) => a.pen === relay.pen)
        if (animal) expect(jobs.jobs[i]!.shape).toBe(animal.species)
      }
      const first = doorRelaysOf(act.level)[0]!
      const on = { ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((v, i) => v || i === first) } }
      expect(jobsOf(on).jobs[0]!.done).toBe(true)
      // The map inks the same shapes, no number written.
      const marks = breachView(on, []).hud.map?.markers.filter((m) => m.board !== undefined) ?? []
      expect(marks.map((m) => m.shape)).toEqual(expect.arrayContaining(jobs.jobs.map((j) => j.shape)))
    })
  }
})
