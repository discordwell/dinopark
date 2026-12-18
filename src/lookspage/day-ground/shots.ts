import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const args = process.argv.slice(2)
const wanted = args.filter((a) => !a.startsWith('--'))
const side = args.includes('--control') ? 'before' : args.includes('--study') ? 'study' : 'after'
const out = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/day-ground' : 'shots/day-ground')
await mkdir(out, { recursive: true })
await driveBuild(1800, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const name of wanted.length ? wanted : views) {
    await page.goto(url('look-day-ground.html?print=' + name))
    await page.waitForFunction(() => window.__viewerReady)
    if (name === 'pools') {
      await page.locator('canvas').screenshot({ path: join(out, 'pools-after.png') })
      continue
    }
    const path = join(out, name + '-' + side + '.jpg')
    const image = await page.screenshot({ path, type: 'jpeg', quality: 95 })
    if (image.length < 40000) throw Error('Empty ' + name)
    const cost = await page.evaluate(() => window.islandCost)
    console.log(name, cost)
    const r = cost.river
    if (r && (!r.cells || r.probes !== 9 * r.cells || r.leaks)) throw Error('Incomplete river')
  }
})
