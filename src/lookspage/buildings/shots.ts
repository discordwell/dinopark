import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const output = join(root, 'shots/look/buildings')
const docs = join(root, 'docs/art/looks/brochure/buildings')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
await driveBuild(300, async (page, url) => {
  for (const view of views) {
    if (process.argv.length > 2 && !process.argv.includes(view)) continue
    await page.goto(url('look-buildings.html?view=' + view + '&t=1.14'))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('No scene for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
  }
})
