// Usage: node tools/look/door-draws.ts <states dir> [--only door] [--names]
// Look round twenty-five, step 7: the night's frame waits on the software GL's submits (tools/look/door-trace.ts), whose
// work goes with the draws, not the window's size. Here each mesh the camera takes in at each saved state (any saved
// night, as tools/look/handover-frames.ts takes them) is taken out alone and the frame drawn again with the clock held
// (step 0, the rain off in both), and the pixels it changes are counted: a draw that changes none is a cost a person
// cannot miss. Prints per state the draws taken in and those that change no pixel, by asset, a count that does not
// move with the machine's load.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [statesArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!statesArg) throw new Error('usage: node tools/look/door-draws.ts <states dir>')
const only = flag('--only', '')
const dir = isAbsolute(statesArg) ? statesArg : join(root, statesArg)
const names = (await readdir(dir)).filter((f) => f.endsWith('.json') && f.includes(only)).sort()

type W = { __dino: { ready?: boolean; step(s: number): void }; __fpDraws: () => string[]; __fpDrawShown: (i: number, shown: boolean) => void; __fpNoRain?: boolean }
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const f of names) {
    await writeFile(join(served, `dd-${f}`), await readFile(join(dir, f)))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/dd-${f}`))
    await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 6; i++) await page.evaluate(() => (window as unknown as W).__dino.step(0.1))
    await page.evaluate(() => {
      ;(window as unknown as W).__fpNoRain = true
      ;(window as unknown as W).__dino.step(0)
    })
    const draws = await page.evaluate(() => (window as unknown as W).__fpDraws())
    const shot = async (): Promise<string> => (await page.screenshot()).toString('base64')
    const base = await shot()
    const again = await shot()
    const changed: { name: string; pixels: number }[] = []
    for (let i = 0; i < draws.length; i++) {
      await page.evaluate((i) => {
        ;(window as unknown as W).__fpDrawShown(i, false)
        ;(window as unknown as W).__dino.step(0)
      }, i)
      const without = await shot()
      await page.evaluate((i) => {
        ;(window as unknown as W).__fpDrawShown(i, true)
      }, i)
      const pixels = without === base ? 0 : await page.evaluate(async ([a, b]) => {
        const load = async (s: string) => {
          const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob())
          const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!
          c.drawImage(img, 0, 0)
          return c.getImageData(0, 0, img.width, img.height).data
        }
        const [p, q] = [await load(a!), await load(b!)]
        let n = 0
        for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) n++
        return n
      }, [base, without] as const)
      changed.push({ name: draws[i]!, pixels })
    }
    await page.evaluate(() => (window as unknown as W).__dino.step(0))
    const none = changed.filter((c) => c.pixels === 0)
    const byAsset = new Map<string, number>()
    for (const c of none) byAsset.set(c.name.split('/')[0]!, (byAsset.get(c.name.split('/')[0]!) ?? 0) + 1)
    console.log(`${f.replace(/\.json$/, '')}: ${draws.length} meshes taken in, ${none.length} change no pixel (steady: ${base === again}); ${[...byAsset].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`)
    if (args.includes('--names')) console.log(`  no pixel: ${none.map((c) => c.name).join(', ')}`)
    console.log(`  fewest pixels changed: ${changed.filter((c) => c.pixels > 0).sort((a, b) => a.pixels - b.pixels).slice(0, 8).map((c) => `${c.name} ${c.pixels}`).join(', ')}`)
  }
})
