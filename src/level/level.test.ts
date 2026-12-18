/**
 * Unit `level`: `generateBreachLevel` (section 4 of docs/design/01-mechanics.md, rules 61 to 79,
 * R11) on the document's parks, and section 9's level with its injected draws.
 * Pending until the unit lands: flip LIVE.
 */
import { describe, expect, it, vi } from 'vitest'
import type { BreachLevel } from '../contract/level.ts'
import type { SiteCell } from '../contract/ids.ts'
import type { FenceTier, OperationsEvent, PublicPark, RiskRecord } from '../contract/park.ts'
import { findPath } from '../core/geom/nav.ts'
import { forward } from '../core/geom/vec2.ts'
import { BAND_05 } from '../core/data/frontBack.ts'
import { ALL_05, HELD_05 } from '../core/data/held.ts'
import { HEADLINE, HUNTER_SIGHT, LARGE } from '../core/data/animals.ts'
import { isBoltHole } from '../core/ratings/funding.ts'
import { cellX, cellY, memberId, penId, riskActIndex, seedOf } from '../core/ids.ts'
import { gapBetween } from '../core/park/facts.ts'
import { AMMO, DOOR, GROUND } from '../core/data/breach.ts'
import { neighbours, penCells } from '../core/park/footprint.ts'
import { createRng } from '../core/rng.ts'
import { pending } from '../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../testing/parks.ts'
import { biteOf, drawLevel, generateBreachLevel, generateWithBand, generateWithDraws } from './generate.ts'
import { BITE, OPENING } from '../core/data/opening.ts'
import { SPECIES_IDS } from '../core/data/species.ts'
import { buildingDoor, cellCentre, levelNav, spawnOf } from './geometry.ts'
import { buildingRefusals } from '../core/park/commands.ts'
import { buildingCells } from '../core/park/footprint.ts'

const LIVE = true
const test = pending('level', LIVE)

// Units `ratings` may still be stubs: fall back to a stand-in only while the real function throws
// NotImplemented, so these tests run the real ratings as soon as they land.
vi.mock('../core/ratings/rate.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../core/ratings/rate.ts')>()
  const { isNotImplemented } = await import('../core/todo.ts')
  const { standInRatings } = await import('./standInRatings.ts')
  return {
    ...real,
    ratePark: (...args: Parameters<typeof real.ratePark>) => {
      try {
        return real.ratePark(...args)
      } catch (error) {
        if (isNotImplemented(error)) return standInRatings(...args)
        throw error
      }
    },
  }
})
vi.mock('../core/ratings/funding.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../core/ratings/funding.ts')>()
  const { isNotImplemented } = await import('../core/todo.ts')
  const { standInBoltHole } = await import('./standInRatings.ts')
  return {
    ...real,
    isBoltHole: vi.fn((...args: Parameters<typeof real.isBoltHole>) => {
      try {
        return real.isBoltHole(...args)
      } catch (error) {
        if (isNotImplemented(error)) return standInBoltHole(...args)
        throw error
      }
    }),
  }
})

const parks = Object.values(PLANS).map((plan) => ({ name: plan.name, park: buildPark(plan), risk: riskOf(plan) }))
const seeds = Array.from({ length: 4 }, (_, i) => seedOf(createRng(1234).fork(`seed:${i}`).int(2 ** 31)))

function each(body: (name: string, park: PublicPark, risk: RiskRecord) => void): void {
  for (const { name, park, risk } of parks) body(name, park, risk)
}

describe('the generator is a pure function', () => {
  test('the same park, risk and seed give the same level, and it survives JSON', () => {
    each((_, park, risk) => {
      for (const seed of seeds) {
        const a = generateBreachLevel(park, risk, seed)
        expect(generateBreachLevel(park, risk, seed)).toEqual(a)
        expect(JSON.parse(JSON.stringify(a))).toEqual(a)
      }
    })
  })

  test('it does not change its arguments', () => {
    each((_, park, risk) => {
      const before = JSON.stringify([park, risk])
      generateBreachLevel(park, risk, seeds[0] ?? seedOf(1))
      expect(JSON.stringify([park, risk])).toBe(before)
    })
  })

  test('the seed only matters through the draws', () => {
    each((_, park, risk) => {
      const seed = seeds[1] ?? seedOf(2)
      expect(generateWithDraws(park, risk, seed, drawLevel(park, risk, seed))).toEqual(generateBreachLevel(park, risk, seed))
    })
  })
})

