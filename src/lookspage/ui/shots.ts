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
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (await isFlat(page, png)) throw Error('Blank sheet for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, await page.locator('main').getAttribute('data-cost') ?? '')
  }
})
