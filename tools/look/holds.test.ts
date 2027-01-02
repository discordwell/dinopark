/**
 * Hands went through things, and the rounds did not go into the revolver right (the owner, 2026-12-27). Counted on his hands and on the things as they are drawn, over every step (holds-of.ts, of which tools/look/holds.ts
 * prints the whole table): the balls of the fingers lie on what he holds, and nothing is in anything. Until 2026-12-31 his palm was 12 mm in the revolver's grip all night, and his right hand was nowhere on the rifle.
 */
import { describe, expect, it } from 'vitest'
import { measure, type Row } from './holds-of.ts'

/** Millimetres: a hand gives so much where it is pressed on something, and at 180 rows nobody sees it. */
const GIVES = 1.6, OFF = 2
const rowsOf = (kind: string): readonly Row[] => measure(kind, null)
describe.each(['gun', 'rifle', 'carried', 'hold'])('%s', (kind) => {
  const rows = rowsOf(kind)
  it.each(rows.map((r) => [`${r.what}, ${r.hand}`, r] as const))('%s', (_, r) => {
    expect(r.deepest.mm, r.deepest.what).toBeLessThan(GIVES)
    for (const [digit, off] of Object.entries(r.holds ?? {})) expect(off, digit).toBeLessThan(OFF)
  })
})