describe('the level is playable', () => {
  test('every relay, station and the strongpoint can be reached on the nav grid from the spawn', () => {
    each((name, park, risk) => {
      for (const seed of seeds) {
        const level = generateBreachLevel(park, risk, seed)
        const nav = levelNav(level)
        // R95(a): a relay is reached at its box (its cell's middle may lie under a platform's legs).
        for (const r of level.relays) expect(findPath(nav, level.spawn.at, r.box), `${name}: relay ${r.id}`).not.toBeNull()
        const goals = [...level.stations.map((s) => s.cell), level.strongpoint]
        for (const goal of goals) expect(findPath(nav, level.spawn.at, cellCentre(level, goal)), `${name}: cell ${goal}`).not.toBeNull()
      }
    })
    // Five fixture parks (the twist-aware one joined for the scripted players) at about 1 s each.
  }, 30_000)

  test('R18: strike distances from 10 to 18; member rolls in [0, 1)', () => {
    each((_, park, risk) => {
      const level = generateBreachLevel(park, risk, seeds[2] ?? seedOf(3))
      expect(level.strikeDistances).toHaveLength(HEADLINE.strikeDraws)
      for (const d of level.strikeDistances) expect(d >= 10 && d <= 18 && Number.isInteger(d)).toBe(true)
      for (const r of level.memberRolls) expect(r >= 0 && r < 1).toBe(true)
    })
  })

  // 05 rule 12 (05 step 8) replaces R20's relay at every moment and round eight's errands: the jobs are the
  // band's, one a place (a pen's front or back gate, the lab's door, a station's door), the first the place
  // nearest the door; the tour calls at each once. The share of public cells it walks or passes is reported.
  test('05 rule 12: the jobs are the band\'s, the first nearest the door, and the tour calls at each once', () => {
    each((name, park, risk) => {
      const { level, band } = generateWithBand(park, risk, seeds[0] ?? seedOf(1))
      const byCell = (a: number, b: number): number => a - b
      expect(level.relays.map((r) => r.cell as number).sort(byCell), name).toEqual(band.jobs.map((j) => j.node).sort(byCell))
      expect(level.relays.filter((r) => r.kind === 'lead').map((r) => r.cell), name).toEqual([band.jobs[0]?.node])
      for (const r of level.relays) if (r.kind !== 'lead') expect(r.kind, `${name}: relay ${r.id}`).toBe(r.pen === null ? 'moment' : 'exhibit')
      const publicCells = new Set([...park.walk, ...park.views.flatMap((v) => v.cells)])
      const near = new Set(level.tour.cells.flatMap((c) => [c, ...neighbours(c)]).filter((c) => publicCells.has(c)))
      expect(level.coverage).toEqual({ publicCells: publicCells.size, touredPublicCells: near.size, share: near.size / publicCells.size })
      const toured = level.tour.waypoints.flatMap((w) => ('relay' in w ? [w.relay] : []))
      for (const r of level.relays) expect(toured.filter((id) => id === r.id), `${name}: relay ${r.id}`).toHaveLength(1)
    })
  })

  // The referee's section 4 measures walking over open ground (cost 1), so tours cut across the park;
  // R20 counts a public cell covered when the tour walks it or passes beside it.
  test('the linear park: a dilophosaurus headline, its alpha', () => {
    const linear = parks.find((p) => p.name === 'linear')
    if (!linear) throw new Error('no linear fixture')
    const level = generateBreachLevel(linear.park, linear.risk, seeds[0] ?? seedOf(1))
    expect(level.headline.species).toBe('dilophosaurus')
    expect(level.headline.alpha).toBe(true)
  })

  test('the sprawling park: a T. rex culls three, and the lead job comes first', () => {
    const sprawling = parks.find((p) => p.name === 'sprawling')
    if (!sprawling) throw new Error('no sprawling fixture')
    const level = generateBreachLevel(sprawling.park, sprawling.risk, seeds[0] ?? seedOf(1))
    expect(level.headline.species).toBe('tyrannosaurus')
    expect(level.detail.culled).toHaveLength(3)
    expect(level.relays[0]?.kind).toBe('lead')
  })
})

