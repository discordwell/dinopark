/** The island on the zoo's clock (R272 to R274): its guests on their feet, its money, its escapes, the big one, and what a save plays again. */
import { describe, expect, it } from 'vitest'
import { BIG_ONE, HOLD, ISLE_MONTH, ISLE_ESCAPE, LETTERS, LOST, WISHES, type HeartId, type Kind } from '../data/areas.ts'
import { withKind, withPen } from '../testing/isleWith.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { UNREST } from '../data/breaks.ts'
import { ANIMAL_NAMES, FB_FENCE } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ORDER } from '../control/cases.ts'
import { commander } from '../control/commanders.ts'
import { playEscape, startEscape } from '../control/escape.ts'
import { resultOf } from '../control/result.ts'
import type { CaseKind } from '../control/state.ts'
import { KIND, N, TURNS, cellOf, type Turn } from '../frontback/park.ts'
import { MONTH_TICKS, months, ofMonth } from '../running/clock.ts'
import { landIsle, tryAct, type AreaAct } from './acts.ts'
import { bigDue, bigNear, bigNow, bigPutOff, bigSettled, bigSoon, chairIn, huntersOn, lightOn, nearer, ripe } from './bigOne.ts'
import { emptyOf, emptyPens } from './empty.ts'
import { dueOut, nextOut, roadTo } from './escapes.ts'
import { comesHome, fetchM } from './lost.ts'
import { fieldOf } from './night.ts'
import { playIsle } from './play.ts'
import { readIsle, viewCells } from './reading.ts'
import { rideGates, rideOn } from './ride.ts'
import { actOn, enterIsle, isleRuns, monthsOf, screenComes, startIsle, tickIsle, walkOf, type IsleRun } from './run.ts'
import { areaOf, type Area, type Isle, type ZooLeft } from './state.ts'
import { wishNow } from './wishes.ts'

