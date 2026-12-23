/** 2026-12-23: the night where nothing hunts near you (playtests one-1 to one-4: 45 to 110 seconds of dark ground with nothing to hear, see or choose). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { StirEvent } from '../../contract/stirs.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'

const isStir = (e: GameEvent): e is StirEvent => e.kind === 'nightStirs'
/** The night from the guard post, the big one far off its errands and every hunter dead: nobody but him. */
function alone(park: 'compact' | 'sprawling' | 'exposed'): BreachAct {
  let act = oneNight(park)
  while (act.breach.opening !== null) act = stepNight(act).act
  return { ...act, breach: { ...act.breach, headline: { ...act.breach.headline, phase: 'away', goal: undefined, hunt: undefined } as unknown as BreachAct['breach']['headline'], actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) } }
}

describe.each(['compact', 'sprawling', 'exposed'] as const)('%s', (park) => {
  it('something of the park stirs again and again for one who walks alone, never the same thing twice, from where it stands', () => {
    let act = alone(park)
    const met: { readonly at: number; readonly e: StirEvent; readonly metres: number }[] = []
    let last = 0
    let longest = 0
    for (let i = 0; i < 200 * TICK_HZ; i++) {
      // He walks on, and turns where something stops him.
      const input: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1, yawDelta: act.breach.player.stoppedMetres === undefined ? 0 : 0.09 }
      const r = stepNight(act, input)
      act = r.act
      for (const e of r.events.filter(isStir)) {
        met.push({ at: i, e, metres: distance(e.at, act.breach.player.at) })
        const heard = breachView(act, [e]).sounds
        expect(heard.some((c) => c.sound === (e.what === 'call' ? 'animal.call' : e.what === 'fence' ? 'step.bump.fence' : `stir.${e.what}`) && c.at !== null)).toBe(true)
        longest = Math.max(longest, i - last)
        last = i
      }
    }
    expect(met.length).toBeGreaterThanOrEqual(6)
    expect(longest / TICK_HZ).toBeLessThan(45)
    const used = act.breach.stirs!.used
    expect(new Set(used).size).toBe(used.length)
    expect(met.slice(1).filter((m, i) => m.e.what === met[i]!.e.what).length).toBeLessThanOrEqual(1)
    expect(met.every((m) => m.metres > 5)).toBe(true)
    expect(new Set(met.map((m) => m.e.what)).size).toBeGreaterThanOrEqual(3)
  }, 120_000)
})

it('nothing stirs while a hunter\'s feet are near, and none of it is on any other night', () => {
  let act = alone('compact')
  const near = act.breach.actors.find((a) => a.pack !== null)!
  for (let i = 0; i < 60 * TICK_HZ; i++) {
    const { at } = act.breach.player
    act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.id === near.id ? { ...a, mode: 'prowl' as const, at: { x: at.x + 18, z: at.z }, prowl: { does: 'walks' as const, since: act.breach.tick } } : a)), attention: act.breach.attention } }
    const r = stepNight(act)
    act = r.act
    expect(r.events.filter(isStir)).toEqual([])
  }
}, 120_000)
