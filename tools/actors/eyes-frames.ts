// Usage: node tools/actors/eyes-frames.ts <out dir> <state files or dirs...> [--fps 4] [--seconds 0] [--shots]
// Round seven, step 1 (05 rule 4: a pair of eyes for each raptor of a pack that faces the player, countable at 48, 36 and
// 24 m at 320 by 180): opens the built game at each state tools/actors/eyes-stage.ts wrote, lets the night run at `fps`
// for `seconds`, and at each frame takes the print with and without the eyes (__fpBare 'eyes'). The pixels that differ are
// the eyes; on the 320x180 print (a 960x540 shot is it at 3x) they are grouped into blobs (8-connected), and two blobs
// are a pair when each is the other's nearest, level within two pixels. Each blob's tone: amber (coming), teal (risen,
// watching) or still (the dim pair of one asleep or feeding, EYES.stillTone). Prints pairs counted against the raptors
// present (the file name's n) and against those of them in view (each drawn at no size once: four print pixels or more
// of its body change), blobs, the narrowest gap between two pairs and the widest inside one, in print pixels.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const fps = Number(flag('--fps') ?? 4)
const seconds = Number(flag('--seconds') ?? 0)
const keep = args.includes('--shots')
const values = new Set([flag('--fps'), flag('--seconds')])
const [outDir, ...given] = args.filter((a, i) => !a.startsWith('--') && !(values.has(a) && args[i - 1]?.startsWith('--')))
if (!outDir || given.length === 0) throw new Error('usage: node tools/actors/eyes-frames.ts <out dir> <state files or dirs...>')
const out = join(root, outDir)
await mkdir(out, { recursive: true })
const files: string[] = []
for (const g of given) {
  if (g.endsWith('.json')) files.push(join(root, g))
  else for (const f of (await readdir(join(root, g))).filter((f) => f.startsWith('eyes-') && f.endsWith('.json')).sort()) files.push(join(root, g, f))
}

interface Blob { x: number; y: number; n: number; tone: string }
interface Frame { s: number; seen: number; blobList: Blob[]; pairs: number; blobs: number; tones: Record<string, number>; betweenMin: number | null; withinMax: number | null }
const results: { name: string; raptors: number; frames: Frame[] }[] = []

/** Pairs as each blob's mutual nearest, level within two print pixels and at most 24 apart. */
function pairUp(blobs: readonly Blob[]): [Blob, Blob][] {
  const nearest = blobs.map((b, i) => {
    let best = -1
    let gap = Infinity
    blobs.forEach((o, j) => {
      if (j === i || Math.abs(o.y - b.y) > 2) return
      const d = Math.hypot(o.x - b.x, o.y - b.y)
      if (d < gap) [best, gap] = [j, d]
    })
    return gap <= 24 ? best : -1
  })
  const out: [Blob, Blob][] = []
  nearest.forEach((j, i) => j > i && nearest[j] === i && out.push([blobs[i]!, blobs[j]!]))
  return out
}

