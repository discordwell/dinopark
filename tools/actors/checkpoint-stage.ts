// Usage: node tools/actors/checkpoint-stage.ts <out dir> [--parks compact,sprawling,exposed] [--before 0.5]
// Actors round twenty (R179 (2)): saved states of the map's night (`&way=map`) on the test parks, the opening played by
// its bot up to `--before` seconds before the checkpoint's scene begins (WayView.scene), for scene-frames.ts to run on.
// Prints where the player stands against the booth's counter.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { armedAt } from '../../src/core/breach/opening.ts'
import { OPENING } from '../../src/core/data/opening.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!out) throw new Error('usage: node tools/actors/checkpoint-stage.ts <out dir>')
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',')
const before = Number(opt('--before') ?? 0.5)
await mkdir(out, { recursive: true })

const sceneAt = (act: BreachAct): number | null => {
  const o = act.breach.opening
  return o === null || o.beat !== 'map' ? null : OPENING.viewTurnSeconds + o.beatSeconds - armedAt()
}

for (const park of parks) {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(park as never)).act) as BreachAct, 'map')
  for (let i = 0; ; i++) {
    if (i > 4000 || state.act !== 'breach' || state.breach.opening === null) throw new Error(`${park}: no scene`)
    const s = sceneAt(state)
    if (s !== null && s >= -before) break
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${park}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  const act = state as BreachAct
  const desk = act.level.way!.checkpoint
  const { at, yaw } = act.breach.player
  console.log(`${park}: scene in ${(-(sceneAt(act) ?? 0)).toFixed(2)} s; player (${at.x.toFixed(2)}, ${at.z.toFixed(2)}) yaw ${yaw.toFixed(2)}; booth (${desk.desk.x.toFixed(2)}, ${desk.desk.z.toFixed(2)}) facing ${desk.facing.toFixed(2)}; ${Math.hypot(at.x - desk.desk.x, at.z - desk.desk.z).toFixed(2)} m`)
  await writeFile(join(out, `${park}.json`), JSON.stringify(state))
}
