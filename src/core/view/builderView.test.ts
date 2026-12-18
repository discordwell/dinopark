/**
 * Unit `park-screens`: the builder's and the console's view models, pure and in Node. The screens
 * in src/game draw only what these return.
 *
 * Other units' functions run for real once they land; while one is still a stub it falls back to a
 * small stand-in (viewFallbacks.ts), so these tests check this unit's own work.
 */
import { describe, expect, vi } from 'vitest'
import type { BuildAct, OperationsAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { assetSpec, isAssetName } from '../../contract/asset-names.ts'
import { MONEY } from '../data/economy.ts'
import { FENCES, PARTS } from '../data/parts.ts'
import { DEFECTS, ROSTER, SEAT } from '../data/risk.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import { OPERATIONS } from '../data/operations.ts'
import { alarmId, cellCentreWorld, memberId, penId, seedOf, tickOf, viewId } from '../ids.ts'
import { newGame } from '../game.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { SPECIES } from '../data/species.ts'
import { cashOf, neighbours, penCells, penSide } from '../park/footprint.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import type { SeedAct } from '../../contract/game.ts'
import { checkCommand } from '../park/commands.ts'
import { advanceWhy, builderView, commandAt, drawnWalk, gateSide, penNumber, penPrice, runTo, walkMasks } from './builderView.ts'
import { allPenFacts, defectRoll, gapBetween, watchedPens } from '../park/facts.ts'
import { seatLines } from './advisor.ts'
import { consoleView } from './consoleView.ts'
import { IDLE_UI } from './screen.ts'

vi.mock('../park/commands.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../park/commands.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, checkCommand: f.orFallback(real.checkCommand, f.checkCommand), describeRefusal: f.orFallback(real.describeRefusal, f.describeRefusal) }
})
vi.mock('../park/regulation.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../park/regulation.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, regulationOverlay: f.orFallback(real.regulationOverlay, f.regulationOverlay) }
})
vi.mock('../ratings/rate.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../ratings/rate.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, ratePark: f.orFallback(real.ratePark, f.ratePark) }
})
vi.mock('../ratings/funding.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../ratings/funding.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, gateReport: f.orFallback(real.gateReport, f.gateReport), drill: f.orFallback(real.drill, f.drill), isBoltHole: f.orFallback(real.isBoltHole, f.isBoltHole) }
})
vi.mock('../ops/response.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../ops/response.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, teamRoute: f.orFallback(real.teamRoute, f.teamRoute), hurtChance: f.orFallback(real.hurtChance, f.hurtChance) }
})
vi.mock('./sounds.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('./sounds.ts')>()
  const f = await import('./viewFallbacks.ts')
  return { ...real, soundsFor: f.orFallback(real.soundsFor, f.soundsFor) }
})