const crate = (species: SpeciesId, name: string, coat?: string): ZooLeft['crates'][number] => ({ species, name, ...(coat ? { coat } : {}) })
const ZOO: ZooLeft = { cashM: 435, crates: [crate('triceratops', 'Marigold', 'ochre'), crate('velociraptor', 'Rook'), crate('gallimimus', 'Basil')], met: ['first', 'hunter'] }
/** The landing with its land cleared, and the crates' pens standing where these say. */
function landed(at: readonly (readonly [number, number, Turn])[] = [[8, 4, 'west'], [14, 4, 'west'], [19, 4, 'west']], zoo = ZOO): IsleRun {
  const isle = landIsle(3, zoo)
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  at.forEach(([x, y, turn], i) => does(r, { do: 'uncrate', area: 'landing', crate: i + 1, corner: cellOf(x, y), turn }))
  return r
}
function does(r: IsleRun, act: AreaAct): void {
  const out = actOn(r, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
}
/** He has a zone of a kind besides, on six squares; his purse stays as it was. */
const buys = (r: IsleRun, kind: Kind): HeartId => { const { isle, id } = withKind(r.isle, kind, 0, [6]); r.isle = isle; return id }
const until = (r: IsleRun, tick: number): void => { while (r.tick < tick && isleRuns(r)) tickIsle(r) }
const rich = (r: IsleRun): void => { r.isle = { ...r.isle, cashM: 900 } }

// Paused on the very last tick of a month, the money window had that month twice (2026-12-31).
it('has every month once in its window, whatever moment he looks at it', () => {
  const r = landed(), last = 3 * MONTH_TICKS + 2
  let twice = 0
  while (r.tick < last) {
    tickIsle(r)
    const all = monthsOf(r, 5), closed = r.isle.nights.at(-1)?.day === r.isle.day + 1
    if (closed) twice++
    expect(all.map((m) => m.day), `tick ${r.tick}`).toEqual(Array.from({ length: Math.min(5, r.isle.day + 1) }, (_, i) => r.isle.day + 1 - Math.min(4, r.isle.day) + i))
  }
  // On the last tick of each of the three it stood in the books while it still ran.
  expect(twice).toBe(3)
}, 60_000)

describe("the island's month", () => {
  it('has the length and the speeds of the zoo\'s', () => {
    const r = landed()
    until(r, 2 * MONTH_TICKS)
    expect(r.isle.day).toBe(2)
    expect(MONTH_TICKS / RUN_CLOCK.ticksASecond).toBe(108)
  })

  // The owner, 2026-12-27: months as in RollerCoaster Tycoon, and nothing that dawn did all at once on the first of one.
  it('brings nothing on the first of it but what he has called for himself', () => {
    const r = startIsle({ ...playIsle(2, { cashM: 100, crates: ZOO.crates, met: ['first'] }, 'sensible', 6).isle, big: { on: 99, came: null } })
    const at: string[] = []
    for (let i = 0; i < 4 * MONTH_TICKS; i++) { const told = r.told; tickIsle(r); if (ofMonth(r.tick) < 20) at.push(...r.events.slice(r.events.length - (r.told - told)).map((e) => e.kind)) }
    expect(at.filter((k) => k !== 'month')).toEqual([])
  })

  it('brings guests by the planes and not between them, toward those who would come', () => {
    const r = landed()
    const [first, second] = ISLE_MONTH.planes.map(months) as [number, number]
    until(r, first - 1)
    expect(r.isle.guests).toBe(0)
    until(r, first)
    const now = r.isle.guests
    expect(now).toBeGreaterThan(0)
    until(r, second - 1)
    expect(r.isle.guests).toBe(now)
    until(r, 3 * MONTH_TICKS - 1)
    expect(Math.abs(r.isle.guests - readIsle(r.isle).guests)).toBeLessThanOrEqual(2)
  })

  it('has everyone on the island go to see one thing a month, some at any time of it', () => {
    const r = landed()
    until(r, 2 * MONTH_TICKS)
    const run = walkOf(r, 'landing')!, about: number[] = []
    for (let k = 1; k < 10; k++) { until(r, 2 * MONTH_TICKS + k * 108); about.push(run.parties.length) }
    expect(Math.min(...about)).toBeGreaterThan(0)
    until(r, 3 * MONTH_TICKS - 1)
    expect(Math.abs(run.today.guests - r.isle.guests)).toBeLessThanOrEqual(3)
  })

  // Regression (2026-12-27): whoever landed in the middle of a month went out by the days that were left of it, so a young island, which grows with every plane, had a fifth less money than by the day.
  it('has whoever lands in it out as often as those who were there on its first: once', () => {
    const r = landed()
    until(r, MONTH_TICKS - 1)
    expect(r.isle.guests).toBeGreaterThan(12)
    expect(Math.abs(walkOf(r, 'landing')!.today.guests - r.isle.guests)).toBeLessThanOrEqual(3)
  })

  it('takes about what the hand promises for a month, as guests set out and arrive, and pays its bills as it goes', () => {
    const r = landed(), paid: number[] = []
    until(r, 3 * MONTH_TICKS)
    for (let k = 1; k < 10; k++) { until(r, 3 * MONTH_TICKS + k * 108); paid.push(r.outM) }
    until(r, 4 * MONTH_TICKS - 1)
    const read = readIsle(r.isle)
    expect(r.inM).toBeGreaterThan(read.takesM * 0.8)
    expect(r.inM).toBeLessThan(read.takesM * 1.2)
    expect(r.outM).toBeGreaterThan(HOLD.leaseM)
    paid.forEach((m, i) => expect(m / r.outM).toBeCloseTo((i + 1) / 10, 1))
  })

  it('counts a long walk against a pen, and beds near it for it', () => {
    const r = landed([[8, 4, 'west'], [14, 4, 'west'], [25, 16, 'west']])
    rich(r)
    const far = areaOf(r.isle, 'landing')!.site.pens.find((p) => p.name === 'Basil')!
    const row = () => readIsle(r.isle).areas[0]!.pens.find((p) => p.pen === far.id)!
    expect(row().walk).toBeLessThan(0.7)
    const before = row()
    let better = 0
    for (let y = 8; y < 17; y++) for (let x = 14; x < 24; x++) { const t = tryAct(r.isle, { do: 'resort', area: 'landing', corner: cellOf(x, y), turn: 'south' }); if (t.ok) better = Math.max(better, t.after.areas[0]!.pens.find((p) => p.pen === far.id)!.guests) }
    expect(better).toBeGreaterThan(before.guests * 1.2)
  })
})

describe('what is asked for', () => {
  // isle-1 to isle-3: "A resort with two things to look at: 1 of 2" beside a resort at another heart that looked out on two.
  it('of the hotel manager is met by a resort anywhere on the island', () => {
    const r = landed()
    rich(r)
    // At his breeding zone, where a stegosaurus stands.
    const nests = buys(r, 'hatchery')
    r.isle = withPen(r.isle, nests, 'stegosaurus')
    r.isle = { ...r.isle, wishes: { ...r.isle.wishes, landing: WISHES.landing.findIndex((w) => w.id === 'roomView') }, asks: {} }
    expect(wishNow(r.isle, 'landing')?.done).toBe(false)
    const acts = Array.from({ length: N }, (_, corner) => TURNS.map((turn): AreaAct => ({ do: 'resort', area: nests, corner, turn }))).flat()
    const site = (act: AreaAct) => { const t = tryAct(r.isle, act); return t.ok ? t.after.areas.find((a) => a.area.id === nests)! : null }
    const act = acts.find((a) => site(a)?.resorts[0]!.views.includes('stegosaurus'))!, before = site(act)!
    // With a pond before its door as well.
    const pond = viewCells(before.resorts[0]!.resort).find((c) => before.area.site.kind[c] === KIND.free)!
    r.isle = { ...r.isle, areas: r.isle.areas.map((a) => (a.id === nests ? { ...a, site: { ...a.site, terrain: a.site.terrain.map((t, c) => (c === pond ? 'water' as const : t)) } } : a)) }
    const built = tryAct(r.isle, act)
    expect(built.ok && wishNow(built.isle, 'landing')).toMatchObject({ id: 'roomView', done: true })
  })

  it('is one thing at a time from each heart, though a click may stand for more, and what stands already is paid for once it has been asked', () => {
    const { isle, id } = asPlanned('stables', 900), r = startIsle(isle)
    r.isle = { ...r.isle, areas: r.isle.areas.map((a) => (a.id === id ? { ...a, site: { ...a.site, terrain: a.site.terrain.map((t, c) => (c === cellOf(16, 12) ? 'water' as const : t === 'water' ? 'open' as const : t)) } } : a)) }
    const area = areaOf(r.isle, id)!, g = rideGates(area)!
    const line = [cellOf(3, 16), cellOf(15, 15), cellOf(15, 11), g.home].reduce((l, to) => [...l, ...rideOn(area, l, to)!], [g.out])
    does(r, { do: 'ride', area: id, line })
    // The loop is long enough and goes by water; only the first of the two is paid now.
    const met = (): string[] => r.events.flatMap((e) => (e.kind === 'wish' && e.heart === id ? [e.id] : []))
    expect(met()).toEqual(['loop'])
    expect(wishNow(r.isle, id)).toBeNull()
    // With the next plane after a while.
    until(r, months(ISLE_MONTH.planes.find((at) => at > ISLE_MONTH.post)!))
    expect(wishNow(r.isle, id)?.id).toBe(WISHES.stables[1]!.id)
    expect(met()).toEqual(['loop'])
  })
})

describe('a name', () => {
  // isle-1 to isle-3, 2026-12-22: a newcomer took the name of an animal in its crate, and a hatchling that of the one lost three hours before.
  it('is worn by one animal at a time, and not given again soon after its bearer is lost', () => {
    const r = landed([[8, 4, 'west']], { ...ZOO, crates: ANIMAL_NAMES.map((name) => crate('gallimimus', name)) })
    const lost = areaOf(r.isle, 'landing')!.site.pens[0]!
    enterIsle(r, { tick: r.tick, kind: 'out', area: 'landing', case: { kind: 'first', pens: [lost.id], rain: false, seed: 1, road: 0 } })
    until(r, r.tick + 1e4)
    const ended = resultOf(startEscape(fieldOf(areaOf(r.isle, 'landing')!), r.escape!.case))
    enterIsle(r, { tick: r.tick, kind: 'result', result: { ...ended, animals: ended.animals.map((a) => ({ ...a, fate: 'gone' as const })) } })
    const given: string[] = []
    r.isle = { ...r.isle, crates: [] }
    for (let i = 0; i < 40; i++) {
      rich(r)
      does(r, { do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner: cellOf(14, 4), turn: 'west', fence: 'wire' } })
      const { id, name, zoo } = areaOf(r.isle, 'landing')!.site.pens.at(-1)!
      expect(zoo).toBeUndefined()
      expect(given.slice(-20)).not.toContain(name)
      given.push(name)
      does(r, { do: 'site', area: 'landing', action: { type: 'sell', id } })
    }
    // It is out there still, and still somebody (R331).
    expect(given).not.toContain(lost.name)
  })
})

