/** R337: a zoo and an island written down as they stand and read back are the same to the tick, and what no longer fits today's rules is stood again, given back or crated. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle } from '../areas/acts.ts'
import { crossingsOn } from '../areas/crossings.ts'
import { dueOut } from '../areas/escapes.ts'
import { playOn } from '../areas/play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../areas/run.ts'
import { PIECE_ID, pieceCells } from '../areas/site.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { HEART, type HeartSpec } from '../data/areas.ts'
import { ANIMAL_NAMES, FB_SPECIES } from '../data/frontBack.ts'
import { squareAt } from '../data/squares.ts'
import { act, defaultName, namedFrom } from '../frontback/actions.ts'
import { KIND, N, TURNS, cellOf, isLane, penEnds, sideOf, squareCells, type FbPark } from '../frontback/park.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { playRunning } from '../running/play.ts'
import { cashOf, type Run } from '../running/state.ts'
import { enter, replay, runs, tickRun, type Entry } from '../running/step.ts'
import { firstWith } from '../testing/isleWith.ts'
import { encodeIsle, openIsle } from './isleKeep.ts'
import { fitted } from './keep.ts'
import { ZOO_NAMES_BEFORE } from './oldNames.ts'
import { keepZoo, openZoo, openZooLog, type ZooKept } from './zooKeep.ts'

const zoo = playRunning(5, 'careful', { leaves: true })
const upTo = (n: number, past = 0): { run: Run; entries: Entry[] } => {
  const entries = zoo.entries.slice(0, n), run = replay({ seed: 5, endsAt: 3, entries, tick: entries.at(-1)!.tick })
  for (let i = 0; i < past && runs(run); i++) tickRun(run)
  return { run, entries }
}
const file = (run: Run, entries: readonly Entry[] | null = []): ZooKept => JSON.parse(JSON.stringify(keepZoo({ run, entries }))) as ZooKept
const text = (run: Run): string => JSON.stringify(file(run))
/** Where two of them first part, for a message a person can read; null where they do not. */
const parts = (a: string, b: string): string | null => {
  const at = (x: unknown, y: unknown, path: string): string | null => {
    if (x === y) return null
    if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null) return `${path}: ${JSON.stringify(x)} and ${JSON.stringify(y)}`.slice(0, 300)
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const d = at((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k], `${path}.${k}`); if (d) return d }
    return null
  }
  return at(JSON.parse(a), JSON.parse(b), '')
}
/** The file as a version with other rules would have written it. */
const older = (kept: ZooKept, change: (run: Record<string, any>) => void = () => {}): ZooKept => { change(kept.run as Record<string, any>); return { ...kept, rules: 'other rules' } } // eslint-disable-line @typescript-eslint/no-explicit-any

