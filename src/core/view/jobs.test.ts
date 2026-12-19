import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { doorRelaysOf, packsInEarshot, socketsOf, stationState } from '../breach/power.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { calledRefugeOf, jobLightsOf, jobsOf, leverLenses } from './jobs.ts'
import { leadOf } from '../breach/lead.ts'
import { LEVER } from '../data/look.ts'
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
    it(`${name}: K sockets of M jobs, a pen's job its animal, and a job pulled filled`, () => {
      const act = mapTaken(name)
      const jobs = jobsOf(act)
      // 05 rule 7 (look round seventeen): the door opens at K of the M, the rules' count.
      expect(jobs.sockets).toBe(socketsOf(act.level))
      expect(jobs.jobs).toHaveLength(doorRelaysOf(act.level).length)
      expect(jobs.sockets).toBeLessThan(jobs.jobs.length)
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
  // Round sixteen (the kit's night core, "Lever"): the box is the lever, its lenses the packs the horn would call.
  it('each job\'s lever lights a lens for each pack in its earshot (the rules\' count), and keeps the lenses its horn called once pulled; the first job lights none', () => {
    const view = breachView(act, [])
    for (const r of act.level.relays) {
      const job = doorRelaysOf(act.level).includes(r.id)
      const packs = job ? Math.min(LEVER.lenses, packsInEarshot(act.breach, r).length) : 0
      expect(view.entities.find((e) => e.key === `relay:${r.id}`)?.variant, `relay ${r.id}`).toBe(LEVER.variant + packs)
      expect(leverLenses(act.breach, r)).toBe(job ? packs : leverLenses(act.breach, r))
      // Look round seventeen (gameplay's BreachState.pulls): pulled, it keeps the lenses its horn called.
      const pulled = breachView({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((on, j) => on || j === r.id), pulls: [{ job: r.id, packs: 2 }] } }, [])
      expect(pulled.entities.find((e) => e.key === `relay:${r.id}`)).toMatchObject({ clip: 'on', variant: LEVER.variant + (job ? 2 : 0) })
    }
    expect(doorRelaysOf(act.level).some((id) => packsInEarshot(act.breach, act.level.relays.find((r) => r.id === id)!).length > 0)).toBe(true)
    // Sound round six (gameplay thirteen): the rules sound the horn one blast a pack called, so each 'relay' noise is one
    // blast and the blasts heard are the lenses lit (src/game/sound/job.test.ts counts them on the reference parks).
    for (const id of doorRelaysOf(act.level)) {
      const r = act.level.relays.find((x) => x.id === id)!
      if (r.kind === 'lead') continue
      const horn = breachView(act, [{ kind: 'noise', noise: { kind: 'relay', at: r.box, cells: 3 } }]).sounds.filter((c) => c.sound === 'job.horn')
      expect(horn.map((c) => c.count), `relay ${id}`).toEqual([1])
    }
    // The first job calls nothing (R101), whatever is in earshot.
    const lead = act.level.relays.find((r) => r.kind === 'lead')!
    expect(view.entities.find((e) => e.key === `relay:${lead.id}`)?.variant).toBe(LEVER.variant)
  })

  // Look round seventeen (05 rule 7; gameplay's pulls): the sockets fill in the order the jobs were pulled, not the board's.
  it('fills the sockets in the order pulled', () => {
    const ids = doorRelaysOf(act.level)
    const [a, b] = [ids.at(-1)!, ids[0]!]
    const pulled = { ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((on, j) => on || j === a || j === b), pulls: [{ job: a, packs: 0 }, { job: b, packs: 1 }] } }
    const shapes = jobsOf(pulled).jobs.filter((j) => j.done)
    const shapeOf = (id: number) => jobsOf({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((on, j) => on || j === id), pulls: [{ job: id as typeof a, packs: 0 }] } }).jobs[0]!.shape
    expect(shapes.map((j) => j.shape)).toEqual([shapeOf(a), shapeOf(b)])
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

// Look round twenty-four (R157 (1)): a light over each job not yet done, the next in the night's order pulsing, a pulled
// one amber as its socket, and none left needed once the shelter's door is open.
describe('the jobs\' lights', () => {
  const act = mapTaken('compact')
  it('stands one light at each job\'s lever, the rules\' lead the one next, the rest low', () => {
    const lights = jobLightsOf(act)
    const ids = doorRelaysOf(act.level)
    expect(lights).toHaveLength(ids.length)
    const lead = leadOf(act.level, act.breach)!
    expect(lead.kind).toBe('job')
    const box = act.level.relays.find((r) => r.id === lead.job)!.box
    expect(lights.filter((l) => l.state === 'next').map((l) => l.at)).toEqual([{ x: box.x, z: box.z }])
    expect(lights.filter((l) => l.state === 'todo')).toHaveLength(ids.length - 1)
    expect(breachView(act, []).jobLights).toEqual(lights)
  })

  it('turns a pulled job amber and the next in order on; with the door open the jobs left go dark', () => {
    const ids = doorRelaysOf(act.level)
    const with_ = (on: readonly number[]) => ({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((x, j) => x || on.includes(j)), pulls: on.map((job) => ({ job: job as (typeof ids)[number], packs: 0 })) } })
    const one = jobLightsOf(with_([ids[0]!]))
    expect(one.filter((l) => l.state === 'done')).toHaveLength(1)
    expect(one.filter((l) => l.state === 'next')).toHaveLength(1)
    const k = socketsOf(act.level)
    const open = jobLightsOf(with_(ids.slice(0, k)))
    expect(open.filter((l) => l.state === 'done')).toHaveLength(k)
    expect(open.filter((l) => l.state === 'off')).toHaveLength(ids.length - k)
    expect(open.some((l) => l.state === 'next' || l.state === 'todo')).toBe(false)
  })

  // R159 (stranger S: five bolts on the map against three or four lamps in the corner): until the last socket is lit
  // the map inks every job; then the jobs not done go out on it, and only those pulled stay.
  it('inks every job on the map until the door opens, then only the jobs pulled', () => {
    const ids = doorRelaysOf(act.level)
    const with_ = (on: readonly number[]) => ({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map((x, j) => x || on.includes(j)), pulls: on.map((job) => ({ job: job as (typeof ids)[number], packs: 0 })), map: act.breach.map ?? { up: false } } } as typeof act)
    const jobs = (a: typeof act) => breachView(a, []).hud.map!.markers.filter((m) => m.board !== undefined)
    const k = socketsOf(act.level)
    expect(ids.length).toBeGreaterThan(k)
    expect(jobs(with_(ids.slice(0, k - 1)))).toHaveLength(ids.length)
    const open = jobs(with_(ids.slice(0, k)))
    expect(open).toHaveLength(k)
    expect(open.every((m) => m.kind === 'relayOn')).toBe(true)
  })
})
