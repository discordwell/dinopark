/** The four after a hunt (R412). far-8 thanked them for one, and "not a line about the hunt from any of them": who did what is the result's own, put to their names, and told once each. */
import { describe, expect, it } from 'vitest'
import { commander } from '../control/commanders.ts'
import { playEscape, type Commander } from '../control/escape.ts'
import { resultOf, type EscapeResult, type Went } from '../control/result.ts'
import type { Case } from '../control/state.ts'
import { CREW } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import { TURNS, W } from '../frontback/park.ts'
import { TODAY } from '../keep/shape.ts'
import { isleShape } from '../keep/isleShape.ts'
import { DAY_TICKS, tickAt } from '../running/clock.ts'
import { afterHunt, huntSays, worksHere } from '../view/crewWords.ts'
import { BACK_HOME } from '../view/runWords.ts'
import { areaAct } from './acts.ts'
import { huntToday, menAt, menOut, whereIs, withCrew } from './crew.ts'
import { broughtBy, toldHunt } from './hunt.ts'
import { fieldOf } from './night.ts'
import { nextOut } from './escapes.ts'
import { playIsle } from './play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from './run.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const FOUR = ['Reyes', 'Dana', 'Marsh', 'Abara']
/** An island some days after its night, with a station by the landing's hall. */
const stationed = ((): Isle => {
  const isle = { ...playIsle(3, landingZoo(3), 'sensible', 8).isle, cashM: LENT_M }
  for (let corner = 0; corner < 20 * W; corner++) for (const turn of TURNS) { const out = areaAct(isle, { do: 'site', area: 'landing', action: { type: 'building', kind: 'station', corner, turn } }); if (out.ok) return withCrew(out.isle, { men: FOUR, lost: [{ name: 'Okafor', how: 'fell' }] }) }
  throw new Error('no ground for a station')
})()
const STATION = areaOf(stationed, 'landing')!.site.buildings.find((b) => b.kind === 'station')!.id
/** The next escape of it, played by somebody at the desk; the clock stands at `hour`. */
function hunted(desk: Commander, isle: Isle = stationed, hour = 13, seed = SEED): { readonly r: IsleRun; readonly result: EscapeResult } {
  const r = startIsle(isle)
  for (let i = 0; i < tickAt(hour); i++) tickIsle(r)
  const { site } = areaOf(r.isle, 'landing')!, out: Case = { kind: 'hunter', pens: [site.pens.find((p) => p.species === 'dilophosaurus' || p.species === 'velociraptor')!.id], rain: false, seed, road: 0 }
  enterIsle(r, { tick: r.tick, kind: 'out', area: 'landing', case: out })
  while (isleRuns(r)) tickIsle(r)
  const result = resultOf(playEscape(fieldOf(areaOf(r.isle, 'landing')!), out, desk))
  expect(enterIsle(r, { tick: r.tick, kind: 'result', result })).toBe(true)
  return { r, result }
}
/** Whoever is nearest goes straight at it, the station among them, with darts to the end; the keepers fetch what sleeps by themselves. */
const stationOnly: Commander = (e) => commander('first-timer', { arms: 'stun' })(e)
/** A break in which the station's darts take it: in some it goes home by itself, everybody indoors. */
const SEED = Array.from({ length: 30 }, (_, i) => i + 1).find((seed) => { const { result } = hunted(commander('first-timer', { arms: 'stun' }), stationed, 13, seed); return result.animals[0]!.fate === 'carried' })!

