// Usage: node tools/actors/seen-frames.ts <out dir> <state dir or files...> [--shots]
// How much animal the print shows, counted on the print itself (lane/actors round two, step 1). Opens the
// built game at each saved breach state (tools/actors/seen.ts --every writes them, named
// <park>-<player>-<second>.json) and draws the frame three times: as it is, without the eyes, and with
// the animals drawn at no size and no eyes (window.__fpBare, src/game/fp/actors.ts: the rules' state and
// so the hands stay as they were). The print pixels that differ between the last two are the animals'
// bodies, between the first two their eyes. A 960x540 shot is the 320x180 print at 3x, so nine shot
// pixels are one print pixel. Writes <out dir>/seen.json and prints, per night, the samples in which
// an animal's body covers more than a handful of print pixels, those with a pair of eyes, and the
// longest stretch with neither, for the whole night and its first ten minutes. --shots keeps the frames.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

/** "More than a handful" of the print's pixels. */
const SEEN_PIXELS = 12
const FIRST_SECONDS = 600

const args = process.argv.slice(2)
const shots = args.includes('--shots')
const [outDir, ...given] = args.filter((a) => !a.startsWith('--'))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/seen-frames.ts <out dir> <state dir or files...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Sample { readonly name: string; readonly body: number; readonly eyes: number }
const samples: Sample[] = []

await driveBuild(6 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'seen-states')
  await mkdir(served, { recursive: true })
  const differ = (a: string, b: string) =>
    page.evaluate(async ([a, b]) => {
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
      let n = 0
      for (let i = 0; i < pa.length; i += 4) if (Math.abs(pa[i]! - pb[i]!) + Math.abs(pa[i + 1]! - pb[i + 1]!) + Math.abs(pa[i + 2]! - pb[i + 2]!) > 24) n++
      return Math.round(n / 9)
    }, [a, b])
  for (const file of files) {
    const name = basename(file, '.json')
    await writeFile(join(served, `${name}.json`), await readFile(file))
    await page.goto(url(`index.html?headless=1&seed=1&state=seen-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const png: string[] = []
    for (const bare of [null, 'eyes', 'animals'] as const) {
      await page.evaluate((b) => {
        ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
        window.__dino!.step(0)
      }, bare)
      const shot = await page.screenshot({ ...(shots ? { path: join(out, `${name}${bare ? `-${bare}` : ''}.png`) } : {}), timeout: 300_000 })
      png.push(`data:image/png;base64,${shot.toString('base64')}`)
    }
    const sample = { name, eyes: await differ(png[0]!, png[1]!), body: await differ(png[1]!, png[2]!) }
    samples.push(sample)
    console.log(`${name}: body ${sample.body} print pixels, eyes ${sample.eyes}`)
  }
})

await writeFile(join(out, 'seen.json'), JSON.stringify(samples, null, 1))
const nights = new Map<string, { t: number; body: number; eyes: number }[]>()
for (const s of samples) {
  const m = /^(.*)-(\d+)$/.exec(s.name)
  if (!m) continue
  nights.set(m[1]!, [...(nights.get(m[1]!) ?? []), { t: Number(m[2]), body: s.body, eyes: s.eyes }])
}
for (const [night, all] of nights) {
  all.sort((a, b) => a.t - b.t)
  const every = all.length > 1 ? all[1]!.t - all[0]!.t : 1
  const line = (xs: typeof all) => {
    let run = 0
    let longest = 0
    for (const x of xs) {
      run = x.body >= SEEN_PIXELS || x.eyes > 0 ? 0 : run + 1
      longest = Math.max(longest, run)
    }
    const seen = xs.filter((x) => x.body >= SEEN_PIXELS).length
    const eyes = xs.filter((x) => x.eyes > 0).length
    const either = xs.filter((x) => x.body >= SEEN_PIXELS || x.eyes > 0).length
    return `${xs.length} samples (one each ${every} s): animal ${seen} (${Math.round((100 * seen) / xs.length)}%), eyes ${eyes}, either ${either} (${Math.round((100 * either) / xs.length)}%), longest neither ${longest * every} s`
  }
  const first = all.filter((x) => x.t - all[0]!.t < FIRST_SECONDS)
  console.log(`${night}\n  night  ${line(all)}\n  10 min ${line(first)}`)
}
