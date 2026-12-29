// Usage: node tools/look/comes-frames.ts OUT --nights=1/20/2.0.0;3/42/1.0 [--player=squares] [--keep=DIR] [--size=800x450] [--stance=walk|crouch] [--stops] [--dry]
// The animal that comes along its fence as he goes by the shut entrance of a zone of his (R381; core/breach/dear.ts), from the road, by the light the night has. Each night: ISLAND/MONTH/ARMS, the arm he takes on each road till one
// has it behind an entrance. He walks that road (`--stops`: and stands still where he has it beside him), every hunter dead; four pictures: the entrance from where he first has it well before him, the animal as he comes up to its
// fence, the animal nearest to him before the gate's wall and past it, each with its draw calls and triangles. `--dry`: no pictures, a line a second of where both are.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import type { ShutGate } from '../../src/contract/journey.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { offFence } from '../../src/core/breach/dear.ts'
import { SHUT_GATE } from '../../src/core/data/dear.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { metresOf, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'
import { inGateFrame } from '../../src/core/journey/shutGates.ts'
import { driveBuild, root } from '../drive.ts'
import { isleOf } from '../play/journey.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'comes-frames'), served = join(root, 'dist', 'look-states'), [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]

/** The first road with one behind an entrance, on the arms he takes; nobody hunts on it, and he stands some way before it. */
function roadOf(night: string): { readonly act: BreachAct; readonly gate: ShutGate; readonly at: number; readonly name: string } {
  const [seed, month, arms] = night.split('/') as [string, string, string], isle = isleOf(Number(seed), Number(month), flags.get('keep'), (flags.get('player') ?? 'squares') as IslePlayer)
  let j = startJourney(isle)
  for (const k of arms.split('.').map(Number)) {
    j = { ...j, done: j.seen }
    const act = layLeg(isle, legAfter(isle, j, 'road')), road = act.level.road!, gate = road.shut?.find((g) => g.dear !== undefined), to = road.spec.to[k]
    if (gate !== undefined) {
      const at = Math.max(8, gate.along - 75), b = act.breach, from = pointAlong(road.lines[gate.arm]!, at)
      const player = { ...b.player, at: from.at, yaw: yawAlong(from.along), pitch: 0, inside: null, underground: null, feet: groundAt(act.level, from.at) }
      return { gate, at, name: `${seed}-${month}`, act: { ...act, breach: { ...b, tick: (200 * TICK_HZ) as Tick, opening: null, armed: true, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, player } } }
    }
    if (to === undefined || to === 'town') break
    j = { ...j, seen: [...j.seen, to] }
  }
  throw new Error(`${night}: nobody is behind an entrance on those roads`)
}

