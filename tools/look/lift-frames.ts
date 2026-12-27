// The high land's own way to its hall (R402, src/core/data/chair.ts) on the built page, through his own eyes, each moment with its draw calls and triangles:
//   node tools/look/lift-frames.ts OUT [--at=gate,board,deck,cabin,brake,crest,down,hangs,under,crank,over,house,sinks,well,hall,off] [--seed=4] [--days=16] [--size=800x450] [--his] [--island=FILE.v8] [--states]
//   gate  as he comes in by it, looking to the first board; board: ten metres before it; stair: at the foot of the station's; deck: at the head of it; cabin: before its door; brake: in it, looking to the brake
//   crest over the first high tower; down: into the dip; hangs: at the bottom of it, looking on; under: over its side, down; crank: his hand at it; over: past the second tower; house: coming in over the shaft
//   sky, sky-left, sky-right: half a second into the first lightning, on ahead and out over each side (with --hunters those that walk there); looks, looks2: over either side in the dip, by lightning, whoever has come under it
//   sinks: let down through the house; well: in the shaft; hall: coming out of the shaft's end; there: over the basin; off: set down, the siren before him
//   --his hangs a gondola of the player's own on the high land first; --states only writes dist/look-states/lift-AT.json, to be played from (tools/proof/hand.ts)
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import type { ChairNight } from '../../src/contract/ownPark.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { handAt, isLift, type LiftLine } from '../../src/core/breach/chair.ts'
import { cabinNow } from '../../src/core/breach/cableways.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { deckGate } from '../../src/core/breach/deckGate.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { withHisLine } from '../areas/his-line.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'lift-frames')
const ats = (flags.get('at') ?? 'gate,board,stair,deck,cabin,brake,crest,down,hangs,under,crank,over,house,sinks,well,hall,there,off').split(',')
const seed = Number(flags.get('seed') ?? 4), days = Number(flags.get('days') ?? 16)

async function laid(): Promise<BreachAct> {
  const kept = flags.get('island'), played = kept === undefined ? playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle : (deserialize(await readFile(kept)) as Isle)
  const whole = areaOf(played, 'high') === undefined ? { ...played, areas: [...played.areas, newArea(seed, 'high', 0)] } : played, isle = flags.has('his') ? withHisLine(whole, 'high') : whole, j = startJourney(isle), first = j.areas[0]!
  const act = layLeg(isle, { ...j, areas: [first, 'high'], seen: [first, 'high'], done: [first], leg: { kind: 'area', area: 'high' } })
  return { ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, rounds: 6, opening: null, phase: 'crossing', map: act.breach.map ?? { raisedSeconds: 0, circle: null, notes: [] } } }
}
const act = await laid(), { level } = act, line = (level.own?.lines ?? []).findIndex(isLift)
if (line < 0) throw new Error('no cable hangs on this high land')
const c = level.own!.lines![line] as LiftLine, { lift } = c, station = c.stations[lift.station]!, gate = level.way!.town.gate, signs = level.waySigns ?? []
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const calm = flags.has('hunters') ? act : { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) } }
const placed = (a: BreachAct, at: Vec2, to: Vec2, pitch: number, feet: number): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at, yaw: yawTo(at, to), pitch, feet, inside: null, underground: null } } })
const on = (at: Vec2, to: Vec2, pitch = 0): BreachAct => placed(calm, at, to, pitch, groundAt(level, at))