describe("section 9's level", () => {
  const thrill = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const injected = {
    ties: [],
    cull: [memberId(3), memberId(4), memberId(5)],
    strikeDistances: [12, 15, 17, 11, 16, 14, 10, 18, 13, 15, 10, 18],
    memberRolls: [0.81, 0.12],
  }
  const level = (): BreachLevel => generateWithDraws(thrill, risk, seedOf(941131843), injected)

  // The referee's section 9 and step 2: a pen stunned in operations is loose by the stun, before the fence.
  test('the animals: T. rex headline, stegosaurus loose by its day-2 stun, dilophosaurus loose by its stun', () => {
    const l = level()
    expect(l.headline).toMatchObject({ pen: penId(2), species: 'tyrannosaurus', alpha: false })
    expect(l.animals.find((a) => a.pen === penId(0))).toMatchObject({ state: 'loose', cause: { kind: 'stun', pen: penId(0), day: 2 } })
    expect(l.animals.find((a) => a.pen === penId(1))).toMatchObject({ state: 'loose', cause: { kind: 'stun', pen: penId(1), day: 5 } })
  })

  // R52 overturns r62 and r65: Okafor, who would have left with you, is the one in the room, and the claw takes him.
  test('the detail: Reyes injured, Okafor taken in the room, Dana waiting at (9,8) for the first risky act', () => {
    const d = level().detail
    expect(d.injured).toEqual([memberId(1)])
    expect(d.inRoom).toBe(memberId(0))
    expect(d.culled).toEqual([memberId(0), memberId(3), memberId(4)])
    expect(d.scattered[0]).toEqual({ member: memberId(2), station: cell(9, 8), act: riskActIndex(0) })
  })

  test('the roll call names every survivor, the station, the act, the injured and the dead', () => {
    const text = level().rollCall.join('\n')
    for (const name of ['Okafor', 'Dana', 'Reyes', 'Marsh', 'Abara', 'Lindqvist']) expect(text).toContain(name)
  })

  // 05 rule 12 on section 9's park: the raptors in play are the band's, the rounds its count, the rifle's six at
  // the door with held decision 8 on and on the first rifle's rack with it off; and then (R129 (5)) no hunter
  // feeds within its sight of the way from the door through the lead job to that station.
  test('05 rule 12: the band\'s raptors and rounds, the rifle at the door or at the first rifle\'s station', () => {
    for (const held of [HELD_05, ALL_05]) {
      const { level: l, band } = generateWithBand(thrill, risk, seedOf(941131843), held)
      // The door's pair, with the rifle at the door, is the last pack the generator places.
      const pair = held.rifleAtDoor ? l.packs.at(-1) : undefined
      const raptors = l.packs.filter((p) => p.species !== 'compy' && p !== pair)
      expect(raptors.reduce((n, p) => n + p.count, 0)).toBe(band.served)
      expect(l.stations.reduce((n, x) => n + x.rounds, 0) + l.start.rounds).toBe(band.rounds)
      if (held.rifleAtDoor) {
        expect(l.firstRifle).toBeUndefined()
        expect(l.start.rounds).toBe(AMMO.doorRifle.rounds)
        expect([pair?.species, pair?.count, pair?.at !== undefined]).toEqual(['velociraptor', DOOR.pair.count, true])
        continue
      }
      expect(l.firstRifle).toBeDefined()
      expect(l.tour.waypoints[1]).toEqual({ station: l.firstRifle })
      const way = l.tour.cells.slice(0, l.tour.cells.indexOf(l.firstRifle as SiteCell) + 1).map((c) => cellCentre(l, c))
      for (const p of raptors) {
        const at = cellCentre(l, p.cell)
        expect(Math.min(...way.map((w) => Math.hypot(w.x - at.x, w.z - at.z))), `pack ${p.id}`).toBeGreaterThanOrEqual(HUNTER_SIGHT.litMetres)
      }
    }
  })
})

// ---------------------------------------------------------------- the rules, one by one

const linear = buildPark(PLANS.LINEAR)
const linearRisk = riskOf(PLANS.LINEAR)
const sprawling = buildPark(PLANS.SPRAWLING)
const sprawlingRisk = riskOf(PLANS.SPRAWLING)
const thrillPark = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
const seed = seedOf(941131843)
const section9 = { ties: [], cull: [memberId(3), memberId(4), memberId(5)], strikeDistances: [12, 15, 17, 11], memberRolls: [0.81, 0.12] }

const withTier = (park: PublicPark, pen: number, tier: FenceTier): PublicPark => ({
  ...park,
  pens: park.pens.map((p) => (p.id === penId(pen) ? { ...p, tier } : p)),
})
const withEvent = (park: PublicPark, event: OperationsEvent): PublicPark => ({
  ...park,
  operations: { ...park.operations, events: [...park.operations.events, event] },
})

