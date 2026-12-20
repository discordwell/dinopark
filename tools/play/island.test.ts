// The native island harness (tools/play/island.ts): words to the core's own island commands, and a month read back.
import { describe, expect, it } from 'vitest'
import { zooOf } from '../../src/core/island/play.ts'
import { islandStart } from '../../src/core/island/start.ts'
import { islandClick, islandView } from '../../src/core/island/view.ts'
import { zooSourceLive } from '../../src/core/island/zoo.ts'
import { planMonth } from '../../src/core/island/players.ts'
import type { Island, MonthReport } from '../../src/core/island/state.ts'
import { islandMoney } from '../../src/game/island/islandWords.ts'
import { islandText, parseIslandAct } from './island.ts'

/** A scripted player's island after `months` month ends. */
function playedIsland(player: 'follower' | 'careful', months: number): { island: Island; last: MonthReport | null } {
  let island = islandStart(1, zooOf(player, 1, zooSourceLive(player, 1)))
  let last: MonthReport | null = null
  for (let m = 0; m < months && !island.cut; m++) {
    for (const act of planMonth(player, island)) {
      const r = islandClick(island, act as never)
      if (r.ok) island = r.island
    }
    const r = islandClick(island, { do: 'endMonth' })
    if (r.ok) {
      island = r.island
      last = r.month ?? last
    }
  }
  return { island, last }
}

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

  it("counts months as the screen does, and reads the month's end back", () => {
    let island = islandStart(1, zooOf('follower', 1, zooSourceLive('follower', 1)))
    expect(islandText(island, islandView(island), null)).toMatch(/^Month 1\. \$/)
    const r = islandClick(island, parseIslandAct(new URLSearchParams('do=month')))
    if (!r.ok || !r.month) throw new Error('the month did not end')
    island = r.island
    const text = islandText(island, islandView(island), r.month)
    expect(text).toMatch(/^Month 2\. /)
    expect(text).toContain(`${islandMoney(island.cashM)}.`)
    expect(text).toContain("At the month's end:")
  })

  // His checker, 2026-12-20: the look ran to 45 lines; "keep, single, paint, ice, stake" were listed with no meaning; a
  // restaurant paid $0.0M every month with nothing saying why.
  it("says what the island's screen shows in 25 lines or fewer, in its words, selected or hovered", () => {
    const played = playedIsland('follower', 12)
    const view = islandView(played.island)
    const ours = view.zones.filter((z) => z.land === 'ours')
    const wild = view.zones.find((z) => z.land === 'wild' && z.take.ok)!
    expect(ours.length).toBeGreaterThan(3)
    for (const selected of [null, ...ours.map((z) => z.zone), wild.zone]) {
      const text = islandText(played.island, view, played.last, selected)
      expect(text.trimEnd().split('\n').length, text).toBeLessThanOrEqual(25)
      // Outside the queries that press a button, no command's name: each is said by the screen's word for it.
      const words = text.replace(/\([^)]*do=[^)]*\)/g, '').replace(/do=[^\s;:,)]+/g, '')
      expect(words, text).not.toMatch(/\b(keep|single|paint|ice|stake|buyPen|herd|pack|singles|guestShelter|guestEscape)\b/)
      expect(text).not.toMatch(/clock's month|\$\d+\.\dM\/month/)
    }
    expect(islandText(played.island, view, played.last, ours[0]!.zone)).toMatch(/Switch \(do=set&zone=\d+&to=<setting>\): (Locked|Tours|Roam|Hunt)/)
    expect(islandText(played.island, view, played.last, wild.zone)).toContain(`Hover: zone ${wild.zone}: `)
    expect(islandText(played.island, view, played.last)).not.toContain('Switch (')
  })

  it("says why a restaurant served nobody, as the month's rules have it", () => {
    const played = playedIsland('follower', 12)
    const zone = islandView(played.island).zones.find((z) => z.land === 'ours' && z.open?.setting === 'tours')!.zone
    let island = played.island
    let last = played.last
    for (const act of [`do=build&zone=${zone}&what=Restaurant`, 'do=month']) {
      const r = islandClick(island, parseIslandAct(new URLSearchParams(act)))
      if (!r.ok) throw new Error(`${act} refused`)
      island = r.island
      last = r.month ?? last
    }
    const view = islandView(island)
    expect(view.kitchen.served).toBe(0)
    expect(islandText(island, view, last)).toMatch(/its Restaurant served nobody last month: (no zone has meat-eaters|no keep is set|the heads over the keep went to a zone on Hunt first|no pack stood over its keep)/)
  })
})
