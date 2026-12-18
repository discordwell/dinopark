// Usage: node tools/actors/feed-frames.ts <out dir> <state files or dirs...> [--fps 4] [--seconds 2] [--shots]
// Round six, step 3 ("a feeder does not read as a raptor at forty metres ... measured on a print"): opens the built game
// at each state tools/actors/shot-stage.ts wrote (with --aside, so the animal stands clear of the rifle), lets the night
// run without firing, and at each 1/fps s counts on the print the named animal's body (drawn against it drawn at no size)
// and every pair of eyes (drawn against drawn without eyes), the eyes' pixels sorted by their tone's hue: teal (a look),
// amber (marked: coming), a still raptor's (EYES.stillTone), or none of them (the white catch-light, the black slit). A 960x540
// shot is the 320x180 print at 3x, so nine shot pixels are one print pixel.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { EYES } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const fps = Number(flag('--fps') ?? 4)
const seconds = Number(flag('--seconds') ?? 2)
const keep = args.includes('--shots')
const values = new Set([flag('--fps'), flag('--seconds')])
const [outDir, ...given] = args.filter((a, i) => !a.startsWith('--') && !(values.has(a) && args[i - 1]?.startsWith('--')))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/feed-frames.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.startsWith('shot-') && f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

/** The hue (degrees) of an rgb colour in 0..1. */
const hueOf = ([r, g, b]: readonly number[]): number => {
  const max = Math.max(r!, g!, b!)
  const d = max - Math.min(r!, g!, b!)
  if (d === 0) return 0
  const h = max === r ? ((g! - b!) / d) % 6 : max === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4
  return (h * 60 + 360) % 360
}
/** The gaze shader's tones (src/assets/looks/brochure/gaze.ts), by hue. */
const TONES = { teal: hueOf([0.66, 0.94, 0.82]), amber: hueOf([1, 0.58, 0.13]), still: hueOf(EYES.stillTone) }

interface Frame { readonly s: number; readonly body: number; readonly eyes: Record<string, number> }
const results: { name: string; key: string; frames: Frame[] }[] = []

await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'feed-states')
  await mkdir(served, { recursive: true })
  /** Print pixels that differ between two shots, sorted by the tone of the first's colour when `tones`. */
  const differ = (a: string, b: string, tones: Record<string, number> | null) =>
    page.evaluate(async ([a, b, tones]) => {
      const pixels = async (data: string) => {
        const image = new Image()
        image.src = data
        await image.decode()
        const canvas = new OffscreenCanvas(image.width, image.height)
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        return ctx.getImageData(0, 0, image.width, image.height).data
      }
      const [pa, pb] = [await pixels(a!), await pixels(b!)]
      const count: Record<string, number> = { all: 0 }
      for (let i = 0; i < pa.length; i += 4) {
        const [r, g, bl] = [pa[i]! / 255, pa[i + 1]! / 255, pa[i + 2]! / 255]
        if (Math.abs(pa[i]! - pb[i]!) + Math.abs(pa[i + 1]! - pb[i + 1]!) + Math.abs(pa[i + 2]! - pb[i + 2]!) <= 24) continue
        count.all!++
        if (!tones) continue
        const max = Math.max(r, g, bl)
        const d = max - Math.min(r, g, bl)
        let tone = 'other'
        if (max > 0.25 && d / max > 0.25) {
          const h6 = max === r ? ((g - bl) / d) % 6 : max === g ? (bl - r) / d + 2 : (r - g) / d + 4
          const h = (h6 * 60 + 360) % 360
          let best = Infinity
          for (const [name, hue] of Object.entries(tones)) {
            const gap = Math.min(Math.abs(h - hue), 360 - Math.abs(h - hue))
            if (gap < best) [best, tone] = [gap, name]
          }
        }
        count[tone] = (count[tone] ?? 0) + 1
      }
      return Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v / 9)]))
    }, [a, b, tones] as const)
  for (const file of files) {
    const name = basename(file, '.json')
    const id = /-a(\d+)-\d+$/.exec(name)?.[1]
    if (id === undefined) throw new Error(`${name}: no actor in the name`)
    const key = `actor:${id}`
    await writeFile(join(served, `${name}.json`), await readFile(file))
    await page.goto(url(`index.html?headless=1&seed=1&state=feed-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
    const frames: Frame[] = []
    const steps = Math.round(seconds * fps)
    for (let i = 0; i <= steps; i++) {
      if (i > 0) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
      const label = String(i).padStart(2, '0')
      const png: string[] = []
      for (const bare of [null, 'eyes', 'animals'] as const) {
        await page.evaluate(([b, k]) => {
          ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
          ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = b === 'animals' ? k! : undefined
          window.__dino!.step(0)
        }, [bare, key] as const)
        const shot = await page.screenshot({ ...(keep ? { path: join(out, `${name}-${label}${bare ? `-${bare}` : ''}.png`) } : {}), timeout: 300_000 })
        png.push(`data:image/png;base64,${shot.toString('base64')}`)
      }
      await page.evaluate(() => {
        ;(globalThis as { __fpBare?: string }).__fpBare = undefined
        ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = undefined
      })
      // The body against the eyeless draw, so its own eyes are not counted as body.
      const body = (await differ(png[1]!, png[2]!, null)).all!
      const { all: _all, ...eyes } = await differ(png[0]!, png[1]!, TONES)
      frames.push({ s: i / fps, body, eyes })
    }
    results.push({ name, key, frames })
    const tones = (e: Record<string, number>) => Object.entries(e).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(' ') || 'none'
    console.log(`${name} (${key}): ${frames.map((f) => `${f.s.toFixed(2)} body ${f.body} eyes ${tones(f.eyes)}`).join(' | ')}`)
  }
})

await writeFile(join(out, 'feed.json'), JSON.stringify(results, null, 1))
