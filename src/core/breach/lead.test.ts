/**
 * 05 rule 6 (step 5): the lead points to a job, to a rack, and home once the shelter's door is open; and it offers the
 * next turn of the walkable way, never the straight line. Round sixteen (stranger P, notes/play/breach-p: "thirteen
 * minutes to the first relay"; "the arrow took me to a rack when I was low"; "the arrow flips left, right, behind at a
 * barrier and fence for four minutes"): the job is the next by the night's order, round from the last pulled; a rack
 * only with the rifle dry; and the lead holds the way it chose round an obstacle. Stranger K
 * (notes/play/breach-k): "The edge-arrow points through fences and water: a 45 s loop back to the same rope, a
 * run into the sea." On the three reference parks, a walker who heads only where the lead says reaches every
 * job, every rack and home without walking into anything.
 */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { levelNav } from '../../level/geometry.ts'
import { openingPoint } from './opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { leadOf, leadPlaceOf, stairFootOf, walksStraight } from './lead.ts'
import { doorRelaysOf } from './power.ts'
import type { RelayId } from '../../contract/ids.ts'
import { clearLine, clearWidths, costFrom, fieldTo, navCellCentre, nextPoint, wayCells } from './way.ts'
import { LEAD_WORLD, SHELTER_STAIR } from '../data/breach.ts'

const nights = REFERENCE_PARK_NAMES.map((name) => {
  const act = cutAt(buildReferencePark(name)).act
  if (act.act !== 'breach') throw new Error('no night')
  const b: BreachState = { ...act.breach, phase: 'crossing', opening: null, armed: true, rounds: 6 }
  return { name, level: act.level, b: { ...b, player: { ...b.player, at: openingPoint(act.level, OPENING_PLAN.map) } } }
})

describe('05 rule 6: what the lead points to', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      const order = doorRelaysOf(level)
      const lead = leadOf(level, b)
      expect(lead?.kind, name).toBe('job')
      // Round sixteen: the next job by the night's order (the band's tour), not the nearest.
      expect(lead?.job, name).toBe(order[0])
      // Pulled out of order, it goes on round from the last one pulled: after the third, the fourth; after the last, the first.
      const pulled = (...ids: RelayId[]): Partial<BreachState> => ({ relaysOn: b.relaysOn.map((on, id) => on || ids.includes(id as RelayId)), pulls: ids.map((job) => ({ job, packs: 0 })) })
      expect(leadOf(level, { ...b, ...pulled(order[2]!) })?.job, name).toBe(order[3] ?? order[0])
      expect(leadOf(level, { ...b, ...pulled(order[order.length - 1]!) })?.job, name).toBe(order[0])
      // Round sixteen (stranger P was led from rack to rack at 4 rounds and fewer): a rack only with the rifle low. Round
      // twenty (a careful player on a thin island ended dry with its racks never seen): at its last round, before it is dry.
      expect(leadOf(level, { ...b, rounds: 0 })?.kind, name).toBe('rack')
      expect(leadOf(level, { ...b, rounds: 1 })?.kind, name).toBe('rack')
      for (const rounds of [2, 3, 4]) expect(leadOf(level, { ...b, rounds })?.kind, `${name} at ${rounds}`).toBe('job')
      // Every rack drawn: the jobs again.
      expect(leadOf(level, { ...b, rounds: 0, racksTaken: level.stations.map((s) => s.cell) })?.kind, name).toBe('job')
      // The door open: home.
      const home = leadOf(level, { ...b, relaysOn: b.relaysOn.map(() => true) })
      expect(home?.kind, name).toBe('home')
      // Round twenty (stranger W: 391 s circling the way out, up a stair the pointer never reached): home is the foot of the
      // shelter's flight, inside its open door, between the shelter's middle and its step (the walk below reaches it).
      const foot = stairFootOf(level)
      expect(home?.at, name).toEqual(foot)
      const sp = cellCentreWorld(level.strongpoint, level.cellWorldMetres)
      const step = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
      expect(distance(foot, sp) + distance(foot, step), name).toBeCloseTo(distance(sp, step), 6)
      expect(distance(foot, sp), name).toBeCloseTo(SHELTER_STAIR.footMetres, 6)
    })
  }
})

