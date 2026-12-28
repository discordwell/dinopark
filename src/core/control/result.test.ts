/** What an escape on the control screen leaves in the park (R250, R268). */
import { describe, expect, it } from 'vitest'
import { caseOf } from './cases.ts'
import { commander } from './commanders.ts'
import { playEscape } from './escape.ts'
import { afterEscape, resultOf } from './result.ts'
import { referencePark } from '../testing/referenceParks.ts'

describe('an escape\'s result', () => {
  it('puts a new animal under a new name in a lost one\'s place, unpainted, and its pen stands broken', () => {
    const { park } = referencePark('exposed')
    const c = caseOf(park, 'hunter', 3)!
    const played = resultOf(playEscape(park, c, commander('first-timer', { arms: 'lethal' })))
    const result = { ...played, animals: [{ ...played.animals[0]!, fate: 'dead' as const }] }
    const lost = park.pens.find((p) => p.id === result.pen)!
    const after = afterEscape({ ...park, pens: park.pens.map((p) => (p.id === lost.id ? { ...p, coat: 'ember', named: true } : p)) }, result)
    const now = after.pens.find((p) => p.id === result.pen)!
    expect(now.name).not.toBe(lost.name)
    expect(after.pens.filter((p) => p.name === now.name)).toHaveLength(1)
    expect(now.coat).toBeUndefined()
    expect(now.species).toBe(lost.species)
    expect(after.broken).toContain(result.pen)
  })

  it('breaks nothing when the animal was led home and nobody was hurt, and breaks the pen when somebody was', () => {
    const { park } = referencePark('exposed')
    const played = resultOf(playEscape(park, caseOf(park, 'first', 3)!, commander('good')))
    const clean = { ...played, killed: 0, menHurt: 0, rounds: 'stun' as const, animals: played.animals.map((a) => ({ ...a, fate: 'home' as const, hurt: false })) }
    expect(afterEscape(park, clean)).toBe(park)
    expect(afterEscape(park, { ...clean, killed: 1 }).broken).toContain(clean.pen)
  })
})
