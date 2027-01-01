/** His keepers' tunnels by night (place/below.ts): square by square where he laid them, one walks all of them, and nobody over one is in it. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import type { LandBelow } from '../../contract/land.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { LaidByDay, ParkState } from '../../contract/park.ts'
import { areaAct } from '../areas/acts.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { LAND } from '../data/land.ts'
import { HEIGHTS } from '../data/ground.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { below, feetOf, fitsAt, floorAt, groundAt, moveBody, worldOf } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { laidByDay, yardHouse } from '../frontback/meadow.ts'
import { W, cheb } from '../frontback/park.ts'
import { cellAt, cellCentreWorld } from '../ids.ts'
import { floorBelow, floorOfPiece, halfOfGrate, lampsBelow, rampOf } from './place/below.ts'
import { shutBy } from './place/site.ts'
import { fromSegment } from './place/route.ts'
import { netOf, nodeNear } from '../ground/ways.ts'

interface Zone { readonly id: string; readonly level: BreachLevel; readonly dug: LandBelow; readonly squares: readonly number[]; readonly fourWays: number }
const zones: Zone[] = []
/** The grates a trodden way goes by, and the pieces of tunnel under a gate of a zone: what lay amiss till 2026-12-31. */
const besideATrack = ({ level, dug }: Zone): number => dug.grates.filter((g) => level.land!.ways.some((w) => w.kind === 'track' && w.at.some((p, i) => i > 0 && fromSegment(w.at[i - 1]!, p, g.at) < 3))).length
const underAGate = ({ level, dug }: Zone): number => dug.tunnels.filter((t) => t.id.includes(':to:') && level.geometry.colliders.some((c) => c.id.startsWith('way:gate:') && signedDistance(c.shape, mid(t.a, t.b, 0.5)).distance < 3)).length
/** The yards' squares whose tunnels go on by all four sides: they had no arch till 2026-12-31, and nobody got out of the tunnels of that yard but by a pen (island 6's landing). */
const onByAllFour = ({ fourWays }: Zone): number => fourWays
/** With a tunnel dug by hand from every side of the landing's first yard: he seldom lays one so himself. */
function dugAllRound(isle: Isle): Isle {
  const { id, site } = isle.areas[0]!, yard = laidByDay(site).tunnels!.find((t) => t.mouth === true)!.cell as number
  const dug = [yard - W, yard + 1, yard + W, yard - 1].reduce((now, c) => { const out = areaAct(now, { do: 'site', area: id, action: { type: 'dig', put: [c as SiteCell], take: [] } }); return out.ok ? out.isle : now }, { ...isle, cashM: 1e5 })
  return { ...dug, cashM: isle.cashM }
}
/** And with one dug by hand from his tunnels to the gate of the landing, and under it, along the row and then the column: with the triceratops a tenth dearer none of twelve islands had a tunnel under a gate (2027-01-01). */
function dugToTheGate(isle: Isle): Isle {
  const { id, site } = isle.areas[0]!, { at } = layLeg(isle, startJourney(isle)).level.way!.town.gate, to = Math.floor(at.z / M) * W + Math.floor(at.x / M), his = laidByDay(site).tunnels!.map((t) => t.cell as number)
  for (const from of [...his].sort((a, b) => cheb(a, to) - cheb(b, to))) {
    const put: SiteCell[] = []
    for (let c = from; c !== to;) { c += c % W !== to % W ? Math.sign((to % W) - (c % W)) : Math.sign(to - c) * W; if (!his.includes(c)) put.push(c as SiteCell) }
    const out = areaAct({ ...isle, cashM: 1e5 }, { do: 'site', area: id, action: { type: 'dig', put, take: [] } })
    if (out.ok) return { ...out.isle, cashM: isle.cashM }
  }
  return isle
}
const all = (of: (z: Zone) => number): number => zones.reduce((n, z) => n + of(z), 0)
beforeAll(() => {
  // Island after island till there is enough to ask, and both of those among it; a tunnel beside a track is rare, and one under a gate is dug in the first.
  for (let seed = 21; seed < 45 && !(zones.length > 9 && all((z) => z.dug.doors.length) > 15 && all((z) => z.dug.grates.length) > 15 && all(besideATrack) > 0 && all(underAGate) > 0); seed++) {
    const his = playIsle(seed, landingZoo(seed), 'sensible', 14, { keepers: 'tunnel' }).isle, isle = zones.length === 0 ? dugToTheGate(dugAllRound(his)) : his, j = startJourney(isle)
    for (const [n, area] of j.areas.entries()) {
      const { level, park } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }), dug = level.land?.below
      if (dug !== undefined) zones.push({ id: `${seed} ${area}`, level, dug, squares: park.laid!.tunnels!.map((t) => t.cell), fourWays: park.laid!.tunnels!.filter((t) => t.mouth === true && t.joins === 15).length })
    }
  }
}, 600_000)

