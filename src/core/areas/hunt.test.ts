/** The four after a hunt (R412). far-8 thanked them for one, and "not a line about the hunt from any of them": who did what is the result's own, put to their names, and the report has it. */
import { describe, expect, it } from 'vitest'
import { commander } from '../control/commanders.ts'
import { playEscape, type Commander } from '../control/escape.ts'
import { resultOf, type EscapeResult, type Went } from '../control/result.ts'
import type { Case } from '../control/state.ts'
import { CREW } from '../data/areas.ts'
import { TURNS, W, cheb, penEnds } from '../frontback/park.ts'
import { TODAY } from '../keep/shape.ts'
import { isleShape } from '../keep/isleShape.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { isleWith } from '../testing/isleWith.ts'
import { worksHere } from '../view/crewWords.ts'
import { BACK_HOME } from '../view/runWords.ts'
import { areaAct } from './acts.ts'
import { huntToday, menAt, menOut, whereIs, withCrew } from './crew.ts'
import { broughtBy } from './hunt.ts'
import { fieldOf } from './night.ts'
import { nextOut } from './escapes.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from './run.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'

const FOUR = ['Reyes', 'Dana', 'Marsh', 'Abara']
/** An island some days after its night, with a station by the landing's hall. */
const stationed = ((): Isle => {
  // One whose next to get out lives on the landing, by the station, where one that hunts lives too.
  const isle = { ...isleWith((i) => nextOut(i, i.day * MONTH_TICKS)?.area === 'landing' && areaOf(i, 'landing')!.site.pens.some((p) => p.species === 'dilophosaurus' || p.species === 'velociraptor'), 8, 3), cashM: LENT_M }
  // As near as it stands to that one's gate: the command center's truck goes as well, and is there first from anywhere farther off.
  const gate = penEnds(areaOf(isle, 'landing')!.site.pens.find((p) => p.species === 'dilophosaurus' || p.species === 'velociraptor')!).back
  for (const corner of [...Array(20 * W).keys()].sort((a, b) => cheb(a, gate) - cheb(b, gate))) for (const turn of TURNS) { const out = areaAct(isle, { do: 'site', area: 'landing', action: { type: 'building', kind: 'station', corner, turn } }); if (out.ok) return withCrew(out.isle, { men: FOUR, lost: [{ name: 'Okafor', how: 'fell' }] }) }
  throw new Error('no ground for a station')
})()
const STATION = areaOf(stationed, 'landing')!.site.buildings.find((b) => b.kind === 'station')!.id
/** The next escape of it, played by somebody at the desk; four tenths of the month are gone. */
function hunted(desk: Commander, isle: Isle = stationed, seed = SEED): { readonly r: IsleRun; readonly result: EscapeResult } {
  const r = startIsle(isle)
  for (let i = 0; i < months(0.4); i++) tickIsle(r)
  const { site } = areaOf(r.isle, 'landing')!, out: Case = { kind: 'hunter', pens: [site.pens.find((p) => p.species === 'dilophosaurus' || p.species === 'velociraptor')!.id], rain: false, seed, road: 0 }
  enterIsle(r, { tick: r.tick, kind: 'out', area: 'landing', case: out })
  while (isleRuns(r)) tickIsle(r)
  const result = resultOf(playEscape(fieldOf(areaOf(r.isle, 'landing')!), out, desk))
  expect(enterIsle(r, { tick: r.tick, kind: 'result', result })).toBe(true)
  return { r, result }
}
/** A break in which the station's darts take it: in some it goes home by itself, everybody indoors, and in some the command center's guards are there first. */
const SEED = Array.from({ length: 30 }, (_, i) => i + 1).find((seed) => { const { result } = hunted(commander('first-timer', { arms: 'stun' }), stationed, seed); return result.animals[0]!.fate === 'carried' && result.went!.some((w) => w.building === STATION && w.took.length > 0) })!

