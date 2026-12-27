// Usage: node tools/look/hut-walls.ts <out dir> [--size 480x270]
// 534 and 535 on the page: a guards' hut that stands turned the other way, from outside its back and its two sides, and from within at its three walls; and a crate he goes up to, from the side its lock is on.
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { shapeBounds } from '../../src/core/geom/shapes.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { oneNight, stepNight } from '../../src/core/testing/oneNight.ts'
import { inHut } from '../../src/level/hutTurn.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), size = args.includes('--size') ? args[args.indexOf('--size') + 1]! : '480x270', [width, height] = size.split('x').map(Number) as [number, number], out = args[0] ?? 'shots/hut-walls'
const shots: { readonly name: string; readonly state: BreachAct }[] = []
for (const park of ['compact', 'exposed'] as const) {
  let act = oneNight(park)
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level } = act, b = act.breach
  const stands = (name: string, at: Vec2, to: Vec2, pitch = 0): void => void shots.push({ name: `${park}-${name}`, state: { ...act, breach: { ...b, doorSince: null, actors: b.actors.map((a) => ({ ...a, at: { x: 5, z: 5 }, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(level, at), yaw: yawOf(at, to), pitch, stance: 'walk', underground: null, inside: null }, hands: { ...b.hands!, raised: 0, lamp: { on: true, at: b.tick, told: true } } } as unknown as BreachState } })
  // The first two huts that stand turned differently: by where a place of theirs comes to lie.
  const huts = level.stations.filter((s) => s.cell !== level.strongpoint), turn = (cell: (typeof huts)[number]['cell']): string => { const [o, p] = [inHut(level, cell, 0, 0), inHut(level, cell, 0, 1)]; return `${Math.round(p.x - o.x)},${Math.round(p.z - o.z)}` }
  const seen = new Set<string>()
  for (const { cell } of huts) {
    const t = turn(cell)
    if (seen.has(t) || seen.size === 2) continue
    seen.add(t)
    const at = (x: number, z: number): Vec2 => inHut(level, cell, x, z)
    for (const [name, from, to] of [['back', [0, -6], [0, 0]], ['side', [6.5, -0.5], [0, -0.5]], ['in-back', [0.9, 1], [0, -2]], ['in-left', [1.2, 0.2], [-3, -0.4]], ['in-right', [-1.2, 0.2], [3, -0.4]]] as const) stands(`hut(${t})-${name}`, at(...from), at(...to), name.startsWith('in') ? 0.05 : 0.08)
  }
  const crate = level.geometry.colliders.find((c) => c.id.startsWith('prop.crate:'))
  if (crate !== undefined) { const { min, max } = shapeBounds(crate.shape), mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }; stands('crate-lock', { x: mid.x + 1.7, z: mid.z }, mid, -0.4); stands('crate-side', { x: mid.x + 1.3, z: mid.z + 1.3 }, mid, -0.4) }
}
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  for (const { name, state } of shots) {
    writeFileSync(join(root, 'dist', 'look-states', 'hut.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/hut.json&n=${encodeURIComponent(name)}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await page.evaluate(() => { for (let i = 0; i < 24; i++) window.__dino!.step(1 / 30) })
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    console.log(name)
  }
})
