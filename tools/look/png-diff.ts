// Usage: node tools/look/png-diff.ts <a.png> <b.png> [--over 8]
// Look round twenty-eight: how two frames differ, counted in a headless page (no image library in the tree): the
// pixels whose largest channel difference is over --over grey levels, the box round them, and the mean of each
// channel of a minus b over those pixels (so a light that adds red shows as a positive red mean).
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const [a, b] = args.filter((x, i) => !x.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!a || !b) throw new Error('usage: node tools/look/png-diff.ts <a.png> <b.png> [--over 8]')
const over = Number(args.includes('--over') ? args[args.indexOf('--over') + 1] : '8')
const url = async (f: string) => `data:image/png;base64,${(await readFile(f)).toString('base64')}`
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const result = await page.evaluate(async ([ua, ub, t]) => {
    const load = (src: string) => new Promise<HTMLImageElement>((done) => {
      const img = new Image()
      img.onload = () => done(img)
      img.src = src
    })
    const [ia, ib] = await Promise.all([load(ua as string), load(ub as string)])
    const pixels = (img: HTMLImageElement) => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const g = c.getContext('2d')!
      g.drawImage(img, 0, 0)
      return g.getImageData(0, 0, img.width, img.height).data
    }
    const [pa, pb] = [pixels(ia), pixels(ib)]
    let n = 0
    const sum = [0, 0, 0]
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < pa.length; i += 4) {
      const d = [pa[i]! - pb[i]!, pa[i + 1]! - pb[i + 1]!, pa[i + 2]! - pb[i + 2]!]
      if (Math.max(...d.map(Math.abs)) <= (t as number)) continue
      n++
      d.forEach((v, k) => (sum[k]! += v))
      const x = (i / 4) % ia.width, y = Math.floor(i / 4 / ia.width)
      box[0] = Math.min(box[0]!, x); box[1] = Math.min(box[1]!, y); box[2] = Math.max(box[2]!, x); box[3] = Math.max(box[3]!, y)
    }
    return { n, of: ia.width * ia.height, mean: sum.map((s) => (n ? s / n : 0)), box }
  }, [await url(a), await url(b), over] as const)
  console.log(`${a} - ${b}: ${result.n} of ${result.of} pixels over ${over}; box ${JSON.stringify(result.box)}; mean r g b ${result.mean.map((m) => m.toFixed(1)).join(' ')}`)
} finally {
  await browser.close()
}
