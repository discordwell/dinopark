/**
 * One of the ten with something of his own to do (13 "People", R443), on the built page, played with the mouse as somebody plays it: he is found, pressed, his window, the thing out of its button in the hand, set down, he at it, and somebody
 * else there:
 *   node tools/look/folk.ts OUT --on=zoo|isle --who=gazer [--look=b] [--size=1280x800] [--half=27] [--seconds=2,7,14] [--seed=5 --days=9]
 * `--seconds`: of what he does before anything is built, a picture at each. Says in words what stood there. `DRIVE_NO_BUILD=1` where dist/ is built. On a rented machine.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { FOLK_WANTS, type Folk } from '../../src/core/data/folk.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { PLAN_LOOK } from '../../src/core/data/planLook.ts'
import { SPOT } from '../../src/core/data/scenery.ts'
import { KIND, N, W, isPath, penEnds, xOf, yOf, type FbPark, type Turn } from '../../src/core/frontback/park.ts'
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
const isle = flag('on', 'zoo') === 'isle', who = flag('who', 'gazer') as Folk, kind = FOLK_WANTS[who], half = Number(flag('half', '27')), [w, h] = flag('size', '1280x800').split('x').map(Number) as [number, number]
const M = SPOT.metres * SPOT.aCell
mkdirSync(out, { recursive: true })
/** Parks, and mornings on which he is about in each. */
const mornings: readonly (readonly [number, number])[] = flag('seed', '') ? [[Number(flag('seed', '')), Number(flag('days', '9'))]]
  : Array.from({ length: 8 }, (_, d) => d + (isle ? 9 : 8)).flatMap((d) => [3, 4, 5, 6, 7, 8].map((s) => [s, d] as const)).filter(([s, d]) => [d, d + 1].every((t) => folkTurns(s, t).some((f) => f.who === who)))

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  await page.setViewportSize({ width: w, height: h })
  const look = flag('look', '') ? `&look=${flag('look', '')}` : '', name = `${isle ? 'isle' : 'zoo'}-${who}${flag('look', '')}`
  const step = (s: number, by = 0.05): Promise<void> => page.evaluate(([n, d, i]) => { for (let left = n as number; left > 0.001; left -= d as number) (i ? window.__areas! : window.__run!).step(Math.min(d as number, left)) }, [s, by, isle] as const)
  const shot = async (what: string): Promise<void> => { await page.waitForTimeout(500); await page.screenshot({ path: join(out, `${name}-${what}.jpg`), type: 'jpeg', quality: 84 }); console.log('shot', what) }
  type There = { readonly who: string; readonly x: number; readonly z: number; readonly at: string | null; readonly on: { x: number; y: number } | null }
  const folk = (): Promise<There[]> => page.evaluate((i) => (i ? [...window.__areas!.folk()] : [...window.__run!.folkAt()]), isle)
  const him = async (): Promise<There | undefined> => (await folk()).find((f) => f.who === who)
  const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 6, y - 3); await page.mouse.move(x, y); await step(0.2); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }

  let area = '', at: There | undefined
  for (const [seed, days] of mornings.slice(0, 5)) {
    await page.goto('about:blank')
    await page.goto(url(`index.html?${isle ? 'areas=1' : 'day=run&played=careful&escape=none'}&seed=${seed}&days=${days}&headless=1${look}`))
    await page.waitForFunction((i) => (i ? window.__areas : window.__run) !== undefined, isle)
    // A quiet island: the scripted player's animals get out every few minutes, and everybody runs from them.
    if (isle) await page.evaluate(() => { const r = window.__areas!.run() as unknown as { tick: number; isle: { outs: number } }; r.isle = { ...r.isle, outs: Math.max(1, r.isle.outs), lastOver: r.tick + 200_000 } as never })
    await step(0.6)
    // Into the hours the gate is open.
    await page.evaluate((i) => (i ? window.__areas! : window.__run!).skip(200), isle)
    await step(0.3)
    // They all run from whatever is out: it is brought home first.
    const loose = (): Promise<boolean> => page.evaluate((i) => (i ? window.__areas!.run() : window.__run!.run()).escape !== null, isle)
    for (let i = 0; i < 3 && isle && (await loose()); i++) { console.log('something was out: brought home'); await page.evaluate(() => window.__areas!.answer()); await step(1, 0.1) }
    if (isle) for (const id of await page.evaluate(() => window.__areas!.isle().areas.map((a) => a.id))) { await page.evaluate((a) => window.__areas!.enter(a as never), id); await step(0.4); if (await him()) { area = id; break } }
    at = await him()
    console.log(name, `seed ${seed}, ${days} on${area ? `, in ${area}` : ''}; about:`, (await folk()).map((f) => `${f.who}${f.at ? ` at his ${f.at}` : ''}`).join(', '), at ? '' : `NOT HE${(await loose()) ? ', something is out' : ''}`)
    if (at) break
  }
  if (!at) return
  let o: { readonly x: number; readonly z: number } = isle ? areaSpec(area as HeartId) : { x: 0, z: 0 }
  const near = (m: number): number => PLAN_LOOK.zoomSteps.reduce((best, s, i, all) => (Math.abs(s - m) < Math.abs(all[best]! - m) ? i : best), 0)
  const see = async (x: number, z: number, m = half): Promise<void> => {
    if (isle) await page.evaluate(([a, b, c]) => window.__areas!.look({ x: a!, z: b!, half: c! } as never), [o.x + x, o.z + z, m])
    // The zoo's own hook counts from the middle of its pens.
    else await page.evaluate(([a, b, c, pen, wide]) => {
      const { kind } = window.__run!.run().park, cells = [...kind.keys()].filter((q) => kind[q] === pen), mean = (of: (q: number) => number): number => (cells.reduce((s, q) => s + of(q), 0) / Math.max(1, cells.length)) * 24
      window.__run!.look(a! - mean((q) => q % wide!), b! - mean((q) => Math.floor(q / wide!)), c!)
    }, [x, z, near(m), KIND.pen, W])
    await step(1.6, 0.1)
  }
  /** Where a place of the ground is on the page: in the zoo by the squares about it. */
  const onPage = (x: number, z: number): Promise<{ x: number; y: number }> => (isle ? page.evaluate(([a, b]) => window.__areas!.pageOf(a!, b!), [o.x + x, o.z + z]) : page.evaluate(([a, b, m, wide]) => {
    const c = Math.floor(b! / m!) * wide! + Math.floor(a! / m!), p = window.__run!.screenAt(c)!, e = window.__run!.screenAt(c + 1)!, s = window.__run!.screenAt(c + wide!)!, u = (a! / m!) % 1 - 0.5, v = (b! / m!) % 1 - 0.5
    return { x: p.x + (e.x - p.x) * u + (s.x - p.x) * v, y: p.y + (e.y - p.y) * u + (s.y - p.y) * v }
  }, [x, z, M, W]))

  await see(at.x, at.z, 90)
  await shot('0-far')
  await see(at.x, at.z)
  let t = 0
  for (const s of flag('seconds', '2,8,15').split(',').map(Number)) { await step(s - t); t = s; await shot(`1-does-${s}`) }
  const p = (await him())?.on
  if (!p) return void console.log('HE IS NOT ON THE PAGE', JSON.stringify(await folk()))
  await click(p.x, p.y)
  await step(1.3)
  console.log('his window:', await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-win]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ')).join(' || ')))
  await shot('2-window')

  // Where it is wanted most: by a walk that most come past, on the island in the area with the most of them on their feet. The button first: with it the thing is in his hand.
  const b = await page.evaluate((q) => { const r = document.querySelector<HTMLElement>(q)?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, '.run-folk button.wide,[data-a="folk"]')
  if (!b) return void console.log('NO BUTTON')
  await click(b.x, b.y)
  await shot('3-tray')
  if (isle) {
    area = await page.evaluate(() => { const n = new Map<string, number>(); for (let i = 0; i < 20; i++) { window.__areas!.skip(4); for (const a of window.__areas!.isle().areas) n.set(a.id, (n.get(a.id) ?? 0) + window.__areas!.parties(a.id).filter((q) => q.doing === 'walk').length) } return [...n].sort((x, y) => y[1] - x[1])[0]![0] })
    await page.evaluate((a) => window.__areas!.enter(a as never), area)
    o = areaSpec(area as HeartId)
    await step(0.4)
  }
  const { site, passed } = JSON.parse(await page.evaluate((i) => {
    const run = window.__run?.run()
    return JSON.stringify(run ? { site: run.park, passed: [...run.passed] } : { site: window.__areas!.isle().areas.find((x) => x.id === i)!.site, passed: null }, (_, v) => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v))
  }, area), (_, v) => (v?.cells ? Int32Array.from(v.cells) : v)) as { site: FbPark; passed: number[] | null }
  // On the island: by which stretches they come in a while.
  const by = passed ?? await page.evaluate(([a, n]) => { const on = Array<number>(n).fill(0); for (let i = 0; i < 50; i++) { window.__areas!.skip(4); for (const q of window.__areas!.parties(a as never)) if (q.doing === 'walk') on[q.at]!++ } return on }, [area, N] as const)
  const home = seenCells(site), far = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(site.kind[c]!) && home[c]! >= (passed ? 11 : 3)).sort((a, b) => by[b]! - by[a]! || home[a]! - home[b]! || a - b)
  // Not behind a platform.
  const decks = new Set(site.pens.flatMap((p) => { const f = penEnds(p).front; return [f, f - 1, f + 1, f - W, f + W, f - W - 1] }))
  const spots = far.filter((c) => !decks.has(c)).slice(0, 40).flatMap((c) => {
    const all: { spot: number; turn: Turn; d: number }[] = []
    for (let j = -2; j < 6; j++) for (let i = -2; i < 6; i++) {
      const x = xOf(c) * SPOT.aCell + i, y = yOf(c) * SPOT.aCell + j
      if (x < 0 || y < 0 || x >= SW || y >= SH) continue
      const spot = y * SW + x, m = middleOf({ kind, spot, turn: 'south' }), turn = towardWalk(site, m) ?? 'south'
      if (refusedAt(site, { kind, spot, turn }) === null && reaches(site, middleOf({ kind, spot, turn })).includes(c)) all.push({ spot, turn, d: Math.hypot(m.x - (xOf(c) + 0.5) * M, m.z - (yOf(c) + 0.5) * M) + (turn === 'south' || turn === 'east' ? 0 : 6) })
    }
    return all.sort((a, b) => a.d - b.d).slice(0, 1)
  })
  if (!spots.length) return void console.log('NO PLACE for it')
  const to = middleOf({ kind, ...spots[0]! })
  await see(to.x, to.z, 40)
  const q = await onPage(to.x, to.z)
  await page.mouse.move(q.x - 9, q.y - 4); await page.mouse.move(q.x, q.y); await step(0.3)
  await shot('4-in-hand')
  await click(q.x, q.y)
  const pieces = (): Promise<number[]> => page.evaluate(([i, a, k]) => ((i ? window.__areas!.isle().areas.find((x) => x.id === a)!.site : window.__run!.run().park).decor ?? []).filter((d) => d.kind === k).map((d) => d.id), [isle, area, kind] as const)
  console.log(`stand: ${(await pieces()).length}`)
  for (let i = 0; i < 60 && !(await him())?.at; i++) await step(1, 0.1)
  console.log('he is at', (await him())?.at)
  await see(to.x, to.z); await step(1.5); await shot('5-there')
  const uses = async (): Promise<number> => { const ids = await pieces(); return page.evaluate(([i, a, all]) => (i ? window.__areas!.parties(a as never) : window.__run!.run().parties).filter((x) => x.doing === 'rest' && x.seat !== null && (all as number[]).includes(x.seat)).length, [isle, area, ids] as const) }
  let n = 0
  for (; n < 200 && !(await uses()); n++) await page.evaluate((i) => (i ? window.__areas! : window.__run!).skip(5), isle)
  await step(1.2)
  console.log(`somebody else there after ${n * 5} ticks: ${await uses()}`, JSON.stringify(await him()))
  await shot('6-others')
  await see(to.x, to.z, 60); await shot('7-far')
})