const LIVE = true
const test = pending('park-screens', LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const build: BuildAct = { version: 1, seed: seedOf(1), act: 'build', park: { ...park, operations: null, ipo: null }, risk, round: 'seriesA' }

const opsAct = (ops: Partial<OperationsAct['ops']> = {}, p: OperationsAct['park'] = build.park as OperationsAct['park']): OperationsAct => ({
  version: 1,
  seed: seedOf(1),
  act: 'operations',
  park: p,
  risk,
  ops: { day: 2, lastDay: 6, phase: { phase: 'day', tickInDay: tickOf(100) }, speed: 1, alarms: [], schedule: [{ tick: tickOf(300), pen: penId(0) }], consoleBreaches: 1, replacing: [], ...ops },
})

describe('the builder view', () => {
  test('every placed thing is an entity with a unique key and a listed asset; cash is the park\'s', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const keys = v.entities.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const e of v.entities) expect(isAssetName(e.asset)).toBe(true)
    expect(v.cashM).toBeCloseTo(cashOf(park), 5)
    expect(v.route).toEqual(park.walk)
    expect(v.stops).toHaveLength(park.stops.length)
  })

  // Played by hand: the meadow was drawn 720 m square on a 720 by 480 m site, so the south edge the help
  // line names lay 120 m inside the green, and the bottom of the green gave no ghost.
  test('the meadow covers exactly the site, no more', () => {
    const ground = builderView(build, IDLE_UI.cursor, []).entities.find((e) => e.key === 'ground')
    const d = assetSpec('ground.park').size[2]
    // The entity layer stretches a tile to `length` along x and by `scale` along z.
    expect(ground?.length).toBeCloseTo(SITE.width * CELL_WORLD_METRES, 5)
    expect((ground?.scale ?? 0) * d).toBeCloseTo(SITE.height * CELL_WORLD_METRES, 5)
    expect(ground?.at.x).toBeCloseTo((SITE.width * CELL_WORLD_METRES) / 2, 5)
    expect(ground?.at.z).toBeCloseTo((SITE.height * CELL_WORLD_METRES) / 2, 5)
  })

  // Played by hand: the seed opened on most of a 720 m site, its two buildings small at the left edge.
  test('the view opens on what stands and the open ground beside it, and widens as the park grows', () => {
    const fresh = newGame(seedOf(1))
    if (fresh.act !== 'seed') throw new Error('a new game opens on the seed')
    const outline = (o: ReturnType<typeof builderView>['opening']) => {
      if ('min' in o) throw new Error('the builder frames an outline')
      return o
    }
    const seed = outline(builderView(fresh, IDLE_UI.cursor, []).opening)
    const built = outline(builderView(build, IDLE_UI.cursor, []).opening)
    // Inside a convex outline: on the same side of every edge (the hull runs one way round).
    const inside = (o: typeof seed, p: { x: number; z: number }) => {
      const sides = o.map((a, i) => {
        const b = o[(i + 1) % o.length]!
        return Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x))
      })
      return sides.every((k) => k >= 0) || sides.every((k) => k <= 0)
    }
    const room = PLAN_LOOK.openingRoomCells.beforePens * CELL_WORLD_METRES
    for (const kind of ['visitorCenter', 'lab'] as const) {
      const at = cellCentreWorld(fresh.park[kind], CELL_WORLD_METRES)
      expect(inside(seed, at)).toBe(true)
      expect(inside(seed, { x: at.x - room / 2, z: at.z - room / 2 })).toBe(true)
    }
    // Two buildings and the room for a pen: well under a third of the site.
    const area = (o: typeof seed) => Math.abs(o.reduce((sum, a, i) => sum + (a.x * o[(i + 1) % o.length]!.z - o[(i + 1) % o.length]!.x * a.z), 0)) / 2
    expect(area(seed)).toBeLessThan((SITE.width * SITE.height * CELL_WORLD_METRES ** 2) / 3)
    for (const o of [seed, built]) {
      for (const p of o) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.z).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(SITE.width * CELL_WORLD_METRES)
        // The way in, beyond the south edge, by one cell.
        expect(p.z).toBeLessThanOrEqual((SITE.height + 1) * CELL_WORLD_METRES)
      }
      const hall = cellCentreWorld(fresh.park.visitorCenter, CELL_WORLD_METRES)
      expect(inside(o, { x: hall.x, z: (SITE.height + 0.5) * CELL_WORLD_METRES }), 'the gate before the hall').toBe(true)
    }
    expect(area(built)).toBeGreaterThan(area(seed))
    // Everything that stands is inside what the view frames.
    for (const p of build.park.pens) for (const c of penCells(p)) expect(inside(built, cellCentreWorld(c, CELL_WORLD_METRES))).toBe(true)
    for (const c of build.park.walk) expect(inside(built, cellCentreWorld(c, CELL_WORLD_METRES))).toBe(true)
  })

  // R39: the owner's purple glow marks the command center the player occupies; the screens draw it from this field.
  test('the command center stands where it was placed, and the player occupies it from the moment it stands', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    expect(build.park.bunker).not.toBeNull()
    const at = cellCentreWorld(build.park.bunker!, CELL_WORLD_METRES)
    expect(v.commandCenters).toHaveLength(1)
    expect(v.commandCenters[0]).toMatchObject({ x: at.x, z: at.z, occupied: true })
    expect(consoleView(opsAct(), []).commandCenters).toEqual(v.commandCenters)
    expect(builderView({ ...build, park: { ...build.park, bunker: null } }, IDLE_UI.cursor, []).commandCenters).toEqual([])
  })

  // The picked look's grid (brochure.md): three bays a cell edge, the gate in place of one, the pen's number on gate and ground.
  test('a pen is laid as the look lays one: whole bays round it, the gate in the middle bay of the cell its gate cell faces, its number on gate and ground', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const facts = allPenFacts(build.park, build.risk)
    const numbers = new Set<number>()
    for (const pen of build.park.pens) {
      const n = penNumber(pen.id)
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(99)
      numbers.add(n)
      const mine = v.entities.filter((e) => e.key.startsWith(`pen:${pen.id}:`))
      const gate = mine.find((e) => e.asset === 'gate.pen')!
      expect(gate.variant).toBe(n)
      expect(mine.find((e) => e.asset === 'ground.pen')!.variant).toBe(n)
      const bay = assetSpec(FENCES[pen.tier].asset).size[0]
      const fences = mine.filter((e) => e.asset === FENCES[pen.tier].asset)
      // Every run is whole bays, and the runs and the gate together go once round the pen.
      for (const f of fences) expect(Math.abs((f.length ?? 0) / bay - Math.round((f.length ?? 0) / bay))).toBeLessThan(1e-9)
      const side = penSide(pen) * CELL_WORLD_METRES
      expect(fences.reduce((sum, f) => sum + (f.length ?? 0), 0) + bay).toBeCloseTo(4 * side, 6)
      // The gate stands on the fence line between the gate cell and the pen cell it faces, in that cell edge's middle bay.
      const door = gateSide(pen, facts.get(pen.id)!.gate)!
      expect(door).not.toBeNull()
      const g = cellCentreWorld(facts.get(pen.id)!.gate, CELL_WORLD_METRES)
      const toward = door.side === 'north' || door.side === 'south' ? 'z' : 'x'
      const along = toward === 'z' ? 'x' : 'z'
      expect(gate.at[along]).toBeCloseTo(g[along], 6)
      expect(Math.abs(gate.at[toward] - g[toward])).toBeCloseTo(CELL_WORLD_METRES / 2, 6)
    }
    expect(numbers.size).toBe(build.park.pens.length)
  })

  test('walk tiles join their neighbours by the look\'s masks (north 1, east 2, south 4, west 8)', () => {
    const masks = walkMasks(build.park)
    const v = builderView(build, IDLE_UI.cursor, [])
    const walk = new Set(build.park.walk)
    for (const c of build.park.walk) {
      const tile = v.entities.find((e) => e.key === `walk:${c}`)!
      expect(tile.variant).toBe(masks.get(c))
      const x = c % SITE.width
      const y = Math.floor(c / SITE.width)
      const has = (i: number, j: number) => walk.has((j * SITE.width + i) as typeof c)
      const m = masks.get(c)!
      // Walk on a side always joins; the rest join only buildings, stations and viewing points.
      if (has(x, y - 1)) expect(m & 1).toBe(1)
      if (has(x + 1, y)) expect(m & 2).toBe(2)
      if (has(x, y + 1)) expect(m & 4).toBe(4)
      if (has(x - 1, y)) expect(m & 8).toBe(8)
    }
    // The walk leaves the visitor center: its first cell joins the hall.
    expect(masks.get(build.park.walk[0]!)).not.toBe(0)
  })

  test('a run of water or ridge cells reads as one river or one bluff: each tile joins its own kind (the look\'s masks)', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const terrain = build.park.terrain
    let joined = 0
    terrain.forEach((t, i) => {
      if (t !== 'water' && t !== 'ridge') return
      const tile = v.entities.find((e) => e.key === `terrain:${i}`)!
      expect(tile.asset).toBe(t === 'water' ? 'ground.water' : 'ground.ridge')
      const x = i % SITE.width
      const y = Math.floor(i / SITE.width)
      const same = (a: number, b: number) => a >= 0 && b >= 0 && a < SITE.width && b < SITE.height && terrain[b * SITE.width + a] === t
      const want = (same(x, y - 1) ? 1 : 0) | (same(x + 1, y) ? 2 : 0) | (same(x, y + 1) ? 4 : 0) | (same(x - 1, y) ? 8 : 0)
      expect(tile.variant).toBe(want)
      if (want !== 0) joined++
    })
    expect(joined).toBeGreaterThan(0)
  })

  test('a forest outside the pens stands on its floor', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const penned = new Set(build.park.pens.flatMap(penCells))
    const forests = build.park.terrain.flatMap((t, i) => (t === 'forest' ? [i] : []))
    expect(forests.length).toBeGreaterThan(0)
    for (const c of forests) {
      const floor = v.entities.find((e) => e.key === `terrain:${c}`)
      if (penned.has(c as never)) expect(floor).toBeUndefined()
      else expect(floor?.asset).toBe('ground.forest')
    }
  })

  // Seen in play: a pen's one tree stood in the pool the look prints across the north of the paddock.
  test('a tree kept in a pen stands on its dry ground, south of the pool', () => {
    // Every cell forest, so every pen keeps trees.
    const wooded: BuildAct = { ...build, park: { ...build.park, terrain: build.park.terrain.map(() => 'forest' as const) } }
    const v = builderView(wooded, IDLE_UI.cursor, [])
    let kept = 0
    for (const pen of wooded.park.pens) {
      const cells = new Set(penCells(pen).map(String))
      const z0 = (pen.corner - (pen.corner % SITE.width)) / SITE.width * CELL_WORLD_METRES
      for (const e of v.entities.filter((e) => /^terrain:\d+:tree:/.test(e.key) && cells.has(e.key.split(':')[1]!))) {
        kept++
        expect((e.at.z - z0) / (penSide(pen) * CELL_WORLD_METRES)).toBeGreaterThan(PLAN_LOOK.pondReach)
      }
    }
    expect(kept).toBeGreaterThan(0)
  })

  test('the look\'s dressing never stands on a cell anything is built on, and building on a cell clears it', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const trees = v.entities.filter((e) => /^walk:\d+:tree:[a-z]+$/.test(e.key))
    expect(trees.length).toBeGreaterThan(0)
    for (const t of trees) {
      const cell = Math.floor(t.at.z / CELL_WORLD_METRES) * SITE.width + Math.floor(t.at.x / CELL_WORLD_METRES)
      expect(build.park.terrain[cell]).toBe('open')
      expect(build.park.walk.includes(cell as never)).toBe(false)
      expect(build.park.pens.some((p) => penCells(p).includes(cell as never))).toBe(false)
    }
  })

  test('each pen is on the plan with its square, tier and the key of its animal', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    expect(v.pens).toHaveLength(park.pens.length)
    for (const plan of v.pens) {
      const pen = park.pens.find((p) => p.id === plan.pen)!
      expect(plan.span).toBe(penSide(pen) * CELL_WORLD_METRES)
      expect(plan.tier).toBe(pen.tier)
      expect(v.entities.some((e) => e.key === plan.animal)).toBe(true)
    }
  })

  // Played by hand: the seed round offered the guest walk, and every cell refused it for the round.
  test('the palette offers only what the round accepts, and says why it shuts the rest', () => {
    const seed: SeedAct = { version: 1, seed: seedOf(1), act: 'seed', park: build.park, risk }
    const penCell = cell(park.pens[0]!.corner % 30 + 1, Math.floor(park.pens[0]!.corner / 30) + 1)
    for (const state of [seed, build]) {
      const round = state.act === 'seed' ? 'seed' : 'seriesA'
      for (const entry of builderView(state, IDLE_UI.cursor, []).palette) {
        expect(entry.allowed).toBe(entry.why === null)
        for (const hover of [penCell, park.walk[3]!, cell(1, 18)]) {
          const at = commandAt(state.park, { ...IDLE_UI.cursor, tool: entry.tool, hover })
          // What a removal refuses depends on the thing under it, not on the round.
          if (!at || at.command.kind === 'remove') continue
          const check = checkCommand(state.park, risk, at.command, round)
          const notNow = !check.ok && check.refusals.some((r) => r.code === 'notNow')
          if (entry.allowed) expect(notNow, `${round}: ${entry.label}`).toBe(false)
        }
      }
    }
    const walk = builderView(seed, IDLE_UI.cursor, []).palette.find((e) => e.tool.tool === 'walk')
    expect(walk?.allowed).toBe(false)
    expect(walk?.why).toBeTruthy()
  })

  test('an accepted ghost says what the park would be after it; a refused one says nothing', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const cursor = { ...IDLE_UI.cursor, tool: { tool: 'station' } as const, hover: cell(1, 18) }
    const ghost = builderView(build, cursor, []).ghost
    if (ghost?.ok) {
      expect(ghost.after?.valuationM).toBeLessThan(v.ratings.valuationM)
    }
    const refused = builderView(build, { ...IDLE_UI.cursor, tool: { tool: 'pen', species: 'gallimimus' }, hover: cell(11, 4) }, []).ghost
    expect(refused?.ok).toBe(false)
    expect(refused?.after).toBeNull()
  })

  test('the regulation overlay shows when asked, quoting the owner\'s sentence', () => {
    const v = builderView(build, { ...IDLE_UI.cursor, showRegulation: true }, [])
    expect(v.regulation?.sentence).toBe('Regulations require a security station located within 500m of all public areas.')
  })

  test('r36: the regulation overlay is hidden until the player asks for it', () => {
    expect(builderView(build, IDLE_UI.cursor, []).regulation).toBeNull()
  })

  test('a pen ghost over a touching cell is refused with sentences', () => {
    const cursor = { ...IDLE_UI.cursor, tool: { tool: 'pen', species: 'gallimimus' } as const, hover: cell(11, 4) }
    const ghost = builderView(build, cursor, []).ghost
    expect(ghost?.ok).toBe(false)
    expect(ghost?.refusals.length).toBeGreaterThan(0)
    expect(ghost?.why).toHaveLength(ghost?.refusals.length ?? -1)
    expect(ghost?.why.every((s) => s.length > 0)).toBe(true)
  })

  test('no ghost with the inspect tool or off the site', () => {
    expect(builderView(build, { ...IDLE_UI.cursor, hover: cell(3, 3) }, []).ghost).toBeNull()
    expect(builderView(build, { ...IDLE_UI.cursor, tool: { tool: 'station' }, hover: null }, []).ghost).toBeNull()
  })

  test('r12: each pen is fenced in its tier\'s asset all round, and r13 has a gate', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    for (const pen of park.pens) {
      const fences = v.entities.filter((e) => e.key.startsWith(`pen:${pen.id}:fence:`))
      // Four sides; the gate's side is two runs either side of the gate.
      expect(fences).toHaveLength(5)
      for (const f of fences) {
        expect(f.asset).toBe(FENCES[pen.tier].asset)
        // Still, so the plan lays them as whole bays (the look's three a cell edge).
        expect(f.clip).toBe(null)
      }
      expect(v.entities.some((e) => e.key === `pen:${pen.id}:gate` && e.asset === 'gate.pen')).toBe(true)
    }
  })

  test('R39: every command center is drawn, the glow on the one occupied, its watch reaching SEAT.watchCells', () => {
    const spare = cell(2, 2)
    const two = { ...build, park: { ...build.park, otherCenters: [spare] } }
    const v = builderView(two, IDLE_UI.cursor, [])
    expect(v.commandCenters.map((c) => [c.corner, c.occupied])).toEqual([[build.park.bunker, true], [spare, false]])
    expect(v.entities.some((e) => e.key === `center:${spare}`)).toBe(true)
    expect(v.commandCenters[0]!.watchMetres).toBeCloseTo(SEAT.watchCells * CELL_WORLD_METRES + v.commandCenters[0]!.span / 2, 9)
    // The look tool over the spare one moves in, and names it.
    const look = builderView(two, { ...IDLE_UI.cursor, hover: spare }, [])
    expect(look.ghost?.ok).toBe(true)
    expect(commandAt(two.park, { ...IDLE_UI.cursor, hover: spare })?.command).toEqual({ kind: 'occupy', corner: spare })
    expect(look.hoverName).toBe(PARTS.bunker.name)
  })

  test('R78, found by the second first-timer: a shut "Open the park" says why in a few words, naming the pen', () => {
    const view = build.park.views[0]!
    const pen = build.park.pens.find((p) => p.id === view.pen)!
    const name = `${SPECIES[pen.species].name.toLowerCase()} ${String(penNumber(pen.id)).padStart(2, '0')}`
    expect(advanceWhy(build.park, { code: 'stopNotReached', view: view.id })).toBe(`The walk misses the ${name}'s viewing point`)
    expect(advanceWhy(build.park, { code: 'missing', what: 'strongpoint' })).toBe('Needs a strongpoint')
  })

  test('found by the second first-timer: a glass tunnel click on a pen in line with the walk lays the glass right across it', () => {
    const thrill = buildPark(PLANS.THRILL_SEEKER)
    // The thrill-seeker's walk led to (11, 13), at the dilophosaurus pen's west fence (as in commands.test.ts).
    const lead: ParkState = { ...thrill, rounds: [...thrill.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }], walk: [...thrill.walk, cell(10, 16), cell(10, 15), cell(10, 14), cell(10, 13), cell(11, 13)] }
    const at = commandAt(lead, { ...IDLE_UI.cursor, tool: { tool: 'glass' }, hover: cell(13, 13) })
    expect(at?.cells).toEqual([cell(12, 13), cell(13, 13), cell(14, 13)])
    expect(checkCommand(lead, riskOf(PLANS.THRILL_SEEKER), at!.command, 'seriesA')).toMatchObject({ ok: true })
  })

  test('found by play: a strongpoint in hand shows every corner it would go, and a station in hand shows the coverage', () => {
    const held = { ...IDLE_UI.cursor, tool: { tool: 'building', building: 'strongpoint' } } as const
    const unbuilt: BuildAct = { ...build, park: { ...build.park, strongpoint: null } }
    const fits = builderView(unbuilt, held, []).fits
    expect(fits.length).toBeGreaterThan(0)
    for (const corner of fits) expect(checkCommand(unbuilt.park, build.risk, { kind: 'placeBuilding', building: 'strongpoint', corner }, 'seriesA')).toMatchObject({ ok: true })
    expect(builderView(build, held, []).fits).toEqual([])
    expect(builderView(build, IDLE_UI.cursor, []).fits).toEqual([])
    expect(builderView(build, { ...IDLE_UI.cursor, tool: { tool: 'station' } }, []).regulation).not.toBeNull()
    expect(builderView(build, { ...IDLE_UI.cursor, tool: { tool: 'station' }, showRegulation: true }, []).regulation).toBeNull()
  })

  test('found by play (round five: "The walk in the way" on several probes): a station in hand washes the open cells beside the walk where it fits', () => {
    const fits = builderView(build, { ...IDLE_UI.cursor, tool: { tool: 'station' } }, []).fits
    expect(fits.length).toBeGreaterThan(0)
    const walk = new Set(build.park.walk)
    for (const c of fits) {
      expect(walk.has(c)).toBe(false)
      const check = checkCommand(build.park, build.risk, { kind: 'placeStation', cell: c }, 'seriesA')
      expect(check.ok || check.refusals.every((r) => r.code === 'cannotAfford')).toBe(true)
    }
    // Every free cell that touches the walk is in it.
    const beside = build.park.walk.flatMap(neighbours).filter((c) => !walk.has(c) && checkCommand(build.park, build.risk, { kind: 'placeStation', cell: c }, 'seriesA').ok)
    for (const c of beside) expect(fits).toContain(c)
  })

  test('found by play: a viewing point as near two pens faces the one nobody sees yet', () => {
    const thrill = buildPark(PLANS.THRILL_SEEKER)
    const [seen, unseen] = thrill.pens
    const park: ParkState = { ...thrill, views: thrill.views.filter((v) => v.pen === seen!.id) }
    const ties = Array.from({ length: SITE.width * SITE.height }, (_, i) => cell(i % SITE.width, Math.floor(i / SITE.width)))
      .filter((c) => gapBetween([c], penCells(seen!)) === gapBetween([c], penCells(unseen!)) && park.pens.every((p) => gapBetween([c], penCells(p)) >= gapBetween([c], penCells(seen!))))
    expect(ties.length).toBeGreaterThan(0)
    for (const c of ties) {
      const at = commandAt(park, { ...IDLE_UI.cursor, tool: { tool: 'view', kind: 'platform' }, hover: c })
      expect(at?.command).toMatchObject({ kind: 'placeView', pen: unseen!.id })
    }
  })

  test('R85: a drag with the walk tool lays what it crossed less the walk at either end, so it may start beside any walk cell', () => {
    const walk = build.park.walk
    const a = walk[2] as SiteCell
    const off = [cell(0, 0), cell(1, 0)] as SiteCell[]
    expect(off.some((c) => walk.includes(c))).toBe(false)
    expect(drawnWalk(walk, [walk[1] as SiteCell, a, ...off, walk[5] as SiteCell])).toEqual(off)
    expect(drawnWalk(walk, off)).toEqual(off)
    expect(drawnWalk(walk, [a, walk[3] as SiteCell])).toEqual([])
  })

  test('found by a first-timer: the walk tool on the walk takes it back to there, so a loop can turn to a new pen', () => {
    const walk = build.park.walk
    const at = 3
    const cell = walk[at] as SiteCell
    const back = commandAt(build.park, { ...IDLE_UI.cursor, tool: { tool: 'walk' }, hover: cell })
    expect(back?.command).toEqual({ kind: 'trimWalk', count: walk.length - 1 - walk.lastIndexOf(cell) })
    expect(builderView(build, IDLE_UI.cursor, []).walkState).toBe('closed')
    expect(builderView({ ...build, park: { ...build.park, walk: walk.slice(0, at + 1) } }, IDLE_UI.cursor, []).walkState).toBe('open')
    expect(builderView({ ...build, park: { ...build.park, walk: [] } }, IDLE_UI.cursor, []).walkState).toBe('none')
  })

  test('R39: a pen the seat watches is marked, with any defect it found', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    const watched = new Set(watchedPens(build.park).map((p) => p.id))
    for (const pen of v.pens) {
      expect(pen.watched).toBe(watched.has(pen.pen))
      expect(pen.defectFound).toBe(watched.has(pen.pen) && defectRoll(build.park.mapSeed, pen.pen) < DEFECTS.chance)
    }
  })

  test('R39: the advisor calls a seat by the animals risky in one line, and says nothing for a seat far off', () => {
    const near = builderView(build, IDLE_UI.cursor, [])
    const far = cell(2, 2)
    expect(watchedPens(build.park, far)).toEqual([])
    const afar = builderView({ ...build, park: { ...build.park, bunker: far, otherCenters: [build.park.bunker as SiteCell] } }, IDLE_UI.cursor, [])
    const lines = seatLines(afar, near)
    expect(lines[0]?.text).toMatch(/^Right next to the [a-z. ]+\? Risky, boss\./)
    expect(lines).toHaveLength(1)
    expect(seatLines(near, afar)).toEqual([])
    expect(seatLines(near, near)).toEqual([])
    expect(lines.every((l) => !ROSTER.some((name) => l.text.includes(name)))).toBe(true)
  })

  test('r4, R34: the seed round offers only starter pens and no building; the game placed its two', () => {
    const seed = builderView({ version: 1, seed: seedOf(1), act: 'seed', park: { ...build.park, pens: [], bunker: null, strongpoint: null }, risk: { acts: [] } }, IDLE_UI.cursor, [])
    expect(seed.round).toBe('seed')
    const allowed = seed.palette.filter((p) => p.allowed)
    expect(allowed.some((p) => p.tool.tool === 'pen' && p.tool.species === 'tyrannosaurus')).toBe(false)
    expect(allowed.some((p) => p.tool.tool === 'pen' && p.tool.species === 'gallimimus')).toBe(true)
    expect(allowed.some((p) => p.tool.tool === 'building')).toBe(false)
    expect(seed.palette.some((p) => p.tool.tool === 'building' && (p.tool.building as string) === 'visitorCenter')).toBe(false)
    expect(seed.advance.label).toBe('Present the demo')
  })

  test('r15: a predator with herbivores in range is hungry on its own pen, and nothing links pens across the park', () => {
    const near: ParkState = { ...build.park, pens: [{ id: penId(0), species: 'velociraptor', corner: cell(2, 2), tier: 1, dve: 0 }, { id: penId(1), species: 'gallimimus', corner: cell(7, 2), tier: 1, dve: 0 }], views: [], stops: [], keeperTunnels: [] }
    const hungry = (p: ParkState) => builderView({ ...build, park: p, risk: { acts: [] } }, IDLE_UI.cursor, []).pens.filter((x) => x.hungry).map((x) => x.pen)
    expect(hungry(near)).toEqual([penId(0)])
    const far: ParkState = { ...near, pens: near.pens.map((p) => (p.id === penId(1) ? { ...p, corner: cell(20, 2) } : p)) }
    expect(hungry(far)).toEqual([])
  })

  test('r18: the walk tool extends along a straight run from the walk\'s end', () => {
    const end = park.walk[park.walk.length - 1]
    expect(end).toBeDefined()
    expect(runTo([cell(3, 3)], cell(3, 6))).toEqual([cell(3, 4), cell(3, 5), cell(3, 6)])
    expect(runTo([cell(3, 3)], cell(5, 6))).toEqual([cell(5, 6)])
    expect(runTo([], cell(5, 6))).toEqual([cell(5, 6)])
  })

  test('stops follow the order the player set, with each moment\'s thrill', () => {
    const v = builderView(build, IDLE_UI.cursor, [])
    expect(v.stops.map((s) => s.view)).toEqual(park.stops)
    expect(v.stops.map((s) => s.order)).toEqual(park.stops.map((_, i) => i))
    for (const s of v.stops) {
      expect(park.walk).toContain(s.cell)
      const m = v.ratings.moments.find((x) => x.view === s.view)
      expect(s.thrill).toBe(m?.thrill ?? 0)
    }
  })

  test('R98: a shut main button names the part it waits for, so the palette lights that part and not a sentence', () => {
    const v = builderView({ ...build, park: { ...build.park, bunker: null } }, IDLE_UI.cursor, [])
    expect(v.advance.label).toBe('Open the park')
    expect(v.advance.lacks).toEqual({ tool: 'building', building: 'bunker' })
    expect(v.palette.some((e) => e.tool.tool === 'building' && e.tool.building === 'bunker')).toBe(true)
    expect(builderView(build, IDLE_UI.cursor, []).advance.lacks).toBeNull()
    // The seed's demo waits for an animal: the button shows the first the palette offers, and that row is lit.
    const seed = builderView(newGame(seedOf(1)) as SeedAct, IDLE_UI.cursor, [])
    expect(seed.advance.lacks?.tool).toBe('pen')
    expect(seed.palette.find((e) => e.shown && e.tool.tool === 'pen')?.tool).toEqual(seed.advance.lacks)
  })

  test('r56: between operations days the builder runs the rebuild round', () => {
    const v = builderView(opsAct({ phase: { phase: 'betweenDays' } }), IDLE_UI.cursor, [])
    expect(v.round).toBe('betweenDays')
    expect(v.advance.refusals).toEqual([])
  })
})