/** The first escape on this island, over, with this fate for each that got out. */
function escaped(r: IsleRun, fate: 'gone' | 'dead'): { readonly area: HeartId; readonly pen: number } {
  let at: ReturnType<typeof dueOut> = null
  while (!at && r.tick < 6 * MONTH_TICKS) { tickIsle(r); at = dueOut(r) }
  enterIsle(r, { tick: r.tick, kind: 'out', ...at! })
  until(r, r.tick + 500)
  const over = resultOf(playEscape(fieldOf(areaOf(r.isle, at!.area)!), at!.case, commander('idle')))
  expect(enterIsle(r, { tick: r.tick, kind: 'result', result: { ...over, animals: over.animals.map((a) => ({ ...a, fate })) } })).toBe(true)
  return { area: at!.area, pen: at!.case.pens[0]! }
}
/** Tick by tick until this has happened, or so many days are gone. */
function till(r: IsleRun, kind: IsleRun['events'][number]['kind'], days = 9): IsleRun['events'][number] | undefined {
  const from = r.told, end = r.tick + days * MONTH_TICKS
  while (r.tick < end) { tickIsle(r); const h = r.events.slice(from - r.told).find((e) => e.kind === kind); if (r.told > from && h) return h }
  return undefined
}

describe('one that got away (R331)', () => {
  // breeds-1, step 2345: "Wren got away. Fig has the pen now": a stranger stood in the pen in the same breath.
  it('leaves its pen empty, with its fence and its look, for whoever the player has move in', () => {
    const r = landed()
    rich(r)
    const all = areaOf(r.isle, 'landing')!.site.pens.map((p) => p.id)
    for (const id of all) { does(r, { do: 'site', area: 'landing', action: { type: 'fence', id, fence: 'electric' } }); does(r, { do: 'site', area: 'landing', action: { type: 'dress', id, look: { fence: 1, ground: 2, plants: 1, sign: 1 } } }) }
    const was = areaOf(r.isle, 'landing')!.site, { pen } = escaped(r, 'gone'), old = was.pens.find((p) => p.id === pen)!
    const { site } = areaOf(r.isle, 'landing')!, empty = emptyOf(site, pen)!
    expect(site.pens.some((p) => p.id === pen)).toBe(false)
    expect(empty.empty.pen).toMatchObject({ corner: old.corner, turn: old.turn, fence: 'electric', look: old.look })
    // Nothing is built there meanwhile, no guest comes for it, and its ways stay.
    expect(empty.cells.every((c) => site.kind[c] === KIND.pen && site.owner[c] === pen)).toBe(true)
    expect(site.pathParent[empty.front]).not.toBe(-2)
    expect(readIsle(r.isle).areas[0]!.pens.some((p) => p.pen === pen)).toBe(false)
    // One of the same size, bought: its own name, its own look, and no past here.
    rich(r)
    const kin = r.isle.bred.kin.length
    does(r, { do: 'refill', area: 'landing', pen, species: old.species })
    const now = areaOf(r.isle, 'landing')!.site.pens.find((p) => p.id === pen)!
    expect(now).toMatchObject({ corner: old.corner, turn: old.turn, fence: 'electric', look: old.look })
    expect([now.name === old.name, now.who === old.who, now.zoo]).toEqual([false, false, undefined])
    expect(r.isle.bred.kin.length).toBe(kin + 1)
    expect(emptyOf(areaOf(r.isle, 'landing')!.site, pen)).toBeUndefined()
  })

  it('is seen by somebody some days later, and sent for comes home into its own pen as it was, or gets away once more', () => {
    const ends = new Set<string>()
    for (let seed = 1; seed < 30 && ends.size < 2; seed++) {
      const r = landed()
      r.isle = { ...r.isle, seed }
      const { area, pen } = escaped(r, 'gone'), was = r.isle.lost![0]!
      expect(was.seen).toBeNull()
      const h = till(r, 'seen')
      expect(h).toMatchObject({ key: was.key, name: was.animal.name })
      expect(r.isle.day - was.day).toBeGreaterThanOrEqual(LOST.seenAfter[0])
      const act: AreaAct = { do: 'fetch', lost: was.key }, cash = r.isle.cashM
      does(r, act)
      expect(cash - r.isle.cashM).toBeCloseTo(fetchM(was.animal.species), 6)
      expect(actOn(r, act).ok).toBe(false)
      const back = till(r, 'fetched', 2) as Extract<IsleRun['events'][number], { kind: 'fetched' }>
      ends.add(String(back.home))
      if (back.home) {
        expect(back.pen).toBe(pen)
        expect(areaOf(r.isle, area)!.site.pens.find((p) => p.id === pen)).toMatchObject(was.animal)
        expect(r.isle.lost).toBeUndefined()
      } else {
        expect(r.isle.lost![0]).toMatchObject({ seen: null, sent: null, tries: 1 })
        expect(comesHome(r.isle.lost![0]!)).toBeGreaterThan(comesHome(was))
        expect(till(r, 'seen')).toBeDefined()
      }
    }
    expect(ends.size).toBe(2)
  })

  it('comes home in a crate where somebody else has its pen by then, and one that is dead is never seen', () => {
    const dead = landed()
    escaped(dead, 'dead')
    expect(dead.isle.lost).toBeUndefined()
    for (let seed = 1; ; seed++) {
      const r = landed()
      r.isle = { ...r.isle, seed }
      const { pen } = escaped(r, 'gone'), { animal, key } = r.isle.lost![0]!
      rich(r)
      does(r, { do: 'refill', area: 'landing', pen, species: animal.species })
      till(r, 'seen')
      rich(r)
      does(r, { do: 'fetch', lost: key })
      if (!(till(r, 'fetched', 2) as { home: boolean }).home) continue
      expect(r.isle.crates.at(-1)).toMatchObject(animal)
      return
    }
  })
})

