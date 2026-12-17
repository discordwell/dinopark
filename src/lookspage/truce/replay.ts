import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { seedOf } from '../../core/ids.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { root } from '../../../tools/drive.ts'
import { LINEAR_SHAPE } from '../../../tools/shapes/plans.ts'
import { playShape } from '../../../tools/shapes/play.ts'

// Recreate stand.log.txt with the same stage and the same W1, T7.
// No drawing while the rules advance. Keep every placement, including ties.
export async function labSave() {
  const dir = join(root, '.audit/look-states')
  await mkdir(dir, { recursive: true })
  const { firstRelay } = playShape(LINEAR_SHAPE, seedOf(1)).beats
  await writeFile(join(dir, 'truce-start.json'), JSON.stringify(firstRelay))
  execFileSync(process.execPath, ['tools/look/stage.ts', 'truce-start.json', 'truce-lab.json', '438,347', '90'], { cwd: root })
  let act: BreachAct = JSON.parse(await readFile(join(dir, 'truce-lab.json'), 'utf8'))
  for (let i = 0; i < 8 * TICK_HZ; i++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: i < TICK_HZ ? 1 : 0 })
    if (!next.ok || next.state.act !== 'breach') throw Error('Lab replay failed')
    act = next.state
  }
  const b = act.breach
  const pack = b.actors.filter(a => b.attention[a.id]?.state === 'warning')
  console.log('Lab', b.tick, b.player.at, b.companion, pack.map(a => [a.id, a.kind, a.at]))
  if (!pack.length || pack.some(a => a.kind !== 'compy')) throw Error('Expected the two lab packs')
  await writeFile(join(root, 'dist/truce-lab.json'), JSON.stringify(act))
}
