/**
 * A tick of a visit by night (R444): the night's own, of which he has his feet, his rides and, where he is hunted, his gun. What the night is about does not begin: nothing is there to be pulled,
 * opened or got to, and nothing comes to an end.
 */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { Advance, BreachAct } from '../../contract/game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { usableOf } from '../breach/usable.ts'
import { startHeadline } from '../breach/animals/spawn.ts'
import { calmTick } from './calm.ts'

/** What his hand can be put to: his rides, and the arm he binds. */
const HIS: ReadonlySet<string> = new Set(['cable', 'rungs', 'rope', 'brake', 'seat', 'arm', 'rounds', 'aid', 'rack'])

export function visitTick(act: BreachAct, input: FirstPersonInput, tick: (act: BreachAct, input: FirstPersonInput) => Advance): Advance {
  const calm = act.visit === 'calm', { level, breach: b } = act
  const at = input.use ? usableOf(level, b) : null, use = at !== null && HIS.has(at.kind) && !(calm && ['rounds', 'aid', 'rack', 'arm'].includes(at.kind))
  const { map: _map, flare: _flare, ...asked } = input
  const out = tick(act, { ...asked, use, choose: null, ...(calm ? { fire: false, aim: false, open: false, swap: false } : {}) })
  if (!out.ok || out.state.act !== 'breach') return out
  const now = out.state, { gateOpens: _o, gateUnlocked: _u, ...mapNight } = now.breach.mapNight ?? {}
  return {
    ...out,
    state: { ...now, breach: { ...now.breach, ...(now.breach.mapNight === undefined ? {} : { mapNight: mapNight as NonNullable<typeof now.breach.mapNight> }), ...(calm ? { actors: calmTick(b.actors, now.breach.player.at, 1 / TICK_HZ), attention: b.attention, headline: startHeadline(level), prowl: [], hits: [], noises: [] } : {}) } },
  }
}
