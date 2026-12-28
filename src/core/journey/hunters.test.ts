/** Whom of his hunters a leg of the night can have (R427): in what order they come, who waits at home, and that the dead stay dead. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { HadHunters, HisHunters } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Area } from '../areas/state.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { AT } from '../testing/zonesThere.ts'
import { NONE_YET, asItBegins, hadAfter, hisHunters } from './hunters.ts'

const pen = (id: number, name: string, species = 'velociraptor', fence = 'wire') => ({ id, name, species, fence, genes: {} })
const area = (id: HeartId, pens: readonly object[], packs: readonly (readonly [number, string, number])[] = []): Area => ({ id, site: { pens }, ranges: packs.map(([r, kind, n]) => ({ id: r, prey: null, pack: { kind, n }, keep: null, hunted: false })) }) as unknown as Area
/** The night goes through the landing and the hatchery; the plain and the aviary are his besides. */
const isle = { areas: [
  area('landing', [pen(12, 'Basil', 'dilophosaurus'), pen(1, 'Wren', 'tyrannosaurus')]),
  area(AT.hatchery, [pen(9, 'Nettle')], [[4, 'velociraptor', 3]]),
  area(AT.safari, [], [[3, 'velociraptor', 28], [5, 'tyrannosaurus', 2]]),
  area(AT.aviary, [pen(6, 'Brindle'), pen(7, 'Russet', 'velociraptor', 'moat'), pen(8, 'Fennel')]),
] }
const NIGHT: readonly HeartId[] = ['landing', AT.hatchery], dear = (a: Area): number | undefined => (a.id === AT.aviary ? 8 : undefined)
const told = (h: HisHunters['back'][number]): string => `${h.name ?? `${kindOf(h.area)}${h.home}`} ${h.n}`
const come = (had: HadHunters, at: HeartId | null, leg: number): readonly string[][] => hisHunters(isle, NIGHT, had, at, leg, dear).come.map((g) => g.map(told))
const back = (had: HadHunters, at: HeartId | null, leg: number): readonly string[] => hisHunters(isle, NIGHT, had, at, leg, dear).back.map(told)

it('has the ranges by their numbers, then the named of where he will not come', () => {
  const his = hisHunters(isle, NIGHT, NONE_YET, 'landing', 0, dear)
  expect(his.here.map((h) => h.name)).toEqual(['Basil'])
  // Nettle is met at the hatchery; Russet is behind a moat; Fennel comes to her fence on the road; no tyrannosaur is among them.
  expect(come(NONE_YET, 'landing', 0)).toEqual([['hatchery4 3', 'safari3 28'], ['Brindle 1']])
  expect(his.most).toBe('velociraptor')
  // In an area with a range of its own that comes first.
  expect(come(NONE_YET, AT.hatchery, 2)[0]).toEqual(['hatchery4 3'])
})

it('has those that walked come again after the rest, and the dead never', () => {
  const had: HadHunters = { came: [{ area: AT.safari, home: 3, n: 26, leg: 0 }, { area: 'landing', home: 12, n: 1, leg: 0 }, { area: AT.aviary, home: 6, n: 1, leg: 1 }], fell: [{ area: AT.safari, home: 3, n: 4 }] }
  // 28 less 4: 2 that have not walked, and 22 that have. Basil lost him on the landing and is back; Brindle was on the road just now.
  expect(come(had, AT.hatchery, 2)).toEqual([['hatchery4 3'], ['safari3 2'], ['safari3 22']])
  expect(back(had, AT.hatchery, 2)).toEqual(['Basil 1'])
  expect(back(had, null, 3)).toEqual(['Basil 1', 'Brindle 1'])
  const over: HadHunters = { came: had.came, fell: [...had.fell.filter((f) => f.home !== 3), { area: AT.safari, home: 3, n: 28 }, { area: 'landing', home: 12, n: 1 }, { area: AT.hatchery, home: 9, n: 1 }] }
  expect([come(over, null, 3), back(over, null, 3)]).toEqual([[['hatchery4 3']], ['Brindle 1']])
  expect(hisHunters(isle, NIGHT, over, AT.hatchery, 2, dear).here).toEqual([])
})

