/** The advisor (R36): the owner's three lines word for word, and his own lines short (R35). The old builder's screen tests went in round sixteen. */
import { describe, expect, it } from 'vitest'
import { ARRIVAL_LINES, CONSOLE_LINES, OWNER_LINES, REACTION_LINES, STEP_LINES } from '../data/advisor.ts'
import { expectLineOn } from './advisor.ts'

describe('the advisor', () => {
  it('R36: says the owner\'s three lines character for character', () => {
    expect(OWNER_LINES.underwhelmed).toBe('“Underwhelmed? That’s apex predators for you.”')
    expect(OWNER_LINES.clone).toBe(
      'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
    )
    expect(OWNER_LINES.expect).toBe(
      'Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!',
    )
    // The first large predator's arrival is the underwhelmed line.
    expect(ARRIVAL_LINES.tyrannosaurus).toBe(OWNER_LINES.underwhelmed)
  })

  // R50 (gameplay, 2026-12-17): the diplodocus is in the species table now, so the line is on.
  it('R50: the line naming a diplodocus is on once the species exists', () => {
    expect(expectLineOn()).toBe(true)
  })

  it('R36: every line of its own is short, at most about fifteen words', () => {
    const own = [...Object.values(STEP_LINES), ...Object.values(REACTION_LINES), ...Object.values(CONSOLE_LINES), ...Object.entries(ARRIVAL_LINES).filter(([s]) => s !== 'tyrannosaurus').map(([, l]) => l)]
    for (const text of own) expect(text.split(/\s+/).length, text).toBeLessThanOrEqual(15)
  })
})
