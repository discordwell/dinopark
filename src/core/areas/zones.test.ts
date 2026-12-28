/** R449: a zone's id says its kind, its number and its place, so there may be two stables and three zoos, by day and by night. */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadLevel, RoadSpec } from '../../contract/journey.ts'
import { distance } from '../geom/vec2.ts'
import { roadLies } from '../journey/roadLies.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { KIND, TURNS, cellOf, isLane, penEnds } from '../frontback/park.ts'
import { cellCentreWorld } from '../ids.ts'
import { SQUARE_M, heartOf, kindOf, type HeartId } from '../data/areas.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { planOf } from '../breach/roomPlace.ts'
import { goesUp } from '../land/ground.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { townGround, townSide } from '../breach/townWall.ts'
import { atTheDoor } from '../testing/cut.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { gateName } from '../data/journey.ts'
import { colOf, rowOf, squareAt } from '../data/squares.ts'
import { skylineOf } from '../journey/skyline.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { areasOfTheNight, startJourney } from '../journey/areas.ts'
import { layLeg, layingOf, legAfter } from '../journey/legs.ts'
import { isleSheetOf } from '../paper/isle.ts'
import { MANY_ISLES, manyBought, manyIds, manyOfAKind } from '../testing/manyOfAKind.ts'
import { areaAct, landIsle, tryAct } from './acts.ts'
import { crossingsOn } from './crossings.ts'
import { newArea } from './site.ts'
import { cutArea } from './night.ts'
import { namesOver } from '../view/roadView.ts'
import { startIsle } from './run.ts'
import { readIsle } from './reading.ts'
import { areaName, areaOf, waysOn, zonesOn, type Isle } from './state.ts'

const isle = manyOfAKind(5, 14), ids = manyIds(isle), [stables, second, , oak] = ids

