/** The island on the zoo's clock (R272 to R274): its guests on their feet, its money, its escapes, the big one, and what a save plays again. */
import { describe, expect, it } from 'vitest'
import { BIG_ONE, HOLD, ISLE_DAY, ISLE_ESCAPE, LETTERS, WISHES, type HeartId } from '../data/areas.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { ANIMAL_NAMES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ORDER } from '../control/cases.ts'
import { commander } from '../control/commanders.ts'
import { playEscape, startEscape } from '../control/escape.ts'
import { resultOf } from '../control/result.ts'
import type { CaseKind } from '../control/state.ts'
import { KIND, N, TURNS, cellOf, type Turn } from '../frontback/park.ts'
import { DAY_TICKS, OPEN_TICKS, ofDay, tickAt } from '../running/clock.ts'
import { landIsle, tryAct, type AreaAct } from './acts.ts'
import { bigNow, builtIn, chairIn, ripe, waits } from './bigOne.ts'
import { dueOut, nextOut, roadTo } from './escapes.ts'
import { fieldOf } from './night.ts'
import { playIsle } from './play.ts'
import { readIsle, viewCells } from './reading.ts'
import { rideGates, rideOn } from './ride.ts'
import { actOn, enterIsle, isleRuns, replayIsle, startIsle, tickIsle, walkOf, type IsleEntry, type IsleRun } from './run.ts'
import { decodeIsle, encodeIsle } from './save.ts'
import { areaOf, type Isle, type ZooLeft } from './state.ts'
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
const until = (r: IsleRun, tick: number): void => { while (r.tick < tick && isleRuns(r)) tickIsle(r) }
const rich = (r: IsleRun): void => { r.isle = { ...r.isle, cashM: 900 } }

