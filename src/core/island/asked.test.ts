/**
 * Core sixteen, step 1: what the island's screen and the night asked of the rules (asks/core.md 2026-12-19, 14:45Z to
 * 15:35Z). Each answer is read through `islandView`, `islandNight` or the morning, as its asker reads it.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_LIGHTS, LETTERS, SIGN, TERRAIN } from '../data/island.ts'
import { islandGameAtTheCut, referenceIsland } from '../testing/islands.ts'
import { islandNight } from './night.ts'
import { islandStart } from './start.ts'
import type { Island, OurZone, ZooAtTheMove } from './state.ts'
import { islandClick, islandView, type IslandClick } from './view.ts'

const RICH: ZooAtTheMove = { cashM: 400, crates: [], leaseMonth: 7, movedMonth: 7 }
const play = (island: Island, ...clicks: IslandClick[]): Island =>
  clicks.reduce((at, c) => {
    const r = islandClick(at, c)
    if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`)
    return r.island
  }, island)
const firstTakeable = (island: Island, terrain?: string): number => islandView(island).zones.find((z) => z.take.ok && (!terrain || z.terrain === terrain))!.zone

/** Art's sign (lane/island src/game/island/islandSignFold.ts, from art's sign()): six a row, four rows, the pack kept up to two, then "+N". */
function artFold(prey: number, pack: number): { prey: number; pack: number } {
  const p = Math.ceil(prey / 6)
  const r = Math.ceil(pack / 6)
  const a = Math.min(p, 4 - Math.min(r, 2))
  const b = Math.min(r, 4 - a)
  return { prey: Math.min(prey, a * 6), pack: Math.min(pack, b * 6) }
}

describe('what the screen and the night asked (core sixteen, step 1)', () => {
  it('(a) the view says what stands in each zone of ours, each piece and how many, and the track', () => {
    const start = islandStart(2, RICH)
    const zone = firstTakeable(start)
    const island = play(start, { do: 'take', zone }, { do: 'set', zone, to: 'tours' }, { do: 'build', zone, what: 'station' }, { do: 'build', zone, what: 'station' }, { do: 'build', zone, what: 'fence' })
    const v = islandView(island)
    expect(v.zones[zone]!.built).toEqual({ resorts: v.zones[zone]!.resorts, stations: 2, fence: true, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false, track: true })
    expect(v.zones[v.landing.zone]!.built).toMatchObject({ resorts: 1, track: false })
    expect(v.zones.filter((z) => z.land !== 'ours').every((z) => z.built === null)).toBe(true)
  })

  it("(b) the sign's rows are art's: six heads a row, four rows shared, then +N", () => {
    expect(SIGN.perRow).toBe(6)
    const start = islandStart(2, RICH)
    const zone = firstTakeable(start, 'grass')
    for (const [prey, pack] of [[12, 0], [50, 30], [7, 3], [30, 13], [0, 25], [19, 19], [40, 6]] as const) {
      const clicks: IslandClick[] = [{ do: 'take', zone }, { do: 'set', zone, to: 'tours' }]
      if (prey) clicks.push({ do: 'herd', zone, kind: 'gallimimus', n: prey })
      if (pack) clicks.push({ do: 'pack', zone, kind: 'velociraptor', n: pack })
      const sign = islandView(play(start, ...clicks)).zones[zone]!.open!.sign!
      const shown = (c: typeof sign.prey) => (c ? c.rows.reduce((s, r) => s + r.heads, 0) : 0)
      expect({ prey: shown(sign.prey), pack: shown(sign.pack) }, `${prey}/${pack}`).toEqual(artFold(prey, pack))
      for (const c of [sign.prey, sign.pack]) if (c) expect(c.rows.every((r) => r.heads <= 6) && c.more === c.n - shown(c)).toBe(true)
    }
  })

  it('(c) the take says what a zone adds: its plants and cover, its view, the coast, high land, a resort next to it', () => {
    const start = islandStart(2, RICH)
    const v = islandView(start)
    for (const z of v.zones) {
      expect(z.take.adds.feeds).toBe(TERRAIN[z.terrain].feeds)
      expect(z.take.adds.cover).toBe(TERRAIN[z.terrain].cover)
      expect(z.take.adds.high).toBe(z.terrain === 'high')
    }
    // Next to the landing's resort a zone opens without one: its Tours costs no resort.
    const near = v.zones.find((z) => z.take.ok && z.take.adds.resortNear)!
    expect(islandView(play(start, { do: 'take', zone: near.zone })).zones[near.zone]!.open!.switch.find((s) => s.setting === 'tours')!.builds).toEqual(['track'])
    // Where a guest escape can stand, the take says so, and the build bar agrees once it is ours.
    for (const z of v.zones.filter((x) => x.take.ok)) {
      const bar = islandView(play(start, { do: 'take', zone: z.zone })).zones[z.zone]!.open!.build.find((p) => p.what === 'guestEscape')!
      expect(bar.offer.ok, `zone ${z.zone}`).toBe(z.take.adds.guestEscape)
    }
    // The view is the land's against the town: grass far off draws less a head than grass nearer.
    const grass = v.zones.filter((z) => z.terrain === 'grass')
    const far = grass.reduce((a, b) => (a.fromTown > b.fromTown ? a : b)), nearer = grass.reduce((a, b) => (a.fromTown < b.fromTown ? a : b))
    if (far.fromTown > nearer.fromTown + 1) expect(far.take.adds.view).toBeLessThan(nearer.take.adds.view)
  })

  it('(d) the guests wanted are whole guests, in the top bar, the history and every hover', () => {
    const g = islandGameAtTheCut(6, 'follower')
    expect(g.months.every((m) => Number.isInteger(m.wanted))).toBe(true)
    expect(g.island.history.every((h) => Number.isInteger(h.wanted))).toBe(true)
    const v = islandView(play(islandStart(6, RICH), { do: 'endMonth' }))
    expect(Number.isInteger(v.wanted)).toBe(true)
    for (const z of v.zones) for (const s of z.open?.switch ?? []) expect(Number.isInteger(s.wanted)).toBe(true)
  })

  it('(e) the top bar is never empty while the day runs: the letter, and beside it the Ice Age or the T. rex; the night at the cut', () => {
    for (const player of ['follower', 'noSafari', 'neglect'] as const) {
      for (const seed of [2, 3, 7]) {
        const g = islandGameAtTheCut(seed, player)
        // Replay the months as the screen sees them: before each month's end the bar holds a letter.
        let island = g.landed
        for (const made of g.clicks) {
          island = play(island, ...made)
          if (island.cut) break
          const bar = islandView(island).bar
          expect(bar.kind, `${player} seed ${seed} month ${island.month}`).toBe('letter')
          if (bar.kind === 'letter') {
            expect(bar.letter.id).toBe(LETTERS[island.letters.open]!.id)
            if (island.ice.asked !== null) expect(bar.next).toBe('ice')
            else expect(bar.next).toBe(islandView(island).rexAsked ? 'rex' : null)
          }
          island = play(island, { do: 'endMonth' })
          if (island.cut) break
        }
        expect(islandView(g.island).bar).toEqual({ kind: 'night' })
      }
    }
  }, 60_000)

  it("(f) a ground of dilophosaurus is dilophosaurus at night: ParkGround.species, written from the island's grounds", () => {
    const g = referenceIsland('rich').island
    const at = islandNight(g).placed.find((p) => p.from === 'pack' && p.species === 'velociraptor')!.zone
    const raptors = islandNight(g).state.grounds!.filter((x) => x.hunter)
    expect(raptors.length).toBeGreaterThan(0)
    expect(raptors.every((x) => x.species === 'velociraptor')).toBe(true)
    const z = g.zones[at] as OurZone
    const dilo: Island = { ...g, zones: g.zones.map((x, i) => (i === at ? { ...z, pack: { kind: 'dilophosaurus' as const, n: z.pack!.n } } : x)) }
    const grounds = islandNight(dilo).state.grounds!.filter((x) => x.hunter)
    expect(grounds.some((x) => x.species === 'dilophosaurus')).toBe(true)
    expect(islandNight(dilo).state.grounds!.filter((x) => !x.hunter).every((x) => x.species === undefined)).toBe(true)
  }, 60_000)
})

