import { afterEach, expect, it, vi } from 'vitest'
import { createPanel } from './panels.ts'

afterEach(() => vi.unstubAllGlobals())

// Playtest day-4, 2026-12-26: the card of a statue was drawn anew with each guest who stopped to look at it. The field he wrote in was gone with every one of them, and "KEV. NOT OUT YET" went nowhere.
it('a card waits with its redraw while somebody writes in a field of it, and has the newest once he has left it', async () => {
  class Field { readonly type = 'text' }
  const heard = new Map<string, (() => void)[]>(), field = new Field()
  const el = {
    className: '', innerHTML: '', contains: (x: unknown) => x === field, querySelectorAll: () => [], closest: () => null, remove() {},
    addEventListener: (kind: string, f: () => void) => { heard.set(kind, [...(heard.get(kind) ?? []), f]) },
  }
  const page: { activeElement: unknown; createElement: () => unknown } = { activeElement: null, createElement: () => el }
  vi.stubGlobal('document', page)
  vi.stubGlobal('HTMLInputElement', Field)
  const card = createPanel({ append() {} } as unknown as HTMLElement, 'run-piece', () => {})
  expect(card.set('684 stopped to look')).toBe(true)
  page.activeElement = field
  expect(card.set('700 stopped to look')).toBe(false)
  expect(card.set('727 stopped to look')).toBe(false)
  expect(el.innerHTML).toBe('684 stopped to look')
  page.activeElement = null
  for (const f of heard.get('focusout') ?? []) f()
  await new Promise((done) => setTimeout(done))
  expect(el.innerHTML).toBe('727 stopped to look')
})
