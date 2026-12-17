import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'

const output = join(root, 'shots/look/pens')
const docs = join(root, 'docs/art/looks/brochure/pens')
const names = [
  'fence.wire', 'fence.heavy', 'ground.moat', 'fence.broken', 'fence.light',
  'tunnel.glass', 'tunnel.keeper.hatch', 'relay.box', 'prop.sign.exhibit', 'prop.sign.regulation',
]
const views = [...names.flatMap((name) => [name + '-builder', name + '-breach']), 'set-builder', 'set-pair', 'relay.box-20m']
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })
await driveBuild(300, async (page, url) => {
  const requested = process.argv.slice(2)
  for (const view of requested.length ? requested : views) {
    if (!views.includes(view)) throw Error('Unknown view ' + view)
    await page.goto(url('look-pens.html?view=' + view + '&t=1.14'))
    await page.waitForFunction(() => window.__viewerReady === true)
    const stats = await page.evaluate(() => window.__stats)
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (!stats?.scene.calls || (await isFlat(page, png))) throw Error('No scene for ' + view)
    await copyFile(path, join(docs, view + '.png'))
    console.log(view, stats.scene)
  }
})
