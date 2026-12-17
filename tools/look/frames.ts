// Usage: node tools/look/frames.ts [--replay] [--only a,b] [--out dir] [--time n]
// The graphics lane's eye: plays the proof lane's linear and sprawling parks (tools/shapes) once in
// Node and keeps their states in .audit/look-states, then opens the built game at each state at
// 960x540 and saves a frame per beat to .audit/frames (or --out), printing each first-person
// frame's draw calls and triangles (renderer.info, published by src/game/fp/fpScreen.ts as
// window.__fpCost). `--only` keeps the frames whose name contains one of the given words.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { seedOf } from '../../src/core/ids.ts'
import { driveBuild, root } from '../drive.ts'
import { LINEAR_SHAPE, SPRAWLING_SHAPE } from '../shapes/plans.ts'
import { playShape } from '../shapes/play.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const only = flag('--only')?.split(',') ?? null
const out = join(root, flag('--out') ?? join('.audit', 'frames'))
const statesDir = join(root, '.audit', 'look-states')
const seed = seedOf(1)

interface Eye { readonly x: number; readonly z: number; readonly y: number; readonly yaw: number; readonly pitch: number }
interface Frame { readonly name: string; readonly file: string; readonly map?: boolean; readonly eye?: Eye }
const frames: Frame[] = []
for (const key of ['linear', 'sprawling'] as const) {
  frames.push({ name: `${key}-01-builder`, file: `${key}-built.json` })
  frames.push({ name: `${key}-04-map`, file: `${key}-door.json`, map: true })
  frames.push({ name: `${key}-05-door`, file: `${key}-door.json` })
  frames.push({ name: `${key}-06-first-relay`, file: `${key}-firstRelay.json` })
  frames.push({ name: `${key}-07-mid-route`, file: `${key}-midRoute.json` })
  frames.push({ name: `${key}-08-strongpoint`, file: `${key}-strongpoint.json` })
}

if (args.includes('--replay') || !existsSync(join(statesDir, 'linear-built.json'))) {
  await mkdir(statesDir, { recursive: true })
  for (const [key, plan] of [['linear', LINEAR_SHAPE], ['sprawling', SPRAWLING_SHAPE]] as const) {
    const run = playShape(plan, seed)
    await writeFile(join(statesDir, `${key}-built.json`), JSON.stringify(run.built))
    for (const [beat, state] of Object.entries(run.beats)) await writeFile(join(statesDir, `${key}-${beat}.json`), JSON.stringify(state))
    console.log(`${key}: states saved`)
  }
}

// `--eye name,file,x,z,y,yaw,pitch` adds a frame from any eye over a saved state (a look from above, say); it may be given more than once.
args.forEach((arg, i) => {
  if (arg !== '--eye') return
  const [name, file, ...n] = (args[i + 1] ?? '').split(',')
  const [x, z, y, yaw, pitch] = n.map(Number) as [number, number, number, number, number]
  frames.push({ name: name!, file: file!, eye: { x, z, y, yaw, pitch } })
})
const wanted = frames.filter((f) => only === null || only.some((w) => f.name.includes(w)))
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const f of new Set(wanted.map((w) => w.file))) {
    const state = JSON.parse(await readFile(join(statesDir, f), 'utf8')) as GameState
    await writeFile(join(served, f), JSON.stringify(state))
  }
  // `--size 740x360` photographs at another viewport (a phone held sideways).
  const size = flag('--size')?.split('x').map(Number)
  if (size) await page.setViewportSize({ width: size[0]!, height: size[1]! })
  for (const f of wanted) {
    const started = performance.now()
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${f.file}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    if (f.map) await page.keyboard.down('KeyM')
    if (f.eye) await page.evaluate((eye) => ((window as unknown as { __fpEye?: unknown }).__fpEye = eye), f.eye)
    // The map is up in the hands once the rules have seen M held; 4.2 s shows its circle closing on you (R56).
    await page.evaluate((s) => window.__dino!.step(s), f.map ? 4.2 : 0)
    await page.screenshot({ path: join(out, `${f.name}.png`), timeout: 300_000 })
    if (f.map) await page.keyboard.up('KeyM')
    const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
    const ms = Math.round(performance.now() - started)
    // `--time n` draws the frame n more times and reads one pixel back after each, so the number is
    // what one frame costs the renderer here, not the page load around it.
    const timed = Number(flag('--time') ?? 0)
    const frameMs = cost && timed > 0
      ? await page.evaluate((n) => {
          const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
          const pixel = new Uint8Array(4)
          const one = () => {
            window.__dino!.step(0)
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          }
          one()
          const t0 = performance.now()
          for (let i = 0; i < n; i++) one()
          return (performance.now() - t0) / n
        }, timed)
      : null
    console.log(`${f.name}.png  ${cost ? `calls ${cost.calls}  triangles ${cost.triangles}` : ''}  ${ms} ms${frameMs === null ? '' : `  frame ${frameMs.toFixed(0)} ms`}`)
    if (cost && args.includes('--meshes')) console.log('   ', Object.entries(cost.meshes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))
  }
})
