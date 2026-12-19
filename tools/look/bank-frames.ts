// Usage: node tools/look/bank-frames.ts <out dir> <state> [--count 4] [--metres 6,15] [--size 1280x800] [--name after]
// Look round twenty-eight, step 5 (art/night-bodies' bank rail in place of round twenty-seven's cap on posts): the
// water's bank as a walker meets it. From the state's own water colliders (level.geometry.colliders, `water:` boxes
// that block), the first --count dry sides of 8 m or more, spread along the list; for each, the eye stands --metres out
// from the side's middle on the dry ground, at 1.65 m, turned to the side and looking down to the rail's top (window.
// __fpEye). The pick reads only the level, so the same frames come from a build before the rail and one after it.
// Saves <out>/bank-<i>-<metres>-<name>.png.
import { mkdir, readFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !stateArg) throw new Error('usage: node tools/look/bank-frames.ts <out dir> <state>')
const count = Number(flag('--count', '4'))
const metres = flag('--metres', '6,15').split(',').map(Number)
const name = flag('--name', 'after')
const [w, h] = flag('--size', '1280x800').split('x').map(Number) as [number, number]
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

interface P { x: number; z: number }
interface Box { id: string; blocksMove: boolean; shape: { kind: string; min: P; max: P } }
const stateFile = isAbsolute(stateArg) ? stateArg : join(root, stateArg)
const state = JSON.parse(await readFile(stateFile, 'utf8')) as { level: { geometry: { colliders: Box[] } } }
const all = state.level.geometry.colliders
const water = all.filter((c) => c.blocksMove && c.id.startsWith('water:') && c.shape.kind === 'box')
const inBox = (p: P, b: Box) => b.shape.kind === 'box' && p.x > b.shape.min.x && p.x < b.shape.max.x && p.z > b.shape.min.z && p.z < b.shape.max.z
const sides = water.flatMap((c) => {
  const { min, max } = c.shape
  const corners: P[] = [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }]
  return corners.flatMap((p, i) => {
    const q = corners[(i + 1) % 4]!
    const length = Math.hypot(q.x - p.x, q.z - p.z)
    const n = { x: (q.z - p.z) / length, z: -(q.x - p.x) / length }
    const mid = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }
    // Dry for the farthest eye: nothing that blocks between the side and the eye.
    const far = Math.max(...metres)
    const clear = [1, far / 2, far].every((d) => !all.some((b) => b.blocksMove && inBox({ x: mid.x + n.x * d, z: mid.z + n.z * d }, b)))
    return length >= 8 && clear ? [{ id: c.id, mid, n }] : []
  })
})
const picked = Array.from({ length: Math.min(count, sides.length) }, (_, i) => sides[Math.floor((i * sides.length) / Math.min(count, sides.length))]!)
console.log(`${sides.length} dry sides of 8 m or more with ${Math.max(...metres)} m clear; drawing ${picked.length}`)

const served = join(root, 'dist', 'look-states')
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  await mkdir(served, { recursive: true })
  const { copyFile } = await import('node:fs/promises')
  await copyFile(stateFile, join(served, 'bank.json'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/bank.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate(() => window.__dino!.step(1 / 30))
  for (const [i, s] of picked.entries()) {
    for (const d of metres) {
      const eye = { x: s.mid.x + s.n.x * d, z: s.mid.z + s.n.z * d, y: 1.65 }
      // Turned to the side (three's yaw: 0 faces -z), looking at the rail's top.
      const probe = { ...eye, yaw: Math.atan2(s.n.x, s.n.z), pitch: Math.atan2(1.1 - 1.65, d) }
      await page.evaluate((p) => {
        ;(window as unknown as { __fpEye?: unknown }).__fpEye = p
        window.__dino!.step(0)
      }, probe)
      const file = join(out, `bank-${i}-${d}-${name}.png`)
      await page.screenshot({ path: file })
      console.log(`${s.id} side at (${s.mid.x.toFixed(1)}, ${s.mid.z.toFixed(1)}) from ${d} m: ${file}`)
    }
  }
})
