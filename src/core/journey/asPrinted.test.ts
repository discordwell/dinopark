/**
 * R437 (playtest far-11, 2026-12-27: "Bore left at the junction, as I thought south; the map puts me north of the gate. Second time that road does this to me. The paper lies about the island. Trust in it
 * down."): a road of the night turns as the printed map has it. Every road there can be on two islands of squares: from each zone to every one, two and three of the others, and to the town; and every third of those
 * between whole areas, where they lay before there were squares.
 */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { zonesOn } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { createRng } from '../rng.ts'
import { AS_PRINTED } from '../data/journey.ts'
import type { ZoneOn } from '../squares/zones.ts'
import { MANY_ISLES, manyMore } from '../testing/manyOfAKind.ts'
import { distance, right, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, PERSON, reached } from '../ground/ways.ts'
import { armsOnIsle, looksOnIsle, placeOnIsle, together } from '../paper/onIsle.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { startJourney } from './areas.ts'
import { branchesOf } from './isleWays.ts'
import { wayBetween, waysFor } from './place.ts'
import { roadNight } from './road.ts'
import { endsOf } from './roadLand.ts'
import { roadLies, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

/** Whether the roads that leave it and are shut are switched on. */
const SHUT = (AS_PRINTED.stubs.most as number) > 0
const DEG = 180 / Math.PI
/** One of every kind, but for resorts. */
const BLOCKS: readonly ZoneOn[] = ZONES.filter((z) => kindOf(z.id) !== 'resort')
const setsFrom = (ids: readonly HeartId[], from: HeartId): Goal[][] => {
  const o = ids.filter((i) => i !== from)
  return [['town'], ...o.flatMap((a, i) => [[a], ...o.slice(i + 1).flatMap((b, k) => [[a, b], ...o.slice(i + k + 2).map((c) => [a, b, c])])])]
}
const spec = (seed: number, from: HeartId, to: readonly Goal[], zones: readonly ZoneOn[] = BLOCKS): RoadSpec => ({ seed: seed * 16 + 1, zones, from, to, late: 1, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] })
const roadsOn = (zones: readonly ZoneOn[]): { from: HeartId; to: Goal[]; zones: readonly ZoneOn[] }[] => { const ids = zones.map((z) => z.id); return ids.flatMap((from) => setsFrom(ids, from).map((to) => ({ from, to, zones }))) }
const ROADS = [...MANY_ISLES.slice(0, 2).flatMap((i) => roadsOn(zonesOn(i))), ...roadsOn(BLOCKS).filter((_, i) => i % 3 === 0)]
const headed = (a: Vec2, b: Vec2): number => Math.atan2(b.z - a.z, b.x - a.x)
/** From one heading to another, degrees to the right. */
const turned = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a)) * DEG
/** How far a line turns to the right about a place along it, looked at so far to either side. */
const turnAt = (line: readonly Vec2[], s: number, by: number): number => { const at = (m: number): Vec2 => pointAlong(line, Math.max(0, Math.min(metresOf(line), m))).at; return turned(headed(at(s - by), at(s)), headed(at(s), at(s + by))) }
/** Two places a few steps apart about one along a line. */
const step = (line: readonly Vec2[], s: number): [Vec2, Vec2] => [pointAlong(line, s - 3).at, pointAlong(line, s + 3).at]
/** The right angles of a printed way: how far along each is and to which hand; a corner cut off by a short slant is one. That from a gate's own few steps on to the road is none, but where the ways part there. */
function anglesOf(way: readonly Vec2[], parts: number): { readonly m: number; readonly hand: 1 | -1 }[] {
  const near = (m: number): boolean => Math.abs(m - parts) > 1 && (m < AS_PRINTED.mouth || m > metresOf(way) - AS_PRINTED.mouth)
  return way.slice(1, -1).flatMap((_, i) => { const m = metresOf(way.slice(0, i + 2)), t = turnAt(way, m, 1.5); return Math.abs(t) > 60 && !near(m) ? [{ m, hand: t > 0 ? 1 as const : -1 as const }] : [] })
}