describe('the lights for the idle months (core sixteen, step 2: ISLAND_LIGHTS)', () => {
  it("lights the field on a safari whose prey wait for their first raptors, and not once they are in or on a roam zone's large herd", () => {
    expect(ISLAND_LIGHTS.fieldWhilePreyDoubles).toBe(true)
    const start = islandStart(2, RICH)
    const zone = firstTakeable(start, 'grass')
    const safari = play(start, { do: 'take', zone }, { do: 'set', zone, to: 'tours' }, { do: 'herd', zone, kind: 'gallimimus', n: 12 })
    expect(islandView(safari).zones[zone]!.open!.plantLit).toBe(true)
    expect(islandView(play(safari, { do: 'pack', zone, kind: 'velociraptor', n: 6 })).zones[zone]!.open!.plantLit).toBe(false)
    expect(islandView(play(safari, { do: 'plant', zone }, { do: 'plant', zone })).zones[zone]!.open!.plantLit).toBe(false)
    const roam = play(start, { do: 'take', zone }, { do: 'set', zone, to: 'roam' }, { do: 'herd', zone, kind: 'triceratops', n: 4 })
    expect(islandView(roam).zones[zone]!.open!.plantLit).toBe(false)
  })

  it('says a letter is stalled when its count has not risen over the last two month ends, short, with beds and seats to spare', () => {
    expect(ISLAND_LIGHTS.stallFlatMonths).toBe(2)
    const start = islandStart(2, RICH)
    const zone = firstTakeable(start, 'grass')
    let island = play(start, { do: 'take', zone }, { do: 'set', zone, to: 'tours' }, { do: 'herd', zone, kind: 'gallimimus', n: 12 }, { do: 'build', zone, what: 'resort' }, { do: 'build', zone, what: 'resort' })
    expect(islandView(island).letter!.stalled).toBe(false)
    const seen: boolean[] = []
    for (let m = 0; m < 4 && !island.cut; m++) { island = play(island, { do: 'endMonth' }); seen.push(islandView(island).letter!.stalled) }
    // Twelve gallimimus with no pack: a guest or two more while they breed, then flat; it says so the month it is flat.
    const h = island.history.map((x) => x.filled)
    for (let m = 1; m < seen.length; m++) expect(seen[m], `month ${m}: ${h.join(',')}`).toBe(h[m]! <= h[m - 1]! && h[m]! < LETTERS[island.letters.open]!.ask)
    // With the beds full it is not stalled: a resort, not more to see, is what the count needs.
    const full = { ...island, zones: island.zones.map((z) => (z.land === 'ours' ? { ...z, buildings: { ...z.buildings, resorts: 0 } } : z)) }
    expect(islandView(full).letter!.stalled).toBe(false)
  })
})
