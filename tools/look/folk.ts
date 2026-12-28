/**
 * One of the ten with something of his own to do (13 "People", R443), on the built page, played with the mouse as somebody plays it: he is found, pressed, his window, the thing out of its button in the hand, set down, he at it, and somebody
 * else there:
 *   node tools/look/folk.ts OUT --on=zoo|isle --who=gazer [--look=b] [--size=1280x800] [--half=40] [--seconds=2,7,14]
 * `--seconds`: of what he does before anything is built, a picture at each. Says in words what stood there. `DRIVE_NO_BUILD=1` where dist/ is built. On a rented machine.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { FOLK_WANTS, type Folk } from '../../src/core/data/folk.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { SPOT } from '../../src/core/data/scenery.ts'
import { PLAN_LOOK } from '../../src/core/data/planLook.ts'
import { KIND, N, W, isPath, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { SH, SW, middleOf, refusedAt } from '../../src/core/frontback/pieces.ts'
import { seenCells } from '../../src/core/frontback/rules.ts'
import { reaches } from '../../src/core/frontback/scenery.ts'
import { folkTurns } from '../../src/core/running/folk.ts'
import { towardWalk } from '../../src/core/view/gardenRow.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __areas?: AreasHooks; __run?: RunHooks } }
const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/folk'
const flag = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const isle = flag('on', 'zoo') === 'isle', who = flag('who', 'gazer') as Folk, kind = FOLK_WANTS[who], half = Number(flag('half', '40')), [w, h] = flag('size', '1280x800').split('x').map(Number) as [number, number]
mkdirSync(out, { recursive: true })
// A park, and a morning on which he is about in it.
const [seed, days] = ((): [number, number] => { if (flag('seed', '')) return [Number(flag('seed', '')), Number(flag('days', '9'))]
  for (let d = isle ? 9 : 8; d < 16; d++) for (let s = 3; s < 9; s++) if (folkTurns(s, d).some((f) => f.who === who)) return [s, d]; throw new Error(who) })()

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  await page.setViewportSize({ width: w, height: h })
  const look = flag('look', '') ? `&look=${flag('look', '')}` : '', name = `${isle ? 'isle' : 'zoo'}-${who}${flag('look', '')}`
  await page.goto(url(`index.html?${isle ? 'areas=1' : 'day=run&played=careful&escape=none'}&seed=${seed}&days=${days}&headless=1${look}`))
  await page.waitForFunction((i) => (i ? window.__areas : window.__run) !== undefined, isle)
  const step = (s: number): Promise<void> => page.evaluate(([n, i]) => { for (let left = n as number; left > 0.001; left -= 0.05) (i ? window.__areas! : window.__run!).step(Math.min(0.05, left)) }, [s, isle] as const)
  const shot = async (what: string): Promise<void> => { await page.screenshot({ path: join(out, `${name}-${what}.jpg`), type: 'jpeg', quality: 84 }); console.log('shot', what) }
  type There = { readonly who: string; readonly x: number; readonly z: number; readonly at: string | null; readonly on: { x: number; y: number } | null }
  const folk = (): Promise<There[]> => page.evaluate((i) => (i ? [...window.__areas!.folk()] : [...window.__run!.folkAt()]), isle)
  /** Where he is; whatever is out on the island is brought home first, for they all run from it. */
  const him = async (): Promise<There | undefined> => { if (isle) await page.evaluate(() => { if ((window.__areas!.run() as { escape?: unknown }).escape) { window.__areas!.answer(); for (let i = 0; i < 200; i++) window.__areas!.step(0.1) } }); return (await folk()).find((f) => f.who === who) }
  const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 6, y - 3); await page.mouse.move(x, y); await step(0.2); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }
  await step(0.8)
  // Into the hours the gate is open.
  await page.evaluate((i) => (i ? window.__areas!.skip(260) : window.__run!.skip(260)), isle)
  let area = ''
  if (isle) {
    for (const id of await page.evaluate(() => window.__areas!.isle().areas.map((a) => a.id))) { await page.evaluate((a) => window.__areas!.enter(a as never), id); await step(0.4); if (await him()) { area = id; break } }
    if (!area) return void console.log('NOT FOUND on the island')
  }
  const o = isle ? areaSpec(area as HeartId) : { x: 0, z: 0 }
  const see = async (x: number, z: number, near = half): Promise<void> => {
    if (isle) await page.evaluate(([a, b, c]) => window.__areas!.look({ x: a!, z: b!, half: c! } as never), [o.x + x, o.z + z, near])
    // The zoo's own hook counts from the middle of its pens.
    else await page.evaluate(([a, b, c, pen, wide]) => { const { kind } = window.__run!.run().park, cells = [...kind.keys()].filter((q) => kind[q] === pen), mean = (of: (q: number) => number): number => (cells.reduce((s, q) => s + of(q), 0) / Math.max(1, cells.length)) * 24
      window.__run!.look(a! - mean((q) => q % wide!), b! - mean((q) => Math.floor(q / wide!)), c!) }, [x, z, PLAN_LOOK.zoomSteps.reduce((best, s, i, all) => (Math.abs(s - near) < Math.abs(all[best]! - near) ? i : best), 0), KIND.pen, W])
    await step(1.4)
  }
  const at = (await him())!
  console.log(name, `seed ${seed}, ${days} on${area ? `, in ${area}` : ''}; about:`, (await folk()).map((f) => `${f.who}${f.at ? ` at his ${f.at}` : ''}`).join(', '))
  await see(at.x, at.z, 90)
  await shot('0-far')
  await see(at.x, at.z)
  let t = 0
  for (const s of flag('seconds', '2,8,15').split(',').map(Number)) { await step(s - t); t = s; await shot(`1-does-${s}`) }
  const p = (await him())!.on!
  await click(p.x, p.y)
  const words = (): Promise<string> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-folk,[data-win]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ')).join(' || '))
  console.log('his window:', await words())
  await shot('2-window')
  // Where it is wanted most: by a walk far from the gate that most come past.
  const { site, passed, tick } = JSON.parse(await page.evaluate((i) => { const run = i ? null : window.__run!.run(), a = i ? window.__areas!.isle().areas.find((x) => x.id === i)! : null, r = i ? (window.__areas!.run() as unknown as { runs?: unknown }) : null; void r
    return JSON.stringify({ site: run ? run.park : a!.site, passed: run ? [...run.passed] : null, tick: run?.tick ?? 0 }, (_, v) => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v)) }, area), (_, v) => (v?.cells ? Int32Array.from(v.cells) : v)) as { site: FbPark; passed: number[] | null; tick: number }
  void tick
  const home = seenCells(site), far = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(site.kind[c]!) && home[c]! >= 11).sort((a, b) => (passed ? passed[b]! - passed[a]! : 0) || home[a]! - home[b]! || a - b)
  const spots = far.slice(0, 40).flatMap((c) => { const all: { spot: number; turn: 'south' | 'east' | 'north' | 'west'; d: number }[] = []
    for (let j = -2; j < 6; j++) for (let i = -2; i < 6; i++) { const x = xOf(c) * SPOT.aCell + i, y = yOf(c) * SPOT.aCell + j; if (x < 0 || y < 0 || x >= SW || y >= SH) continue
      const spot = y * SW + x, m = middleOf({ kind, spot, turn: 'south' }), turn = towardWalk(site, m) ?? 'south'
      if (refusedAt(site, { kind, spot, turn }) === null && reaches(site, middleOf({ kind, spot, turn })).includes(c)) all.push({ spot, turn, d: Math.hypot(m.x - (xOf(c) + 0.5) * 24, m.z - (yOf(c) + 0.5) * 24) + (turn === 'south' || turn === 'east' ? 0 : 6) }) }
    return all.sort((a, b) => a.d - b.d).slice(0, 1) })
  const press = async (css: string): Promise<boolean> => { const b = await page.evaluate((q) => { const e = document.querySelector<HTMLElement>(q), r = e?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, css); if (!b) return false; await click(b.x, b.y); return true }
  if (!spots.length) return void console.log('NO PLACE for it')
  if (!(await press('.run-folk button.wide,[data-a="folk"]'))) return void console.log('NO BUTTON')
  const to = middleOf({ kind, ...spots[0]! })
  await see((to.x + at.x) / 2, (to.z + at.z) / 2, Math.min(135, Math.max(half, Math.hypot(to.x - at.x, to.z - at.z) * 0.62)))
  const page_ = async (x: number, z: number): Promise<{ x: number; y: number }> => (isle ? page.evaluate(([a, b]) => window.__areas!.pageOf(a!, b!), [o.x + x, o.z + z]) : page.evaluate(([a, b]) => { const v = window.__run!.viewNow(), f = innerHeight / 2 / v.half, dx = a! - v.x, dz = b! - v.z; return { x: innerWidth / 2 + (dx - dz) * Math.SQRT1_2 * f, y: innerHeight / 2 + (dx + dz) * Math.SQRT1_2 * 0.5 * f } }, [x, z]))
  const q = await page_(to.x, to.z)
  await page.mouse.move(q.x - 9, q.y - 4); await page.mouse.move(q.x, q.y); await step(0.3)
  await shot('3-in-hand')
  const cash = (): Promise<number> => page.evaluate((i) => (i ? window.__areas!.isle().cashM : window.__run!.run().park.cashM), isle), had = await cash()
  await click(q.x, q.y)
  console.log(`paid $${((had - (await cash())) * 1000).toFixed(0)}K; still in the hand: ${await page.evaluate(() => document.querySelector('.tile.on,.bar .on.tile')?.textContent ?? 'nothing')}`)
  await step(1); await shot('4-goes')
  for (let i = 0; i < 40 && !(await him())?.at; i++) await step(1)
  console.log('he is at', (await him())?.at)
  await see(to.x, to.z); await shot('5-there')
  const uses = (): Promise<number> => page.evaluate(([i, a, k]) => { const site = i ? window.__areas!.isle().areas.find((x) => x.id === a)!.site : window.__run!.run().park, ids = new Set((site.decor ?? []).filter((p) => p.kind === k).map((p) => p.id))
    const parties = i ? window.__areas!.parties(a as never) : window.__run!.run().parties; return parties.filter((p) => p.doing === 'rest' && p.seat !== null && ids.has(p.seat)).length }, [isle, area, kind] as const)
  let n = 0
  for (; n < 160 && !(await uses()); n++) await page.evaluate((i) => (i ? window.__areas! : window.__run!).skip(6), isle)
  await step(2.4)
  console.log(`somebody else there after ${n * 6} ticks: ${await uses()}`, JSON.stringify(await him()))
  await see(to.x, to.z); await shot('6-others')
  await see(to.x, to.z, 90); await shot('7-far')
})
