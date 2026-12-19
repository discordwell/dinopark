// Usage: node tools/look/step5-frames.ts <out dir> [--parks compact,sprawling,exposed]
// Look round twenty-four, step 5: frames of what changed, from the built game, each park just outside the door with the
// map put down. mend-<park>.png: hurt (the rules' BreachState.hurt a second old), facing the nearest station lit
// (MEND_SIGN over its doorway). arrow-<park>-<n>.png: twelve headings, a frame each, with the marks' count of what drew
// (window.__fpMarks: whether the arrow stood up or stood down for a lit lamp in view). Prints per park the headings
// the arrow stood up in.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { SET } from '../../src/core/view/opening.ts'
import { stationLit } from '../../src/core/view/firstPersonView.ts'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'

const args = process.argv.slice(2)
const parks = (args.includes('--parks') ? args[args.indexOf('--parks') + 1]! : 'compact,sprawling,exposed').split(',')
const outArg = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--parks')
if (!outArg) throw new Error('usage: node tools/look/step5-frames.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })
const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(-(to.x - from.x), -(to.z - from.z))

const states: [string, BreachAct][] = []
for (const park of parks) {
  let act = await outside(park)
  for (let t = 0; t < (SET.mapRaisedSeconds + 0.5) * TICK_HZ; t++) {
    const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended')
    act = next.state
  }
  const b = act.breach
  const lit = act.level.stations.filter((s) => stationLit(act.level, b, s.cell)).map((s) => cellCentreWorld(s.cell, act.level.cellWorldMetres))
  lit.sort((p, q) => Math.hypot(p.x - b.player.at.x, p.z - b.player.at.z) - Math.hypot(q.x - b.player.at.x, q.z - b.player.at.z))
  if (lit[0]) {
    const hurt = { at: b.tick - TICK_HZ, by: 'player' }
    states.push([`mend-${park}`, { ...act, breach: { ...b, hurt, player: { ...b.player, yaw: yawTo(b.player.at, lit[0]), pitch: 0.12 } } as BreachAct['breach'] }])
    console.log(`${park}: nearest lit station ${Math.round(Math.hypot(lit[0].x - b.player.at.x, lit[0].z - b.player.at.z))} m`)
  } else console.log(`${park}: no lit station`)
  for (let n = 0; n < 12; n++) states.push([`arrow-${park}-${n}`, { ...act, breach: { ...b, player: { ...b.player, yaw: b.player.yaw + (n * Math.PI) / 6 } } }])
}
await driveBuild(1800, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  const up = new Map<string, number[]>()
  for (const [name, state] of states) {
    await writeFile(join(served, `s5-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/s5-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 6; i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    const marks = await page.evaluate(() => (window as unknown as { __fpMarks?: () => Record<string, number> }).__fpMarks?.() ?? null)
    const m = /^arrow-(\w+)-(\d+)$/.exec(name)
    if (m) {
      const list = up.get(m[1]!) ?? []
      if (marks && (marks.arrow ?? 0) > 0) list.push(Number(m[2]) * 30)
      up.set(m[1]!, list)
    } else console.log(name, JSON.stringify(marks))
  }
  for (const [park, list] of up) console.log(`${park}: the arrow stood up at ${list.length} of 12 headings (${list.join(', ')} degrees from the door's)`)
})
