/** 499 (playtest far-10, 2026-12-27, 3066): "the raptor I had shot was gone from the lit passage 45 s later." What he has shot lies where it fell for as long as he is in that place. */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, onToLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'

const isle = playIsle(3, landingZoo(3), 'sensible', 14, { desk: 'good' }).isle, first = layLeg(isle, startJourney(isle))
it.each([1, 2])('leg %s: one of each pair shot near him lies there and is drawn there two minutes later, with its mate about', (leg) => {
  const act = onToLeg(isle, first, leg), b = act.breach, him = b.player.at, packs = [...new Set(b.actors.flatMap((a) => (a.pack === null ? [] : [a.pack])))]
  const shot = packs.map((p) => b.actors.find((a) => a.pack === p)!), tick = Math.max(b.tick as number, 60 * TICK_HZ) as Tick
  const lies = (a: Actor): { x: number; z: number } => { const k = shot.findIndex((s) => s.id === a.id); return { x: him.x + 6 + 2 * (k % 4), z: him.z - 8 + 4 * Math.floor(k / 4) } }
  let now: BreachAct = { ...act, breach: { ...b, tick, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (shot.some((s) => s.id === a.id) ? { ...a, at: lies(a), feet: groundAt(act.level, lies(a)), mode: 'dead' as const, timer: 0 } : a)) } }
  const where = new Map(now.breach.actors.filter((a) => a.mode === 'dead').map((a) => [a.id, a.at]))
  for (let i = 0; i < 120 * TICK_HZ; i++) {
    // He is hurt by none of them, for the measure.
    const r = advanceBreach({ ...now, breach: { ...now.breach, player: { ...now.breach.player, at: him } } }, { ...IDLE_INPUT, crouch: true })
    if (!r.ok || r.state.act !== 'breach') break
    now = r.state
    if (i % (10 * TICK_HZ) !== 0) continue
    const drawn = breachView(now, []).entities
    for (const [id, at] of where) {
      const a = now.breach.actors.find((x) => x.id === id), e = drawn.find((x) => x.key === `actor:${id}`)
      expect(a?.mode, `${id} after ${i / TICK_HZ} s`).toBe('dead')
      expect(distance(a!.at, at)).toBeLessThan(0.5)
      expect(e, `${id} drawn after ${i / TICK_HZ} s`).toBeDefined()
      expect(distance({ x: e!.at.x, z: e!.at.z }, at)).toBeLessThan(1.5)
    }
  }
}, 180_000)
