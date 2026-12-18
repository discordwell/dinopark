// Usage: node tools/actors/edge.ts <out dir> <state files or dirs...> [--shots]
// How much of an animal's outline the night's print shows against what lies behind it (lane/actors round four,
// step 4: "at 15 m and more a large animal is a near-black shape against dark ground"). Opens the built game at
// each saved breach state (tools/actors/alive.ts find writes them) and draws the frame three times: as it is,
// with the animals drawn at no size (what lies behind them), and with every animal flat magenta (its whole
// silhouette, window.__fpBare = 'mask', src/game/fp/actors.ts). Its outline is the silhouette's print pixels
// that have a neighbour outside it. A pixel of the outline (or the body) `shows` when the first draw differs
// from the second there by more than SHOWS (summed over red, green and blue, of 255 each). Prints per state the
// outline's pixels and the share that shows, and the same for the whole body; writes <out dir>/edge.json.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

/** As tools/actors/seen-frames.ts counts a print pixel as changed. */
const SHOWS = 24
/** A silhouette pixel: the magenta draw differs from the bare one by this much. */
const SILHOUETTE = 90

const args = process.argv.slice(2)
const shots = args.includes('--shots')
const [outDir, ...given] = args.filter((a) => !a.startsWith('--'))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/edge.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Edge { readonly name: string; readonly outline: number; readonly outlineShows: number; readonly body: number; readonly bodyShows: number }
const edges: Edge[] = []

await driveBuild(6 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'edge-states')
  await mkdir(served, { recursive: true })
  for (const file of files) {
    const name = basename(file, '.json')
    await writeFile(join(served, `${name}.json`), await readFile(file))
    await page.goto(url(`index.html?headless=1&seed=1&state=edge-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const png: string[] = []
    // The mask last: it leaves the animals magenta until the page is loaded again.
    for (const bare of [null, 'animals', 'mask'] as const) {
      await page.evaluate((b) => {
        ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
        window.__dino!.step(0)
      }, bare)
      const shot = await page.screenshot({ ...(shots ? { path: join(out, `${name}${bare ? `-${bare}` : ''}.png`) } : {}) })
      png.push(`data:image/png;base64,${shot.toString('base64')}`)
    }
    const edge = await page.evaluate(
      async ([a, b, m, shows, silhouette]) => {
        const pixels = async (data: string) => {
          const image = new Image()
          image.src = data
          await image.decode()
          const canvas = new OffscreenCanvas(image.width, image.height)
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(image, 0, 0)
          return { w: image.width, h: image.height, d: ctx.getImageData(0, 0, image.width, image.height).data }
        }
        const [pa, pb, pm] = [await pixels(a as string), await pixels(b as string), await pixels(m as string)]
        // One print pixel is 3 x 3 of the 960 x 540 shot: read its middle.
        const W = Math.floor(pa.w / 3), H = Math.floor(pa.h / 3)
        const at = (x: number, y: number) => ((y * 3 + 1) * pa.w + x * 3 + 1) * 4
        const differ = (p: Uint8ClampedArray, q: Uint8ClampedArray, i: number) => Math.abs(p[i]! - q[i]!) + Math.abs(p[i + 1]! - q[i + 1]!) + Math.abs(p[i + 2]! - q[i + 2]!)
        const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && differ(pm.d, pb.d, at(x, y)) > (silhouette as number)
        let outline = 0, outlineShows = 0, body = 0, bodyShows = 0
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            if (!inside(x, y)) continue
            const seen = differ(pa.d, pb.d, at(x, y)) > (shows as number)
            body++
            if (seen) bodyShows++
            if (inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1)) continue
            outline++
            if (seen) outlineShows++
          }
        return { outline, outlineShows, body, bodyShows }
      },
      [png[0]!, png[1]!, png[2]!, SHOWS, SILHOUETTE] as const,
    )
    edges.push({ name, ...edge })
    const pct = (n: number, d: number) => `${d ? Math.round((100 * n) / d) : 0}%`
    console.log(`${name}: outline ${edge.outline} print pixels, shows ${edge.outlineShows} (${pct(edge.outlineShows, edge.outline)}); body ${edge.body}, shows ${edge.bodyShows} (${pct(edge.bodyShows, edge.body)})`)
  }
})

await writeFile(join(out, 'edge.json'), JSON.stringify(edges, null, 1))
const sum = (f: (e: Edge) => number) => edges.reduce((s, e) => s + f(e), 0)
const framed = edges.filter((e) => e.outline > 0)
console.log(`all: ${framed.length} states with an animal in the frame; outline ${sum((e) => e.outline)} print pixels, shows ${sum((e) => e.outlineShows)} (${Math.round((100 * sum((e) => e.outlineShows)) / Math.max(1, sum((e) => e.outline)))}%); body ${sum((e) => e.body)}, shows ${sum((e) => e.bodyShows)} (${Math.round((100 * sum((e) => e.bodyShows)) / Math.max(1, sum((e) => e.body)))}%)`)
