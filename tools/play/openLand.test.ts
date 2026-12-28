/**
 * R434 (playtest far-11, twice in one night straight over the grass to the lit letters of a land: "65 s, NOTHING happens"; "50 s, nothing; third time the same yawn"): on the open land of a road one is never long without something. The whole
 * table, over islands: node tools/play/openLand.ts.
 */
import { expect, it } from 'vitest'
import type { Goal, RoadSpec } from '../../src/contract/journey.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { AT, ZONES } from '../../src/core/testing/zonesThere.ts'
import { walksOver, type Walk } from './openLand.ts'

const from = oneNight('compact')
const spec = (seed: number, of: RoadSpec['from'], to: readonly Goal[], late: number): RoadSpec => ({ seed: seed * 16 + 1 + late, zones: ZONES, from: of, to, late, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], field: { his: [{ species: 'stegosaurus', name: 'Sedge', area: 'landing', pen: 3 }] } })
const SPECS = [spec(1, 'landing', [AT.hatchery, AT.stables, AT.high], 0), spec(2, 'landing', [AT.stables, AT.aviary], 0), spec(3, AT.hatchery, [AT.stables, AT.high], 1), spec(4, AT.stables, [AT.safari], 2), spec(5, AT.high, [AT.woods], 2)]
/** The walks out of the gate he comes from. */
const outOf = (of: RoadSpec): Walk[] => walksOver(roadNight(of, from).level).filter((w) => w.from === of.from)
const longest = (w: Walk): number => Math.max(...w.stretches.map((s) => s.seconds))
const empty = (walks: readonly Walk[]): number => walks.flatMap((w) => w.stretches).filter((s) => s.seconds > 25).reduce((n, s) => n + s.seconds, 0) / walks.reduce((n, w) => n + w.seconds, 0)

it('whoever goes straight from gate to gate has something every few steps, where he had a minute of nothing', () => {
  const now = SPECS.flatMap(outOf), was = SPECS.flatMap((s) => outOf({ ...s, field: undefined }))
  expect(now.length).toBeGreaterThanOrEqual(9)
  // Nobody has forty seconds of nothing, and hardly anybody more than twenty-five.
  expect(Math.max(...now.map(longest)), now.map((w) => `${w.from} to ${w.to}: ${longest(w).toFixed(0)}`).join(', ')).toBeLessThan(40)
  expect(empty(now)).toBeLessThan(0.15)
  expect(now.flatMap((w) => w.stretches).filter((s) => s.seconds < 15).length / now.flatMap((w) => w.stretches).length).toBeGreaterThan(0.8)
  // As it was: the test is one of what R434 lays, and not of the roads.
  expect(empty(was)).toBeGreaterThan(0.35)
}, 120_000)
