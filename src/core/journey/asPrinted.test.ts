/**
 * R437 (playtest far-11, 2026-12-27: "Bore left at the junction, as I thought south; the map puts me north of the gate. Second time that road does this to me. The paper lies about the island. Trust in it
 * down."): a road of the night turns as the printed map has it. Every road there can be: from each area to every one, two and three of the others, and to the town.
 */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { KINDS, zoneId, type HeartId } from '../data/areas.ts'
import { createRng } from '../rng.ts'
import { AS_PRINTED } from '../data/journey.ts'
import { ISLE_HALTS } from '../data/isleRoads.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, PERSON, reached } from '../ground/ways.ts'
import { armsOnIsle, looksOnIsle, placeOnIsle, together } from '../paper/onIsle.ts'
import { oneNight } from '../testing/oneNight.ts'
import { branchesOf, wayBetween } from './isleWays.ts'
import { roadNight } from './road.ts'
import { roadLies, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

/** Whether the roads that leave it and are shut are switched on. */
const SHUT = (AS_PRINTED.stubs.most as number) > 0
const IDS = Object.keys(ISLE_HALTS) as HeartId[], DEG = 180 / Math.PI
const setsFrom = (from: HeartId): Goal[][] => {
  const o = IDS.filter((i) => i !== from)
  return [['town'], ...o.flatMap((a, i) => [[a], ...o.slice(i + 1).flatMap((b, k) => [[a, b], ...o.slice(i + k + 2).map((c) => [a, b, c])])])]
}
const spec = (seed: number, from: HeartId, to: readonly Goal[]): RoadSpec => ({ seed: seed * 16 + 1, from, to, late: 1, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] })
const ROADS = IDS.flatMap((from) => setsFrom(from).map((to) => ({ from, to })))
const headed = (a: Vec2, b: Vec2): number => Math.atan2(b.z - a.z, b.x - a.x)
/** From one heading to another, degrees to the right. */
const turned = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a)) * DEG
/** How far a line turns to the right about a place along it, looked at so far to either side. */
const turnAt = (line: readonly Vec2[], s: number, by: number): number => { const at = (m: number): Vec2 => pointAlong(line, Math.max(0, Math.min(metresOf(line), m))).at; return turned(headed(at(s - by), at(s)), headed(at(s), at(s + by))) }
/** Two places a few steps apart about one along a line. */
const step = (line: readonly Vec2[], s: number): [Vec2, Vec2] => [pointAlong(line, s - 3).at, pointAlong(line, s + 3).at]
/** The right angles of a printed way: how far along each is and to which hand; a corner cut off by a short slant is one. */
function anglesOf(way: readonly Vec2[]): { readonly m: number; readonly hand: 1 | -1 }[] {
  return way.slice(1, -1).flatMap((_, i) => { const m = metresOf(way.slice(0, i + 2)), t = turnAt(way, m, 1.5); return Math.abs(t) > 60 ? [{ m, hand: t > 0 ? 1 as const : -1 as const }] : [] })
}

