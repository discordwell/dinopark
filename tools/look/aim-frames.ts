// Usage: node tools/look/aim-frames.ts <out dir> <breach state> [--sizes 1280x800,844x390] [--metres 1.5,5,15,40] [--turn 40]
// Look round twenty-three, step 1 (stranger Q's finding 10: "hits land low and left of the dot"), on the built page: a
// still raptor stood `metres` straight down the sight from the saved state's player, alone in the night and paying you
// no mind, then the frame drawn with every animal flat magenta (window.__fpBare = 'mask'), and a round fired.
// Per window, distance and pose (standing; or turned --turn degrees in the tick the round is fired, the raptor on the
// new line) it prints, in print pixels: the sight's middle as the page draws it against the print's middle; the
// raptor's drawn columns and rows round the sight (left, right, top, bottom: how far each edge lies from it); and
// whether the rules' round hit it, and the fallen raptor's edges DEATH_LOOK seconds on. Saves <out>/<size>-<metres>-<pose>.png
// as played, -mask.png, -fall.png and -fall-mask.png.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachLevel } from '../../src/contract/level.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !stateArg) throw new Error('usage: node tools/look/aim-frames.ts <out dir> <breach state>')
const sizes = flag('--sizes', '1280x800,844x390').split(',').map((s) => s.split('x').map(Number) as [number, number])
const metres = flag('--metres', '1.5,5,15,40').split(',').map(Number)
const turn = (Number(flag('--turn', '40')) * Math.PI) / 180
/** Seconds after the press at which the fallen raptor is read (Q's 'cream death shape'). */
const DEATH_LOOK = 0.3
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })
const base = JSON.parse(await readFile(isAbsolute(stateArg) ? stateArg : join(root, stateArg), 'utf8'))
const level = base.level as BreachLevel
const at = base.breach.player.at as { x: number; z: number }

// The line out from the player that runs clearest, so every distance stands in the open.
const colliders = levelColliders(level)
let yaw = 0
let clear = 0
for (let k = 0; k < 72; k++) {
  const y = (k / 72) * 2 * Math.PI
  const d = raycast(colliders, at, forward(y), 60, (c) => c.blocksSight)?.distance ?? 60
  if (d > clear) [yaw, clear] = [y, d]
}
console.log(`player at ${at.x.toFixed(1)},${at.z.toFixed(1)} facing ${((yaw * 180) / Math.PI).toFixed(0)} deg, clear for ${clear.toFixed(1)} m`)

const staged = (d: number, turned: boolean) => {
  const f = forward(yaw)
  const b = base.breach
  return {
    ...base,
    breach: {
      ...b,
      // Mid-stride, where the old rig's bob stood highest.
      player: { ...b.player, yaw: turned ? yaw - turn : yaw, pitch: 0, cooldown: 0, walkedMetres: 0.375 },
      armed: true,
      rounds: Math.max(1, b.rounds),
      actors: [{ id: 0, kind: 'velociraptor', at: { x: at.x + f.x * d, z: at.z + f.z * d }, facing: yaw + Math.PI / 2, mode: 'feeding', timer: 60, rounds: 1, pack: null, pen: null, cause: null }],
      attention: [{ state: 'ignoring', seconds: 0, by: null, noticed: 0 }],
      shotTrail: [],
      trail: [],
      hits: [],
    },
  }
}

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  console.log(`window    metres pose      sight-mid(x,y)  standing: left right top bottom  hit   fallen ${DEATH_LOOK} s on: left right top bottom`)
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h })
    for (const d of metres) {
      for (const turned of [false, true]) {
        const name = `${w}x${h}-${d}-${turned ? 'turn' : 'stand'}`
        await writeFile(join(served, 'aim.json'), JSON.stringify(staged(d, turned)))
        await page.goto(url('index.html?headless=1&seed=1&state=look-states/aim.json'))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        // Turned: the turn in the tick before the press, the raptor on the new line; then the frame with it standing.
        const bare = (mask: boolean, seconds: number) => page.evaluate(([m, dt]) => {
          ;(globalThis as { __fpBare?: string }).__fpBare = m ? 'mask' : undefined
          window.__dino!.step(dt as number)
        }, [mask, seconds] as const)
        await page.evaluate((t) => window.__dino!.act({ hold: { yawDelta: t } }), turned ? turn : 0)
        await bare(true, 1 / 30)
        const alive = await page.screenshot({ path: join(out, `${name}-mask.png`) })
        await bare(false, 0)
        await page.screenshot({ path: join(out, `${name}.png`) })
        // The press, and the raptor's fall as drawn DEATH_LOOK seconds on.
        await page.evaluate(() => window.__dino!.act({ hold: { fire: true } }))
        await bare(false, 1 / 30)
        const hit = await page.evaluate(() => {
          const g = window.__dino!.state().game as unknown as { act: string; breach: { actors: { mode: string }[] } }
          return g.act === 'breach' ? g.breach.actors[0]?.mode === 'dead' : null
        })
        await bare(false, DEATH_LOOK - 1 / 30)
        await page.screenshot({ path: join(out, `${name}-fall.png`) })
        await bare(true, 0)
        const fall = await page.screenshot({ path: join(out, `${name}-fall-mask.png`) })
        const box = (png: Buffer) => page.evaluate(async (data) => {
          const canvas = document.querySelector('canvas')!.getBoundingClientRect()
          const cross = document.querySelector('.fp-hud .cross svg')?.getBoundingClientRect() ?? null
          const image = new Image()
          image.src = data
          await image.decode()
          const c = new OffscreenCanvas(image.width, image.height)
          const ctx = c.getContext('2d')!
          ctx.drawImage(image, 0, 0)
          const px = ctx.getImageData(0, 0, image.width, image.height).data
          const rows = 180
          const cols = Math.round((rows * canvas.width) / canvas.height)
          const sx = canvas.width / cols
          const sy = canvas.height / rows
          let [l, r, t, b] = [Infinity, -Infinity, Infinity, -Infinity]
          for (let y = 0; y < rows; y++)
            for (let x = 0; x < cols; x++) {
              const i = (Math.floor((y + 0.5) * sy) * image.width + Math.floor((x + 0.5) * sx)) * 4
              if (px[i]! > 200 && px[i + 1]! < 60 && px[i + 2]! > 200) [l, r, t, b] = [Math.min(l, x), Math.max(r, x + 1), Math.min(t, y), Math.max(b, y + 1)]
            }
          const mid = cross ? [(cross.left + cross.width / 2 - canvas.left) / sx, (cross.top + cross.height / 2 - canvas.top) / sy] : null
          return { cols, mid, box: Number.isFinite(l) ? [l, r, t, b] : null }
        }, `data:image/png;base64,${png.toString('base64')}`)
        const [read, fell] = [await box(alive), await box(fall)]
        const [mx, my] = (read.mid ?? [NaN, NaN]) as [number, number]
        const off = read.mid ? `${(mx - read.cols / 2).toFixed(2)},${(my - 90).toFixed(2)}` : 'no sight'
        const edges = (r: typeof read) => (r.box ? r.box.map((v: number, i: number) => (v - (i < 2 ? mx : my)).toFixed(1).padStart(6)).join('') : '  not drawn'.padEnd(24))
        console.log(`${`${w}x${h}`.padEnd(9)} ${String(d).padStart(6)} ${(turned ? 'turned' : 'standing').padEnd(9)} ${off.padEnd(15)} ${edges(read)}  ${String(hit).padEnd(5)} ${edges(fell)}`)
      }
    }
  }
})
