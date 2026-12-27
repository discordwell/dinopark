/**
 * What he set for children to play on (R439), on the built page, on an island as the page keeps it:
 *   SAVE=island.txt node tools/look/children.ts OUT [--area=stables] [--half=60,24] [--frames=6] [--no-day] [--no-night]
 * A swing, a see-saw, a sandpit, a bench and a lamp are laid by water in the busiest place there is for them on the night's own way. By day, once children are there: a picture for each `half`, metres from the
 * middle of the view to its top, and from the nearest so many frames of a second and a half; and what the piece's own card says. By night the same swing as he comes to it, three pictures some seconds apart.
 * SAVE: the browser's items as JSON, between SAVE and END or bare, standing on the island. `DRIVE_NO_BUILD=1` where dist/ is built.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { areaAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { INK_COMES, PLAY, type SceneryKind } from '../../src/core/data/scenery.ts'
import { N, isPath, xOf, yOf } from '../../src/core/frontback/park.ts'
import { SH, SW, middleOf, refusedAt, spotAt } from '../../src/core/frontback/pieces.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
import { openTo } from '../../src/core/running/stroll.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild, root } from '../drive.ts'
import { firstLeg, keptIsle } from '../play/whose.ts'

declare global { interface Window { __areas?: AreasHooks } }
const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/children', save = process.env.SAVE!
const flag = (name: string): string | undefined => { const a = args.find((x) => x === `--${name}` || x.startsWith(`--${name}=`)); return a === undefined ? undefined : a.includes('=') ? a.slice(a.indexOf('=') + 1) : '' }
const kept = keptIsle(save), halves = (flag('half') ?? '60,24').split(',').map(Number), frames = Number(flag('frames') ?? 6)
if (typeof kept === 'string') throw new Error(kept)
mkdirSync(out, { recursive: true })
mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })

const M = 24, far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), mid = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
interface Laid { readonly area: HeartId; readonly acts: readonly AreaAct[]; readonly at: { readonly x: number; readonly z: number } }
/** The five laid by water, where most people come by. `passed`: how many went over each square of it yesterday. */
function layIn(isle: Isle, area: Area, passed: readonly number[]): (Laid & { readonly score: number }) | null {
  const site = lent(area, isle.day, isle.cashM), water = Array.from({ length: N }, (_, c) => c).filter((c) => site.terrain[c] === 'water').map(mid), paths = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(site.kind[c]!))
  let best: { spot: number; score: number } | null = null
  for (let s = 0; s < SW * SH; s++) {
    if (refusedAt(site, { kind: 'swing', spot: s, turn: 'south' })) continue
    const at = middleOf({ kind: 'swing', spot: s, turn: 'south' }), wet = Math.min(...water.map((w) => far(w, at)))
    if (wet > 30) continue
    const by = paths.filter((c) => far(mid(c), at) <= PLAY.reachM && openTo(site, mid(c), at)), most = Math.max(0, ...by.map((c) => passed[c] ?? 0))
    const score = most - wet
    if (most > 0 && (!best || score > best.score)) best = { spot: s, score }
  }
  if (!best) return null
  const at = middleOf({ kind: 'swing', spot: best.spot, turn: 'south' }), acts: AreaAct[] = []
  let now = isle
  const kinds: SceneryKind[] = ['swing', 'seesaw', 'sandpit', 'bench', 'lamp']
  for (const kind of kinds) {
    const here = lent(now.areas.find((a) => a.id === area.id)!, now.day, now.cashM), spots = Array.from({ length: SW * SH }, (_, s) => s).filter((s) => far(middleOf({ kind, spot: s, turn: 'south' }), at) < 26).sort((a, b) => far(middleOf({ kind, spot: a, turn: 'south' }), at) - far(middleOf({ kind, spot: b, turn: 'south' }), at) || a - b)
    for (const spot of [spotAt(best.spot % SW, Math.floor(best.spot / SW)), ...spots]) {
      if (refusedAt(here, { kind, spot, turn: 'south' })) continue
      const act: AreaAct = { do: 'site', area: area.id, action: { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: INK_COMES[kind] ?? 0 }] } }, done = areaAct(now, act)
      if (!done.ok) continue
      now = done.isle
      acts.push(act)
      break
    }
  }
  return { area: area.id, acts, at, score: best.score }
}