describe('who brought it home', () => {
  it('is said by name where the four work at the station that went, and nobody else is named', () => {
    const { r, result } = hunted(commander('first-timer', { arms: 'stun' })), hunt = huntToday(r.isle)!, went = result.went!.find((w) => w.building === STATION)!
    expect(menAt(r.isle, 'landing', STATION)).toEqual(FOUR)
    expect(went.building).toBe(STATION)
    expect([...hunt.trucks.find((t) => t.kind === 'team')!.men].sort()).toEqual([...FOUR].sort())
    const by = broughtBy(hunt), text = BACK_HOME(result, by), handled = result.animals.filter((a) => went.took.includes(a.pen) || went.brought.includes(a.pen))
    expect(by.flatMap((b) => b.animals)).toEqual(handled.filter((a) => a.fate === 'carried' || a.fate === 'home').map((a) => a.name))
    expect(handled.length).toBeGreaterThan(0)
    expect(text).toMatch(/^(\w+, \w+, \w+ and \w+) (brought|stunned) /)
    // Without the men of the night the same escape names nobody.
    const { crew: _, ...before } = stationed, plain = hunted(commander('first-timer', { arms: 'stun' }), before)
    expect(huntToday(plain.r.isle)).toBeNull()
    expect(FOUR.some((n) => BACK_HOME(plain.result).includes(n))).toBe(false)
  }, 60_000)
  it('is nobody of them where the station was not sent', () => {
    const { r, result } = hunted(commander('idle'))
    expect(result.went).toEqual([])
    expect(huntToday(r.isle)!.trucks).toEqual([])
    expect(broughtBy(huntToday(r.isle))).toEqual([])
    expect(menOut(r.isle, r.tick)).toEqual([])
  }, 60_000)
})

describe('where they are after it', () => {
  it('is out with the truck, then before their door for the rest of the month, all of them', () => {
    const { r } = hunted(commander('first-timer', { arms: 'stun' })), at = (tick: number) => FOUR.map((_, i) => whereIs(r.isle, i, tick)?.kind ?? 'out'), hunt = huntToday(r.isle)!
    expect(at(r.tick)).toEqual(['out', 'out', 'out', 'out'])
    expect(worksHere(FOUR, menOut(r.isle, r.tick))).toBe('Out with the truck.')
    expect(hunt.back - r.tick).toBe(CREW.hunt.near)
    for (let tick = hunt.back; tick < (r.isle.day + 1) * MONTH_TICKS; tick += 10) expect(at(tick)).toEqual(['post', 'post', 'post', 'post'])
    expect(worksHere(FOUR, menOut(r.isle, hunt.back))).toBe('Reyes, Dana, Marsh and Abara')
  }, 60_000)
  it('is hardly ever away from a door where one of them works alone, and he goes to the wreath late in the month', () => {
    const landing = areaOf(stationed, 'landing')!, fallen = { ...stationed, areas: stationed.areas.map((a) => (a === landing ? { ...a, site: { ...a.site, fallen: [{ name: 'Okafor', building: STATION }] } } : a)) }
    const alone = withCrew(fallen, { men: ['Dana'], lost: [{ name: 'Okafor', how: 'fell' }] }), kinds = (isle: Isle, from: number, to: number): string[] => { const out: string[] = []; for (let s = from; s < to; s += 0.02) out.push(...isle.crew!.men.map((_, i) => whereIs({ ...isle, day: isle.crew!.day + 1 }, i, Math.ceil(s * MONTH_TICKS))!.kind)); return out }
    expect(new Set(kinds(alone, 0, CREW.alone.from - 0.001))).toEqual(new Set(['post']))
    expect(new Set(kinds(alone, CREW.alone.from, CREW.alone.to - 0.001))).toEqual(new Set(['wreath']))
    expect(new Set(kinds(alone, CREW.alone.to, 1))).toEqual(new Set(['post']))
    // Of several one goes, and the others are there.
    for (let s = 0; s < 1; s += 0.02) expect(kinds(fallen, s, s + 0.01).filter((k) => k === 'post').length).toBeGreaterThanOrEqual(3)
  })
})

