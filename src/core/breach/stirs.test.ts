/** 2026-12-23: the night where nothing hunts near you (playtests one-1 to one-4: 45 to 110 seconds of dark ground with nothing to hear, see or choose). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { StirEvent } from '../../contract/stirs.ts'
import { TICK_HZ } from '../data/scale.ts'
import { STIRS } from '../data/stirs.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { stepStirs } from './stirs.ts'

const isStir = (e: GameEvent): e is StirEvent => e.kind === 'nightStirs'
/** The night, on compact from his walk, for its guard post stands in a walled yard, the big one far off its errands and every hunter dead: nobody but him. */
function alone(park: 'compact' | 'sprawling' | 'exposed'): BreachAct {
  let act = oneNight(park)
  while (act.breach.opening !== null) act = stepNight(act).act
  const { walk } = act.park, at = park === 'compact' ? cellCentreWorld(walk[Math.floor(walk.length / 3)]!, act.level.cellWorldMetres) : act.breach.player.at
  return { ...act, breach: { ...act.breach, player: { ...act.breach.player, at, feet: groundAt(act.level, at) }, headline: { ...act.breach.headline, phase: 'away', goal: undefined, hunt: undefined } as unknown as BreachAct['breach']['headline'], actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) } }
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
    // 6 till 2027-01-02: what is left of a torn fence holds him no longer by what is not drawn, and his blind walk on compact goes another way.
    expect(met.length).toBeGreaterThanOrEqual(5)
    // STIRS.longestSeconds, and some seconds more where nothing at all is by on this blind walk. It was 45 till 2026-12-27: he climbs what he walks into since then in the time it takes (494), so that he comes other ways, on exposed past 50 s of it.
    expect(longest / TICK_HZ).toBeLessThan(60)
    const used = act.breach.stirs!.used
    expect(new Set(used).size).toBe(used.length)
    // 605 (playtest far-11: "the lamp that dies as I come: three times this sitting, too often").
    expect(used.filter((id) => id.startsWith('lamp:')).length).toBeLessThanOrEqual(1)
    // The same kind twice running only where nothing else had been by for as long as that.
    for (const [i, m] of met.slice(1).entries()) if (m.e.what === met[i]!.e.what) expect((m.at - met[i]!.at) / TICK_HZ).toBeGreaterThanOrEqual(STIRS.longestSeconds)
    expect(met.every((m) => m.metres > 5)).toBe(true)
    expect(new Set(met.map((m) => m.e.what)).size).toBeGreaterThanOrEqual(3)
  }, 120_000)
})

it('nothing stirs while a hunter\'s feet are near', () => {
  const { level, breach } = alone('compact')
  const { at } = breach.player
  const near = breach.actors.find((a) => a.pack !== null)!
  const stirsWith = (does: 'walks' | 'listens' | null): number => {
    let b: BreachState = { ...breach, actors: breach.actors.map((a) => (a.id === near.id && does !== null ? { ...a, mode: 'prowl' as const, at: { x: at.x + 18, z: at.z }, prowl: { does, since: breach.tick } } : a)) }
    const events: GameEvent[] = []
    for (let i = 0; i < 60 * TICK_HZ; i++) b = stepStirs(level, { ...b, tick: tickOf((b.tick as number) + 1) }, events)
    return events.filter(isStir).length
  }
  expect(stirsWith('walks')).toBe(0)
  // One that stands and listens is not heard, and the night goes on round it.
  expect(stirsWith('listens')).toBeGreaterThan(0)
  expect(stirsWith(null)).toBeGreaterThan(0)
}, 120_000)

// Played by hand, 2026-12-23: they ran across the sky, twice as high as the hill they ran on.
it('the small ones that run across are drawn with their feet on the ground', () => {
  const act = alone('compact')
  // Down a bank west of the track, from one who stands above it.
  const at = { x: 366, z: 307 }
  const on = { what: 'small' as const, since: act.breach.tick, way: [{ x: 352, z: 298 }, { x: 352, z: 316 }], count: 3 }
  const breach = { ...act.breach, player: { ...act.breach.player, at, feet: groundAt(act.level, at), yaw: Math.PI / 2, inside: null }, tick: tickOf((act.breach.tick as number) + 40), stirs: { since: act.breach.tick, waits: 999, count: 1, used: [], last: [], on } }
  const drawn = breachView({ ...act, breach }, []).entities.filter((e) => e.key.startsWith('stir:'))
  expect(drawn.length).toBe(3)
  for (const e of drawn) {
    expect(groundAt(act.level, e.at)).toBeGreaterThan(1)
    expect(e.at.y).toBeCloseTo(groundAt(act.level, e.at), 2)
  }
})