describe('a road of the night and the printed map', () => {
  const laid = ROADS.map(({ from, to, zones }, i) => { const road = spec(1 + (i % 24), from, to, zones); return { road, from, to, name: `${from} to ${to.join(', ')}`, ways: to.map((t) => wayBetween(road, t)), lies: roadLies(road) } })

  it('turns to the hand the paper has it, by a good forty degrees, in its order and about where the paper has it', () => {
    const wrong: string[] = []
    let corners = 0, strays = 0, slight = 0, left = 0
    for (const { name, ways, lies } of laid) lies.lines.forEach((line, i) => {
      const long = metresOf(line), far = metresOf(ways[i]!), parts = lies.fork === null ? -99 : offLine(line, lies.fork).along, print = lies.prints![i]!
      expect(print.every(([g, p], k) => k === 0 || (g > print[k - 1]![0] && p > print[k - 1]![1])), `${name}: goes on on both`).toBe(true)
      const forksAt = ways.length > 1 ? together(ways) : -99
      for (const { m, hand } of anglesOf(ways[i]!, forksAt)) {
        const at = print.slice(1, -1).filter(([, p]) => Math.abs(p - m) < 60).sort((a, b) => Math.abs(a[1] - m) - Math.abs(b[1] - m))[0]
        // Of a road that turns more often than there is room for, some are left out (AS_PRINTED.corners), and never where the ways part.
        if (at === undefined) { left++; if (Math.abs(m - forksAt) < 1) wrong.push(`${name}, arm ${i}: no corner for the paper's at ${m}`); continue }
        corners++
        strays += Math.abs(at[0] / long - at[1] / far)
        // At the fork two arms may both go to that hand, the one less than the other.
        const turn = turned(headed(...step(line, at[0] - 28)), headed(...step(line, at[0] + 28))) * hand
        const forks = Math.abs(at[0] - parts) < 5
        if (!forks && turn < 40) slight++
        if (turn < (forks ? 10 : 24)) wrong.push(`${name}, arm ${i}: ${turn.toFixed(0)} degrees at ${at[0].toFixed(0)} m`)
      }
    })
    expect(corners).toBeGreaterThan(2000)
    expect(wrong.slice(0, 12)).toEqual([])
    expect(left / (left + corners), 'share of the paper’s corners the ground has no room for').toBeLessThan(0.3)
    expect(slight / corners, 'share of the corners that are less than forty degrees').toBeLessThan(0.02)
    expect(strays / corners, 'share of the way a corner lies from where the paper has it').toBeLessThan(0.17)
  })

  it('whoever goes left at the fork goes left on the paper', () => {
    for (const { name, ways, lies } of laid) if (lies.fork !== null) {
      const s = offLine(lies.lines[0]!, lies.fork).along
      for (let i = 0; i < ways.length; i++) for (let k = i + 1; k < ways.length; k++) {
        // Where the paper parts these two.
        const m = together([ways[i]!, ways[k]!]), on = (w: readonly Vec2[], at: number): number => turned(headed(pointAlong(w, at - 2).at, pointAlong(w, at).at), headed(pointAlong(w, at).at, pointAlong(w, at + 2).at))
        const paper = on(ways[k]!, m) - on(ways[i]!, m), out = (l: readonly Vec2[]): number => turned(headed(pointAlong(l, s - 30).at, pointAlong(l, s).at), headed(pointAlong(l, s).at, pointAlong(l, s + 40).at)), ground = out(lies.lines[k]!) - out(lies.lines[i]!)
        expect(Math.sign(ground), `${name}: ${i} and ${k}, ${paper.toFixed(0)} on the paper, ${ground.toFixed(0)} on the ground`).toBe(Math.sign(paper))
        expect(Math.abs(ground), `${name}: ${i} and ${k} are told apart`).toBeGreaterThan(25)
      }
    }
  })

  it('is one road up to where its arms part, point for point', () => {
    for (const { name, lies } of laid) if (lies.fork !== null) {
      const s = offLine(lies.lines[0]!, lies.fork).along - 26, trunk = lies.lines[0]!.filter((_, i, l) => metresOf(l.slice(0, i + 1)) < s)
      expect(trunk.length, name).toBeGreaterThan(20)
      for (const l of lies.lines) expect(l.slice(0, trunk.length), name).toEqual(trunk)
    }
  })

  it('no arm crosses another or itself, none is a road out of all proportion, and each comes in at the edge of its ground', () => {
    const long: number[] = []
    for (const { name, lies } of laid) for (const [i, line] of lies.lines.entries()) {
      const s = lies.fork === null ? 0 : offLine(line, lies.fork).along, metres = metresOf(line)
      long.push(metres)
      expect(metres, name).toBeGreaterThan(430)
      expect(metres, name).toBeLessThan(770)
      for (let m = 0; m < metres; m += 12) {
        const p = pointAlong(line, m).at
        for (let n = m + 170; n < metres; n += 12) expect(distance(p, pointAlong(line, n).at), `${name}: arm ${i} by itself`).toBeGreaterThan(50)
        if (m > s + 110) lies.lines.forEach((o, k) => { if (k !== i) expect(offLine(o, p).d, `${name}: arms ${i} and ${k}`).toBeGreaterThan(38) })
      }
    }
    // As long as they were by chance (555), so that a night takes no longer.
    expect(long.reduce((a, b) => a + b, 0) / long.length).toBeLessThan(580)
  })

  it('the ring and the arrow go as the paper’s way goes, on the road and beside it', () => {
    const on: number[] = [], beside: number[] = [], looks: number[] = [], ends: number[] = [], gates: number[] = [], drawn = (lies: Lies, ways: readonly (readonly Vec2[])[]) => armsOnIsle(lies.lines, lies.fork, ways, lies.prints)
    for (const { ways, lies } of laid.filter((_, i) => i % 3 === 0)) {
      const arms = drawn(lies, ways)
      lies.lines.forEach((line, i) => {
        const parts = lies.fork === null ? -99 : offLine(line, lies.fork).along
        for (let s = 10; s < metresOf(line) - 10; s += 10) {
          const { at, along } = pointAlong(line, s), step = (o: number, by: number): Vec2 => ({ x: at.x + along.x * by - along.z * o, z: at.z + along.z * by + along.x * o })
          // Which way the paper goes there: between the ways it goes a few steps before and behind, for it is round a corner sooner than he is.
          const print = lies.prints![i]!, paper = (m: number): number => { const k = Math.max(1, print.findIndex(([g]) => g >= m)), [a, b] = [print[k - 1]!, print[k]!], p = a[1] + ((m - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); return headed(pointAlong(ways[i]!, p - 1).at, pointAlong(ways[i]!, p + 1).at) }
          const near = [-28, -14, 0, 14, 28].map((d) => paper(Math.max(2, Math.min(metresOf(line) - 2, s + d)))), off = (a: number): number => { const t = near.map((n) => turned(n, a)); return Math.min(...t) <= 0 && Math.max(...t) >= 0 && Math.max(...t) - Math.min(...t) < 180 ? 0 : Math.min(...t.map(Math.abs)) }
          for (const o of [0, 30, -30]) {
            const p = step(o, 0)
            if (o !== 0 && (Math.abs(s - parts) < 40 || lies.lines.some((l, k) => k !== i && offLine(l, p).d < 45))) continue
            const ring = headed(placeOnIsle(arms, step(o, -5)).at, placeOnIsle(arms, step(o, 5)).at)
            // Where the sheet has less than a metre for one of the ground's the ring all but stands still, at the least 34 metres wide, and which way it creeps says nothing; his arrow does (2027-01-01).
            const k = Math.max(1, print.findIndex(([g]) => g >= s)), moves = (print[k]![1] - print[k - 1]![1]) / (print[k]![0] - print[k - 1]![0]) >= 1
            if (o !== 0 || moves) (o === 0 ? on : beside).push(off(ring))
            // And his arrow points to where that lies on the paper which he looks at: here the road, as far on as he sees by night. At the beginning of every second road, and before the town's gate, it lay up to a right angle aside (2027-01-02).
            const sees = pointAlong(line, Math.min(metresOf(line), s + 35)).at, far = distance(p, sees), arrow = looksOnIsle(arms, p, { x: (sees.x - p.x) / far, z: (sees.z - p.z) / far }), aside = Math.abs(turned(headed(placeOnIsle(arms, p).at, placeOnIsle(arms, sees).at), arrow))
            looks.push(aside)
            if (o === 0 && (s <= 20 || metresOf(line) - s < 90)) ends.push(aside)
            // At the gate he goes to, from where its letters are large.
            const gate = line.at(-1)!, to = distance(p, gate)
            if (to > 20 && to < 75) gates.push(Math.abs(turned(headed(placeOnIsle(arms, p).at, placeOnIsle(arms, gate).at), looksOnIsle(arms, p, { x: (gate.x - p.x) / to, z: (gate.z - p.z) / to }))))
          }
        }
      })
    }
    const over = (all: readonly number[], most: number): number => all.filter((a) => a > most).length / all.length
    // Until 2026-12-27 one step in ten on the road, and one in thirteen beside it. Between whole areas three in a thousand; a corner the ground has no room for the ring goes round while he goes straight on: 0.0186 with
    // the roads of an island of nine zones among them (2026-12-28; the limit was 0.016).
    expect(over(on, 35), 'of the steps on a road, the share on which the ring is out by more than 35 degrees').toBeLessThan(0.02)
    expect(over(beside, 60), 'of those thirty metres off it, by more than 60').toBeLessThan(0.04)
    // Until 2027-01-02 9 in a hundred of them, and 13 of those at the ends of a road; now 3 and 5.
    expect(over(looks, 35), 'of the places from which he looks along the road, the share from which his arrow points more than 35 degrees aside').toBeLessThan(0.05)
    // Once round on the ground is once round on the paper: where that has the land all but flat in one line the whole circle was smeared, and four in a thousand lay the other way; now one (2027-01-02).
    expect(over(looks, 90), 'of them, more than a right angle aside').toBeLessThan(0.002)
    expect(over(ends, 35), 'of those by the gate he comes out of and before the one he goes to').toBeLessThan(0.05)
    expect(over(gates, 20), 'of those from which he looks at the gate, the share from which his arrow points more than 20 degrees past it').toBeLessThan(0.05)
  }, 60_000)

  it.skipIf(!SHUT)('where the paper has a junction he cannot take tonight a road leaves to that hand, at the most two, those by the gates first', () => {
    let some = 0
    for (const { road, name, from, to, ways, lies } of laid) {
      const all = branchesOf(waysFor(road), ways)
      expect(lies.stubs.length).toBeLessThanOrEqual(2)
      some += lies.stubs.length > 0 ? 1 : 0
      for (const s of lies.stubs) {
        expect([from, ...to], `${name}: ${s.to} is no place he can go tonight`).not.toContain(s.to)
        const m = lies.prints![s.arm]!, paper = all.filter((b) => b.way === s.arm && b.leads.includes(s.to)), line = lies.lines[s.arm]!
        expect(paper.length, `${name}: the paper has it`).toBeGreaterThan(0)
        // To the hand it has on the paper, of whoever goes along the road.
        const rightOf = (on: number, comes: number, goes: number): boolean => (turned(on, goes) + 360) % 360 < (turned(on, comes + Math.PI) + 360) % 360
        const was = paper.map((b) => rightOf(b.on, b.comes, b.goes)), now = rightOf(headed(pointAlong(line, s.along).at, pointAlong(line, s.along + 16).at), headed(pointAlong(line, s.along - 16).at, pointAlong(line, s.along).at), Math.atan2(s.out.z, s.out.x))
        expect(was, `${name}: whether the way to ${s.to} is on his right`).toContain(now)
        expect(m.length).toBeGreaterThan(1)
        expect(s.far).toBeGreaterThanOrEqual(20)
        expect(s.far).toBeLessThanOrEqual(40)
      }
    }
    expect(some / laid.length).toBeGreaterThan(0.85)
  })
})

it('a road between any of an island’s zones is laid as the paper has it, however many zones there are and however far round it goes', () => {
  // R449: an island of fourteen zones, thrown on the grid. With every turn of the paper's one in five had no room and went by chance, with its arms the other way about on some.
  const rng = createRng(11), pick = <T>(l: readonly T[]): T => l[rng.int(l.length)]!
  for (const isle of MANY_ISLES) {
    const zones = zonesOn(manyMore(isle, 14, rng)), ids = zones.map((z) => z.id)
    for (let k = 0; k < 30; k++) {
      const from = pick(ids), to: Goal[] = [...new Set(Array.from({ length: 1 + rng.int(3) }, () => pick(ids)))].filter((g) => g !== from), road = spec(1 + (k % 24), from, to.length === 0 ? ['town'] : to, zones), lies = roadLies(road)
      expect(lies.prints, `${from} to ${to.join(', ')}, island ${isle.seed}`).toBeDefined()
      for (const l of lies.lines) { expect(l.every((p) => Number.isFinite(p.x + p.z)), `${from} to ${to.join(', ')}`).toBe(true); expect(metresOf(l)).toBeGreaterThan(330) }
    }
  }
}, 120_000)

// 703 (2026-12-29, island 701): two arms of the road out of the breeding zone ended 8 m from each other, each gate in the other's wall, and one went through beside the middle of both.
// Its zones as they lay: the scripted builder of that number builds another island with every rule of the day that changes.
const OF_701: readonly ZoneOn[] = [
  { id: 'landing', squares: [36, 37, 38, 48, 49, 50], halt: { x: 4, y: 0, turn: 'south' } }, { id: 'stables1@1,1', squares: [13, 14, 25], halt: { x: 0, y: 12, turn: 'east' }, land: 'shore' },
  { id: 'safari1@0,5', squares: [60, 61, 73, 74], halt: { x: 18, y: 5, turn: 'west' }, land: 'shore' }, { id: 'hatchery1@2,2', squares: [26, 27, 28, 39], halt: { x: 15, y: 0, turn: 'south' }, land: 'plain' },
  { id: 'resort1@3,0', squares: [15], halt: { x: 3, y: 10, turn: 'south' }, land: 'plain' }, { id: 'aviary1@2,4', squares: [51, 62, 63, 64], halt: { x: 12, y: 18, turn: 'north' }, land: 'cliff' },
  { id: 'townroad1@2,6', squares: [75, 86, 87], halt: { x: 18, y: 4, turn: 'west' }, land: 'plain' },
]
it('no two gates of a road on one side of its ground stand nearer than forty metres, on the islands of three players and wherever else a road can lead; and a road he was on before lies as it lay', () => {
  // Of 701 every road out of that zone, to those a night went to; of the others some of each.
  const his = [...roadsOn(OF_701).filter(({ from, to }) => from === 'hatchery1@2,2' && to.length > 1 && !to.includes('town') && !to.includes('aviary1@2,4')), ...([[32, 'squares', 1.3, 22], [29, 'zoos', 0.8, 22]] as const).flatMap(([seed, player, purse, days]) => {
    const zoo = landingZoo(seed), { areas, zones } = startJourney(playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, days, { desk: 'good' }).isle), all = roadsOn(zones).filter(({ from, to }) => to.length > 1 && [from, ...to].every((a) => areas.includes(a as HeartId)))
    return all.filter((_, i) => i % Math.ceil(all.length / 40) === 0)
  })]
  const least = ({ ends }: Lies): number => Math.min(...ends.flatMap((a, i) => ends.slice(i + 1).filter((b) => Math.cos(a.yaw - b.yaw) > 0.7).map((b) => distance(a.at, b.at)))), near: string[] = []
  for (const { from, to, zones } of [...his, ...ROADS.filter(({ to }, i) => to.length > 1 && i % 12 === 0)]) {
    const road = spec(3, from, to, zones), lies = roadLies(road), was = roadLies({ ...road, laidBy: 2 }), name = `${from} to ${to.join()}`
    expect(lies.prints, `${name} turns as the paper has it`).toBeDefined()
    expect(least(lies), name).toBeGreaterThanOrEqual(AS_PRINTED.gatesLeast)
    // Only where two stood in one another does it lie another way.
    if (least(was) < AS_PRINTED.gatesLeast) near.push(name)
    else expect(lies.ends, name).toEqual(was.ends)
  }
  expect(near.length).toBeGreaterThan(0)
}, 240_000)

