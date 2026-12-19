// Usage: node tools/actors/coat-read.ts <out dir> <state files or dirs...> [--shots]
// Lane/actors round sixteen, step 5 (the owner: "if you spent forever painting a dinosaur, then that painted dinosaur should
// show up a lot"): how much of a painted animal's body the night's print shows in its coat's colour. Opens the built game at
// each saved breach state (tools/actors/painted-stage.ts writes them, each naming its animal and coat in `_read`), draws the
// frame as it is and with every animal flat magenta (window.__fpBare = 'mask', src/game/fp/actors.ts), and counts, over the
// silhouette's print pixels, those whose colour is the coat's: a hue within HUE degrees of the coat's ink, chroma of
// CHROMA or more (of 255), so a near-black pixel never counts. Prints per state the body's pixels, the share in the coat,
// and the body's mean colour; writes <out dir>/coat-read.json.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { coatInk } from '../../src/assets/looks/brochure/coats.ts'
import { driveBuild, root } from '../drive.ts'

const HUE = 30
const CHROMA = 14
/** A silhouette pixel: the magenta draw differs from the first by this much (as edge.ts). */
const SILHOUETTE = 90

const args = process.argv.slice(2)
const shots = args.includes('--shots')
const [outDir, ...given] = args.filter((a) => !a.startsWith('--'))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/coat-read.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

/** The hue of a colour in degrees, 0 to 360 (as the page's own count reads each pixel's). */
const hueOf = (r: number, g: number, b: number): number => {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max === min) return 0
  const d = max - min
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}

interface Read { readonly name: string; readonly coat: string; readonly body: number; readonly inCoat: number; readonly mean: readonly number[] }
const reads: Read[] = []

await driveBuild(6 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'coat-states')
  await mkdir(served, { recursive: true })
  for (const file of files) {
    const name = basename(file, '.json')
    const text = await readFile(file, 'utf8')
    const coat = (JSON.parse(text) as { _read?: { coat: keyof typeof coatInk } })._read?.coat
    if (coat === undefined || !Object.hasOwn(coatInk, coat)) throw new Error(`${file}: no _read.coat`)
    const ink = parseInt(coatInk[coat].slice(1), 16)
    const hue = hueOf((ink >> 16) & 255, (ink >> 8) & 255, ink & 255)
    await writeFile(join(served, `${name}.json`), text)
    await page.goto(url(`index.html?headless=1&seed=1&state=coat-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // Round eighteen: a state carrying `_coats` (tools/actors/leader-stage.ts) has those animals painted.
    const coats = (JSON.parse(text) as { _coats?: Record<string, string> })._coats ?? null
    await page.evaluate((c) => void ((globalThis as { __fpCoats?: Record<string, string> }).__fpCoats = c ?? undefined), coats)
    const png: string[] = []
    for (const bare of [null, 'mask'] as const) {
      await page.evaluate((b) => {
        ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
        window.__dino!.step(0)
      }, bare)
      const shot = await page.screenshot({ ...(shots ? { path: join(out, `${name}${bare ? `-${bare}` : ''}.png`) } : {}) })
      png.push(`data:image/png;base64,${shot.toString('base64')}`)
    }
    const read = await page.evaluate(
      async ([a, m, silhouette, hue, within, chroma]) => {
        const pixels = async (data: string) => {
          const image = new Image()
          image.src = data
          await image.decode()
          const canvas = new OffscreenCanvas(image.width, image.height)
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(image, 0, 0)
          return { w: image.width, h: image.height, d: ctx.getImageData(0, 0, image.width, image.height).data }
        }
        const [pa, pm] = [await pixels(a as string), await pixels(m as string)]
        const W = Math.floor(pa.w / 3), H = Math.floor(pa.h / 3)
        const at = (x: number, y: number) => ((y * 3 + 1) * pa.w + x * 3 + 1) * 4
        const differ = (i: number) => Math.abs(pa.d[i]! - pm.d[i]!) + Math.abs(pa.d[i + 1]! - pm.d[i + 1]!) + Math.abs(pa.d[i + 2]! - pm.d[i + 2]!)
        let body = 0, inCoat = 0
        let sr = 0, sg = 0, sb = 0
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const i = at(x, y)
            // Magenta in the mask draw, and not magenta-ish already in the first (nothing in the night is).
            if (!(pm.d[i]! > 200 && pm.d[i + 1]! < 60 && pm.d[i + 2]! > 200) || differ(i) <= (silhouette as number)) continue
            const [r, g, b] = [pa.d[i]!, pa.d[i + 1]!, pa.d[i + 2]!]
            body++
            sr += r; sg += g; sb += b
            const max = Math.max(r, g, b), min = Math.min(r, g, b)
            if (max - min < (chroma as number)) continue
            const d = max - min
            const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
            const off = Math.abs((((h * 60 + 360) % 360) - (hue as number) + 540) % 360 - 180)
            if (off <= (within as number)) inCoat++
          }
        return { body, inCoat, mean: [sr, sg, sb].map((s) => (body ? Math.round(s / body) : 0)) }
      },
      [png[0]!, png[1]!, SILHOUETTE, hue, HUE, CHROMA] as const,
    )
    reads.push({ name, coat, ...read })
    console.log(`${name} (${coat}): body ${read.body} print pixels, in its coat ${read.inCoat} (${read.body ? Math.round((100 * read.inCoat) / read.body) : 0}%), mean rgb ${read.mean.join(',')}`)
  }
})

await writeFile(join(out, 'coat-read.json'), JSON.stringify(reads, null, 1))
