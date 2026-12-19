/**
 * Sound fourteen: the island's day by ear (islandSound.ts). Round thirteen's record (docs/proof/sound/island-heard.txt): the
 * island arrived in silence, its penned animals were heard once and never again, money coming in had no sound, and ten
 * months sounded the same. Each of those, held here on the rules' own island.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_BED, ISLAND_SOUND } from '../../core/data/sound.ts'
import { islandStart } from '../../core/island/start.ts'
import type { Island, ZooAtTheMove } from '../../core/island/state.ts'
import { islandClick, type IslandClick } from '../../core/island/view.ts'
import { penPlace, zoneBounds } from '../island/islandScene.ts'
import { islandSceneOf, islandSoundsFor } from './islandSound.ts'
import { herdsHeard, pensHeard } from './scene.ts'

const ZOO: ZooAtTheMove = {
  cashM: 400,
  crates: [
    { species: 'triceratops', heads: 1, name: 'Bramble', stars: 3, attention: 2 },
    { species: 'velociraptor', heads: 6, name: 'Sorrel', stars: 2, attention: 1 },
  ],
  leaseMonth: 7,
  movedMonth: 7,
}
// Island 2: the landing is zone 33; zone 24 (grass) touches it (src/core/island/view.test.ts).
const GRASS = 24
const play = (island: Island, ...clicks: IslandClick[]): Island =>
  clicks.reduce((at, c) => {
    const r = islandClick(at, c)
    if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`)
    return r.island
  }, island)
const names = (before: Island | null, after: Island): string[] => islandSoundsFor(before, after).map((c) => c.sound)
const middle = (island: Island, zone: number) => {
  const z = island.zones[zone]!
  const b = zoneBounds(z.x, z.y)
  return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
}
/** The camera close on a zone (about the island screen's zoomed view), or out over the whole island. */
const closeOn = (island: Island, zone: number) => ({ centre: middle(island, zone), half: 200 })
const OUT = { centre: { x: 1440, z: 720 }, half: 1100 }

