/**
 * One of his that hunts, by night beside itself by day (R427), from a game as the page keeps it: the night laid anew on its island, he with his lamp before the pair it leads, and the same animal's card by day.
 *   OUT=shots SAVE=island.txt node tools/look/whose-night.ts Basil Nettle ...     SAVE: the browser's items as JSON, between SAVE and END or bare, standing on the island
 *   and the first pair of a range that is met: `range`. On a machine with a build, never beside another one; `DRIVE_NO_BUILD=1` where dist/ is built.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { whoIs } from '../../src/core/breach/animals/spawn.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { distance, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { lineReach } from '../../src/core/ground/sight.ts'
import { openNear } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild, root } from '../drive.ts'
import { firstLeg, keptIsle } from '../play/whose.ts'

declare global { interface Window { __areas?: AreasHooks } }
const out = process.env.OUT ?? 'shots', names = process.argv.slice(2), save = process.env.SAVE!, isle = keptIsle(save)
if (typeof isle === 'string') throw new Error(isle)
mkdirSync(out, { recursive: true })
mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })

/** He in the open before the pair one of them leads, six metres off, his lamp on it; everything else is dead and out of the picture. */
function stage(act: BreachAct, lead: Actor): BreachAct {
  const { level, breach: b } = act, spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), lamps = level.land!.lamps.filter((l) => l.on)
  for (const lamp of [...lamps].sort((p, q) => distance(p.at, lead.at) - distance(q.at, lead.at))) for (let k = 0; k < 24; k++) {
    const yaw = (k * Math.PI) / 12, ahead = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, side = { x: Math.cos(yaw), z: -Math.sin(yaw) }
    const you = { x: lamp.at.x - ahead.x * 7.5, z: lamp.at.z - ahead.z * 7.5 }, on = (far: number, off: number): Vec2 => ({ x: you.x + ahead.x * far + side.x * off, z: you.z + ahead.z * far + side.z * off })
    const it = on(6, -0.7), other = on(8, 1.9), eye = { ...you, y: groundAt(level, you) + 1.6 }
    if (openNear(level, 'person', spot(you), 0.6) === null || [it, other].some((p) => openNear(level, 'big', spot(p), 0.6) === null || Math.abs(groundAt(level, p) - groundAt(level, you)) > 0.3)) continue
    if ([it, other].some((p) => { const d = distance(p, you); return lineReach(level, eye, { x: (p.x - you.x) / d, z: (p.z - you.z) / d }, -0.1, d + 0.5) < d })) continue
    const stands = (a: Actor, at: Vec2, turn: number): Actor => ({ ...a, at, feet: groundAt(level, at), facing: Math.atan2(side.x, side.z) + turn, mode: 'prowl', prowl: { does: 'stands', since: b.tick, until: (b.tick as number) + 9000 } }) as unknown as Actor
    const actors = b.actors.map((a) => (a.id === lead.id ? stands(a, it, 0.5) : a.pack !== null && a.pack === lead.pack ? stands(a, other, 0.2) : { ...a, mode: 'dead' as const }))
    const breach = { ...b, opening: null, doorSince: null, armed: true, rounds: 6, phase: 'crossing', trail: [], actors, prowl: b.prowl!.map((m) => ({ ...m, knows: 'unaware' })),
      player: { ...b.player, at: you, feet: groundAt(level, you), yaw: yawOf(you, it), pitch: -0.05, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0 }, hands: { ...b.hands!, raised: 0, lamp: { on: true, at: b.tick, told: true } } }
    // A leg begins in the dark (journey/clock.ts): this one is under way.
    return { ...act, journey: { ...act.journey!, before: 0 as never }, breach: breach as unknown as BreachState }
  }
  throw new Error('no open ground by a lamp')
}

const nights = new Map<string, BreachAct>()
for (let act = firstLeg(isle)!, n = 0; ; n++) {
  for (const name of names) {
    if (nights.has(name)) continue
    const lead = act.breach.actors.find((a) => { const w = whoIs(act.level, a); return name === 'range' ? w != null && w.name === undefined : w?.name === name })
    if (lead === undefined) continue
    nights.set(name, stage(act, lead))
    const { leg } = act.journey!, pair = act.level.packs.find((p) => p.id === lead.pack)!
    console.log(`${name}: ${leg.kind === 'area' ? leg.area : 'on a road'}, a ${pair.species}, with ${pair.who!.map((w) => (w === null ? 'nobody he knows' : w.name ?? `one of the ${w.area} range`)).join(' and ')}`)
  }
  if (nights.size === names.length || n >= 6) break
  act = onToLeg(isle, act, 1)
}

await driveBuild(3700, async (page, url) => {
  page.setDefaultTimeout(600_000)
  await page.setViewportSize({ width: 800, height: 500 })
  for (const [name, state] of nights) {
    writeFileSync(join(root, 'dist', 'look-states', 'whose.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/whose.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__dino!.step(1 / 60) })
    await page.screenshot({ path: join(out, `${name}-night.jpg`), type: 'jpeg', quality: 86 })
    console.log('shot', name, 'by night')
  }
  const items = JSON.parse(readFileSync(save, 'utf8').replace(/^[^{]*/, '').replace(/[^}]*$/, '')) as Record<string, string>
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  const go = page.locator('.plate button.go')
  await go.waitFor()
  await go.evaluate((e) => (e as HTMLButtonElement).click())
  await page.waitForFunction(() => window.__areas !== undefined)
  const step = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001; left -= 0.05) window.__areas!.step(0.05) }, s)
  await step(2)
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const name of nights.keys()) {
    const home = isle.areas.find((a) => a.site.pens.some((p) => p.name === name))?.id
    if (home === undefined) continue
    await page.evaluate((id) => window.__areas!.enter(id as never), home); await step(2)
    for (const [q, has] of [['.ar .crates .tile', name], ['.run-animal .glass', '']] as const) {
      const p = await page.evaluate(([s, h]) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0 && (x.textContent ?? '').includes(h)); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }, [q, has] as const)
      if (!p) { console.log('NOTHING TO PRESS', q, has); break }
      await page.mouse.move(p.x - 9, p.y - 4); await page.mouse.move(p.x, p.y); await step(0.15); await page.mouse.down(); await page.mouse.up(); await step(3)
    }
    await page.screenshot({ path: join(out, `${name}-day.jpg`), type: 'jpeg', quality: 86 })
    console.log('shot', name, 'by day')
    await page.keyboard.press('Escape'); await step(1.5)
  }
})
