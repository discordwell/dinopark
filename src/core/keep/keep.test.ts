/** R337: a zoo and an island written down as they stand and read back are the same to the tick, and what no longer fits today's rules is stood again, given back or crated. */
import { describe, expect, it } from 'vitest'
import { dueOut } from '../areas/escapes.ts'
import { playIsle } from '../areas/play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../areas/run.ts'
import { PIECE_ID, pieceCells } from '../areas/site.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { HEART } from '../data/areas.ts'
import { ANIMAL_NAMES, FB_SPECIES } from '../data/frontBack.ts'
import { act, defaultName, namedFrom } from '../frontback/actions.ts'
import { KIND, N, penEnds, sideOf, squareCells, type FbPark } from '../frontback/park.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { playRunning } from '../running/play.ts'
import { cashOf, type Run } from '../running/state.ts'
import { enter, replay, runs, tickRun, type Entry } from '../running/step.ts'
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
  const isle = playIsle(5, landingZoo(5), 'sensible', 9).isle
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
  it('a heart that stands otherwise now is stood where it belongs, and what was there makes room', () => {
    const stables = areaOf(isle, 'stables')!, { site } = stables, treats = HEART.stables.pieces.findIndex((p) => p.what === 'treats'), id = PIECE_ID + treats, at = pieceCells(HEART.stables.pieces[treats]!)
    // As if the store had stood on open ground elsewhere, with a pen on its place of today and a path of the heart's one square longer.
    const free = Array.from({ length: N }, (_, c) => squareCells(c, 2)).find((q) => q?.every((c) => site.kind[c] === KIND.free && site.terrain[c] === 'open'))!, pen = site.pens[0]!
    const kind = site.kind.slice(), owner = site.owner.slice(), pathParent = site.pathParent.slice()
    for (const c of at) { kind[c] = KIND.pen; owner[c] = pen.id }
    for (const c of free) { kind[c] = KIND.building; owner[c] = id }
    // The last such square: over the first ones goes the walk to the zone beside it, which it is given as it is laid anew (areas/joins.ts).
    const extra = kind.findLastIndex((k, c) => k === KIND.free && site.terrain[c] === 'open')
    kind[extra] = KIND.path
    pathParent[extra] = -1
    const was = startIsle({ ...isle, areas: isle.areas.map((a) => (a === stables ? { ...stables, site: { ...site, kind, owner, pathParent } } : a)) })
    const back = openIsle(encodeIsle({ run: was }, 0))!, now = areaOf(back.run.isle, 'stables')!.site
    expect(back.gone).toEqual([{ what: 'animal', name: pen.name, backM: 0, crated: true }])
    expect(at.every((c) => now.owner[c] === id && now.kind[c] === KIND.building)).toBe(true)
    expect(free.every((c) => now.owner[c] === -1)).toBe(true)
    expect(now.kind[extra]).toBe(KIND.free)
    for (const p of now.pens) expect([now.pathParent[penEnds(p).front] !== -2, squareCells(p.corner, sideOf(p))!.every((c) => now.owner[c] === p.id)]).toEqual([true, true])
    // What it was read into is what today's version writes: opened again nothing moves.
    expect(openIsle(encodeIsle(back, 0))!.gone).toEqual([])
    on(back.run, DAY_TICKS)
  })
})
