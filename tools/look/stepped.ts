// Usage: DRIVE_NO_BUILD=1 node tools/look/stepped.ts <out dir> <state>... [--hold '{"use":true}'] [--at 0,0.3,1.5] [--fps 30]
//          [--yaw degrees] [--prefix name]
// Look round nineteen: the built game at a saved state, its clock stepped by hand (?headless=1, window.__dino.step at
// 1/--fps), so a frame at a time on the game's clock is what a player at that frame rate would see whatever the
// machine draws. With --hold the input is held from the first step (window.__dino.act({ hold })); --yaw first turns
// the view by that many degrees (a yawDelta on the first tick). Saves <out>/<prefix or state name>-<seconds>.png at
// each --at and prints the rules' tick, whether a job is held and the hurt state if the rules have one.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, ...states] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || states.length === 0) throw new Error('usage: node tools/look/stepped.ts <out dir> <state>... [--hold json] [--at s,s] [--fps 30]')
const fps = Number(flag('--fps', '30'))
const at = flag('--at', '0').split(',').map(Number)
const hold = JSON.parse(flag('--hold', '{}')) as Record<string, unknown>
const yaw = Number(flag('--yaw', '0'))
const prefix = flag('--prefix', '')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const state of states) {
    const from = state.includes('/') ? (isAbsolute(state) ? state : join(root, state)) : join(root, '.audit', 'look-states', state)
    await writeFile(join(served, 'stepped.json'), await readFile(from, 'utf8'))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/stepped.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    if (yaw !== 0) await page.evaluate((d) => window.__dino!.act({ hold: { yawDelta: (d * Math.PI) / 180 } }), yaw)
    await page.evaluate((d) => window.__dino!.step(d), 1 / fps)
    if (Object.keys(hold).length > 0) await page.evaluate((h) => window.__dino!.act({ hold: h }), hold)
    let t = 1 / fps
    const name = prefix || basename(state, '.json')
    for (const s of at) {
      while (t < s - 1e-6) {
        await page.evaluate((d) => window.__dino!.step(d), 1 / fps)
        t += 1 / fps
      }
      const file = join(out, `${name}-${s.toFixed(2)}.png`)
      await page.screenshot({ path: file })
      const seen = await page.evaluate(() => {
        const g = window.__dino!.state().game
        if (g.act !== 'breach') return g.act
        const b = g.breach as unknown as { tick: number; holding: unknown; hurt?: unknown; player: { at: { x: number; z: number } } }
        return JSON.stringify({ tick: b.tick, holding: b.holding ?? null, hurt: b.hurt ?? null, at: [b.player.at.x.toFixed(1), b.player.at.z.toFixed(1)] })
      })
      console.log(`${name} ${s.toFixed(2)} s: ${seen} ${file}`)
    }
    if (Object.keys(hold).length > 0) await page.evaluate(() => window.__dino!.act({ hold: { use: false, moveX: 0, moveZ: 0 } }))
  }
})