/** He so far from it with his lamp on it; everything that hunts is dead and out of the picture. */
function stage(act: BreachAct, at: { x: number; z: number }, side: number, off: number): BreachAct {
  const { level, breach: b } = act, you = { x: at.x + Math.sin(side) * off, z: at.z + Math.cos(side) * off }
  const breach = { ...b, opening: null, doorSince: null, armed: true, rounds: 6, phase: 'crossing', trail: [], actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -900, z: -900 } })),
    player: { ...b.player, at: you, feet: groundAt(level, you), yaw: yawOf(you, at), pitch: 0, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0 }, hands: { ...b.hands!, raised: 0, lamp: { on: true, at: b.tick, told: true } } }
  return { ...act, journey: { ...act.journey!, before: 0 as never }, breach: breach as unknown as BreachState }
}
const legsOf = (isle: Isle): BreachAct[] => { const all: BreachAct[] = []; for (let act = firstLeg(isle), n = 0; act && n < 9; n++) { all.push(act); const { leg } = act.journey!; if (leg.kind === 'road' && leg.road.to.includes('town')) break; act = onToLeg(isle, act, 1) } return all }
const onWay = legsOf(kept).flatMap((a) => (a.journey!.leg.kind === 'area' ? [a.journey!.leg.area] : []))
console.log(`its night goes by ${onWay.join(', ')}`)

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  await page.setViewportSize({ width: 1280, height: 800 })
  const items = JSON.parse(readFileSync(save, 'utf8').replace(/^[^{]*/, '').replace(/[^}]*$/, '')) as Record<string, string>
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  const go = page.locator('.plate button.go')
  await go.waitFor()
  await go.evaluate((e) => (e as HTMLButtonElement).click())
  await page.waitForFunction(() => window.__areas !== undefined)
  const step = (s: number, by = 0.05): Promise<void> => page.evaluate(([n, d]) => { for (let left = n!; left > 0.001; left -= d!) window.__areas!.step(d!) }, [s, by])
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 }); console.log('shot', name) }
  const goTo = (d: number, h: number): Promise<void> => page.evaluate(([d, h]) => { const a = window.__areas!, day = 1080, t = a.run().tick; a.skip(Math.max(0, d! * day + Math.round((h! - 7) * 70) - (t % day))) }, [d, h])
  await goTo(0, 19)
  const passed = await page.evaluate(() => Object.fromEntries([...window.__areas!.run().walks].map(([id, w]) => [id, [...w.run.passed]])))
  const areas = kept.areas.filter((a) => (flag('area') ?? onWay.join()).split(',').includes(a.id)), found = areas.flatMap((a) => layIn(kept, a, passed[a.id] ?? []) ?? []).sort((a, b) => b.score - a.score)
  console.log(found.map((f) => `${f.area}: ${f.score.toFixed(0)}`).join('; ') || 'nowhere by water')
  const place = found[0]
  if (!place) return
  console.log(`laid in ${place.area} at ${place.at.x},${place.at.z}: ${place.acts.map((a) => (a.do === 'site' && a.action.type === 'decor' ? a.action.put[0]!.kind : '')).join(', ')}`)
  if (flag('no-day') === undefined) {
    for (const a of place.acts) console.log('set', await page.evaluate((x) => window.__areas!.act(x), a))
    await goTo(1, 11)
    await page.evaluate((id) => window.__areas!.enter(id), place.area)
    const spec = areaSpec(place.area), look = async (half: number): Promise<void> => { await page.evaluate((v) => window.__areas!.look(v), { x: spec.x + place.at.x + 3, z: spec.z + place.at.z + 2, half }) }
    const playing = (): Promise<{ on: number; waits: number }> => page.evaluate((id) => { const { run } = window.__areas!.run().walks.get(id)!, all = run.parties.filter((p) => p.play); return { on: all.filter((p) => run.tick >= p.play!.from && run.tick < p.play!.to).reduce((n, p) => n + p.play!.places.length, 0), waits: all.filter((p) => run.tick < p.play!.from).length } }, place.area)
    await look(halves[0]!)
    await step(1)
    let most = await playing()
    // The night of this island comes that evening: what there is by three in the afternoon will do.
    for (let i = 0; i < 90 && most.on < (i < 60 ? 4 : 2); i++) { await step(0.3); most = await playing() }
    console.log('children on them', most.on, 'families waiting', most.waits)
    for (const half of halves) { await look(half); await step(0.4); await shot(`day-${half}`) }
    for (let i = 0; i < frames; i++) { await step(0.3); await shot(`day-near-${i}`) }
    const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 6, y - 3); await page.mouse.move(x, y); await step(0.25); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.35) }
    const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ')).join(' | ').slice(0, 700), q)
    const on = await page.evaluate((p) => window.__areas!.pageOf(p.x, p.z), { x: spec.x + place.at.x, z: spec.z + place.at.z })
    await click(on.x, on.y - 20)
    await shot('day-card')
    console.log('its card:', await words('.run-piece'))
    await page.keyboard.press('Escape'); await step(0.3)
    // Out of the shelf into the hand, over the ground beside it.
    for (const name of ['Garden', 'Swing']) { const b = page.getByRole('button', { name, exact: name === 'Garden' }).first(), box = await b.boundingBox(); if (box) await click(box.x + box.width / 2, box.y + box.height / 2); else console.log('no button', name) }
    await page.mouse.move(on.x + 150, on.y + 90); await page.mouse.move(on.x + 160, on.y + 60); await step(0.4)
    await shot('day-hand')
    console.log('on the shelf:', await words('.palette'), '| by the hand:', await words('.hand, .run-hand, .tip'))
    await page.keyboard.press('Escape')
  }
  if (flag('no-night') !== undefined) return
  const isle = place.acts.reduce((i, a) => { const o = areaAct(i, a); return o.ok ? o.isle : i }, kept), night = legsOf(isle).find((a) => a.journey!.leg.kind === 'area' && a.journey!.leg.area === place.area)
  const his = night?.level.own?.pieces.find((p) => p.kind === 'swing' && Math.abs(p.x - place.at.x) < 1 && Math.abs(p.z - place.at.z) < 1) ?? night?.level.own?.pieces.find((p) => p.kind === 'swing')
  if (!night || !his) { console.log('no swing of his in that night'); return }
  console.log(`by night at ${his.x},${his.z}${his.broken ? ', in a heap' : ''}`)
  await page.setViewportSize({ width: 800, height: 500 })
  for (const [name, side, off] of [['a', 0.5, 6.5], ['b', -0.9, 9]] as const) {
    writeFileSync(join(root, 'dist', 'look-states', 'children.json'), JSON.stringify(stage(night, his, side, off)))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/children.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    for (let i = 0; i < 4; i++) {
      await page.evaluate((n) => { for (let k = 0; k < n; k++) window.__dino!.step(1 / 60) }, i === 0 ? 40 : 95)
      await page.screenshot({ path: join(out, `night-${name}-${i}.jpg`), type: 'jpeg', quality: 86 })
    }
    console.log('shot', name, 'by night')
  }
})
