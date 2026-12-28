/** Who walks there by night is his (R427). A player with one crested one by name met eleven pairs of them on its landing: "I own one Basil: where do the others come from?" (day-6, 2026-12-27). */
import { expect, it } from 'vitest'
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import type { HisHunters, HuntersOf } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { morningAfterBig } from '../areas/bigOne.ts'
import { forSale } from '../areas/bred.ts'
import { startIsle } from '../areas/run.ts'
import { areaOf, withArea, type Isle } from '../areas/state.ts'
import { FOR_SALE } from '../data/journey.ts'
import { cutJourney, layLeg, layingOf, onToLeg } from '../journey/legs.ts'
import { morningsOf } from '../journey/morning.ts'
import { encodeNight, journeyIn, openNight } from '../keep/nightKeep.ts'
import { atTheDoor } from '../testing/cut.ts'
import { isleWith } from '../testing/isleWith.ts'
import { AT } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { pensOfPacks } from './animals/alongside.ts'
import { whoIs } from './animals/spawn.ts'
import { roadPairs, whoWalks } from './hisHunters.ts'
import { withOneNight } from './oneNight.ts'

const saf = (n: number, home = 3, species: HuntersOf['species'] = 'velociraptor'): HuntersOf => ({ area: AT.safari, home, species, n })
const named = (name: string, home: number, species: HuntersOf['species'], area: HuntersOf['area'] = 'landing'): HuntersOf => ({ area, home, species, n: 1, name, coat: name, genes: {} })
const basil = named('Basil', 12, 'dilophosaurus')
const pack = (id: number, cell: number, count = 2, cause: object = { kind: 'scatter' }) => ({ id, cell, count, species: 'dilophosaurus', strength: 2, behaviour: 'feeding', cause })
const level = (packs: readonly object[], animals: readonly object[] = [{ pen: 12, species: 'dilophosaurus', state: 'loose', cells: [0] }]): BreachLevel => ({ cellWorldMetres: 24, packs, animals, bigOne: { pen: 1 } }) as unknown as BreachLevel
const names = (l: BreachLevel): readonly string[] => l.packs.map((p) => `${p.species.slice(0, 5)} ${p.who!.map((h) => (h === null ? '?' : h.name ?? h.home)).join('+')}`)

it('has the one he owns once, alone, and the others by the numbers he has', () => {
  const his: HisHunters = { here: [basil], come: [[saf(5)], [named('Ivy', 6, 'velociraptor', AT.aviary)]], back: [], most: 'velociraptor' }
  const night = whoWalks(level([pack(0, 5), pack(1, 9), pack(2, 1, 1), pack(3, 2), pack(4, 3), { ...pack(5, 4), species: 'compy' }]), his, 'landing')
  // He goes alone, so he has the place of the one that went alone; five of the range, Ivy with one of them, and where he has no more nobody he knows, of the kind he has most of.
  expect(names({ ...night, packs: night.packs.slice(0, 5) })).toEqual(['veloc 3+3', 'veloc 3+Ivy', 'dilop Basil', 'veloc 3+?', 'veloc 3+?'])
  expect(night.packs.map((p) => p.count)).toEqual([2, 2, 1, 2, 2, 2])
  expect(night.packs[2]!.cause).toEqual({ kind: 'fence', pen: 12 })
  expect(pensOfPacks(night).get(night.packs[2]!.id)).toBe(12)
  expect(pensOfPacks(night).get(night.packs[0]!.id)).toBeNull()
  expect(night.packs[5]!.who).toBeUndefined()
})