it('two gates on one side of a road, however near each other, are both open in the land’s end', () => {
  // The later of two within 69 m walled up the earlier: on one island of squares nobody came to his stables (2026-12-29; found by tools/play/noWayOut.ts).
  const road = spec(2, 'landing', [AT.stables, AT.hatchery, AT.woods]), lies = roadLies(road), [, one] = lies.ends as [unknown, Lies['ends'][number]], r = right(one.yaw)
  for (const by of [30, 45, 55, 68]) for (const hand of [-1, 1]) {
    const beside = lies.ends.map((e, i) => (i === 2 ? { ...e, yaw: one.yaw, at: { x: one.at.x + r.x * by * hand, z: one.at.z + r.z * by * hand } } : e))
    for (const ends of [beside, [beside[0]!, beside[2]!, beside[1]!, ...beside.slice(3)]]) {
      const land = endsOf(road, { ...lies, ends }, [])
      for (const e of [beside[1]!, beside[2]!]) expect(land.inside(e.at), `${by} m apart, to the ${hand < 0 ? 'left' : 'right'}, ${e === beside[1] ? 'the first' : 'the second'}`).toBeGreaterThan(2)
    }
  }
})

describe('a road that is shut', () => {
  const from = oneNight('compact')
  it.skipIf(!SHUT).each([[1, AT.hatchery, [AT.stables]], [2, 'landing', [AT.high, AT.hatchery]], [3, AT.stables, ['town']], [4, AT.aviary, ['landing', AT.safari, AT.hatchery]], [5, AT.townroad, [AT.safari, AT.high]], [7, AT.woods, [AT.hatchery]]] as const)('%i, %s to %s: is walked up to what shuts it and no farther, nor round it, and has its board', (seed, of, to) => {
    const { level } = roadNight(spec(seed, of, to), from), road = level.road!, spot = (p: Vec2) => ({ ...p, y: groundAt(level, p) }), land = reached(level, PERSON, spot(pointAlong(road.lines[0]!, 4).at)), gets = (p: Vec2): boolean => isReached(level, land, spot(p), 1.2)
    expect(road.stubs?.length ?? 0).toBeGreaterThan(0)
    road.stubs!.forEach((s, i) => {
      const on = (m: number, o = 0): Vec2 => ({ x: s.at.x + s.out.x * m - s.out.z * o, z: s.at.z + s.out.z * m + s.out.x * o })
      expect(gets(on(14)), `${s.to}, ${s.by}: fourteen metres up it`).toBe(true)
      for (const m of [6, 9, 12]) for (const o of [-6, 0, 6]) expect(gets(on(s.far + m, o)), `${s.to}, ${s.by}: ${m} m past its end, ${o} aside`).toBe(false)
      const post = road.posts.find((p) => p.stub === i)!
      expect(distance(post.at, s.at)).toBeLessThan(16)
    })
  }, 60_000)

  it('a road begun before turns as it did, and has none', () => {
    const now = spec(3, AT.hatchery, [AT.stables, AT.high]), was = roadLies({ ...now, byChance: true })
    expect(was.stubs).toEqual([])
    expect(was.prints).toBeUndefined()
    expect(was.lines).not.toEqual(roadLies(now).lines)
    // That it is the road 250 laid, to the bit, was looked at here until nights on whole areas ended with those areas (R449); the mark is no part of the road.
    expect(roadNight({ ...now, byChance: true }, from).level.road!.spec).toEqual(now)
  })
})
