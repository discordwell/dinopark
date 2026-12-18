// One still per navigation. See docs/art/looks/brochure/ground/review.md.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { checkChannel } from '../land/channel.ts'
import { reserve, secondDay } from '../land/parks.ts'
import { views } from './views.ts'
const args = process.argv.slice(2)
const side = args.includes('--control') ? 'before' : args.includes('--study') ? 'study' : 'after'
const wanted = args.filter((a) => !a.startsWith('--'))
const out = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/ground' : 'shots/ground')
await mkdir(out, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const park = secondDay()
  await page.addInitScript((day) => {
    window.groundPark = day
  }, park)
  for (const name of views) {
    if (wanted.length && !wanted.includes(name)) continue
    await page.goto(url('look-ground.html?print=' + name))
    await page.waitForFunction(() => window.__viewerReady)
    const path = join(out, name + '-' + side + '.png')
    const png = await page.screenshot({ path })
    if (await isFlat(page, png)) throw Error('Empty ' + name)
    console.log(name, await page.evaluate(() => window.groundCount))
    if (name === 'reserve-wide') checkChannel(reserve(park), path, false)
  }
})