it('has one of its own kind with whoever has a name, and leaves at home who is at home', () => {
  const his: HisHunters = { here: [basil], come: [[saf(4, 7, 'dilophosaurus')]], back: [], most: 'dilophosaurus' }
  expect(names(whoWalks(level([pack(0, 9), pack(1, 1)]), his, 'landing'))).toEqual(['dilop 7+7', 'dilop Basil+7'])
  const home = level([pack(0, 9)], [{ pen: 12, species: 'dilophosaurus', state: 'held', cells: [0] }])
  expect(names(whoWalks(home, his, 'landing'))).toEqual(['dilop 7+7'])
  // The pair of his pen is his; of a second one from it nobody can say so.
  const two = whoWalks(level([pack(0, 9, 2, { kind: 'fence', pen: 12 }), pack(1, 1, 2, { kind: 'fence', pen: 12 })]), his, 'landing')
  expect(names(two)).toEqual(['dilop Basil+7', 'dilop 7+7'])
  expect(two.packs.map((p) => p.cause.kind)).toEqual(['fence', 'scatter'])
})

it('gives whoever has a name one of its own kind before the rest have theirs', () => {
  // A player's late island: nineteen on the range, and Sprout alone beside them, for they had all gone with one another.
  const sprout = named('Sprout', 16, 'velociraptor'), animals = [{ pen: 16, species: 'velociraptor', state: 'loose', cells: [28] }]
  expect(names(whoWalks(level([pack(0, 1), pack(1, 9), pack(2, 29)], animals), { here: [sprout], come: [[saf(3)]], back: [], most: 'velociraptor' }, 'landing'))).toEqual(['veloc 3+?', 'veloc 3+?', 'veloc Sprout+3'])
})

it('has nobody a second time while there are others, nor as the second of a pair', () => {
  const back = [named('Fennel', 9, 'dilophosaurus', AT.hatchery)]
  // Basil has no other of his kind but Fennel, whom he has met: he goes alone, though the plain has raptors enough.
  expect(names(whoWalks(level([pack(0, 1), pack(1, 9)]), { here: [basil], come: [[saf(9)]], back, most: 'velociraptor' }, 'landing'))).toEqual(['dilop Basil', 'veloc 3+3'])
  // With nobody else left she comes again, and not somebody new in her place.
  expect(names(whoWalks(level([pack(0, 1), pack(1, 9), pack(2, 11)]), { here: [basil], come: [], back, most: 'velociraptor' }, 'landing'))).toEqual(['dilop Basil', 'dilop Fennel', 'veloc ?+?'])
})

it('has one with a name on a range lead a pair of that range (R425)', () => {
  const hazel: HuntersOf = { ...named('Hazel', 31, 'velociraptor', AT.safari), range: 3 }, his: HisHunters = { here: [hazel], come: [[saf(9)]], back: [], most: 'velociraptor' }
  const night = whoWalks(level([pack(0, 1), pack(1, 9, 2, { kind: 'ground', ground: 3 })], []), his, AT.safari)
  expect(names(night)).toEqual(['veloc 3+3', 'veloc Hazel+3'])
  expect(night.packs[1]!.cause).toEqual({ kind: 'fence', pen: 31 })
})

it('meets two ranges by their numbers, and has who got away by day lead on the road', () => {
  const his: HisHunters = { here: [], come: [[saf(8), saf(2, 4, 'dilophosaurus')]], back: [], most: 'velociraptor' }
  const road = roadPairs(his, [named('Quill', 902, 'dilophosaurus', AT.aviary)], 5)
  const told = (pairs: typeof road) => pairs.map((p) => p.who.map((h) => (h === null ? '?' : h.name ?? h.home)))
  expect(told(road)).toEqual([['Quill', 4], [3, 3], [3, 3], [3, 3], [3, 3]])
  // On the road that has one alone (R418) it is he, and nobody is told off to go with him.
  expect(told(roadPairs(his, [named('Quill', 902, 'dilophosaurus', AT.aviary)], 3, true))).toEqual([['Quill'], [3, 3], [3, 3]])
})