describe('a zoo written down and read back', () => {
  const places = [[8, 300], [20, 0], [Math.floor(zoo.entries.length * 0.6), 437], [zoo.entries.length - 6, 90], [zoo.entries.length, 0]] as const
  it.each(places)('after %i things done and %i ticks more is the same, and stays it for two days', (n, past) => {
    const { run, entries } = upTo(n, past)
    const back = openZoo(file(run, entries))!
    expect(back.gone).toEqual([])
    expect(back.entries).toEqual(entries)
    expect(parts(text(back.run), text(run))).toBeNull()
    for (let i = 0; i < 2 * DAY_TICKS; i++) { tickRun(run); tickRun(back.run) }
    expect(parts(text(back.run), text(run))).toBeNull()
  })

  // A newcomer's zoo of 2027-01-02: the keepers' first paths leave out a pen they cannot reach, and opening the zoo laid 13 squares to it all the same.
  it('has no staff path more than it was left with, where the first ones go to a pen and not to another', () => {
    const run = firstWith(4, (seed) => {
      const { run } = playRunning(seed, 'optimiser', { days: 1, post: 'waits' })
      while (!hasKeepers(run.park)) tickRun(run)
      const led = run.park.pens.map((p) => p.tunnel === true || isLane(run.park.kind[penEnds(p).back]!))
      return led.includes(false) && led.includes(true) ? run : null
    }, 24, 'a pen with a staff path beside one that has none')
    for (const kept of [file(run), older(file(run))]) expect(parts(text(openZoo(kept)!.run), text(run))).toBeNull()
  })

  it('goes on under other rules from where it stood, with its log at an end', () => {
    const { run, entries } = upTo(30, 200), back = openZoo(older(file(run, entries)))!
    expect(back.entries).toBeNull()
    expect(back.gone).toEqual([])
    expect(parts(text(back.run), text(run))).toBeNull()
  })

  it('in the middle of an escape has the same animals out', () => {
    const at = zoo.entries.findIndex((e) => e.kind === 'out'), { run } = upTo(at + 1), orders = [{ tick: 5, order: { kind: 'send' as const, unit: 0, aim: { beast: 0 } } }]
    const back = openZoo(older(JSON.parse(JSON.stringify(keepZoo({ run, fight: { orders, tick: 40 }, entries: null }))) as ZooKept))!
    expect(back.run.escape).toEqual(run.escape)
    expect(back.fight).toEqual({ orders, tick: 40 })
  })

  it('drops what today has not, and fills what it lacked where a shape says with what', () => {
    const { run } = upTo(20)
    const back = openZoo(older(file(run), (r) => { r.weather = 'fog'; r.park.pens[0].hat = 'bowler'; delete r.park.decor; delete r.talk; r.parties[0].thought = 'a thought nobody has any more' }))!
    expect(back.gone).toEqual([])
    expect(back.run.park.decor).toBeUndefined()
    expect(back.run.parties[0]!.thought).toBeNull()
    expect(back.run).not.toHaveProperty('weather')
    expect(back.run.park.pens[0]).not.toHaveProperty('hat')
  })

  it('an animal of a kind there is no more is given back at what it was worth, and its ground is free', () => {
    const { run } = upTo(30), pen = run.park.pens[1]!
    const back = openZoo(older(file(run), (r) => { r.park.pens[1].species = 'megalosaurus' }))!
    expect(back.gone).toEqual([{ what: 'animal', name: pen.name, backM: FB_SPECIES[pen.species].priceM }])
    expect(cashOf(back.run)).toBeCloseTo(cashOf(run) + FB_SPECIES[pen.species].priceM, 6)
    expect(squareCells(pen.corner, sideOf(pen))!.some((c) => back.run.park.kind[c] === KIND.pen)).toBe(false)
    expect(back.run.park.pens.length).toBe(run.park.pens.length - 1)
  })

  it('a file cut short or from somewhere else is refused, and throws nothing', () => {
    const { run } = upTo(8)
    expect(openZoo(older(file(run), (r) => { delete r.park.kind }))).toBeNull()
    expect(openZoo({ kept: 1, rules: '', run: null })).toBeNull()
    expect(openZoo(older(file(run), (r) => { r.park.cashM = 'much' }))).toBeNull()
  })

  it('a log alone is played again where today\'s rules take all of it, by the names its animals had then, and refused where they do not', () => {
    const { entries } = upTo(20), { run } = namedFrom(ZOO_NAMES_BEFORE, () => upTo(20)), log = { seed: 5, endsAt: 3, entries, tick: run.tick }
    expect(run.park.pens.map((p) => p.name)).toContain('Bramble')
    expect(parts(text(openZooLog(log, 'other rules')!.run), text(run))).toBeNull()
    // And whoever comes after that has a name of today's.
    expect(ANIMAL_NAMES).toContain(defaultName(run.park))
    const at = entries.findIndex((e) => e.kind === 'act' && e.action.type === 'pen')
    expect(openZooLog({ ...log, entries: [...entries.slice(0, at + 1), entries[at]!, ...entries.slice(at + 1)] }, 'other rules')).toBeNull()
  })
})

describe('a park whose things have other sizes now', () => {
  const { park } = upTo(40).run
  const pen = park.pens.find((p) => sideOf(p) > 3)!
  /** The park as it would have been written with this pen a square smaller, or larger, than today's. */
  const sized = (by: 1 | -1): FbPark => {
    const owner = park.owner.slice(), kind = park.kind.slice(), side = sideOf(pen)
    for (const c of squareCells(pen.corner, side)!) { owner[c] = -1; kind[c] = KIND.free }
    for (const c of squareCells(pen.corner, side + by) ?? []) if (kind[c] === KIND.free) { owner[c] = pen.id; kind[c] = KIND.pen }
    return { ...park, owner, kind }
  }
  it('one that stands as it should comes back as it went in', () => {
    expect(fitted(park).park).toBe(park)
    expect(fitted(park).stirred).toBe(false)
  })
  it('a pen that takes more ground now is stood again on it', () => {
    const { park: now, pens, stirred } = fitted(sized(-1))
    expect(stirred).toBe(true)
    expect(pens).toEqual([])
    expect(squareCells(pen.corner, sideOf(pen))!.every((c) => now.owner[c] === pen.id)).toBe(true)
    expect(now.pens.find((p) => p.id === pen.id)).toMatchObject({ name: pen.name, species: pen.species })
    expect(now.pathParent[penEnds(pen).front]).not.toBe(-2)
    expect(now.cashM).toBe(park.cashM)
  })
  it('one that has no room for it is taken up, and its ways with it', () => {
    const tight = sized(-1), way = squareCells(pen.corner, sideOf(pen))!.find((c) => tight.kind[c] === KIND.free)!
    const blocked = act({ ...tight, cashM: 1e9 }, { type: 'rename', id: pen.id, name: 'Nobody' })
    if (!blocked.ok) throw new Error(blocked.refusal.code)
    const kind = blocked.park.kind.slice(), owner = blocked.park.owner.slice(), other = park.pens.find((p) => p !== pen)!
    kind[way] = KIND.pen
    owner[way] = other.id
    const { pens, park: now } = fitted({ ...blocked.park, kind, owner })
    expect([...pens.map((p) => p.id), ...now.pens.map((p) => p.id)].sort()).toEqual(park.pens.map((p) => p.id).sort())
    for (const p of now.pens) expect(squareCells(p.corner, sideOf(p))!.every((c) => now.owner[c] === p.id)).toBe(true)
  })
})

