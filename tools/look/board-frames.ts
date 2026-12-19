// Usage: node tools/look/board-frames.ts <out dir> <states dir> [--at 0.2,0.5,1,1.5,2,2.5,3,3.6] [--fps 10]
// Look round twenty-seven, step 1 (BOARDING): the four seconds of boarding as drawn. For each `<park>-pulled.json` that
// tools/look/way-out.ts --states wrote, stands you 3 m before the shelter's open door facing it, walks you in (the rules,
// in node) until boarding starts, then opens the built game there and saves a frame at each --at second
// (`<park>-board-<s>.png`), printing the view's camera.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, statesArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !statesArg) throw new Error('usage: node tools/look/board-frames.ts <out dir> <states dir>')
const at = flag('--at', '0.2,0.5,1,1.5,2,2.5,3,3.6').split(',').map(Number)
const fps = Number(flag('--fps', '10'))
const abs = (p: string) => (isAbsolute(p) ? p : join(root, p))
const out = abs(outArg)
await mkdir(out, { recursive: true })

const boarding: [string, BreachAct][] = []
for (const f of (await readdir(abs(statesArg))).filter((f) => f.endsWith('-pulled.json')).sort()) {
  const act = JSON.parse(await readFile(join(abs(statesArg), f), 'utf8')) as BreachAct
  const { level } = act
  const m = level.cellWorldMetres
  const sp = cellCentreWorld(level.strongpoint, m)
  const step = cellCentreWorld(level.strongpointStep, m)
  const o = { x: Math.sign(step.x - sp.x), z: Math.sign(step.z - sp.z) }
  const half = (assetSpec('building.strongpoint').size[0] as number) / 2
  const stand = { x: sp.x + o.x * (half + 3), z: sp.z + o.z * (half + 3) }
  let s: GameState = { ...act, breach: { ...act.breach, actors: [], player: { ...act.breach.player, at: stand, inside: null, yaw: Math.atan2(o.x, o.z), pitch: 0 } } }
  for (let i = 0; i < 200 && s.act === 'breach' && s.breach.boarding === undefined; i++) {
    const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, choose: s.breach.phase === 'atStrongpoint' ? 'escape' : null } })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    s = next.state
  }
  if (s.act !== 'breach' || s.breach.boarding === undefined) throw new Error(`${f}: no boarding`)
  boarding.push([f.replace(/-pulled\.json$/, ''), s])
}

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state] of boarding) {
    await writeFile(join(served, `board-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/board-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    let t = 0
    for (const s of at) {
      while (t < s - 1e-6) {
        await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
        t += 1 / fps
      }
      const cam = await page.evaluate(() => {
        const v = window.__dino!.view() as unknown as { view?: { camera?: { at: { x: number; y: number; z: number }; yaw: number }; boarding?: unknown } }
        return { camera: v.view?.camera ?? null, boarding: v.view?.boarding ?? null }
      })
      const file = join(out, `${name}-board-${s.toFixed(1)}.png`)
      await writeFile(file, await page.screenshot())
      console.log(`${name} ${s.toFixed(1)} s ${JSON.stringify(cam)}`)
    }
  }
})
