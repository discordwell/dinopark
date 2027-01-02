/**
 * The demo animal's first view. Making an animal seen must show a gain (R66, R76): the builder's
 * frame notes/play/builder/8-walk/02-platform-brings-its-path-after.jpg (trunk 3b9d446) showed the
 * demo stegosaurus's platform at "Value -$6.2M" (the ticket of $30 plus $1 per point of appeal; R83's
 * one price fixed it), and a lone gallimimus demo read -$10.4M (a $4M base running cost it did not
 * cover). And R78: Series A opens with the demo platform's path laid, so the demo pen is seen from
 * its first frame: a fourth stranger's demo pen read "unseen" beside its own platform until a later
 * platform's path happened to pass it (notes/play/fourth-half 06; the builder lane's 22:43Z ask).
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import { PARTS } from '../data/parts.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import type { Persona } from '../scripted/personas.ts'
import { personaInput } from '../scripted/run.ts'
import { shownValue } from './shown.ts'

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

describe('Series A opens with the demo seen', () => {
  for (const [persona, species] of [['careful', 'stegosaurus'], ['thrillSeeker', 'stegosaurus'], ['followerLinear', 'gallimimus']] as const) {
    it(`${persona}: the ${species} demo has a walk to its platform, nobody unseen, and seeing it gained on keeping it out of sight`, () => {
      const { park, risk } = seriesAStart(persona, 1)
      expect(park.pens.map((p) => p.species)).toEqual([species])
      expect(park.walk.length).toBeGreaterThan(0)
      const shown = shownValue(park, risk)
      expect(shown.outOfSightM).toBe(0)
      // The same park without the path, its money back: the demo out of sight, counted at what it cost.
      const pathM = new Set(park.walk).size * (PARTS.path.cost.per === 'cell' ? PARTS.path.cost.costM : 0)
      const unseen = shownValue({ ...park, walk: [], stops: [], spentM: park.spentM - pathM }, risk)
      expect(unseen.outOfSightM).toBeGreaterThan(0)
      expect(shown.valueM).toBeGreaterThan(unseen.valueM)
    }, 60_000)
  }
})
