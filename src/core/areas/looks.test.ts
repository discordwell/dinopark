/** On the island a pen's own things are for looks (D101, 2026-12-26): $0.9M brought $53K a day beside the millions of the rest, and he left his new pens bare. */
import { expect, it } from 'vitest'
import { FURNITURE } from '../data/scenery.ts'
import { act } from '../frontback/actions.ts'
import { atItsRail } from '../frontback/furnish.ts'
import { playRunning } from '../running/play.ts'
import { tryAct } from './acts.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

it('costs nothing, brings nobody and gives nothing back there; in the zoo it does all three', () => {
  const isle: Isle = { ...playIsle(3, landingZoo(3), 'sensible', 4).isle, cashM: 100 }
  const found = isle.areas.flatMap((a) => a.site.pens.flatMap((p) => { const action = atItsRail(a.site, p.id); return action && action.put.length === FURNITURE.length ? [{ area: a.id, action }] : [] }))[0]!
  const out = tryAct(isle, { do: 'site', area: found.area, action: found.action })
  if (!out.ok) throw new Error('not set')
  expect(out.priceM).toBe(0)
  const all = (x: Isle): number => readIsle(x).areas.reduce((n, a) => n + a.pens.reduce((m, p) => m + p.guests, 0), 0)
  expect(all(out.isle)).toBeCloseTo(all(isle), 6)
  const site = out.isle.areas.find((a) => a.id === found.area)!.site, put = site.decor!.slice(-FURNITURE.length).map((p) => p.id)
  const back = tryAct(out.isle, { do: 'site', area: found.area, action: { type: 'decor', put: [], take: put } })
  expect(back.ok && back.isle.cashM).toBeCloseTo(isle.cashM, 6)

  const { park } = playRunning(5, 'careful', { days: 6 }).run, rich = { ...park, cashM: 100 }, act_ = rich.pens.map((p) => atItsRail(rich, p.id)).find((a) => a !== null)!, zoo = act(rich, act_)
  expect(zoo.ok && zoo.priceM).toBeGreaterThan(0)
}, 60_000)
