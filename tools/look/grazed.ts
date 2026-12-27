// Usage: node tools/look/grazed.ts <out dir> [--scenes tail,foot,trunk,lies,drops] [--at 0,0.07,0.14,0.25,0.4,0.6,0.8,1.3,2.2] [--size 480x270]
// R423 on the page: a raptor runs by before a lamp and he fires once, at its tail, a foot of it, or its trunk: the picture he fired at (0), and what he sees after so many seconds, his eyes going with it.
// `lies`: where it lay down forty seconds later, he come upon it with his lamp. `drops`: the way it went, by his lamp. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDLE_INPUT, type Actor, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { bodyOf, type Bar } from '../../src/core/breach/nightBody.ts'
import { AMMO } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { lineReach, yourEye } from '../../src/core/ground/sight.ts'
import { HUNTER, netOf, openNear, PERSON, walksStraight } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { oneNight, stepNight } from '../../src/core/testing/oneNight.ts'
import { drawnActor } from '../../src/core/view/firstPersonView.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/grazed', [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number], times = flag('--at', '0,0.07,0.14,0.25,0.4,0.6,0.8,1.3,2.2').split(',').map(Number)

let act = oneNight('compact')
while (act.breach.opening !== null) act = stepNight(act).act
const { level } = act, b = act.breach, net = netOf(level), spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), pack = b.actors.find((a) => a.kind === 'velociraptor' && a.pack !== null)!.pack!
const PACE = 6.5, AWAY = 6

/** Before a lamp that burns: where he stands, and which way he looks to have it behind what runs by. */
const stage = ((): { readonly you: Vec2; readonly yaw: number } => {
  for (const lamp of level.land!.lamps.filter((l) => l.on)) for (let k = 0; k < 24; k++) {
    const yaw = (k * Math.PI) / 12, ahead = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, side = { x: Math.cos(yaw), z: -Math.sin(yaw) }, you = { x: lamp.at.x - ahead.x * (AWAY + 1.8), z: lamp.at.z - ahead.z * (AWAY + 1.8) }
    const path = [-4, -3, -2, -1, 0, 1, 2, 3].map((s) => ({ x: you.x + ahead.x * AWAY + side.x * s, z: you.z + ahead.z * AWAY + side.z * s })), eye = { ...you, y: groundAt(level, you) + 1.6 }
    if (openNear(level, 'person', spot(you), 0.6) === null || !walksStraight(net, HUNTER('velociraptor'), spot(path[0]!), spot(path[7]!)) || !walksStraight(net, PERSON, spot(path[4]!), spot(you))) continue
    if (path.every((p) => { const d = distance(p, you); return Math.abs(groundAt(level, p) - groundAt(level, you)) < 0.25 && lineReach(level, eye, { x: (p.x - you.x) / d, z: (p.z - you.z) / d }, -0.1, d + 0.5) >= d })) return { you, yaw }
  }
  throw new Error('no lamp to run by')
})()

const TICK = b.tick, ahead = { x: -Math.sin(stage.yaw), z: -Math.cos(stage.yaw) }, side = { x: Math.cos(stage.yaw), z: -Math.sin(stage.yaw) }
const passes = (ago: number): Actor => {
  const s = 0.4 - (ago / TICK_HZ) * PACE, at = { x: stage.you.x + ahead.x * AWAY + side.x * s, z: stage.you.z + ahead.z * AWAY + side.z * s }
  return { id: 0, kind: 'velociraptor', at, feet: groundAt(level, at), facing: Math.atan2(-side.x, -side.z), mode: 'prowl', timer: 0, rounds: 1, pack, pen: null, cause: null, prowl: { does: 'runs', since: TICK - 90 } } as unknown as Actor
}
const you = (yaw: number, pitch: number): BreachAct => ({
  ...act,
  breach: {
    ...b, doorSince: null, armed: true, rounds: 6, actors: [passes(0)], shotTrail: Array.from({ length: Math.round(AMMO.trailSeconds * TICK_HZ) }, (_, k) => [passes(k + 1)]), attention: [{ state: 'ignoring', seconds: 0, by: null, noticed: 0.001 }],
    prowl: b.prowl!.map((m) => (m.pack !== pack ? m : { pack, along: m.along, knows: 'searching', since: TICK - 100, sure: 0, sensed: spot(stage.you) })), trail: [],
    player: { ...b.player, at: stage.you, feet: groundAt(level, stage.you), yaw, pitch, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0 },
    mapNight: { ...b.mapNight!, gun: 'pistol' }, hands: { ...b.hands!, raised: 1, steady: 1, hammer: 1, kick: { yaw: 0, pitch: 0 }, stir: 0, open: 0 },
  } as unknown as BreachState,
})
const PICK: Readonly<Record<string, (bars: readonly Bar[]) => Bar>> = {
  tail: (bars) => bars.filter((x) => x.part === 'tail')[1]!,
  trunk: (bars) => bars.reduce((p, q) => (q.ra + q.rb > p.ra + p.rb ? q : p)),
  foot: (bars) => bars.filter((x) => x.part === 'left' || x.part === 'right')[6]!,
}
function aimed(what: string): BreachAct {
  const act_ = you(0, 0), eye = yourEye(level, act_.breach.player), body = bodyOf(drawnActor(level, act_.breach, act_.breach.actors[0]!), eye), bar = PICK[what]!(body.bars)
  const [x, y, z] = [0, 1, 2].map((i) => ((bar.a[i]! + bar.b[i]!) / 2) * body.scale) as [number, number, number], [s, c] = [Math.sin(body.yaw), Math.cos(body.yaw)]
  const p = { x: body.at.x + x * c + z * s, y: body.at.y + y, z: body.at.z - x * s + z * c }
  return you(Math.atan2(-(p.x - eye.x), -(p.z - eye.z)), Math.atan2(p.y - eye.y, Math.hypot(p.x - eye.x, p.z - eye.z)))
}
/** The rules alone, he standing where he is. */
function on(from: BreachAct, seconds: number, fire: boolean): BreachAct {
  let now = from
  for (let i = 0; i < seconds * TICK_HZ; i++) { const r = advanceBreach(now, { ...IDLE_INPUT, aim: true, fire: fire && i === 0 } as never); if (!r.ok || r.state.act !== 'breach') throw new Error('over'); now = r.state }
  return now
}
const withLamp = (from: BreachAct, at: Vec2, to: Vec2, down: number): BreachAct => ({ ...from, breach: { ...from.breach, tide: undefined, player: { ...from.breach.player, at, feet: groundAt(level, at), yaw: yawOf(at, to), pitch: down }, hands: { ...from.breach.hands!, raised: 0, lamp: { on: true, at: from.breach.tick, told: true } } } as BreachState })

