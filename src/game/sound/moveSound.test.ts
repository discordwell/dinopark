/**
 * Sound nine: the move heard (R148, R150). The screen's queue of cards and its chat, driven as moveScreen.ts drives
 * them (core's stepMove, the builder's shownLines): every card and line has its own sound, in the order it comes.
 */
import { describe, expect, it } from 'vitest'
import type { SoundName } from '../../contract/view.ts'
import { MOVE_SOUND } from '../../core/data/sound.ts'
import type { MoveLineId } from '../../core/data/theMove.ts'
import { moveStart, stepMove, type MoveInput, type MoveState } from '../../core/frontback/move.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { DAY_SOUNDS } from '../../soundpage/day.ts'
import { shownLines } from '../move/moveView.ts'
import { moveSoundsFor, type MoveFrame } from './moveSound.ts'

/** The move's screen, headless: its state, its queue of cards, a ticket; each change heard as the page would hear it. */
function screen(cashM?: number) {
  const start = moveStart(parkAtRound(1, 'follower', 3))
  let state: MoveState = cashM === undefined ? start : { ...start, park: { ...start.park, cashM } }
  const cards: MoveLineId[] = shownLines(state.said).cards.map((c) => c.id)
  let refused = false
  let last: MoveFrame | null = null
  const frame = (): { sound: SoundName; after: number }[] => {
    const now: MoveFrame = { state, front: cards[0] ?? null, refused }
    const cues = moveSoundsFor(last, now)
    last = now
    return cues.map((c) => ({ sound: c.sound, after: c.after ?? 0 }))
  }
  const names = () => frame().map((c) => c.sound)
  return {
    frame,
    names,
    input(i: MoveInput) {
      const out = stepMove(state, i)
      if (!out.ok) {
        refused = true
        return names()
      }
      state = out.state
      cards.push(...shownLines(out.heard).cards.map((c) => c.id))
      return names()
    },
    read() {
      cards.shift()
      return names()
    },
    get state() {
      return state
    },
  }
}

describe('the move heard (sound nine)', () => {
  it('sounds each card as it comes to the front, and the last put away', () => {
    const s = screen()
    expect(s.names()).toEqual(['move.good'])
    expect(s.read()).toEqual(['move.bad'])
    // R156 (the builder's 3512c2c3): his clock sentence is a note; the screen fronts the notice's card in its place, id 'clock'.
    expect(s.read()).toEqual(['move.clock'])
    expect(s.names()).toEqual([])
    // The notice put away at month 0 brings the assistant's options line: his bloop.
    expect(s.read()).toEqual(['advisor.say'])
  })

  // Sound ten (the builder, 10:44Z, R156): the clock's notice put away at month 0 is when the assistant says he is
  // looking for options, a chat line with no id: his bloop, not the card put away.
  it("hears the assistant's options line as the clock's notice is put away at month 0", () => {
    const { state } = screen()
    expect(moveSoundsFor({ state, front: 'clock', refused: false }, { state, front: null, refused: false }).map((c) => c.sound)).toEqual(['advisor.say'])
    const later = { ...state, month: 1 }
    expect(moveSoundsFor({ state: later, front: 'clock', refused: false }, { state: later, front: null, refused: false }).map((c) => c.sound)).toEqual(['ui.card'])
  })

  // Sound ten (the builder, 10:44Z): the noDice line's picture presses the Ministry's seal on the notice 0.6 s after it.
  it("presses the seal MOVE_SOUND.sealSeconds after the assistant's noDice line", () => {
    const { state } = screen()
    const said = { ...state, month: 1, said: [...state.said, 'noDice' as const] }
    const out = moveSoundsFor({ state, front: null, refused: false }, { state: said, front: null, refused: false })
    expect(out.map((c) => [c.sound, c.after ?? 0])).toEqual([
      ['park.month', 0],
      ['advisor.say', MOVE_SOUND.gapSeconds],
      ['move.seal', MOVE_SOUND.gapSeconds + MOVE_SOUND.sealSeconds],
    ])
  })

  it('turns the month, pays the lobbyists, says the assistant\'s lines, and names the island before the move', () => {
    const s = screen()
    s.names()
    while (s.read().length) continue
    expect(s.input({ type: 'month' })).toEqual(['park.month', 'advisor.say'])
    expect(s.input({ type: 'lobby' })).toEqual(['move.lobby'])
    expect(s.input({ type: 'month' })).toEqual(['park.month', 'advisor.say', 'move.seal'])
    const heard: SoundName[] = []
    while (!s.state.said.includes('lease')) heard.push(...s.input({ type: 'month' }))
    // The lease said and the resorts card up on one frame: one after the other, the lease first.
    expect(heard.slice(-3)).toEqual(['park.month', 'move.lease', 'move.island'])
    expect(s.read()).toEqual(['ui.card'])
    expect(s.input({ type: 'move' })).toEqual(['ui.letter'])
  })

  it('spaces what one frame changes, in the order it happened', () => {
    const { state } = screen()
    const out = moveSoundsFor({ state, front: null, refused: false }, { state: { ...state, month: 1, paid: 1 }, front: 'clock', refused: true })
    expect(out.map((c) => c.sound)).toEqual(['park.month', 'move.lobby', 'move.clock', 'ui.refuse'])
    expect(out.map((c) => c.after ?? 0)).toEqual([0, 1, 2, 3].map((i) => i * MOVE_SOUND.gapSeconds))
  })

  it('refuses the lobbyists unaffordable with the hand\'s refusal', () => {
    const s = screen(0)
    s.names()
    expect(s.input({ type: 'lobby' })).toEqual(['ui.refuse'])
  })

  // Sound fourteen (stranger Y, whole-y: the closure year's dead click on a pen "makes no sound at all").
  it('answers each click that lands on nothing with the refusal, and only those', () => {
    const start = moveStart(parkAtRound(1, 'follower', 3))
    const frame = (dead: number): MoveFrame => ({ state: start, front: null, refused: false, dead })
    expect(moveSoundsFor(frame(0), frame(1)).map((c) => c.sound)).toEqual(['ui.refuse'])
    expect(moveSoundsFor(frame(1), frame(1))).toEqual([])
    expect(moveSoundsFor(frame(1), frame(2)).map((c) => c.sound)).toEqual(['ui.refuse'])
  })

  it('plays only sounds measured in the day table', () => {
    const rows = new Set(DAY_SOUNDS.map((r) => r.sound))
    const s = screen()
    const all = new Set<SoundName>(s.names())
    for (let i = 0; i < 40 && !s.state.moved; i++) {
      for (const n of s.read()) all.add(n)
      for (const n of s.input({ type: i === 1 ? 'lobby' : 'month' })) all.add(n)
    }
    expect(s.state.moved).not.toBeNull()
    for (const n of all) expect(rows, n).toContain(n)
  })
})

