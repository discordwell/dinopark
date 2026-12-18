// Make controls at the proof-only commit, before the kit changes.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const args = process.argv.slice(2)
const wanted = args.filter((a) => !a.startsWith('--'))
const side = args.includes('--control') ? 'before' : 'after'
const out = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/exhibits' : 'shots/exhibits')
await mkdir(out, { recursive: true })
await driveBuild(900, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const name of views) {
    if (wanted.length && !wanted.includes(name)) continue
    await page.goto(url('look-exhibits.html?print=' + name))
    await page.waitForFunction(() => window.__viewerReady)
    const png = await page.screenshot({ path: join(out, name + '-' + side + '.png') })
    if (await isFlat(page, png)) throw Error('Empty ' + name)
    console.log(name, await page.evaluate(() => window.exhibitCount))
  }
})
