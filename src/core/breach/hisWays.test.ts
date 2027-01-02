/** What happens in a tunnel, in those he dug himself (hisWays.ts, tunnelHappens.ts). */
import { expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { advanceBreach } from '../acts/breach.ts'
import { inOrder } from '../areas/state.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import { distance } from '../geom/vec2.ts'
import { floorBelow } from '../land/place/below.ts'
import { isleWith, legTo, untilSeen } from '../testing/isleWith.ts'
import { hisWays } from './hisWays.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'

// 2027-01-02: of all that is written for a tunnel (the knocks, the telephone, the dark that comes toward him) nothing had come since 2026-12-30, when the halls moved up to their doors: the long way goes through his own tunnels now. The tests
// drew a hall's passage out by hand (testing/longWay.ts) and were green.
it('comes in the long straight stretches of his own tunnels, one thing or two in a zone, and is there before he sees it', () => {
  let came = 0
  untilSeen(1264, (n) => {
    const isle = isleWith((i) => inOrder(i).length >= 3, 18, n, { keepers: 'tunnel' })
    for (const { id } of inOrder(isle).slice(0, 2)) {
      const laid = legTo(isle, id), { level } = laid, below = level.land?.below, ways = hisWays(level), what: string[] = []
      let act: BreachAct = { ...laid, breach: { ...laid.breach, opening: null, phase: 'crossing', armed: true, actors: laid.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
      for (const h of ways) for (let m = 1; m < tunnelMetres(h) - 1; m += 0.15) {
        const q = alongTunnel(h, m), had = act.breach.rooms?.his?.things.length ?? 0
        act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: q.at, feet: floorBelow(below, q.at.x, q.at.z)!, yaw: Math.atan2(-q.dir.x, -q.dir.z), underground: null, inside: null } } }
        const r = advanceBreach(act, { ...IDLE_INPUT, crouch: true })
        if (!r.ok || r.state.act !== 'breach') throw new Error('the night was over')
        act = r.state
        for (const t of act.breach.rooms!.his?.things.slice(had) ?? []) expect(distance(alongTunnel(ways[t.way]!, t.metres).at, q.at), `island ${isle.seed}, ${id}: ${t.what} appears so far before him`).toBeGreaterThanOrEqual(HAPPENS.his.first - 5)
        for (const e of r.events) if (e.kind === 'tunnel') what.push(e.what)
      }
      if (ways.length === 0) continue
      came += what.length
      expect(new Set(what).size, `each once: ${what.join(', ')}`).toBe(what.length)
      expect(what.length, `island ${isle.seed}, ${id}`).toBeLessThanOrEqual(3)
      expect(act.breach.rooms!.below?.met).toEqual(what)
    }
  }, () => came >= 2, 'two things that happen in his tunnels', 8)
}, 180_000)
