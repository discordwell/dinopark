/**
 * The telescope by a road (R439, 651) with his eye at it, on the built page, in the night of an island as the page keeps it:
 *   SAVE=island.txt node tools/look/scope.ts OUT [--only=fire,hunter,moon,cloud] [--road=1]
 * He before the first telescope of that night's roads (or, where none has one, before the first thing left by the first road, which is a telescope then), `--road`: of so many roads on; and what is in it: the fire over an area, one
 * that hunts fifty metres off, the moon as she is out, the cloud. Of each a picture as his eye finds it and some seconds on, and one as he stood before. SAVE as tools/look/children.ts has it. `DRIVE_NO_BUILD=1` where dist/ is built.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { looksIn, scopeAt } from '../../src/core/breach/scope.ts'
import { SCOPE } from '../../src/core/data/scope.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
import { stepNight } from '../../src/core/testing/oneNight.ts'
import { scopeOf } from '../../src/core/view/scopeView.ts'
import { driveBuild, root } from '../drive.ts'
import { firstLeg, keptIsle } from '../play/whose.ts'

const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/scope', flag = (n: string): string | undefined => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const kept = keptIsle(process.env.SAVE!), only = flag('only')?.split(',') ?? ['fire', 'hunter', 'moon', 'cloud']
if (typeof kept === 'string') throw new Error(kept)
mkdirSync(out, { recursive: true })
mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })

const roads: BreachAct[] = []
for (let act = firstLeg(kept), n = 0; act && n < 9; n++) { const { leg } = act.journey!; if (leg.kind === 'road') roads.push(act); if (leg.kind === 'road' && leg.road.to.includes('town')) break; act = onToLeg(kept, act, 1) }
const has = (a: BreachAct): boolean => a.level.finds?.some((f) => f.kind === 'telescope') === true, own = roads.filter(has)
console.log(`${roads.length} roads, a telescope on ${own.length} of them`)
const night = (own.length ? own : roads)[Number(flag('road') ?? 0)]!, i = has(night) ? night.level.finds!.findIndex((f) => f.kind === 'telescope') : night.level.finds!.findIndex((f) => f.kind !== 'brood'), f = night.level.finds![i]!
const level = { ...night.level, finds: night.level.finds!.map((x, k) => (k === i ? { ...f, kind: 'telescope' as const } : x)) }, b = night.breach, you = { x: f.at.x + 1.25 * Math.sin(f.facing), z: f.at.z + 1.25 * Math.cos(f.facing) }
const tick = (40 * TICK_HZ) as Tick
/** He before it. `hunter`: he has waited there till one of the night's own stood in sight of it, as the rules have it; else everything that hunts is dead and out of the picture. */
function stage(what: string): BreachAct {
  if (what === 'hunter') {
    let act = stage('waits')
    for (let t = 0; t < 180 * TICK_HZ; t++) {
      const next = stepNight(act).act
      act = next
      const h = t % 5 ? undefined : looksIn(act.level, act.breach).scope?.hunter
      if (h) { console.log(`after ${(t / TICK_HZ).toFixed(0)} seconds one stands ${Math.hypot(h.at.x - f.at.x, h.at.z - f.at.z).toFixed(0)} m off, ${(groundAt(level, h.at) - groundAt(level, f.at)).toFixed(1)} m over it`); return act }
    }
    console.log('none came in sight in three minutes')
    return act
  }
  const actors = what === 'waits' ? b.actors : b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -900, z: -900 } }))
  const breach = { ...b, tick, opening: null, doorSince: null, armed: true, rounds: 6, phase: 'crossing', trail: [], actors, ...(what === 'moon' ? { moon: { from: tick - 10 * TICK_HZ, at: you, yaw: 0.7 } } : {}),
    player: { ...b.player, at: you, feet: groundAt(level, you), yaw: Math.atan2(you.x - f.at.x, you.z - f.at.z), pitch: -0.1, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0 }, hands: { ...b.hands!, raised: 0, lamp: { on: true, at: tick, told: true } } } as unknown as BreachState
  const quiet = what === 'cloud' && level.road ? { ...level, road: { ...level.road, spec: { ...level.road.spec, bad: level.road.spec.bad.map(() => 0) } } } : level
  return { ...night, level: quiet, journey: { ...night.journey!, before: 0 as never }, breach }
}

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 400)) })
  await page.setViewportSize({ width: 800, height: 500 })
  const show = async (name: string, state: BreachAct, at: readonly number[]): Promise<void> => {
    writeFileSync(join(root, 'dist', 'look-states', 'scope.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/scope.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    let now = 0
    for (const t of at) {
      await page.evaluate((n) => { for (let k = 0; k < n; k++) window.__dino!.step(1 / 60) }, Math.round((t - now) * 60))
      now = t
      await page.screenshot({ path: join(out, `${name}-${t}.jpg`), type: 'jpeg', quality: 88 })
      if (name === 'hunter') console.log(t, await page.evaluate(() => { const g = window.__dino!.state().game; if (g.act !== 'breach') return g.act; const { scope, actors, prowl } = g.breach, a = scope?.hunter && actors[scope.hunter.actor]; return JSON.stringify([scope, a && [a.id, a.mode, a.at, prowl?.find((m) => m.pack === a.pack)?.knows]]) }), await page.evaluate(() => (window as unknown as { __fpDrawn(like: string): string[] }).__fpDrawn('velociraptor').slice(0, 3).join('; ')))
    }
    console.log('shot', name, '| at its middle:', await page.evaluate(() => { const w = window as unknown as { __fpAt(u: number, v: number): string[]; __fpDrawn(like: string): string[] }; return `${w.__fpAt(0.5, 0.5).slice(0, 3).join('; ')} | ${w.__fpDrawn('velociraptor').join('; ')}` }))
  }
  const stood = stage('fire')
  console.log('in his reach:', scopeAt(stood.level, stood.breach))
  await show('before', stood, [0.7])
  for (const what of only) { const act = stage(what), at = { ...act, breach: looksIn(act.level, act.breach) }; console.log(what, scopeOf(at.level, at.breach)); await show(what, at, what === 'hunter' ? [0.2, 1.6, 2.6, 4] : [0.2, 1.5, 4]) }
})