describe('a road of the night and the printed map', () => {
  const laid = ROADS.map(({ from, to }, i) => ({ from, to, name: `${from} to ${to.join(', ')}`, ways: to.map((t) => wayBetween(from, t)), lies: roadLies(spec(1 + (i % 24), from, to)) }))

  it('turns to the hand the paper has it, by a good forty degrees, in its order and about where the paper has it', () => {
    const wrong: string[] = []
    let corners = 0, strays = 0, slight = 0
    for (const { name, ways, lies } of laid) lies.lines.forEach((line, i) => {
      const long = metresOf(line), far = metresOf(ways[i]!), parts = lies.fork === null ? -99 : offLine(line, lies.fork).along, print = lies.prints![i]!
      expect(print.every(([g, p], k) => k === 0 || (g > print[k - 1]![0] && p > print[k - 1]![1])), `${name}: goes on on both`).toBe(true)
      for (const { m, hand } of anglesOf(ways[i]!)) {
        const at = print.slice(1, -1).find(([, p]) => Math.abs(p - m) < 60)
        if (at === undefined) { wrong.push(`${name}, arm ${i}: no corner for the paper's at ${m}`); continue }
        corners++
        strays += Math.abs(at[0] / long - at[1] / far)
        // At the fork two arms may both go to that hand, the one less than the other.
        const turn = turned(headed(...step(line, at[0] - 28)), headed(...step(line, at[0] + 28))) * hand
        const forks = Math.abs(at[0] - parts) < 5
        if (!forks && turn < 40) slight++
        if (turn < (forks ? 10 : 33)) wrong.push(`${name}, arm ${i}: ${turn.toFixed(0)} degrees at ${at[0].toFixed(0)} m`)
      }
    })
    expect(corners).toBeGreaterThan(3000)
    expect(wrong.slice(0, 12)).toEqual([])
    expect(slight / corners, 'share of the corners that are less than forty degrees').toBeLessThan(0.02)
    expect(strays / corners, 'share of the way a corner lies from where the paper has it').toBeLessThan(0.13)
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
      expect(metres, name).toBeGreaterThan(440)
      expect(metres, name).toBeLessThan(720)
      for (let m = 0; m < metres; m += 12) {
        const p = pointAlong(line, m).at
        for (let n = m + 170; n < metres; n += 12) expect(distance(p, pointAlong(line, n).at), `${name}: arm ${i} by itself`).toBeGreaterThan(50)
        if (m > s + 110) lies.lines.forEach((o, k) => { if (k !== i) expect(offLine(o, p).d, `${name}: arms ${i} and ${k}`).toBeGreaterThan(40) })
      }
    }
    // As long as they were by chance (555), so that a night takes no longer.
    expect(long.reduce((a, b) => a + b, 0) / long.length).toBeLessThan(580)
  })

  it('the ring and the arrow go as the paper’s way goes, on the road and beside it', () => {
    const on: number[] = [], beside: number[] = [], drawn = (lies: Lies, ways: readonly (readonly Vec2[])[]) => armsOnIsle(lies.lines, lies.fork, ways, lies.prints)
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
            const ring = headed(placeOnIsle(arms, step(o, -5)).at, placeOnIsle(arms, step(o, 5)).at), arrow = looksOnIsle(arms, p, along)
            for (const a of [ring, arrow]) (o === 0 ? on : beside).push(off(a))
          }
        }
      })
    }
    const over = (all: readonly number[], most: number): number => all.filter((a) => a > most).length / all.length
    // Until 2026-12-27 one step in ten on the road, and one in thirteen beside it.
    expect(over(on, 35), 'of the steps on a road, the share on which either is out by more than 35 degrees').toBeLessThan(0.003)
    expect(over(beside, 60), 'of those thirty metres off it, by more than 60').toBeLessThan(0.02)
  }, 60_000)

  it.skipIf(!SHUT)('where the paper has a junction he cannot take tonight a road leaves to that hand, at the most two, those by the gates first', () => {
    let some = 0
    for (const { name, from, to, ways, lies } of laid) {
      const all = branchesOf(ways, [from, ...to])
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
    expect(some / laid.length).toBeGreaterThan(0.9)
  })
})

it('a road to a zone with a place of its own, wherever on the island that is, is laid, and as the paper has it but for a few in a hundred', () => {
  // R449: by a spur at any angle and of any length, or with its halt on a road itself. Until it was tried, two in a hundred of them threw, and a night with such a road could not have been laid.
  const rng = createRng(11), pick = <T>(l: readonly T[]): T => l[rng.int(l.length)]!
  let all = 0, printed = 0
  for (let k = 0; k < 120; k++) {
    const places: HeartId[] = [...IDS, ...Array.from({ length: 6 }, (_, i) => zoneId(pick(KINDS), 2 + i, rng.int(11), rng.int(7)))], from = pick(places), to: Goal[] = [...new Set(Array.from({ length: 1 + rng.int(3) }, () => pick(places)))].filter((g) => g !== from)
    const lies = roadLies(spec(1 + (k % 24), from, to.length === 0 ? ['town'] : to))
    all++
    if (lies.prints !== undefined) printed++
    for (const l of lies.lines) { expect(l.every((p) => Number.isFinite(p.x + p.z)), `${from} to ${to.join(', ')}`).toBe(true); expect(metresOf(l)).toBeGreaterThan(330) }
  }
  // Counted on three hundred and more: two to four in a hundred go by the old laying. These zones are thrown anywhere, over one another too, which the player's own are not.
  expect(printed / all).toBeGreaterThan(0.93)
}, 120_000)

describe('a road that is shut', () => {
  const from = oneNight('compact')
  it.skipIf(!SHUT).each([[1, 'hatchery', ['stables']], [2, 'landing', ['high', 'hatchery']], [3, 'stables', ['town']], [4, 'aviary', ['stables', 'hatchery', 'woods']], [5, 'townroad', ['safari', 'high']], [7, 'woods', ['stables']]] as const)('%i, %s to %s: is walked up to what shuts it and no farther, nor round it, and has its board', (seed, of, to) => {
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
    const now = spec(3, 'hatchery', ['stables', 'high']), was = roadLies({ ...now, byChance: true })
    expect(was.stubs).toEqual([])
    expect(was.prints).toBeUndefined()
    expect(was.lines).not.toEqual(roadLies(now).lines)
    // As 250 laid it, to the bit: so a night left on it goes on on the ground it was left on (nightKeep.ts), and the mark is no part of that.
    expect(was.lines.map((l) => [metresOf(l), pointAlong(l, 200).at])).toEqual([[539.4889449974121, { x: 431.48179978833156, z: 266.59707774058063 }], [618.0920961676476, { x: 432.7777781162752, z: 265.19855719759414 }]])
    expect(roadNight({ ...now, byChance: true }, from).level.road!.spec).toEqual(now)
  })
})