const mid = (p: readonly [number, number, number], q: readonly [number, number, number], t: number): { x: number; z: number; y: number } => ({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, y: p[2] + (q[2] - p[2]) * t })
/** Under the crown of an arch, past its bars, where the ramp begins. */
const underCrown = (dug: LandBelow, p: Vec2): boolean => dug.mouths.some((m) => distance(m.at, p) < 0.5 && (p.x - m.at.x) * m.out.x + (p.z - m.at.z) * m.out.z > 0)
/** Every place a metre apart along the pieces of a zone. */
const along = (dug: LandBelow): { x: number; z: number; y: number }[] => dug.tunnels.flatMap((t) => { const n = Math.max(1, Math.round(distance({ x: t.a[0], z: t.a[1] }, { x: t.b[0], z: t.b[1] }))); return Array.from({ length: n + 1 }, (_, i) => mid(t.a, t.b, i / n)).filter((p) => !underCrown(dug, p)) })

describe('his tunnels by night', () => {
  it('lie under every square he laid them on, and nowhere else', () => {
    expect(zones.length).toBeGreaterThan(3)
    for (const { id, dug, squares } of zones) expect([...new Set(dug.tunnels.map((t) => t.cell as number))].sort((a, b) => a - b), id).toEqual([...squares].sort((a, b) => a - b))
  })

  it('have ground over them everywhere, as thick as it is to be at the least, but where one comes up to a door', () => {
    for (const { id, level, dug } of zones) {
      const doors = new Set(dug.doors.map((d) => d.cell as number)), thin: string[] = []
      for (const t of dug.tunnels) if (!doors.has(t.cell)) for (const k of [0.05, 0.5, 0.95]) { const p = mid(t.a, t.b, k), over = groundAt(level, p) - (p.y + LAND.tunnel.high); if (over < LAND.tunnel.cover.thin - 0.12 && !underCrown(dug, p)) thin.push(`${t.id} ${over.toFixed(2)}`) }
      expect(thin, id).toEqual([])
    }
  })

  it('are walked from every yard to every door on foot, a step at a time, and out at the door into the pen', () => {
    let doors = 0
    expect(all(onByAllFour), "yards' squares with a tunnel on every side").toBeGreaterThan(0)
    for (const { id, level, dug } of zones) {
      const w = worldOf(level), key = (p: Vec2): string => `${Math.round(p.x * 2)},${Math.round(p.z * 2)}`, seen = new Set<string>(), left: { at: Vec2; feet: number }[] = []
      for (const m of dug.mouths) {
        // Behind the bars; and before them the ramp comes down to the same floor.
        const inside = { x: m.at.x - m.out.x * 0.6, z: m.at.z - m.out.z * 0.6 }, foot = { x: m.at.x + m.out.x * 0.4, z: m.at.z + m.out.z * 0.4 }
        left.push({ at: inside, feet: m.y })
        expect(Math.abs(groundAt(level, foot) - m.y), `${id} the foot of the ramp`).toBeLessThan(0.5)
      }
      // By the same step a body takes, half a metre each way.
      while (left.length > 0) {
        const { at, feet } = left.pop()!
        for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) {
          const to = { x: at.x + dx, z: at.z + dz }
          if (seen.has(key(to))) continue
          const got = moveBody(w, at, feet, { x: dx, z: dz }, 0.35, HEIGHTS.you.stand, 0.5, false)
          if (distance(got.at, to) > 0.2 || below(level, { ...got.at, y: got.feet }) === null) continue
          seen.add(key(to))
          left.push({ at: got.at, feet: got.feet })
        }
      }
      const comes = (p: { x: number; z: number }): boolean => [0, 0.5, -0.5].some((a) => [0, 0.5, -0.5].some((b) => seen.has(key({ x: p.x + a, z: p.z + b }))))
      for (const d of dug.doors) {
        doors++
        const sill = { x: d.at.x - d.out.x * 0.9, z: d.at.z - d.out.z * 0.9 }
        expect(comes(sill), `${id} the door of pen ${d.pen}`).toBe(true)
        // Shut, its leaf holds him there; and through it he is in the pen, on its ground, with room to stand.
        const out = { x: d.at.x + d.out.x * 1.3, z: d.at.z + d.out.z * 1.3 }
        if (d.open !== true) { let at: Vec2 = sill, feet = floorAt(w, sill, d.y); for (let i = 0; i < 12; i++) ({ at, feet } = moveBody(w, at, feet, { x: d.out.x * 0.25, z: d.out.z * 0.25 }, 0.35, HEIGHTS.you.stand, 0.25, false)); expect((at.x - d.at.x) * d.out.x + (at.z - d.at.z) * d.out.z, `${id} the leaf of pen ${d.pen}`).toBeLessThan(-0.3) }
        expect(below(level, { ...out, y: d.y }), `${id} out of pen ${d.pen}'s door`).toBeNull()
        expect(Math.abs(groundAt(level, out) - d.y), `${id} the ground before pen ${d.pen}'s door`).toBeLessThan(0.45)
        expect(fitsAt(w, out, groundAt(level, out), 0.35, HEIGHTS.you.stand), `${id} room before pen ${d.pen}'s door`).toBe(true)
      }
      const off = along(dug).filter((p) => !comes(p))
      expect(off.slice(0, 5).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`), `${id}: ${off.length} places nobody comes to`).toEqual([])
    }
    expect(doors).toBeGreaterThan(5)
  }, 600_000)

  it('are nothing to whoever goes over them: he stands on the ground there, and neither sees in nor is seen but through the opening of an iron grate', () => {
    let over = 0, seen = 0
    for (const { id, level, dug } of zones) for (const t of dug.tunnels.filter((q) => q.id.endsWith(':middle'))) {
      const p = mid(t.a, t.b, 0.5), floor = floorOfPiece(t, p.x, p.z), up = groundAt(level, p), w = worldOf(level)
      if (up < floor + LAND.tunnel.high) continue
      over++
      expect(below(level, { ...p, y: up }), `${id} ${t.id}`).toBeNull()
      expect(floorAt(w, p, up), id).toBeCloseTo(up, 3)
      expect(floorAt(w, p, floor), id).toBeCloseTo(floor, 6)
      expect(fitsAt(w, p, floor, 0.35, HEIGHTS.you.stand), `${id} ${t.id} is high enough`).toBe(true)
      for (const [dx, dz] of [[0, 0], [0.3, 0], [3, 1], [6, -5]] as const) {
        // By where the line goes through the ground and through the ceiling: both in the opening of one grate, or it goes nowhere.
        const [low, high] = [{ x: p.x, z: p.z, y: floor + 1.6 }, { x: p.x + dx, z: p.z + dz, y: up + 1 + Math.abs(dx) }], at = (y: number): { x: number; z: number } => { const k = (y - low.y) / (high.y - low.y); return { x: low.x + dx * k, z: low.z + dz * k } }
        const opens = dug.grates.some((g) => { const h = halfOfGrate(g); return [g.top, g.floor + LAND.tunnel.high].every((y) => { const q = at(y); return Math.abs(q.x - g.at.x) <= h.x && Math.abs(q.z - g.at.z) <= h.z }) })
        if (opens) seen++
        expect(clear(level, low, high), `${id} ${t.id} up through its ceiling`).toBe(opens)
        expect(clear(level, high, low), `${id} ${t.id} down through it`).toBe(opens)
      }
      expect(feetOf(level, { at: { x: p.x, z: p.z } }), id).toBe(up)
    }
    expect(over).toBeGreaterThan(20)
    expect(seen).toBeGreaterThan(5)
  })

  // A track that went by one took its own roll over it: 6 of 157 lay under up to half a metre of earth (2026-12-31).
  it('have an iron grate where one lies by day, with the tunnel under it and the ground it lies in over that', () => {
    let grates = 0
    expect(all(besideATrack), 'grates with a track beside them').toBeGreaterThan(0)
    for (const { id, level, dug } of zones) for (const g of dug.grates) {
      grates++
      expect(floorBelow(dug, g.at.x, g.at.z), id).toBeCloseTo(g.floor, 6)
      expect(g.top - g.floor, id).toBeGreaterThan(LAND.tunnel.high)
      expect(Math.abs(groundAt(level, g.at) - g.top), `${id} the ground round the grate of ${g.cell}`).toBeLessThan(0.15)
    }
    expect(grates).toBeGreaterThan(8)
  })

  // Till 2026-12-30 the paving that leads to a yard went on over its ramp on planks, and the arch lay hidden under them.
  it('have an open ramp down to each arch, with no bridge over it and no bank before its head', () => {
    let arches = 0
    for (const { id, level, dug } of zones) for (const m of dug.mouths) {
      arches++
      for (let u = 0.3; u < m.long; u += 0.5) for (const c of level.land!.crossings) expect(fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], add(m.at, scale(m.out, u))), `${id} ${c.id} over the ramp of ${m.cell}`).toBeGreaterThan(c.half)
      // Where it comes up on his walk that one goes on up its roll from there: 0.49 a metre at the most, of the 582 arches of islands 1 to 60 (tools/play/arches.ts). A bank goes up 0.8 (LAND.bank.steepest).
      const up = (u: number): number => groundAt(level, add(m.at, scale(m.out, m.long + u)))
      for (const u of [0.5, 1, 1.5, 2, 2.5]) expect(Math.abs(up(u + 0.5) - up(u)) / 0.5, `${id} ${u} m past the head of the ramp of ${m.cell}, metres a metre`).toBeLessThan(0.65)
    }
    expect(arches).toBeGreaterThan(5)
  })
  // The landing of island 1007 on its day 24: a pen's fence stood across the head of the ramp, and he was shut in between that and the arch (2026-12-30).
  it('come up where he gets on from there, with room to turn before whatever is ahead', () => {
    const isle = playIsle(1007, landingZoo(1007), 'sensible', 24, { desk: 'good', keepers: 'tunnel' }).isle, all = [...zones.map(({ id, level }) => ({ id, level })), { id: '1007 landing', level: layLeg(isle, startJourney(isle)).level }]
    for (const { id, level } of all) for (const m of level.land!.below!.mouths) for (const u of [0, 0.5, 1, 1.5, 2]) {
      const p = add(m.at, scale(m.out, m.long + u))
      expect(fitsAt(worldOf(level), p, groundAt(level, p), 0.35, 1.7), `${id}, ${u} m past the head of the ramp of ${m.cell}`).toBe(true)
    }
  }, 600_000)
  // Eight of the 582 ramps of islands 1 to 60 came up with their head a metre before the fence at the end of the land, each with another side of its square free: only pens and houses were asked (2026-12-30).
  it('come up at a side that is free, and never against the end of the land', () => {
    // By day the arch beside a yard to its west looks south, and this one lies in the last row.
    const [x, y] = [10, SITE.height - 1], cell = cellAt(x, y)!, yard = yardHouse({ id: 1, corner: cellAt(x - 2, y - 1)!, turn: 'east' }), shut = shutBy({ pens: [], laid: { houses: [yard] } as unknown as LaidByDay }), mid = cellCentreWorld(cell, M)
    const comes = (joins: number): Vec2 => rampOf({ houses: [yard] }, { cell, joins, over: 'staff', mouth: true }, shut).out, ahead = (o: Vec2): Vec2 => add(mid, scale(o, M / 2 + 1))
    expect(shut(ahead({ x: 0, z: 1 })), 'the end of the land').toBe(true)
    expect(shut(ahead(comes(0)))).toBe(false)
    // Its tunnels go on north: east is left. And north and east: then before the yard itself.
    expect(comes(1)).toMatchObject({ x: 1, z: 0 })
    expect(comes(1 | 2)).toMatchObject({ x: -1, z: 0 })
    // A safari's range on the side that was left: not against its fence either.
    const range = shutBy({ pens: [], grounds: [{ id: 1, cells: [cellAt(x + 1, y)!] }] as unknown as NonNullable<ParkState['grounds']>, laid: { houses: [yard] } as unknown as LaidByDay })
    expect(rampOf({ houses: [yard] }, { cell, joins: 0, over: 'staff', mouth: true }, range).out).toMatchObject({ x: 0, z: -1 })
    // A tunnel on every side: it goes off from one of them.
    expect(rampOf({ houses: [yard] }, { cell, joins: 15, over: 'staff', mouth: true }, shut)).toMatchObject({ on: expect.anything(), free: true })
  })

  // Till 2026-12-30 whoever came off a bank on to the turf over a stair fell through it, and stood walled in on the pen's ground beneath.
  it('have a hump over the stair at a round door that is stood on, and no place under its turf', () => {
    let humps = 0
    for (const { id, level, dug } of zones) for (const d of dug.doors) {
      const s = dug.tunnels.find((q) => q.cell === d.cell && q.id.endsWith(':stair'))!, w = worldOf(level)
      for (const k of [0.45, 0.6, 0.75]) {
        const at = mid(s.a, s.b, k), roof = at.y + LAND.tunnel.high, ground = groundAt(level, at)
        if (roof < ground + HEIGHTS.step) continue
        humps++
        expect(floorAt(w, at, roof + 1), `${id} on the hump of ${d.pen}`).toBeCloseTo(roof, 0)
        expect(floorAt(w, at, at.y), `${id} on the stair under it`).toBeCloseTo(at.y, 1)
        const n = netOf(level)
        const q = nodeNear(n, 'person', { ...at, y: ground }, 0.3)
        if (q !== -1) expect(Math.abs(n.y[q]! - ground), `${id} under the turf of ${d.pen}`).toBeGreaterThan(0.2)
      }
    }
    expect(humps).toBeGreaterThan(10)
  })

  it('are lit every twelve metres, and by no lamp that hangs in a grate', () => {
    for (const { id, dug } of zones) for (const l of lampsBelow(dug)) for (const g of dug.grates) {
      const half = halfOfGrate(g)
      expect(Math.abs(l.at.x - g.at.x) > half.x || Math.abs(l.at.z - g.at.z) > half.z, `${id} ${l.cell} under the grate of ${g.cell}`).toBe(true)
    }
  })

  // The gate of a zone that stands over one shut the look along it (2026-12-31).
  it('let one look along them', () => {
    expect(all(underAGate), 'tunnels under a gate').toBeGreaterThan(0)
    for (const { id, level, dug } of zones) for (const t of dug.tunnels.filter((q) => q.id.includes(':to:'))) {
      const [p, q] = [mid(t.a, t.b, 0.05), mid(t.a, t.b, 0.95)]
      expect(clear(level, { ...p, y: p.y + 1.6 }, { ...q, y: q.y + 1.2 }), `${id} ${t.id}`).toBe(true)
    }
  })
})

it('a square is as broad as the night takes it for', () => expect(M).toBe(24))