describe('a fence that was paid for', () => {
  // breeds-2: "Grape's electric fence, 3M. It did not come along in her crate and nobody said so."
  it('goes along with its animal, or brings its money back', () => {
    const r = landed()
    rich(r)
    const pen = (name: string) => areaOf(r.isle, 'landing')!.site.pens.find((p) => p.name === name)!
    const paid = (act: AreaAct): number => { const was = r.isle.cashM; does(r, act); return was - r.isle.cashM }
    const { id } = pen('Marigold'), wire = tryAct(r.isle, { do: 'site', area: 'landing', action: { type: 'sell', id } })
    expect(paid({ do: 'site', area: 'landing', action: { type: 'fence', id, fence: 'electric' } })).toBeCloseTo(FB_FENCE.electric.priceM, 6)
    // Taken for a slip, it is taken back.
    expect(paid({ do: 'site', area: 'landing', action: { type: 'fence', id, fence: 'wire' } })).toBeCloseTo(-FB_FENCE.electric.priceM, 6)
    does(r, { do: 'site', area: 'landing', action: { type: 'fence', id, fence: 'electric' } })
    const sold = tryAct(r.isle, { do: 'site', area: 'landing', action: { type: 'sell', id } })
    expect(sold.ok && wire.ok && wire.priceM - sold.priceM).toBeCloseTo(FB_FENCE.electric.priceM, 6)
    const at = pen('Marigold')
    does(r, { do: 'crate', area: 'landing', pen: id })
    const crate = r.isle.crates.at(-1)!, plain = tryAct({ ...r.isle, crates: r.isle.crates.map(({ fence: _fence, ...c }) => c) }, { do: 'uncrate', area: 'landing', crate: crate.key, corner: at.corner, turn: at.turn })
    expect(plain.ok && paid({ do: 'uncrate', area: 'landing', crate: crate.key, corner: at.corner, turn: at.turn }) - plain.priceM).toBeCloseTo(0, 6)
    expect(pen('Marigold').fence).toBe('electric')
  })
})

