// Usage: DRIVE_NO_BUILD=1 node tools/actors/shot-frames.ts <out dir> <state files or dirs...> [--fps 4] [--seconds 2] [--shots]
// Round five, step 1 ("a hit shows"), counted on the print. Each state is the tick a scripted player fires on,
// turned to where the shot went (tools/actors/seen.ts --shots --shot-states writes them, named
// shot-<park>-<player>-<tick>-<rounds left>.json, and the actor hit is read back from the rules). The built game
// is opened at it, the trigger held for the first tick, and the night run on at `fps` frames a second for
// `seconds`, as a slow browser draws it: each step of 1/fps s is one frame. Each frame is drawn twice more, with
// the hit animal drawn at no size (window.__fpBareOnly, src/game/fp/actors.ts), and the print pixels that differ
// are the hit animal's; of those, the ones the round's flash paints (near HIT_READ.colour) are counted apart.
// A frame before the shot is drawn too. Prints per shot the animal's print pixels frame by frame, and writes
// <out dir>/shots.json. A 960x540 shot is the 320x180 print at 3x, so nine shot pixels are one print pixel.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { HIT_READ } from '../../src/core/data/look.ts'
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
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/shot-frames.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.startsWith('shot-') && f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Frame { readonly s: number; readonly body: number; readonly red: number; readonly mode: string; readonly drift: number }
/** Print pixels two draws of one moment may differ by and still count as the same picture. */
const NOISE = 12
const results: { name: string; key: string; landed: boolean; noise: number; frames: Frame[] }[] = []

await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'shot-states')
  await mkdir(served, { recursive: true })
  /** Print pixels that differ between two shots, and of those the ones that are flash red in the first. */
  const differ = (a: string, b: string) =>
    page.evaluate(async ([a, b, flash]) => {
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
      let red = 0
      for (let i = 0; i < pa.length; i += 4) {
        if (Math.abs(pa[i]! - pb[i]!) + Math.abs(pa[i + 1]! - pb[i + 1]!) + Math.abs(pa[i + 2]! - pb[i + 2]!) <= 24) continue
        n++
        // Round six: the flash's own colour (HIT_READ.colour, white since then), not red, which the flare in hand lit everything with (the flares went with R153).
        if (Math.abs(pa[i]! - flash[0]) + Math.abs(pa[i + 1]! - flash[1]) + Math.abs(pa[i + 2]! - flash[2]) <= 150) red++
      }
      return { body: Math.round(n / 9), red: Math.round(red / 9) }
    }, [a, b, [(HIT_READ.colour >> 16) & 255, (HIT_READ.colour >> 8) & 255, HIT_READ.colour & 255]] as const)
  for (const file of files) {
    const name = basename(file, '.json')
    const text = await readFile(file, 'utf8')
    // The actor the shot hit, as the rules' ray met it when the scripted player fired (in the file's name).
    const id = /-a(\d+)--?\d+$/.exec(name)?.[1]
    if (id === undefined) throw new Error(`${name}: no actor in the name`)
    const key = `actor:${id}`
    const rounds = (JSON.parse(text) as Extract<GameState, { act: 'breach' }>).breach.actors[Number(id)]?.rounds ?? 0
    await writeFile(join(served, `${name}.json`), text)
    await page.goto(url(`index.html?headless=1&seed=1&state=shot-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const frames: Frame[] = []
    const shoot = async (label: string, s: number) => {
      // Normal, bare, normal again: a draw that differs from the one before it with nothing changed (it happens on this
      // machine now and then, by thousands of print pixels) is noise; the trio is drawn again, up to three times.
      let tries = 0
      for (;;) {
      const png = await page.screenshot({ ...(keep ? { path: join(out, `${name}-${label}.png`) } : {}), timeout: 300_000 })
      await page.evaluate((k) => {
        ;(globalThis as { __fpBare?: string; __fpBareOnly?: string }).__fpBare = 'animals'
        ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = k
        window.__dino!.step(0)
      }, key)
      const bare = await page.screenshot({ ...(keep ? { path: join(out, `${name}-${label}-bare.png`) } : {}), timeout: 300_000 })
      await page.evaluate(() => {
        ;(globalThis as { __fpBare?: string }).__fpBare = undefined
        ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = undefined
      })
      await page.evaluate(() => window.__dino!.step(0))
      const again = await page.screenshot({ timeout: 300_000 })
      const drift = (await differ(`data:image/png;base64,${png.toString('base64')}`, `data:image/png;base64,${again.toString('base64')}`)).body
      if (drift > NOISE && ++tries < 3) continue
      const d = await differ(`data:image/png;base64,${png.toString('base64')}`, `data:image/png;base64,${bare.toString('base64')}`)
      const mode = await page.evaluate((k) => {
        const g = window.__dino!.state().game
        return g.act === 'breach' ? (g.breach.actors[Number(k.slice('actor:'.length))]?.mode ?? '-') : '-'
      }, key)
      frames.push({ s, ...d, mode, drift })
      return
      }
    }
    // The first draws after a load still settle (found: the same state's first frame differed from its second by
    // thousands of print pixels), so three are drawn first; the noise left is printed from two more.
    await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
    const a = await page.screenshot({ timeout: 300_000 })
    await page.evaluate(() => window.__dino!.step(0))
    const b = await page.screenshot({ timeout: 300_000 })
    const noise = (await differ(`data:image/png;base64,${a.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`)).body
    await shoot('before', 0)
    await page.evaluate((dt) => {
      window.__dino!.act({ hold: { fire: true } })
      window.__dino!.step(dt)
      window.__dino!.act({ hold: {} })
    }, 1 / fps)
    const landed = await page.evaluate(([k, before]) => {
      const g = window.__dino!.state().game
      return g.act === 'breach' && (g.breach.actors[Number(k.slice('actor:'.length))]?.rounds ?? before) < before
    }, [key, rounds] as const)
    if (!landed) console.log(`${name}: on the page the round missed ${key}`)
    // The frame drawn at the first step, then every 1/fps s.
    const steps = Math.round(seconds * fps)
    for (let i = 1; i <= steps; i++) {
      if (i > 1) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
      await shoot(String(i).padStart(2, '0'), i / fps)
    }
    results.push({ name, key, landed, noise, frames })
    console.log(`${name} (${key}, noise ${noise}): ${frames.map((f) => `${f.s.toFixed(2)} ${f.body}${f.red ? `/r${f.red}` : ''}${f.drift > NOISE ? `~${f.drift}` : ''} ${f.mode}`).join(' | ')}`)
  }
})

await writeFile(join(out, 'shots.json'), JSON.stringify(results, null, 1))
