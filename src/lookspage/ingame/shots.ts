// node src/lookspage/ingame/shots.ts [seed front mouth pack scale site arrival works velociraptor dilophosaurus apex]
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { GameState } from '../../contract/game.ts'
import { LINEAR_SHAPE } from '../../../tools/shapes/plans.ts'
import { playShape } from '../../../tools/shapes/play.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { seedOf } from '../../core/ids.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'

const wanted = (v: string) => process.argv.length === 2 || process.argv.includes(v)
const dir = join(root, 'shots/ingame')
await mkdir(dir, { recursive: true })

await driveBuild(600, async (page, url) => {
  async function record(file: string) {
    const png = await page.screenshot({ path: join(dir, file + '.png') })
    if (await isFlat(page, png)) throw Error('Empty ' + file)
    console.log(file)
  }
  // Extra real frames beyond proof:shapes and check:opening. No camera overrides.
  async function game(file: string, state: GameState) {
    if (!wanted(file) && file !== 'ignore' && file !== 'watch') return
    await writeFile(join(root, 'dist', file + '.json'), JSON.stringify(state))
    await page.goto(url('index.html?headless=1&seed=1&state=' + file + '.json'))
    await page.waitForFunction(() => window.__dino?.ready)
    await page.evaluate(() => window.__dino!.step(0))
    await record(file)
  }
  let state = newGame(seedOf(1))
  await game('seed', state)
  if (wanted('front') || wanted('mouth')) {
    for (let i = 0; i < 400000 && state.act !== 'breach'; i++) {
      const result = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
      if (!result.ok) throw Error('Refused input in ' + state.act)
      state = result.state
    }
    if (state.act !== 'breach') throw Error('No cut')
    for (const file of ['front', 'mouth']) {
      // Same cut. Hold sprint + forward into the desk, or turn through 180° and stand.
      let pose: GameState = state
      for (let tick = 0; tick < 84; tick++) {
        const result = advanceGame(pose, { act: 'breach', input: file === 'front'
          ? { ...IDLE_INPUT, moveZ: 1, sprint: true }
          : { ...IDLE_INPUT, yawDelta: tick >= 54 && tick < 66 ? Math.PI / 12 : 0 } })
        if (!result.ok) throw Error('Opening refused movement')
        pose = result.state
      }
      await game(file, pose)
    }
  }

  async function plate(file: string, query: string) {
    await page.goto(url('look-ingame.html?view=' + query))
    await page.waitForFunction(() => window.__viewerReady)
    await record(file)
  }
  if (wanted('pack')) {
    // Walk from the door toward the nearest head in the feeding pack.
    // Wait at 15 m. Capture the last tick before warning and 1.1 s into it.
    let run = playShape(LINEAR_SHAPE, seedOf(1)).beats.door
    let warning = -1
    for (let i = 0; i < 1200; i++) {
      const b = run.breach, p = b.player
      const a = b.actors.find(a => a.kind === 'dilophosaurus')!
      const x = p.at.x - a.at.x, z = p.at.z - a.at.z
      const step = advanceBreach(run, { ...IDLE_INPUT, moveZ: Math.hypot(x, z) > 15 ? 1 : 0, yawDelta: Math.atan2(x, z) - p.yaw })
      if (!step.ok || step.state.act !== 'breach') throw Error('Lost the pack')
      if (warning < 0 && step.state.breach.attention[a.id]?.state === 'warning') {
        await game('ignore', run)
        warning = i + 1
      }
      if (warning >= 0 && i === warning + 33) {
        await game('watch', run)
        break
      }
      run = step.state
    }
    if (warning < 0) throw Error('No warning')
    for (const beat of ['ignore', 'watch']) await plate('pack-' + beat, 'pack&beat=' + beat)
  }
  for (const v of ['scale', 'site', 'arrival', 'works']) if (wanted(v)) await plate(v, v)
  for (const hunter of ['velociraptor', 'dilophosaurus', 'apex']) if (wanted(hunter))
    for (const m of [12, 18]) for (const clip of ['eat', 'warn'])
      await plate([hunter, m, clip].join('-'), hunter + '&m=' + m + '&clip=' + clip)
})
