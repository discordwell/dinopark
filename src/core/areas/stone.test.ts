/** The stone for the men a night has cost (R390): offered once, for nothing, and never lost once it is his. */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { ISLE_MONTH } from '../data/areas.ts'
import { isAt } from '../running/clock.ts'
import { act } from '../frontback/actions.ts'
import type { FbPiece } from '../frontback/park.ts'
import { SH, SW, refusedAt } from '../frontback/pieces.ts'
import type { NightReport } from '../frontback/morning.ts'
import { stoodBefore } from '../journey/stood.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import type { Run } from '../running/state.ts'
import { pieceSays } from '../view/gardenView.ts'
import { landIsle, type AreaAct } from './acts.ts'
import { actOn, enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from './run.ts'
import { lent } from './site.ts'
import { areaOf } from './state.ts'
import { STONE_BOX, withStone } from './stone.ts'

const NAMES = ['Okafor', 'Marsh', 'Dana', 'Abara']
/** The morning after a night in which these fell. */
function morning(names: readonly string[], more: Partial<NightReport> = {}): IsleRun {
  const isle = landIsle(3, { cashM: 435, crates: [{ species: 'triceratops', name: 'Marigold' }, { species: 'velociraptor', name: 'Rook' }], met: ['first', 'hunter'] })
  const open = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
  const r = startIsle({ ...open, big: { on: open.day, came: null } })
  for (const [crate, corner] of [[1, 8 + 4 * 30], [2, 14 + 4 * 30]] as const) does(r, { do: 'uncrate', area: 'landing', crate, corner, turn: 'west' })
  expect(enterIsle(r, { tick: r.tick, kind: 'big' })).toBe(true)
  expect(enterIsle(r, { tick: r.tick, kind: 'morning', report: { ending: 'escape', broken: [], fallen: names.map((name) => ({ name, building: -1 })), ...more } })).toBe(true)
  tickIsle(r)
  return r
}
function does(r: IsleRun, a: AreaAct): number {
  const out = actOn(r, a)
  if (!out.ok) throw new Error(`${a.do} refused: ${JSON.stringify(out.refusal)}`)
  return out.priceM
}
const site = (r: IsleRun) => areaOf(r.isle, 'landing')!.site
const free = (r: IsleRun, from = 0): number => {
  const park = lent(areaOf(r.isle, 'landing')!)
  for (let spot = from; spot < SW * SH; spot++) if (!refusedAt(park, { kind: 'stone', spot, turn: 'south' })) return spot
  throw new Error('no ground is free')
}
const put = (spot: number, crate: number, take: readonly number[] = []): AreaAct => ({ do: 'site', area: 'landing', action: { type: 'decor', take, put: [{ kind: 'stone', spot, turn: 'south', look: 0, ink: 0, crate }] } })
const stones = (all: readonly FbPiece[] | undefined): readonly FbPiece[] => (all ?? []).filter((p) => p.kind === 'stone')

describe('the stone for the men', () => {
  it('is offered on the morning after to whoever lost somebody, and to nobody else', () => {
    expect(morning(NAMES).isle.stone).toEqual({ names: NAMES, on: morning(NAMES).isle.day })
    expect(morning([]).isle.stone).toBeUndefined()
  })

  it('is not spoken of again once it was declined, or a month has gone by without an answer', () => {
    const no = morning(NAMES)
    does(no, { do: 'stone', yes: false })
    expect(no.isle.stone).toBeUndefined()
    const none = morning(NAMES), { day } = none.isle
    while ((none.isle.day === day || !isAt(none.tick, ISLE_MONTH.when.crew)) && isleRuns(none)) tickIsle(none)
    expect(none.isle.day).toBe(day + 1)
    expect(none.isle.stone).toBeUndefined()
  })

  it('stands where he puts it with their names, for nothing, waits as long as he likes and is never lost', () => {
    const r = morning(NAMES)
    expect(actOn(r, put(free(r), STONE_BOX)).ok).toBe(false)
    does(r, { do: 'stone', yes: true })
    const { day } = r.isle, cash = r.isle.cashM
    while (r.isle.day === day && isleRuns(r)) tickIsle(r)
    expect(stones(withStone(r.isle, site(r)).crated).map((p) => p.names)).toEqual([NAMES])
    const kept = openIsle(encodeIsle({ run: r }, 0))!.run.isle
    expect(kept.stone).toEqual(r.isle.stone)
    expect(does(r, put(free(r), STONE_BOX))).toBe(0)
    expect(r.isle.stone).toBeUndefined()
    const [stands] = stones(site(r).decor)
    expect(stands).toMatchObject({ names: NAMES })
    expect(pieceSays({ used: new Map() } as unknown as Run, site(r), stands!, 0).says).toBe('Okafor, Marsh, Dana and Abara.')
    expect(stands!.id).toBeGreaterThan(0)
    // There is one of it.
    expect(actOn(r, put(free(r), STONE_BOX)).ok).toBe(false)
    // His own words, and another place for it.
    does(r, { do: 'site', area: 'landing', action: { type: 'plate', id: stands!.id, text: 'They came with me' } })
    does(r, put(free(r, stands!.spot + 9), stands!.id, [stands!.id]))
    expect(stones(site(r).decor)).toHaveLength(1)
    expect(stones(site(r).decor)[0]).toMatchObject({ id: stands!.id, names: NAMES, plate: 'They came with me' })
    expect(stones(openIsle(encodeIsle({ run: r }, 0))!.run.isle.areas[0]!.site.decor)).toEqual(stones(site(r).decor))
    // Taken up it lies in a crate, however it is taken up.
    does(r, { do: 'site', area: 'landing', action: { type: 'decor', put: [], take: [stands!.id] } })
    expect(stones(site(r).crated)).toHaveLength(1)
    expect(cash).toBeGreaterThan(0)
  })

  it('is on no list: nobody can lay one that was not given to him', () => {
    const r = morning(NAMES), out = act(lent(areaOf(r.isle, 'landing')!), { type: 'decor', take: [], put: [{ kind: 'stone', spot: free(r), turn: 'south', look: 0, ink: 0 }] })
    expect(out).toMatchObject({ ok: false, refusal: { code: 'not-yet' } })
  })
})

describe('a moment of the night', () => {
  it('can be cut of one that stood before him and lives', () => {
    const pens = site(morning([])).pens, r = morning([], { seen: [pens[0]!.id, 4711] })
    expect(site(r).pens.map((p) => p.had?.map((h) => h.what) ?? [])).toEqual(pens.map((_, i) => (i ? [] : ['night'])))
  })

  it('is of one he has had in sight as long as an animal must be seen before it strikes, once', () => {
    const j = { leg: { kind: 'area', area: 'landing' } } as unknown as Journey
    const at = (seconds: number, tick = 5) => ({ tick: 5, actors: [{ pen: 7, framed: { seconds, at: tick } }, { pen: null, framed: { seconds: 9, at: 5 } }, { pen: 8 }] }) as unknown as BreachState
    expect(stoodBefore(j, at(STRIKE_WARNING.framedSeconds / 2))).toBe(j)
    expect(stoodBefore(j, at(STRIKE_WARNING.framedSeconds, 4))).toBe(j)
    const seen = stoodBefore(j, at(STRIKE_WARNING.framedSeconds))
    expect(seen.stood).toEqual([7])
    expect(stoodBefore(seen, at(STRIKE_WARNING.framedSeconds))).toBe(seen)
  })
})
