// Usage: node tools/look/greets.ts <out dir> [--size 480x270]
// 266 on the page (src/core/breach/animals/knowsHim.ts): a pair that has been by him before and never heard his gun finds him in the open, comes up to him, looks at him, has its nose at him, and goes. He takes
// a few steps so that he is seen, turns to it as it comes, and stands. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import type { PairMind } from '../../src/contract/prowl.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { KNOWS_HIM } from '../../src/core/data/prowl.ts'
import { openNear } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { tickOf } from '../../src/core/ids.ts'
import { oneNight, stepNight } from '../../src/core/testing/oneNight.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), size = args.includes('--size') ? args[args.indexOf('--size') + 1]! : '480x270', [width, height] = size.split('x').map(Number) as [number, number], out = args[0] ?? 'shots/greets'
let act = oneNight('compact')
while (act.breach.opening !== null) act = stepNight(act).act
const { level } = act, spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), b = act.breach
const round = level.prowl!.rounds.find((r) => r.pen === undefined && r.habit === 'rounds' && b.actors.filter((a) => a.pack === r.pack).length === 2)!
const at = openNear(level, 'person', spot({ x: round.home.x, z: round.home.z + 16 }), 12)!
let i = 0
const actors = b.actors.map((a): Actor => {
  if (a.pack !== round.pack) return { ...a, at: { x: 5, z: 5 }, mode: 'dead' }
  const p = openNear(level, 'small', spot({ x: at.x + 9 + i, z: at.z + 2 * i++ }), 3) ?? at
  return { ...a, at: { x: p.x, z: p.z }, feet: p.y, facing: yawOf(p, at), mode: 'prowl', prowl: { does: 'listens', since: tickOf((b.tick as number) - 5) } } as Actor
})
const prowl = b.prowl!.map((m): PairMind => (m.pack !== round.pack ? m : { pack: m.pack, along: m.along, sure: 0, knows: 'unaware', since: b.tick, his: { times: KNOWS_HIM.times } }))
const state = { ...act, breach: { ...b, doorSince: null, actors, prowl, armed: true, trail: [{ seq: 0, at: { x: at.x, z: at.z } }], player: { ...b.player, at: { x: at.x, z: at.z }, feet: at.y, stance: 'walk', yaw: yawOf(at, { x: at.x + 9, z: at.z }), pitch: 0, underground: null, inside: null } } as BreachState }
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  writeFileSync(join(root, 'dist', 'look-states', 'greets.json'), JSON.stringify(state))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/greets.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  for (let k = 0; k < 44; k++) {
    // Half a second: some steps at first; and his eyes on the one that leads.
    const now = await page.evaluate(([first, pack]) => {
      for (let t = 0; t < 15; t++) {
        const { breach: n } = window.__dino!.state().game as never as { breach: { player: { at: { x: number; z: number }; yaw: number }; prowl: { pack: number; knows: string; ends?: { how: string; leg: number; lead: number } }[]; actors: { id: number; pack: number; at: { x: number; z: number }; prowl?: { does: string } }[] } }
        const m = n.prowl.find((x) => x.pack === pack)!, it = n.actors.find((a) => a.id === m.ends?.lead) ?? n.actors.find((a) => a.pack === pack)!, want = Math.atan2(-(it.at.x - n.player.at.x), -(it.at.z - n.player.at.z)), off = Math.atan2(Math.sin(want - n.player.yaw), Math.cos(want - n.player.yaw))
        window.__dino!.act({ hold: { moveX: first ? (t < 8 ? 1 : -1) : 0, yawDelta: Math.max(-0.06, Math.min(0.06, off)) } } as never)
        window.__dino!.step(1 / 30)
      }
      const { breach: n } = window.__dino!.state().game as never as { breach: { player: { at: { x: number; z: number } }; prowl: { pack: number; knows: string; ends?: { how: string; leg: number; lead: number } }[]; actors: { id: number; pack: number; at: { x: number; z: number }; prowl?: { does: string } }[] } }
      const m = n.prowl.find((x) => x.pack === pack)!, it = n.actors.find((a) => a.id === m.ends?.lead) ?? n.actors.find((a) => a.pack === pack)!
      return `${m.knows}${m.ends === undefined ? '' : `-${m.ends.how}${m.ends.leg}`}-${it.prowl?.does ?? ''}-${Math.hypot(it.at.x - n.player.at.x, it.at.z - n.player.at.z).toFixed(1)}m`
    }, [k < 4, round.pack as number] as const)
    await page.screenshot({ path: join(out, `${String(k).padStart(2, '0')}-${now}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
  }
})