interface Shot { readonly act: BreachAct; readonly to: Vec2; readonly high: number; readonly what: string }
/** He goes along the road's middle past the entrance. */
function walked({ act, gate, at, name }: ReturnType<typeof roadOf>): readonly Shot[] {
  const line = act.level.road!.lines[gate.arm]!, seen: { act: BreachAct; far: number; does: string; since: number }[] = []
  let now = act, s = at, stops = 0
  console.log(`${name}: road from ${act.level.road!.spec.from}, ${gate.area}, ${gate.dear!.name}, ${gate.dear!.species}, ${gate.off} m from the road's middle`)
  for (let i = 0; i < 70 * TICK_HZ && s < Math.min(metresOf(line) - 6, gate.along + 60); i++) {
    const you = now.breach.player.at
    while (s < metresOf(line) - 5 && distance(pointAlong(line, s).at, you) < 4) s += 0.5
    const to = pointAlong(line, s).at, still = flags.has('stops') && now.breach.dears?.[0]?.came !== undefined && Math.abs(inGateFrame(gate, you).x) < 20 && stops++ < 8 * TICK_HZ
    now = { ...now, breach: { ...now.breach, player: { ...now.breach.player, yaw: yawAlong({ x: to.x - you.x, z: to.z - you.z }) } } }
    const next = advanceBreach(now, { ...IDLE_INPUT, moveZ: still ? 0 : 1, crouch: flags.get('stance') === 'crouch' })
    if (!next.ok || next.state.act !== 'breach') throw new Error('he left the road')
    now = next.state
    const d = now.breach.dears?.[0], p = now.breach.player.at
    if (d === undefined) continue
    seen.push({ act: now, far: distance(d.at, p), does: d.does, since: (now.breach.tick - d.since) / TICK_HZ })
    if (i % TICK_HZ === 0 && flags.has('dry')) { const [q, e] = [inGateFrame(gate, p), inGateFrame(gate, d.at)]; console.log(`  ${i / TICK_HZ} s: he ${q.x.toFixed(1)}, ${q.z.toFixed(1)}, ${offFence(gate, p).toFixed(1)} from the fence; it ${d.does} at ${e.x.toFixed(1)}, ${e.z.toFixed(1)}, ${distance(d.at, p).toFixed(1)} from him`) }
  }
  // Along the fence, toward the way he came from: before the gate's wall, behind it, past it.
  const it = (x: (typeof seen)[number]): Vec2 => x.act.breach.dears![0]!.at, across = (x: (typeof seen)[number]): number => inGateFrame(gate, it(x)).x * gate.from, away = (x: (typeof seen)[number]): number => offFence(gate, x.act.breach.player.at)
  const out_ = seen.filter((x) => x.does === 'comes' || x.does === 'stands'), nearest = (of: typeof seen): (typeof seen)[number] | undefined => [...of].sort((a, b) => a.far - b.far)[0], open = SHUT_GATE.wing + 1
  const at4: readonly (readonly [string, (typeof seen)[number] | undefined])[] = [['entrance', seen.find((x) => away(x) < 34) ?? seen[0]], ['comes', out_.find((x) => away(x) < 26)], ['beside', nearest(out_.filter((x) => across(x) > open))], ['after', nearest(out_.filter((x) => across(x) < -open))]]
  console.log(`  nearest ${nearest(out_)?.far.toFixed(1)} m; ${(['comes', 'stands'] as const).map((w) => `${w} ${(seen.filter((x) => x.does === w).length / TICK_HZ).toFixed(0)} s`).join(', ')}`)
  return at4.flatMap(([what, x]) => (x === undefined ? [] : [{ act: x.act, to: what === 'entrance' ? gate.at : it(x), high: what === 'entrance' ? 3 : 2, what: `${name}-${what}` }]))
}
/** His eyes on it. */
function looks({ act, to, high }: Shot): BreachAct {
  const { player } = act.breach, y = player.feet ?? groundAt(act.level, player.at), l = distance(player.at, to)
  return { ...act, breach: { ...act.breach, player: { ...player, yaw: yawAlong({ x: to.x - player.at.x, z: to.z - player.at.z }), pitch: Math.atan2(groundAt(act.level, to) + high - y - 1.62, l) } } }
}
const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)

const shots = flags.get('nights')!.split(';').flatMap((n) => walked(roadOf(n)))
if (!flags.has('dry')) await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await mkdir(served, { recursive: true })
  await mkdir(out, { recursive: true })
  for (const [n, s] of shots.entries()) {
    await writeFile(join(served, `comes-${n}.json`), JSON.stringify(looks(s), plain))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/comes-${n}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
    await page.waitForTimeout(2500)
    await page.evaluate(() => { window.__dino!.act({ hold: {} }); for (let k = 0; k < 12; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) })
    const cost = await page.evaluate(() => { const c = (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.(); return c === undefined ? null : { calls: c.calls, triangles: c.triangles } })
    console.log(`${String(n).padStart(2, '0')} ${s.what}: ${JSON.stringify(cost)}`)
    await page.screenshot({ path: join(out, `${String(n).padStart(2, '0')}-${s.what}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
  }
})
