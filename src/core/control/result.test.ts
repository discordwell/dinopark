/** What an escape on the control screen leaves in the park (R250, R268). */
import { describe, expect, it } from 'vitest'
import { caseOf } from './cases.ts'
import { commander } from './commanders.ts'
import { playEscape } from './escape.ts'
import { afterEscape, resultOf } from './result.ts'
import { emptyOf } from '../frontback/left.ts'
import { referencePark } from '../testing/referenceParks.ts'

describe('an escape\'s result', () => {
  // Until 2026-12-27 another stood there the next moment, under a new name, for a share of its price.
  it('leaves the pen of a lost one empty, with its name, and nothing of it broken', () => {
    const { park } = referencePark('exposed'), c = caseOf(park, 'hunter', 3)!, played = resultOf(playEscape(park, c, commander('first-timer', { arms: 'lethal' })))
    for (const fate of ['dead', 'gone'] as const) {
      const after = afterEscape(park, { ...played, animals: [{ ...played.animals[0]!, fate }] })
      expect(after.pens).toHaveLength(park.pens.length - 1)
      expect(after.pens.some((p) => p.id === played.pen)).toBe(false)
      expect(emptyOf(after, played.pen)?.name).toBe(park.pens.find((p) => p.id === played.pen)!.name)
      expect(after.broken).not.toContain(played.pen)
    }
  })

  it('breaks nothing when the animal was led home and nobody was hurt, and breaks the pen when somebody was', () => {
    const { park } = referencePark('exposed')
    const played = resultOf(playEscape(park, caseOf(park, 'first', 3)!, commander('good')))
    const clean = { ...played, killed: 0, menHurt: 0, rounds: 'stun' as const, animals: played.animals.map((a) => ({ ...a, fate: 'home' as const, hurt: false })) }
    expect(afterEscape(park, clean)).toBe(park)
    expect(afterEscape(park, { ...clean, killed: 1 }).broken).toContain(clean.pen)
  })
})
