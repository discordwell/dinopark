// Usage: node tools/actors/turned-stage.ts <out dir> [--parks sprawling,compact] [--seeds 1,2,3] [--who firstTimer]
// Lane/actors round sixteen, steps 2 and 3 (the second fight, `&fight=wound`, lane/pack's Actor.turned): the moments a pair
// the second fight has turned is drawn in, as breach states the built game opens, the player turned on the pair. Plays each
// park's night under the second fight with the scripted player and keeps the first tick of each: `keep` a pair kept at its
// distance three seconds (`keep2` a pair, `keep1` one alone; the view as the player had it, and `-look` turned on it), `rise` its rise on easy prey, `cry` the dead
// one's mate the tick it begins its cry (lane/pack's round two: `turned.avenges`), `crywalk` the tick its mate is killed.
// tools/actors/rise-frames.ts plays them (`--script stand:4` or `on:2,stand:2` to see a follower keep pace). Each state
// names its pack in `_pack`. Writes <moment>-<park>-<seed>[-look].json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { withFight } from '../../src/core/breach/animals/pack.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { playNight } from '../night-measure.ts'
import { doorNight } from '../night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const out = args[0]
if (out === undefined || out.startsWith('--')) throw new Error('usage: node tools/actors/turned-stage.ts <out dir>')
const parks = flag('--parks', 'sprawling,compact').split(',') as ReferenceParkName[]
const seeds = flag('--seeds', '1,2,3').split(',').map(Number)
const who = flag('--who', 'firstTimer') as BreachProfile
mkdirSync(out, { recursive: true })

const mean = (xs: readonly Actor[]) => ({ x: xs.reduce((s, a) => s + a.at.x, 0) / xs.length, z: xs.reduce((s, a) => s + a.at.z, 0) / xs.length })
const facing = (act: BreachAct, at: { x: number; z: number }): BreachAct => {
  const p = act.breach.player
  return { ...act, breach: { ...act.breach, player: { ...p, yaw: Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z)), pitch: 0 } } }
}
const phaseOf = (a: Actor): string | undefined => (a.mode === 'dead' ? undefined : a.turned?.phase)
const mourns = (a: Actor): boolean => {
  const t = a.turned as { avenges?: unknown } | undefined
  return t?.avenges !== undefined
}

for (const park of parks) {
  for (const seed of seeds) {
    const kept = new Set<string>()
    const save = (name: string, act: BreachAct, pack: unknown, line: string): void => {
      if (kept.has(name)) return
      kept.add(name)
      const file = join(out, `${name}-${park}-${seed}.json`)
      writeFileSync(file, JSON.stringify({ ...act, _pack: pack }))
      console.log(`${file}: ${line}`)
    }
    playNight(withFight(doorNight(park, seed), 'wound'), who, (t) => {
      if (t.after.act !== 'breach' || t.before.act !== 'breach') return
      const b = t.after.breach
      const before = t.before.breach
      const sec = ((b.tick as number) / TICK_HZ).toFixed(1)
      const far = (a: Actor) => distance(a.at, b.player.at).toFixed(1)
      for (const a of b.actors) {
        const was = before.actors[a.id]
        const phase = phaseOf(a)
        if (phase === undefined || was === undefined || a.pack === null) continue
        const pair = b.actors.filter((m) => m.pack === a.pack && m.mode !== 'dead')
        const since = ((b.tick as number) - (a.turned!.since as number)) / TICK_HZ
        if (phase === 'keep' && since >= 3 && pair.every((m) => phaseOf(m) === 'keep')) {
          const line = `night ${sec} s, pack ${a.pack} kept (${pair.map((m) => `${m.id}${m.damaged ? ' hurt' : ''} ${far(m)} m`).join(', ')})`
          const n = pair.length > 1 ? 'keep2' : 'keep1'
          save(n, t.after, a.pack, line)
          save(`${n}-look`, facing(t.after, mean(pair)), a.pack, line)
        }
        if (phase === 'rise' && phaseOf(was) !== 'rise') save(mourns(a) ? 'cry' : 'rise', facing(t.after, mean(pair)), a.pack, `night ${sec} s, pack ${a.pack} ${mourns(a) ? 'cries' : 'rises'}, ${pair.map((m) => `${m.id} ${far(m)} m`).join(', ')}, rounds ${b.rounds}`)
        if (phase === 'cry' && phaseOf(was) !== 'cry') save('crywalk', t.after, a.pack, `night ${sec} s, actor ${a.id} mourns, ${far(a)} m`)
      }
    })
  }
}
