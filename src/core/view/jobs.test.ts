import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { doorRelaysOf, stationState } from '../breach/power.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { calledRefugeOf, jobsOf, packsInEarshot } from './jobs.ts'
import { JOB_LAMPS, LEVER } from '../data/look.ts'
import { cellX, cellY } from '../ids.ts'
import type { SiteCell } from '../../contract/ids.ts'

/** At the door with the map taken, as the opening's runner takes it. */
function mapTaken(name: (typeof REFERENCE_PARK_NAMES)[number]) {
  let act = atTheDoor(cutAt(buildReferencePark(name)).act)
  for (let i = 0; act.breach.opening !== null && i < 600; i++) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (next.state.act !== 'breach') throw new Error('the night ended at the door')
    act = next.state
  }
  return act
}

// Round fifteen (05 section 2): the door counts today's jobs (the relays the way out needs), each with its place's shape.
describe('the jobs the shelter door counts', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: a socket a job, a pen's job its animal, and a job pulled filled`, () => {
      const act = mapTaken(name)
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

// Round fifteen (05 sections 3 and 7.6): a job shows the packs in its earshot; round sixteen, on the kit's lever.
describe('the packs in a job\'s earshot', () => {
  const act = atTheDoor(cutAt(buildReferencePark('compact')).act)
  it('counts each pack with a living animal within earshot once, and none dead or far', () => {
    const job = act.level.relays.find((r) => r.id === doorRelaysOf(act.level)[0])!
    const near = act.breach.actors.filter((a) => a.pack !== null && Math.hypot(a.at.x - job.box.x, a.at.z - job.box.z) <= JOB_LAMPS.earshotMetres)
    expect(packsInEarshot(act.breach, job.box)).toBe(new Set(near.map((a) => a.pack)).size)
    const dead = { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) }
    expect(packsInEarshot(dead, job.box)).toBe(0)
  })
  // Round sixteen (the kit's night core, "Lever"): the box is the lever, its lenses the packs the horn would call.
  it('each job\'s lever lights a lens for each pack in its earshot until it is pulled; the lead lights none', () => {
    const view = breachView(act, [])
    for (const [i, r] of act.level.relays.entries()) {
      const job = doorRelaysOf(act.level).includes(r.id) && r.kind !== 'lead'
      const packs = job ? Math.min(LEVER.lenses, packsInEarshot(act.breach, r.box)) : 0
      expect(view.entities.find((e) => e.key === `relay:${r.id}`)?.variant, `relay ${r.id}`).toBe(LEVER.variant + packs)
      const pulled = breachView({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((on, j) => on || j === i) } }, [])
      expect(pulled.entities.find((e) => e.key === `relay:${r.id}`)).toMatchObject({ clip: 'on', variant: LEVER.variant })
    }
    expect(doorRelaysOf(act.level).some((id) => packsInEarshot(act.breach, act.level.relays.find((r) => r.id === id)!.box) > 0)).toBe(true)
    // Sound round six (gameplay thirteen): the rules sound the horn one blast a pack called, so each 'relay' noise is one
    // blast and the blasts heard are the lenses lit (src/game/sound/job.test.ts counts them on the reference parks).
    for (const id of doorRelaysOf(act.level)) {
      const r = act.level.relays.find((x) => x.id === id)!
      if (r.kind === 'lead') continue
      const horn = breachView(act, [{ kind: 'noise', noise: { kind: 'relay', at: r.box, cells: 3 } }]).sounds.filter((c) => c.sound === 'job.horn')
      expect(horn.map((c) => c.count), `relay ${id}`).toEqual([1])
    }
    // The lead calls nothing (R101), whatever is in earshot.
    const lead = act.level.relays.find((r) => r.kind === 'lead')!
    expect(view.entities.find((e) => e.key === `relay:${lead.id}`)?.variant).toBe(LEVER.variant)
  })
})

// Round fifteen (05 section 7.8): the big one's call lights the nearest lit station on the map.
describe('the big one\'s call on the map', () => {
  const at = mapTaken('compact')
  const act = (phase: 'away' | 'called' | 'striking') => ({ ...at, breach: { ...at.breach, relaysOn: at.breach.relaysOn.map(() => true), headline: { ...at.breach.headline, phase } } })
  it('lights nothing before the call, and the nearest lit station from the call until the strike is over', () => {
    expect(calledRefugeOf(act('away'))).toBeNull()
    const m = at.level.cellWorldMetres
    const you = at.breach.player.at
    const away = (cell: SiteCell) => Math.hypot((cellX(cell) + 0.5) * m - you.x, (cellY(cell) + 0.5) * m - you.z)
    const lit = at.level.stations.filter((s) => stationState(at.level, act('called').breach.relaysOn, s.cell) === 'staffed').map((s) => s.cell)
    expect(lit.length).toBeGreaterThan(1)
    const nearest = [...lit].sort((a, b) => away(a) - away(b))[0]
    expect(calledRefugeOf(act('called'))).toBe(nearest)
    expect(calledRefugeOf(act('striking'))).toBe(nearest)
    // On the map's paper, at its cell's centre; absent before the call.
    expect(breachView(act('called'), []).hud.map?.refuge).toEqual({ x: cellX(nearest!) + 0.5, y: cellY(nearest!) + 0.5 })
    expect(breachView(act('away'), []).hud.map).not.toBeNull()
    expect(breachView(act('away'), []).hud.map?.refuge).toBeUndefined()
  })
})
