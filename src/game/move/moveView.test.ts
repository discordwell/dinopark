import { describe, expect, it } from 'vitest'
import { MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { moveStart, stepMove, type MoveInput, type MoveState } from '../../core/frontback/move.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { cardUp, chatShown, frontOf, hear, movePanel, pass, putAway, shownLines, zooLeft, type MoveFront } from './moveView.ts'
import { landingOf } from '../../core/frontback/move.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { MOVE_HEAD, MOVE_NOTE, MOVE_WORDS } from './moveWords.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { zooLeft as carried } from '../../core/areas/zoo.ts'
import { MOVE_ROUND } from './moveScreen.ts'
import { zooAtTheMove } from '../../core/island/zoo.ts'
import { playFollower } from '../../core/testing/fbPlay.ts'
import { atTheMove, flowReplay, MOVE_AT_ROUND } from '../../core/view/fbFlow.ts'
import { ROUNDS } from '../../core/data/frontBack.ts'

const step = (s: MoveState, i: MoveInput): { state: MoveState; heard: readonly MoveLineId[] } => {
  const out = stepMove(s, i)
  if (!out.ok) throw new Error(out.refusal.code)
  return out
}

describe('the move on the test page (R148 step 4, R150)', () => {
  const zoo = parkAtRound(1, 'follower', MOVE_ROUND)

  it('opens on his two cards and the notice: his words as they stand, the good and bad news read as his whole sentences', () => {
    const { cards, chat } = shownLines(moveStart(zoo).said)
    expect(cards.map((c) => c.id)).toEqual(['goodNews', 'badNews', 'clock'])
    for (const c of cards.slice(0, 2)) expect(c.text).toBe(MOVE_LINES[c.id].text)
    expect(`${MOVE_HEAD.goodNews} ${MOVE_LINES.goodNews.text}`).toBe("The good news is that we're now the top-rated dinosaur park in the world!")
    expect(`${MOVE_HEAD.badNews} ${MOVE_LINES.badNews.text}`).toBe('The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident!')
  })

  it('never shows his note about the regulatory clock: the notice on its card and the assistant looking for options in the chat (R156)', () => {
    const { cards, chat } = shownLines(['clock'])
    const words = JSON.stringify({ cards, chat })
    expect(words).not.toContain('regulatory clock')
    expect(words).not.toContain('the game')
    expect(cards).toEqual([{ id: 'clock', head: null, text: MOVE_NOTE.notice, print: 'notice' }])
    expect(chat).toEqual([{ id: 'clock', text: MOVE_NOTE.options, print: null }])
  })

  it('answers "no dice; they\'re confirmed" with the notice confirmed in its picture, not in words', () => {
    expect(shownLines(['noDice']).chat).toEqual([{ id: 'noDice', text: MOVE_LINES.noDice.text, print: 'confirmed' }])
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

  it('carries one sum: the cash on the move, on its last card and at the island’s landing are zooAtTheMove’s at every month, lobbyists paid or not (core 11:58Z)', () => {
    for (const seed of [1, 4, 7]) {
      const zoo = parkAtRound(seed, 'follower', MOVE_ROUND)
      for (const lobby of [false, true]) {
        // Without round 4's grant, a zoo may have to earn a month before the lobbyists are affordable.
        let s = step(moveStart(zooLeft(zoo)), { type: 'month' }).state
        if (lobby) s = step(s, { type: 'lobby' }).state
        while (!s.moved) {
          expect(movePanel(s).cashM).toBeCloseTo(zooAtTheMove(zoo, s.month, lobby).cashM, 9)
          s = step(s, movePanel(s).move && s.month >= 9 ? { type: 'move' } : { type: 'month' }).state
        }
        const landing = zooAtTheMove(zoo, s.moved.month, lobby)
        expect(movePanel(s).over!.cashM).toBeCloseTo(landing.cashM, 9)
        expect(carried(s.park, s.moved.cashM).crates.map((c) => [c.name, c.species, c.coat])).toEqual(landing.crates.map((c) => [c.name, c.species, c.coat]))
      }
    }
  })

  it('moves when the player chooses, once located, and ends with what the zoo carries', () => {
    let s = moveStart(zoo)
    while (!movePanel(s).move) s = step(s, { type: 'month' }).state
    const month = s.month
    s = step(s, { type: 'move' }).state
    expect(movePanel(s).over).toMatchObject({ forced: false, month })
    // Stranger Z: the card said "Moved in month 5" under a calendar whose lit leaf was 6 (the calendar counts from 1).
    expect(MOVE_WORDS.endMoved(7, month)).toContain(`month ${month + 1} `)
    // Stranger Z: what the click does to the money stands under the move's button, in the last card's own numbers.
    expect(MOVE_WORDS.moveDoes(24, 66.8)).toBe('The island council adds $24.0M: $66.8M to start with.')
    // R168: the resorts line begins as he began it (stranger Z read the lower-case start as a bug).
    expect(MOVE_LINES.resorts.text.startsWith('See... now that you have')).toBe(true)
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
    expect(shownLines(['noDice', 'lease']).chat.map((c) => c.print)).toEqual(['confirmed', 'lease'])
  })

  it("starts where the licence's letter would open, on the zoo the player played (its run replays to it)", () => {
    expect(ROUNDS[MOVE_AT_ROUND]!.partyId).toBe('ministry')
    for (const seed of [1, 2]) {
      const at = playFollower(seed, atTheMove)
      expect(atTheMove(at)).toBe(true)
      expect(at.steps.at(-1)).toEqual({ kind: 'read' })
      expect(atTheMove(flowReplay({ seed, steps: at.steps }))).toBe(true)
      expect(at.park.round).toBe(parkAtRound(seed, 'follower', MOVE_ROUND).round)
    }
  })

  /**
   * The move's screen, headless, as moveScreen.ts drives it: each card read as it opens, the clock's month taken when
   * nothing is waiting, the lobbyists paid at `lobbyAt`. Returns every line in the order it came on screen.
   */
  const played = (lobbyAt: number | null, moveAt: number | null): { seen: MoveLineId[]; said: readonly MoveLineId[]; chatAtCard: Partial<Record<MoveLineId, MoveLineId | undefined>> } => {
    let s = moveStart({ ...zooLeft(zoo), cashM: 100 })
    let f: MoveFront = frontOf(s.said)
    const seen: MoveLineId[] = []
    const chatAtCard: Partial<Record<MoveLineId, MoveLineId | undefined>> = {}
    let chatSeen = 0
    const look = (): void => {
      seen.push(...f.chat.slice(chatSeen).map((c) => c.id))
      chatSeen = f.chat.length
      const card = cardUp(f)
      if (card && seen.at(-1) !== card.id) {
        seen.push(card.id)
        chatAtCard[card.id] = f.chat.at(-1)?.id
      }
    }
    while (!s.moved) {
      look()
      if (cardUp(f)) f = putAway(f)
      else if (f.queue.length > 0) {
        expect(f.beatS).toBeGreaterThan(0)
        f = pass(f, 0.5)
      } else if (s.month === lobbyAt && s.paid === null) s = step(s, { type: 'lobby' }).state
      else if (s.month === moveAt && movePanel(s).move) s = step(s, { type: 'move' }).state
      else {
        const out = step(s, { type: 'month' })
        s = out.state
        f = hear(f, out.heard)
      }
    }
    look()
    return { seen, said: s.said, chatAtCard }
  }

  // Round twenty-two: the resorts card opened first and the lease waited in the chat until it was put away.
  it("says every line of his script in his order, the lease seen before the resorts card opens, lobbyists paid or not", () => {
    const script = Object.keys(MOVE_LINES) as MoveLineId[]
    for (const [lobbyAt, moveAt] of [[null, null], [0, null], [3, 9], [null, 7]] as const) {
      const { seen, said, chatAtCard } = played(lobbyAt, moveAt)
      // Every line core said, on screen in the order said: the clock's note as its notice card, then the options line.
      expect(seen).toEqual(said.flatMap((id) => (id === 'clock' ? ['clock', 'clock'] : [id])))
      // His order: the lease, and then the main mechanic.
      const order = script.filter((id) => id !== 'noDice')
      expect(order.map((id) => seen.indexOf(id))).toEqual([...order.map((id) => seen.indexOf(id))].sort((a, b) => a - b))
      expect(seen.indexOf('lease')).toBeLessThan(seen.indexOf('resorts'))
      expect(chatAtCard.resorts).toBe('lease')
      if (lobbyAt !== null) expect(seen.indexOf('noDice')).toBeGreaterThan(seen.lastIndexOf('clock'))
    }
  })

  it('keeps the resorts card shut for a beat while the lease stands alone in the chat', () => {
    let f = frontOf([])
    f = hear(f, ['lease', 'resorts'])
    expect(f.chat.map((c) => c.id)).toEqual(['lease'])
    expect(f.chat[0]!.print).toBe('lease')
    expect(cardUp(f)).toBeNull()
    expect(putAway(f)).toBe(f)
    f = pass(f, FB_VIEW.chatBeforeCardSeconds / 2)
    expect(cardUp(f)).toBeNull()
    f = pass(f, FB_VIEW.chatBeforeCardSeconds / 2)
    expect(cardUp(f)?.id).toBe('resorts')
  })

  // Round twenty-four's hand play: "I'm looking for options", "nothing great" and the lease stacked over the zoo and never left.
  it("shows the chat's newest line only: an older line leaves when a newer one is said", () => {
    let f = frontOf(moveStart(zoo).said)
    while (cardUp(f)) f = putAway(f)
    expect(chatShown(f).map((c) => c.text)).toEqual([MOVE_NOTE.options])
    f = hear(f, ['nothingGreat'])
    expect(chatShown(f).map((c) => c.id)).toEqual(['nothingGreat'])
    f = hear(f, ['lease', 'resorts'])
    expect(chatShown(f).map((c) => c.id)).toEqual(['lease'])
    expect(f.chat.map((c) => c.id)).toEqual(['clock', 'nothingGreat', 'lease'])
    expect(chatShown(f)).toHaveLength(FB_VIEW.moveChatShown)
  })

  // Stranger Y (whole-y, 110): "Next month" said nothing of what a month does; it now says what the zoo earns.
  it('says before the click what the next month adds to the cash, the sum the month then adds', () => {
    let s = moveStart(zooLeft(parkAtRound(4, 'follower', MOVE_ROUND)))
    while (!s.moved) {
      const said = movePanel(s).monthM
      const next = stepMove(s, { type: 'month' })
      if (!next.ok) break
      expect(said).not.toBeNull()
      expect(next.state.park.cashM - s.park.cashM).toBeCloseTo(said!, 9)
      expect(MOVE_WORDS.monthEarned(said!)).toMatch(said! >= 0 ? /^\+\$\d+\.\dM$/ : /^\u2212\$\d+\.\dM$/)
      s = next.state
    }
    expect(movePanel(s).monthM).toBeNull()
  })

  // Round twenty-two: the last card said "Moved in month 7 with $101.8M" and the island opened at $66.8M, nothing said.
  it('says on the last card what the island council adds, and the cash the island opens with', () => {
    for (const seed of [1, 4, 7]) {
      let s = moveStart(zooLeft(parkAtRound(seed, 'follower', MOVE_ROUND)))
      while (!s.moved) s = step(s, { type: 'month' }).state
      const { councilM, startM } = landingOf(s.moved.cashM)
      expect(councilM).toBeGreaterThan(0)
      expect(startM).toBeCloseTo(landIsle(seed, carried(s.park, s.moved.cashM)).cashM, 9)
      expect(s.moved.cashM + councilM).toBeCloseTo(startM, 9)
      expect(MOVE_WORDS.sum.landing(councilM)).toBe(`+ $${councilM.toFixed(1)}M`)
      expect(MOVE_WORDS.sum.left(startM)).toBe(`= $${startM.toFixed(1)}M`)
    }
  })
})