describe('the animals (r61, r68 to r72)', () => {
  test('r68: a tie is the seed\'s roll, loose below 0.5 by its fence', () => {
    const park = withTier(linear, 0, 2)
    expect(drawLevel(park, linearRisk, seed).ties).toHaveLength(1)
    const loose = generateWithDraws(park, linearRisk, seed, { ties: [0.3] })
    const held = generateWithDraws(park, linearRisk, seed, { ties: [0.7] })
    expect(loose.animals.find((a) => a.pen === penId(0))).toMatchObject({ state: 'loose', cause: { kind: 'fence', pen: penId(0) } })
    // A held animal's cause is its fence (contract change by the gameplay integrator: every hit names a cause, r87).
    expect(held.animals.find((a) => a.pen === penId(0))).toMatchObject({ state: 'held', cause: { kind: 'fence', pen: penId(0) } })
  })

  test('r68: a velociraptor gets out on a tie without a roll', () => {
    // Hungry (+1) strength 3 against a moat: a tie. Only the gallimimus (1 against wire) is rolled.
    const park = withTier(sprawling, 2, 3)
    expect(drawLevel(park, sprawlingRisk, seed).ties).toHaveLength(1)
    const l = generateWithDraws(park, sprawlingRisk, seed, { ties: [0.99] })
    expect(l.animals.find((a) => a.pen === penId(2))).toMatchObject({ state: 'loose', cause: { kind: 'fence' } })
    expect(l.animals.find((a) => a.pen === penId(3))).toMatchObject({ state: 'held' })
  })

  test('r72: an animal stunned in operations is loose whatever its fence', () => {
    const park = withEvent(withTier(linear, 0, 3), { day: 2, pen: penId(0), team: cell(14, 10), rounds: 'stun', pathCells: 2, incident: null, injured: null })
    expect(generateBreachLevel(park, linearRisk, seed).animals.find((a) => a.pen === penId(0))).toMatchObject({ state: 'loose', cause: { kind: 'stun', day: 2 } })
  })

  test('r69: a held pen keeps its fence and is entered only by its gate, which the nav grid can walk through', () => {
    const park = withTier(linear, 0, 3)
    const l = generateBreachLevel(park, linearRisk, seed)
    const cells = penCells(park.pens[0] as PublicPark['pens'][number])
    const kinds = cells.map((c) => l.grid[c])
    expect(kinds.filter((k) => k === 'gate')).toHaveLength(1)
    expect(kinds.filter((k) => k !== 'gate').every((k) => k === 'heldPen')).toBe(true)
    expect(l.geometry.colliders.some((c) => c.id.startsWith('fence:0:gate'))).toBe(true)
    const gate = cells.find((c) => l.grid[c] === 'gate') as SiteCell
    expect(findPath(levelNav(l), l.spawn.at, cellCentre(l, gate))).not.toBeNull()
  })

  // 05 rule 12: a loose hunter headline's pen comes out as its packs less the one the alpha leads in.
  test('r61: a dilophosaurus headline is its alpha, and its pen of one pack puts no other out', () => {
    const l = generateBreachLevel(linear, linearRisk, seed)
    expect(l.headline).toMatchObject({ species: 'dilophosaurus', alpha: true, strength: 1 })
    expect(l.packs.filter((p) => p.species === 'dilophosaurus')).toHaveLength(0)
  })

  test('r70: a loose large animal holds every walkable cell within 5 cells of its pen; the headline holds none', () => {
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    expect(l.territories.map((t) => t.pen)).toEqual([penId(0)])
    const steg = penCells(thrillPark.pens[0] as PublicPark['pens'][number])
    const cells = l.territories[0]?.cells ?? []
    expect(cells).toContain(cell(11, 11))
    for (const c of cells) {
      expect(gapBetween([c], steg)).toBeLessThanOrEqual(LARGE.territoryCells)
      expect(l.grid[c]).not.toBe('blocked')
    }
  })
})