const scenes: { readonly name: string; readonly state: BreachAct; readonly fires: boolean }[] = flag('--scenes', 'tail,foot,trunk,lies,drops').split(',').map((name) => {
  if (name in PICK) return { name, state: aimed(name), fires: true }
  const later = on(aimed('tail'), 40, true), it = later.breach.actors[0]!, drops = it.grazed!.drops
  console.log(`${name}: ${it.grazed!.away?.does}, ${distance(it.at, stage.you).toFixed(1)} m from where he fired, ${drops.length} drops`)
  if (name === 'drops') { const from = drops[2]!, to = drops[8] ?? drops.at(-1)!; return { name, state: withLamp(later, openNear(level, 'person', spot(from), 2) ?? from, to, -0.35), fires: false } }
  const near = [5, 6, 7, 8].flatMap((m) => Array.from({ length: 16 }, (_, k) => ({ x: it.at.x + Math.sin((k * Math.PI) / 8) * m, z: it.at.z + Math.cos((k * Math.PI) / 8) * m }))).find((p) => openNear(level, 'person', spot(p), 0.5) !== null && walksStraight(net, PERSON, spot(p), spot(it.at)))
  return { name, state: withLamp(later, near ?? stage.you, it.at, -0.12), fires: false }
})

mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  for (const { name, state, fires } of scenes) {
    writeFileSync(join(root, 'dist', 'look-states', 'grazed.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/grazed.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // What is said to him lies over the very place that is to be looked at.
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    let t = 0
    for (const at of times) {
      const did = await page.evaluate(([n, fire, first]) => {
        type Now = { breach: { player: { at: { x: number; z: number }; yaw: number }; actors: { mode: string; at: { x: number; z: number }; prowl?: { does: string }; grazed?: { where: string } }[] } }
        const now = (): Now => window.__dino!.state().game as never as Now
        for (let i = 0; i < n!; i++) {
          const { breach: s } = now(), it = s.actors[0]!, want = Math.atan2(-(it.at.x - s.player.at.x), -(it.at.z - s.player.at.z)), off = Math.atan2(Math.sin(want - s.player.yaw), Math.cos(want - s.player.yaw))
          window.__dino!.act({ hold: { aim: fire === 1, fire: fire === 1 && first === 1 && i === 0, yawDelta: first === 1 && i < 8 ? 0 : Math.max(-0.07, Math.min(0.07, off * 0.2)) } } as never)
          window.__dino!.step(1 / 60)
        }
        const { breach: s } = now(), it = s.actors[0]!
        return `${it.mode === 'dead' ? 'dead' : `${it.grazed?.where ?? 'whole'}-${it.prowl?.does ?? it.mode}`}-${Math.hypot(it.at.x - s.player.at.x, it.at.z - s.player.at.z).toFixed(1)}m`
      }, [Math.max(0, Math.round((at - t) * 60)), fires ? 1 : 0, t === 0 ? 1 : 0] as const)
      if (at === 0) await page.evaluate(() => window.__dino!.step(0))
      t = at
      await page.screenshot({ path: join(out, `${name}-${String(Math.round(at * 100)).padStart(4, '0')}-${did}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
    console.log(`${name}: done`)
  }
})
