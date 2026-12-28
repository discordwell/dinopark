// Usage: node tools/look/goes-by.ts DIR OUT      DIR: the moments tools/play/goesBy.ts --keep=DIR has written
// Whether he sees it: each moment on the built page through his own eyes, with no time passing, once as it is and once without the large one (window.__fpBare, __fpBareOnly). What is other between the two is
// what he can see of it: a row for each, `pixels` how many (of 640 x 360, by more than FAINT levels of grey), `contrast` the middle one of their differences. Whatever hides it (a tree, a house, the mist, the dark, his own
// lamp's hand) is so counted as it is drawn. Where a flash of lightning is in the one picture and not in the other nothing can be said: no row. The pictures are left in OUT.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { driveBuild, root } from '../drive.ts'
import type { SeenRow } from '../play/goesBy.ts'

const FAINT = 6, FLASH = 60_000
const [dir, out] = process.argv.slice(2) as [string, string]
const names = (await readdir(dir)).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5)).sort()
const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 640, height: 360 })
  page.on('pageerror', (e) => console.error(`PAGE ERROR ${e.message}`))
  for (const name of names) {
    const text = await readFile(join(dir, `${name}.json`), 'utf8'), { breach: b } = JSON.parse(text) as BreachAct
    await writeFile(join(served, `goes-by-${name}.json`), text)
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/goes-by-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // Two pictures' time, for what is laid as it is first seen.
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(1 / 30); window.__dino!.step(0) })
    const whole = await page.screenshot({ path: join(out, `${name}.png`), timeout: 300_000 })
    await page.evaluate(() => { Object.assign(window, { __fpBare: 'animals', __fpBareOnly: 'headline' }); window.__dino!.step(0) })
    const without = await page.screenshot({ timeout: 300_000 })
    const { pixels, contrast } = await page.evaluate(async ([a, c, faint]) => {
      const read = async (png: string): Promise<Uint8ClampedArray> => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), on = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        on.drawImage(image, 0, 0)
        return on.getImageData(0, 0, image.width, image.height).data
      }
      const [p, q] = [await read(a), await read(c)], grey = (x: Uint8ClampedArray, i: number): number => 0.299 * x[i]! + 0.587 * x[i + 1]! + 0.114 * x[i + 2]!, off: number[] = []
      for (let i = 0; i < p.length; i += 4) { const d = Math.abs(grey(p, i) - grey(q, i)); if (d > faint) off.push(d) }
      off.sort((x, y) => x - y)
      return { pixels: off.length, contrast: Math.round((off[off.length >> 1] ?? 0) * 10) / 10 }
    }, [whole.toString('base64'), without.toString('base64'), FAINT] as const)
    if (pixels > FLASH) continue
    const row: SeenRow = { kind: 'seen', name, metres: Math.round(distance(b.headline.at, b.player.at)), pixels, contrast }
    console.log(JSON.stringify(row))
  }
})
