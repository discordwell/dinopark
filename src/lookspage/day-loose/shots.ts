import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { views, pairs } from './views.ts'

const args = process.argv.slice(2)
const wanted = args.filter((a) => !a.startsWith('--'))
const control = args.includes('--control')
const out = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/day-loose' : 'shots/day-loose')
await mkdir(out, { recursive: true })
await driveBuild(1800, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const name of control ? pairs : views) {
    if (wanted.length && !wanted.includes(name)) continue
    await page.goto(url('look-day-loose.html?print=' + name + (control ? '&control' : '')))
    await page.waitForFunction(() => window.__viewerReady)
    const path = join(out, name + (control ? '-before.jpg' : '-after.jpg'))
    const image = await page.screenshot({ path, type: 'jpeg', quality: 95 })
    if (image.length < 40000) throw Error('Empty ' + name)
    const cost = await page.evaluate(() => window.looseCount)
    console.log(name, cost)
    if (name.startsWith('river') && !control && (cost.leaks || cost.probes !== 351))
      throw Error('River samples: ' + cost.probes + ' tested, ' + cost.leaks + ' dry')
  }
})