/** The ride by plain inputs, from the deck, each moment of it kept as it comes. */
function ridden(): Map<string, BreachAct> {
  const kept = new Map<string, BreachAct>(), door = (a: BreachAct): Vec2 => { const p = cabinNow(c, a.breach.cables![line]!, 0); return { x: p.x + Math.cos(p.facing) * 2, z: p.z - Math.sin(p.facing) * 2 } }
  let state = placed(calm, door(calm), cabinNow(c, calm.breach.cables![line]!, 0), -0.12, station.deck)
  kept.set('cabin', state)
  const keep = (name: string, turn = 0, pitch = 0): void => { if (!kept.has(name)) kept.set(name, { ...state, breach: { ...state.breach, player: { ...state.breach.player, yaw: state.breach.player.yaw + turn, pitch } } }) }
  const [first, second] = [c.masts.map((m) => Math.min(...m.ms.map((x) => (x < lift.starts ? x + c.long : x)))).sort((a, b) => a - b)].flatMap((ms) => [ms.filter((m) => m < lift.dips).at(-1) ?? lift.dips - 30, ms.find((m) => m > lift.dips) ?? lift.dips + 30]) as [number, number]
  for (let i = 0; i < 200 * TICK_HZ; i++) {
    const b = state.breach, p = b.player, x: ChairNight = b.cables![line]!.chair!, run = b.cables![line]!.run, pose = cabinNow(c, b.cables![line]!, 0), t = ((b.tick as number) - (x.since as number)) / TICK_HZ, ahead = yawTo({ x: 0, z: 0 }, { x: Math.sin(pose.facing), z: Math.cos(pose.facing) })
    const look = (to: number): number => Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw))
    // Half a second into the first lightning, on ahead and out over each side; and what is under him in the dip by its own.
    if (x.sky !== undefined && b.tick - x.sky === Math.round(0.5 * TICK_HZ)) { if (x.does === 'hangs') { keep('looks', -Math.PI / 2, -0.75); keep('looks2', Math.PI / 2, -0.75) } else { keep('sky', 0, -0.16); keep('sky-left', Math.PI / 2, -0.2); keep('sky-right', -Math.PI / 2, -0.2) } }
    // Its warning from over it, a second and a half in, and its claws on the edge as it has struck.
    const u0 = x.under, by = b.actors.find((a) => a.id === u0?.actor)
    if (u0 !== undefined && by !== undefined) {
      const to = yawTo(p.at, by.at) - p.yaw
      if (u0.does === 'warns' && b.tick - u0.since === Math.round(1.5 * TICK_HZ)) keep('warns', to, -Math.atan2((p.feet ?? 0) + 1.62 - groundAt(level, by.at) - 1.2, distance(p.at, by.at)))
      if (u0.struck !== undefined && b.tick - u0.struck === 2) keep('claws', to, -0.45)
    }
    let input: FirstPersonInput = IDLE_INPUT
    if (p.up === undefined && p.underground === null) input = { ...IDLE_INPUT, yawDelta: look(yawTo(p.at, pose)), moveZ: 1 }
    else if (x.does === 'stands') { const at = look(yawTo(p.at, handAt(pose, 'brake'))); if (t > 0 && Math.abs(at) < 0.02) keep('brake', 0, -0.35); const u = usableOf(level, b); input = { ...IDLE_INPUT, yawDelta: Math.max(-0.1, Math.min(0.1, at)), use: Math.abs(at) < 0.1 && u?.kind === 'chair' && u.part === 'brake' && kept.has('brake') } }
    else if (x.does === 'goes') { input = { ...IDLE_INPUT, yawDelta: Math.max(-0.1, Math.min(0.1, look(ahead))) }; if (run > first + 2) keep('crest', 0, -0.2); if (run > first + 14) keep('down', 0, -0.25); if (run > second + 2) keep('over', 0, -0.2); if (run > lift.ends - 16) keep('house', 0, -0.25) }
    else if (x.does === 'hangs') { if (t > 2) { keep('hangs'); keep('under', -Math.PI / 2, -0.7) } const at = look(yawTo(p.at, handAt(pose, 'crank'))), u = usableOf(level, b); if (t > 2.2 && (!flags.has('hunters') || kept.has('looks') || t > 30)) input = { ...IDLE_INPUT, yawDelta: Math.max(-0.1, Math.min(0.1, at)), use: u?.kind === 'chair' && u.part === 'crank' }; if ((x.wound ?? 0) > 0.3) keep('crank', 0, -0.3) }
    else if (x.does === 'lowers') { input = { ...IDLE_INPUT, yawDelta: Math.max(-0.1, Math.min(0.1, look(yawTo({ x: 0, z: 0 }, { x: Math.sin(lift.shaft.facing), z: Math.cos(lift.shaft.facing) })))) }; if (x.drop > 2.4) keep('sinks', 0, -0.4); if (p.underground !== null && x.drop > lift.shaft.floor - lift.shaft.y + 3.6) keep('well', 0, -0.5); if (x.drop > lift.shaft.floor - lift.shaft.y + 6.6) keep('hall', 0, -0.35) }
    else if (x.does === 'there' && t > 0.5) keep('there', 0, -0.1)
    if (p.underground !== null && p.up === undefined) keep('off')
    if (kept.has('off')) break
    const next = advanceBreach(state, input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    state = next.state
  }
  return kept
}
const rides = ridden(), PLACES = ['gate', 'board', 'stair', 'deck', 'play', 'shut', 'open', 'far']
// `pair`: the first lightning, out over the side with the most open ground, two of the night's hunters set down in it 45 metres off and four apart: whether he can count them. Where on the picture they are is said.
{
  const from = rides.get('sky-left') ?? rides.get('sky'), two = from?.breach.actors.filter((a) => a.pack !== null && a.kind !== 'compy' && a.mode !== 'dead').slice(0, 2) ?? []
  if (from !== undefined && two.length === 2) {
    const p = from.breach.player, eye = { x: p.at.x, y: (p.feet ?? 0) + 1.62, z: p.at.z }, open = (yaw: number): Vec2[] => [-2, 2].map((by) => add(p.at, add(scale(forward(yaw), 45), scale(forward(yaw - Math.PI / 2), by))))
    const free = (at: Vec2): boolean => clear(level, eye, { ...at, y: groundAt(level, at) + 0.6 }, 'line:')
    const yaw = Array.from({ length: 36 }, (_, k) => (k * Math.PI) / 18).filter((y) => open(y).every(free)).sort((a, b) => Math.abs(Math.atan2(Math.sin(a - p.yaw), Math.cos(a - p.yaw))) - Math.abs(Math.atan2(Math.sin(b - p.yaw), Math.cos(b - p.yaw))))[0]
    if (yaw !== undefined) { const at = open(yaw); rides.set('pair', { ...from, breach: { ...from.breach, player: { ...p, yaw, pitch: -0.27 }, actors: from.breach.actors.map((a) => { const k = two.findIndex((t) => t.id === a.id); return k < 0 ? a : { ...a, at: at[k]!, feet: groundAt(level, at[k]!) } }) } }) }
  }
}
for (const at of [...ats]) if (!PLACES.includes(at) && !rides.has(at)) { console.log(`${at}: it did not come to that on this ride`); ats.splice(ats.indexOf(at), 1) }
function stood(at: string): BreachAct {
  const { stair } = station
  switch (at) {
    case 'gate': return on(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), signs[0]?.at ?? stair.foot)
    case 'board': { const s = signs[0]; if (s === undefined) return stood('stair'); return on(add(s.at, { x: Math.sin(s.facing) * 9 + 1, z: Math.cos(s.facing) * 9 }), s.at, 0.06) }
    case 'stair': { const d = distance(stair.foot, stair.head), o = { x: (stair.foot.x - stair.head.x) / d, z: (stair.foot.z - stair.head.z) / d }; return on(add(stair.foot, scale(o, 9)), stair.head, 0.18) }
    case 'deck': case 'play': return placed(calm, stair.head, station.at, -0.05, station.deck)
    // The gate on the deck, shut before him, and open as he comes up.
    case 'shut': case 'open': {
      const g = deckGate(level)!, b = calm.breach, shut = at === 'shut', from = add(g.at, scale(g.out, shut ? -1.7 : 1.9)), a = placed(calm, from, g.at, shut ? -0.3 : 0.1, shut ? station.deck : station.deck - 0.9)
      return { ...a, breach: { ...a.breach, cables: b.cables!.map((m, i) => (i === line ? { ...m, chair: { ...m.chair!, gate: { shut, since: (b.tick - 2 * TICK_HZ) as Tick } } } : m)) } }
    }
    case 'far': return on(add(lift.shaft.at, { x: 11, z: 13 }), lift.shaft.at, 0.12)
    default: { const kept = rides.get(at); if (kept === undefined) throw new Error(`no such moment: ${at}`); return kept }
  }
}

console.log(`${c.line.name || 'the old lift'}: station ${Math.round(distance(gate.at, station.stair.foot))} m from the gate, ${Math.round(lift.ends - lift.starts)} m of cable, boards ${signs.length}`)
const served = join(root, 'dist', 'look-states'), file = (at: string): string => `lift-${flags.has('his') ? 'his-' : ''}${at}`
const write = async (): Promise<void> => { await mkdir(served, { recursive: true }); for (const at of ats) await writeFile(join(served, `${file(at)}.json`), JSON.stringify(stood(at))) }
if (flags.has('states')) await write()
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    for (const at of ats) {
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file(at)}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(1 / 30) })
      await page.screenshot({ path: join(out, `${file(at)}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
      const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; far?: number; wholeLand: boolean } }).__fpCost?.() ?? null)
      console.log(`${at}: ${cost === null ? '' : `calls ${cost.calls} triangles ${cost.triangles}, the camera draws ${Math.round(cost.far ?? 0)} m, the whole land is ${cost.wholeLand ? 'up' : 'not up'}`}`)
    }
  })
}
