/** 2026-12-23: his line and "Press M to bring up the map." go after a while, his words as he wrote them, and come back once to one who stands lost with the map never raised. */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { LESSON } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'

const asks = (act: BreachAct): boolean => breachView(act, []).hud.map!.way!.pressM
function run(from: BreachAct, seconds: number, input: FirstPersonInput = IDLE_INPUT): { readonly act: BreachAct; readonly shown: number } {
  let act = from
  let shown = 0
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    act = stepNight(act, input).act
    if (i % 10 === 0 && asks(act)) shown += 10 / TICK_HZ
  }
  return { act, shown }
}

it('they stand long enough to read, go, and come back once where he stands lost', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
  const first = run(act, 30)
  expect(first.shown).toBeGreaterThan(10)
  expect(first.shown).toBeLessThan(LESSON.asksSeconds + 1)
  expect(asks(first.act)).toBe(false)
  // He stands about, and has not looked at the map.
  const lost = run(first.act, 60)
  expect(lost.shown).toBeGreaterThan(10)
  expect(run(lost.act, 60).shown).toBe(0)
  // One who has raised it is never asked again.
  const up = run(run(first.act, 0.1, { ...IDLE_INPUT, map: true }).act, 2)
  expect(run(up.act, 60).shown).toBe(0)
}, 120_000)
