/**
 * R129 (5) (2026-12-18), "nobody waits on the way to the first rifle". Stranger H (build af147f5c) ran
 * as the opening had taught, and R60's sentry pack on the walk from the door to the first rifle's
 * station took him three times, unarmed. Until the player holds a rifle no pack stands within its own
 * warning distance of the lead's way there; and a screen player who sprints everywhere, as a frightened
 * person does, holds the rifle before anything kills it. (Round ten's sprawling night: the frightened
 * player woke the sentry on that way and hid unarmed in a dark refuge for 15 minutes.)
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../contract/game.ts'
import type { Seed, SiteCell } from '../contract/ids.ts'
import type { BreachLevel } from '../contract/level.ts'
import { HUNTER_SIGHT } from '../core/data/animals.ts'
import { TICK_HZ } from '../core/data/scale.ts'
import { nightOf } from '../core/frontback/night.ts'
import { parkAtRound } from '../core/frontback/play.ts'
import { advanceGame } from '../core/game.ts'
import { distance, type Vec2 } from '../core/geom/vec2.ts'
import { cellCentreWorld } from '../core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../core/scripted/breachBot.ts'
import { cutAt } from '../core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../core/testing/night.ts'
import { REFERENCE_PARK_NAMES } from '../core/testing/referenceParks.ts'
import { buildReferencePark } from '../../tools/test-door/parks.ts'

const nights: readonly { readonly name: string; readonly act: () => BreachAct }[] = [
  ...REFERENCE_PARK_NAMES.map((name) => ({ name, act: () => cutAt(buildReferencePark(name)).act })),
  ...[1, 30, 60].map((seed) => ({ name: `follower seed ${seed} at round 6`, act: () => nightOf(parkAtRound(seed, 'follower', 6), seed as Seed).act })),
]

/** The gap from `p` to the segment from `a` to `b`. */
function gap(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = dx * dx + dz * dz
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len))
  return distance(p, { x: a.x + t * dx, z: a.z + t * dz })
}

/** The way to the first rifle: the tour's cells from the door to its station, and the straight lines door, lead relay, station. */
function firstWay(level: BreachLevel): Vec2[][] {
  const station = level.firstRifle as SiteCell
  const lead = level.relays.find((r) => r.kind === 'lead')
  const cells = level.tour.cells.slice(0, level.tour.cells.indexOf(station) + 1)
  const m = level.cellWorldMetres
  return [cells, [level.door, ...(lead ? [lead.cell] : []), station]].map((line) => line.map((c) => cellCentreWorld(c, m)))
}

describe('R129 (5): nobody waits on the way to the first rifle', () => {
  it.each(nights)('no hunter pack feeds within its warning distance of the way: $name', ({ act }) => {
    const level = act().level
    expect(level.firstRifle).toBeDefined()
    const lines = firstWay(level)
    for (const p of level.packs.filter((x) => x.species !== 'compy')) {
      const at = cellCentreWorld(p.cell, level.cellWorldMetres)
      const near = Math.min(...lines.flatMap((line) => line.slice(1).map((b, i) => gap(at, line[i] as Vec2, b))))
      expect(near, `pack ${p.id} (${p.species})`).toBeGreaterThanOrEqual(HUNTER_SIGHT.litMetres)
    }
  }, 120_000)

  it.each(nights)('a frightened screen player (it sprints everywhere) holds the rifle before its first death: $name', ({ act }) => {
    let state: GameState = act()
    let mind: BotMind = FRESH_MIND
    // Five minutes of night is more than any of these walks needs (round eleven: 34 to 158 s).
    for (let i = 0; i < 5 * 60 * TICK_HZ && state.act === 'breach' && !state.breach.armed; i++) {
      const step = nextBreachStep(state, NIGHT_PLAYERS.frightened, 'escape', 'frightened', mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      state = next.state
      // Round twelve: deaths are the player's hits (BreachState.deaths went with the reloads).
      if (state.act === 'breach') expect(state.breach.hits.filter((h) => h.takenBy === 'player'), 'died unarmed').toEqual([])
    }
    expect(state.act === 'breach' && state.breach.armed).toBe(true)
  }, 240_000)
})
