// Usage: node tools/look/luma.ts <a.png> [more.png ...] [--mask m.png | --diff b.png] [--box x0,y0,x1,y1] [--over 113]
// Look round thirty-one, step 6 (the pistol and the glove "under the night's brightest animal"): how bright a part of a
// frame is, counted in a headless page (no image library in the tree): over the pixels a mask marks (magenta, as
// tools/look/far.ts paints the animal over its frame), or that differ from --diff's frame (the three channels' differences
// summed over 24: with pistol-frames.ts' `-noheld` frame, the held pieces alone), or inside a box (shares of the frame's width and height), the luma (0.2126 r + 0.7152 g + 0.0722 b, of the frame's
// own sRGB levels) at the median, the 95th and 99th percentile and the brightest, and how many are brighter than
// --over. One line per frame.
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const files = args.filter((x, i) => !x.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (files.length === 0) throw new Error('usage: node tools/look/luma.ts <a.png> [more.png ...] [--mask m.png] [--box x0,y0,x1,y1]')
const mask = opt('--mask')
const diff = opt('--diff')
const box = (opt('--box') ?? '0,0,1,1').split(',').map(Number)
const over = Number(opt('--over') ?? '255')
const url = async (f: string) => `data:image/png;base64,${(await readFile(f)).toString('base64')}`
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const maskUrl = mask ? await url(mask) : null
  const diffUrl = diff ? await url(diff) : null
  for (const file of files) {
    const r = await page.evaluate(async ([src, m, b, dd]) => {
      const load = (s: string) => new Promise<HTMLImageElement>((done) => {
        const img = new Image()
        img.onload = () => done(img)
        img.src = s
      })
      const pixels = (img: HTMLImageElement) => {
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const g = c.getContext('2d')!
        g.drawImage(img, 0, 0)
        return g.getImageData(0, 0, img.width, img.height).data
      }
      const img = await load(src as string)
      const p = pixels(img)
      const k = m ? pixels(await load(m as string)) : null
      const d = dd ? pixels(await load(dd as string)) : null
      const [x0, y0, x1, y1] = b as readonly number[]
      const ls: number[] = []
      for (let i = 0; i < p.length; i += 4) {
        const x = (i / 4) % img.width, y = Math.floor(i / 4 / img.width)
        if (x < x0! * img.width || x >= x1! * img.width || y < y0! * img.height || y >= y1! * img.height) continue
        if (k && !(k[i]! > 200 && k[i + 1]! < 60 && k[i + 2]! > 200)) continue
        if (d && Math.abs(p[i]! - d[i]!) + Math.abs(p[i + 1]! - d[i + 1]!) + Math.abs(p[i + 2]! - d[i + 2]!) <= 24) continue
        ls.push(0.2126 * p[i]! + 0.7152 * p[i + 1]! + 0.0722 * p[i + 2]!)
      }
      ls.sort((a, c) => a - c)
      const at = (q: number) => (ls.length ? ls[Math.min(ls.length - 1, Math.floor(q * ls.length))]! : NaN)
      return { n: ls.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: ls.at(-1) ?? NaN, above: ls.filter((l) => l > (b as readonly number[])[4]!).length }
    }, [await url(file), maskUrl, [...box, over], diffUrl] as const)
    console.log(`${file}: ${r.n} px; luma median ${r.p50.toFixed(0)}, p95 ${r.p95.toFixed(0)}, p99 ${r.p99.toFixed(0)}, max ${r.max.toFixed(0)}; ${r.above} over ${over}`)
  }
} finally {
  await browser.close()
}
