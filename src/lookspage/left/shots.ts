// node src/lookspage/left/shots.ts [--publish] [pushchair bench ...]
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { views } from './views.ts'

const args = process.argv.slice(2)
const wanted = args.filter(s => !s.startsWith('--'))
const dir = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/left' : 'shots/left')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.goto(url('look-left.html?view=' + (wanted[0] ?? views[0])))
  await page.waitForFunction(() => window.__viewerReady)
  for (const [index, name] of views.entries()) {
    if (wanted.length && !wanted.includes(name)) continue
    const data = await page.evaluate(i => window.leftShot(i), index)
    await writeFile(join(dir, name + '.png'), Buffer.from(data.split(',')[1]!, 'base64'))
    console.log(name)
  }
})
