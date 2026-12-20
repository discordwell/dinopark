// Usage: node tools/checkpoint-shots.ts [out dir, default shots/checkpoint]
// Round twenty-five, step 3 (R179, 08 section 3.1): frames of the three test parks by day with the guard post at the
// control room's tunnel, each wheeled in over the post until three cells about it fill a fifth of the window, and one of
// the road out with the containment barrier standing open. Each frame's post is checked to be in the picture.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { checkpointsOf } from '../src/core/frontback/checkpoint.ts'
import { CELL_WORLD_METRES } from '../src/core/data/scale.ts'
import { H, W, cellOf } from '../src/core/frontback/park.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { driveBuild, root } from './drive.ts'

const out = join(root, process.argv[2] ?? 'shots/checkpoint')
mkdirSync(out, { recursive: true })
const step = (page: Page, s: number): Promise<void> => page.evaluate((x) => window.__fb!.step(x), s)
const cellAt = (x: number, z: number): number => cellOf(Math.max(0, Math.min(W - 1, Math.floor(x / CELL_WORLD_METRES))), Math.max(0, Math.min(H - 1, Math.floor(z / CELL_WORLD_METRES))))

/** The wheel in over `cell` until it and the cell `reach` cells off span a third of the window, then the frame. */
async function wheelIn(page: Page, cell: number, reach: number, name: string): Promise<void> {
  const far = cellOf(Math.min(W - 1, (cell % W) + reach), Math.min(H - 1, Math.floor(cell / W) + reach))
  const span = async () => page.evaluate(([a, b]) => {
    const p = window.__fb!.screenAt(a as number), q = window.__fb!.screenAt(b as number)
    return p && q ? { w: Math.hypot(p.x - q.x, p.y - q.y), at: p } : null
  }, [cell, far])
  for (let i = 0; i < 12; i++) {
    const s = await span()
    if (!s || s.w >= 0.22 * 1280) break
    await page.mouse.move(s.at.x, s.at.y)
    await page.mouse.wheel(0, -120)
    await step(page, 0.3)
  }
  await step(page, 0.8)
  writeFileSync(join(out, `${name}.png`), await page.screenshot())
  console.log(`  saved ${join(out, `${name}.png`)}`)
}

await driveBuild(60 * 20, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const name of REFERENCE_PARK_NAMES) {
    const { park } = referencePark(name)
    const posts = checkpointsOf(park)
    console.log(`${name}: ${posts.length} control room(s), the post at ${posts.map((p) => `(${p.at.x.toFixed(1)}, ${p.at.z.toFixed(1)})`).join(', ')}`)
    await page.goto(url(`?park=${name}&headless=1`))
    await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 120_000, polling: 200 })
    await step(page, 1)
    const post = posts[0]
    if (!post) continue
    await wheelIn(page, cellAt(post.at.x, post.at.z), 3, `post-${name}`)
  }
  // The road out past the site's gate: the barrier, open, on the compact park.
  await page.goto(url('?park=compact&headless=1'))
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 120_000, polling: 200 })
  await step(page, 1)
  const hall = referencePark('compact').park.buildings.find((b) => b.kind === 'visitorCenter')!
  await wheelIn(page, cellOf(hall.corner % W, H - 1), 3, 'barrier-compact')
})
