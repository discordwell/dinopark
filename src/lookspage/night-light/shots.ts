import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { names } from './views.ts'
const args = process.argv.slice(2)
const before = args.includes('--before')
const folder = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/night-light' : 'shots/night-light')
await mkdir(folder, { recursive: true })
await driveBuild(240, async (page, url) => {
  await page.goto(url('look-night-light.html?shoot'))
  await page.waitForFunction(() => window.__viewerReady)
  for (const view of names) {
    if (args.some(s => !s.startsWith('--')) && !args.includes(view)) continue
    for (const day of args.includes('--night') ? [false] : [true, false]) {
      const { png, triangles, calls, ms } = await page.evaluate(p => window.nightLight(p.view,p.day),{view,day})
      const label = view + '-' + (day ? 'day' : before ? 'before' : 'after')
      await writeFile(join(folder,label+'.png'), Buffer.from(png.split(',')[1]!, 'base64'))
      console.log(label, triangles, calls, ms.toFixed(1))
    }
  }
})
