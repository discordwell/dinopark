/** A press of a tenth of a second on a button whose panel changes at every frame: its click was lost, for the button it began on was gone (2026-12-25). */
import { expect, it } from 'vitest'
import { watchPresses } from './press.ts'

/** The page's window as far as a press goes: who is under the pointer, and what listens. */
function page() {
  const heard = new Map<string, ((e: { target: unknown }) => void)[]>(), after: (() => void)[] = []
  const presses = watchPresses({ addEventListener: (kind: string, on: unknown) => void heard.set(kind, [...(heard.get(kind) ?? []), on as (e: { target: unknown }) => void]) }, (then) => void after.push(then))
  return { presses, does: (kind: string, target: unknown) => { for (const on of heard.get(kind) ?? []) on({ target }) }, later: () => { for (const then of after.splice(0)) then() } }
}
const panel = (...own: unknown[]) => ({ contains: (x: unknown) => own.includes(x) }) as unknown as HTMLElement

it('a panel is not written from the press in it to its click, and any other is', () => {
  const { presses, does, later } = page(), button = {}, money = panel(button), other = panel({})
  let html = 'old'
  does('pointerdown', button)
  expect([presses.isPressed(money), presses.isPressed(other)]).toEqual([true, false])
  presses.whenFree(money, () => { html = 'one' })
  presses.whenFree(money, () => { html = 'two' })
  does('pointerup', button)
  // The click is still to come: the button has to be there for it.
  expect(html).toBe('old')
  does('click', button)
  expect([html, presses.isPressed(money)]).toEqual(['two', false])
  later()
})

// day-7, 2026-12-27 (D313): "Print it" on the first page did not take the first press. The field he had written in says `change` as the button goes down, and that had ended the press.
it('a press on a button beside a field that was written in goes on, and a choice out of a list ends its own', () => {
  const { presses, does } = page(), button = {}, field = {}, list = {}, sheet = panel(button, field, list)
  let html = 'old'
  does('pointerdown', button)
  does('change', field)
  presses.whenFree(sheet, () => { html = 'new' })
  expect([html, presses.isPressed(sheet)]).toEqual(['old', true])
  does('click', button)
  expect(html).toBe('new')
  does('pointerdown', list)
  does('change', list)
  expect(presses.isPressed(sheet)).toBe(false)
})

it('a press let go somewhere else makes no click, and holds nothing up', () => {
  const { presses, does, later } = page(), button = {}, money = panel(button)
  does('pointerdown', button)
  does('pointerup', {})
  later()
  expect(presses.isPressed(money)).toBe(false)
})
