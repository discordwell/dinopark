import { expect, test } from 'vitest'
import { advanceBreach } from '../acts/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { NightPiece } from '../../contract/ownPark.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { nightOf } from '../frontback/night.ts'
import { middleOf } from '../frontback/pieces.ts'
import type { Seed } from '../../contract/ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { seenShare } from '../ground/sight.ts'
import { playRunning } from '../running/play.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { furnished, hedgedRound } from '../testing/ownZoo.ts'
import { searchSpots, soundsOf } from './animals/prowl.ts'
import { withOneNight } from './oneNight.ts'
import { ownOpened } from './ownScenery.ts'
import { inTheLight } from './wayLamps.ts'

const zoo = playRunning(5, 'careful', { days: 9, leaves: true }).run.park
const park = furnished(zoo)
const night = withOneNight(nightOf(park, 5 as Seed).act)
const { level } = night
const pieces = level.own!.pieces
const one = (kind: SceneryKind, ok: (p: NightPiece) => boolean = () => true): NightPiece => pieces.find((p) => p.kind === kind && p.broken !== true && ok(p))!
/** How much of somebody `tall` metres high at `at` a raptor at `from` has in view, over the ground piece `p` stands on. */
const seen = (p: NightPiece, from: Vec2, at: Vec2, tall: number): number => seenShare(level, { ...from, y: p.y + 1.35 }, { ...at, y: p.y + tall }, 0.24)

test('his scenery stands at night where he put it, to the metre', () => {
  expect(pieces.length).toBe(park.decor!.length)
  for (const p of park.decor!) expect(pieces.find((x) => x.id === p.id)).toMatchObject({ kind: p.kind, ...middleOf(p) })
})

test('a hedge hides one who stands, a statue too, and a fountain one who crouches', () => {
  const alongX = (p: NightPiece): boolean => (p.joins & 10) !== 0 && (p.joins & 5) === 0
  const hedge = one('hedge', alongX), statue = one('statue'), fountain = one('fountain')
  const across = (p: NightPiece, by: number): [Vec2, Vec2] => [{ x: p.x, z: p.z - by }, { x: p.x, z: p.z + by }]
  expect(seen(hedge, ...across(hedge, 1.8), 1.7)).toBe(0)
  expect(seen(statue, ...across(statue, 4), 1.7)).toBe(0)
  expect(seen(fountain, { x: fountain.x - 3, z: fountain.z - 5 }, { x: fountain.x - 3, z: fountain.z + 5 }, 1.7)).toBeGreaterThan(0)
  expect(seen(fountain, { x: fountain.x - 3, z: fountain.z - 5 }, { x: fountain.x - 3, z: fountain.z + 5 }, 0.86)).toBe(0)
})

test('hunters look behind a statue', () => {
  const s = one('statue'), at = { x: s.x, z: s.z - 5, y: s.y }
  expect(searchSpots(level, 'velociraptor', at, undefined).some((x) => distance(x.at, s) < 8 && x.at.z > s.z - 2)).toBe(true)
})

test('water that still runs covers a step beside it, and no shot', () => {
  const w = level.own!.water[0]!, far = { x: w.x + 30, z: w.z }
  const heard = (at: Vec2): number[] => {
    const you = { ...night.breach.player, at, stance: 'walk' as const }
    return soundsOf(level, you, you, [], [{ kind: 'footstep', stance: 'walk' }], at, null).map((s) => s.metres)
  }
  expect(heard({ x: w.x + 6, z: w.z })[0]).toBeLessThan(3)
  expect(heard(far)[0]).toBeGreaterThan(5)
  expect(heard({ x: w.x + 6, z: w.z })[1]).toBe(heard(far)[1])
})

test('his lamps still burn', () => {
  const l = one('lamp')
  expect(inTheLight(level, night.park, night.breach.relaysOn, { x: l.x + 3, z: l.z, y: l.y + 1.7 })).toBe(true)
})

test('ground hedged shut is opened, every place the night sends him to is reached, and no piece is taken away', () => {
  // Two squares by two of ground with no way over their edge: the hedge round them has no gap.
  const ring = (x: number, y: number): number => hedgedRound(zoo, x, y, x + 2, y + 2).decor!.length - (zoo.decor?.length ?? 0)
  const found = Array.from({ length: 26 * 16 }, (_, i) => ({ x: 1 + (i % 26), y: 1 + Math.floor(i / 26) })).find(({ x, y }) => ring(x, y) === 36)!
  const shut = hedgedRound(zoo, found.x, found.y, found.x + 2, found.y + 2)
  const { level: dark } = withOneNight(nightOf(shut, 5 as Seed).act)
  expect(dark.own!.pieces.length).toBe(shut.decor!.length)
  expect(dark.own!.pieces.some((p) => p.kind === 'hedge' && p.broken)).toBe(true)
  const reach = reachOf(dark)
  expect(unreached(dark, reach)).toEqual([])
  expect(reach.held).toEqual([])
  expect(reach.at({ x: (found.x + 1) * 24, z: (found.y + 1) * 24 }) ?? reach.at({ x: (found.x + 1) * 24 + 6, z: (found.y + 1) * 24 })).not.toBeNull()
})

test('a night among his things goes on', () => {
  let act = night
  for (let i = 0; i < 30; i++) {
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('it ended')
    act = r.state
  }
  expect(act.breach.actors.length).toBe(night.breach.actors.length)
})

// Two scripted nights in twelve never ended: his garden had left a keepers' yard no ground for its steps, and whoever dropped into it was there for good.
test('what the night digs beside his garden has its way up: nobody falls in and cannot walk out', () => {
  for (const [seed, who, days] of [[8, 'follower', 14], [5, 'careful', 9]] as const) {
    const { level } = withOneNight(nightOf(furnished(playRunning(seed, who, { days, leaves: true, lines: 'good' }).run.park), seed as Seed).act)
    expect(ownOpened(level).traps, `seed ${seed}`).toEqual([])
    // A few of them, and no more, are down for it.
    const { pieces } = level.own!
    expect(pieces.filter((p) => p.dug).length).toBeGreaterThan(0)
    expect(pieces.filter((p) => p.broken).length).toBeLessThan(pieces.length / 12)
  }
}, 240_000)