describe('an island with two stables and three zoos', () => {
  it('is built on, earns and is kept', () => {
    const read = readIsle(isle)
    expect(ids.map((id) => areaName(isle, id))).toEqual(['Stables', 'Stables 2', 'Zoo', 'Oak Hill', 'Zoo 3'])
    for (const id of ids) {
      const area = areaOf(isle, id)!
      expect(area.site.pens.length + area.site.grounds.length + (area.ride === null ? 0 : 1), id).toBeGreaterThan(0)
      expect(read.areas.find((a) => a.area.id === id)!.guests, `${id}: guests`).toBeGreaterThan(0)
    }
    expect(areaOf(isle, second!)!.site.terrain.join()).not.toBe(areaOf(isle, stables!)!.site.terrain.join())
    const kept = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!, plain = (i: typeof isle): unknown => i.areas.map((a) => [a.id, a.squares, a.heart, a.name, a.site.pens.length])
    expect(plain(kept.run.isle)).toEqual(plain(isle))
    expect(kept.gone).toEqual([])
  })

  // 2026-12-28, found by tools/save-check.ts: the walk that joins the landing to the next zone was taken for one of an older landing's own. It was laid anew at every opening, and a night left on it began again.
  it('is read back with every walk where it lay, those from zone to zone among them, and a landing that has to be laid anew is joined again', () => {
    const joins = (i: Isle): string[] => crossingsOn(i).filter((c) => c.a.id === 'landing' || c.b.id === 'landing').map((c) => [c.a.id, c.b.id].sort().join())
    for (const was of [isle, ...MANY_ISLES]) {
      const now = openIsle(encodeIsle({ run: startIsle(was) }, 0))!.run.isle
      for (const a of was.areas) { const b = areaOf(now, a.id)!; expect([...b.site.kind], a.id).toEqual([...a.site.kind]); expect([...b.site.pathParent], a.id).toEqual([...a.site.pathParent]) }
    }
    const was = MANY_ISLES.find((i) => joins(i).length > 0)!, { site } = areaOf(was, 'landing')!, own = newArea(was.seed, 'landing', 0).site.pathParent
    // As another version had it: one of its house's walks is not there.
    const c = own.indexOf(-1), older: Isle = { ...was, areas: was.areas.map((a) => (a.id === 'landing' ? { ...a, site: { ...site, kind: site.kind.map((k, i) => (i === c ? KIND.free : k)), pathParent: site.pathParent.map((p, i) => (i === c ? -2 : p)) } } : a)) }
    const back = openIsle(encodeIsle({ run: startIsle(older) }, 0))!.run.isle
    expect(areaOf(back, 'landing')!.site.pathParent[c]).toBe(-1)
    expect(new Set(joins(back))).toEqual(new Set(joins(was)))
  })

  it('has a night through whichever of them he likes, each with the hall of its kind and its own name over its gate', () => {
    const seen = ['landing' as const, stables!, second!, oak!], j = { ...startJourney(isle), areas: seen }
    const road = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road'))
    expect(namesOver(road.level.road!, () => 0).map((n) => n.text).sort()).toEqual(['Oak Hill', 'Stables', 'Stables 2'])
    for (const id of seen.slice(1)) {
      const at = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, id))
      expect(at.level.rooms!.map((r) => r.hall), id).toEqual([kindOf(id)])
      expect(at.level.animals.length, `${id}: animals`).toBeGreaterThan(0)
    }
    expect(gateName(second!, { [second!]: 'Far barn' })).toBe('Far barn')
  }, 120_000)

  // R449, "if you make it work, your night leads through dozens of hubs": until 2026-12-28 four at the most.
  it('has a night through every one of them that has animals, by whichever gates he takes, and then the town', () => {
    const with_ = isle.areas.filter((a) => a.site.pens.length > 0 || a.ranges.some((r) => r.prey || r.pack)).map((a) => a.id)
    expect(with_.length).toBeGreaterThan(5)
    for (const pick of [0, 1, 2]) {
      let j = startJourney(isle), roads = 0
      expect(new Set(j.areas)).toEqual(new Set(with_))
      for (let at: Goal = j.areas[0]!; at !== 'town'; roads++) {
        j = legAfter(isle, { ...j, done: [...j.done, at] }, 'road')
        const { to, later = [] } = j.leg.kind === 'road' ? j.leg.road : { to: [] }, left = j.areas.filter((a) => !j.done.includes(a))
        expect(to.length, `from ${at}`).toBe(left.length === 0 ? 1 : Math.min(3, left.length))
        expect(new Set([...to, ...later]), `from ${at}`).toEqual(new Set(left.length === 0 ? ['town'] : left))
        at = to[pick % to.length]!
        if (at !== 'town') j = legAfter(isle, j, at)
      }
      expect(roads).toBe(with_.length)
      expect(new Set(j.done)).toEqual(new Set(with_))
    }
  })

  // R448, R449: nobody wants the same seven minutes at every one of twenty.
  it('has a hall of a kind under the first he comes to alone, and under the next a small room by its gate, dressed as none he has been in', () => {
    const begun = startJourney(isle), at = (id: HeartId, before: readonly HeartId[]) => layLeg(isle, legAfter(isle, { ...begun, seen: ['landing', ...before], done: ['landing', ...before] }, id)).level
    const [first, after] = [at(second!, []), at(second!, [stables!])].map((l) => ({ l, room: l.rooms![0]! })) as [{ l: BreachLevel; room: ZoneRoom }, { l: BreachLevel; room: ZoneRoom }]
    expect(first.room.plan).toBeUndefined()
    expect(planOf(after.room)!.half.long * planOf(after.room)!.half.wide).toBeLessThan(planOf(first.room)!.half.long * planOf(first.room)!.half.wide)
    expect(after.room.hatches.length).toBeLessThanOrEqual(3)
    expect(unreached(after.l, reachOf(after.l))).toEqual([])
    const far = (r: ZoneRoom, l: BreachLevel): number => distance(r.room.at, l.way!.town.gate.at)
    expect(far(after.room, after.l)).toBeLessThanOrEqual(far(first.room, first.l) + 1)
    // Every room of a whole night, in the order the night has them in: each another, or the whole hall of a kind he has not been in.
    const rooms = begun.areas.map((id, i) => layingOf(isle, { ...begun, seen: begun.areas.slice(0, i + 1), leg: { kind: 'area', area: id } })), names = rooms.map((r) => r.plan ?? r.hall)
    expect(rooms.filter((r) => r.plan !== undefined).length).toBeGreaterThan(3)
    expect(new Set(names).size, names.join()).toBe(names.length)
    const worn = rooms.flatMap((r) => (r.wears === undefined ? [] : [r.wears]))
    for (let i = 0; i < worn.length; i++) expect(new Set(worn.slice(i, i + 5)).size, worn.join()).toBe(Math.min(5, worn.length - i))
  }, 60_000)

  // Two of six scripted nights stopped at this, 2026-12-27: a resort of one square had no room for the pen that a night was led by then, and the road beside it, from which its houses are seen, could not be laid.
  it('has a night past a zone with nobody in it and no free square, and one on it', () => {
    const out = areaAct({ ...manyBought(landIsle(3, { cashM: 0, crates: [] })), cashM: 1000 }, { do: 'zone', use: 'resort', squares: [squareAt(6, 0)] })
    if (!out.ok) throw new Error(JSON.stringify(out.refusal))
    const resort = out.isle.areas.at(-1)!, full = { ...resort, site: { ...resort.site, kind: resort.site.kind.map((k) => (k === KIND.free ? KIND.building : k)) } }, small: Isle = { ...out.isle, areas: [...out.isle.areas.slice(0, -1), full] }
    expect(cutArea(small, full.id)!.act.park.pens).toEqual([])
    expect(areasOfTheNight(small)).not.toContain(full.id)
    const road: RoadLevel = layLeg(isle, legAfter(isle, { ...startJourney(isle), done: ['landing'] }, 'road')).level.road!
    expect(() => skylineOf(small, { ...road, spec: { ...road.spec, from: 'landing' }, ends: road.ends.slice(0, 1), shut: [{ area: full.id, at: { x: 0, z: 0 }, yaw: 0, arm: 0, along: 0, off: 0, from: 1 }] })).not.toThrow()
  }, 120_000)

  // Island 11 of the scripted nights, 2026-12-28: his velociraptor's pen stood beside the breeding zone's gatehouse, its keepers' gate opened on the town's side of the great gate, and whoever came up through its hatch
  // was shut in between that gate's wall, the fence and a tree: fifty minutes.
  it('lets him out of a pen that stands against the gatehouse', () => {
    let stood = 0
    for (const isle of MANY_ISLES.slice(0, 2)) for (const id of manyIds(isle)) {
      const area = areaOf(isle, id)!, { x, y, turn } = heartOf(area).halt, along = turn === 'north' || turn === 'south'
      // On either hand of it, over the line of its gate.
      for (const hand of [-3, 2]) {
        const corners = [-3, -2, -1, 0, 1].map((k) => (along ? [x + hand, y + k] : [x + k, y + hand]) as [number, number]).filter(([a, b]) => a >= 0 && b >= 0 && a < 28 && b < 18)
        const built = corners.flatMap(([a, b]) => TURNS.map((t) => tryAct({ ...isle, cashM: 900 }, { do: 'site', area: id, action: { type: 'pen', species: 'velociraptor', corner: cellOf(a, b), turn: t, fence: 'electric' } }))).find((t) => t.ok)
        if (!built?.ok) continue
        stood++
        const { level } = withOneNight(atTheDoor(cutArea(built.isle, id)!.act)), shut = unreached(level, reachOf(level))
        for (const h of level.rooms!.flatMap((r) => r.hatches)) expect(townSide(level, h.gate.outside), `${id}, island ${isle.seed}: the gate of pen ${h.pen}`).toBe(false)
        expect(shut.filter((n) => /pen/.test(n)), `${id}, island ${isle.seed}`).toEqual([])
      }
    }
    expect(stood).toBeGreaterThan(4)
  }, 240_000)

  // Island 43 as the scripted player had it on day 24, 2026-12-28: the wall of the great gate goes round the visitor center, and was laid after the pens' gates had their places. This one opened against it.
  it('lets him out of a pen that stands against the wall of the great gate', () => {
    const land = areaAct({ ...landIsle(43, { cashM: 0, crates: [] }), cashM: 5000 }, { do: 'zone', use: 'stables', squares: [squareAt(0, 2), squareAt(1, 2), squareAt(2, 2)] })
    if (!land.ok) throw new Error(JSON.stringify(land.refusal))
    const id = land.isle.areas.at(-1)!.id
    const stables = ([['dilophosaurus', cellOf(24, 11), 'west'], ['triceratops', cellOf(20, 15), 'north'], ['stegosaurus', cellOf(3, 11), 'east']] as const).reduce((isle: Isle, [species, corner, turn]) => {
      const out = tryAct(isle, { do: 'site', area: id, action: { type: 'pen', species, corner, turn, fence: 'electric' } })
      if (!out.ok) throw new Error(`${species}: ${JSON.stringify(out.refusal)}`)
      return out.isle
    }, land.isle)
    const { level } = layLeg(stables, legAfter(stables, { ...startJourney(stables), done: ['landing'] }, id))
    // The dilophosaurus' pen, whose west side is that wall, is one of those with a way up.
    expect(level.rooms!.flatMap((r) => r.hatches).map((h) => h.pen as number)).toContain(areaOf(stables, id)!.site.pens[0]!.id)
    expect(unreached(level, reachOf(level))).toEqual([])
  }, 60_000)

  // 2026-12-28: whether a gate's outside is come to was asked from the night's door. In a zone he comes to by road nobody comes out of that, and it may lie behind the wall of the great gate: of all the places along this
  // pen's fence the one on the ground behind that wall was then the only one that was come to.
  it('hangs no keepers’ gate on to the ground behind the wall of the great gate', () => {
    const land = areaAct({ ...landIsle(2, { cashM: 0, crates: [] }), cashM: 5000 }, { do: 'zone', use: 'zoo', squares: [squareAt(5, 0), squareAt(6, 0), squareAt(7, 0)] })
    if (!land.ok) throw new Error(JSON.stringify(land.refusal))
    const { id } = land.isle.areas.at(-1)!, built = TURNS.map((turn) => tryAct(land.isle, { do: 'site', area: id, action: { type: 'pen', species: 'velociraptor', corner: cellOf(2, 5), turn, fence: 'electric' } })).find((t) => t.ok)
    if (!built?.ok) throw new Error('no pen there')
    const { level } = layLeg(built.isle, legAfter(built.isle, { ...startJourney(built.isle), done: ['landing'] }, id)), [walled] = townGround(level), hatches = level.rooms!.flatMap((r) => r.hatches)
    expect(hatches.map((h) => h.pen as number)).toContain(areaOf(built.isle, id)!.site.pens[0]!.id)
    for (const { gate: { outside: p } } of hatches) expect(p.x > walled!.min.x && p.x < walled!.max.x && p.z > walled!.min.z && p.z < walled!.max.z, `${p.x},${p.z}`).toBe(false)
  }, 60_000)

  // R445: "The map *must* match the park." Until 2026-12-28 one pen in a hundred had its keepers' gate by night where the keepers go in by day.
  it('has each pen’s two gates by night where they are by day: the big one at its front, the keepers’ where his lane comes to it', () => {
    let lanes = 0
    for (const id of ids) {
      const { level } = layLeg(isle, legAfter(isle, { ...startJourney(isle), done: ['landing'] }, id)), { site } = areaOf(isle, id)!, centre = (c: number): { readonly x: number; readonly z: number } => cellCentreWorld(c as SiteCell, level.cellWorldMetres), half = level.cellWorldMetres / 2
      for (const h of level.rooms!.flatMap((r) => r.hatches).filter((q) => q.stall === undefined)) {
        const pen = site.pens.find((p) => p.id === (h.pen as number))!, { front, back } = penEnds(pen), shut = level.geometry.colliders.find((c) => c.id === `gate:${pen.id}:shut`)
        if (shut?.shape.kind === 'wall') expect(distance({ x: (shut.shape.a.x + shut.shape.b.x) / 2, z: (shut.shape.a.z + shut.shape.b.z) / 2 }, centre(front)), `${id}: the big gate of pen ${pen.id}`).toBeCloseTo(half, 1)
        if (back < 0 || !isLane(site.kind[back]!)) continue
        lanes++
        expect(distance(h.gate.at, centre(back)), `${id}: the keepers’ gate of pen ${pen.id}`).toBeCloseTo(half, 1)
      }
    }
    expect(lanes).toBeGreaterThan(5)
  }, 120_000)

  // 2026-12-28, as the gates came to stand on his lanes: from some it was more than 45 m along the sunk lane to the first stair out of it.
  it('has a way up out of the sunk lane within reach of each keepers’ gate that opens on one', () => {
    let sunk = 0
    for (const id of ids) {
      const { level } = layLeg(isle, legAfter(isle, { ...startJourney(isle), done: ['landing'] }, id)), land = level.land!
      for (const { pen, gate: { outside } } of level.rooms!.flatMap((r) => r.hatches).filter((h) => h.stall === undefined && land.ways.some((w) => w.id === `road:gate:${h.pen}`))) {
        sunk++
        expect(Math.min(...land.ways.filter((w) => goesUp(w)).map((w) => distance({ x: w.at[0]![0], z: w.at[0]![1] }, outside)), ...land.ways.filter((w) => w.kind === 'road').flatMap((w) => w.at.filter((p) => p[2] > -0.6).map((p) => distance({ x: p[0], z: p[1] }, outside)))), `${id}, pen ${pen}: to a way up`).toBeLessThan(40)
      }
    }
    expect(sunk).toBeGreaterThan(3)
  }, 120_000)

  // Island 14 of the scripted nights, 2026-12-27: his stables lay north of the landing and the rest south, and the road's gate to them stood nineteen metres from the one he came out of, wall in wall.
  it('has every road’s gates clear of one another, whichever zones a night goes through', () => {
    for (const seed of [1, 2, 3, 4]) {
      let one: Isle = { ...landIsle(seed, { cashM: 0, crates: [] }), cashM: 900 }
      // North of the landing, and three south of it.
      for (const squares of [[[0, 2], [1, 2]], [[0, 5], [1, 5]], [[1, 6], [2, 6]], [[2, 5], [3, 5]]] as const) {
        const out = areaAct(one, { do: 'zone', use: 'zoo', squares: squares.map(([x, y]) => squareAt(x, y)) })
        if (!out.ok) throw new Error(JSON.stringify(out.refusal))
        one = out.isle
      }
      const zones = zonesOn(one), names = zones.map((z) => z.id)
      // From each of the five to every three of the others, once each: a road lies the same whichever of its arms is told first.
      for (const from of names) for (const [i, a] of names.entries()) for (const [k, b] of names.entries()) for (const c of names.slice(k + 1)) {
        if (k <= i || new Set([from, a, b, c]).size < 4) continue
        const { ends } = roadLies({ seed: seed * 16 + 1, from, to: [a, b, c], zones } as unknown as RoadSpec)
        for (const [i, e] of ends.entries()) for (const f of ends.slice(i + 1)) expect(distance(e.at, f.at), `${from} to ${a}, ${b}, ${c}`).toBeGreaterThan(60)
      }
    }
  }, 240_000)

  it('has them all on the printed island, where they stand', () => {
    const sheet = isleSheetOf(startJourney(isle)), ways = waysOn(isle)
    for (const id of ids) {
      const drawn = sheet.areas.find((a) => a.id === id)!, zone = ways.zones.find((z) => z.id === id)!
      expect(drawn, id).toMatchObject({ kind: kindOf(id), own: true, name: areaName(isle, id) })
      expect(drawn.on!.squares, id).toEqual(zone.squares.map((q) => ({ x: colOf(q) * SQUARE_M, z: rowOf(q) * SQUARE_M })))
    }
    // Those and the lake, and nothing that is not his.
    expect(sheet.areas.filter((a) => a.own)).toHaveLength(isle.areas.length)
  })
})
