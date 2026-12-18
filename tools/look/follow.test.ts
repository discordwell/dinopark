import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { keycapLine } from '../../src/core/view/keycaps.ts'
import { follow, start } from './follow.ts'

const NIGHTS = ['compact', 'exposed', 'sprawling', 'cut'] as const

/**
 * Whether something happens for a person standing at `at`: E's keycap on the lever (round fifteen: with keys the help
 * line says nothing, the keycap is the prompt), a station's door taking you in, or the strongpoint answering E.
 */
function happens(night: BreachAct, kind: 'relay' | 'station' | 'goal', at: { x: number; z: number }): boolean {
  const b = { ...night.breach, actors: [], player: { ...night.breach.player, at, walkedMetres: 100 } }
  const act = { ...night, breach: b }
  if (kind === 'relay') return keycapLine(act) === 'Hold E'
  const next = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, use: true } })
  if (!next.ok || next.state.act !== 'breach') return next.ok
  const after = next.state.breach
  return after.player.inside !== null || next.events.some((e) => e.kind === 'doorBarred' || e.kind === 'stationDead' || e.kind === 'refilled' || e.kind === 'saved')
}

// Round twelve, R126 (a) with its addition of 12:46Z, found by stranger H (docs/play/breach-h, finding 6): "the
// waypoint chevron often sat over empty ground or behind a wall, and I ran past it again and again with no
// prompt"; round eleven's V hung over the walk's next bend and over the strongpoint's middle, ten metres inside
// its walls.
describe('the V stands only where something can be done', () => {
  it.each(NIGHTS)('on %s, within a metre of where a person can stand and have E or a door answer', async (name) => {
    const night = await start(name)
    const blocks = night.level.geometry.colliders.filter((c) => c.blocksMove)
    const leads = breachView(night, []).hud.map!.leads!
    expect(leads.length).toBeGreaterThan(2)
    for (const place of leads) {
      // Round the V's place on rings 0.1 m apart: the nearest point a person of the rules' size can stand at all
      // (the thing's own body keeps you off it), and the nearest where something happens. E must answer at the thing.
      let stand = Infinity
      let answered = Infinity
      for (let r = 0; r <= 4 && answered === Infinity; r += 0.1) {
        const n = Math.max(1, Math.round(r * 40))
        for (let k = 0; k < n; k++) {
          const at = { x: place.at.x + Math.cos((k / n) * 2 * Math.PI) * r, z: place.at.z + Math.sin((k / n) * 2 * Math.PI) * r }
          if (blocks.some((c) => signedDistance(c.shape, at).distance < PLAYER.radius)) continue
          stand = Math.min(stand, r)
          if (happens(night, place.kind, at)) {
            answered = r
            break
          }
        }
      }
      expect(answered - stand, `${name} ${place.kind} at ${place.at.x.toFixed(1)},${place.at.z.toFixed(1)}`).toBeLessThanOrEqual(1)
    }
  }, 120_000)

  // Walked as H did: follow only the chevron, with the view level, from the door to the ending.
  it.each(NIGHTS)('on %s, a walker that follows only the lead never stands under the V with nothing happening, never stops on the way, and ends the night', async (name) => {
    const f = await follow(name)
    expect(f, f.reached.join(', ')).toMatchObject({ under: 0, stuck: 0, ended: true })
  }, 240_000)
})