await driveBuild(8 * 3600, async (page, url) => {
  const served = join(root, 'dist', 'eyes-states')
  await mkdir(served, { recursive: true })
  /** The print pixels (centre of each 3x3) that differ between two shots, as blobs with their tone. */
  const blobsOf = (a: string, b: string, c: string) =>
    page.evaluate(async ([a, b, c]) => {
      const pixels = async (data: string) => {
        const image = new Image()
        image.src = data
        await image.decode()
        const canvas = new OffscreenCanvas(image.width, image.height)
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        return { data: ctx.getImageData(0, 0, image.width, image.height).data, w: image.width, h: image.height }
      }
      const [pa, pb, pc] = [await pixels(a!), await pixels(b!), await pixels(c!)]
      const W = Math.floor(pa.w / 3)
      const H = Math.floor(pa.h / 3)
      const on = new Uint8Array(W * H)
      const rgb: number[][] = []
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = ((3 * y + 1) * pa.w + 3 * x + 1) * 4
          const d = Math.abs(pa.data[i]! - pb.data[i]!) + Math.abs(pa.data[i + 1]! - pb.data[i + 1]!) + Math.abs(pa.data[i + 2]! - pb.data[i + 2]!)
          const again = Math.abs(pa.data[i]! - pc.data[i]!) + Math.abs(pa.data[i + 1]! - pc.data[i + 1]!) + Math.abs(pa.data[i + 2]! - pc.data[i + 2]!)
          if (d > 24 && again <= 24) on[y * W + x] = 1
          rgb[y * W + x] = [pa.data[i]! / 255, pa.data[i + 1]! / 255, pa.data[i + 2]! / 255]
        }
      const tone = ([r, g, bl]: number[]): string => {
        const max = Math.max(r!, g!, bl!)
        const d = max - Math.min(r!, g!, bl!)
        if (max < 0.12 || d / max < 0.2) return 'grey'
        const h6 = max === r ? ((g! - bl!) / d) % 6 : max === g ? (bl! - r!) / d + 2 : (r! - g!) / d + 4
        const h = (h6 * 60 + 360) % 360
        if (h < 70 || h > 330) return 'amber'
        return max < 0.62 ? 'still' : 'teal'
      }
      const seen = new Uint8Array(W * H)
      const blobs: { x: number; y: number; n: number; tone: string }[] = []
      for (let s = 0; s < W * H; s++) {
        if (!on[s] || seen[s]) continue
        const stack = [s]
        seen[s] = 1
        let sx = 0, sy = 0, n = 0
        const tones: Record<string, number> = {}
        while (stack.length) {
          const p = stack.pop()!
          const x = p % W, y = (p - x) / W
          sx += x
          sy += y
          n++
          const t = tone(rgb[p]!)
          tones[t] = (tones[t] ?? 0) + 1
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const q = (y + dy) * W + x + dx
              if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H || !on[q] || seen[q]) continue
              seen[q] = 1
              stack.push(q)
            }
        }
        const named = Object.entries(tones).filter(([t]) => t !== 'grey').sort((p, q) => q[1] - p[1])
        blobs.push({ x: sx / n, y: sy / n, n, tone: named[0]?.[0] ?? 'grey' })
      }
      return blobs
    }, [a, b, c] as const)
  for (const file of files) {
    const name = basename(file, '.json')
    const raptors = Number(/-n(\d+)$/.exec(name)?.[1] ?? NaN)
    const text = await readFile(file, 'utf8')
    await writeFile(join(served, `${name}.json`), text)
    // The staged pack's living members (eyes-stage.ts names the pack): each is drawn at no size once, so the print shows
    // how much of it is in view at all (a packmate, a post or the hands may stand in front of it).
    const pack = Number(/-p(\d+)-/.exec(name)?.[1] ?? NaN)
    // A lone animal (tools/actors/large-stage.ts) is named by its own id, -a<id>-.
    const lone = Number(/-a(\d+)-/.exec(name)?.[1] ?? NaN)
    const staged = JSON.parse(text) as { breach: { actors: { id: number; pack: number | null; mode: string }[] } }
    const members = staged.breach.actors.filter((a) => (a.pack === pack || a.id === lone) && a.mode !== 'dead').map((a) => `actor:${a.id}`)
    await page.goto(url(`index.html?headless=1&seed=1&state=eyes-states/${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => [0, 1, 2].forEach(() => window.__dino!.step(0)))
    const frames: Frame[] = []
    const steps = Math.round(seconds * fps)
    for (let i = 0; i <= steps; i++) {
      if (i > 0) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
      const label = String(i).padStart(2, '0')
      const png: string[] = []
      // Drawn with, without and again with the eyes: a pixel is an eye's when both draws with them agree and the one
      // without differs (rain and flicker move between draws even with the clock held).
      for (const bare of [null, 'eyes', null] as const) {
        await page.evaluate((b) => {
          ;(globalThis as { __fpBare?: string }).__fpBare = b ?? undefined
          window.__dino!.step(0)
        }, bare)
        const shot = await page.screenshot({ ...(keep && png.length === 0 ? { path: join(out, `${name}-${label}.png`) } : {}), timeout: 300_000 })
        png.push(`data:image/png;base64,${shot.toString('base64')}`)
      }
      await page.evaluate(() => void ((globalThis as { __fpBare?: string }).__fpBare = undefined))
      // Rain falls between the two draws: a blob with no eye's tone in it is not an eye.
      const blobs = (await blobsOf(png[0]!, png[1]!, png[2]!)).filter((b) => b.tone !== 'grey')
      let seen = 0
      for (const key of members) {
        await page.evaluate((k) => {
          ;(globalThis as { __fpBare?: string }).__fpBare = 'animals'
          ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = k
          window.__dino!.step(0)
        }, key)
        const shot = await page.screenshot({ timeout: 300_000 })
        const body = (await blobsOf(png[0]!, `data:image/png;base64,${shot.toString('base64')}`, png[2]!)).reduce((n, b) => n + b.n, 0)
        if (body >= 4) seen++
      }
      await page.evaluate(() => {
        ;(globalThis as { __fpBare?: string }).__fpBare = undefined
        ;(globalThis as { __fpBareOnly?: string }).__fpBareOnly = undefined
      })
      const pairs = pairUp(blobs).map(([p, q]) => (p.x < q.x ? [p, q] : [q, p]) as [Blob, Blob]).sort((p, q) => p[0].x - q[0].x)
      const tones: Record<string, number> = {}
      for (const [p] of pairs) tones[p.tone] = (tones[p.tone] ?? 0) + 1
      let betweenMin: number | null = null
      for (let k = 1; k < pairs.length; k++) {
        const gap = Math.min(...pairs[k - 1]!.flatMap((p) => pairs[k]!.map((q) => Math.hypot(p.x - q.x, p.y - q.y))))
        betweenMin = betweenMin === null ? gap : Math.min(betweenMin, gap)
      }
      const withinMax = pairs.length ? Math.max(...pairs.map(([p, q]) => Math.abs(q.x - p.x))) : null
      frames.push({ s: i / fps, seen, blobList: blobs.map((b) => ({ ...b, x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10 })), pairs: pairs.length, blobs: blobs.length, tones, betweenMin, withinMax })
    }
    results.push({ name, raptors, frames })
    const t = (r: Record<string, number>) => Object.entries(r).map(([k, v]) => `${k} ${v}`).join(' ') || 'none'
    console.log(`${name}: ${frames.map((f) => `${f.s.toFixed(2)} ${f.pairs}/${raptors} pairs, ${f.seen} in view (${t(f.tones)}), ${f.blobs} blobs, within ${f.withinMax?.toFixed(1) ?? '-'} between ${f.betweenMin?.toFixed(1) ?? '-'}`).join(' | ')}`)
  }
})

await writeFile(join(out, 'eyes.json'), JSON.stringify(results, null, 1))
