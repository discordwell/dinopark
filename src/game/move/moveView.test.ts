import { describe, expect, it } from 'vitest'
import { MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { moveStart, stepMove, type MoveInput, type MoveState } from '../../core/frontback/move.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { movePanel, shownLines } from './moveView.ts'
import { MOVE_HEAD } from './moveWords.ts'
import { MOVE_ROUND } from './moveScreen.ts'

const step = (s: MoveState, i: MoveInput): { state: MoveState; heard: readonly MoveLineId[] } => {
  const out = stepMove(s, i)
  if (!out.ok) throw new Error(out.refusal.code)
  return out
}

describe('the move on the test page (R148 step 4, R150)', () => {
  const zoo = parkAtRound(1, 'follower', MOVE_ROUND)

  it('opens on his three cards, his words as they stand, the good and bad news read as his whole sentences', () => {
    const { cards, chat } = shownLines(moveStart(zoo).said)
    expect(cards.map((c) => c.id)).toEqual(['goodNews', 'badNews', 'clock'])
    expect(chat).toEqual([])
    for (const c of cards) expect(c.text).toBe(MOVE_LINES[c.id].text)
    expect(`${MOVE_HEAD.goodNews} ${MOVE_LINES.goodNews.text}`).toBe("The good news is that we're now the top-rated dinosaur park in the world!")
    expect(`${MOVE_HEAD.badNews} ${MOVE_LINES.badNews.text}`).toBe('The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident!')
  })

  it('offers no move before the island is named, then offers it every month, and the clock’s end takes it (R150)', () => {
    let s = moveStart(zoo)
    const heard: MoveLineId[] = []
    while (!s.moved) {
      const p = movePanel(s)
      expect(p.monthsLeft).toBe(MOVE_CLOCK.months - s.month)
      expect(p.move).toBe(s.said.includes('lease'))
      if (!p.move) expect(stepMove(s, { type: 'move' }).ok).toBe(false)
      const next = step(s, { type: 'month' })
      heard.push(...next.heard)
      s = next.state
    }
    expect(heard).toEqual(['nothingGreat', 'lease', 'resorts'])
    expect(movePanel(s).over).toMatchObject({ forced: true, month: MOVE_CLOCK.months, animals: zoo.pens.length })
  })

  it('moves when the player chooses, once located, and ends on the island not built', () => {
    let s = moveStart(zoo)
    while (!movePanel(s).move) s = step(s, { type: 'month' }).state
    const month = s.month
    s = step(s, { type: 'move' }).state
    expect(movePanel(s).over).toMatchObject({ forced: false, month })
  })

  it('takes the lobbyists once, before the island is named, and then shows them paid', () => {
    const rich = moveStart({ ...zoo, cashM: 100 })
    expect(movePanel(rich).lobby).toEqual({ priceM: MOVE_CLOCK.lobbyM, refused: null })
    const paid = step(rich, { type: 'lobby' }).state
    expect(movePanel(paid)).toMatchObject({ lobby: null, paid: true, cashM: 100 - MOVE_CLOCK.lobbyM })
    expect(movePanel(moveStart({ ...zoo, cashM: 1 })).lobby?.refused).toBe(`NEED $${MOVE_CLOCK.lobbyM.toFixed(1)}M`)
    let s = paid
    const heard: MoveLineId[] = []
    while (!movePanel(s).move) {
      const next = step(s, { type: 'month' })
      heard.push(...next.heard)
      s = next.state
    }
    expect(heard).toContain('noDice')
    expect(shownLines(['noDice', 'lease']).chat.map((c) => c.print)).toEqual([null, 'lease'])
  })
})
