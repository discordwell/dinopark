// node src/lookspage/crowd/shots.ts [--publish] [view names from views.ts, measure or controls]
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { isAssetName } from '../../contract/asset-names.ts'
import { pairs, views } from './views.ts'

const args = process.argv.slice(2)
const picks = args.filter(a => !a.startsWith('--'))
const original = args.includes('--original')
if (original && isAssetName('prop.ices')) throw Error('Capture controls in the original 598ecee registry. See crowd/review.md.')
const dir = join(root, args.includes('--publish') ? 'docs/art/looks/brochure/crowd' : 'shots/crowd')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const load = async (query: string) => {
    await page.goto(url('look-crowd.html?' + query + (original ? '&original' : '')))
    await page.waitForFunction(() => window.__viewerReady === true)
  }
  page.on('console', m => { if (m.type() === 'log') console.log(m.text()) })
  if (!picks.length || picks.includes('measure')) {
    await load('measure')
    console.log(await page.locator('body').textContent())
  }
  for (const name of original ? pairs : views) {
    if (picks.length && !picks.includes(name)) continue
    await load('view=' + name)
    const path = join(dir, name + (original ? '-before.png' : '-after.png'))
    const png = await page.screenshot({ path })
    if (await isFlat(page, png)) throw Error('Blank ' + name)
    console.log(name)
  }
  if (picks.includes('controls')) {
    await load('view=middle')
    await Promise.all([page.waitForURL(/before/), page.keyboard.press('b')])
    await page.waitForFunction(() => window.__viewerReady && !!document.querySelector('img'))
    const control = join(root, 'docs/art/looks/brochure/crowd/middle-before.png')
    if (!(await page.screenshot()).equals(await readFile(control))) throw Error('Wrong control')
    await Promise.all([page.waitForURL(/view=widest/), page.keyboard.press('ArrowRight')])
    await page.waitForFunction(() => window.__viewerReady && !!document.querySelector('img'))
    await Promise.all([page.waitForURL(/view=widest$/), page.keyboard.press('b')])
    await page.waitForFunction(() => window.__viewerReady && !!document.querySelector('canvas'))
    console.log('Controls matched')
  }
})
