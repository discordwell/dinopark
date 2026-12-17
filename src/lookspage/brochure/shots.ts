import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'

const output = join(root, 'shots/look/brochure'),
  docs = join(root, 'docs/art/looks/brochure')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
await driveBuild(300, async (page, url) => {
  for (const view of [
    'builder',
    'builder-near',
    'builder-far',
    'builder-park',
    'breach-gate',
    'breach-center',
    'breach-path',
    'pair',
  ]) {
    await page.goto(url('look-brochure.html?view=' + view + '&t=1.14'))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('No scene for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
    if (view === 'breach-center') {
      await page.goto(url('look-brochure.html?view=breach-center&t=1.14&rows=270'))
      await page.waitForFunction(() => window.__viewerReady === true)
      await page.screenshot({ path: join(output, 'breach-center-480.png') })
    }
  }
})
