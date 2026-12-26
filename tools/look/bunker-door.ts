// Usage: node tools/look/bunker-door.ts <out dir> <half|half-fallen|never|push> [--every 0.4] [--size 480x270]
// The first passage's end on the page (OPENING_HUNT.door): plays the one night's opening by the rules until he is out by the bunker's door, and from there on the page, photographing what he sees.
// half: he runs out with it behind him, swings the door half shut and lets go. half-fallen: the same with his guard dead already in the room. never: his guard dead, and he never touches the
// door. push: he pushes a second after he is there. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { stepNight } from '../../src/core/testing/oneNight.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { openingPoint, planPoint } from '../../src/core/breach/opening.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const [out = 'shots/bunker-door', how = 'half'] = args, every = Number(flag('--every', '0.4')), [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const { park, seed } = referencePark('compact'), fallen = how === 'half-fallen' || how === 'never'
let act = withOneNight(nightOf(park, seed as Seed).act as BreachAct)
const { level } = act
for (let i = 0; i < 60 * TICK_HZ && act.breach.opening?.beat !== 'door'; i++) {
  const t = i / TICK_HZ, at = act.breach.player.at, here = planPoint(level, at)
  if (t < (fallen ? 14 : 4.8)) { act = stepNight(act, fallen ? { ...IDLE_INPUT, moveX: t % 2 < 1 ? 1 : -1 } : IDLE_INPUT).act; continue }
  const to = here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door
  act = stepNight(act, { ...IDLE_INPUT, yawDelta: Math.atan2(-(to.x - at.x), -(to.z - at.z)) - act.breach.player.yaw, moveZ: 1, sprint: true }).act
}
if (act.breach.opening?.beat !== 'door') throw new Error('he never came to the door')
mkdirSync(out, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  writeFileSync(join(root, 'dist', 'look-states', 'door.json'), JSON.stringify(act))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/door.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  const step = (use: boolean, seconds: number): Promise<void> => page.evaluate(([u, s]) => { window.__dino!.act({ hold: { moveZ: 0, use: u } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [use, seconds] as const)
  const now = () => page.evaluate(() => { const { breach: b } = window.__dino!.state().game as never as { breach: { dead: unknown[]; hurt?: object; opening: { beat: string; doorShut: number; bitten?: number; raptor: { clip: string } | null } | null } }; return { ...(b.opening ?? { beat: 'over', doorShut: 1, raptor: null }), dead: b.dead.length, hurt: b.hurt !== undefined } })
  for (let k = 0, t = 0; t < 24; k++, t += every) {
    const o = await now()
    if (o.beat === 'over') break
    const name = `${how}-${String(k).padStart(2, '0')}-${t.toFixed(1)}-${o.beat}-${Math.round(o.doorShut * 100)}-${o.raptor?.clip ?? 'none'}${o.bitten === undefined ? '' : '-bitten'}${o.dead > 0 ? `-dead${o.dead}` : ''}${o.hurt ? '-hurt' : ''}`
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    if (o.beat === 'outside' && o.doorShut >= 1) { console.log(`shut after ${t.toFixed(1)} s, ${o.dead} dead, ${o.hurt ? 'hurt' : 'whole'}`); break }
    const push = how === 'push' ? t >= 1 : how !== 'never' && o.doorShut < (how === 'half' ? 0.5 : 0.4)
    await step(push, every)
  }
})
