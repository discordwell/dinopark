import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'

const output = join(root, 'shots/look/herd')
const docs = join(root, 'docs/art/looks/brochure/herd')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
const species = ['stegosaurus', 'gallimimus', 'triceratops', 'diplodocus']
const views = [
  ...species.flatMap((s) => [s + '-builder', 'animal.' + s + '-breach']),
  'triceratops-charge',
  'diplodocus-feeding',
  'set-pair',
  'set-builder',
  ...species.map((s) => 'animal.' + s + '-builder'),
  'herd-far',
  'set-overview',
]
const requested = process.argv.slice(2)
await driveBuild(300, async (page, url) => {
  for (const view of requested.length ? requested : views) {
    await page.goto(url('look-herd.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('No scene for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
  }
})
