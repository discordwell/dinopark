import type { BreachAct } from '../../contract/game.ts'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { cutAt } from '../../core/testing/cut.ts'
import { islandNight } from '../../core/island/night.ts'
import { newRisk } from '../../core/park/newPark.ts'
import { stakeCorners } from '../../core/frontback/iceAge.ts'
import { nightAhead } from '../../core/frontback/iceAge.ts'
import { flowAct, flowAnswer, flowAt, flowRead, flowRunDay, flowTick } from '../../core/view/fbFlow.ts'
import { reading } from '../../core/frontback/hand.ts'
import { REFERENCE_PARK_NAMES } from '../../core/testing/referenceParks.ts'
import type { Seed } from '../../contract/ids.ts'
import { nightOf, nightReportOf } from '../../core/frontback/night.ts'
import { gateSigns, mendOrder } from '../../core/frontback/view.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { IDLE_UI, viewOf } from '../../core/view/screen.ts'
import { lostLines } from '../../core/view/fbView.ts'
import { fbEntities } from '../builder/fbScene.ts'
import { endNight, openTestDoor } from './testDoor.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland } from '../../core/testing/islands.ts'

const door = (address: string) => openTestDoor(new URLSearchParams(address), { night: null, builder: null })

describe('the test door', () => {
  // Round twenty (07: "the test door gains an island at the cut"): each reference island's night, from the cut and at
  // the door; nothing of it on the plain address (src/core/island/plainAddress.test.ts holds main.ts's static imports).
  it.each(REFERENCE_ISLAND_NAMES)('opens the night of the island %s at its cut, from the cut and at the door', (name) => {
    const cut = door(`islandcut=${name}&attack=1`)
    const at = door(`islandcut=${name}&attack=door`)
    expect(cut.night?.act).toBe('breach')
    expect(at.night?.act).toBe('breach')
    expect(at.night!.breach.tick).toBeGreaterThan(cut.night!.breach.tick)
    expect(cut.park).toBeUndefined()
    expect(cut.morning).toBeUndefined()
  })
  // lane/pack, 2026-12-19: `&fight=wound` sets the second fight on every night the door makes, and nothing else does.
  it('sets the second fight on the nights it opens with &fight=wound, and only then', () => {
    expect(door('park=compact&attack=door&fight=wound').night?.breach.fight).toBe('wound')
    expect(door('park=compact&attack=1&fight=wound').night?.breach.fight).toBe('wound')
    expect(door('islandcut=thin&attack=door&fight=wound').night?.breach.fight).toBe('wound')
    expect(door('park=compact&attack=door').night?.breach.fight).toBeUndefined()
    const b = door('park=compact&fight=wound')
    expect((b.cut(b.park!.park, b.park!.seed, true) as BreachAct).breach.fight).toBe('wound')
  })
  // home/night-rules, 2026-12-22 (R260 to R263): `&night=one` with `&way=map` lays the whole night, its land, its keeper rooms and its hunters' rounds; alone, or without it, nothing of it is there.
  it.each(['compact', 'sprawling', 'exposed'])('lays the one night with &way=map&night=one: %s', (park) => {
    const { level } = door(`park=${park}&attack=door&way=map&night=one`).night!
    expect([level.heights, level.land !== undefined, level.rooms !== undefined, level.prowl !== undefined, level.houses !== undefined]).toEqual([true, true, true, true, park === 'compact'])
  })
  it.each(['park=compact&attack=door&way=map', 'park=compact&attack=door&night=one', 'park=compact&attack=door&way=map&prowl=1&rooms=1&room=1&world=land'])('and nothing of it at %s', (address) => {
    const { level } = door(address).night!
    expect([level.heights, level.land, level.rooms, level.prowl, level.houses]).toEqual([undefined, undefined, undefined, undefined, undefined])
  })

  // lane/way, 2026-12-19 (R173 (1)): `&way=map` sets the map's night on every night the door makes, with &fight= or without, and nothing else does.
  // One night a test: eight in one ran past its 30 s on a machine under load, for four builders in one day (2026-12-22).
  it.each(['park=compact&attack=door&way=map', 'park=sprawling&attack=1&way=map', 'islandcut=thin&attack=door&way=map'])('sets the map\'s night with &way=map: %s', (address) => {
    const night = door(address).night!
    expect(night.breach.way).toBe('map')
    expect(night.breach.mapNight).toBeDefined()
    expect(night.level.way).toBeDefined()
  })
  it('sets the map\'s night and the second fight together', () => {
    const both = door('park=exposed&attack=door&way=map&fight=wound').night!
    expect([both.breach.way, both.breach.fight]).toEqual(['map', 'wound'])
  })
  it.each(['park=compact&attack=door', 'park=compact&attack=door&fight=wound', 'park=compact&attack=door&way=arrow'])('leaves the map\'s night off without &way=map: %s', (address) => {
    const night = door(address).night!
    expect([night.breach.way, night.breach.mapNight, night.level.way]).toEqual([undefined, undefined, undefined])
  })
  it('sets the map\'s night on the cut a builder\'s park makes with &way=map', () => {
    const b = door('park=compact&way=map')
    expect((b.cut(b.park!.park, b.park!.seed, true) as BreachAct).breach.way).toBe('map')
  })

  // The coordinator on 80d13720: ?park=compact, one more part staked, no cut. The test page promises the
  // next part is the cut on a park that is not over; on one over at its bell, B is the way.
  it.each(REFERENCE_PARK_NAMES)('opens %s in the builder where the next part staked is the cut, or B is the only way', (name) => {
    const { park } = door(`park=${name}`)
    const f = flowAt(park!.seed, park!.park)
    expect(f.beat.kind).toBe('build')
    const corners = stakeCorners(f.park)
    if (f.park.over) {
      expect(corners).toEqual([])
      return
    }
    expect(corners.length).toBeGreaterThan(0)
    for (const corner of corners) {
      const next = flowAct(f, { type: 'stake', corner })
      expect(next?.beat.kind, `the part at ${corner}`).toBe('end')
      expect(nightAhead(next!.park)).toBe(true)
    }
  })

  it('says what it added to a park for the night, never where (proofj, finding 25), and only to the console', () => {
    const { park } = door('park=compact')
    const said: string[] = []
    const info = vi.spyOn(console, 'info').mockImplementation((line: string) => void said.push(line))
    try {
      door('park=compact').cut({ ...park!.park, buildings: park!.park.buildings.filter((b) => b.kind !== 'station') }, park!.seed, false)
    } finally {
      info.mockRestore()
    }
    expect(said.join(' ')).toMatch(/added a station/)
    expect(said.join(' ')).not.toMatch(/\(\d+, \d+\)/)
  })

  // home/one-night, 2026-12-22 (R264, R266).
  it('gives the one night its face, all of it, and no other night any of it', () => {
    const faced = door('park=compact&attack=door&way=map&night=one').night!
    expect([faced.breach.hands, faced.level.paper, faced.level.loose].every((x) => x !== undefined)).toBe(true)
    for (const q of ['park=compact&attack=door&way=map', 'park=compact&attack=door&night=one', 'park=compact&attack=door&way=map&face=one']) {
      const plain = door(q).night!
      expect([plain.breach.hands, plain.level.paper, plain.level.loose]).toEqual([undefined, undefined, undefined])
    }
  }, 120_000)

  // Round twenty-two: at ?park=compact&attack=door the night's first frame carried "Test door: N ends the night here,
  // escaped by the helicopter, ..." until the first click, telling a tester how the night ends before they had moved.
  it('puts no words on the game\'s screen at any address the test page links, its keys pressed', () => {
    const page = readFileSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'index.html'), 'utf8')
    const queries = [...new Set([...page.matchAll(/href="\.\.\/\?([^"]+)"/g)].map((m) => m[1]!.replaceAll('&amp;', '&')))]
    const doors = queries.filter((q) => /(^|&)(park|attack|islandcut)=/.test(q))
    expect(doors.length).toBeGreaterThan(20)
    const keys: ((e: unknown) => void)[] = []
    const touched: string[] = []
    const g = globalThis as Record<string, unknown>
    const was = { window: g.window, document: g.document, input: g.HTMLInputElement, area: g.HTMLTextAreaElement }
    g.window = { addEventListener: (_: string, f: (e: unknown) => void) => void keys.push(f), removeEventListener: () => {} }
    g.document = new Proxy({}, { get: (_, key) => void touched.push(String(key)) })
    g.HTMLInputElement = class {}
    g.HTMLTextAreaElement = class {}
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    try {
      for (const q of doors) {
        keys.length = 0
        const d = door(q)
        d.arm((atDoor) => d.park && d.cut(d.park.park, d.park.seed, atDoor))
        d.armNight(() => {})
        for (const code of ['KeyB', 'KeyN']) for (const f of [...keys]) f({ code, shiftKey: true, repeat: false, target: null, preventDefault: () => {} })
      }
    } finally {
      info.mockRestore()
      Object.assign(g, { window: was.window, document: was.document, HTMLInputElement: was.input, HTMLTextAreaElement: was.area })
    }
    expect(touched).toEqual([])
    // Every night the page links is made (about 25): 22 s alone, over 30 s on a loaded machine.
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
    const d = door('park=compact')
    const ended = endNight(d.cut(d.park!.park, d.park!.seed, true) as BreachAct, d.park!.park)
    // Round twenty: an escape, the one ending a player can reach while contain is not offered (R153).
    expect(ended.card.ending).toBe('escape')
    const lost = ended.card.fates.filter((f) => f.fate === 'died' || f.fate === 'culled').map((f) => f.name)
    const living = ended.card.fates.filter((f) => f.fate === 'survived' || f.fate === 'injured').map((f) => f.name)
    expect(lost.length).toBeGreaterThan(0)
    expect(living.length).toBeGreaterThan(0)
    const morning = door('park=compact&morning=1').morning!.park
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
    const { act } = nightOf(found.park, found.seed as Seed)
    const report = nightReportOf(found.park, act.level, endNight(act, found.park).card)
    const park = door(`park=${name}&morning=1`).morning!.park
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

  // R133: a morning cut at the bell opens on the last card and then the open park, where no day runs: its broken
  // pens that are seen and kept mend at once, not boarded for good.
  // R138 (4): R133 went with the open park's days. A bell-cut morning's broken pens mend in their turns as the
  // open park's days run (R136 (1)), and the day's line names them.
  it('mends a bell-cut morning\'s broken pens in their turns as the open park\'s days run (R138)', () => {
    const f = door('park=exposed&morning=1').morning!
    expect(f.beat.kind).toBe('last')
    expect(f.park.broken.length).toBeGreaterThan(0)
    const open = flowRead(f)
    expect(open.beat.kind).toBe('build')
    expect(open.park.broken).toEqual(f.park.broken)
    const first = mendOrder(open.park).filter((r) => r.days === 1).map((r) => r.pen)
    expect(first.length).toBeGreaterThan(0)
    let ran = flowRunDay(open)
    for (let i = 0; i < 1000 && ran.beat.kind === 'day'; i++) ran = ran.beat.waiting ? flowAnswer(ran, ran.beat.waiting.answers[0]!) : flowTick(ran, 0.25)
    for (const id of first) expect(ran.park.broken).not.toContain(id)
    expect(ran.said?.text).toMatch(/^Day \d+: \d+ guests\. The day (made|cost) \$[\d.]+M\. Mended: /)
  })
})
