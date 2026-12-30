/**
 * Whatever a road of the night sends him to is come to from where he begins on it: its huts, its gates, the jeep and what that wants. On the first road of island 861 a hut stood in the wall of rock between two arms that the paper prints
 * as one, its door in the rock (2026-12-29; tools/play/noWayOut.ts found it, and it was as old as the wall). Of 228 roads with such a wall 41 had a hut in it, and one came to
 * each of those by luck alone: its door looked out of the rock.
 */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { zonesOn } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { onGround, sentTo, walksOf } from '../breach/wayThrough.ts'
import { ROAD_LIFE } from '../data/journey.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { isReached } from '../ground/ways.ts'
import { cellCentreWorld } from '../ids.ts'
import { crosses } from '../paper/onIsle.ts'
import { MANY_ISLES } from '../testing/manyOfAKind.ts'
import { oneNight } from '../testing/oneNight.ts'
import { roadFrom, startJourney } from './areas.ts'
import { wayBetween } from './place.ts'
import { roadNight } from './road.ts'
import { offLine } from './roadLine.ts'

const from = oneNight('compact')
/** Of every road there can be on an island: each ninth of those between two of whose arms a wall stands, and a few of the others. Each with a seed of its own and as late as its number says, for the jeeps go by those. */
const roadsOn = (isle: (typeof MANY_ISLES)[number]): readonly RoadSpec[] => {
  const zones = zonesOn(isle), ids = zones.map((z) => z.id)
  const all = ids.flatMap((of) => { const o = ids.filter((i) => i !== of); return [['town'], ...o.flatMap((a, i) => [[a], ...o.slice(i + 1).flatMap((b, k) => [[a, b], ...o.slice(i + k + 2).map((c) => [a, b, c])])])].map((to, i): RoadSpec => ({ seed: (isle.seed + i) * 16 + 1 + (i % 4), zones, from: of, to: to as Goal[], late: i % 4, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], cars: { drove: i % 3 } })) })
  const walled = (s: RoadSpec): boolean => { const ways = s.to.map((to) => wayBetween(s, to)); return ways.some((_, i) => ways.some((__, k) => k > i && !crosses(ways, i, k))) }
  return [...all.filter(walled).filter((_, i) => i % 9 === 4), ...all.filter((s) => !walled(s)).filter((_, i) => i % 40 === 7)]
}

/** What a road sends him to and he does not come to, and the huts that stand where its land ends. */
function amiss(spec: RoadSpec): readonly string[] {
  const { level } = roadNight(spec, from), { seen } = walksOf(level), goals = sentTo(level)
  expect(goals.length, 'it sends him somewhere').toBeGreaterThan(spec.to.length)
  const ends = level.land!.runs, off = (p: Vec2): number => Math.min(...ends.map((r) => offLine([r.a, r.b], p).d))
  return [
    ...goals.filter((g) => !isReached(level, seen, onGround(level, g.at), g.within)).map((g) => `not come to: ${g.name}`),
    // A step less than its round: the rock is laid along that in lengths of four metres.
    ...level.stations.filter((s) => off(cellCentreWorld(s.cell, level.cellWorldMetres)) < ROAD_LIFE.hut.round - 1).map((s) => `where the land ends: station ${s.cell}`),
    ...level.road!.ends.filter((e) => level.geometry.colliders.some((c) => c.id.startsWith('way:wall') && signedDistance(c.shape, e.at).distance < 1)).map((e) => `walled up: the gate to ${e.to ?? 'where he comes from'}`),
  ]
}

describe.each(MANY_ISLES.map((isle, i) => [i, isle] as const))('the roads of island %i', (_, isle) => {
  it('lead him to every hut, gate and jeep they have, and no hut stands where the land ends', () => {
    const roads = roadsOn(isle)
    expect(roads.length).toBeGreaterThan(6)
    for (const spec of roads) expect(amiss(spec), `${spec.from} to ${spec.to.join()}`).toEqual([])
  }, 240_000)
})

it('nor is a hut shut in on the first road of the island where one was; whoever is on that road since before has it as it was', () => {
  const isle = playIsle(861, landingZoo(861), 'squares', 20, { desk: 'good' }).isle, road = roadFrom(isle, { ...startJourney(isle), done: ['landing'] })
  expect(amiss(road)).toEqual([])
  expect(amiss({ ...road, laidBy: 3 })).toEqual(['not come to: station 315', 'where the land ends: station 315'])
}, 240_000)
