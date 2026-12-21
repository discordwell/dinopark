/**
 * R207 (the coordinating session's, 2026-12-21; night-step-31 to -33: "The pistol and its 5 rounds never showed again. I
 * never found how to switch back."): taking the rifle keeps the pistol and its rounds; the gun in hand empty, the hands
 * change to the other by themselves; a rack fills the slung rifle and leaves the hands as they are while the pistol in
 * them has rounds; the rounds of both guns are in the view.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { Gun } from '../../contract/way.ts'
import { advanceBreach } from '../acts/breach.ts'
import { AMMO } from '../data/breach.ts'
import { PISTOL } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { rackRoom } from './hands.ts'
import { withWay } from './mapNight.ts'
import { rackPoint } from './power.ts'

function step(act: BreachAct, input: FirstPersonInput) {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

/** The compact park's map's night, out of the checkpoint's scene with the pistol and the map. */
const out = ((): BreachAct => {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * TICK_HZ) throw new Error('the opening did not end')
    act = step(act, { ...IDLE_INPUT, moveZ: 1 }).act
  }
  return act
})()

/** `out` with `gun` in hand holding `rounds`, and `slung` (a gun and its rounds) or none. */
function holding(gun: Gun, rounds: number, slung?: { gun: Gun; rounds: number }): BreachAct {
  const b = out.breach
  const { holstered: _none, ...night } = b.mapNight!
  const mapNight = slung === undefined ? { ...night, gun } : { ...night, gun, holstered: slung }
  return { ...out, breach: { ...b, armed: true, rounds, mapNight, player: { ...b.player, cooldown: 0 } } }
}

/** Ticks from `act` with `input` first and nothing after, every event with its tick counted from the first. */
function run(act: BreachAct, input: FirstPersonInput, ticks: number) {
  const events: { at: number; e: GameEvent }[] = []
  let now = act
  for (let i = 0; i < ticks; i++) {
    const s = step(now, i === 0 ? input : IDLE_INPUT)
    for (const e of s.events) events.push({ at: i, e })
    now = s.act
  }
  return { act: now, events, kinds: (...kinds: string[]) => events.filter(({ e }) => kinds.includes(e.kind)) }
}

const hands = (b: BreachState) => ({ gun: b.mapNight?.gun, rounds: b.rounds, slung: b.mapNight?.holstered })
const fire = { ...IDLE_INPUT, fire: true }
const SHOT_TICKS = Math.round(AMMO.fireSeconds * TICK_HZ)

describe('R207: the hands change to the loaded gun by themselves', () => {
  it('fires the rifle empty and, as its shot is over, holds the pistol with its rounds: no press, no dry click', () => {
    const r = run(holding('rifle', 1, { gun: 'pistol', rounds: 5 }), fire, SHOT_TICKS + 3)
    expect(r.kinds('shot', 'drawn', 'dryFire').map(({ at, e }) => [at, e.kind])).toEqual([[0, 'shot'], [SHOT_TICKS, 'drawn']])
    expect(r.kinds('drawn')[0]!.e).toEqual({ kind: 'drawn', gun: 'pistol', rounds: 5 })
    expect(hands(r.act.breach)).toEqual({ gun: 'pistol', rounds: 5, slung: { gun: 'rifle', rounds: 0 } })
  })

  it('keeps the empty rifle in the hands through its last shot, so the shot is seen and heard as the rifle\'s', () => {
    const r = run(holding('rifle', 1, { gun: 'pistol', rounds: 5 }), fire, SHOT_TICKS)
    expect(r.kinds('shot')[0]!.e).toMatchObject({ gun: 'rifle', rounds: 0 })
    expect(hands(r.act.breach)).toEqual({ gun: 'rifle', rounds: 0, slung: { gun: 'pistol', rounds: 5 } })
  })

  it('fires the pistol empty and takes the slung rifle that a rack has filled', () => {
    const r = run(holding('pistol', 1, { gun: 'rifle', rounds: 4 }), fire, SHOT_TICKS + 1)
    expect(r.kinds('drawn').map(({ e }) => e)).toEqual([{ kind: 'drawn', gun: 'rifle', rounds: 4 }])
    expect(hands(r.act.breach)).toEqual({ gun: 'rifle', rounds: 4, slung: { gun: 'pistol', rounds: 0 } })
  })

  it('changes nothing with both guns empty: a press is a dry click', () => {
    const r = run(holding('rifle', 0, { gun: 'pistol', rounds: 0 }), fire, 3)
    expect(r.kinds('shot', 'drawn', 'dryFire').map(({ e }) => e.kind)).toEqual(['dryFire'])
    expect(hands(r.act.breach)).toEqual({ gun: 'rifle', rounds: 0, slung: { gun: 'pistol', rounds: 0 } })
  })

  it('changes nothing while the gun in hand has rounds, however many the other holds', () => {
    const r = run(holding('pistol', 2, { gun: 'rifle', rounds: 12 }), IDLE_INPUT, 30)
    expect(r.kinds('drawn')).toEqual([])
    expect(hands(r.act.breach).gun).toBe('pistol')
  })
})

