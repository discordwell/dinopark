// Usage: node tools/actors/tell-stage.ts <out dir> <risen state files...>
// Round ten, step 4 (R139: in the second and a half of a striker's tell it "is doing something that reads at once as
// about to strike"): from tools/actors/eyes-stage.ts's `risen` states (a pack warning you, facing you), puts the pack's
// first living member into its crouch with TELL.seconds left (as gameplay holds an unseen striker's crouch for its
// tell) and leaves the others warning, so one frame shows a striker beside the watchers it must not be mistaken for.
// Writes tell-<name>.json for tools/actors/rise-frames.ts (`--script stand:1.6`).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { TELL } from '../../src/core/data/look.ts'

const [outDir, ...files] = process.argv.slice(2)
if (!outDir || files.length === 0) throw new Error('usage: node tools/actors/tell-stage.ts <out dir> <risen state files...>')
mkdirSync(outDir, { recursive: true })
for (const file of files) {
  const state = JSON.parse(readFileSync(file, 'utf8')) as BreachAct
  const b = state.breach
  const p = b.player.at
  // The pack in front of you: its members are the living ones the stage turned to face you, nearest first.
  const near = b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && Math.hypot(a.at.x - p.x, a.at.z - p.z) < 60)
  const pack = near.sort((x, y) => Math.hypot(x.at.x - p.x, x.at.z - p.z) - Math.hypot(y.at.x - p.x, y.at.z - p.z))[0]?.pack
  const striker = b.actors.find((a) => a.pack === pack && a.mode !== 'dead')
  if (!striker) throw new Error(`${file}: no pack in front of the player`)
  const attention = [...b.attention]
  attention[striker.id] = { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight', noticed: HUNTER_SIGHT.hostileSeconds }
  const actors = b.actors.map((a) => (a.id === striker.id ? { ...a, mode: 'crouch' as const, timer: TELL.seconds } : a))
  const name = `tell-${basename(file).replace(/^eyes-/, '')}`
  writeFileSync(join(outDir, name), JSON.stringify({ ...state, breach: { ...b, actors, attention } }))
  console.log(`${name}: a${striker.id} crouching ${TELL.seconds} s at ${Math.hypot(striker.at.x - p.x, striker.at.z - p.z).toFixed(1)} m, ${near.length - 1} watching`)
}