// Round sixteen (stranger P, sprawling 15:00-19:10: "the arrow flips left, right, behind at a barrier and fence for four
// minutes"): where two ways round an obstacle are nearly as long, a metre's step turns the way round; the lead holds
// the way it chose (BreachState.leadHeld) until the other is shorter by JOB.leadHoldMetres.
describe('two ways round an obstacle: the lead holds the one it chose', () => {
  it('on the three reference parks', () => {
    let ridges = 0
    let held = 0
    for (const { level, b } of nights) {
      const nav = levelNav(level)
      for (const c of level.tour.cells) {
        const middle = cellCentreWorld(c, level.cellWorldMetres)
        for (let dx = -5; dx <= 5; dx += 2) {
          for (let dz = -5; dz <= 5; dz += 2) {
            const p = { x: middle.x + dx, z: middle.z + dz }
            const k = Math.floor((p.z - nav.origin.z) / nav.cellSize) * nav.cols + Math.floor((p.x - nav.origin.x) / nav.cellSize)
            // R157 (2): in a squeeze off the paths the way is dearer by JOB.leadNarrow and the lead takes the way out of
            // it, held or not; the turns held are those on ground a person can see is open.
            if (nav.blocked[k] || (clearWidths(level)[k] as number) < JOB.leadNarrow.metres) continue
            const here = leadOf(level, { ...b, player: { ...b.player, at: p } })!
            for (const q of [{ x: p.x + 1, z: p.z }, { x: p.x, z: p.z + 1 }]) {
              const there = leadOf(level, { ...b, player: { ...b.player, at: q } })!
              const a = { x: here.toward.x - p.x, z: here.toward.z - p.z }
              const d = { x: there.toward.x - q.x, z: there.toward.z - q.z }
              // A turn of the way: both aims a few metres off, away from the place, pointing opposite ways.
              if (Math.hypot(a.x, a.z) <= 3 || Math.hypot(d.x, d.z) <= 3 || distance(p, here.at) <= 8 || leadPlaceOf(here) !== leadPlaceOf(there) || a.x * d.x + a.z * d.z >= 0) continue
              ridges += 1
              const kept = leadOf(level, { ...b, player: { ...b.player, at: q }, leadHeld: { place: leadPlaceOf(here), via: here.toward } })!
              if (a.x * (kept.toward.x - q.x) + a.z * (kept.toward.z - q.z) > 0) held += 1
            }
          }
        }
      }
    }
    expect(ridges).toBeGreaterThan(0)
    expect(held / ridges, `${held} of ${ridges} turns held`).toBeGreaterThanOrEqual(0.9)
  }, 120_000)
})

