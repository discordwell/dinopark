// Usage: node tools/look/comes-frames.ts OUT --nights=1/20/2.0.0;3/42/1.0 [--player=squares] [--keep=DIR] [--size=800x450] [--at=54,34,25,-17] [--stance=walk|crouch] [--stops] [--dry]
// The animal that comes along its fence as he goes by the shut entrance of a zone of his (R381; core/breach/dear.ts), from the road, by the light the night has. Each night: ISLAND/MONTH/ARMS, the arm he takes on each road till one
// has it behind an entrance. He walks that road (`--stops`: and stands still where he has it beside him), every hunter dead; a picture as he is so many metres (`--at`) before the gate's middle, along it: of the entrance the first, and
// of the animal the others, less than nothing being past the gate; each with its draw calls and triangles. `--dry`: no pictures, a line a second of where both are.
// `--fps`: no pictures; the same places as states for tools/look/see-fps.ts, each with the entrance and on the same road without it, and their names.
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
import { byGate, inGateFrame } from '../../src/core/journey/shutGates.ts'
import { driveBuild, root } from '../drive.ts'
import { isleOf } from '../play/journey.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'comes-frames'), served = join(root, 'dist', 'look-states'), [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]

/** The first road with one behind an entrance, on the arms he takes; nobody hunts on it, and he stands some way before it. */
function roadOf(night: string): { readonly act: BreachAct; readonly bare: () => BreachAct; readonly gate: ShutGate; readonly at: number; readonly name: string } {
  const [seed, month, arms] = night.split('/') as [string, string, string], isle = isleOf(Number(seed), Number(month), flags.get('keep'), (flags.get('player') ?? 'squares') as IslePlayer)
  let j = startJourney(isle)
  for (const k of arms.split('.').map(Number)) {
    j = { ...j, done: j.seen }
    const next = legAfter(isle, j, 'road'), act = layLeg(isle, next), road = act.level.road!, gate = road.shut?.find((g) => g.dear !== undefined), to = road.spec.to[k]
    if (gate !== undefined) {
      const at = Math.max(8, gate.along - 75), b = act.breach, from = pointAlong(road.lines[gate.arm]!, at)
      const player = { ...b.player, at: from.at, yaw: yawAlong(from.along), pitch: 0, inside: null, underground: null, feet: groundAt(act.level, from.at) }
      const bare = (): BreachAct => { const { shut: _, ...spec } = road.spec; return layLeg(isle, { ...next, leg: { kind: 'road', road: spec } }) }
      return { gate, at, bare, name: `${seed}-${month}`, act: { ...act, breach: { ...b, tick: (200 * TICK_HZ) as Tick, opening: null, armed: true, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, player } } }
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
  const out_ = seen.filter((x) => x.does === 'comes' || x.does === 'stands')
  console.log(`  nearest ${Math.min(...out_.map((x) => x.far)).toFixed(1)} m; ${(['comes', 'stands'] as const).map((w) => `${w} ${(seen.filter((x) => x.does === w).length / TICK_HZ).toFixed(0)} s`).join(', ')}`)
  return (flags.get('at') ?? '54,34,25,-17').split(',').map(Number).flatMap((metres, i): Shot[] => {
    const x = seen.find((q) => inGateFrame(gate, q.act.breach.player.at).x * gate.from <= metres)
    return x === undefined ? [] : [{ act: x.act, to: i === 0 ? byGate(gate, gate.from * SHUT_GATE.wing, 0) : x.act.breach.dears![0]!.at, high: i === 0 ? 3 : 2, what: `${name}-${i}` }]
  })
}
/** His eyes on it. */
function looks({ act, to, high }: Shot): BreachAct {
  const { player } = act.breach, y = player.feet ?? groundAt(act.level, player.at), l = distance(player.at, to)
  return { ...act, breach: { ...act.breach, player: { ...player, yaw: yawAlong({ x: to.x - player.at.x, z: to.z - player.at.z }), pitch: Math.atan2(groundAt(act.level, to) + high - y - 1.62, l) } } }
}
const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)

const tries = (flags.get('try') ?? '').split(';').filter((t) => t !== '').map((t) => t.split('/') as [string, string])
const tried = (act: BreachAct, [pool, fence]: [string, string]): BreachAct => ({ ...act, level: { ...act.level, land: { ...act.level.land!, lamps: act.level.land!.lamps.map((l) => (l.wide === true ? { ...l, tries: pool } : l)) }, road: { ...act.level.road!, shut: act.level.road!.shut!.map((g) => ({ ...g, tries: fence })) } } })
const roads = flags.get('nights')!.split(';').map(roadOf), shots = roads.flatMap((r) => walked(r).flatMap((s) => (tries.length === 0 ? [{ ...s, r }] : tries.map((t) => ({ ...s, r, act: tried(s.act, t), what: `${s.what}-${t.join('-')}` })))))
if (flags.has('fps')) {
  await mkdir(served, { recursive: true })
  const names: string[] = []
  for (const s of shots) {
    const there = looks(s), { level, breach } = s.r.bare(), { player } = there.breach, name = `comes-${s.what}`
    await writeFile(join(served, `see-${name}-with.json`), JSON.stringify(there, plain))
    await writeFile(join(served, `see-${name}-bare.json`), JSON.stringify({ ...there, level, breach: { ...breach, tick: there.breach.tick, opening: null, armed: true, actors: breach.actors.map((a) => ({ ...a, mode: 'dead' })), headline: { ...breach.headline, phase: 'away' }, player: { ...player, feet: groundAt(level, player.at) } } }, plain))
    names.push(`${name}-with`, `${name}-bare`)
  }
  console.log(names.join(','))
} else if (!flags.has('dry')) await driveBuild(3600, async (page, url) => {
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
