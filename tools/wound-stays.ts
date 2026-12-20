// Usage: node tools/wound-stays.ts [--who firstTimer,skilled] [--parks compact,sprawling,exposed] [--seeds 1-10]
// lane/pack, 2026-12-20 (the coordinator's 04:47Z ask, after cold player B: "a wounded one limped and still circled me",
// "a wounded one followed me instead of fleeing"; the owner: "They'll retreat quickly."): on the second fight's scripted
// nights, for every animal a round wounded, how long it stood within NIGHT_THIRDS.woundNearMetres of the player in the
// NIGHT_THIRDS.woundWatchSeconds after the wound, and in which phase of the second fight (Actor.turned) it spent them.
// One JSON row a night: the wounds, the ones near longer than NIGHT_THIRDS.woundNearSeconds, and the seconds by phase.
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { NIGHT_THIRDS } from '../src/core/data/breach.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { withFight } from '../src/core/breach/animals/pack.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}

export function woundStays(park: ReferenceParkName, seed: number, who: BreachProfile) {
  const watch = Math.round(NIGHT_THIRDS.woundWatchSeconds * TICK_HZ)
  // Each wounded animal: the tick of its wound, and its ticks near the player by phase.
  const wounds = new Map<number, { at: number; near: Record<string, number> }>()
  const { final } = playNight(withFight(doorNight(park, seed), 'wound'), who, (t) => {
    if (t.after.act !== 'breach') return
    const b = t.after.breach
    const tick = b.tick as number
    for (const e of t.events) if (e.kind === 'packWounded') wounds.set(e.actor as number, { at: tick, near: {} })
    if (b.player.inside !== null) return
    for (const [id, w] of wounds) {
      if (tick - w.at > watch) continue
      const a = b.actors[id]
      if (a === undefined || a.mode === 'dead' || distance(a.at, b.player.at) > NIGHT_THIRDS.woundNearMetres) continue
      const phase = a.turned?.phase ?? 'none'
      w.near[phase] = (w.near[phase] ?? 0) + 1 / TICK_HZ
    }
  })
  const near = [...wounds.values()].map((w) => Object.values(w.near).reduce((s, x) => s + x, 0))
  const byPhase: Record<string, number> = {}
  for (const w of wounds.values()) for (const [k, v] of Object.entries(w.near)) byPhase[k] = Math.round(((byPhase[k] ?? 0) + v) * 10) / 10
  return {
    park, seed, who, ended: final.act === 'ending' ? final.card.ending : 'none',
    wounds: wounds.size, stayed: near.filter((s) => s > NIGHT_THIRDS.woundNearSeconds).length,
    nearSeconds: near.map((s) => Math.round(s)), byPhase,
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const whos = flag('--who', 'firstTimer,skilled').split(',') as BreachProfile[]
  const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
  const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]
  for (const who of whos) for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(woundStays(park, seed, who)))
}
