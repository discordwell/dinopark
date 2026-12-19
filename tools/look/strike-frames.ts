// Usage: DRIVE_NO_BUILD=1 node tools/look/strike-frames.ts <out dir> <states dir> [--sizes 1280x800,844x390] [--save]
// Look round twenty-four, step 4 (R154, the strike seen): for each staged strike (tools/look/strike-states.ts: the night
// 1, 0.75, 0.5 and 0.25 s before a hit lands), at each screen size, whether the striker shows: it is 12 print pixels or
// taller, and half or more of it is on the screen as played, not behind your hands, rifle or muzzle flash, nor under the
// HUD (the corner's sign, the faces). Measured as tools/look/shot-share.ts does, by difference: the frame as played less
// the frame without the striker (window.__fpBare 'animals' with __fpBareOnly its key) is what of it shows; the same
// without your held pieces (window.__fpNoHeld) is all of it; its height is the rows that whole covers (print pixels,
// the frame's height over NIGHT_PRINT.rows). Prints per strike and size the quarter seconds it shows of the four, and
// the reason each other one does not; with --save, keeps each frame as played.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, statesArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !statesArg) throw new Error('usage: node tools/look/strike-frames.ts <out dir> <states dir>')
const out = join(root, outArg)
await mkdir(out, { recursive: true })
const sizes = flag('--sizes', '1280x800,844x390').split(',').map((s) => s.split('x').map(Number) as [number, number])
const save = args.includes('--save')
const TALL = 12
const files = (await readdir(join(root, statesArg))).filter((f) => f.startsWith('strike-') && f.endsWith('.json')).sort()
const strikes = new Map<string, string[]>()
for (const f of files) {
  const base = f.replace(/-\d\.json$/, '')
  strikes.set(base, [...(strikes.get(base) ?? []), f])
}

interface Read { shows: number; whole: number; rows: number }
const lines: string[] = []
await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'strike-states')
  await mkdir(served, { recursive: true })
  const measure = (played: Buffer, without: Buffer, alone: Buffer, none: Buffer) =>
    page.evaluate(async ([a, b, c, d]) => {
      const pixels = async (data: string) => {
        const image = new Image()
        image.src = data
        await image.decode()
        const canvas = new OffscreenCanvas(image.width, image.height)
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        return { data: ctx.getImageData(0, 0, image.width, image.height).data, w: image.width }
      }
      const [pa, pb, pc, pd] = [await pixels(a!), await pixels(b!), await pixels(c!), await pixels(d!)]
      const differs = (x: Uint8ClampedArray, y: Uint8ClampedArray, i: number) => Math.abs(x[i]! - y[i]!) + Math.abs(x[i + 1]! - y[i + 1]!) + Math.abs(x[i + 2]! - y[i + 2]!) > 24
      let shows = 0
      let whole = 0
      let top = Infinity
      let bottom = -1
      for (let i = 0; i < pa.data.length; i += 4) {
        if (differs(pa.data, pb.data, i)) shows++
        if (differs(pc.data, pd.data, i)) {
          whole++
          const y = Math.floor(i / 4 / pa.w)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
        }
      }
      return { shows, whole, top, bottom }
    }, [played, without, alone, none].map((x) => `data:image/png;base64,${x.toString('base64')}`))
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h })
    const scale = h / NIGHT_PRINT.rows
    for (const [base, parts] of strikes) {
      const striker = /-(a\d+|headline)$/.exec(base)?.[1]
      if (!striker) continue
      const key = striker === 'headline' ? 'headline' : `actor:${striker.slice(1)}`
      const reads: (Read & { k: number })[] = []
      for (const file of parts.sort().reverse()) {
        const k = Number(/-(\d)\.json$/.exec(file)![1])
        await writeFile(join(served, file), await readFile(join(root, statesArg, file), 'utf8'))
        await page.goto(url(`index.html?headless=1&seed=1&state=strike-states/${file}`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
        const draw = async (bare: boolean, unheld: boolean) => {
          await page.evaluate(([k, bare, unheld]) => {
            const g = globalThis as { __fpBare?: string; __fpBareOnly?: string; __fpNoHeld?: boolean; __fpNoRain?: boolean }
            g.__fpBare = bare ? 'animals' : undefined
            g.__fpBareOnly = bare ? (k as string) : undefined
            g.__fpNoHeld = unheld as boolean
            g.__fpNoRain = true
            window.__dino!.step(0)
          }, [key, bare, unheld] as const)
          return page.screenshot({ timeout: 300_000 })
        }
        const played = await draw(false, false)
        if (save) await writeFile(join(out, `${basename(file, '.json')}-${w}x${h}.png`), played)
        const m = await measure(played, await draw(true, false), await draw(false, true), await draw(true, true))
        reads.push({ k, shows: m.shows / scale ** 2, whole: m.whole / scale ** 2, rows: m.bottom < 0 ? 0 : (m.bottom - m.top + 1) / scale })
      }
      const why = (r: Read) => (r.whole === 0 ? 'off' : r.rows < TALL ? `${r.rows.toFixed(0)} px` : r.shows / r.whole < 0.5 ? `covered ${Math.round(100 - (100 * r.shows) / r.whole)}%` : 'SEEN')
      const seen = reads.filter((r) => why(r) === 'SEEN').length
      const line = `${base} ${w}x${h}: seen ${seen}/${reads.length} | ${reads.sort((a, b) => b.k - a.k).map((r) => `-${(r.k / 4).toFixed(2)} ${why(r)}`).join(' | ')}`
      console.log(line)
      lines.push(line)
    }
  }
})
await writeFile(join(out, 'strikes.txt'), lines.join('\n') + '\n')