describe('a small escape on the island', () => {
  // The needle's line said "Next to try the fence: Basil" while the draw was made anew at each hour, and another went.
  it('is the animal THREAT has named, whatever the hour', () => {
    const r = landed()
    let named = nextOut(r.isle, r.tick), at: ReturnType<typeof dueOut> = null
    while (!at && r.tick < 6 * MONTH_TICKS) { tickIsle(r); at = dueOut(r); if (!at) named = nextOut(r.isle, r.tick) }
    expect([at!.area, at!.case.pens]).toEqual([named!.area, named!.case.pens])
  })

  it('comes to whoever has met none by the third month, stands every clock, and leaves its bill, its pen and its talk', () => {
    const r = landed()
    let at: ReturnType<typeof dueOut> = null
    while (!at && r.tick < 6 * MONTH_TICKS) { tickIsle(r); at = dueOut(r) }
    expect(r.tick).toBeLessThan((UNREST.islandFirst + UNREST.owed + UNREST.within + 1) * MONTH_TICKS)
    expect(enterIsle(r, { tick: r.tick, kind: 'out', ...at! })).toBe(true)
    // What is out is nobody's to sell or crate until it is home: there was no pen to get out of, and the page stood still (a crawler, 2026-12-23).
    const { area, case: { pens: [pen] } } = at!
    for (const act of [{ do: 'site', area, action: { type: 'sell', id: pen! } }, { do: 'crate', area, pen: pen! }] as const) expect(actOn(r, act)).toEqual({ ok: false, refusal: { code: 'out' } })
    until(r, r.tick + 500)
    expect(r.tick).toBe(r.escape!.tick + RUN_ESCAPE.beforeTicks)
    const cash = r.isle.cashM
    const result = resultOf(playEscape(fieldOf(areaOf(r.isle, 'landing')!), at!.case, commander('idle')))
    expect(enterIsle(r, { tick: r.tick, kind: 'result', result })).toBe(true)
    expect(r.isle.cashM).toBeCloseTo(cash - result.billM, 6)
    expect(r.isle.met.length).toBe(ZOO.met!.length + 1)
    if (result.killed > 0) { const { site } = areaOf(r.isle, 'landing')!; expect(r.isle.talk!.share).toBeLessThan(0); expect(site.broken.length + emptyPens(site).length).toBeGreaterThan(0) }
    expect(isleRuns(r)).toBe(true)
  })

  it('has people in it wherever the two that are out stand (between them lay a pocket of rock nobody can walk from, and the page stopped)', () => {
    const r = landed([[8, 9, 'north'], [14, 15, 'north'], [22, 9, 'north']]), area = areaOf(r.isle, 'landing')!, pens = [area.site.pens[0]!.id, area.site.pens[2]!.id]
    const c = { kind: 'two' as const, pens, rain: false, seed: 1, road: 0 }
    const outs = startEscape(fieldOf(area), c).beasts.map((b) => b.out)
    // The middle of the two gates, shut in by rock on every side.
    const m = { x: Math.floor((outs[0]!.x + outs[1]!.x) / 48), y: Math.floor((outs[0]!.y + outs[1]!.y) / 48) }
    const ring = new Set([-1, 0, 1].flatMap((dx) => [-1, 0, 1].flatMap((dy) => (dx || dy ? [cellOf(m.x + dx, m.y + dy)] : []))))
    const shut = { ...area, site: { ...area.site, kind: area.site.kind.map((k, i) => (ring.has(i) ? 0 : k)), pathParent: area.site.pathParent.map((k, i) => (ring.has(i) ? -2 : k)), terrain: area.site.terrain.map((t, i) => (ring.has(i) ? 'ridge' as const : t)) } }
    expect(startEscape(fieldOf(shut), c).guests.length).toBeGreaterThan(0)
  })

  it('is answered by the stations of its own area at once, and from the next area only after the road', () => {
    const r = landed()
    rich(r)
    const id = buys(r, 'stables')
    r.isle = withPen(r.isle, id, 'gallimimus')
    expect(roadTo(r.isle, 'landing')).toBe(0)
    const away = roadTo(r.isle, id)
    expect(away).toBeGreaterThanOrEqual(ISLE_ESCAPE.roadSeconds)
    const stables = (): ReturnType<typeof fieldOf> => fieldOf(areaOf(r.isle, id)!)
    const pen = areaOf(r.isle, id)!.site.pens[0]!
    const open = (road: number) => startEscape(stables(), { kind: 'runner', pens: [pen.id], rain: false, seed: 1, road })
    const team = open(away).units.find((u) => u.kind === 'team')!
    expect(team.comesAt).toBeGreaterThan(0)
    let placed = false
    for (let corner = 0; corner < N && !placed; corner++) placed = actOn(r, { do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn: 'north' } }).ok
    expect(placed).toBe(true)
    expect(roadTo(r.isle, id)).toBe(0)
    const own = open(0).units.find((u) => u.kind === 'team')!
    expect(own.comesAt).toBe(0)
    expect(own.building).toBe(areaOf(r.isle, id)!.site.buildings.find((b) => b.kind === 'station')!.id)
  })
})