it('makes nobody up where he has too few (R431): those places are open, the pens are the last to have somebody, and an empty one stands shut', () => {
  const his: HisHunters = { here: [basil], come: [[saf(1)]], back: [named('Fennel', 9, 'dilophosaurus', AT.hatchery)], most: 'velociraptor', again: { rest: [named('Nettle', 4, 'velociraptor', AT.stables)], most: 9 } }
  const hatch = (pack: number) => ({ hold: 'asleep', keeps: { pack }, holder: { pack } })
  const night = whoWalks({ ...level([pack(0, 5), pack(1, 1), pack(2, 9), pack(3, 2), pack(4, 3)]), rooms: [{ hatches: [hatch(0)] }] } as unknown as BreachLevel, his, 'landing')
  // The first is a stall's: with three out and nobody more to come it has none, and Nettle, who waits at the stables, is not called.
  expect(names(night)).toEqual(['dilop Basil', 'veloc 3', 'dilop Fennel', 'dilop '])
  expect(night.packs.map((p) => p.count)).toEqual([1, 1, 1, 0])
  expect(night.rooms![0]!.hatches[0]).toEqual({ hold: 'kept' })
  // With next to nobody she is.
  expect(names(whoWalks(level([pack(0, 5), pack(1, 1), pack(2, 9), pack(3, 2)]), { ...his, back: [] }, 'landing'))).toEqual(['veloc 3', 'dilop Basil', 'veloc Nettle', 'dilop '])
  // Where only raptors are about the open places are theirs, through the houses and all.
  expect(names(whoWalks(level([pack(0, 5), pack(1, 1)], []), { ...his, here: [], back: [], again: { rest: [], most: 9 } }, 'landing'))).toEqual(['veloc 3', 'veloc '])
  // Seven of a range for five places are three pairs and one alone, and not five alone; Basil has the first of them.
  const seven = whoWalks(level([pack(0, 5), pack(1, 9), pack(2, 1), pack(3, 2), pack(4, 3)]), { here: [basil], come: [[saf(4), saf(3, 7, 'dilophosaurus')]], back: [], most: 'velociraptor', again: { rest: [], most: 9 } }, 'landing')
  expect(names(seven)).toEqual(['veloc 3+3', 'veloc 3+3', 'dilop Basil+7', 'dilop 7+7', 'dilop '])
  // A road's are the same, and none stands for another.
  expect(roadPairs({ ...his, here: [] }, [], 4).map((p) => p.who.map((h) => h!.name ?? h!.home))).toEqual([[3], ['Fennel'], ['Nettle'], []])
})

