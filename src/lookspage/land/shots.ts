// A single still per navigation. Use --control in the original revision.
// See docs/art/looks/brochure/land/review.md for the complete comparison.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { checkChannel } from './channel.ts'
import { reserve, secondDay } from './parks.ts'
import { views } from './views.ts'
const args = process.argv.slice(2)
const control = args.includes('--control'),
  side = control ? 'before' : 'after'
const wanted = args.filter((a) => !a.startsWith('--'))
const out = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/land' : 'shots/land')
await mkdir(out, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const park = secondDay()
  await page.addInitScript((day) => {
    window.landPark = day
  }, park)
  for (const name of views) {
    if (wanted.length && !wanted.includes(name)) continue
    const still = async (suffix: string, t: number) => {
      await page.goto(url('look-land.html?print=' + name + '&t=' + t + (control ? '&control' : '')))
      await page.waitForFunction(() => window.__viewerReady)
      const png = await page.screenshot({ path: join(out, name + '-' + suffix + '.png') })
      if (await isFlat(page, png)) throw Error('Empty ' + name)
      return png
    }
    const first = await still(side, 1.14)
    console.log(name, await page.evaluate(() => window.landCount))
    if (name === 'reserve-wide') checkChannel(reserve(park), join(out, name + '-' + side + '.png'), control)
    if (!control && ['river-bend', 'river', 'moat'].includes(name)) {
      const later = await still('later', 2.64)
      if (first.equals(later)) throw Error('No wave motion in ' + name)
    }
  }
})