describe('the lead walks the way a person can walk', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      const nav = levelNav(level)
      // Walk to each job in turn as the lead leads (pulling each as it arrives), then home: a step of 1 m at a time
      // toward `toward`, which must always be a straight walk from where you stand. R212: on the walking grid, or for a
      // walker of the player's size past the night's bodies (walksStraight), where the grid's 1.1 m clearance closes it.
      let at = b.player.at
      let relaysOn = b.relaysOn
      let steps = 0
      for (;;) {
        const lead = leadOf(level, { ...b, player: { ...b.player, at }, relaysOn })
        if (lead === null) throw new Error('no lead')
        expect(clearLine(nav, at, lead.toward) || walksStraight(level, at, lead.toward), `${name}: from (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) toward ${lead.kind}`).toBe(true)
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

// Round twenty-two (look's 16:59Z, stranger W f173: "the pointer flips as you near a turn"; on compact the walker at
// 425,311 was given 426,311, a metre off, and the arrow swung 78 degrees): wherever you stand along the way, a little off
// its line as a person walks, the lead aims no nearer than a stride while the way goes on past that point.
describe('the lead aims at least a stride off while the way goes on', () => {
  for (const { name, level, b } of nights) {
    it(name, () => {
      let at = b.player.at
      let relaysOn = b.relaysOn
      let tried = 0, near = 0
      for (let steps = 0; steps < 20000; steps++) {
        const lead = leadOf(level, { ...b, player: { ...b.player, at }, relaysOn })!
        if (distance(at, lead.at) <= PLAYER.relayReachMetres) {
          if (lead.kind === 'home') break
          relaysOn = relaysOn.map((on, id) => on || id === lead.job)
          continue
        }
        for (const [x, z] of [[0.37, 0.11], [-0.29, 0.41], [0.13, -0.33], [-0.45, -0.2]] as const) {
          const there = { x: at.x + x, z: at.z + z }
          const off = leadOf(level, { ...b, player: { ...b.player, at: there }, relaysOn })
          if (off === null || distance(there, off.at) <= JOB.leadNearestMetres) continue
          tried += 1
          if (distance(there, off.toward) < JOB.leadNearestMetres) near += 1
        }
        const d = distance(at, lead.toward)
        at = d <= 0.7 ? lead.toward : { x: at.x + (0.7 * (lead.toward.x - at.x)) / d, z: at.z + (0.7 * (lead.toward.z - at.z)) / d }
      }
      // Before: 31 to 83 of about 8000 (1%); a few are left where no stretch past the turn is a straight walk.
      expect(tried, name).toBeGreaterThan(1000)
      expect(near / tried, `${name}: ${near} of ${tried} within a stride`).toBeLessThanOrEqual(0.001)
    }, 120_000)
  }
})

// Stranger O (notes/play/breach-o; look's ask of 2026-12-19, asks/gameplay.md): "the white pointer swings from ahead to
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

// Round sixteen (the coordinator on the live site, 2026-12-19T06:45Z, sprawling: walked off from the door without E at the
// map: "For 78 seconds: bare fists, no rounds strip, no crosshair, no lead"): out of the door with the map not taken,
// the lead is the map at the door, from wherever you have wandered, by the walkable way.
describe('the map not yet taken: the lead is the map', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const act = atTheDoor(cutAt(buildReferencePark(name)).act)
      const { level, breach: b } = act
      expect(b.opening?.beat, name).toBe('map')
      const map = openingPoint(level, OPENING_PLAN.map)
      const nav = levelNav(level)
      // Wandered 40 m off down the way to the first job.
      const job = level.relays.find((r) => r.id === doorRelaysOf(level)[0])!
      const field = fieldTo(level, job.box, JOB.leadOffWalkCost)
      let at = map
      for (let i = 0; i < 40; i++) at = nextPoint(level, field, at, job.box, 1)
      const lead = leadOf(level, { ...b, player: { ...b.player, at } })
      expect(lead?.kind, name).toBe('map')
      expect(lead?.at, name).toEqual(map)
      expect(clearLine(nav, at, lead!.toward), name).toBe(true)
      expect(distance(lead!.toward, map), name).toBeLessThan(distance(at, map))
    })
  }
})

// Round eighteen (look's 11:07Z ask): a mark off the lit paths is a lamp post for the night. Counted from where you
// stood, the marks of your own stretch walked with you a metre a metre; counted from the stretch's far end they stand.
describe('R157 (2): the lead\'s marks stand still as you walk the way', () => {
  it.runIf(LEAD_WORLD)('on the three reference parks', () => {
    let checked = 0
    for (const { name, level, b } of nights) {
      const order = doorRelaysOf(level)
      // Each leg of the night: from the job just pulled to the next.
      for (let j = 0; j < order.length; j++) {
        const done = order.slice(0, j)
        const leg: BreachState = {
          ...b,
          relaysOn: b.relaysOn.map((on, id) => on || done.includes(id as RelayId)),
          pulls: done.map((job) => ({ job, packs: 0 })),
          player: { ...b.player, at: j === 0 ? b.player.at : level.relays[order[j - 1]!]!.box },
        }
        const first = leadOf(level, leg)!
        const field = fieldTo(level, first.at, JOB.leadOffWalkCost, [], JOB.leadNarrow)
        const cells = wayCells(level, field, leg.player.at)
        for (let i = 1; i < cells.length; i += 3) {
          const later = leadOf(level, { ...leg, player: { ...leg.player, at: navCellCentre(level, cells[i]!) } })!
          if (leadPlaceOf(later) !== leadPlaceOf(first)) continue
          for (const m of later.marks ?? []) {
            checked += 1
            expect(Math.min(...(first.marks ?? []).map((n) => distance(m, n))), `${name} leg ${j}: a mark ahead of step ${i} moved`).toBeLessThan(1e-6)
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(0)
  }, 120_000)
})
