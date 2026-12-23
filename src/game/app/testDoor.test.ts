import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { gateSigns, mendOrder } from '../../core/frontback/view.ts'
import { nightAhead, stakeCorners } from '../../core/frontback/iceAge.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { nightOf, nightReportOf } from '../../core/frontback/night.ts'
import { islandNight } from '../../core/island/night.ts'
import { newRisk } from '../../core/park/newPark.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { actNow } from '../../core/running/rounds.ts'
import { replay, runs, startRun, tickRun } from '../../core/running/step.ts'
import { cutAt } from '../../core/testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland } from '../../core/testing/islands.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../../core/testing/referenceParks.ts'
import { lostLines } from '../../core/view/fbView.ts'
import { IDLE_UI, viewOf } from '../../core/view/screen.ts'
import { fbEntities } from '../builder/fbScene.ts'
import { atItsCut, dawnAfter, endNight, openTestDoor } from './testDoor.ts'

const door = (address: string) => openTestDoor(new URLSearchParams(address))
/** The park on the clock on the morning after its night, as the page opens it (testParks.ts). */
const morningOf = (name: string) => {
  const { cutFrom, morning } = door(`park=${name}&morning=1`)
  return replay(dawnAfter(cutFrom!.log, morning!), cutFrom!.start)
}

