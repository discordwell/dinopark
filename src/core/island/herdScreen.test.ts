/**
 * 07's build order, step 8's check over the screen's acts alone: section 6's three herd cases and the sweep of starts,
 * played through `islandClick` and read back from `islandView`'s signs, are the lines 07 prints (src/core/testing/
 * islandHerdScreen.ts; `node tools/island-screen.ts --herd` prints them).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { herdLinesOnScreen, section6Printed, sweepLinesOnScreen } from '../testing/islandHerdScreen.ts'

const printed = section6Printed(readFileSync(new URL('../../../docs/design/07-island.md', import.meta.url), 'utf8'))
const trim = (xs: readonly string[]): string[] => xs.map((x) => x.trimEnd())

describe("07 step 8's check: section 6 through the screen", () => {
  it('plays the three herd cases by clicks and reads them off the sign as 07 prints them', () => {
    expect(trim(herdLinesOnScreen())).toEqual(trim(printed.slice(0, 4)))
  })

  it('plays the sweep of starts on four lands by clicks, the keep set from the sign, as 07 prints it', () => {
    expect(trim(sweepLinesOnScreen())).toEqual(trim(printed.slice(6, 10)))
  }, 120_000)
})