describe("the island's day", () => {
  it('has the length, the night and the speeds of the zoo\'s', () => {
    const r = landed()
    until(r, 2 * DAY_TICKS)
    expect(r.isle.day).toBe(2)
    expect(DAY_TICKS / RUN_CLOCK.ticksASecond).toBe(108)
  })

  it('brings guests by the planes and not between them, toward those who would come', () => {
    const r = landed()
    const [first, second] = ISLE_DAY.planes.map(tickAt) as [number, number]
    until(r, first - 1)
    expect(r.isle.guests).toBe(0)
    until(r, first)
    const now = r.isle.guests
    expect(now).toBeGreaterThan(0)
    until(r, second - 1)
    expect(r.isle.guests).toBe(now)
    until(r, 3 * DAY_TICKS - 1)
    expect(Math.abs(r.isle.guests - readIsle(r.isle).guests)).toBeLessThanOrEqual(2)
  })

  it('has everyone on the island out of bed for one thing a day, and in bed by the darkest hour', () => {
    const r = landed()
    until(r, 2 * DAY_TICKS + tickAt(17))
    const run = walkOf(r, 'landing')!
    expect(run.today.guests).toBeGreaterThan(0)
    expect(Math.abs(run.today.guests - r.isle.guests)).toBeLessThanOrEqual(3)
    until(r, 2 * DAY_TICKS + OPEN_TICKS + 60)
    expect(run.parties.length).toBe(0)
  })

  it('takes about what the hand promises for a day, as guests set out and arrive', () => {
    const r = landed()
    until(r, 3 * DAY_TICKS + OPEN_TICKS)
    const read = readIsle(r.isle)
    expect(r.inM).toBeGreaterThan(read.takesM * 0.8)
    expect(r.inM).toBeLessThan(read.takesM * 1.2)
    // Nothing comes in the night, and what the day costs is paid by dusk.
    const cash = r.isle.cashM
    until(r, 4 * DAY_TICKS - 1)
    expect(r.isle.cashM).toBe(cash)
    expect(r.outM).toBeGreaterThan(HOLD.leaseM)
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
    does(r, { do: 'buy', area: 'hatchery' })
    r.isle = { ...r.isle, wishes: { ...r.isle.wishes, landing: WISHES.landing.findIndex((w) => w.id === 'roomView') }, asks: {} }
    expect(wishNow(r.isle, 'landing')?.done).toBe(false)
    const acts = Array.from({ length: N }, (_, corner) => TURNS.map((turn): AreaAct => ({ do: 'resort', area: 'hatchery', corner, turn }))).flat()
    const site = (act: AreaAct) => { const t = tryAct(r.isle, act); return t.ok ? t.after.areas.find((a) => a.area.id === 'hatchery')! : null }
    const act = acts.find((a) => site(a)?.resorts[0]!.views.includes('stegosaurus'))!, before = site(act)!
    // With a pond before its door as well.
    const pond = viewCells(before.resorts[0]!.resort).find((c) => before.area.site.kind[c] === KIND.free)!
    r.isle = { ...r.isle, areas: r.isle.areas.map((a) => (a.id === 'hatchery' ? { ...a, site: { ...a.site, terrain: a.site.terrain.map((t, c) => (c === pond ? 'water' as const : t)) } } : a)) }
    const built = tryAct(r.isle, act)
    expect(built.ok && wishNow(built.isle, 'landing')).toMatchObject({ id: 'roomView', done: true })
  })

  it('is one thing a day from each heart, though a click may stand for more, and what stands already is paid for once it has been asked', () => {
    const r = landed()
    rich(r)
    does(r, { do: 'buy', area: 'stables' })
    r.isle = { ...r.isle, areas: r.isle.areas.map((a) => (a.id === 'stables' ? { ...a, site: { ...a.site, terrain: a.site.terrain.map((t, c) => (c === cellOf(16, 12) ? 'water' as const : t === 'water' ? 'open' as const : t)) } } : a)) }
    const area = areaOf(r.isle, 'stables')!, g = rideGates('stables')!
    const line = [cellOf(3, 16), cellOf(15, 15), cellOf(15, 11), g.home].reduce((l, to) => [...l, ...rideOn(area, l, to)!], [g.out])
    does(r, { do: 'ride', area: 'stables', line })
    // The loop is long enough and goes by water; only the first of the two is paid today.
    const met = (): string[] => r.events.flatMap((e) => (e.kind === 'wish' && e.heart === 'stables' ? [e.id] : []))
    expect(met()).toEqual(['loop'])
    expect(wishNow(r.isle, 'stables')).toBeNull()
    until(r, DAY_TICKS)
    expect(wishNow(r.isle, 'stables')?.id).toBe(WISHES.stables[1]!.id)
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
    const [newcomer] = areaOf(r.isle, 'landing')!.site.pens
    expect(ANIMAL_NAMES).not.toContain(newcomer!.name)
    expect(newcomer!.zoo).toBeUndefined()
    const given: string[] = []
    r.isle = { ...r.isle, crates: [] }
    for (let i = 0; i < 40; i++) {
      rich(r)
      does(r, { do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner: cellOf(14, 4), turn: 'west', fence: 'wire' } })
      const { id, name } = areaOf(r.isle, 'landing')!.site.pens.at(-1)!
      expect(given.slice(-20)).not.toContain(name)
      given.push(name)
      does(r, { do: 'site', area: 'landing', action: { type: 'sell', id } })
    }
    expect(given.slice(0, 20)).not.toContain(lost.name)
  })
})

