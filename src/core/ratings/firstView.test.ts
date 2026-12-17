/**
 * The builder's frame docs/play/builder/8-walk/02-platform-brings-its-path-after.jpg (trunk 3b9d446,
 * 2026-12-17): at the start of Series A, the hand holding a viewing point for the demo stegosaurus,
 * "unseen", said "Value -$6.2M, walk done". Making an animal seen must show a gain (R66, R76). The
 * cause was the ticket of $30 plus $1 per point of appeal: a one-animal park paid $40 a head and
 * did not cover its running costs; R83's one price does.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand } from '../park/commands.ts'
import { neighbours, penCells } from '../park/footprint.ts'
import type { Persona } from '../scripted/personas.ts'
import { personaInput } from '../scripted/run.ts'
import { valueChange } from './valueChange.ts'

function seriesAStart(persona: Persona, seed: number): BuildAct {
  let state: GameState = newGame(seedOf(seed))
  for (let i = 0; i < 2_000 && !(state.act === 'build' && state.round === 'seriesA'); i++) {
    const input = personaInput(state, persona)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
  }
  if (state.act !== 'build') throw new Error(`${persona} ${seed}: no Series A`)
  return state
}

describe('a first view of the unseen demo gallimimus', () => {
  it('the advisor follower: a lone gallimimus made seen shows a gain in the hand (it showed -$10.4M)', () => {
    const state = seriesAStart('followerLinear', 1)
    const { park, risk } = state
    const pen = park.pens[0]
    if (!pen || pen.species !== 'gallimimus' || park.pens.length !== 1) throw new Error('the demo is no longer a lone gallimimus')
    const inside = new Set(penCells(pen))
    const ring = [...new Set(penCells(pen).flatMap((c) => neighbours(c)))].filter((c) => !inside.has(c))
    const hands = ring.flatMap((cell) => {
      const command = { kind: 'placeView', pen: pen.id, view: 'platform', cell } as const
      const applied = applyCommand(park, risk, command, 'seriesA')
      return 'park' in applied ? [{ cost: applied.park.spentM - park.spentM, hand: valueChange(park, risk, command, applied.park, applied.risk) }] : []
    })
    const cheapest = [...hands].sort((a, b) => a.cost - b.cost)[0]
    expect(cheapest?.hand.deltaM).toBeGreaterThan(0)
  }, 60_000)
})

describe('a first view of the unseen demo stegosaurus', () => {
  for (const persona of ['careful', 'thrillSeeker'] as const) {
    it(`${persona}: the nearest platform at its fence shows a gain in the hand; a far one that loses says "long walk"`, () => {
      const state = seriesAStart(persona, 1)
      const { park, risk } = state
      const pen = park.pens[0]
      if (!pen || pen.species !== 'stegosaurus') throw new Error('the demo is no longer a stegosaurus')
      expect(park.walk).toHaveLength(0)
      const inside = new Set(penCells(pen))
      const ring = [...new Set(penCells(pen).flatMap((c) => neighbours(c)))].filter((c) => !inside.has(c))
      const hands = ring.flatMap((cell) => {
        const command = { kind: 'placeView', pen: pen.id, view: 'platform', cell } as const
        const applied = applyCommand(park, risk, command, 'seriesA')
        if (!('park' in applied)) return []
        return [{ cell, cost: applied.park.spentM - park.spentM, hand: valueChange(park, risk, command, applied.park, applied.risk) }]
      })
      expect(hands.length).toBeGreaterThan(0)
      // The cheapest platform (the shortest path) gains, and most cells do.
      const cheapest = [...hands].sort((a, b) => a.cost - b.cost)[0]
      expect(cheapest?.hand.deltaM).toBeGreaterThan(0)
      expect(cheapest?.hand.cause).toBe('walkDone')
      expect(hands.filter((h) => h.hand.deltaM > 0).length).toBeGreaterThan(hands.length / 2)
      // A cell on the far side brings a walk long enough to drag (r27): the hand says so, not "walk done".
      for (const h of hands) if (h.hand.deltaM < 0) expect(h.hand.cause, `cell ${h.cell}`).toBe('longWalk')
    }, 60_000)
  }
})