describe('the detail (r62 to r66, R4, R5)', () => {
  test('r63, R52: the cull is the headline\'s strength, one fewer with a bolt hole, and the claw\'s one in the room is the first of it', () => {
    vi.mocked(isBoltHole).mockReturnValueOnce(true)
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    expect(l.detail.culled).toEqual([memberId(0), memberId(3)])
    // Abara and Lindqvist live, and Marsh (the second act's member) is dead, so the second act sends Abara to the next station.
    // R60: the station by the door (14,10) is dark, so the next is the west station again.
    expect(l.detail.scattered[1]).toEqual({ member: memberId(4), station: cell(9, 8), act: riskActIndex(1) })
  })

  test('R52: you leave alone; every survivor waits at a station, those the risky acts did not send at the nearest first', () => {
    vi.mocked(isBoltHole).mockReturnValueOnce(true)
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    const waiting = l.stations.flatMap((s) => s.waiting)
    // Okafor and Marsh culled, Reyes injured: Dana, Abara and Lindqvist wait.
    expect([...waiting].sort()).toEqual([memberId(2), memberId(4), memberId(5)])
    expect(l.rollCall).toContain('Okafor, taken in the command center.')
  })

  test('R52: with a strength-1 headline and a bolt hole the claw still takes the one in the room', () => {
    vi.mocked(isBoltHole).mockReturnValueOnce(true)
    const l = generateWithDraws(linear, linearRisk, seed, {})
    expect(l.headline.strength).toBe(1)
    expect(l.detail.culled).toEqual([memberId(0)])
  })

  test('r64: the first two risky acts send their members to the farthest station by walking, then the next', () => {
    // Section 4's sprawling park: Dana west (12 cells), Marsh east (6, tied with the hub, lower cell).
    const l = generateWithDraws(sprawling, sprawlingRisk, seed, { cull: [memberId(1), memberId(4), memberId(5)] })
    expect(l.detail.scattered).toEqual([
      { member: memberId(2), station: cell(6, 13), act: riskActIndex(0) },
      { member: memberId(3), station: cell(21, 12), act: riskActIndex(1) },
    ])
    expect(l.stations.find((s) => s.cell === cell(6, 13))?.waiting).toEqual([memberId(2)])
  })

  // R116 (2026-12-18): every survivor is with you from the door, so no line names a station to find them at.
  test('r66, R5, R116: the roll call names each survivor with you and their act, then the injured, then the dead', () => {
    const lines = generateWithDraws(thrillPark, thrillRisk, seed, section9).rollCall
    const dana = lines.findIndex((l) => l.includes('Dana'))
    expect(lines[dana]).toContain('with you')
    expect(lines[dana]).not.toContain('(9, 8)')
    expect(lines[dana]).toContain('the watch by the dilophosaurus pen')
    expect(lines.findIndex((l) => l.includes('Lindqvist'))).toBeLessThan(lines.findIndex((l) => l.includes('Reyes')))
    expect(lines.findIndex((l) => l.includes('Reyes'))).toBeLessThan(lines.findIndex((l) => l.includes('Marsh')))
  })
})