describe('an island written down and read back', () => {
  /**
   * With two zones that touch neither the landing nor each other. Where zones share an arch, guests on their way over are no part of a save and go home from where they stand (areas/crossOver.ts), so such an island
   * is the same as it is opened, and from then on not to the last guest (tried on island 5, 2026-12-28: they part after 10 to 23 ticks, by some cents).
   */
  const isle = ((): Isle => {
    let now: Isle = { ...landIsle(5, landingZoo(5)), cashM: 200 }
    for (const [use, squares] of [['stables', [[4, 1], [5, 1], [6, 1]]], ['zoo', [[5, 6], [6, 6]]]] as const) {
      const out = areaAct(now, { do: 'zone', use, squares: squares.map(([x, y]) => squareAt(x, y)) })
      if (!out.ok) throw new Error(JSON.stringify(out.refusal))
      now = out.isle
    }
    return playOn(startIsle(now), 'zookeeper', 9).isle
  })()
  const on = (r: IsleRun, ticks: number): IsleRun => { for (let i = 0; i < ticks && isleRuns(r); i++) tickIsle(r); return r }
  const again = (r: IsleRun, change: (f: Record<string, any>) => void = () => {}): string => { const f = JSON.parse(encodeIsle({ run: r }, 3)); change(f); return JSON.stringify(f) } // eslint-disable-line @typescript-eslint/no-explicit-any
  it.each([0, 95, 400, 900, 1040])('%i ticks into a day is the same, and stays it for two days', (ticks) => {
    const r = on(startIsle(isle), DAY_TICKS + ticks), back = openIsle(encodeIsle({ run: r }, 3))!
    expect(back.gone).toEqual([])
    expect(back.savedAt).toBe(3)
    expect(parts(encodeIsle(back, 0), encodeIsle({ run: r }, 0))).toBeNull()
    on(r, 2 * DAY_TICKS)
    on(back.run, 2 * DAY_TICKS)
    expect(parts(encodeIsle(back, 0), encodeIsle({ run: r }, 0))).toBeNull()
  })
  // The square before its door is a root of its own, and every root had been taken for one of the house that came with the landing: whoever had such a yard had his landing stood again at each opening (2026-12-29).
  it('with a yard joined from below is stood as it stands', () => {
    const bare: Isle = { ...landIsle(5, landingZoo(5)), cashM: 200 }, site = (x: Isle) => x.areas[0]!.site
    const stood = Array.from({ length: N }, (_, corner) => corner).reduce<Isle | null>((found, corner) => { if (found) return found; const out = areaAct(bare, { do: 'site', area: 'landing', action: { type: 'building', kind: 'yard', corner, turn: 'south', way: 'tunnel' } }); return out.ok ? out.isle : null }, null)!
    expect(site(stood).buildings.at(-1)!.tunnel).toBe(true)
    const r = startIsle(stood)
    expect(parts(encodeIsle(openIsle(encodeIsle({ run: r }, 3))!, 0), encodeIsle({ run: r }, 0))).toBeNull()
  })
  it('in the middle of an escape has it still, and its end is the same', () => {
    const r = on(startIsle(isle), DAY_TICKS)
    let out: ReturnType<typeof dueOut> = null
    while (!out) { tickIsle(r); out = dueOut(r) }
    enterIsle(r, { tick: r.tick, kind: 'out', ...out })
    on(r, 500)
    const back = openIsle(again(r, (f) => { f.stamp = 'other rules' }))!
    expect(back.run.escape).toEqual(r.escape)
    const result = { pen: out.case.pens[0]!, billM: 1, rounds: 'stun' as const, team: -1, killed: 0, kind: out.case.kind, rain: false, seconds: 60, menHurt: 0, animals: out.case.pens.map((pen) => ({ pen, name: 'it', fate: 'home' as const, hurt: false })) }
    for (const x of [r, back.run]) { expect(enterIsle(x, { tick: x.tick, kind: 'result', result })).toBe(true); on(x, DAY_TICKS) }
    expect(parts(encodeIsle(back, 0), encodeIsle({ run: r }, 0))).toBeNull()
  })
  it('an animal whose pen has no ground any more is in a crate, with all it was', () => {
    const r = on(startIsle(isle), 300), area = r.isle.areas[0]!, pen = area.site.pens.find((p) => sideOf(p) > 3)!
    const back = openIsle(again(r, (f) => {
      f.stamp = 'other rules'
      // The corner it was built on under some other rule: against the site's edge, where today's pen does not go.
      f.run.isle.areas[0].site.pens.find((p: { id: number }) => p.id === pen.id).corner = 29
    }))!
    expect(back.gone).toEqual([{ what: 'animal', name: pen.name, backM: 0, crated: true }])
    expect(back.run.isle.crates.at(-1)).toMatchObject({ name: pen.name, species: pen.species, genes: pen.genes, who: pen.who })
    expect(areaOf(back.run.isle, area.id)!.site.pens.some((p) => p.id === pen.id)).toBe(false)
    expect(isleRuns(on(back.run, DAY_TICKS))).toBe(true)
  })
  // Of the zones the landing alone is kept without the plan of its house: one he bought has it with it (Area.heart) and stands as it stood.
  it('a landing whose hotel stands otherwise now is stood where it belongs, what was there makes room, and every zone it was joined to is joined still', () => {
    const plans = HEART as { landing: HeartSpec }, today = plans.landing, hotel = today.pieces.findIndex((p) => p.what === 'hotel'), id = PIECE_ID + hotel, at = pieceCells(today.pieces[hotel]!)
    // Played under a version that had it seven squares farther east, its walk with it: he set a pen on its place of today, and then a year of the scripted player's went over it.
    const farther = today.pieces.map((p, i) => (i === hotel ? { ...p, x: p.x + 7 } : p)), walk = [...Array.from({ length: 8 }, (_, i) => [7 + i, 3] as const), [14, 4], [14, 5], [14, 6]] as const
    plans.landing = { ...today, pieces: farther, paths: [[[5, 2], [5, 3], [6, 3], ...walk]] }
    let old: Isle, pen: FbPark['pens'][number]
    try {
      const first = { ...landIsle(5, landingZoo(5)), cashM: 400 }, set = at.flatMap((corner) => TURNS.map((turn) => areaAct(first, { do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }))).find((out) => out.ok)
      if (!set?.ok) throw new Error('no pen stands there')
      pen = areaOf(set.isle, 'landing')!.site.pens.at(-1)!
      old = playOn(startIsle(set.isle), 'sensible', 12).isle
    } finally { plans.landing = today }
    const kept = areaOf(old, 'landing')!.site, gone = pieceCells(farther[hotel]!)
    expect([kept.owner[gone[0]!], kept.owner[pen.corner]]).toEqual([id, pen.id])
    const back = openIsle(encodeIsle({ run: startIsle(old) }, 0))!, now = areaOf(back.run.isle, 'landing')!.site
    expect(back.gone).toEqual([{ what: 'animal', name: pen.name, backM: 0, crated: true }])
    expect(at.every((c) => now.owner[c] === id && now.kind[c] === KIND.building)).toBe(true)
    expect(gone.some((c) => now.owner[c] === id)).toBe(false)
    // Its last squares led to its door and nowhere else.
    for (const [x, y] of [[14, 5], [14, 6]] as const) expect(now.pathParent[cellOf(x, y)]).not.toBe(-1)
    // The zones he bought have their plan with them: nothing of theirs has moved.
    for (const a of old.areas.filter((x) => x.id !== 'landing')) expect(areaOf(back.run.isle, a.id)!.site.owner).toEqual(a.site.owner)
    const joins = (i: Isle): readonly string[] => [...new Set(crossingsOn(i).map((c) => `${c.a.id} ${c.b.id}`))].sort()
    expect(joins(old).filter((x) => x.includes('landing')).length).toBeGreaterThan(1)
    expect(joins(back.run.isle)).toEqual(joins(old))
    for (const p of now.pens) expect([now.pathParent[penEnds(p).front] !== -2, squareCells(p.corner, sideOf(p))!.every((c) => now.owner[c] === p.id)]).toEqual([true, true])
    // What it was read into is what today's version writes: opened again nothing moves.
    expect(openIsle(encodeIsle(back, 0))!.gone).toEqual([])
    on(back.run, DAY_TICKS)
  })
})
