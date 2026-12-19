// Usage: node tools/actors/quit-stage.ts <out dir> [--parks sprawling,compact,exposed] [--seeds 1,2,3] [--who firstTimer] [--most 2]
// Lane/actors round nineteen, step 1 (R167 (1): "The player sees it go: the pair stands in the frame, turns, and its eyes go
// out"): the tick a following pair gives the player up at a station's door (lane/pack's `turned.phase` 'quit', the event
// packGivesUp), as a breach state the built game opens, the player where the bot stood (inside the station, the
// strongpoint, or at its door) and turned on the pair. Plays each park's night under the second fight with the scripted
// player and keeps the first `--most` give-ups a night. tools/actors/rise-frames.ts plays them (`--script stand:8`).
// Each state names its pack in `_pack` and where the player is in `_where` (a lit station, a dark one, the strongpoint, or
// outside). Writes quit-<park>-<seed>-<n>.json (quit-<who>-<park>-<seed>-<n>.json for another bot than the first-timer).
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
if (out === undefined || out.startsWith('--')) throw new Error('usage: node tools/actors/quit-stage.ts <out dir>')
const parks = flag('--parks', 'sprawling,compact,exposed').split(',') as ReferenceParkName[]
const seeds = flag('--seeds', '1,2,3').split(',').map(Number)
const who = flag('--who', 'firstTimer') as BreachProfile
const most = Number(flag('--most', '2'))
mkdirSync(out, { recursive: true })

const mean = (xs: readonly Actor[]) => ({ x: xs.reduce((s, a) => s + a.at.x, 0) / xs.length, z: xs.reduce((s, a) => s + a.at.z, 0) / xs.length })
const facing = (act: BreachAct, at: { x: number; z: number }): BreachAct => {
  const p = act.breach.player
  return { ...act, breach: { ...act.breach, player: { ...p, yaw: Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z)), pitch: 0 } } }
}

for (const park of parks) {
  for (const seed of seeds) {
    let n = 0
    const act = withFight(doorNight(park, seed), 'wound')
    const level = act.level
    playNight(act, who, (t) => {
      if (n >= most || t.after.act !== 'breach' || t.before.act !== 'breach') return
      const b = t.after.breach
      const before = t.before.breach
      for (const a of b.actors) {
        const was = before.actors[a.id]
        if (n >= most || a.mode === 'dead' || a.pack === null || a.turned?.phase !== 'quit' || was?.turned?.phase === 'quit') continue
        if (b.actors.some((m) => m.pack === a.pack && m.id < a.id && m.turned?.phase === 'quit')) continue
        const pair = b.actors.filter((m) => m.pack === a.pack && m.mode !== 'dead')
        const inside = b.player.inside
        const station = inside === null ? undefined : level.stations.find((s) => s.cell === inside)
        const where = inside === null ? 'outside' : station === undefined ? 'strongpoint' : station.dark ? 'dark' : 'lit'
        const file = join(out, `quit-${who === 'firstTimer' ? '' : `${who}-`}${park}-${seed}-${n++}.json`)
        writeFileSync(file, JSON.stringify({ ...facing(t.after, mean(pair)), _pack: a.pack, _where: where }))
        const far = (m: Actor) => distance(m.at, b.player.at).toFixed(1)
        console.log(`${file}: night ${((b.tick as number) / TICK_HZ).toFixed(1)} s, ${where}, pack ${a.pack} gives up (${pair.map((m) => `${m.id}${m.damaged ? ' hurt' : ''} ${far(m)} m`).join(', ')})`)
      }
    })
  }
}
