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
import { clear } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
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
// Whether one of the night's own that hunt stands in sight of it as he comes on to the road, wherever along it a thing was left.
for (const a of roads) {
  const seen = a.level.finds!.map((x) => { const at = { x: x.at.x + Math.sin(x.facing), z: x.at.z + Math.cos(x.facing) }, l = { ...a.level, finds: [{ ...x, kind: 'telescope' as const }] }; return looksIn(l, { ...a.breach, opening: null, player: { ...a.breach.player, at, underground: null } }).scope?.hunter !== undefined })
  console.log(`the road from ${a.journey!.leg.kind === 'road' ? a.journey!.leg.road.from : ''}: of ${seen.length} things left by it ${seen.filter(Boolean).length} have one that hunts in sight; telescope: ${has(a)}`)
}
const night = (own.length ? own : roads)[Number(flag('road') ?? 0)]!, i = has(night) ? night.level.finds!.findIndex((f) => f.kind === 'telescope') : night.level.finds!.findIndex((f) => f.kind !== 'brood'), f = night.level.finds![i]!
const level = { ...night.level, finds: night.level.finds!.map((x, k) => (k === i ? { ...f, kind: 'telescope' as const } : x)) }, b = night.breach, you = { x: f.at.x + 1.25 * Math.sin(f.facing), z: f.at.z + 1.25 * Math.cos(f.facing) }
const tick = (40 * TICK_HZ) as Tick
/** He before it; `hunter`: one that hunts in the first place that lies open to it; everything else that hunts is dead and out of the picture. */
function stage(what: string): BreachAct {
  const eye = { x: f.at.x, y: groundAt(level, f.at) + SCOPE.high, z: f.at.z }, id = b.actors.find((a) => a.kind === 'velociraptor')?.id
  const spots = Array.from({ length: 1800 }, (_, k) => { const a = (k % 180) * 0.035, d = 34 + Math.floor(k / 180) * 6; return { x: eye.x + d * Math.sin(a), z: eye.z + d * Math.cos(a) } }).filter((p) => clear(level, eye, { ...p, y: groundAt(level, p) + SCOPE.hunter.over }))
  // Of those the highest over the telescope: on a ridge.
  const at = spots.sort((p, q) => groundAt(level, q) - groundAt(level, p))[0]
  const actors = b.actors.map((a) => (what === 'hunter' && a.id === id && at ? { ...a, mode: 'rest' as const, timer: 99, at, facing: Math.atan2(eye.x - at.x, eye.z - at.z) + 1.7 } : { ...a, mode: 'dead' as const, at: { x: -900, z: -900 } }))
  if (what === 'hunter') console.log('it stands', at, at && groundAt(level, at) - groundAt(level, f.at))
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
    }
    console.log('shot', name)
  }
  const stood = stage('fire')
  console.log('in his reach:', scopeAt(stood.level, stood.breach))
  await show('before', stood, [0.7])
  for (const what of only) { const act = stage(what), at = { ...act, breach: looksIn(act.level, act.breach) }; console.log(what, scopeOf(at.level, at.breach)); await show(what, at, what === 'hunter' ? [0.2, 1.6, 2.6, 4] : [0.2, 1.5, 4]) }
})