describe('what they tell of it', () => {
  const went = (more: Partial<Went>): Went => ({ kind: 'team', building: STATION, men: 4, down: 0, fired: 2, took: [], brought: [], ...more })
  /** The day after far-8's own hunt: the station, two darts, and the keepers' cart. */
  const told = (more: Partial<EscapeResult>, one: Partial<Went>, fate: 'carried' | 'dead' | 'home' = 'carried', others: readonly Went[] = []) => {
    const r = startIsle(stationed), out = nextOut(r.isle, r.tick)!, pen = out.case.pens[0]!
    enterIsle(r, { tick: r.tick, kind: 'out', area: out.area, case: { ...out.case, pens: [pen] } })
    while (isleRuns(r)) tickIsle(r)
    const it = areaOf(r.isle, 'landing')!.site.pens.find((p) => p.id === pen)!, own = went({ took: [pen], ...one })
    const result: EscapeResult = { pen, billM: 4.9, rounds: 'stun', team: STATION, killed: 0, kind: 'hunter', rain: false, seconds: 90, menHurt: 0, animals: [{ pen, name: it.name, fate, hurt: false }], went: [own, ...others], ...more }
    expect(enterIsle(r, { tick: r.tick, kind: 'result', result })).toBe(true)
    const hunt = huntToday(r.isle)!
    return { r, hunt, name: it.name, result }
  }
  const cart = (pen: number[]): Went => ({ kind: 'keepers', building: -5, men: 2, down: 0, fired: 0, took: [], brought: pen })
  const pen = nextOut(stationed, stationed.day * MONTH_TICKS)!.case.pens[0]!

  it('has their names in the report', () => {
    const { hunt, name, result } = told({}, {}, 'carried', [cart([pen])]), { men } = hunt.trucks[0]!
    expect(BACK_HOME(result, broughtBy(hunt))).toBe(`${men[0]}, ${men[1]}, ${men[2]} and ${men[3]} stunned ${name}, now back home.`)
  })
  it('goes over the last of them first, and never over the one at the wheel before the others', () => {
    const { hunt } = told({ menHurt: 1 }, { down: 1 }, 'carried', [cart([pen])])
    expect(hunt.trucks[0]!.hurt).toEqual([hunt.trucks[0]!.men[3]])
    // Of a truck with two hired men in it, one of those was hurt.
    const two = { ...stationed, crew: { ...stationed.crew!, men: stationed.crew!.men.slice(0, 2) } }, r = startIsle(two), out = nextOut(two, r.tick)!
    enterIsle(r, { tick: r.tick, kind: 'out', area: out.area, case: out.case })
    while (isleRuns(r)) tickIsle(r)
    enterIsle(r, { tick: r.tick, kind: 'result', result: { pen, billM: 1, rounds: 'stun', team: STATION, killed: 0, kind: 'hunter', rain: false, seconds: 9, menHurt: 1, animals: out.case.pens.map((p) => ({ pen: p, name: 'it', fate: 'carried' as const, hurt: false })), went: [went({ down: 1, brought: [pen] })] } })
    expect(huntToday(r.isle)!.trucks[0]!).toMatchObject({ men: expect.arrayContaining(['Reyes', 'Dana']), hurt: [] })
  })
  it('is over with the day', () => {
    const { r } = told({}, {}, 'carried', [cart([pen])])
    expect(huntToday({ ...r.isle, day: r.isle.day + 1 })).toBeNull()
  })
  it('is kept with the game', () => {
    const { r } = told({ killed: 2 }, {}, 'carried', [cart([pen])])
    expect(isleShape.read(JSON.parse(JSON.stringify(isleShape.write(r.isle))), TODAY).crew).toEqual(r.isle.crew)
  })
})