describe('a save', () => {
  it('is the island at its last dawn and what was done since: the same island goes on from it, to the tick', () => {
    const r = landed()
    until(r, DAY_TICKS + 300)
    const entries: IsleEntry[] = []
    const act: AreaAct = { do: 'resort', area: 'landing', corner: cellOf(20, 12), turn: 'south' }
    rich(r)
    // Riches are no entry: they are put in the dawn as well.
    r.began = { ...r.began, cashM: r.began.cashM + (900 - replayIsle({ began: r.began, entries: [], tick: r.tick }).isle.cashM) }
    does(r, act)
    entries.push({ tick: r.tick, kind: 'act', act })
    until(r, DAY_TICKS + 700)
    const text = encodeIsle({ began: r.began, entries, tick: r.tick }, 5), back = decodeIsle(text)
    if (!back.ok) throw new Error(back.why)
    const again = replayIsle(back.log)
    expect(again.isle.cashM).toBeCloseTo(r.isle.cashM, 6)
    expect({ ...again.isle, cashM: 0 }).toEqual({ ...r.isle, cashM: 0 })
    expect(walkOf(again, 'landing')!.parties.map((p) => [p.id, p.at])).toEqual(walkOf(r, 'landing')!.parties.map((p) => [p.id, p.at]))
    until(r, 3 * DAY_TICKS)
    until(again, 3 * DAY_TICKS)
    expect(again.isle.cashM).toBeCloseTo(r.isle.cashM, 6)
  })
})

describe('a small escape on the island', () => {
  it('is harder the first time than the last in the zoo', () => {
    for (const met of [['first'], ['first', 'hunter'], ['first', 'hunter', 'runner']] as CaseKind[][]) {
      const r = landed(undefined, { ...ZOO, met })
      const c = nextOut(r.isle, r.tick)!
      expect(ORDER.indexOf(c.case.kind)).toBeGreaterThan(ORDER.indexOf(met.at(-1)!))
    }
  })

  // The needle's line said "Next to try the fence: Basil" while the draw was made anew at each hour, and another went.
  it('is the animal THREAT has named, whatever the hour', () => {
    const r = landed(), named = nextOut(r.isle, r.tick)!
    for (let t = r.tick; t < DAY_TICKS; t += 40) expect(nextOut({ ...r.isle }, t)).toEqual(named)
    let quiet = 0, at: ReturnType<typeof dueOut> = null
    while (!at && r.tick < 6 * DAY_TICKS) { tickIsle(r); quiet += 0.1; at = dueOut(r, quiet) }
    expect([at!.area, at!.case.pens]).toEqual([named.area, named.case.pens])
  })

  it('comes once enough of the player\'s own minutes are gone, stands every clock, and leaves its bill, its pen and its talk', () => {
    const r = landed()
    let quiet = 0, at: ReturnType<typeof dueOut> = null
    while (!at && r.tick < 6 * DAY_TICKS) { tickIsle(r); quiet += 0.1; at = dueOut(r, quiet) }
    expect(quiet).toBeGreaterThanOrEqual(ISLE_ESCAPE.firstSeconds)
    expect(enterIsle(r, { tick: r.tick, kind: 'out', ...at! })).toBe(true)
    until(r, r.tick + 500)
    expect(r.tick).toBe(r.escape!.tick + RUN_ESCAPE.beforeTicks)
    const cash = r.isle.cashM
    const result = resultOf(playEscape(fieldOf(areaOf(r.isle, 'landing')!), at!.case, commander('idle')))
    expect(enterIsle(r, { tick: r.tick, kind: 'result', result })).toBe(true)
    expect(r.isle.cashM).toBeCloseTo(cash - result.billM, 6)
    expect(r.isle.met.length).toBe(ZOO.met!.length + 1)
    if (result.hurt > 0) { expect(r.isle.talk!.share).toBeLessThan(0); expect(areaOf(r.isle, 'landing')!.site.broken.length).toBeGreaterThan(0) }
    expect(isleRuns(r)).toBe(true)
  })

  // Played by hand: the newcomer wore the lost one's family, its look and its lines, and the name of one in the nursery's yard.
  it('has somebody else in a lost one\'s pen: a name nobody wears, a look of its own, and no past here', () => {
    const r = landed()
    let quiet = 0, at: ReturnType<typeof dueOut> = null
    while (!at && r.tick < 6 * DAY_TICKS) { tickIsle(r); quiet += 0.1; at = dueOut(r, quiet) }
    enterIsle(r, { tick: r.tick, kind: 'out', ...at! })
    until(r, r.tick + 500)
    const pen = at!.case.pens[0]!, was = areaOf(r.isle, at!.area)!.site.pens.find((p) => p.id === pen)!, kin = r.isle.bred.kin.length
    const over = resultOf(playEscape(fieldOf(areaOf(r.isle, 'landing')!), at!.case, commander('idle')))
    expect(enterIsle(r, { tick: r.tick, kind: 'result', result: { ...over, animals: over.animals.map((a) => ({ ...a, fate: a.pen === pen ? 'gone' : 'home' })) } })).toBe(true)
    const now = areaOf(r.isle, at!.area)!.site.pens.find((p) => p.id === pen)!
    expect(r.isle.bred.kin.length).toBe(kin + 1)
    expect(r.isle.bred.kin.at(-1)).toMatchObject({ who: now.who, name: now.name, genes: now.genes, of: null })
    expect(now.who).not.toBe(was.who)
    expect(now.genes).not.toEqual(was.genes)
    expect(r.isle.areas.flatMap((a) => a.site.pens).filter((p) => p.name === now.name).length).toBe(1)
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
    does(r, { do: 'buy', area: 'stables' })
    expect(roadTo(r.isle, 'landing')).toBe(0)
    const away = roadTo(r.isle, 'stables')
    expect(away).toBeGreaterThanOrEqual(ISLE_ESCAPE.roadSeconds)
    const stables = (): ReturnType<typeof fieldOf> => fieldOf(areaOf(r.isle, 'stables')!)
    const pen = areaOf(r.isle, 'stables')!.site.pens[0]!
    const open = (road: number) => startEscape(stables(), { kind: 'runner', pens: [pen.id], rain: false, seed: 1, road })
    const team = open(away).units.find((u) => u.kind === 'team')!
    expect(team.grounded).toBe(true)
    expect(team.comesAt).toBeGreaterThan(0)
    let placed = false
    for (let x = 14; x < 28 && !placed; x++) for (let y = 8; y < 18 && !placed; y++) placed = actOn(r, { do: 'site', area: 'stables', action: { type: 'building', kind: 'station', corner: cellOf(x, y), turn: 'north' } }).ok
    expect(placed).toBe(true)
    expect(roadTo(r.isle, 'stables')).toBe(0)
    const own = open(0).units.find((u) => u.kind === 'team')!
    expect(own.grounded).toBe(false)
    expect(own.building).toBe(areaOf(r.isle, 'stables')!.site.buildings.find((b) => b.kind === 'station')!.id)
  })
})

