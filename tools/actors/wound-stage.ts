// Usage: node tools/actors/wound-stage.ts <out dir> [--parks sprawling,compact] [--seeds 1,2,3] [--metres 7,15] [--who firstTimer]
// Lane/actors round sixteen, step 1 (the second fight, `&fight=wound`, notes/design/round-6/pack.md; pack's own cold read of
// its frames: "nothing says it was hurt rather than missed"): the moment before a wounding round, as a breach state the built
// game opens. Plays each park's night under the second fight with the scripted player and keeps, for each of `metres`, the
// first tick a whole pair hunter (a raptor or dilophosaurus of a pair, its mate living, not turned, not hurt) is awake to you (stalking,
// alert or crouched, or its attention not ignoring) within a metre of that distance with a clear line: the player is turned
// on it, the sight on its middle, the rifle armed with a round. tools/actors/rise-frames.ts then fires where you look
// (`--script fire:3`) and photographs the round landing, the stagger and the pair going. Writes wound-<park>-<seed>-<m>m.json,
// naming its pack in `_pack`.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { pairHunter, withFight } from '../../src/core/breach/animals/pack.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { playNight } from '../night-measure.ts'
import { doorNight } from '../night-lead.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const out = args[0]
if (out === undefined || out.startsWith('--')) throw new Error('usage: node tools/actors/wound-stage.ts <out dir>')
const parks = flag('--parks', 'sprawling,compact').split(',') as ReferenceParkName[]
const seeds = flag('--seeds', '1,2,3').split(',').map(Number)
const wanted = flag('--metres', '7,15').split(',').map(Number)
const who = flag('--who', 'firstTimer') as BreachProfile
mkdirSync(out, { recursive: true })

/** The pair hunter's middle, where the sight is put (a raptor stands about 1.5 m). */
const MIDDLE = 0.75
const AWAKE: ReadonlySet<Actor['mode']> = new Set(['stalk', 'alert', 'crouch'])

for (const park of parks) {
  for (const seed of seeds) {
    const left = new Set(wanted)
    const start = withFight(doorNight(park, seed), 'wound')
    const colliders = levelColliders(start.level)
    playNight(start, who, (t) => {
      if (left.size === 0 || t.after.act !== 'breach') return
      const b = t.after.breach
      if (b.opening !== null || b.player.inside !== null) return
      for (const a of b.actors) {
        if (a.mode === 'dead' || !pairHunter(a) || a.turned !== undefined || a.damaged === true || a.busy !== undefined) continue
        if (!AWAKE.has(a.mode) && (b.attention[a.id]?.state ?? 'ignoring') === 'ignoring') continue
        // A pair: its mate alive and whole beside it, to run with it.
        if (!b.actors.some((m) => m.id !== a.id && m.pack === a.pack && m.mode !== 'dead' && m.turned === undefined)) continue
        const metres = distance(a.at, b.player.at)
        const at = [...left].find((m) => Math.abs(metres - m) <= 1)
        if (at === undefined || !lineOfSight(colliders, b.player.at, a.at)) continue
        left.delete(at)
        const yaw = Math.atan2(-(a.at.x - b.player.at.x), -(a.at.z - b.player.at.z))
        const pitch = Math.atan2(MIDDLE - PLAYER.eyeHeight, metres)
        const staged: BreachAct & { _pack: unknown } = {
          ...t.after,
          breach: { ...b, armed: true, rounds: Math.max(1, b.rounds), holding: null, map: b.map === null ? null : (({ knocked: _k, ...m }) => ({ ...m, raisedSeconds: 0, circle: null }))(b.map), player: { ...b.player, yaw, pitch } },
          _pack: a.pack,
        }
        const file = join(out, `wound-${park}-${seed}-${at}m.json`)
        writeFileSync(file, JSON.stringify(staged))
        console.log(`${file}: night ${((b.tick as number) / TICK_HZ).toFixed(1)} s, actor ${a.id} (${a.kind}, pack ${a.pack}) ${a.mode} at ${metres.toFixed(1)} m`)
        return
      }
    })
    for (const m of left) console.log(`${park} ${seed}: no whole pair hunter awake at ${m} m`)
  }
}
