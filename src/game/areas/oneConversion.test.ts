/** R459: what the day draws in a zone is what the one conversion has as its things (core/convert/day.ts). A thing the builder draws tomorrow that no kind there answers for is named here, before a night is laid without it. */
import { describe, expect, it } from 'vitest'
import { areaNight, zoneDay } from '../../core/areas/night.ts'
import { playIsle } from '../../core/areas/play.ts'
import type { Area } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import type { Kind, NightThing } from '../../core/convert/kinds.ts'
import { converted } from '../../core/convert/table.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { startJourney } from '../../core/journey/areas.ts'
import { furnish } from '../../core/testing/furnishedIsle.ts'
import { areaEntities, areaPieces } from './areaEntities.ts'

/** Whose a drawn thing is, by the beginning of its key; or, where that is a square's number or a letter of the art's, by its asset. The first that fits. `null`: the lawn, an animal, whoever works there. */
const WHOSE: readonly (readonly [RegExp, readonly Kind[] | null])[] = [
  [/^ground\d* |^person\.| (person|animal)\./, null],
  [/^terrain:.* ground\.water$/, ['river']], [/^terrain:.* ground\.ridge$/, ['ridge', 'crag', 'mast']], [/^terrain:/, ['tree', 'pen', 'emptyPen']], [/^growth:/, ['clump']],
  [/^range:/, ['range']], [/ (fence\.(wire|electric|heavy)|gate\.(pen|keeper)|platform\.|walk\.lookout|prop\.(sign\.gate|repair|trample)|ground\.pen)/, ['pen', 'emptyPen']],
  [/^walk:\d+:lamp/, ['lamp']], [/^walk:/, ['walk']], [/^bridge:/, ['bridge', 'walk']], [/ (ground\.service-road|fence\.service)/, ['staff']], [/^yard:/, ['yard']], [/ station\.security$/, ['station']], [/ (building\.bunker|station\.checkpoint)$/, ['control']], [/ building\.strongpoint$/, ['shelter']], [/^arrivals /, ['visitorCenter']],
]
/** And of the houses, by their names in the art. */
const HOUSE = (name: string): readonly Kind[] => [`heart.${name}` as Kind, ...(name === 'lampHouse' ? ['nursery' as const] : name === 'halt' ? ['halt' as const] : name === 'rideGate' || name === 'jeepGate' ? ['arch' as const] : name === 'resort' || name === 'crate' ? [name as Kind] : [])]

/** Kinds that are drawn at the very place they have. */
const POINTS: ReadonlySet<Kind> = new Set<Kind>(['tree', 'clump', 'lamp', 'walk', 'staff', 'bridge', 'river', 'ridge', 'yard', 'halt', 'arch', 'station', 'control', 'shelter', 'resort', 'nursery', 'keepersDoor', 'crate'])

describe('every thing the day draws', () => {
  const isle = furnish(playIsle(3, landingZoo(3), 'breeder', 18, { desk: 'good' }).isle)
  it.each(startJourney(isle).areas.slice(0, 5))('has its kind and its place in the conversion: %s', (id) => {
    const area = isle.areas.find((a) => a.id === id) as Area, { things } = converted(zoneDay(area, areaNight(isle, id)!.park, isle.crates)), all = [...things.values()], nobodys: string[] = [], met = new Set<string>()
    /** On the ground of one of these kinds, a square round it with it: a deck stands before its pen. */
    const its = (kinds: readonly Kind[], p: { readonly x: number; readonly z: number }): NightThing | undefined => all.find((t) => kinds.includes(t.kind) && (t.kind === 'range' ? t.course.some((c) => Math.abs(((c % 30) + 0.5) * M - p.x) <= 1.5 * M && Math.abs((Math.floor(c / 30) + 0.5) * M - p.z) <= 1.5 * M) : Math.abs(t.at.x - p.x) <= t.covers[0] / 2 + M && Math.abs(t.at.z - p.z) <= t.covers[1] / 2 + M))
    for (const e of areaEntities(area)) {
      const what = `${e.key} ${e.asset}`, garden = /^garden\.(\w+)/.exec(e.asset), kinds = garden ? all.flatMap((t) => (t.kind.startsWith('garden.') ? [t.kind] : [])) : WHOSE.find(([re]) => re.test(what))?.[1]
      if (kinds === null) continue
      const t = kinds === undefined ? undefined : its(kinds, e.at)
      if (t === undefined) nobodys.push(what); else met.add(t.kind)
    }
    for (const p of areaPieces(area, true, isle.crates)) { const t = its(HOUSE(p.name), p); if (t === undefined) nobodys.push(`${p.key} ${p.name}`); else met.add(t.kind) }
    expect(nobodys.slice(0, 12)).toEqual([])
    expect(met.size).toBeGreaterThan(10)
    // And the other way round: nothing stands in the conversion that the day does not draw there.
    const drawn = [...areaEntities(area), ...areaPieces(area, true, isle.crates).map((p) => ({ at: p, asset: `house.${p.name}`, key: p.key }))], cells = new Map<string, (typeof drawn)[number][]>(), key = (x: number, z: number): string => `${Math.round(x / 4)},${Math.round(z / 4)}`
    for (const e of drawn) cells.set(key(e.at.x, e.at.z), [...(cells.get(key(e.at.x, e.at.z)) ?? []), e])
    const near = (p: { readonly x: number; readonly z: number }): boolean => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (cells.get(key(p.x + 4 * i, p.z + 4 * j)) ?? []).some((e) => Math.abs(e.at.x - p.x) < 0.6 && Math.abs(e.at.z - p.z) < 0.6)))
    const undrawn = all.filter((t) => POINTS.has(t.kind) || t.kind.startsWith('garden.')).filter((t) => !near(t.at)), of = new Map<string, number>()
    for (const t of undrawn) of.set(t.kind, (of.get(t.kind) ?? 0) + 1)
    expect([...of]).toEqual([])
  })
})