describe('the big one', () => {
  const played = playIsle(2, { cashM: 100, crates: ZOO.crates, met: ['first'] }, 'sensible', 30, { night: true })

  it('never comes before the island is built, its letters answered and something hunts, and its day is known before it comes', () => {
    let seen = false
    const r = startIsle(landIsle(2, ZOO))
    // Nothing of an island that is not ripe settles it, however long.
    until(r, 6 * DAY_TICKS)
    expect(r.isle.big).toBeNull()
    for (const h of played.happened) if (h.kind === 'big') seen = true
    if (played.cutAt !== null && played.isle.big!.on < BIG_ONE.late) {
      expect(seen).toBe(true)
      expect(played.isle.areas.filter((a) => builtIn(a) >= BIG_ONE.built).length).toBeGreaterThanOrEqual(BIG_ONE.areas)
      expect(played.isle.letter.open).toBeGreaterThanOrEqual(BIG_ONE.letters)
      expect(played.isle.big!.came).toBeGreaterThanOrEqual(played.isle.big!.on)
      const h = ofDay(played.cutAt)
      expect(h).toBeGreaterThanOrEqual(tickAt(BIG_ONE.hour[0]))
      expect(h).toBeLessThanOrEqual(tickAt(BIG_ONE.hour[1]))
    }
  })

  it('comes in the end to whoever keeps to the landing, once it is built and something hunts there', () => {
    const r = landed()
    rich(r)
    does(r, { do: 'resort', area: 'landing', corner: cellOf(20, 12), turn: 'south' })
    const small = (day: number): Isle => ({ ...r.isle, day, areas: r.isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, species: p.species === 'gallimimus' ? 'velociraptor' as const : p.species })) } })) })
    expect(builtIn(areaOf(r.isle, 'landing')!)).toBeGreaterThanOrEqual(BIG_ONE.built)
    expect(ripe(small(BIG_ONE.late - 2))).toBe(false)
    expect(ripe(small(BIG_ONE.late - 1))).toBe(true)
  })

  /** An island as ripe as it needs to be, on a dawn. */
  const ready = (): Isle => ({ ...played.isle, big: null, letter: { ...played.isle.letter, open: Math.max(BIG_ONE.letters, played.isle.letter.open) } })

  it('waits longer the safer the island is', () => {
    const isle = ready()
    if (!ripe(isle)) return
    const guarded: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, buildings: [...a.site.buildings, ...[900, 901].map((id) => ({ id, kind: 'station' as const, corner: 0, turn: 'south' as const, armoury: false, weapons: 0 }))] } })) }
    expect(waits(guarded)).toBeGreaterThanOrEqual(waits(isle))
    expect(waits(isle)).toBeGreaterThanOrEqual(BIG_ONE.wait)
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

  it('begins as an escape does, over the area the command center is in; the morning after goes on from the next dawn', () => {
    const isle = { ...ready(), big: { on: played.isle.day + 1, came: null }, areas: played.isle.areas.map((a) => ({ ...a, site: { ...a.site, broken: [] } })) }
    const r = startIsle(isle)
    let came = false
    while (!came && r.tick < (isle.day + 1) * DAY_TICKS) { tickIsle(r); came = bigNow(r, 1000) }
    expect(came).toBe(true)
    expect(bigNow(r, 5)).toBe(false)
    expect(enterIsle(r, { tick: r.tick, kind: 'big' })).toBe(true)
    expect(chairIn(r.isle)).toBe('landing' satisfies HeartId)
    expect(r.cut).toBe(true)
    until(r, r.tick + 200)
    expect(isleRuns(r)).toBe(false)
    const pens = areaOf(r.isle, 'landing')!.site.pens.map((p) => p.id), guests = r.isle.guests
    expect(enterIsle(r, { tick: r.tick, kind: 'morning', report: { ending: 'escape', broken: [pens[0]!, 99999], fallen: [{ name: 'Hoops', building: -1 }] } })).toBe(true)
    expect(areaOf(r.isle, 'landing')!.site.broken).toEqual([pens[0]])
    expect(r.isle.guests).toBeLessThan(guests / 2)
    tickIsle(r)
    expect(r.isle.day).toBe(isle.day + 1)
    expect(isleRuns(r)).toBe(true)
    // It comes once.
    const d = r.isle.day
    until(r, (d + 6) * DAY_TICKS)
    expect(bigNow(r, 1000)).toBe(false)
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
    does(r, { do: 'buy', area: 'stables' })
    does(r, { do: 'crate', area: 'landing', pen: pen.id })
    const c = r.isle.crates.find((q) => q.name === 'Marigold')!
    let ok = false
    for (let x = 14; x < 26 && !ok; x++) for (let y = 8; y < 16 && !ok; y++) ok = actOn(r, { do: 'uncrate', area: 'stables', crate: c.key, corner: cellOf(x, y), turn: 'south' }).ok
    expect(areaOf(r.isle, 'stables')!.site.pens.find((p) => p.name === 'Marigold')).toMatchObject({ coat: 'ochre', zoo: true })
  })
})
