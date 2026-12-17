import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const output = join(root, 'shots/look/fx')
const docs = join(root, 'docs/art/looks/brochure/fx')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
const requested = process.argv.slice(2)
await driveBuild(300, async (page, url) => {
  for (const view of requested.length ? requested : views) {
    if (!views.includes(view)) throw Error('Unknown view ' + view)
    await page.goto(url('look-fx.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('No scene for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
  }
})