describe("the island's day by ear (sound fourteen)", () => {
  it('is heard arriving on its first frame, and not again on a reload of an island already played', () => {
    const landed = islandStart(2, ZOO)
    expect(names(null, landed)).toEqual(['island.arrive'])
    const opened = play(landed, { do: 'pen', zone: landed.landing, crate: 0 })
    expect(names(null, opened)).toEqual([])
  })

  it('hears its penned animals where they stand after the crate, the meat-eaters only while in view', () => {
    const landed = islandStart(2, ZOO)
    const island = play(landed, { do: 'pen', zone: landed.landing, crate: 0 }, { do: 'pen', zone: landed.landing, crate: 1 })
    const near = islandSceneOf(island, closeOn(island, island.landing))
    const landing = island.zones[island.landing]!
    expect(near.animals.map((a) => [a.kind, a.at])).toEqual([
      ['triceratops', penPlace(landing, true, 0)],
      ['velociraptor', penPlace(landing, true, 1)],
    ])
    expect(pensHeard(near).map((h) => h.a.kind)).toEqual(['triceratops', 'velociraptor'])
    // From across the island (the view on the far east), the triceratops still calls now and then; the raptors do not.
    const far = islandSceneOf(island, { centre: { x: 2800, z: 700 }, half: 200 })
    expect(pensHeard(far).map((h) => h.a.kind)).toEqual(['triceratops'])
  })

  it('hears a herd only while the view is close on it, not from across the island', () => {
    const island = play(islandStart(2, ZOO), { do: 'take', zone: GRASS }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    const close = islandSceneOf(island, closeOn(island, GRASS))
    expect(herdsHeard(close).map((h) => [h.a.kind, h.a.herd])).toEqual([['gallimimus', 12]])
    expect(close.span).toBeLessThanOrEqual(ISLAND_BED.herds.closeSpanMetres)
    expect(herdsHeard(islandSceneOf(island, OUT))).toEqual([])
    // Close, but on another zone: not heard.
    expect(herdsHeard(islandSceneOf(island, closeOn(island, island.town)))).toEqual([])
  })

  it('hears land a setting, a building and animals let loose as their own, each after the click', () => {
    const taken = play(islandStart(2, ZOO), { do: 'take', zone: GRASS })
    const toured = play(taken, { do: 'set', zone: GRASS, to: 'tours' })
    expect(names(taken, toured)).toEqual(['island.set.tours'])
    const loosed = play(toured, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    expect(names(toured, loosed)).toEqual(['island.loose'])
    const station = play(loosed, { do: 'build', zone: GRASS, what: 'station' })
    const cues = islandSoundsFor(loosed, station)
    expect(cues.map((c) => c.sound)).toEqual(['island.build'])
    expect(cues[0]).toMatchObject({ at: { x: middle(station, GRASS).x, z: middle(station, GRASS).z }, after: ISLAND_SOUND.afterClick })
    const hunt = play(station, { do: 'set', zone: GRASS, to: 'hunt' })
    expect(names(station, hunt)).toEqual(['island.set.hunt'])
    // The same state twice says nothing.
    expect(names(hunt, hunt)).toEqual([])
  })

  it("hears money coming in at a month's end, and a month that brought something apart from one that brought nothing", () => {
    const stocked = play(islandStart(2, ZOO), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    const first = play(stocked, { do: 'endMonth' })
    const month1 = islandSoundsFor(stocked, first)
    expect(first.history.at(-1)!.netM).toBeGreaterThan(0)
    const takings = month1.find((c) => c.sound === 'island.takings')!
    expect(takings.count).toBe(Math.max(1, Math.min(ISLAND_SOUND.takings.most, Math.round(first.history.at(-1)!.netM / ISLAND_SOUND.takings.perCoinM))))
    // The months run on until one brings young; its cues come one after another after the page.
    let before = first
    let eventful: string[] | null = null
    for (let i = 0; i < 8 && !eventful; i++) {
      const after = play(before, { do: 'endMonth' })
      const heard = islandSoundsFor(before, after)
      expect(heard.map((c) => c.after)).toEqual(heard.map((_, k) => (k + 1) * ISLAND_SOUND.monthGapSeconds))
      if (heard.some((c) => c.sound === 'island.young')) eventful = heard.map((c) => c.sound)
      before = after
    }
    expect(eventful).toEqual(expect.arrayContaining(['island.takings', 'island.young']))
    // A pen alone and nothing done: the month brings nothing but its bills, and says only that.
    const penned = play(islandStart(2, { ...ZOO, crates: ZOO.crates.slice(0, 1) }), { do: 'pen', zone: 33, crate: 0 })
    const idle = play(penned, { do: 'endMonth' })
    expect(names(penned, idle)).toEqual(['island.coin'])
  })

  it('hears animals starved where they starved (stranger Z: "My dilophosaurs died silently")', () => {
    let island = play(islandStart(2, ZOO), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 2 }, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 20 })
    let lost: ReturnType<typeof islandSoundsFor> = []
    for (let i = 0; i < 6 && !lost.length; i++) {
      const next = play(island, { do: 'endMonth' })
      if (next.history.at(-1)!.zones.some((z) => z.starved > 0)) lost = islandSoundsFor(island, next).filter((c) => c.sound === 'park.starLost')
      island = next
    }
    expect(lost).toHaveLength(1)
    expect(lost[0]!.at).toMatchObject({ x: middle(island, GRASS).x, z: middle(island, GRASS).z })
  })

  it('hears a letter missed (and the bridge before it) where only a letter met was heard', () => {
    let island = islandStart(2, { ...ZOO, crates: [] })
    const heard: string[] = []
    for (let i = 0; i < 12 && island.letters.decided.length === 0; i++) {
      const next = play(island, { do: 'endMonth' })
      heard.push(...names(island, next))
      island = next
    }
    expect(island.letters.decided[0]).toMatchObject({ id: 'council', how: 'missed' })
    expect(heard).toContain('verdict.bridge')
    expect(heard).toContain('verdict.missed')
    expect(heard.indexOf('verdict.bridge')).toBeLessThan(heard.indexOf('verdict.missed'))
  })
})
