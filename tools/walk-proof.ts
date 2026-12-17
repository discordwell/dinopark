import { join } from 'node:path'
import { driveBuild, isFlat, root } from './drive.ts'

// Eye-height check of the game's stretched walk, without the scene's separate kerb.
await driveBuild(120, async (page, url) => {
  for (const dark of [false, true]) {
    await page.goto(url('look-brochure.html?view=breach-strip' + (dark ? '&dark' : '')))
    await page.waitForFunction(() => window.__viewerReady)
    const path = join(root, 'docs/art/looks/brochure', dark ? 'strip-dark.png' : 'strip.png')
    if (await isFlat(page, await page.screenshot({ path }))) throw Error('No paving proof')
  }
})
