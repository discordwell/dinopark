/**
 * 05 rule 6 (step 5): the lead points to the nearest job, to a rack at 4 rounds or fewer, and home once the
 * shelter's door is open; and it offers the next turn of the walkable way, never the straight line. Stranger K
 * (docs/play/breach-k): "The edge-arrow points through fences and water: a 45 s loop back to the same rope, a
 * run into the sea." On the three reference parks, a walker who heads only where the lead says reaches every
 * job, every rack and home without walking into anything.
 */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { levelNav } from '../../level/geometry.ts'
import { openingPoint } from './opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { leadOf } from './lead.ts'
import { clearLine, costFrom, fieldTo } from './way.ts'

const nights = REFERENCE_PARK_NAMES.map((name) => {
  const act = cutAt(buildReferencePark(name)).act
  if (act.act !== 'breach') throw new Error('no night')
  const b: BreachState = { ...act.breach, phase: 'crossing', opening: null, armed: true, rounds: 6 }
  return { name, level: act.level, b: { ...b, player: { ...b.player, at: openingPoint(act.level, OPENING_PLAN.map) } } }
})

describe('05 rule 6: what the lead points to', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      const lead = leadOf(level, b)
      expect(lead?.kind, name).toBe('job')
      // The nearest job by the way, not as the crow flies.
      const cost = (at: Vec2) => costFrom(level, fieldTo(level, at, JOB.leadOffWalkCost), b.player.at)
      const jobs = level.relays.filter((r) => !b.relaysOn[r.id])
      expect(cost(lead?.at as Vec2), name).toBe(Math.min(...jobs.map((r) => cost(r.box))))
      // Low on rounds, the nearest rack with any.
      expect(leadOf(level, { ...b, rounds: JOB.leadRackAtRounds })?.kind, name).toBe('rack')
      expect(leadOf(level, { ...b, rounds: 0 })?.kind, name).toBe('rack')
      expect(leadOf(level, { ...b, rounds: JOB.leadRackAtRounds + 1 })?.kind, name).toBe('job')
      // Every rack drawn: the jobs again.
      expect(leadOf(level, { ...b, rounds: 0, racksTaken: level.stations.map((s) => s.cell) })?.kind, name).toBe('job')
      // The door open: home.
      const home = leadOf(level, { ...b, relaysOn: b.relaysOn.map(() => true) })
      expect(home?.kind, name).toBe('home')
      expect(home?.at, name).toEqual(cellCentreWorld(level.strongpoint, level.cellWorldMetres))
    })
  }
})

describe('the lead walks the way a person can walk', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      const nav = levelNav(level)
      // Walk to each job in turn as the lead leads (pulling each as it arrives), then home: a step of 1 m at a time
      // toward `toward`, which must always be a straight walk from where you stand.
      let at = b.player.at
      let relaysOn = b.relaysOn
      let steps = 0
      for (;;) {
        const lead = leadOf(level, { ...b, player: { ...b.player, at }, relaysOn })
        if (lead === null) throw new Error('no lead')
        expect(clearLine(nav, at, lead.toward), `${name}: from (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) toward ${lead.kind}`).toBe(true)
        const left = distance(at, lead.at)
        if (left <= PLAYER.relayReachMetres) {
          if (lead.kind === 'home') break
          relaysOn = relaysOn.map((on, id) => on || id === lead.job)
          continue
        }
        const d = distance(at, lead.toward)
        at = d <= 1 ? lead.toward : { x: at.x + (lead.toward.x - at.x) / d, z: at.z + (lead.toward.z - at.z) / d }
        steps += 1
        expect(steps, `${name}: the lead's way ends`).toBeLessThan(20000)
      }
    })
  }
})

// Stranger O (docs/play/breach-o; look's ask of 2026-12-19, asks/gameplay.md): "the white pointer swings from ahead to
// behind after every run, so I circle." A person glances at the lead, then runs five seconds without looking: where he
// stops, the lead still points on along the way he ran, not back past where it aimed.
describe('a glance, then five seconds run blind: the lead still points on', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      const nav = levelNav(level)
      let at = b.player.at
      let relaysOn = b.relaysOn
      let glances = 0, back = 0
      for (let steps = 0; steps < 20000; steps++) {
        const lead = leadOf(level, { ...b, player: { ...b.player, at }, relaysOn })!
        if (distance(at, lead.at) <= PLAYER.relayReachMetres) {
          if (lead.kind === 'home') break
          relaysOn = relaysOn.map((on, id) => on || id === lead.job)
          continue
        }
        const d = distance(at, lead.toward)
        if (steps % 30 === 0 && d > 0.5) {
          const dir = { x: (lead.toward.x - at.x) / d, z: (lead.toward.z - at.z) / d }
          let ran = 0
          while (ran < PLAYER.sprint * 5 && clearLine(nav, at, { x: at.x + dir.x * (ran + 0.25), z: at.z + dir.z * (ran + 0.25) })) ran += 0.25
          const there = { x: at.x + dir.x * ran, z: at.z + dir.z * ran }
          const after = leadOf(level, { ...b, player: { ...b.player, at: there }, relaysOn })
          if (after !== null && distance(there, after.at) > PLAYER.relayReachMetres && ran > 1) {
            glances += 1
            if ((after.toward.x - there.x) * dir.x + (after.toward.z - there.z) * dir.z < 0) back += 1
          }
        }
        at = d <= 1 ? lead.toward : { x: at.x + (lead.toward.x - at.x) / d, z: at.z + (lead.toward.z - at.z) / d }
      }
      expect(glances, name).toBeGreaterThan(10)
      expect(back / glances, `${name}: ${back} of ${glances} glances end with the lead behind`).toBeLessThanOrEqual(0.15)
    }, 120_000)
  }
})