describe('who brought it home', () => {
  it('is said by name where the four work at the station that went, and nobody else is named', () => {
    const { r, result } = hunted(commander('first-timer', { arms: 'stun' })), hunt = huntToday(r.isle)!, went = result.went!.find((w) => w.kind === 'team')!
    expect(menAt(r.isle, 'landing', STATION)).toEqual(FOUR)
    expect(went.building).toBe(STATION)
    expect([...hunt.trucks.find((t) => t.kind === 'team')!.men].sort()).toEqual([...FOUR].sort())
    const by = broughtBy(hunt), text = BACK_HOME(result, () => null, by), handled = result.animals.filter((a) => went.took.includes(a.pen) || went.brought.includes(a.pen))
    expect(by.flatMap((b) => b.animals)).toEqual(handled.filter((a) => a.fate === 'carried' || a.fate === 'home').map((a) => a.name))
    expect(handled.length).toBeGreaterThan(0)
    expect(text).toMatch(/^(\w+, \w+, \w+ and \w+) (brought|put) /)
    // Without the men of the night the same escape names nobody.
    const { crew: _, ...before } = stationed, plain = hunted(commander('first-timer', { arms: 'stun' }), before)
    expect(huntToday(plain.r.isle)).toBeNull()
    expect(FOUR.some((n) => BACK_HOME(plain.result, () => null).includes(n))).toBe(false)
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
  it('is out with the truck, then before their door till the next dawn, all of them, whatever the hour', () => {
    const { r } = hunted(commander('first-timer', { arms: 'stun' })), at = (tick: number) => FOUR.map((_, i) => whereIs(r.isle, i, tick)?.kind ?? 'out'), hunt = huntToday(r.isle)!
    expect(at(r.tick)).toEqual(['out', 'out', 'out', 'out'])
    expect(worksHere(FOUR, menOut(r.isle, r.tick))).toBe('Out with the truck.')
    expect(hunt.back - r.tick).toBe(CREW.hunt.near)
    for (let tick = hunt.back; tick < (r.isle.day + 1) * DAY_TICKS; tick += 10) expect(at(tick)).toEqual(['post', 'post', 'post', 'post'])
    expect(worksHere(FOUR, menOut(r.isle, hunt.back))).toBe('Reyes, Dana, Marsh and Abara work here.')
  }, 60_000)
  it('is never away from a door by day where one of them works alone, and he goes to the wreath as the lamps are lit', () => {
    const landing = areaOf(stationed, 'landing')!, fallen = { ...stationed, areas: stationed.areas.map((a) => (a === landing ? { ...a, site: { ...a.site, fallen: [{ name: 'Okafor', building: STATION }] } } : a)) }
    const alone = withCrew(fallen, { men: ['Dana'], lost: [{ name: 'Okafor', how: 'fell' }] }), kinds = (isle: Isle, from: number, to: number): string[] => { const out: string[] = []; for (let h = from; h < to; h += 0.25) out.push(...isle.crew!.men.map((_, i) => whereIs({ ...isle, day: isle.crew!.day + 1 }, i, tickAt(h))!.kind)); return out }
    expect(new Set(kinds(alone, 7, CREW.alone.from))).toEqual(new Set(['post']))
    expect(new Set(kinds(alone, CREW.alone.from, 21))).toEqual(new Set(['wreath']))
    // Of several one goes in the afternoon, and the others are there.
    for (let h = 7; h < 21; h += 0.25) expect(kinds(fallen, h, h + 0.25).filter((k) => k === 'post').length).toBeGreaterThanOrEqual(3)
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
    return { r, hunt, name: it.name, result, says: FOUR.map((n) => huntSays(hunt, n, FOUR)) }
  }
  const cart = (pen: number[]): Went => ({ kind: 'keepers', building: -5, men: 2, down: 0, fired: 0, took: [], brought: pen })
  const pen = nextOut(stationed, stationed.day * DAY_TICKS)!.case.pens[0]!

  it('has one at the wheel, one with the darts, and each something of his own', () => {
    const { hunt, says, name, result } = told({}, {}, 'carried', [cart([pen])]), { men } = hunt.trucks[0]!
    expect(new Set(says).size).toBe(4)
    expect(says[FOUR.indexOf(men[0]!)]).toMatch(/^I had the wheel\./)
    expect(says[FOUR.indexOf(men[3]!)]).toContain(`${men[0]} drove, and ${men[1]} had the darts.`)
    expect(BACK_HOME(result, () => null, broughtBy(hunt))).toBe(`${men[0]}, ${men[1]}, ${men[2]} and ${men[3]} put ${name} to sleep, and the keepers brought it home. Nobody was hurt. That cost $4.9M.`)
  })
  it('makes no light of it where people were hurt or it died, and nobody is a reproach to him', () => {
    const light = told({}, {}, 'carried', [cart([pen])]).says, grave = told({ killed: 2 }, {}, 'carried', [cart([pen])]).says, dead = told({ rounds: 'lethal' }, { fired: 1 }, 'dead').says
    expect(grave.some((s) => /until the doctor came/.test(s))).toBe(true)
    expect(grave.filter((s) => /snores|shaking|held on|held my breath/.test(s))).toEqual([])
    expect(dead.filter((s) => /snores|shaking|held on/.test(s))).toEqual([])
    for (const s of [...light, ...grave, ...dead]) expect(s).not.toMatch(/\byou\b|\byour\b|next time|should/i)
  })
  it('is told by the one it went over, too, and never by the one at the wheel before the others', () => {
    const { hunt, says } = told({ menHurt: 1 }, { down: 1 }, 'carried', [cart([pen])])
    expect(hunt.trucks[0]!.hurt).toEqual([hunt.trucks[0]!.men[3]])
    expect(says[FOUR.indexOf(hunt.trucks[0]!.hurt[0]!)]).toContain('went right over me')
    // Of a truck with two hired men in it, one of those was hurt.
    const two = { ...stationed, crew: { ...stationed.crew!, men: stationed.crew!.men.slice(0, 2) } }, r = startIsle(two), out = nextOut(two, r.tick)!
    enterIsle(r, { tick: r.tick, kind: 'out', area: out.area, case: out.case })
    while (isleRuns(r)) tickIsle(r)
    enterIsle(r, { tick: r.tick, kind: 'result', result: { pen, billM: 1, rounds: 'stun', team: STATION, killed: 0, kind: 'hunter', rain: false, seconds: 9, menHurt: 1, animals: out.case.pens.map((p) => ({ pen: p, name: 'it', fate: 'carried' as const, hurt: false })), went: [went({ down: 1, brought: [pen] })] } })
    expect(huntToday(r.isle)!.trucks[0]!).toMatchObject({ men: expect.arrayContaining(['Reyes', 'Dana']), hurt: [] })
  })
  it('is told once each, and the next day nobody speaks of it', () => {
    const { r } = told({}, {}, 'carried', [cart([pen])]), once = toldHunt(r.isle, 'Dana')!
    expect(huntToday(once)!.told).toEqual(['Dana'])
    expect(toldHunt(once, 'Dana')).toBeNull()
    expect(toldHunt(once, 'Okafor')).toBeNull()
    expect(enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'toldHunt', man: 'Reyes' } })).toBe(true)
    expect(enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'toldHunt', man: 'Reyes' } })).toBe(false)
    expect(huntToday({ ...once, day: once.day + 1 })).toBeNull()
    expect(new Set([0, 1, 2, 3].map(afterHunt)).size).toBe(4)
  })
  it('is kept with the game', () => {
    const { r } = told({ killed: 2 }, {}, 'carried', [cart([pen])])
    expect(isleShape.read(JSON.parse(JSON.stringify(isleShape.write(r.isle))), TODAY).crew).toEqual(r.isle.crew)
  })
  it('has a sentence for every one of them, however it went', () => {
    const base = told({}, {}).hunt, ends = ['home', 'carried', 'shot', 'dead', 'gone'] as const, all = new Set<string>()
    for (const fate of ends) for (const species of ['velociraptor', 'triceratops'] as const) for (const took of [[], [0]]) for (const brought of [[], [0]]) for (const fired of [0, 1, 2, 5]) for (const kind of ['team', 'keepers'] as const) for (const hurt of [0, 3]) {
      const men = kind === 'team' ? FOUR : FOUR.slice(0, 2), hunt = { ...base, hurt, animals: [{ name: 'Fig', species, fate, by: brought.length ? kind : took.length ? 'keepers' as const : null }], trucks: [{ ...base.trucks[0]!, kind, men, hurt: [], fired, took, brought }] }
      for (const n of ROSTER.slice(1, 5)) { const s = huntSays(hunt, n, FOUR); expect(s, `${kind} ${fate} ${species}`).toMatch(/^[A-Z].*[.]$/); expect(s).not.toContain('undefined'); all.add(s) }
    }
    expect(all.size).toBeGreaterThan(40)
  })
})
