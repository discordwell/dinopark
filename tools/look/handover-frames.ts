// Usage: node tools/look/handover-frames.ts <out dir> <states dir> [--turn 100]
// Look round twenty-five, step 1: frames of the lead near its place, from the built game, at each state that
// tools/look/handover.ts --states saved (the walk 20, 10 and 5 m from each job and the shelter): `<state>.png` as the
// walker faced, and `<state>-turned.png` turned --turn degrees to the right, so the place is out of the frame. Prints
// the marks' count of what the lead drew in each (window.__fpMarks: 'arrow', 'chevron' for the V, 'edge'). --turn 0
// takes each state once, as it is (any saved night: tools/look/states-dir of a first frame or a save).
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, statesArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !statesArg) throw new Error('usage: node tools/look/handover-frames.ts <out dir> <states dir>')
const turn = (Number(flag('--turn', '100')) * Math.PI) / 180
const abs = (p: string) => (isAbsolute(p) ? p : join(root, p))
const out = abs(outArg)
await mkdir(out, { recursive: true })
const states: [string, BreachAct][] = []
for (const f of (await readdir(abs(statesArg))).filter((f) => f.endsWith('.json')).sort()) {
  const act = JSON.parse(await readFile(join(abs(statesArg), f), 'utf8')) as BreachAct
  const name = f.replace(/\.json$/, '')
  states.push([name, act])
  if (turn !== 0) states.push([`${name}-turned`, { ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: act.breach.player.yaw - turn } } }])
}
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state] of states) {
    await writeFile(join(served, `ho-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/ho-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 6; i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    const marks = await page.evaluate(() => (window as unknown as { __fpMarks?: () => Record<string, number> }).__fpMarks?.() ?? null)
    console.log(name, JSON.stringify(marks))
  }
})
