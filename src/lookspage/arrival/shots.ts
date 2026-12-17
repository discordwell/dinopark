// node src/lookspage/arrival/shots.ts [first court walk ...]
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { LINEAR_SHAPE } from '../../../tools/shapes/plans.ts'
import { playShape } from '../../../tools/shapes/play.ts'
import { seedOf } from '../../core/ids.ts'
import { isNight, views } from './views.ts'

const out = join(root, 'docs/art/looks/brochure/arrival')
const wanted = views.filter(v => process.argv.length === 2 || process.argv.includes(v))
if (!wanted.length) throw Error('Unknown view')
await mkdir(out, { recursive: true })
const run = wanted.some(v => v.startsWith('far') || isNight(v))
  ? playShape(LINEAR_SHAPE, seedOf(1)) : null
await driveBuild(900, async (page, url) => {
  if (run) await page.addInitScript(data => Object.assign(window, { arrivalPark: data }), { built: run.built, door: run.beats.door })
  page.on('console', msg => { if (msg.text().startsWith('Lens')) console.log(msg.text()) })
  for (const view of wanted) {
    await page.goto(url('look-arrival.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady)
    const png = await page.screenshot({ path: join(out, view + '.png') })
    if (await isFlat(page, png)) throw Error('Empty ' + view)
    console.log(view)
  }
})
