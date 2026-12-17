import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
const output = join(root, 'shots/look/pack'),
  docs = join(root, 'docs/art/looks/brochure/pack')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
const list = ['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy', 'person.detail', 'person.keeper']
const views = [
  'velociraptor-tunnel',
  'pack-truce',
  'detail-six',
  'set-pair',
  ...list.flatMap((n) => [n + '-builder', n + '-breach']),
  'set-builder',
]
await driveBuild(450, async (page, url) => {
  for (const view of views) {
    if (process.argv[2] && !view.includes(process.argv[2])) continue
    await page.goto(url('look-pack.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('Empty view ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
  }
})
