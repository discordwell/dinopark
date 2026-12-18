// Usage: DRIVE_NO_BUILD=1 node tools/look/shot-share.ts <out dir> <state files or dirs...> [--fps 4] [--seconds 0.3] [--shots]
// Round thirteen, step 1 ("the shot's line is clear"), counted on the print: of the animal a shot hit, the share
// of its print pixels that show in each frame after the shot, while the rifle's fire pose plays. The method is
// lane/actors' tools/actors/shot-frames.ts (its saved shot states, from tools/actors/seen.ts --shots --shot-states,
// named shot-<park>-<player>-<tick>-a<actor>-<rounds left>.json; its hook window.__fpBareOnly in
// src/game/fp/actors.ts draws the one animal at no size, so run this on a build that has it). Each frame is drawn
// four times: as played; without the hit animal; without your hands, rifle and muzzle flash (window.__fpNoHeld,
// src/game/fp/fpScreen.ts); and without both. The animal's pixels as played over its pixels with nothing of yours
// in front is the share that shows; a frame whose draw is not steady (drawn twice, differing) counts as none.
// Prints per shot the share frame by frame; writes <out dir>/share.json.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const fps = Number(flag('--fps') ?? 4)
const seconds = Number(flag('--seconds') ?? 0.3)
const keep = args.includes('--shots')
const values = new Set([flag('--fps'), flag('--seconds')])
const [outDir, ...given] = args.filter((a, i) => !a.startsWith('--') && !(values.has(a) && args[i - 1]?.startsWith('--')))
if (!outDir || given.length === 0) throw new Error('usage: node tools/look/shot-share.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.startsWith('shot-') && f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Frame { readonly s: number; readonly shows: number; readonly whole: number; readonly share: number | null }
const results: { name: string; key: string; frames: Frame[] }[] = []
/** Print pixels two draws of one moment may differ by and still count as the same picture (lane/actors' NOISE). */
const NOISE = 12

await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'shot-states')
  await mkdir(served, { recursive: true })
  /** Print pixels (a 960x540 shot is the print at 3x) that differ between two shots. */
  const differ = (a: Buffer, b: Buffer) =>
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
    }, [`data:image/png;base64,${a.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`])
  const draw = async (label: string, name: string, key: string, bare: boolean, unheld: boolean) => {
    await page.evaluate(([k, bare, unheld]) => {
      const g = globalThis as { __fpBare?: string; __fpBareOnly?: string; __fpNoHeld?: boolean }
      g.__fpBare = bare ? 'animals' : undefined
      g.__fpBareOnly = bare ? (k as string) : undefined
      g.__fpNoHeld = unheld as boolean
      window.__dino!.step(0)
    }, [key, bare, unheld] as const)
    return page.screenshot({ ...(keep ? { path: join(out, `${name}-${label}.png`) } : {}), timeout: 300_000 })
  }
  for (const file of files) {
    const name = basename(file, '.json')
    const id = /-a(\d+)-\d+$/.exec(name)?.[1]
    if (id === undefined) throw new Error(`${name}: no actor in the name`)
    const key = `actor:${id}`
    await writeFile(join(served, `${name}.json`), await readFile(file, 'utf8'))
    await page.goto(url(`index.html?headless=1&seed=1&state=shot-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // The first draws after a load still settle (lane/actors found it), so three are drawn first.
    await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
    const frames: Frame[] = []
    const measure = async (label: string, s: number) => {
      // A draw that differs from the same moment drawn again (it happens on this machine now and then, by thousands
      // of print pixels; lane/actors found it) is noise: the four are drawn again, up to three times.
      for (let tries = 0; ; tries++) {
        const played = await draw(label, name, key, false, false)
        const without = await draw(`${label}-bare`, name, key, true, false)
        const alone = await draw(`${label}-unheld`, name, key, false, true)
        const none = await draw(`${label}-unheld-bare`, name, key, true, true)
        const again = await draw('reset', name, key, false, false)
        const drift = await differ(played, again)
        if (drift > NOISE && tries < 2) continue
        const shows = await differ(played, without)
        const whole = await differ(alone, none)
        frames.push({ s, shows, whole, share: whole > 0 && drift <= NOISE ? Math.min(1, shows / whole) : null })
        return
      }
    }
    await measure('before', 0)
    await page.evaluate((dt) => {
      window.__dino!.act({ hold: { fire: true } })
      window.__dino!.step(dt)
      window.__dino!.act({ hold: {} })
    }, 1 / fps)
    const steps = Math.max(1, Math.round(seconds * fps))
    for (let i = 1; i <= steps; i++) {
      if (i > 1) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
      await measure(String(i).padStart(2, '0'), i / fps)
    }
    results.push({ name, key, frames })
    const pct = (f: Frame) => (f.share === null ? '-' : `${Math.round(f.share * 100)}%`)
    console.log(`${name} (${key}): ${frames.map((f) => `${f.s.toFixed(2)} ${f.shows}/${f.whole} ${pct(f)}`).join(' | ')}`)
  }
})

await writeFile(join(out, 'share.json'), JSON.stringify(results, null, 1))
const first = results.map((r) => r.frames[1]).filter((f): f is Frame => f !== undefined && f.share !== null)
const sum = (k: 'shows' | 'whole') => first.reduce((a, f) => a + f[k], 0)
console.log(`first frame after the shot, ${first.length} shots with the animal on the print: share shown ${first.filter((f) => f.share! >= 0.5).length} of ${first.length} at half or more; pixels ${sum('shows')}/${sum('whole')} = ${sum('whole') ? Math.round((100 * sum('shows')) / sum('whole')) : 0}%`)