/** The name of the one the whole night is about: none the game gives (areas/site.ts `freeName`), or the island may have another of that name, as it had of "Basil" (2026-12-28: a raptor at the hatchery). */
const HIS_OWN = 'Old Basil'
/** An island of a scripted player with one crested one of his own on the landing, painted, and ninety raptors on each range that has a pack: enough for a whole night. */
const owner = (): Isle => {
  const played = isleWith((i) => i.areas.some((a) => a.ranges.some((r) => r.pack))), isle: Isle = { ...played, areas: played.areas.map((x) => ({ ...x, ranges: x.ranges.map((r) => (r.pack ? { ...r, pack: { kind: 'velociraptor' as const, n: 90 } } : r)) })) }, a = areaOf(isle, 'landing')!, i = a.site.pens.findIndex((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus'), at = i < 0 ? 0 : i
  return withArea(isle, { ...a, site: { ...a.site, pens: a.site.pens.map((p, k) => (k === at ? { ...p, species: 'dilophosaurus' as const, name: HIS_OWN, coat: 'violet', fence: 'wire' as const } : p)) } })
}

it('is so over a whole night, as it is laid, kept and opened again, and in the morning', () => {
  const isle = owner(), cut = cutJourney(isle)!, first = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  const met = new Map<string, number>()
  const heads = new Map<string, number>(isle.areas.flatMap((a) => a.ranges.flatMap((r) => (r.pack ? [[`${a.id}${r.id}`, r.pack.n] as const] : []))))
  let act: BreachAct = first
  for (let leg = 0; leg < 3; leg++) {
    const here = new Map<string, number>()
    for (const p of act.level.packs) {
      if (p.species === 'compy') continue
      expect(p.who?.length, 'each of them is told').toBe(p.count)
      expect(p.who!.every((h) => h !== null), 'and there is nobody he does not know').toBe(true)
      // By where each lives, and not by its name: this island may have had a Basil before.
      for (const h of p.who!) if (h !== null) here.set(`${h.area}${h.home}`, (here.get(`${h.area}${h.home}`) ?? 0) + 1)
    }
    // Nobody twice at once, and of a range no more than it has.
    for (const [who, n] of here) { expect(n, who).toBeLessThanOrEqual(heads.get(who) ?? 1); met.set(who, (met.get(who) ?? 0) + 1) }
    // Laid again from what the save has of the journey it is the same night.
    if (leg > 0) expect(layLeg(isle, journeyIn(encodeNight(act, 0), isle)!).level.packs).toEqual(act.level.packs)
    if (leg < 2) act = onToLeg(isle, act, 1)
  }
  // By name each is met once, on whatever leg.
  for (const [who, n] of met) if (!heads.has(who)) expect(n, who).toBe(1)

  // He wears by night what he wears by day, and nobody else does.
  const his = first.breach.actors.filter((a) => whoIs(first.level, a)?.name === HIS_OWN), { coats } = breachView(first, [])
  for (const a of his) expect(coats?.[`actor:${a.id}`]).toBe('violet')
  expect(Object.entries(coats ?? {}).filter(([k, c]) => k.startsWith('actor:') && c === 'violet')).toHaveLength(first.breach.actors.some((a) => (a.pen as number | null) !== null && coats?.[`actor:${a.id}`] === 'violet') ? 1 : his.length)

  // One that was only grazed is of no pair while it is off by itself (R423), and is who it is.
  for (const a of first.breach.actors) if (a.pack !== null) expect(whoIs(first.level, { ...a, pack: null, grazed: { away: { pack: a.pack } } } as unknown as typeof a)).toEqual(whoIs(first.level, a))

  // A night begun before this goes on with the hunters it has.
  const { hunters: _h, ...old } = first.journey, was = { ...old, leg: { kind: 'area' as const, area: 'landing' as const } }, older = layLeg(isle, was)
  expect(older.level.packs.every((p) => p.who === undefined)).toBe(true)
  expect(openNight(encodeNight(older, 0), layLeg(isle, was))!.breach.actors.map((a) => a.kind)).toEqual(older.breach.actors.map((a) => a.kind))

  // Three of a range's fell on the landing: they are missed on the range, wherever that is.
  const range = isle.areas.flatMap((a) => a.ranges.map((r) => ({ a, r }))).find(({ r }) => r.pack)!
  const r = startIsle(isle), journey = { past: [{ area: 'landing', broken: [], dead: [], fallen: [] }], hunters: { came: [], fell: [{ area: range.a.id, home: range.r.id, n: 3 }] } } as unknown as Parameters<typeof morningsOf>[1]
  r.cut = true
  const [landing, ...others] = morningsOf(isle, journey, { ending: 'escape', there: [], hits: [], reloads: 0, fates: [] } as unknown as EndingCard)
  morningAfterBig(r, landing!.report, others)
  expect(areaOf(r.isle, range.a.id)!.ranges.find((x) => x.id === range.r.id)!.pack!.n).toBe(range.r.pack!.n - 3)

  // R431: the raptor that was for sale fell: in the morning another stands there to be bought, and the crested one is who it was.
  const shop = startIsle(isle), [here] = morningsOf(isle, { ...journey, hunters: { came: [], fell: [{ area: 'landing', home: FOR_SALE.velociraptor, n: 1 }] } }, { ending: 'escape', there: [], hits: [], reloads: 0, fates: [] } as unknown as EndingCard)
  shop.cut = true
  morningAfterBig(shop, here!.report)
  // Whoever stands there on the days to come: two of one kind may by chance be born alike.
  const sold = (i: Isle, s: 'velociraptor' | 'dilophosaurus') => [0, 4, 8, 12].map((d) => forSale({ ...i, day: isle.day + d }, s))
  expect(sold(shop.isle, 'velociraptor')).not.toEqual(sold(isle, 'velociraptor'))
  expect(sold(shop.isle, 'dilophosaurus')).toEqual(sold(isle, 'dilophosaurus'))
}, 300_000)