describe('R207: a rack fills the rifle and leaves the loaded pistol in the hands', () => {
  const station = out.level.stations.find((s) => s.rounds > 0)!
  const atRack = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: rackPoint(act.level, station.cell), inside: null } } })
  const take = { ...IDLE_INPUT, use: true }

  it('the first rifle: the hands take it, and the pistol is slung with its rounds', () => {
    const r = run(atRack(holding('pistol', 5)), take, 1)
    expect(hands(r.act.breach)).toEqual({ gun: 'rifle', rounds: Math.min(station.rounds, AMMO.doorRifle.holds), slung: { gun: 'pistol', rounds: 5 } })
  })

  it('holding the pistol with rounds, the rack goes into the slung rifle and the hands stay on the pistol', () => {
    const r = run(atRack(holding('pistol', 3, { gun: 'rifle', rounds: 0 })), take, 1)
    expect(r.kinds('drawn')).toEqual([])
    expect(r.kinds('refilled').map(({ e }) => e)).toEqual([{ kind: 'refilled', rounds: station.rounds, taken: station.rounds }])
    expect(hands(r.act.breach)).toEqual({ gun: 'pistol', rounds: 3, slung: { gun: 'rifle', rounds: station.rounds } })
  })

  it('holding the pistol empty, the hands take the rifle with the rack\'s rounds', () => {
    const r = run(atRack(holding('pistol', 0, { gun: 'rifle', rounds: 0 })), take, 1)
    expect(hands(r.act.breach)).toEqual({ gun: 'rifle', rounds: station.rounds, slung: { gun: 'pistol', rounds: 0 } })
  })

  it('refuses the rack when the slung rifle is full, and says how much room a rack has', () => {
    const full = atRack(holding('pistol', 3, { gun: 'rifle', rounds: AMMO.doorRifle.holds }))
    expect(rackRoom(full.breach)).toBe(0)
    expect(rackRoom(holding('pistol', 3, { gun: 'rifle', rounds: 2 }).breach)).toBe(AMMO.doorRifle.holds - 2)
    expect(rackRoom(holding('pistol', 3).breach)).toBe(AMMO.doorRifle.holds)
    const r = run(full, take, 1)
    expect(r.kinds('rifleFull', 'refilled').map(({ e }) => e.kind)).toEqual(['rifleFull'])
    expect(hands(r.act.breach)).toEqual(hands(full.breach))
  })
})

describe("R207: the view carries both guns' rounds", () => {
  it('the gun in hand as ever, and the slung one with what it holds', () => {
    const hud = breachView(holding('rifle', 2, { gun: 'pistol', rounds: 5 }), []).hud
    expect([hud.rounds, hud.roundsMax, hud.holstered]).toEqual([2, AMMO.doorRifle.holds, { gun: 'pistol', rounds: 5, max: PISTOL.holds }])
    const swapped = breachView(holding('pistol', 5, { gun: 'rifle', rounds: 0 }), []).hud
    expect([swapped.rounds, swapped.roundsMax, swapped.holstered]).toEqual([5, PISTOL.holds, { gun: 'rifle', rounds: 0, max: AMMO.doorRifle.holds }])
    expect(breachView(holding('pistol', 7), []).hud.holstered).toBeUndefined()
  })
})