describe('the park as a level (r73 to r79, R7, R11)', () => {
  test('r73, R7: a keeper tunnel\'s hatch is the pen cell nearest the lab, open only while its pen is empty', () => {
    const tunnel = { pen: penId(2), cells: [cell(21, 11), cell(20, 11), cell(20, 12), cell(20, 13)] }
    const open = generateWithDraws({ ...thrillPark, keeperTunnels: [tunnel] }, thrillRisk, seed, section9)
    expect(open.tunnels).toEqual([{ pen: penId(2), labDoor: cell(21, 11), hatch: cell(20, 13), lengthCells: 4, open: true }])
    expect(open.geometry.safeZones.filter((z) => z.kind === 'underground')).toHaveLength(4)
    const held = generateBreachLevel({ ...withTier(linear, 0, 3), keeperTunnels: [{ pen: penId(0), cells: [cell(19, 11)] }] }, linearRisk, seed)
    expect(held.tunnels[0]?.open).toBe(false)
  })

  // Found by play: the hatch sat on the T. rex glass's last cell, the cell of its exhibit relay, and
  // holding use there took you underground, so that relay could never be turned on.
  test('r73: a hatch is never a glass cell, so no relay shares a cell with a hatch', () => {
    const tunnel = { pen: penId(2), cells: [cell(21, 11), cell(20, 11), cell(20, 12), cell(20, 13)] }
    const open = generateWithDraws({ ...thrillPark, keeperTunnels: [tunnel] }, thrillRisk, seed, section9)
    const glass = new Set(thrillPark.views.filter((v) => v.kind === 'glass').flatMap((v) => v.cells))
    for (const t of open.tunnels) {
      expect(glass.has(t.hatch)).toBe(false)
      expect(open.relays.map((r) => r.cell)).not.toContain(t.hatch)
    }
  })

  // R29 (coordinator, 2026-12-17): the careful park's relay inside the headline's own pen was where
  // both scripted profiles died most, and a stand nobody survives is a loop under R12.
  test('R29: no relay stands inside a pen; a glass tunnel\'s relay stands at its mouth, where the walk leaves it', () => {
    each((name, park, risk) => {
      for (const s of seeds) {
        const level = generateBreachLevel(park, risk, s)
        const inPen = new Set(park.pens.flatMap((p) => penCells(p)))
        for (const r of level.relays) expect(inPen.has(r.cell), `${name}: relay ${r.id} at ${cellX(r.cell)},${cellY(r.cell)}`).toBe(false)
      }
    })
    // The thrill-seeker's T. rex glass runs (16,12) to (20,12) west to east; the walk leaves it at (21,12). 05 rule 12
    // reads that pen's front there, the place a job at its front stands.
    const glass = thrillPark.views.find((v) => v.kind === 'glass')
    const { site } = generateWithBand(thrillPark, thrillRisk, seed)
    expect(site.pens.find((p) => p.id === glass?.pen)?.front).toBe(cell(21, 12))
  })

  // R30 (coordinator, 2026-12-17): the door is not a killing floor.
  // 05 rule 12 over R30 for the raptors: the band places none on the door's cell or beside it.
  test('R30: no compy pack begins within 4 cells of the door, and no raptor pack beside it', () => {
    each((name, park, risk) => {
      for (const s of seeds) {
        const level = generateBreachLevel(park, risk, s)
        const door = cellCentre(level, level.door)
        const cells = (c: SiteCell): number => Math.hypot(cellCentre(level, c).x - door.x, cellCentre(level, c).z - door.z) / level.cellWorldMetres
        // R89 over R30 (round seven): the compies spread along the route may feed nearer, never within
        // DOOR.feedingClearCells; they do not hunt (R72).
        const spread = (p: (typeof level.packs)[number]): boolean => p.species === 'compy' && p.cause.kind === 'feeding'
        // (Held decision 8 off: no door's pair.)
        const pair = (_p: (typeof level.packs)[number]): boolean => false
        for (const p of level.packs.filter((x) => !pair(x) && x.species === 'compy')) expect(cells(p.cell), `${name}: pack ${p.id} at ${cellX(p.cell)},${cellY(p.cell)}`).toBeGreaterThan(spread(p) ? DOOR.feedingClearCells : DOOR.clearCells)
        const cheb = (c: SiteCell): number => Math.max(Math.abs(cellX(c) - cellX(level.door)), Math.abs(cellY(c) - cellY(level.door)))
        for (const p of level.packs.filter((x) => !pair(x) && x.species !== 'compy')) expect(cheb(p.cell), `${name}: pack ${p.id} at ${cellX(p.cell)},${cellY(p.cell)}`).toBeGreaterThan(1)
      }
    })
  })

  // 05 rule 1 (round twelve): "just past the lamps two raptors feed". Passing them is the sneaking part: a
  // player walking the night's walk upright in the dark comes within their sight; one crouching does not.
  test('05 rule 1: the door\'s pair feeds beside the walk just past the door, seen upright and not crouched', () => {
    each((name, park, risk) => {
      for (const s of seeds) {
        // Held decision 8 off: no pair, every raptor is the band's.
        const off = generateWithBand(park, risk, s)
        expect(off.level.packs.filter((p) => p.species !== 'compy').reduce((n, p) => n + p.count, 0), name).toBe(off.band.served)
        const level = generateBreachLevel(park, risk, s, ALL_05)
        // The pair is the last pack the generator places.
        const pairs = level.packs.slice(-1)
        expect(pairs.map((p) => [p.species, p.count]), name).toEqual([['velociraptor', DOOR.pair.count]])
        const at = pairs[0]?.at as { x: number; z: number }
        const walk = level.tour.cells.map((c) => cellCentre(level, c))
        const gap = Math.min(...walk.slice(1).map((b, i) => {
          const a = walk[i] as { x: number; z: number }
          const [dx, dz] = [b.x - a.x, b.z - a.z]
          const len = dx * dx + dz * dz
          const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / len))
          return Math.hypot(at.x - (a.x + t * dx), at.z - (a.z + t * dz))
        }))
        expect(gap, `${name} ${s}`).toBeGreaterThan(HUNTER_SIGHT.darkMetres * HUNTER_SIGHT.crouchShare)
        expect(gap, `${name} ${s}`).toBeLessThan(HUNTER_SIGHT.darkMetres)
        const door = cellCentre(level, level.door)
        expect(Math.hypot(at.x - door.x, at.z - door.z), `${name} ${s}`).toBeLessThanOrEqual(Math.max(...DOOR.pair.alongMetres) + DOOR.pair.asideMetres)
      }
    })
  })

  test('r74, R21: water and buildings block, but the bunker cell; at night the walk is firm, meadow and pens 70%, forest 50%', () => {
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    thrillPark.terrain.forEach((t, c) => {
      if (t === 'water') expect(l.grid[c]).toBe('blocked')
    })
    expect(l.grid[thrillPark.bunker]).toBe('bunker')
    expect(l.grid[cell(22, 9)]).toBe('blocked')
    // Round nine: the stations the night supplied (level.supplied) are firm round as the park's are.
    const firm = new Set([...l.stations.flatMap((s) => neighbours(s.cell)), ...thrillPark.views.flatMap((v) => v.cells)])
    l.grid.forEach((kind, c) => {
      if (kind === 'blocked') return
      const speed = l.geometry.groundSpeed[c]
      if (firm.has(c as SiteCell)) expect(speed, `cell ${c}`).toBe(GROUND.firm)
      else if (kind === 'forest') expect(speed, `cell ${c}`).toBe(GROUND.forest)
      else if (kind === 'open' || kind === 'emptyPen' || kind === 'heldPen') expect(speed, `cell ${c} ${kind}`).toBe(GROUND.meadow)
      else expect(speed, `cell ${c} ${kind}`).toBe(GROUND.firm)
    })
    // A walk cell, and the east station's door to the north.
    expect(l.geometry.groundSpeed[cell(14, 11)]).toBe(GROUND.firm)
    expect(l.geometry.groundSpeed[cell(14, 9)]).toBe(GROUND.firm)
  })

  test('the spawn is in the bunker, facing its door', () => {
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    expect(l.door).toBe(cell(14, 9))
    expect(l.spawn.at).toEqual(cellCentre(l, l.bunker))
    const f = forward(l.spawn.yaw)
    expect(f.x * (cellX(l.door) - cellX(l.bunker)) + f.z * (cellY(l.door) - cellY(l.bunker))).toBeCloseTo(1, 6)
  })

  // R82, found by the stranger's night (docs/play/first-night, finding 4): a careful park showed a small
  // raptor standing over a gallimimus. The bite is always the dome-breaker's, on something smaller.
  test('R82: the bite outside is the headline taking something smaller than itself, in every park', () => {
    for (const plan of Object.values(PLANS)) {
      const l = generateBreachLevel(buildPark(plan), riskOf(plan), seed)
      const { large, small } = l.opening.pair
      expect(large).toBe(l.headline.species)
      expect(BITE.lengthMetres[small], `${large} takes ${small}`).toBeLessThan(BITE.lengthMetres[large])
    }
    for (const species of SPECIES_IDS) expect(BITE.lengthMetres[biteOf(species)], species).toBeLessThan(BITE.lengthMetres[species])
  })

  // Found by economy (R75's bigger parks): a spawn facing straight along an axis had yaw -0, which a
  // save writes as 0, so a saved run differed from the played one.
  test('a spawn facing straight north or south has yaw 0 or pi, never -0', () => {
    for (const [inside, outside] of [[cell(5, 5), cell(5, 4)], [cell(5, 5), cell(5, 6)]] as const) {
      const yaw = spawnOf({ inside, outside }, 24).yaw
      expect(Object.is(yaw, -0), `door ${inside} to ${outside}`).toBe(false)
      expect(JSON.parse(JSON.stringify(yaw))).toBe(yaw)
    }
  })

  test('r78, r79: two lab packs, one crowd pack per $150M, one hunting pack per 20 risk, one per incident', () => {
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    const count = (site: string): number => l.packs.filter((p) => p.cause.kind === 'feeding' && p.cause.site === site && p.species === 'compy').length
    expect(count('lab')).toBe(2)
    // Section 9's IPO of $720M: four crowd packs.
    expect(count('crowd')).toBe(4)
    expect(count('incident')).toBe(2)
    expect(l.packs.filter((p) => p.behaviour === 'hunting')).toHaveLength(2)
    expect(l.packs.find((p) => p.species === 'dilophosaurus')).toMatchObject({ strength: 2, cause: { kind: 'stun', day: 5 } })
    expect(l.estimate.packs).toBe(l.packs.length)
  })
})

