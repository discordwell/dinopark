/**
 * R135 (1) (2026-12-18): "A shot goes where the sight points, up and down as well as across." The feel lane found
 * that a round fired at the sky above a raptor killed it while the tracer, drawn true, flew over its back. Each
 * case is one tick of the whole core (advanceBreach) with the rifle ready, one raptor `metres` east of you.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type ActorAttention, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, PLAYER, SHOT_RADIUS } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { IGNORING } from './animals/step.ts'
import { spawnActors } from './animals/spawn.ts'
import { bodyMeets, spineOf } from './shot.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const you = corridorPoint(9, 10)
const EAST = -Math.PI / 2
/** The raptor as drawn (asset animal.velociraptor): 1.52 m to the top of its back. */
const RAPTOR_TOP = 1.52

/** One shot at a raptor `metres` east in `mode`, the sight `up` metres above the ground where it stands and `wide` degrees left of it. */
function shot(metres: number, mode: Actor['mode'], up: number, opts: { wide?: number; attention?: ActorAttention } = {}): boolean {
  const s = corridorBreachState(level)
  const raptor = { ...spawnActors(level)[0]!, at: { x: you.x + metres, z: you.z }, mode, timer: 0.5 }
  const breach: BreachState = {
    ...s,
    armed: true,
    rounds: 10,
    withYou: [],
    player: { ...s.player, at: you, yaw: EAST + ((opts.wide ?? 0) * Math.PI) / 180, pitch: Math.atan2(up - PLAYER.eyeHeight, metres) },
    actors: [raptor],
    attention: [opts.attention ?? HOSTILE],
  }
  const act: BreachAct = { version: 1, seed: seedOf(7), act: 'breach', park, risk, level, breach }
  const next = advanceBreach(act, { ...IDLE_INPUT, fire: true })
  if (!next.ok) throw new Error('refused')
  const e = next.events.find((x) => x.kind === 'shot')
  if (e?.kind !== 'shot') throw new Error('no shot')
  return e.hit !== null
}

const RANGES = [5, 20, 40] as const

describe('R135 (1): the shot reads the sight’s height', () => {
  it.each(RANGES)('a round at the sky above a raptor at %i m misses it', (metres) => {
    expect(shot(metres, 'stalk', RAPTOR_TOP + 0.5)).toBe(false)
    expect(shot(metres, 'stalk', RAPTOR_TOP + 2)).toBe(false)
  })

  // R135 (3): the eye is 0.13 m over a raptor's back, and nobody sees that gap in the dark.
  it.each(RANGES)('the sight held level meets a raptor on level ground at %i m', (metres) => {
    expect(shot(metres, 'stalk', PLAYER.eyeHeight)).toBe(true)
  })

  it('a round into the ground short of a raptor misses it', () => {
    expect(shot(20, 'stalk', -1)).toBe(false)
  })

  for (const mode of ['alert', 'stalk', 'crouch', 'leap'] as const) {
    it.each(RANGES)(`a round on its body hits a raptor in ${mode} at %i m: its middle, its back and its legs`, (metres) => {
      const raptor = { ...spawnActors(level)[0]!, mode }
      const spine = spineOf(raptor)
      expect(shot(metres, mode, (spine.low + spine.high) / 2)).toBe(true)
      expect(shot(metres, mode, spine.high + 0.3)).toBe(true)
      expect(shot(metres, mode, 0.3)).toBe(true)
    })
  }

  it('across, the shot is as wide as it was', () => {
    // A metre off its middle is past the raptor's shot width (0.7 m), half a metre is not.
    const middle = RAPTOR_TOP / 2
    const off = (m: number): number => (Math.atan2(m, 20) * 180) / Math.PI
    expect(SHOT_RADIUS.velociraptor).toBeLessThan(1)
    expect(shot(20, 'stalk', middle, { wide: off(0.5) })).toBe(true)
    expect(shot(20, 'stalk', middle, { wide: off(1) })).toBe(false)
  })

  it('a leaping raptor is met higher than a standing one', () => {
    // At its leap's height the round passes over a standing raptor and meets a leaping one.
    const high = RAPTOR_TOP + 0.4
    expect(shot(10, 'stalk', high)).toBe(false)
    expect(shot(10, 'leap', high)).toBe(true)
  })
})

