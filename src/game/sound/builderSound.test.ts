/**
 * Sound fourteen (stranger Y, docs/play/whole-y: "advisor.say plays at every day's end and every letter while the card
 * covers the advisor's line, so the voice points at nothing on screen"): the advisor's bloop is never heard under a card,
 * and a line he says under one is heard once the card is put away (builderSound.ts advisorHeard, which the page's frame
 * follows; the line is the screen's, so no flow alone can show it).
 */
import { describe, expect, it } from 'vitest'
import { advisorHeard } from './builderSound.ts'

describe("the advisor's bloop and the cards", () => {
  it('waits under a card and is heard as it goes', () => {
    expect(advisorHeard(true, true, false)).toEqual({ now: false, waiting: true })
    expect(advisorHeard(false, true, true)).toEqual({ now: false, waiting: true })
    expect(advisorHeard(false, false, true)).toEqual({ now: true, waiting: false })
    expect(advisorHeard(true, false, false)).toEqual({ now: true, waiting: false })
    expect(advisorHeard(false, false, false)).toEqual({ now: false, waiting: false })
  })
})
