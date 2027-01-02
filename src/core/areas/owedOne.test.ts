/**
 * "May escape any time now: the first escape always comes" stood at Daisy by name. Penny got out first, in a storm that the same window told, and after that Daisy went no more; her guards had cost $8.0M (a player of
 * 2027-01-02). It is so of whoever goes first, and of nobody else.
 */
import { expect, it } from 'vitest'
import { MONTH_TICKS } from '../data/breaks.ts'
import { WILD } from '../data/control.ts'
import { STEP_TICKS } from '../running/unrest.ts'
import { firstWith } from '../testing/isleWith.ts'
import { comingOn, laterOn, nextOn, unrestOn } from './escapes.ts'
import { playIsle } from './play.ts'
import { startIsle, type IsleRun } from './run.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const TICK = 4 * MONTH_TICKS

it('says so of the one a first escape is owed by only while it is the next to go, and names it all the while', () => {
  const { isle, strong } = firstWith(3, (seed) => {
    const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 5), zones = isle.areas.filter((a) => a.site.pens.length > 0), at = zones.at(-1)!
    // Everybody at rest and fed behind wire but for one zone, which has a current; nobody has been out yet.
    const calm: Isle = { ...isle, outs: 0, first: undefined, unrest: [], storms: undefined, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: a === at ? 'electric' as const : 'wire' as const })) } })) }
    const first = nextOn(calm, TICK)
    return zones.length > 1 && first?.why === 'first' && first.area !== at.id && at.site.pens.some((p) => WILD[p.species].nature !== 'grazer') ? { isle: calm, strong: at } : null
  })
  const r: IsleRun = { ...startIsle(isle), tick: TICK }
  for (let i = 0; i < 2; i++, r.tick += STEP_TICKS) unrestOn(r)
  const { area, pen } = r.isle.first!, said = (): string | undefined => [...comingOn(r.isle, r.tick), ...laterOn(r.isle, r.tick)].find((g) => g.area === area && g.pen === pen)?.why
  expect(nextOn(r.isle, r.tick)).toMatchObject({ area, pens: [pen], why: 'first' })
  expect(said()).toBe('first')
  // A storm is told that comes sooner: that is the first then.
  r.isle = { ...r.isle, storms: { n: 0, since: 0, now: { area: strong.id, pen: strong.site.pens[0]!.id, on: r.tick + 4 * STEP_TICKS, told: r.tick } } }
  expect(nextOn(r.isle, r.tick)).toMatchObject({ area: strong.id, storm: true })
  expect(said()).toBe('wire')
  // It is called off.
  r.isle = { ...r.isle, storms: { n: 1, since: r.tick } }
  expect(said()).toBe('first')
}, 90_000)
