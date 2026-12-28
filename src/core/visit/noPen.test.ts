/** Ground of his with no pen on it by night: till 2026-12-28 it was lent one that he had never built. It is what he made of it, led by who lives there, and his herds are on their range. */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from '../areas/acts.ts'
import type { Isle } from '../areas/state.ts'
import { shutOff } from '../breach/wayThrough.ts'
import { HERD } from '../data/animals.ts'
import type { HeartId } from '../data/areas.ts'
import { squareAt } from '../data/squares.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { cellOf } from '../frontback/park.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { areasOfTheNight, startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { layVisit } from './lay.ts'

const landed: Isle = { ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }
const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct({ ...isle, cashM: 900 }, act); if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`); return out.isle }
/** A zone of a kind where there is room for it, two squares by two. */
const zoneOf = (isle: Isle, use: 'safari' | 'aviary' | 'resort'): Isle => {
  const sites = [0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2, 3, 4, 5].map((y) => [squareAt(x, y), squareAt(x + 1, y), squareAt(x, y + 1), squareAt(x + 1, y + 1)]))
  return done(isle, { do: 'zone', use, squares: sites.find((squares) => tryAct({ ...isle, cashM: 900 }, { do: 'zone', use, squares }).ok)! })
}
const cellAt = (act: BreachAct, { x, z }: Vec2): SiteCell => (Math.floor(z / act.level.cellWorldMetres) * SITE.width + Math.floor(x / act.level.cellWorldMetres)) as SiteCell
const herdOf = (act: BreachAct): readonly Actor[] => act.breach.actors.filter((a) => a.herd !== undefined)

let isle: Isle, safari: HeartId, hunted: BreachAct
beforeAll(() => {
  isle = zoneOf(landed, 'safari')
  safari = isle.areas.at(-1)!.id
  isle = done(isle, { do: 'range', area: safari, range: null, from: cellOf(4, 7), to: cellOf(17, 12) })
  const range = isle.areas.at(-1)!.ranges[0]!.id
  for (const kind of ['gallimimus', 'velociraptor'] as const) isle = done(isle, { do: 'lot', area: safari, range, kind })
  hunted = layVisit(isle, safari, 'hunted')
}, 120_000)

describe('a safari of herds, with no pen on it', () => {
  it('has nothing of a pen, and the lodge\'s own way down', () => {
    for (const act of [hunted, layVisit(isle, safari, 'calm')]) {
      expect(act.park.pens).toEqual([])
      expect(act.level.animals).toEqual([])
      expect(act.level.geometry.colliders.filter((c) => /^(fence|gate|pen):/.test(c.id))).toEqual([])
      expect(act.level.rooms!.map((r) => r.hatches.map((h) => h.stall !== undefined))).toEqual([[true]])
      // His ways lie on it, as on any other ground of his.
      expect(act.level.land!.ways.some((w) => w.kind === 'walk')).toBe(true)
      const { lost, held } = shutOff(act.level)
      expect([lost.map((g) => g.name), held.map((h) => h.square)]).toEqual([[], []])
    }
  }, 60_000)

  it('is one of the night\'s areas, and is laid as one', () => {
    expect(areasOfTheNight(isle)).toContain(safari)
    const j = startJourney(isle), first = j.areas[0]!
    const { level } = layLeg(isle, { ...j, seen: [first, safari], done: [first], leg: { kind: 'area', area: safari } })
    expect(level.headline.species).toBe('velociraptor')
    expect(level.relays).toHaveLength(1)
    expect(level.herds!.flatMap((h) => h.at).length).toBeGreaterThan(2)
  }, 60_000)

  it('has some of the herd on their range, apart from one another; on the calm night they sleep there, and are not there twice', () => {
    const herd = herdOf(hunted)
    expect(herd.length).toBeGreaterThan(2)
    expect(herd.length).toBeLessThanOrEqual(HERD.most)
    const range = new Set(isle.areas.at(-1)!.site.grounds[0]!.cells)
    for (const a of herd) {
      expect(range.has(cellAt(hunted, a.at))).toBe(true)
      for (const b of herd) if (b !== a) expect(distance(a.at, b.at)).toBeGreaterThanOrEqual(HERD.apart)
    }
    expect(herdOf(layVisit(isle, safari, 'calm'))).toEqual([])
  }, 60_000)
})

describe('a herd by night', () => {
  /** So many seconds with him standing at a place, and nobody else about but whom `with_` leaves. */
  const goes = (at: Vec2, seconds: number, with_: (a: Actor) => Actor = (a) => (a.herd === undefined ? { ...a, mode: 'dead' } : a)): BreachAct => {
    let act: BreachAct = { ...hunted, breach: { ...hunted.breach, actors: hunted.breach.actors.map(with_), player: { ...hunted.breach.player, at, feet: groundAt(hunted.level, at) } } }
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const next = advanceBreach(act, IDLE_INPUT)
      if (!next.ok || next.state.act !== 'breach') throw new Error('it ended')
      act = next.state
    }
    return act
  }
  const far: Vec2 = { x: 700, z: 460 }
  const nearest = (act: BreachAct, p: Vec2): number => Math.min(...herdOf(act).map((a) => distance(a.at, p)))

  it('grazes where it is while nobody comes near it, and stays on its range', () => {
    const range = new Set(isle.areas.at(-1)!.site.grounds[0]!.cells), after = goes(far, 60)
    for (const a of herdOf(after)) {
      expect(range.has(cellAt(after, a.at))).toBe(true)
      expect(['eats', 'listens', 'walks']).toContain(a.penned)
    }
  }, 60_000)

  it('runs from him, and from one that hunts; and grazes again', () => {
    const [one] = herdOf(hunted), by = { x: one!.at.x + 6, z: one!.at.z }
    const ran = goes(by, 5)
    expect(nearest(ran, by)).toBeGreaterThan(HERD.from.you * 0.8)
    expect(herdOf(goes(by, 12)).every((a) => a.mode === 'wander')).toBe(true)
    // One of the pair on their range, stood still among them.
    const hunter = hunted.breach.actors.find((a) => a.pack !== null)!
    const from = goes(far, 4, (a) => (a.herd !== undefined ? a : a.id === hunter.id ? { ...a, at: by, mode: 'stunned', timer: 99 } : { ...a, mode: 'dead' }))
    const it_ = from.breach.actors[hunter.id]!
    expect(nearest(from, it_.at)).toBeGreaterThan(HERD.from.you * 0.8)
  }, 60_000)
})

// Eight of 24 scripted safaris of herds could not be laid at first, for where his ranges lay: beyond one's fence there was no yard and no gate to go to, and between two side by side he came in and never out.
it('is laid wherever his ranges lie: one beside another, and one across the whole of it', () => {
  const onRiver = done(landed, { do: 'zone', use: 'safari', squares: [squareAt(1, 5), squareAt(2, 5), squareAt(1, 6), squareAt(2, 6)] }), there = onRiver.areas.at(-1)!.id
  const ranged = (...boxes: readonly (readonly [number, number, number, number, 'velociraptor' | null])[]): Isle => boxes.reduce((at, [x0, y0, x1, y1, hunts]) => {
    const more = done(at, { do: 'range', area: there, range: null, from: cellOf(x0, y0), to: cellOf(x1, y1) }), range = more.areas.at(-1)!.ranges.at(-1)!.id
    return (hunts === null ? ['gallimimus' as const] : ['gallimimus' as const, hunts]).reduce((i, kind) => done(i, { do: 'lot', area: there, range, kind }), more)
  }, onRiver)
  for (const at of [ranged([0, 4, 19, 9, 'velociraptor'], [2, 10, 16, 16, null]), ranged([0, 4, 19, 9, 'velociraptor'])]) for (const kind of ['calm', 'hunted'] as const) {
    const { level } = layVisit(at, there, kind)
    expect(level.rooms!.flatMap((r) => r.hatches)).toHaveLength(1)
    expect(shutOff(level).held).toEqual([])
  }
}, 120_000)

it('a zone with nobody on it is there by night too: his hotels, the cliffs', () => {
  for (const use of ['resort', 'aviary'] as const) {
    const at = zoneOf(landed, use), { id } = at.areas.at(-1)!
    for (const kind of ['calm', 'hunted'] as const) {
      const { level } = layVisit(at, id, kind)
      expect([level.animals, level.land!.ways.length > 0, shutOff(level).held], `${use}, ${kind}`).toEqual([[], true, []])
    }
    // The great night wants somebody there.
    expect(areasOfTheNight(at)).not.toContain(id)
  }
}, 120_000)
