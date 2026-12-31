/** One sum stood over "Guards, Keepers" on the closing card, and nobody could say what either had cost (2026-12-31). */
import { expect, it } from 'vitest'
import { caseOf } from '../../core/control/cases.ts'
import { commander } from '../../core/control/commanders.ts'
import { playEscape } from '../../core/control/escape.ts'
import { resultOf } from '../../core/control/result.ts'
import type { CaseKind } from '../../core/control/state.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../../core/testing/referenceParks.ts'
import { sharesOf } from './ending.ts'

it('gives each share of the bill, and they come to what is paid', () => {
  const seen = new Set<string>()
  for (const name of REFERENCE_PARK_NAMES.slice(0, 3)) for (const kind of ['hunter', 'runner', 'large', 'first'] as CaseKind[]) for (const who of ['idle', 'good', 'first-timer'] as const) {
    const { park } = referencePark(name), c = caseOf(park, kind, 7919)
    if (!c) continue
    const r = resultOf(playEscape(park, c, commander(who))), shares = sharesOf(r)
    for (const [what] of shares) seen.add(what)
    expect(shares.reduce((n, [, m]) => n + m, 0), `${name} ${kind} ${who}: ${JSON.stringify(shares)}`).toBeCloseTo(r.billM, 5)
  }
  expect(seen.size).toBeGreaterThan(2)
}, 60_000)
