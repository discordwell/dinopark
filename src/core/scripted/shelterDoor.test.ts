// Found in round twenty (the whole-run suite: the thrill-seeker's skilled night of seed 20261217 never ended once
// racks kept what the rifle had no room for). The last socket's siren sends the big one to the shelter's door, where
// it waits `BIG_ONE.doorWaitSeconds` and goes home. With one round and no rack left the player could not turn it; it
// waited in its station only while the big one was within `BOT.bigOneWaitMetres`, so it walked out at once toward the
// door, met the charge three cells short, ran back to the station, and the big one went back to the door to wait
// afresh: the same strike every 2.5 minutes for 200 minutes. Short of the rounds to turn it, the bot now waits inside
// until it has gone home, then walks in.
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { advanceGame } from '../game.ts'
import { cellCentreWorld } from '../ids.ts'
import { BIG_ONE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { BOT } from '../data/bot.ts'
import { refugeDark } from '../breach/power.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { doorNight } from '../../../tools/night-lead.ts'
import { FRESH_MIND, nextBreachStep } from './breachBot.ts'

describe('dry at the siren, the big one at the shelter door', () => {
  it('the skilled player waits in its station until the big one goes home, then walks in', () => {
    const door = doorNight('compact', 1)
    const { level } = door
    const m = level.cellWorldMetres
    const relaysOn = level.relays.map(() => true)
    // The lit station nearest the shelter's door that is a cell past the 40 m it used to wait for (a station's room is
    // walked toward its door within the 40 m).
    const step = cellCentreWorld(level.strongpointStep, m)
    const far = (c: SiteCell): number => Math.hypot(cellCentreWorld(c, m).x - step.x, cellCentreWorld(c, m).z - step.z)
    const station = level.stations.map((s) => s.cell).filter((c) => !refugeDark(level, relaysOn, c) && far(c) > BOT.bigOneWaitMetres + m).sort((x, y) => far(x) - far(y))[0]
    if (station === undefined) throw new Error('no lit station')
    const at = cellCentreWorld(station, m)
    // It has just lost you at the station's door (r91: a charge ends when you step inside) and goes back to the shelter's.
    const lost = { x: at.x + ((step.x - at.x) / far(station)) * m, z: at.z + ((step.z - at.z) / far(station)) * m }
    const b = door.breach
    let state: GameState = {
      ...door,
      level: { ...level, bigOne: level.bigOne ?? { pen: level.headline.pen, species: level.headline.species } },
      breach: {
        ...b,
        phase: 'crossing',
        opening: null,
        armed: true,
        rounds: BIG_ONE.hitsToTurn - 2,
        relaysOn,
        racksTaken: level.stations.map((s) => s.cell),
        player: { ...b.player, at, inside: station },
        headline: { ...b.headline, phase: 'called', at: lost, goal: step, siren: true, unseenFor: 0 },
      },
    } as BreachAct
    let mind = FRESH_MIND
    let wentHome = -1
    let left = -1
    for (let t = 0; t < 6 * 60 * TICK_HZ && state.act === 'breach'; t++) {
      const s: BreachAct = state
      if (wentHome < 0 && s.breach.headline.phase === 'away') wentHome = t
      if (left < 0 && s.breach.player.inside !== station) left = t
      const next = nextBreachStep(s, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
      mind = next.mind
      const advanced = advanceGame(s, { act: 'breach', input: next.input })
      if (!advanced.ok) throw new Error(JSON.stringify(advanced.refusal))
      state = advanced.state
    }
    expect(wentHome, 'the big one never left the door').toBeGreaterThan(0)
    expect(left, `left the station at ${left / TICK_HZ} s, the big one at the door until ${wentHome / TICK_HZ} s`).toBeGreaterThanOrEqual(wentHome)
    expect(state.act === 'breach' ? `still in the night: ${state.breach.phase} at ${JSON.stringify(state.breach.player.at)} hl ${state.breach.headline.phase} reloads ${state.breach.reloads} station ${JSON.stringify(at)} step ${JSON.stringify(step)}` : state.act).toBe('ending')
  }, 120_000)
})
