// Usage: node tools/actors/body-frames.ts <out dir> <state files or dirs...> [--shots]
// Round ten, step 2 (a raptor seen where it stands at 15 to 40 m at night; "measure it, do not judge it by eye alone"):
// opens the built game at each state tools/actors/body-stage.ts wrote and draws the frame four times, stepped on the game's
// clock (step 0): as it is, without the eyes, with the animals at no size (the ground behind them) and with every animal
// flat magenta (its whole silhouette; window.__fpBare, src/game/fp/actors.ts). On the 320 x 180 print (a 960 x 540 shot is
// it at 3x; each print pixel read at its middle) a pixel of the silhouette `shows` when the frame differs from the ground
// behind by more than the print's dither: one RGB555 step on each of red, green and blue (8 of 255 each, SHOWS summed).
// Prints per state the silhouette's pixels; of them, those the body shows without its eyes, and with them; the rows
// from the highest to the lowest pixel that shows (how tall it reads); the median contrast over the silhouette (the
// difference from the ground, in grey levels of 255, without the eyes) and the pixels that stand STRONG levels or more
// off the ground; and the ground's mean grey behind it (0 to 255).
// Writes <out dir>/body.json; --shots keeps each frame and a crop round the animal at 4x (<name>-crop.png).
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

/** One RGB555 step on each channel, summed: what the print's ordered dither alone can change. */
const SHOWS = 24
/** A silhouette pixel: the magenta draw differs from the bare one by this much (tools/actors/edge.ts). */
const SILHOUETTE = 90
/** Grey levels (of 255) off the ground behind that a pixel of the body reads plainly at. */
const STRONG = 20

const args = process.argv.slice(2)
const shots = args.includes('--shots')
const [outDir, ...given] = args.filter((a) => !a.startsWith('--'))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/body-frames.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Body { readonly name: string; readonly silhouette: number; readonly body: number; readonly withEyes: number; readonly rows: number; readonly contrast: number; readonly strong: number; readonly ground: number }
const bodies: Body[] = []

await driveBuild(6 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'body-states')
  await mkdir(served, { recursive: true })
  for (const file of files) {
    const name = basename(file, '.json')
    await writeFile(join(served, `${name}.json`), await readFile(file))
    await page.goto(url(`index.html?headless=1&seed=1&state=body-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const png: string[] = []
    // The mask last: it leaves the animals magenta until the page is loaded again.
    for (const bare of [null, 'eyes', 'animals', 'mask'] as const) {
      await page.evaluate((b) => {
        ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
        window.__dino!.step(0)
      }, bare)
      const shot = await page.screenshot({ ...(shots && bare === null ? { path: join(out, `${name}.png`) } : {}) })
      png.push(`data:image/png;base64,${shot.toString('base64')}`)
    }
    const read = await page.evaluate(
      async ([full, noEyes, bare, mask, shows, silhouette, strongLevels, crop]) => {
        const pixels = async (data: string) => {
          const image = new Image()
          image.src = data
          await image.decode()
          const canvas = new OffscreenCanvas(image.width, image.height)
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(image, 0, 0)
          return { w: image.width, h: image.height, d: ctx.getImageData(0, 0, image.width, image.height).data, image }
        }
        const [pf, pe, pb, pm] = [await pixels(full as string), await pixels(noEyes as string), await pixels(bare as string), await pixels(mask as string)]
        const W = Math.floor(pf.w / 3), H = Math.floor(pf.h / 3)
        const at = (x: number, y: number) => ((y * 3 + 1) * pf.w + x * 3 + 1) * 4
        const differ = (p: Uint8ClampedArray, q: Uint8ClampedArray, i: number) => Math.abs(p[i]! - q[i]!) + Math.abs(p[i + 1]! - q[i + 1]!) + Math.abs(p[i + 2]! - q[i + 2]!)
        let sil = 0, body = 0, withEyes = 0, ground = 0, top = Infinity, bottom = -Infinity
        const levels: number[] = []
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const i = at(x, y)
            if (differ(pm.d, pb.d, i) <= (silhouette as number)) continue
            sil++
            ground += (pb.d[i]! + pb.d[i + 1]! + pb.d[i + 2]!) / 3
            ;[x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)]
            levels.push(differ(pe.d, pb.d, i) / 3)
            if (differ(pe.d, pb.d, i) > (shows as number)) {
              body++
              top = Math.min(top, y)
              bottom = Math.max(bottom, y)
            }
            if (differ(pf.d, pb.d, i) > (shows as number)) withEyes++
          }
        let cropped: string | null = null
        if (crop && sil > 0) {
          // The animal and 12 print pixels round it, each print pixel 4 x 4.
          const m = 12
          const cx = Math.max(0, x0 - m), cy = Math.max(0, y0 - m)
          const cw = Math.min(W, x1 + m + 1) - cx, ch = Math.min(H, y1 + m + 1) - cy
          const canvas = new OffscreenCanvas(cw * 4, ch * 4)
          const ctx = canvas.getContext('2d')!
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(pf.image, cx * 3, cy * 3, cw * 3, ch * 3, 0, 0, cw * 4, ch * 4)
          const blob = await canvas.convertToBlob({ type: 'image/png' })
          const bytes = new Uint8Array(await blob.arrayBuffer())
          let s = ''
          for (const b of bytes) s += String.fromCharCode(b)
          cropped = btoa(s)
        }
        levels.sort((p, q) => p - q)
        const contrast = levels.length ? Math.round(levels[Math.floor(levels.length / 2)]!) : 0
        const strong = levels.filter((l) => l >= (strongLevels as number)).length
        return { silhouette: sil, body, withEyes, rows: body ? bottom - top + 1 : 0, contrast, strong, ground: sil ? Math.round(ground / sil) : 0, cropped }
      },
      [png[0]!, png[1]!, png[2]!, png[3]!, SHOWS, SILHOUETTE, STRONG, shots] as const,
    )
    if (read.cropped) await writeFile(join(out, `${name}-crop.png`), Buffer.from(read.cropped, 'base64'))
    const row = { name, silhouette: read.silhouette, body: read.body, withEyes: read.withEyes, rows: read.rows, contrast: read.contrast, strong: read.strong, ground: read.ground }
    bodies.push(row)
    const pct = (n: number) => `${row.silhouette ? Math.round((100 * n) / row.silhouette) : 0}%`
    console.log(`${name}: silhouette ${row.silhouette} px, body shows ${row.body} (${pct(row.body)}), with eyes ${row.withEyes} (${pct(row.withEyes)}), ${row.rows} rows tall, contrast ${row.contrast}, strong ${row.strong} (${pct(row.strong)}), ground ${row.ground}`)
  }
})

await writeFile(join(out, 'body.json'), JSON.stringify(bodies, null, 1))
