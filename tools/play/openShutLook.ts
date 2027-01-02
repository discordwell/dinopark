/**
 * Places of a night on the page itself, each as he sees it from where he stands: what openShut.ts draws on demand, and the sheets of before and after.
 *
 *   node tools/play/openShutLook.ts PLACES.json OUT [--dist=DIR]      `[{ name, night, lay?, at, to, walks? }]`: `night` a kept night's file, `lay` its zone laid by this checkout's rules, `walks` so many seconds straight on first, by the rules, toward `to`
 *
 * PLACES without `at` and `to`: from where he stands in the night, as he looks. Wants `pnpm vite build` in the checkout it is run from. OUT/NAME.png and OUT/said.txt: where he came to, and what the frame costs.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { eyeHeightOf } from '../../src/core/ground/sight.ts'
import { driveBuild, root } from '../drive.ts'
import { goesOn, stoodAt } from './getsOff.ts'

export interface Look { readonly name: string; readonly act: BreachAct; readonly at?: Spot; readonly to?: Spot }

const SIZE = [720, 405] as const

/** Each look as a picture, `OUT/NAME.png`. */
export async function drawn(looks: readonly Look[], out: string, seconds = 50): Promise<readonly string[]> {
  const costs: string[] = []
  if (!existsSync(join(root, 'dist', 'index.html'))) throw new Error('pnpm vite build first')
  process.env.DRIVE_NO_BUILD = '1'
  const served = join(root, 'dist', 'look-states')
  mkdirSync(served, { recursive: true })
  mkdirSync(out, { recursive: true })
  await driveBuild(seconds * Math.max(1, looks.length) + 60, async (page, url) => {
    await page.setViewportSize({ width: SIZE[0], height: SIZE[1] })
    for (const l of looks) {
      const you = l.act.breach.player, at = l.at ?? { x: you.at.x, z: you.at.z, y: you.feet ?? 0 }, eye = { x: at.x, z: at.z, y: at.y + eyeHeightOf(you) }
      const yaw = l.to === undefined ? you.yaw : Math.atan2(-(l.to.x - at.x), -(l.to.z - at.z)), pitch = l.to === undefined ? you.pitch : Math.max(-0.7, Math.min(0.7, Math.atan2(l.to.y - eye.y, Math.max(0.6, Math.hypot(l.to.x - at.x, l.to.z - at.z)))))
      const stood = l.at === undefined ? l.act : stoodAt(l.act, at, yaw, at.y), file = `open-shut-${process.pid}-${l.name}.json`
      writeFileSync(join(served, file), JSON.stringify({ ...stood, breach: { ...stood.breach, ...(stood.breach.map === null || stood.breach.map === undefined ? {} : { map: { ...stood.breach.map, raisedSeconds: 0 } }), player: { ...stood.breach.player, yaw, pitch } } }))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file}`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate((e) => { if (e !== null) Object.assign(window, { __fpEye: e }); for (let i = 0; i < 24; i++) window.__dino!.step(1 / 30); window.__dino!.step(0) }, l.at === undefined ? null : { ...eye, yaw, pitch })
      await page.waitForTimeout(400)
      const shown = await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0); return { picture: document.querySelector('canvas')!.toDataURL('image/png'), cost: (window as unknown as { __fpCost(): { calls: number; triangles: number } }).__fpCost() } })
      writeFileSync(join(out, `${l.name}.png`), Buffer.from(shown.picture.split(',')[1]!, 'base64'))
      costs.push(`${l.name}: ${shown.cost.calls} calls, ${shown.cost.triangles} triangles`)
    }
  })
  return costs
}

interface Asked { readonly name: string; readonly night: string; readonly lay?: boolean; readonly at?: Spot; readonly to?: Spot; readonly walks?: number; readonly run?: boolean }
if (process.argv[1] === import.meta.filename) {
  const { nightOf } = await import('./legsAtOnce.ts'), [file, out] = [process.argv[2]!, process.argv[3]!], asked = JSON.parse(readFileSync(file, 'utf8')) as Asked[], said: string[] = [], looks: Look[] = []
  for (const a of asked) {
    const night = await nightOf(a.night, a.lay === true)
    // As he stands there, with everybody alive.
    if (a.at === undefined && a.walks === undefined) { looks.push({ name: a.name, act: night }); continue }
    const turn = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z)), you = night.breach.player
    const from = a.at === undefined ? night : stoodAt(night, a.at, a.to === undefined ? you.yaw : turn(a.at, a.to), a.at.y), went = a.walks === undefined ? from : goesOn(from, Math.round(a.walks * 30), () => ({ moveZ: 1, sprint: a.run === true })).act
    const [p, q] = [from.breach.player, went.breach.player]
    if (a.walks !== undefined) said.push(`${a.name}: ${a.walks} s straight on from ${p.at.x.toFixed(2)},${p.at.z.toFixed(2)} (${(p.feet ?? 0).toFixed(2)}): ${Math.hypot(q.at.x - p.at.x, q.at.z - p.at.z).toFixed(2)} m, to ${q.at.x.toFixed(2)},${q.at.z.toFixed(2)} (${(q.feet ?? 0).toFixed(2)})`)
    // He looks as he looked when he set out.
    const eye: Spot = { x: q.at.x, z: q.at.z, y: q.feet ?? 0 }
    looks.push({ name: a.name, act: went, at: eye, to: a.to === undefined ? { x: eye.x - Math.sin(q.yaw) * 3, z: eye.z - Math.cos(q.yaw) * 3, y: eye.y + 1.2 } : a.walks === undefined ? a.to : { x: eye.x + (a.to.x - p.at.x), z: eye.z + (a.to.z - p.at.z), y: a.to.y } })
  }
  said.push(...(await drawn(looks, out)))
  writeFileSync(join(out, 'said.txt'), `${said.join('\n')}\n`)
  for (const s of said) console.log(s)
}
