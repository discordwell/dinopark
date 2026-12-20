// The native island harness (tools/play/island.ts): words to the core's own island commands, and a month read back.
import { describe, expect, it } from 'vitest'
import { zooOf } from '../../src/core/island/play.ts'
import { islandStart } from '../../src/core/island/start.ts'
import { islandClick, islandView } from '../../src/core/island/view.ts'
import { zooSourceLive } from '../../src/core/island/zoo.ts'
import { islandText, parseIslandAct } from './island.ts'

describe('the island harness', () => {
  it('sends the core its own commands by name, and refuses what it cannot parse', () => {
    expect(parseIslandAct(new URLSearchParams('do=take&zone=24'))).toEqual({ do: 'take', zone: 24 })
    expect(parseIslandAct(new URLSearchParams('do=keep&zone=3&n=off'))).toEqual({ do: 'keep', zone: 3, n: null })
    expect(parseIslandAct(new URLSearchParams('do=month'))).toEqual({ do: 'endMonth' })
    expect(() => parseIslandAct(new URLSearchParams('do=set&zone=3'))).toThrow(/to=/)
    expect(() => parseIslandAct(new URLSearchParams('do=fly'))).toThrow(/unknown/)
    // A missing number was read as zone 0 (a check, 2026-12-20); it is refused with the command's fields.
    expect(() => parseIslandAct(new URLSearchParams('do=take'))).toThrow(/do=take&zone=<n>/)
  })

  it("sends every button the look shows by the fields its line names", () => {
    const island = islandStart(1, zooOf('follower', 1, zooSourceLive('follower', 1)))
    const view = islandView(island)
    const query = (click: object): URLSearchParams => new URLSearchParams(Object.entries(click).map(([k, v]) => [k, String(v)]))
    const lots = view.animals.flatMap((a) => a.drop.flatMap((d) => [d.loose.click, d.pen.click]))
    expect(lots.length).toBeGreaterThan(0)
    for (const click of lots) expect(parseIslandAct(query(click))).toEqual(click)
    for (const z of view.zones.filter((z) => z.open !== null)) {
      for (const s of z.open!.switch) expect(parseIslandAct(query({ do: 'set', zone: z.zone, to: s.setting }))).toEqual({ do: 'set', zone: z.zone, to: s.setting })
      for (const b of z.open!.build) expect(parseIslandAct(query({ do: 'build', zone: z.zone, what: b.what }))).toEqual({ do: 'build', zone: z.zone, what: b.what })
    }
  })

  it("reads a month's money back after the month ends", () => {
    let island = islandStart(1, zooOf('follower', 1, zooSourceLive('follower', 1)))
    expect(islandText(island, islandView(island), null)).toContain('No month has ended yet.')
    const r = islandClick(island, parseIslandAct(new URLSearchParams('do=month')))
    if (!r.ok || !r.month) throw new Error('the month did not end')
    island = r.island
    const text = islandText(island, islandView(island), r.month)
    expect(text).toMatch(/^Month 1 /)
    expect(text).toContain(`net $${r.month.netM.toFixed(1)}M`)
  })
})