it('has the same ones again where the night makes nobody up (R431): on the next leg too, and those of areas to come last', () => {
  const had: HadHunters = { heads: asItBegins(isle).heads!, came: [{ area: 'landing', home: 12, n: 1, leg: 1 }, { area: AT.aviary, home: 6, n: 1, leg: 0 }], fell: [] }
  expect(had.heads).toEqual([{ area: AT.hatchery, home: 4, n: 3 }, { area: AT.safari, home: 3, n: 28 }])
  // Basil was on the road just now: he is the last of those that come again.
  const his = hisHunters(isle, ['landing', AT.stables, AT.hatchery], had, AT.stables, 2, dear)
  expect([his.back.map((h) => h.name), his.again!.rest.map((h) => h.name)]).toEqual([['Brindle', 'Basil'], ['Nettle']])
  expect(hisHunters(isle, NIGHT, { ...had, fell: [{ area: 'landing', home: 12, n: 1 }] }, null, 3, dear).back.map((h) => h.name)).toEqual(['Brindle'])
})

it('keeps one back for each area still to come that has none of its own, and has those for sale with fewer than four on their feet (R431)', () => {
  const few = { areas: [area('landing', [pen(12, 'Basil', 'dilophosaurus')]), area(AT.hatchery, [pen(9, 'Nettle')]), area(AT.stables, []), area(AT.aviary, [pen(6, 'Brindle'), pen(8, 'Fennel')]), area(AT.high, [pen(5, 'Russet')])] }, begun = asItBegins(few)
  const sale = [{ area: 'landing', home: -1, species: 'velociraptor', n: 1, genes: {} }, { area: 'landing', home: -2, species: 'dilophosaurus', n: 1, genes: {} }] as const, night: readonly HeartId[] = ['landing', AT.hatchery, AT.stables]
  const of = (had: HadHunters, at: HeartId | null, leg: number, ahead: readonly HeartId[]) => hisHunters(few, night, had, at, leg, dear, sale, ahead)
  // Four are on their feet: Basil here, Brindle and Russet who come, Nettle who waits. The two for sale are as good as kept back, so both come.
  const first = of(begun, 'landing', 0, [AT.hatchery, AT.stables])
  expect([first.come.flat().map((h) => h.name), first.again!.most, first.again!.rest]).toEqual([['Brindle', 'Russet'], 2, []])
  // Basil and Brindle fell: those for sale come, and of three one stays for the stables, which has none of its own; out on the road nobody goes in its stead.
  const had: HadHunters = { ...begun, came: [{ area: 'landing', home: 12, n: 1, leg: 0 }, { area: AT.aviary, home: 6, n: 1, leg: 0 }], fell: [{ area: 'landing', home: 12, n: 1 }, { area: AT.aviary, home: 6, n: 1 }] }, road = of(had, null, 1, [AT.hatchery, AT.stables])
  expect([road.come.flat().map((h) => h.name ?? h.home), road.again!.most]).toEqual([['Russet', -1, -2], 2])
  // One is left of all: it is kept for the stables on the road before, and is there.
  const last: HadHunters = { ...had, fell: [...had.fell, { area: AT.high, home: 5, n: 1 }, { area: 'landing', home: -1, n: 1 }, { area: AT.hatchery, home: 9, n: 1 }] }
  expect([of(last, null, 3, [AT.stables]).again!.most, of(last, AT.stables, 4, []).again!.most]).toEqual([0, 1])
})

it('has the two that were for sale for one who owns none that can walk, and nobody once they fell', () => {
  const none = { areas: [area('landing', [pen(1, 'Wren', 'tyrannosaurus'), pen(7, 'Russet', 'velociraptor', 'moat')]), area(AT.aviary, [pen(8, 'Fennel')])] }, sale = [{ area: 'landing', home: -1, species: 'velociraptor', n: 1, genes: {} }, { area: 'landing', home: -2, species: 'dilophosaurus', n: 1, genes: {} }] as const
  const of = (had: HadHunters, at: HeartId | null, leg: number) => hisHunters(none, ['landing'], had, at, leg, dear, sale)
  expect(of(asItBegins(none), 'landing', 0).come).toEqual([sale])
  const had: HadHunters = { ...asItBegins(none), came: [{ area: 'landing', home: -1, n: 1, leg: 0 }, { area: 'landing', home: -2, n: 1, leg: 0 }], fell: [{ area: 'landing', home: -2, n: 1 }] }
  expect(of(had, null, 1)).toMatchObject({ come: [], back: [sale[0]] })
  // Whoever owns one is not lent any.
  expect(hisHunters(isle, NIGHT, asItBegins(isle), 'landing', 0, dear, sale).come.flat().some((h) => h.home < 0)).toBe(false)
})

