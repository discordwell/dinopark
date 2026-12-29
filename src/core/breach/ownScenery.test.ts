import { expect, test } from 'vitest'
import { advanceBreach } from '../acts/breach.ts'
import { areaAct, landIsle } from '../areas/acts.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import type { IslePlayer } from '../areas/players.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import type { Action } from '../frontback/actions.ts'
import { cellOf } from '../frontback/park.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { NightPiece } from '../../contract/ownPark.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { nightOf } from '../frontback/night.ts'
import { middleOf } from '../frontback/pieces.ts'
import type { Seed } from '../../contract/ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { seenShare } from '../ground/sight.ts'
import { playRunning } from '../running/play.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { furnish } from '../testing/furnishedIsle.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { furnished, hedgedRound } from '../testing/ownZoo.ts'
import { searchSpots, soundsOf } from './animals/prowl.ts'
import { withOneNight } from './oneNight.ts'
import { ownOpened } from './ownScenery.ts'
import { inTheLight } from './wayLamps.ts'

// A zoo with room beside its walks for three fountains: on 5 the one there was came to stand in the way of what gets out (2026-12-25).
const zoo = playRunning(8, 'careful', { days: 9, leaves: true }).run.park
const park = furnished(zoo)
const night = withOneNight(nightOf(park, 8 as Seed).act)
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
  expect(inTheLight(level, night.park, night.breach, { x: l.x + 3, z: l.z, y: l.y + 1.7 }, night.breach.tick)).toBe(true)
})

test('ground hedged shut is opened, every place the night sends him to is reached, and no piece is taken away', () => {
  // Two squares by two of ground with no way over their edge: the hedge round them has no gap.
  const ring = (x: number, y: number): number => hedgedRound(zoo, x, y, x + 2, y + 2).decor!.length - (zoo.decor?.length ?? 0)
  const found = Array.from({ length: 26 * 16 }, (_, i) => ({ x: 1 + (i % 26), y: 1 + Math.floor(i / 26) })).find(({ x, y }) => ring(x, y) === 36)!
  const shut = hedgedRound(zoo, found.x, found.y, found.x + 2, found.y + 2)
  const { level: dark } = withOneNight(nightOf(shut, 8 as Seed).act)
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
  // What the builder lays changes with the builder: through these zoos, and then zones of islands with everything in them, until one is found where something had to make way (28 things in 477 zones, 2026-12-30).
  const zoo = (seed: number) => (): BreachAct => withOneNight(nightOf(furnished(playRunning(seed, 'optimiser', { days: 9, leaves: true, lines: 'good', answers: 'closed' }).run.park), seed as Seed).act)
  const zone = (seed: number, player: IslePlayer, purse: number, id: string) => (): BreachAct => {
    const left = landingZoo(seed), full = furnish(playIsle(seed, { ...left, cashM: left.cashM * purse }, player, 20, { desk: 'good' }).isle), j = startJourney(full), n = j.areas.indexOf(id as HeartId)
    return layLeg(full, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id as HeartId } })
  }
  let dug = 0
  for (const made of [zoo(18), zoo(23), zone(64, 'squares', 0.8, 'hatchery1@2,6'), zone(19, 'hasty', 0.8, 'hatchery1@1,6'), zone(68, 'squares', 1.3, 'hatchery1@1,4')]) {
    const { level } = made(), stalls = (level.rooms ?? []).flatMap((r) => r.hatches.flatMap((h) => (h.stall === undefined ? [] : [h.stall])))
    // The stall of a house is left by its own keepers' gate, as a pen is.
    expect(ownOpened(level).traps.filter((p) => !stalls.some((s) => p.x > s.min.x - 0.5 && p.x < s.max.x + 0.5 && p.z > s.min.z - 0.5 && p.z < s.max.z + 0.5))).toEqual([])
    // A few of his things, and no more, are down for it.
    const { pieces } = level.own!
    expect(pieces.filter((p) => p.broken).length).toBeLessThan(pieces.length / 12)
    dug = pieces.filter((p) => p.dug).length
    if (dug > 0) break
  }
  expect(dug).toBeGreaterThan(0)
}, 240_000)

// Found on the island's landing: his garden and his gondola had left the road to one pen's keepers' gate no ground, and nobody got to its hatch.
test('a hatch his things leave the night no road to gets its road', () => {
  const done = (isle: Isle, action: Action): Isle => { const out = areaAct(isle, { do: 'site', area: 'landing', action }); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return { ...out.isle, cashM: 900 } }
  let isle: Isle = { ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }
  for (const [species, x, y] of [['stegosaurus', 14, 2], ['gallimimus', 19, 2], ['triceratops', 23, 2], ['dilophosaurus', 8, 3]] as const) isle = done(isle, { type: 'pen', species, corner: cellOf(x, y), turn: 'north', fence: 'wire' })
  isle = done(isle, { type: 'line', do: 'lay', id: null, ring: false, posts: [{ what: 'station', corner: 27, turn: 'west', door: 56 }, { what: 'mast', cell: 142, high: false }, { what: 'mast', cell: 45, high: false }, { what: 'station', corner: 101, turn: 'south', door: 162 }] })
  isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: furnished(a.site) })) }
  const { level } = withOneNight(cutArea(isle, 'landing')!.act)
  expect(level.own!.lines).toHaveLength(1)
  expect(unreached(level, reachOf(level))).toEqual([])
}, 240_000)
