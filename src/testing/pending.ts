/**
 * Tests written against the contract before the code exists. Each test file declares its unit
 * and one `LIVE` switch:
 *
 *   const test = pending('ratings', LIVE)   // LIVE = false until the unit lands
 *   test('the careful first-timer rates 50.2 thrill', () => { ... })
 *
 * While LIVE is false a test is reported as an expected failure (`it.fails`) and passes only if it
 * fails for the right reason: it reached a stub and threw NotImplemented. A test that fails for any
 * other reason, or passes, fails the suite and says so, so a broken fixture or a finished unit
 * cannot hide. The unit that owns the file flips LIVE to true when its code lands.
 */
import { it, type TestFunction } from 'vitest'
import { isNotImplemented } from '../core/todo.ts'

export type UnitKey =
  | 'park'
  | 'ratings'
  | 'ops'
  | 'level'
  | 'breach-core'
  | 'breach-animals'
  | 'scripted'
  | 'shell'
  | 'park-screens'
  | 'fp-view'
  | 'proof'

type Body = () => unknown

export interface PendingTest {
  (name: string, body: Body, timeout?: number): void
}

export function pending(unit: UnitKey, live: boolean): PendingTest {
  if (live) return (name, body, timeout) => it(name, body as TestFunction, timeout)
  return (name, body, timeout) =>
    it.fails(
      `[${unit} pending] ${name}`,
      async () => {
        try {
          await body()
        } catch (error) {
          if (isNotImplemented(error)) throw error
          // Returning makes it.fails report this test as failing: the reason was not a stub.
          console.error(`[${unit} pending] "${name}" failed for the wrong reason:`, error)
          return
        }
        console.error(`[${unit} pending] "${name}" passes: switch LIVE on in its file.`)
      },
      timeout,
    )
}
