// Usage: node tools/look/air.ts <out dir> [state...]   (default: the follower's first arrow at a relay and a station per park)
// Round twelve (R126 (a), "nothing else in the air"): opens the built game at each saved state (.audit/look-states),
// steps one frame, and prints which night marks the frame drew (marks.ts counted, window.__fpMarks) with the frame
// (<out>/<state>.png). DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const [outArg, ...states] = process.argv.slice(2)
if (!outArg) throw new Error('usage: node tools/look/air.ts <out dir> [state...]')
const out = join(root, outArg)
await mkdir(out, { recursive: true })
const names = states.length ? states : ['outside-compact.json', 'outside-exposed.json', 'outside-sprawling.json', 'r12/compact-03-arrow-staffed.json', 'r12/sprawling-03-arrow-staffed.json', 'r12/exposed-04-arrow-fault.json', 'r12/sprawling-05-arrow-fault.json']

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const name of names) {
    await writeFile(join(served, 'air.json'), await readFile(join(root, '.audit', 'look-states', name), 'utf8'))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/air.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 3; i++) await page.evaluate(() => window.__dino!.step(1 / 30))
    const marks = await page.evaluate(() => (window as unknown as { __fpMarks?: () => Record<string, number> }).__fpMarks?.() ?? {})
    const base = name.replace(/\.json$/, '').replace(/\//g, '-')
    await page.screenshot({ path: join(out, `${base}.png`) })
    console.log(`${name}: ${Object.entries(marks).map(([k, n]) => `${k} ${n}`).join(', ') || 'no marks'}`)
  }
})