describe('05 rule 2 read up and down: the sure first shot is sure when the sight is on the raptor, and only then', () => {
  const far = 30
  // 1.5 degrees wide at 30 m is 0.8 m off its middle: past the raptor's width, so only the sure shot hits.
  it('the sight on its body, a hair wide: it drops', () => {
    expect(shot(far, 'feeding', RAPTOR_TOP / 2, { wide: 1.5, attention: IGNORING })).toBe(true)
    // A hair high, as across: 1.5 degrees over its middle.
    expect(shot(far, 'feeding', RAPTOR_TOP / 2 + far * Math.tan((1.5 * Math.PI) / 180), { attention: IGNORING })).toBe(true)
  })

  it('the sight at the sky above it, as near across: it misses', () => {
    const skyDegrees = AMMO.sureDegrees + 3
    const up = PLAYER.eyeHeight + far * Math.tan((skyDegrees * Math.PI) / 180)
    expect(shot(far, 'feeding', up, { wide: 1.5, attention: IGNORING })).toBe(false)
    expect(shot(far, 'feeding', up, { attention: IGNORING })).toBe(false)
  })

  it('the sight in the ground before it: it misses', () => {
    expect(shot(far, 'feeding', -3, { attention: IGNORING })).toBe(false)
  })
})

describe('R135 (2): a person’s quarter second is allowed for', () => {
  /**
   * A raptor hunting you crosses your line `metres` off at `speed` m/s; the sight is put on its middle where it stood
   * `ago` seconds before the press, and held. Moved by hand each tick, as tools/feel/late.ts moves it.
   */
  function crossing(metres: number, speed: number, ago: number): boolean {
    const s = corridorBreachState(level)
    const template: Actor = { ...spawnActors(level)[0]!, mode: 'stalk', timer: 0 }
    const watching: ActorAttention = { state: 'warning', seconds: 1e6, by: 'shot', noticed: 0 }
    const pressAt = TICK_HZ
    const at = (tick: number) => ({ x: you.x + metres, z: you.z - (speed * (tick - pressAt)) / TICK_HZ + speed * ago })
    const aimed = at(pressAt - Math.round(ago * TICK_HZ))
    const player = { ...s.player, at: you, yaw: Math.atan2(-(aimed.x - you.x), -(aimed.z - you.z)), pitch: Math.atan2(RAPTOR_TOP / 2 - PLAYER.eyeHeight, metres) }
    let act: BreachAct = { version: 1, seed: seedOf(7), act: 'breach', park, risk, level, breach: { ...s, armed: true, rounds: 10, withYou: [], player, actors: [], attention: [] } }
    for (let tick = 0; tick <= pressAt; tick++) {
      const next = advanceBreach({ ...act, breach: { ...act.breach, player, actors: [{ ...template, at: at(tick) }], attention: [watching] } }, { ...IDLE_INPUT, fire: tick === pressAt })
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      const e = next.events.find((x) => x.kind === 'shot')
      if (tick === pressAt) return e?.kind === 'shot' && e.hit !== null
      act = next.state
    }
    throw new Error('no press')
  }

  it.each([10, 20, 30])('the sight put on a raptor crossing at 4.4 m/s %i m off, pressed a quarter second later: it is hit', (metres) => {
    expect(crossing(metres, 4.4, 0)).toBe(true)
    expect(crossing(metres, 4.4, AMMO.trailSeconds)).toBe(true)
  })

  it('where it stood half a second before the press is not where it is: a miss', () => {
    expect(crossing(20, 4.4, 2 * AMMO.trailSeconds)).toBe(false)
  })
})

// two-2 (1229, 1231): two rounds at arm's length "with the sights on its head" passed a raptor side-on; two-4 (2594): one fired "a good way beside it" killed
// one that faced him.
describe('on the one night a round meets the body as long as it is drawn', () => {
  const eye = { ...corridorBreachState(level).player, at: { x: 0, z: 0 }, yaw: 0, pitch: 0 }
  const raptor = (at: { x: number; z: number }, facing: number): Actor => ({ ...spawnActors(level)[0]!, kind: 'velociraptor', at, facing, mode: 'prowl' })
  const aimed = (a: Actor, x: number, y: number, z: number): number | null => bodyMeets({ ...eye, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y - PLAYER.eyeHeight, Math.hypot(x, z)) }, a, a.at, 30)
  it('its head is hit where it is, side-on at arm\'s length and across the yard', () => {
    // Facing +X (yaw -90): its head is 1.2 m that way.
    for (const metres of [1.6, 8]) expect(aimed(raptor({ x: 0, z: -metres }, -Math.PI / 2), 1.2, 1.18, -metres), `${metres} m`).not.toBeNull()
  })
  it('its trunk is hit from any side, and beside one that faces you there is nothing', () => {
    for (const facing of [0, 1, 2, 3, 4, 5]) expect(aimed(raptor({ x: 0, z: -8 }, facing), 0, 0.9, -8)).not.toBeNull()
    expect(aimed(raptor({ x: 0, z: -8 }, Math.PI), 0.65, 0.9, -8)).toBeNull()
  })
})
