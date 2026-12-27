/** The wheel is the land's over what lies on the land: a name (day-3, D70), and the star that points to gold ground (day-6, D280: "the wheel over the gold star does not zoom"). A panel keeps its own. */
import { afterEach, expect, it, vi } from 'vitest'
import { wheelThrough } from './wheelThrough.ts'

afterEach(() => void vi.unstubAllGlobals())
it('goes through a name, a board and a star, and not through a panel', () => {
  vi.stubGlobal('WheelEvent', class { constructor(readonly type: string) {} })
  let hears: (e: unknown) => void = () => {}
  const zooms: unknown[] = []
  wheelThrough({ addEventListener: (_: string, f: (e: unknown) => void) => { hears = f } } as unknown as HTMLElement, { dispatchEvent: (e: unknown) => zooms.push(e) } as unknown as HTMLElement)
  /** Something of this class under the pointer. */
  const over = (of: string): number => {
    const was = zooms.length
    hears({ target: { closest: (any: string) => (any.split(',').includes(of) ? {} : null) }, preventDefault: () => {} })
    return zooms.length - was
  }
  for (const of of ['.fb-marks', '.line-marks', '.dp-edge']) expect(over(of), of).toBe(1)
  expect(over('.dp-panel')).toBe(0)
})