describe('the test door', () => {
  // Round twenty (07: "the test door gains an island at the cut"): each reference island's night, from the cut and at
  // the door; nothing of it on the plain address (plainAddress.test.ts).
  // Whatever else the address says, it is the one night (R260 to R267): its land, its keeper rooms, its hunters' rounds and its face.
  it.each([
    ...REFERENCE_ISLAND_NAMES.map((name) => `islandcut=${name}&attack=door`),
    'islandcut=thin&attack=1',
    'park=compact&attack=door', 'park=sprawling&attack=1', 'park=exposed&attack=door&way=map&night=one', 'park=compact&attack=door&fight=wound&way=arrow',
  ])('opens the one night at %s', async (address) => {
    const at = door(address), night = (await at.night)!
    const { level, breach } = night
    expect([level.heights, level.land !== undefined, level.rooms !== undefined, level.prowl !== undefined]).toEqual([true, true, true, true])
    expect([breach.hands, level.paper, level.loose].every((x) => x !== undefined)).toBe(true)
    expect(breach.opening?.beat === 'map').toBe(address.includes('attack=door'))
    // An island's night has no morning.
    expect(at.cutFrom === undefined).toBe(address.startsWith('islandcut'))
    expect(at.morning).toBeUndefined()
  }, 120_000)

  // The coordinator on 80d13720: ?park=compact, one more part staked, no cut. The test page promises the
  // next part is the cut on a park that is not over; on one over at its bell, B is the way.
  it.each(REFERENCE_PARK_NAMES)('opens %s on the clock where the next part staked is the cut, or B is the only way', (name) => {
    const { zoo } = door(`park=${name}`), start = { seed: zoo!.seed, endsAt: null, park: zoo!.park }
    expect(runs(startRun(start))).toBe(true)
    const corners = stakeCorners(zoo!.park)
    expect(corners.length > 0).toBe(!zoo!.park.over)
    for (const corner of corners) {
      const run = startRun(start)
      expect(actNow(run, { type: 'stake', corner }).ok).toBe(true)
      expect(run.cut && nightAhead(run.park), `the part at ${corner}`).toBe(true)
    }
  })

  it('B brings the night to the park as it stands, and its morning is the next dawn on the clock', () => {
    const { zoo } = door('park=compact')
    const run = startRun({ seed: zoo!.seed, endsAt: null, park: zoo!.park })
    for (let i = 0; i < DAY_TICKS * 1.4; i++) tickRun(run)
    const from = atItsCut(run.seed, run.park)
    expect(nightAhead(from.park)).toBe(true)
    // Nothing moves on the clock while its night is ahead.
    expect(runs(startRun(from.start))).toBe(false)
    const night = nightOf(from.park, run.seed as Seed)
    const after = replay(dawnAfter(from.log, nightReportOf(from.park, night.act.level, endNight(night.act, from.park).card)), from.start)
    expect(after.park.attack?.ending).toBe('escape')
    expect(after.park.pens.map((p) => p.id)).toEqual(run.park.pens.map((p) => p.id))
    expect([after.cut, runs(after)]).toEqual([false, true])
    tickRun(after)
    expect(after.park.day).toBe(run.park.day + 1)
  })

  it('says what it added to a park for the night, never where (proofj, finding 25), and only to the console', async () => {
    const { zoo } = door('park=compact')
    const said: string[] = []
    const info = vi.spyOn(console, 'info').mockImplementation((line: string) => void said.push(line))
    try {
      await door('park=compact').cut({ ...zoo!.park, buildings: zoo!.park.buildings.filter((b) => b.kind !== 'station') }, zoo!.seed, false)
    } finally {
      info.mockRestore()
    }
    expect(said.join(' ')).toMatch(/added a station/)
    expect(said.join(' ')).not.toMatch(/\(\d+, \d+\)/)
  }, 60_000)

  // Round twenty-two: at ?park=compact&attack=door the night's first frame carried "Test door: N ends the night here,
  // escaped by the helicopter, ..." until the first click, telling a tester how the night ends before they had moved.
  it('puts no words on the game\'s screen at any address the test page links, its keys pressed', async () => {
    const page = readFileSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'index.html'), 'utf8')
    const queries = [...new Set([...page.matchAll(/href="\.\.\/\?([^"]+)"/g)].map((m) => m[1]!.replaceAll('&amp;', '&')))]
    const doors = queries.filter((q) => /^(park|islandcut)=/.test(q))
    // Each park from the cut, at the door, on the clock and on its morning; each island from the cut and at the door.
    expect(doors.length).toBeGreaterThanOrEqual(18)
    const keys: ((e: unknown) => void)[] = []
    const touched: string[] = []
    const g = globalThis as Record<string, unknown>
    const was = { window: g.window, document: g.document, input: g.HTMLInputElement, area: g.HTMLTextAreaElement }
    g.window = { addEventListener: (_: string, f: (e: unknown) => void) => void keys.push(f), removeEventListener: () => {} }
    g.document = new Proxy({}, { get: (_, key) => void touched.push(String(key)) })
    g.HTMLInputElement = class {}
    g.HTMLTextAreaElement = class {}
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const pressed: string[] = []
    try {
      for (const q of doors) {
        keys.length = 0
        const d = door(q)
        await d.night
        d.arm((atDoor) => pressed.push(`B ${atDoor}`))
        d.armNight(() => pressed.push('N'))
        for (const code of ['KeyB', 'KeyN']) for (const f of [...keys]) f({ code, shiftKey: true, repeat: false, target: null, preventDefault: () => {} })
      }
    } finally {
      info.mockRestore()
      Object.assign(g, { window: was.window, document: was.document, HTMLInputElement: was.input, HTMLTextAreaElement: was.area })
    }
    expect(touched).toEqual([])
    expect(pressed).toEqual(doors.flatMap(() => ['B true', 'N']))
  }, 600_000)

  it('has the test page say what each reference park\'s and island\'s night adds, as the night adds it', () => {
    const page = readFileSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'index.html'), 'utf8')
    const onPage = Object.fromEntries([...page.matchAll(/data-supplied="(\w+)">([^<]+)</g)].map((m) => [m[1]!, m[2]!]))
    const said = (supplied: readonly { what: string }[]): string => {
      const n = supplied.length
      expect(supplied.every((s) => s.what === 'station')).toBe(true)
      return `${n} ${n === 1 ? 'station' : 'stations'}`
    }
    for (const name of REFERENCE_PARK_NAMES) {
      const found = referencePark(name)
      expect(onPage[name], name).toBe(said(nightOf(found.park, found.seed as Seed).supplied))
    }
    for (const name of REFERENCE_ISLAND_NAMES) {
      const game = referenceIsland(name)
      expect(onPage[name], name).toBe(said(cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' }).supplied))
    }
  })

  // The coordinator on the candidate of 19:30Z: the card before the morning said "The park sold at $322M",
  // "You keep 0%: the park was sold", a count of saves and a line for each survivor, in twelve lines, with
  // the bell still ahead. A night the morning follows tells how it ended, its dead by name, and the button.
  it('ends a night the morning follows on a card with no sale, share, saves or survivors', () => {
    const { park, start } = door('park=compact').cutFrom!
    const { act: night } = nightOf(park, start.seed as Seed)
    const ended = endNight(night, park)
    // Round twenty: an escape, the one ending a player can reach while contain is not offered (R153).
    expect(ended.card.ending).toBe('escape')
    const lost = ended.card.fates.filter((f) => f.fate === 'died' || f.fate === 'culled').map((f) => f.name)
    const living = ended.card.fates.filter((f) => f.fate === 'survived' || f.fate === 'injured').map((f) => f.name)
    expect(lost.length).toBeGreaterThan(0)
    expect(living.length).toBeGreaterThan(0)
    const morning = morningAfter(park, nightReportOf(park, night.level, ended.card))
    const view = viewOf(ended, { ...IDLE_UI, morning: true, lost: lostLines(morning) }, [])
    if (view.screen !== 'card' || view.view.card !== 'ending') throw new Error(`got ${view.screen}`)
    const card = view.view
    expect(card.lines).toHaveLength(1)
    expect(card.score).toBeNull()
    const text = [card.title, ...card.lines, ...card.deaths].join('\n')
    expect(text).not.toMatch(/\$|%|sold|save|valu/i)
    // Look round twenty-two (gameplay's Addendum 21 (g); local-5: "I saw nothing of this."): the card names the dead whose
    // fall the night showed. R160 (stranger T: "One more died out of view."): and counts no one else.
    const shown = ended.card.fates.filter((f) => (f.fate === 'died' || f.fate === 'culled') && f.shown !== false).map((f) => f.name)
    for (const name of lost) expect(card.deaths.join(' ').includes(name)).toBe(shown.includes(name))
    for (const name of living) expect(text).not.toContain(name)
    // R137 (stranger L: "I do not know what 'the cull' is"; Okafor and Abara never found): the card names each
    // where they stood, in the words the morning's map gives them.
    const named = lostLines(morning).filter((line) => shown.some((name) => line.startsWith(`${name} `)))
    expect(card.deaths).toEqual(named)
    expect(card.deaths.join(' ')).not.toMatch(/cull|out of view/)
    for (const line of named) expect(line).toMatch(/ died at the (station|control room|shelter|keeper yard)\.$/)
    // The night with no morning (B before the cut) keeps gameplay's card whole.
    const plain = viewOf(ended, IDLE_UI, [])
    if (plain.screen !== 'card' || plain.view.card !== 'ending') throw new Error(`got ${plain.screen}`)
    expect(plain.view.score).not.toBeNull()
  })

  // R130: the morning draws exactly the night's list: no pen broken that the report does not name.
  it.each(REFERENCE_PARK_NAMES)('opens the morning of %s with exactly the pens its night reports broken, boarded', (name) => {
    const found = referencePark(name)
    const report = door(`park=${name}&morning=1`).morning!
    const { park } = morningOf(name)
    const named = [...report.broken].filter((id) => found.park.pens.some((p) => p.id === id)).sort((a, b) => a - b)
    // Core round nine: a test park's grounds are counted with the pens (their fence broken when their raptors were out).
    const grounds = [...report.broken].filter((id) => found.park.grounds.some((g) => g.id === id)).sort((a, b) => a - b)
    expect(named.length).toBeGreaterThan(0)
    expect(grounds.length).toBe(found.park.grounds.length)
    expect(park.broken).toEqual([...named, ...grounds].sort((a, b) => a - b))
    expect(gateSigns(park).filter((s) => s.broken).map((s) => s.pen).sort((a, b) => a - b)).toEqual(named)
    // art/morning2: each broken pen's cut side is boarded up (one prop.repair), and each broken ground's one south edge (builder seventeen), no other.
    expect(fbEntities(park).filter((e) => e.asset === 'prop.repair')).toHaveLength(named.length + grounds.length)
  })

  // R138 (4), R136 (1): a morning cut at the bell opens on the park left open, whose broken pens mend in their turns as its days run.
  it('mends a bell-cut morning\'s broken pens in their turns as the open park\'s days run (R138)', () => {
    const run = morningOf('exposed')
    expect([run.park.over, runs(run)]).toEqual([true, true])
    const first = mendOrder(run.park).filter((r) => r.days === 1).map((r) => r.pen)
    expect(first.length).toBeGreaterThan(0)
    for (let i = 0; i < DAY_TICKS + 2; i++) tickRun(run)
    for (const id of first) expect(run.park.broken).not.toContain(id)
  })
})
