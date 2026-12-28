/**
 * What the same ones that come again (R431) cost the page a frame: the landing of a scripted island with few hunters, he far off from all of them, so that one after another sets off and a way is looked for every other second.
 *   node tools/look/again-frames.ts [seed=5] [days=14] [seconds=40] [rounds=3]      on a machine with a browser; `DRIVE_NO_BUILD=1` where dist/ is built
 * The same night with it and without it (`HadHunters.heads` left out of the journey), each frame a sixtieth of a second, the page's own milliseconds with nothing drawn: a graphics card's work is not in them. A machine
 * others use only ever adds, and the same frame does the same work in every round: of each frame the least of the rounds counts.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { tickOf } from '../../src/core/ids.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'
import { isleOf } from '../play/ways.ts'
import { firstLeg } from '../play/whose.ts'

const [seed = 5, days = 14, seconds = 40, rounds = 3] = process.argv.slice(2).map(Number), isle = isleOf(seed, days), night = onToLeg(isle, firstLeg(isle)!, 0), { level, breach: b } = night
const his = b.actors.filter((a) => a.pack !== null && a.kind !== 'compy'), from = (p: { readonly x: number; readonly z: number }): number => Math.min(...his.map((a) => distance(a.at, p)))
const you = level.prowl!.open!.map((r) => r.home).sort((p, q) => from(q) - from(p))[0]!
const withIt: BreachAct = { ...night, journey: { ...night.journey!, before: 0 as never }, breach: { ...b, tick: tickOf(900), doorSince: null, player: { ...b.player, at: { x: you.x, z: you.z }, feet: you.y, inside: null, underground: null } } }
const { heads: _h, ...hunters } = withIt.journey!.hunters!, without: BreachAct = { ...withIt, journey: { ...withIt.journey!, hunters } }
const states = { with: withIt, without } as const
mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
for (const [name, act] of Object.entries(states)) writeFileSync(join(root, 'dist', 'look-states', `again-${name}.json`), JSON.stringify(act))

const least: Record<string, number[]> = {}
await driveBuild(3500 + (process.pid % 300), async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.addInitScript(() => {
    (window as unknown as { __mute: boolean }).__mute = false
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[name] as (...a: number[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: number[]) { if (!(window as unknown as { __mute: boolean }).__mute) was.apply(this, a) }
    }
  })
  for (let round = 0; round < rounds; round++) for (const name of Object.keys(states)) {
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/again-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 600_000 })
    const ms = await page.evaluate((frames) => {
      const d = window.__dino!
      for (let i = 0; i < 5; i++) d.step(1 / 60)
      ;(window as unknown as { __mute: boolean }).__mute = true
      return Array.from({ length: frames }, () => { const t = performance.now(); d.step(1 / 60); return performance.now() - t })
    }, seconds * 60)
    least[name] = ms.map((x, i) => Math.min(x, least[name]?.[i] ?? Infinity))
    console.log(`round ${round + 1} ${name}: over 33 ms ${ms.filter((x) => x > 33).length} of ${ms.length}`)
  }
})
for (const [name, ms] of Object.entries(least)) {
  const s = [...ms].sort((p, q) => p - q), at = (share: number): string => s[Math.min(s.length - 1, Math.floor(share * s.length))]!.toFixed(1)
  console.log(`${name.padEnd(8)} a frame: middle ${at(0.5)} ms, 99 of 100 ${at(0.99)}, 999 of 1000 ${at(0.999)}, most ${at(1)}; over 16 ms ${ms.filter((x) => x > 16).length}, over 33 ms ${ms.filter((x) => x > 33).length} of ${ms.length}`)
}
const more = least.with!.map((x, i) => ({ i, more: x - least.without![i]!, x })).sort((p, q) => q.more - p.more).slice(0, 8)
console.log(`the frames it adds most to: ${more.map((m) => `${(m.i / 60).toFixed(2)} s +${m.more.toFixed(1)} (${m.x.toFixed(1)})`).join(', ')}`)