describe('the big one', () => {
  const played = playIsle(1, { cashM: 100, crates: ZOO.crates, met: ['first'] }, 'sensible', 30, { night: true, desk: 'good' })

  it('comes at a moment of a month in the island\'s second year, known a month before, once animals live in four areas and two kinds of them hunt', () => {
    expect(played.happened.some((h) => h.kind === 'big')).toBe(true)
    const { big, nears } = played.isle
    expect(big!.came).toBe(big!.on)
    expect(big!.on).toBeGreaterThan(BIG_ONE.from + 1)
    expect(nears).toBeGreaterThanOrEqual(BIG_ONE.count)
    expect(huntersOn(played.isle).size).toBeGreaterThanOrEqual(BIG_ONE.kinds)
    const t = ofMonth(played.cutAt!)
    expect(t).toBeGreaterThanOrEqual(months(BIG_ONE.moment[0]))
    expect(t).toBeLessThanOrEqual(months(BIG_ONE.moment[1]))
  })

  /** An island as ripe as it needs to be, as a month begins. */
  const ready = (): Isle => { const { nears: _, ...isle } = played.isle; return { ...isle, big: null } }

  it('is never counted before the twelfth month, with animals in three areas, or with one kind that hunts', () => {
    const isle = ready(), at = (day: number, of: Isle = isle): Isle => bigSettled({ ...of, day })
    expect(ripe(isle)).toBe(true)
    expect(at(BIG_ONE.from - 2).nears).toBeUndefined()
    expect(at(BIG_ONE.from - 1).nears).toBeGreaterThan(0)
    expect(at(30, { ...isle, areas: isle.areas.filter((a) => a.site.pens.length > 0).slice(0, 3) }).nears).toBeUndefined()
    const one = { ...isle, areas: isle.areas.map((a) => ({ ...a, ranges: a.ranges.map((r) => ({ ...r, pack: null })), site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, species: 'velociraptor' as const })) } })) }
    expect(at(30, one).nears).toBeUndefined()
  })

  it('counts to 36, twelve a month for a careless island, six for a usual one and one for one kept very safe, and is set for the month after', () => {
    const isle = ready(), guarded: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, ranges: [], site: { ...a.site, buildings: [...a.site.buildings, ...[900, 901].map((id) => ({ id, kind: 'station' as const, corner: 0, turn: 'south' as const, armoury: false, weapons: 0 }))] } })) }
    const wild: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, buildings: a.site.buildings.filter((b) => b.kind !== 'station' && b.kind !== 'control'), pens: a.site.pens.map((p) => ({ ...p, species: 'velociraptor' as const, fence: 'wire' as const })) } })) }
    expect([nearer(wild), nearer(guarded)]).toEqual([12, 1])
    // Zones in which nothing lives have nothing to keep safe, however many of them he buys: an island of squares has a resort on every other one.
    const bare = isle.areas.map((a): Area => ({ ...a, ranges: [], sky: null, site: { ...a.site, pens: [], buildings: [] } }))
    expect(nearer({ areas: [...guarded.areas, ...bare, ...bare] })).toBe(1)
    let now: Isle = { ...isle, day: BIG_ONE.from - 1 }, n = 0
    while (!now.big) { now = bigSettled(now); n++; if (!now.big) now = { ...now, day: now.day + 1 } }
    expect(n).toBe(Math.ceil(BIG_ONE.count / nearer(isle)))
    expect(now.big).toEqual({ on: now.day + 2, came: null })
    expect([bigSoon(now), bigDue(now), bigDue({ ...now, day: now.day + 1 })]).toEqual([true, false, true])
  })

  it('is put off by a month while he is owed a small one, and does not come in the moment in which that is over', () => {
    const isle: Isle = { ...ready(), outs: 0, first: undefined, big: { on: played.isle.day + 1, came: null } }
    expect(bigSettled(isle).big).toEqual({ on: isle.day + 2, came: null })
    // With a strong fence round everybody nobody is owed.
    const fenced: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } })) }
    expect(bigSettled(fenced).big).toEqual(isle.big)
  })

  it('that found no calm at its own moment comes at the next there is, and not a month later', () => {
    const isle = { ...ready(), outs: 1, big: { on: played.isle.day + 1, came: null } }, r = startIsle(isle)
    while (!bigNow(r)) tickIsle(r)
    // A small one was over a moment ago.
    r.isle = { ...r.isle, lastOver: r.tick - 20 }
    const at = r.tick
    while (!bigNow(r)) tickIsle(r)
    expect(r.tick - at).toBe(60 * RUN_CLOCK.ticksASecond - 20)
  })

  it('takes the night\'s dead from the herds of the range they lived on, and none from a pen', () => {
    const base = ready(), rich = { ...base, cashM: 900, areas: base.areas.map((x) => ({ ...x, site: { ...x.site, broken: [] } })) }
    let isle: Isle | null = null
    for (let from = 0; from + 95 < 600 && !isle; from++) {
      const fenced = tryAct(rich, { do: 'range', area: 'landing', range: null, from, to: from + 95 })
      if (fenced.ok) isle = fenced.isle
    }
    const range = areaOf(isle!, 'landing')!.ranges.at(-1)!.id
    for (const kind of ['gallimimus', 'velociraptor'] as const) { const out = tryAct(isle!, { do: 'lot', area: 'landing', range, kind }); if (out.ok) isle = out.isle }
    const r = startIsle({ ...isle!, big: { on: isle!.day, came: null } })
    const pack = areaOf(r.isle, 'landing')!.ranges.at(-1)!.pack!.n, pens = areaOf(r.isle, 'landing')!.site.pens.length
    expect(enterIsle(r, { tick: r.tick, kind: 'big' })).toBe(true)
    enterIsle(r, { tick: r.tick, kind: 'morning', report: { ending: 'escape', broken: [], fallen: [], dead: [{ home: range, count: 2 }, { home: areaOf(r.isle, 'landing')!.site.pens[0]!.id, count: 3 }] } })
    expect(areaOf(r.isle, 'landing')!.ranges.at(-1)!.pack!.n).toBe(pack - 2)
    expect(areaOf(r.isle, 'landing')!.site.pens.length).toBe(pens)
  })

  it('begins as an escape does, over the area the command center is in; the morning after goes on with the next month', () => {
    const isle = { ...ready(), outs: 1, big: { on: played.isle.day + 1, came: null }, areas: played.isle.areas.map((a) => ({ ...a, site: { ...a.site, broken: [] } })) }
    const r = startIsle(isle)
    let came = false
    while (!came && r.tick < (isle.day + 1) * MONTH_TICKS) { tickIsle(r); came = bigNow(r) }
    expect(came).toBe(true)
    // Its screen is worked out some seconds ahead, and no sooner.
    expect([15, 1].map((s) => bigNear({ ...r, tick: r.tick - 10 * RUN_CLOCK.ticksASecond }, s))).toEqual([true, false])
    // Not just after a small one, and not before he has met one here.
    for (const more of [{ lastOver: r.tick - 50 }, { outs: 0 }]) expect(bigNow({ ...r, isle: { ...r.isle, ...more } })).toBe(false)
    expect(enterIsle(r, { tick: r.tick, kind: 'big' })).toBe(true)
    expect(chairIn(r.isle)).toBe('landing' satisfies HeartId)
    expect(r.cut).toBe(true)
    // A press brings the screen at once, as at a small one; without one it comes once the light is gone.
    expect([screenComes(r, true), screenComes(r, false)]).toEqual([true, false])
    // It comes by daylight, which goes while people run.
    const light: number[] = [lightOn(r)]
    while (isleRuns(r)) { tickIsle(r); light.push(lightOn(r)) }
    expect(light.length / RUN_CLOCK.ticksASecond).toBeLessThan(10)
    expect(light).toEqual([...light].sort((a, b) => a - b))
    expect([light[0], light.at(-1)]).toEqual([...BIG_ONE.goes.hours])
    // The siren named one; the first pen of those that broke is another's.
    const named = r.escape!.case.pens[0]!, { pens } = areaOf(r.isle, 'landing')!.site, other = pens.find((p) => p.id !== named)!.id, guests = r.isle.guests
    expect(enterIsle(r, { tick: r.tick, kind: 'morning', report: { ending: 'escape', broken: [other, 99999], fallen: [{ name: 'Hoops', building: -1 }] } })).toBe(true)
    expect(areaOf(r.isle, 'landing')!.site.broken).toEqual([other])
    // day-3, D166: "They talk about Juniper and the hurt", when it was Basil who got out.
    expect(r.isle.talk).toMatchObject({ pen: named, name: pens.find((p) => p.id === named)!.name })
    expect(r.isle.guests).toBeLessThan(guests / 2)
    tickIsle(r)
    expect(r.isle.day).toBe(isle.day + 1)
    expect(isleRuns(r)).toBe(true)
    // It comes once.
    const d = r.isle.day
    until(r, (d + 6) * MONTH_TICKS)
    expect(bigNow(r)).toBe(false)
  })

  it('is put off, with nothing lost, where no night can be laid; and comes the month after', () => {
    const isle = { ...ready(), outs: 1, big: { on: played.isle.day + 1, came: null }, areas: played.isle.areas.map((a) => ({ ...a, site: { ...a.site, broken: [] } })) }, r = startIsle(isle)
    until(r, r.tick + MONTH_TICKS / 2)
    const before = r.isle
    enterIsle(r, { tick: r.tick, kind: 'big' })
    bigPutOff(r)
    expect({ ...r.isle, big: null }).toEqual({ ...before, big: null })
    expect(isleRuns(r)).toBe(true)
    let came = false
    const seen: number[] = []
    while (!came && r.isle.day < isle.day + 8) { tickIsle(r); if (r.escape) { r.escape = null; continue } came = bigNow(r); if (came) seen.push(r.isle.day - isle.day) }
    expect(seen[0]).toBe(1)
  })
})

describe('the letters', () => {
  it('leave an island of three areas its hour: each has more days than the last', () => {
    expect(LETTERS.map((l) => l.days)).toEqual([...LETTERS.map((l) => l.days)].sort((a, b) => a - b))
  })
  it('come over with a crate: a name, a coat, and that it was the zoo\'s, wherever it stands', () => {
    const r = landed()
    const pen = areaOf(r.isle, 'landing')!.site.pens[0]!
    expect(pen).toMatchObject({ name: 'Marigold', coat: 'ochre', zoo: true })
    rich(r)
    const id = buys(r, 'stables')
    does(r, { do: 'crate', area: 'landing', pen: pen.id })
    const c = r.isle.crates.find((q) => q.name === 'Marigold')!
    let ok = false
    for (let corner = 0; corner < N && !ok; corner++) ok = actOn(r, { do: 'uncrate', area: id, crate: c.key, corner, turn: 'south' }).ok
    expect(areaOf(r.isle, id)!.site.pens.find((p) => p.name === 'Marigold')).toMatchObject({ coat: 'ochre', zoo: true })
  })
})
