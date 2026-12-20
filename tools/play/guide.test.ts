// His side's limit for the agent playtester's guide (Addendum 33: "keep HOW.md under its word limit"): under 700 words,
// counted as `wc -w` counts them. It reached 703 on main with nothing to say so.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('keeps docs/play/HOW.md under 700 words', () => {
  expect(readFileSync('docs/play/HOW.md', 'utf8').split(/\s+/).filter(Boolean).length).toBeLessThan(700)
})
