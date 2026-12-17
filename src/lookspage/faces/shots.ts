import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, isFlat, root } from '../../../tools/drive.ts'
import { detail, stationFrame } from '../../assets/looks/brochure/ui/detail.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { views } from './views.ts'

const output = join(root, 'shots/look/faces')
const docs = join(root, 'docs/art/looks/brochure/faces')
for (const dir of [output, docs]) await mkdir(dir, { recursive: true })

const sizes = ROSTER.map((name, i) => {
  const prints = detail[i]
  if (!prints || detail[name] !== prints) throw Error('Roster mismatch at ' + name)
  return { name, ...Object.fromEntries(Object.entries(prints).map(([state, art]) => {
    const bytes = Buffer.byteLength(art)
    if (bytes > 3500) throw Error(`${name} ${state} is ${bytes} bytes`)
    return [state, bytes]
  })) }
})
console.table(sizes)
console.log('stationFrame', Buffer.byteLength(stationFrame))

await driveBuild(180, async (page, url) => {
  for (const view of views) {
    if (process.argv.length > 2 && !process.argv.includes(view)) continue
    await page.goto(url('look-faces.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady === true)
    const faces = await page.locator('.face svg').evaluateAll(nodes => nodes.map(n => {
      const { width, height } = n.getBoundingClientRect()
      return width === height ? width : 0
    }))
    const count = (size: number) => faces.filter(n => n === size).length
    const copies = view === 'night' ? 18 : view === 'day' ? 6 : 0
    if (count(40) !== copies || count(96) !== (view === 'lineup' ? 6 : view === 'in-place-day' ? 1 : copies))
      throw Error('Check face sizes for ' + view)
    if (view === 'in-place-night' && !await page.locator('canvas').evaluate(c => c instanceof HTMLCanvasElement && c.width === 320 && c.height === 180))
      throw Error('Check breach resolution')
    const path = join(output, view + '.png')
    const png = await page.screenshot({ path })
    if (await isFlat(page, png)) throw Error('Blank sheet for ' + view)
    if (view === 'in-place-day') {
      await page.locator('aside').evaluate((card, names) => {
        const label = card.querySelector('strong')!
        const shield = card.querySelector('svg svg')!
        const rule = card.querySelector('rect')!
        for (const width of [240, 264, 320]) {
          card.style.width = width + 'px'
          const crest = shield.getBoundingClientRect()
          const field = label.getBoundingClientRect()
          if (rule.getBoundingClientRect().width !== width - 3 || crest.x + crest.width / 2 !== field.x + field.width / 2)
            throw Error('Misaligned card at ' + width)
          for (const name of names) {
            label.textContent = name
            if (label.scrollWidth > label.clientWidth) throw Error('Clipped ' + name)
          }
        }
      }, ROSTER)
    }
    await copyFile(path, join(docs, view + '.png'))
    console.log(view)
  }
})
