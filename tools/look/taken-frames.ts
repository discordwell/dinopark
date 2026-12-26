// Usage: node tools/look/taken-frames.ts <out dir> <state.json ...> [--at 0.1,0.35,0.7,1.1,1.4,1.7,1.95,2.2] [--fps 48] [--size 640x360] [--what 0.5,0.4]
// R385: what he sees of what takes him, from states a tick before a death (tools/play/ways.ts --states writes them, ...-00.json). Opens the
// built game at each, steps it idle until the night begins again, and saves the picture at each of --at seconds after the blow as
// <out>/<state>-<centiseconds>.jpg. Prints who took him, how far round from his look it stood, and where he was thrown. --what says what is drawn at that place of
// each picture, nearest first. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const [out, ...rest] = args, states = rest.slice(0, rest.findIndex((a) => a.startsWith('--')) < 0 ? undefined : rest.findIndex((a) => a.startsWith('--')))
if (!out || states.length === 0) throw new Error('usage: node tools/look/taken-frames.ts <out dir> <state.json ...>')
const at = flag('--at', '0.1,0.25,0.5,0.85,1.15,1.45,1.7,1.9,2.3').split(',').map(Number), fps = Number(flag('--fps', '48')), [width, height] = flag('--size', '640x360').split('x').map(Number) as [number, number]
const what = flag('--what', '').split(',').map(Number)
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const state of states) {
    const name = basename(state, '.json')
    await writeFile(join(served, 'taken.json'), await readFile(state, 'utf8'))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/taken.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const step = (dt: number) => page.evaluate((s) => window.__dino!.step(s), dt)
    const now = () => page.evaluate(() => { const g = window.__dino!.state().game; return g.act === 'breach' ? { reloads: g.breach.reloads, hits: g.breach.hits.length } : { reloads: -1, hits: 0 } })
    const was = await now()
    await step(0)
    let n = 0
    while ((await now()).reloads === was.reloads && n++ < fps * 3) await step(1 / fps)
    if (n > fps * 3) { console.log(`${name}: nobody died within three seconds`); continue }
    let t = 0
    for (const s of at) {
      while (t < s - 1e-6) { await step(1 / fps); t += 1 / fps }
      await page.screenshot({ path: join(out, `${name}-${String(Math.round(s * 100)).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      if (what.length === 2) console.log(`${name} ${s}: ${(await page.evaluate(([u, v]) => (window as unknown as { __fpAt(u: number, v: number): string[] }).__fpAt(u!, v!), what)).slice(0, 4).join(' | ')}`)
    }
    console.log(`${name}: after ${n} ticks`)
  }
})