describe('the console view', () => {
  test('day, alarms and the gate come from the operations act', () => {
    const act: OperationsAct = {
      version: 1,
      seed: seedOf(1),
      act: 'operations',
      park: build.park as OperationsAct['park'],
      risk,
      ops: { day: 2, lastDay: 6, phase: { phase: 'day', tickInDay: tickOf(100) }, speed: 1, alarms: [], schedule: [{ tick: tickOf(300), pen: penId(0) }], consoleBreaches: 1, replacing: [] },
    }
    const v = consoleView(act, [])
    expect(v.day).toBe(2)
    expect(v.lastDay).toBe(6)
    expect(v.alarms).toEqual([])
    expect(v.gate.gate).toBe('ipo')
    expect(v.canRingBell).toBe(false)
  })

  test('r53: an animal stunned in operations shows the stunned clip in its pen; others stay idle', () => {
    // The thrill-seeker fixture's operations stun the stegosaurus (pen 0) on day 2.
    const v = consoleView(opsAct({}, park as OperationsAct['park']), [])
    expect(v.entities.find((e) => e.key === 'pen:0:animal')?.clip).toBe('stunned')
    const unstunned = consoleView(opsAct(), [])
    expect(unstunned.entities.find((e) => e.key === 'pen:0:animal')?.clip).toBe('idle')
  })

  test('r49, R9: a loose alarm lists the stations that can go, nearest first, at one cell a second', () => {
    const v = consoleView(opsAct({ alarms: [{ id: alarmId(0), pen: penId(2), day: 2, startedTick: tickOf(40), state: { phase: 'loose' } }] }), [])
    const alarm = v.alarms[0]
    expect(alarm?.phase).toBe('loose')
    expect(alarm?.secondsLoose).toBeCloseTo(2, 5)
    expect(alarm?.options.length).toBeGreaterThan(0)
    const lengths = alarm?.options.map((o) => o.pathCells) ?? []
    expect([...lengths].sort((a, b) => a - b)).toEqual(lengths)
    for (const o of alarm?.options ?? []) expect(o.seconds).toBeCloseTo(o.pathCells / OPERATIONS.teamCellsPerSecond, 9)
    // No marker floats over it: the day draws the breakout itself, from `out` (the fourth stranger saw "only the red 'loose' tag").
    expect(v.entities.some((e) => e.asset === 'marker.incident' || e.asset === 'marker.team')).toBe(false)
    expect(alarm?.out).toEqual({ x: alarm?.x, y: alarm?.y })
    expect(alarm?.team).toBeNull()
  })

  test('R9: a responding team is drawn on its route, from its station, with the member it took', () => {
    const station = park.stations[0]
    if (station === undefined) throw new Error('the fixture has a station')
    const team = { station, rounds: 'stun' as const, member: memberId(2), route: [station, cell(9, 9), cell(9, 10)], progressCells: 1.5 }
    const v = consoleView(opsAct({ alarms: [{ id: alarmId(3), pen: penId(0), day: 2, startedTick: tickOf(10), state: { phase: 'responding', team } }] }), [])
    const sent = v.alarms[0]?.team
    expect(sent?.route[0]).toEqual(cellCentreWorld(station, CELL_WORLD_METRES))
    expect(sent?.progress).toBe(1.5)
    expect(sent?.member).toBe(2)
    expect(sent?.rounds).toBe('stun')
    expect(v.alarms[0]?.options).toEqual([])
  })

  test('between days: start the next day, or ring the bell after the last (r46, r56)', () => {
    const mid = consoleView(opsAct({ phase: { phase: 'betweenDays' }, day: 3 }), [])
    expect([mid.canRebuild, mid.canStartDay, mid.canRingBell, mid.dayProgress]).toEqual([true, true, false, null])
    const last = consoleView(opsAct({ phase: { phase: 'betweenDays' }, day: 6 }), [])
    expect([last.canStartDay, last.canRingBell]).toEqual([false, true])
    const running = consoleView(opsAct(), [])
    expect([running.canRebuild, running.canStartDay]).toEqual([false, false])
    expect(running.dayProgress).toBeGreaterThan(0)
  })


})