it('has whoever has a name on a range by its name, and not among its heads', () => {
  const hazel = { id: 31, species: 'velociraptor', name: 'Hazel', coat: 'red', genes: {} }
  const on = { areas: isle.areas.map((a) => (a.id === AT.safari ? { ...a, ranges: a.ranges.map((r) => (r.id === 3 ? { ...r, named: [hazel] } : r)) } as unknown as Area : a)) }
  expect(hisHunters(on, NIGHT, NONE_YET, 'landing', 0, dear).come.map((g) => g.map(told))).toEqual([['hatchery4 3', 'safari3 27'], ['Hazel 1', 'Brindle 1']])
  // On its own ground it is the area's own, and no fence is asked.
  expect(hisHunters(on, ['landing', AT.safari], NONE_YET, AT.safari, 2, dear).here).toEqual([{ area: AT.safari, home: 31, species: 'velociraptor', n: 1, name: 'Hazel', coat: 'red', genes: {}, range: 3 }])
})

it('writes down who walked and who fell, each by its own home', () => {
  const saf = { area: AT.safari, home: 3 }, level = {
    packs: [
      { id: 0, species: 'dilophosaurus', count: 1, cause: { kind: 'fence', pen: 12 }, who: [{ area: 'landing', home: 12, name: 'Basil' }] },
      { id: 1, species: 'velociraptor', count: 2, cause: { kind: 'scatter' }, who: [saf, null] },
      { id: 2, species: 'velociraptor', count: 2, cause: { kind: 'fence', pen: 9 }, who: [{ area: AT.hatchery, home: 9, name: 'Nettle' }, saf] },
    ],
    rooms: [{ hatches: [{ hold: 'held', keeps: { pack: 2 } }] }],
  } as unknown as Pick<BreachLevel, 'packs' | 'rooms'>
  const actors = [[0, 0, 'prowl'], [1, 1, 'dead'], [2, 1, 'dead'], [3, 2, 'dead'], [4, 2, 'prowl']].map(([id, pack, mode]) => ({ id, pack, mode })) as unknown as BreachState['actors']
  const had = hadAfter(NONE_YET, level, { actors }, 0)
  // One that a round only grazed is off by itself, in no pack (R423): it is counted as who it is, and the one beside it is not taken for it.
  const off = actors.map((a) => ((a.id as number) === 1 ? { ...a, mode: 'prowl', pack: null, grazed: { away: { pack: 1 } } } : a)) as unknown as BreachState['actors']
  expect(hadAfter(NONE_YET, level, { actors: off }, 0).fell).toEqual([{ area: AT.hatchery, home: 9, n: 1 }])
  // Nettle never left her pen, and died in it; nobody misses the one he did not know.
  expect(had.came).toEqual([{ area: 'landing', home: 12, n: 1, leg: 0 }, { ...saf, n: 2, leg: 0 }])
  expect(had.fell).toEqual([{ ...saf, n: 1 }, { area: AT.hatchery, home: 9, n: 1 }])
  // R431: one that never came over from the last leg was not here, and the hurt of one with a name is written down with what it knows.
  const wounded = actors.map((a) => ((a.id as number) === 0 ? { ...a, grazed: { where: 'left', at: 3, times: 1, drops: [] } } : (a.id as number) === 3 ? { ...a, gone: {} } : a)) as unknown as BreachState['actors'], prowl = [{ pack: 0, his: { times: 2, met: 40 } }] as unknown as NonNullable<BreachState['prowl']>
  const noted = hadAfter({ ...NONE_YET, heads: [{ ...saf, n: 9 }] }, level, { actors: wounded, prowl }, 0)
  expect([noted.fell, noted.marks]).toEqual([[{ ...saf, n: 1 }], [{ area: 'landing', home: 12, hurt: { where: 'left', times: 1 }, his: { times: 2, met: true } }]])
  expect(hadAfter(had, level, { actors: [] }, 2).came.find((c) => c.home === 3)).toEqual({ ...saf, n: 4, leg: 2 })
})
