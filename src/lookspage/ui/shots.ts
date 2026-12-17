import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const output = join(root, 'shots/look/ui')
const docs = join(root, 'docs/art/looks/brochure/ui')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
await driveBuild(180, async (page, url) => {
  for (const view of views) {
    if (process.argv.length > 2 && !process.argv.includes(view)) continue
    await page.goto(url('look-ui.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady === true)
    // Measure CSS pixels, so a change to the proof layout can't silently shrink a test.
    const sizes = await page.locator('svg').evaluateAll(nodes => nodes.map(n => {
      const { width, height } = n.getBoundingClientRect()
      return `${width}x${height}`
    }))
    function check(w: number, h: number, expected: number) {
      if (sizes.filter(s => s === `${w}x${h}`).length !== expected) throw Error(`Check ${view} at ${w}x${h}`)
    }
    if (view === 'advisor') for (const n of [48, 160]) check(n, n, 4)
    if (view === 'icons') for (const n of [28, 56]) check(n, n, 46)
    if (view === 'cards') check(216, 136, 7)
    if (view === 'emblem') for (const n of [24, 96]) check(n, n, 3)
    if (view === 'in-place') {
      check(24, 24, 1)
      check(48, 48, 1)
      if (await page.locator('.nm').evaluateAll(names => names.some(n => n.scrollWidth > n.clientWidth)))
        throw Error('Truncated palette text')
    }
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (await isFlat(page, png)) throw Error('Blank sheet for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, await page.locator('main').getAttribute('data-cost') ?? '')
  }
})
