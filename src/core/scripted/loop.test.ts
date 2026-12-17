/**
 * R85: a loop is a choice worth making. Joining two parts of the walk with the walk tool shows a
 * gain in the hand before the click, small beside an animal and never needed to open; the scripted
 * sprawling first-timer makes loops and the linear one does not, so they build different parks.
 */
import { describe, expect, it } from 'vitest'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { BuildAct, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { BONUS } from '../data/economy.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { walkCheck } from '../park/facts.ts'
import { deadEnds, joinedWalk, walkedAgain } from '../park/loop.ts'
import { ratePark } from '../ratings/rate.ts'
import { valueChange } from '../ratings/valueChange.ts'
import { nextFirstTimerInput } from './firstTimerBot.ts'
import { FOLLOWERS, type Follower } from './personas.ts'
import { personaInput } from './run.ts'

/** Each case plays a first-timer's seed act and Series A, weighing every move the hand offers. */
const SLOW = 240_000

interface Seen {
  readonly state: BuildAct
  readonly command: BuilderCommand
}

/** The first-timer's Series A on `seed`, to the opening: every walk command it made, with the state before it. */
function seriesA(follower: Follower, seed: number): { walks: Seen[]; opened: BuildAct | null } {
  let state: GameState = newGame(seedOf(seed))
  const walks: Seen[] = []
  for (let i = 0; i < 5_000 && state.act !== 'operations'; i++) {
    let input
    if (state.act === 'seed' || state.act === 'build') {
      const next = nextFirstTimerInput(state, FOLLOWERS[follower].follower)
      input = next && { act: state.act, input: next }
    } else input = personaInput(state, follower)
    if (!input) break
    if (state.act === 'build' && input.act === 'build' && input.input.kind === 'command') {
      const command = input.input.command
      if (command.kind === 'extendWalk') walks.push({ state, command })
      if (command.kind === 'openPark') return { walks, opened: state }
    }
    const next = advanceGame(state, input as never)
    if (!next.ok) break
    state = next.state
  }
  return { walks, opened: null }
}

describe('R85: a loop', () => {
  it(
    'the sprawling first-timer joins two parts of its walk: a gain in the hand first, small beside an animal, never needed to open',
    () => {
      for (const seed of [1, 3]) {
        const { walks, opened } = seriesA('followerSprawling', seed)
        expect(opened, `seed ${seed} opened`).not.toBeNull()
        const joins = walks.filter(({ state, command }) => command.kind === 'extendWalk' && joinedWalk(state.park, command.cells) !== null)
        expect(joins.length, `seed ${seed} joins`).toBeGreaterThan(0)
        for (const { state, command } of joins) {
          const { park, risk } = state
          // Never needed: the park could open as it stood.
          expect(checkCommand(park, risk, { kind: 'openPark' }, state.round).ok).toBe(true)
          const applied = applyCommand(park, risk, command, state.round)
          if (!('park' in applied)) throw new Error('join refused')
          const after = applied.park
          // The walk is whole, keeps every cell it had and the new ones, and is walked back less.
          expect(walkCheck(after).ok).toBe(true)
          expect(park.walk.every((c) => after.walk.includes(c))).toBe(true)
          expect(walkedAgain(after.walk)).toBeLessThan(walkedAgain(park.walk))
          // The hand shows the gain before the click, with its cause.
          const hand = valueChange(park, risk, command, after, applied.risk)
          expect(hand.cause).toBe('loop')
          expect(hand.deltaM).toBeGreaterThan(0)
          // Small beside an animal: under a tenth of what the park's animals are worth to it.
          expect(hand.deltaM).toBeLessThan(ratePark(park, risk).valuationM / 10)
          // r27b in the thrill's breakdown, before and after.
          for (const p of [park, after]) {
            const term = ratePark(p, risk).breakdown.find((l) => l.label === 'Thrill')?.factors.find((f) => f.label.endsWith('cells walked again'))
            expect(term?.value).toBeCloseTo(-walkedAgain(p.walk) * BONUS.walkBackThrill, 9)
          }
        }
      }
    },
    SLOW,
  )

  it(
    'the linear first-timer makes no loop, so the two build different walks',
    () => {
      const linear = seriesA('followerLinear', 1)
      const sprawling = seriesA('followerSprawling', 1)
      expect(linear.walks.filter(({ state, command }) => command.kind === 'extendWalk' && joinedWalk(state.park, command.cells) !== null)).toHaveLength(0)
      const walkOf = (r: { opened: BuildAct | null }): readonly SiteCell[] => r.opened?.park.walk ?? []
      expect(walkedAgain(walkOf(sprawling))).toBeLessThan(walkedAgain(walkOf(linear)))
    },
    SLOW,
  )

  it('r27b: each cell walked again costs BONUS.walkBackThrill, and a spur is a dead end', () => {
    const walk = [1, 2, 3, 2, 1].map((c) => c as SiteCell)
    expect(walkedAgain(walk)).toBe(2)
    expect(deadEnds(walk)).toEqual([2])
    expect(walkedAgain([1, 2, 3, 4].map((c) => c as SiteCell))).toBe(0)
  })
})
