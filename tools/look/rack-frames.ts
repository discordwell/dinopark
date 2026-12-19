// Usage: node tools/look/rack-frames.ts <out dir> <state> [--metres 10,20,30] [--size 1280x800]
// Look round twenty-three, step 3 ("an emptied rack looks emptied before you reach it"): each station of the
// state seen from --metres before its front (window.__fpEye), once with its rack as the state has it and once
// emptied (its cell put in breach.racksTaken). Saves <out>/rack-<cell>-<metres>-<full|emptied>.png. Look round twenty-eight
// (gameplay's round twenty: a rack keeps what the rifle had no room for): --taken N adds `taken`, each rack left holding N.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !stateArg) throw new Error('usage: node tools/look/rack-frames.ts <out dir> <state>')
const metres = flag('--metres', '10,20,30').split(',').map(Number)
const [w, h] = flag('--size', '1280x800').split('x').map(Number) as [number, number]
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

interface State { breach: { racksTaken: number[]; racksLeft: { station: number; rounds?: number }[] }; level: { stations: { cell: number }[]; strongpoint: number } }
const state = JSON.parse(await readFile(isAbsolute(stateArg) ? stateArg : join(root, stateArg), 'utf8')) as State
const cells = state.level.stations.map((s) => s.cell).filter((c) => c !== state.level.strongpoint)
const served = join(root, 'dist', 'look-states')

interface Ent { key: string; asset: string; at: { x: number; y: number; z: number }; facing: number; variant?: number; clip?: string }
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  await mkdir(served, { recursive: true })
  const taken = args.includes('--taken') ? Number(flag('--taken', '5')) : null
  for (const how of ['full', ...(taken === null ? [] : ['taken' as const]), 'emptied'] as const) {
    const staged: State = structuredClone(state)
    staged.breach.racksTaken = how !== 'emptied' ? staged.breach.racksTaken.filter((c) => !cells.includes(c)) : [...new Set([...staged.breach.racksTaken, ...cells])]
    if (how === 'full') staged.breach.racksLeft = staged.breach.racksLeft.filter((r) => !cells.includes(r.station))
    if (how === 'taken') staged.breach.racksLeft = [...staged.breach.racksLeft.filter((r) => !cells.includes(r.station)), ...cells.map((station) => ({ station, rounds: taken! }))]
    await writeFile(join(served, `rack-${how}.json`), JSON.stringify(staged))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/rack-${how}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.step(1 / 30))
    const stations = await page.evaluate(() => {
      const v = window.__dino!.view() as unknown as { view: { entities: Ent[] } }
      return v.view.entities.filter((e) => e.asset === 'station.security')
    })
    for (const st of stations) {
      for (const d of metres) {
        // station.security faces +z turned by its facing (three's rotation about Y); stand d m out, look back at it.
        const [ox, oz] = [Math.sin(st.facing), Math.cos(st.facing)]
        const eye = { x: st.at.x + ox * (3 + d), z: st.at.z + oz * (3 + d), y: 1.65 }
        const probe = { ...eye, yaw: Math.atan2(ox, oz), pitch: Math.atan2(1.2 - 1.65, d + 3) }
        const look = await page.evaluate((p) => {
          ;(window as unknown as { __fpEye?: unknown }).__fpEye = p
          window.__dino!.step(0)
          const v = window.__dino!.view() as unknown as { view: { entities: Ent[] } }
          return v.view.entities.filter((e) => e.asset.startsWith('station.')).map((e) => `${e.key} ${e.clip ?? ''} ${e.variant ?? ''}`)
        }, probe)
        const file = join(out, `rack-${st.key.split(':')[1]}-${d}-${how}.png`)
        await page.screenshot({ path: file })
        console.log(`${how} ${st.key} at ${d} m: ${file}  [${look.filter((l) => l.startsWith(st.key)).join('; ')}]`)
      }
    }
  }
})