describe('R90: the relays the way out needs', () => {
  // 05 rule 7: the board is the band's M jobs, the lead first, in the tour's order.
  test('at most the band\'s most jobs, every one a relay of the level, the lead first, in the tour\'s order', () => {
    for (const { name, park, risk } of parks) {
      for (const seed of [1, 2]) {
        const level = generateBreachLevel(park, risk, seedOf(seed))
        const needed = level.doorRelays ?? []
        const toured = level.tour.waypoints.flatMap((w) => ('relay' in w ? [w.relay] : []))
        // R99: the exhibits' relays, in the tour's order, as many as the door has lamps.
        // Round eight (BAND, R114): every errand. R129 (4): and the lead relay first: every relay that
        // takes a hold is a numbered job, so there are no more of them than the board's lamps.
        expect(toured.length, name).toBeLessThanOrEqual(BAND_05.jobs[1])
        expect(needed, name).toEqual(toured)
        expect(level.relays[needed[0] as number]?.kind, name).toBe('lead')
        expect(new Set(needed).size, name).toBe(needed.length)
        for (const id of needed) expect(level.relays.map((r) => r.id), name).toContain(id)
      }
    }
  })
})

describe('R57: the lamps of the walk', () => {
  // 05 step 5: a job lights nothing; every lamp burns all night. Each walk and glass cell has its lamp, under one relay
  // (look's waves still run along `lamps`).
  it('every walk and road cell has a lamp, each under exactly one relay', () => {
    each((name, park, risk) => {
      const level = generateBreachLevel(park, risk, seedOf(1))
      const lit = level.relays.flatMap((r) => r.lamps)
      const paved = level.grid.flatMap((k, i) => (k === 'path' || k === 'glass' ? [i as SiteCell] : []))
      expect([...lit].sort((a, b) => a - b), name).toEqual(paved)
    })
  })
})

