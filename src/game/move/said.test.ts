import { describe, expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { nextLandM } from '../../core/areas/landActs.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { MOVE_HEAD, MOVE_NOTE, MOVE_WORDS } from './moveWords.ts'
import { saidInOrder } from './said.ts'

describe('what is said of the move (R148 step 4, R150)', () => {
  it('reads the good and the bad news as his whole sentences, his words as they stand', () => {
    expect(`${MOVE_HEAD.goodNews} ${MOVE_LINES.goodNews.text}`).toBe("The good news is that we're now the top-rated dinosaur park in the world!")
    expect(`${MOVE_HEAD.badNews} ${MOVE_LINES.badNews.text}`).toBe('The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident!')
    // R168: the resorts line begins as he began it (stranger Z read the lower-case start as a bug).
    expect(MOVE_LINES.resorts.text.startsWith('See... now that you have')).toBe(true)
  })

  it('never shows his note about the regulatory clock: the notice on its card and the assistant looking for options (R156)', () => {
    const said = saidInOrder(['clock'])
    expect(JSON.stringify(said)).not.toMatch(/regulatory clock|the game/)
    expect(said).toEqual([{ card: { id: 'clock', head: null, text: MOVE_NOTE.notice, print: 'notice' } }, { chat: { id: 'clock', text: MOVE_NOTE.options, print: null } }])
  })

  it('answers "no dice; they\'re confirmed" with the notice confirmed in its picture, not in words', () => {
    expect(saidInOrder(['noDice'])).toEqual([{ chat: { id: 'noDice', text: MOVE_LINES.noDice.text, print: 'confirmed' } }])
  })

  // R421 (day-7, 2026-12-27): "I don't want a resort, I want my eight."
  it('says beside the resorts, and nowhere else, what stays his, and leaves the words themselves alone', () => {
    const cards = saidInOrder(['goodNews', 'badNews', 'clock', 'resorts']).flatMap((s) => ('card' in s ? [s.card] : []))
    expect(cards.filter((c) => c.beside).map((c) => [c.id, c.text, c.beside])).toEqual([['resorts', MOVE_LINES.resorts.text, MOVE_NOTE.yours]])
  })

  it('names the price of the next piece of the island as it is there', () => {
    // From version 270 to 2026-12-28 it named the price of the old stables, $30M, for land that begins at 16.5.
    for (const seed of [1, 2, 3, 4, 5, 6]) expect(nextLandM(landIsle(seed, landingZoo(seed))), `island ${seed}`).toBe(MOVE_WORDS.nextPieceM)
  })

  // Round twenty-two: the resorts card opened first and the lease waited in the chat until it was put away.
  it('keeps his order, the lease before the main mechanic', () => {
    const script = Object.keys(MOVE_LINES) as MoveLineId[]
    expect(saidInOrder(script).map((s) => ('card' in s ? s.card : s.chat).id)).toEqual(script.flatMap((id) => (id === 'clock' ? [id, id] : [id])))
    expect(script.indexOf('lease')).toBeLessThan(script.indexOf('resorts'))
  })

  it("says under the move's button what the click does to the money, in the last card's own numbers (stranger Z)", () => {
    expect(MOVE_WORDS.moveDoes(42.8, 24, 66.8)).toBe('Your $42.8M, and $24.0M from the island council: $66.8M to start with.')
    expect([MOVE_WORDS.sum.landing(24), MOVE_WORDS.sum.left(66.8)]).toEqual(['+ $24.0M', '= $66.8M'])
  })
})
