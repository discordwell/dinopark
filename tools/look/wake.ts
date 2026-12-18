// Usage: node tools/look/wake.ts <state> <out dir> [--fps 60] [--seconds 4]
// Round twelve (R119, R80): a death and the waking after it, frame by frame. Opens the built game at a saved state
// (.audit/look-states) just before a death, steps it idle at --fps until the rules reload, then saves every frame for
// --seconds from the reload (the kept last sight for WAKE.holdSeconds, then the red beat over where you wake, then the
// view back) as <out>/<fps>-<ms>.png, and prints each frame's time with the words on the screen (the HUD's visible
// text) and which way the view faces. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [state, outArg] = args
if (!state || !outArg) throw new Error('usage: node tools/look/wake.ts <state> <out dir> [--fps 60] [--seconds 4]')
const fps = Number(flag('--fps', '60'))
const seconds = Number(flag('--seconds', '4'))
const out = join(root, outArg)
await mkdir(out, { recursive: true })

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'wake.json'), await readFile(join(root, '.audit', 'look-states', state), 'utf8'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/wake.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  const reloads = () => page.evaluate(() => { const g = window.__dino!.state().game; return g.act === 'breach' ? g.breach.reloads : -1 })
  const start = await reloads()
  let n = 0
  while ((await reloads()) === start && n++ < fps * 60) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
  if ((await reloads()) === start) throw new Error('no death within a minute')
  for (let i = 0; i <= seconds * fps; i++) {
    const ms = Math.round((i * 1000) / fps)
    await page.screenshot({ path: join(out, `${fps}-${String(ms).padStart(4, '0')}.png`) })
    const seen = await page.evaluate(() => {
      const words = [...document.querySelectorAll<HTMLElement>('.fp-hud *, .help, .caption')]
        .filter((e) => e.offsetParent !== null && e.children.length === 0 && (e.textContent ?? '').trim() !== '' && Number(getComputedStyle(e).opacity) > 0.05)
        .map((e) => (e.textContent ?? '').trim())
      const g = window.__dino!.state().game
      return { words: [...new Set(words)], yaw: g.act === 'breach' ? g.breach.player.yaw : null }
    })
    console.log(`${(ms / 1000).toFixed(3)} s: ${seen.words.join(' | ') || '(no words)'}; rules' yaw ${seen.yaw === null ? '-' : ((seen.yaw * 180) / Math.PI).toFixed(0)}°`)
    await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
  }
})