// R60 (2026-12-17): the first rifle is not at the door.
describe('R60: the first rifle is not at the door', () => {
  // 05 rule 10: every station is lit; the one by the door holds nobody and no rack (rule 12's racks lie away from the door).
  test('the station by the door is lit, its rack bare; the detail waits beyond it', () => {
    const l = generateWithDraws(thrillPark, thrillRisk, seed, section9)
    const byDoor = l.stations.find((s) => s.cell === cell(14, 10))
    const west = l.stations.find((s) => s.cell === cell(9, 8))
    expect(byDoor).toEqual({ cell: cell(14, 10), waiting: [], dark: false, rounds: 0 })
    expect(west?.dark).toBe(false)
    expect(west?.waiting.length).toBeGreaterThan(0)
    // Nobody is said to wait there. (The lead relay stands at its corner, ahead of the map: the roll call names that relay by its cell.)
    expect(l.rollCall.join(' ')).not.toContain('station (14, 10)')
  })

  test('with every station near the door, the farthest is staffed', () => {
    // The careful park has one station, two cells from the door.
    const careful = buildPark(PLANS.CAREFUL)
    const l = generateBreachLevel(careful, riskOf(PLANS.CAREFUL), seed)
    // Round nine: less any refuge the night supplied (dark, by definition).
    const own = l.stations.filter((s) => !(l.supplied ?? []).some((x) => x.cell === s.cell))
    expect(own).toHaveLength(1)
    expect(own[0]?.dark).toBe(false)
  })

})

describe('R39: the command centers you did not sit in (the builder lane\'s ask of 2026-12-17 10:22Z)', () => {
  it('each stands closed in the level: its cells block, its door cell is a dark refuge, and you are not born there', () => {
    const park = buildPark(PLANS.CAREFUL)
    const corner = Array.from({ length: 30 * 20 }, (_, i) => i as SiteCell).find((c) => buildingRefusals(park, 'bunker', c).length === 0)
    expect(corner).toBeDefined()
    const two = { ...park, otherCenters: [corner as SiteCell] }
    const level = generateBreachLevel(two, riskOf(PLANS.CAREFUL), seedOf(1))
    const door = buildingDoor(two, 'bunker', corner as SiteCell).inside
    expect(level.closedCenters).toEqual([{ corner, door, step: buildingDoor(two, 'bunker', corner as SiteCell).outside }])
    for (const c of buildingCells('bunker', corner as SiteCell)) expect(level.grid[c]).toBe(c === door ? 'bunker' : 'blocked')
    expect(level.geometry.safeZones).toContainEqual(expect.objectContaining({ kind: 'center', cell: door }))
    expect(level.bunker).toBe(park.bunker)
    expect(level.stations.map((s) => s.cell)).not.toContain(door)
  })
})

/**
 * R129 (6) (2026-12-18): "YOUR DETAIL 4/6 ALIVE" before anything had happened was read by three strangers
 * as two already lost. The level tells the view who the cut takes and when: the member in the room at
 * the grab, any other one at a time during the opening's `outside` beat.
 */
describe('R129 (6): the row of faces starts whole', () => {
  it("names each culled member once: the room's at the grab, the rest one at a time in the outside beat", () => {
    const level = generateWithDraws(buildPark(PLANS.THRILL_SEEKER), riskOf(PLANS.THRILL_SEEKER), seedOf(941131843), { ties: [], cull: [memberId(3), memberId(4), memberId(5)], strikeDistances: [12], memberRolls: [0.5] })
    const cuts = level.detail.cuts ?? []
    expect(cuts.map((c) => c.member).sort()).toEqual([...level.detail.culled].sort())
    expect(cuts.filter((c) => c.beat === 'grab')).toEqual(level.detail.inRoom === null ? [] : [{ member: level.detail.inRoom, beat: 'grab', seconds: 0 }])
    const outside = cuts.filter((c) => c.beat === 'outside').map((c) => c.seconds)
    expect(outside.length).toBeGreaterThan(0)
    for (const [i, t] of outside.entries()) {
      expect(t).toBeGreaterThan(i === 0 ? 0 : (outside[i - 1] as number))
      expect(t).toBeLessThan(OPENING.viewTurnSeconds)
    }
  })
})
