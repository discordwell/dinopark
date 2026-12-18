// Usage: DRIVE_NO_BUILD=1 node tools/look/shots.ts <out dir> <state.json>... [--seconds 1] [--fps 4]
// Round fourteen: the built game opened at each saved state (a path, or a name under .audit/look-states), run on idle
// for --seconds at --fps frames a second as a slow machine draws it, and its last frame saved as <out>/<name>.png.
// For judging a place from where a player stands (a station from twenty metres, a pen's sign from the path).
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const seconds = Number(flag('--seconds', '1'))
const fps = Number(flag('--fps', '4'))
const [outArg, ...states] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || states.length === 0) throw new Error('usage: node tools/look/shots.ts <out dir> <state.json>...')
const out = join(root, outArg)
await mkdir(out, { recursive: true })

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const state of states) {
    const from = state.includes('/') ? (isAbsolute(state) ? state : join(root, state)) : join(root, '.audit', 'look-states', state)
    await writeFile(join(served, 'shots.json'), await readFile(from, 'utf8'))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/shots.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < seconds * fps; i++) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
    const file = join(out, `${basename(state, '.json')}.png`)
    await page.screenshot({ path: file })
    console.log(file)
  }
})
