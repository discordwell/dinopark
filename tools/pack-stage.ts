// Usage: node tools/pack-stage.ts <out dir> [--park compact] [--seed 1] [--who firstTimer]
// lane/pack, 2026-12-19: three moments of the second fight (docs/design/round-6/pack.md), from a scripted night under it, as
// breach states the built game opens (`?headless=1&state=...`; tools/actors/rise-frames.ts takes them): `wounded` the tick a
// hit raptor runs, the view turned on it; `following` a pair kept at its distance five seconds, the view as the player had
// it; `rise` the tick the followers rise on easy prey, the view turned on them. Each writes <name>.json and a line of what it is.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../src/contract/game.ts'
import type { Actor } from '../src/contract/breach.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { packEventsOf, withFight } from '../src/core/breach/animals/pack.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const out = args[0]
if (out === undefined || out.startsWith('--')) throw new Error('usage: node tools/pack-stage.ts <out dir>')
const park = flag('--park', 'compact') as ReferenceParkName
const seed = Number(flag('--seed', '1'))
const who = flag('--who', 'firstTimer') as BreachProfile
await mkdir(out, { recursive: true })

const facing = (act: BreachAct, at: { x: number; z: number }): BreachAct => {
  const p = act.breach.player
  return { ...act, breach: { ...act.breach, player: { ...p, yaw: Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z)), pitch: 0 } } }
}
const staged = new Map<string, { act: BreachAct; line: string }>()
const mean = (xs: readonly Actor[]) => ({ x: xs.reduce((s, a) => s + a.at.x, 0) / xs.length, z: xs.reduce((s, a) => s + a.at.z, 0) / xs.length })
playNight(withFight(doorNight(park, seed), 'wound'), who, (t) => {
  if (t.after.act !== 'breach' || t.before.act !== 'breach') return
  const after = { ...t.after }
  const b = after.breach
  const sec = ((b.tick as number) / TICK_HZ).toFixed(1)
  for (const e of packEventsOf(t.before.breach, b)) {
    if (e.kind === 'packRuns' && e.why === 'wounded' && !staged.has('wounded')) {
      const hurt = b.actors.find((a) => a.pack === e.pack && a.damaged === true && a.mode !== 'dead')
      if (hurt) staged.set('wounded', { act: facing(after, hurt.at), line: `wounded: night ${sec} s, actor ${hurt.id} runs hurt, ${Math.hypot(hurt.at.x - b.player.at.x, hurt.at.z - b.player.at.z).toFixed(1)} m` })
    }
    if (e.kind === 'packRises' && !staged.has('rise')) {
      const pack = b.actors.filter((a) => a.pack === e.pack && a.mode !== 'dead')
      staged.set('rise', { act: facing(after, mean(pack)), line: `rise: night ${sec} s, pack ${e.pack} (${e.why}), rounds ${b.rounds}` })
    }
  }
  if (!staged.has('following')) {
    const kept = b.actors.filter((a) => a.mode !== 'dead' && a.turned?.phase === 'keep' && ((b.tick as number) - (a.turned.since as number)) / TICK_HZ >= 5)
    if (kept.length > 0) staged.set('following', { act: after, line: `following: night ${sec} s, ${kept.length} kept (${kept.map((a) => `${a.id}${a.damaged ? ' hurt' : ''} ${Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z).toFixed(1)} m`).join(', ')})` })
  }
})
for (const [name, { act, line }] of staged) {
  await writeFile(join(out, `${name}.json`), JSON.stringify(act))
  console.log(line)
}
