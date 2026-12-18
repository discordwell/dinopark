import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { jobLampsOf, jobsOf, packsInEarshot, racksOf } from './jobs.ts'
import { JOB_LAMPS } from '../data/look.ts'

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

// Round fifteen (05 sections 3 and 7.6): a job's box shows a red lamp a pack in earshot; a station's rack shows its rounds.
describe('red lamps on a job and a rack through the glass', () => {
  const act = atTheDoor(cutAt(buildReferencePark('compact')).act)
  it('counts each pack with a living animal within earshot once, and none dead or far', () => {
    const job = act.level.relays.find((r) => r.id === doorRelaysOf(act.level)[0])!
    const near = act.breach.actors.filter((a) => a.pack !== null && Math.hypot(a.at.x - job.box.x, a.at.z - job.box.z) <= JOB_LAMPS.earshotMetres)
    expect(packsInEarshot(act.breach, job.box)).toBe(new Set(near.map((a) => a.pack)).size)
    const dead = { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) }
    expect(packsInEarshot(dead, job.box)).toBe(0)
    const lamps = jobLampsOf(act)
    const total = doorRelaysOf(act.level).reduce((n, id) => n + packsInEarshot(act.breach, act.level.relays.find((r) => r.id === id)!.box), 0)
    expect(lamps).toHaveLength(total)
    // A column, never two at one height over one box (a red pair reads as eyes).
    const keys = lamps.map((l) => `${l.x},${l.z},${l.y}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('a lit station with rounds on its rack shows them; a rack taken shows none', () => {
    for (const r of racksOf(act)) expect(r.rounds).toBeGreaterThan(0)
    const taken = { ...act, breach: { ...act.breach, racksTaken: act.level.stations.map((s) => s.cell) } }
    expect(racksOf(taken)).toEqual([])
  })
})
