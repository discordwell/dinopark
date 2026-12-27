// The areas' own ways down (R402, src/core/data/waysIn.ts) on the built page, through his own eyes, each with its draw calls and triangles:
//   node tools/look/way-frames.ts OUT [--areas=stables,hatchery,aviary] [--at=gate,board,house,mouth,open,foot,along,low,thing,met,flash,turn,door,hall] [--seed=4] [--days=16] [--size=800x450] [--states]
//   gate   as he comes in by the area's gate, looking to the first board of the way; board: ten metres before the second; house: thirty metres before the house
//   round0 to round3  its mouth from ten metres, or as far off as it is seen from: from before it and from each side; mouth  before it, two steps off; open: it stands open and he looks down it; foot: just come down, looking along it; well: at its foot, looking up
//   along  half way, toward the hall, standing (in the nest on his knees); low: crouched; turn: before its corner; door: its last steps, the hall's end before him; hall: that end from within the hall
//   awake0 to awake2  before the nest of the three as they are up, 1.3 s apart; left1, left2  before the two nests that are left
//   thing  three metres before a place where somebody sleeps or a board is gone, half awake; met: what goes wrong there (one that is up and beats at him, the heap and her tread, the head in the hole)
//   --states only writes dist/look-states/way-AREA-AT.json, to be played from (tools/proof/hand.ts): `play` at its foot, everything alive; `gateplay` at the gate
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import type { WayNight } from '../../src/contract/room.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { alongTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import { openSide, ownWay, waySpots } from '../../src/core/breach/wayPlaces.ts'
import { flashAt } from '../../src/core/view/wayInView.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { ROOM } from '../../src/core/data/room.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'way-frames')
const areas = (flags.get('areas') ?? 'stables,hatchery,aviary').split(',') as HeartId[], ats = (flags.get('at') ?? 'gate,house,mouth,open,foot,along,thing,met,door,hall').split(',')
const seed = Number(flags.get('seed') ?? 4), days = Number(flags.get('days') ?? 16), owned = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle

function laid(id: HeartId): BreachAct {
  const isle = areaOf(owned, id) === undefined ? { ...owned, areas: [...owned.areas, newArea(seed, id, 0)] } : owned, j = startJourney(isle), first = j.areas[0]!
  const act = layLeg(isle, { ...j, areas: [first, id], seen: [first, id], done: [first], leg: { kind: 'area', area: id } })
  return JSON.parse(JSON.stringify({ ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, rounds: 6, opening: null, phase: 'crossing' } })) as BreachAct
}
function stood(act: BreachAct, at: string): BreachAct {
  // The map is in his hands by then: a leg takes it over from the one before, and there is none here.
  const { level } = act, b = { ...act.breach, map: act.breach.map ?? { raisedSeconds: 0, circle: null, notes: [] } }, own = ownWay(level)!, { h, way } = own, long = tunnelMetres(h), spots = waySpots(h), ago = (s: number): Tick => (b.tick - Math.round(s * TICK_HZ)) as Tick
  const calm = at.endsWith('play') ? b.actors : b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const }))
  const looks = (p: Vec2, to: Vec2, pitch = 0) => ({ at: p, yaw: Math.atan2(-(to.x - p.x), -(to.z - p.z)), pitch, inside: null })
  const above = (p: Vec2, to: Vec2, pitch = 0): BreachAct => ({ ...act, breach: { ...b, actors: calm, player: { ...b.player, ...looks(p, to, pitch), underground: null, feet: groundAt(level, p) } } })
  /** In it, `metres` from the hall's door, looking to the hall (or out of it). */
  const inside = (metres: number, more: Partial<WayNight> = {}, low = way === 'nest', outward = false, pitch = 0): BreachAct => {
    const on = alongTunnel(h, metres), to = outward ? add(on.at, on.dir) : add(on.at, scale(on.dir, -1))
    const night: WayNight = { stirs: spots.map(() => 0), woke: spots.map(() => null), was: metres, goes: -1, ...more }
    const { feet: _f, ...body } = b.player
    return { ...act, breach: { ...b, actors: calm, player: { ...body, ...looks(on.at, to, pitch), underground: h.pen, stance: low ? 'crouch' : 'walk', ...(low ? { stoop: 1 } : {}) }, rooms: { ...b.rooms!, way: night } } }
  }
  const front = forward(h.facing), signs = level.waySigns ?? [], gate = level.way!.town.gate, near = spots.at(-1)!, i = spots.length - 1
  switch (at) {
    case 'gate': case 'gateplay': return above(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), signs[0]?.at ?? h.at)
    case 'board': { const s = signs[Math.min(1, signs.length - 1)]!; return above(add(s.at, { x: Math.sin(s.facing) * 9 + 1.5, z: Math.cos(s.facing) * 9 }), s.at, 0.06) }
    case 'house': { const s = signs.at(-1)!; return above(add(s.at, { x: Math.sin(s.facing) * 5, z: Math.cos(s.facing) * 5 }), h.gate.outside, 0.03) }
    // 485: from ten metres, or from as far off as one still sees it that way: before it, then a quarter round and so on.
    case 'round0': case 'round1': case 'round2': case 'round3': {
      const dir = forward(h.facing + (Number(at.at(-1)) * Math.PI) / 2 + 0.35), over = (p: Vec2, y: number) => ({ x: p.x, z: p.z, y: groundAt(level, p) + y })
      const far = Array.from({ length: 33 }, (_, k) => 10 - k * 0.25).find((d) => { const p = add(h.at, scale(dir, d)); return Math.abs(groundAt(level, p) - groundAt(level, h.at)) < 1 && fitsAt(worldOf(level), p, groundAt(level, p), 0.35, 1.8) && clear(level, over(p, 1.68), over(h.at, 1.5), 'room') }) ?? 2
      console.log(`${way} ${at}: from ${far} m`)
      return above(add(h.at, scale(dir, far)), h.at, -0.06)
    }
    case 'mouth': return above(add(h.at, scale(front, 2.6)), h.at, -0.32)
    case 'open': { const a = above(add(h.at, scale(front, 1.35)), h.at, -0.75), z = a.breach.rooms!.zones[own.zone]!; return { ...a, breach: { ...a.breach, rooms: { ...a.breach.rooms!, zones: a.breach.rooms!.zones.map((x, k) => (k !== own.zone ? x : { ...z, wheels: z.wheels.map((w, n) => (n === own.hatch ? ROOM.wheelSeconds : w)), hatches: z.hatches.map((q, n) => (n === own.hatch ? { state: 'ajar' as const, since: ago(2) } : q)) })) } } } }
    case 'foot': case 'play': return inside(long - 0.6)
    case 'well': return inside(long - 0.4, {}, false, true, 1.1)
    case 'along': return inside(long * 0.55)
    case 'low': return inside(long * 0.55, {}, true)
    // As the sky stands over the gorge (view/wayInView.ts flashAt), he at the net and looking out through it.
    case 'flash': { const a = inside(long * 0.55), side = openSide(h, alongTunnel(h, long * 0.55).dir.x === alongTunnel(h, 1).dir.x ? 0 : 1), at_ = a.breach.player.at; let tick = b.tick as number; while (flashAt(level.seed, tick) < 0.85 && tick < (b.tick as number) + 60 * TICK_HZ) tick++; return { ...a, breach: { ...a.breach, tick: (tick - 1) as Tick, player: { ...a.breach.player, ...looks(at_, add(at_, add(side, scale(alongTunnel(h, long * 0.55).dir, -0.5))), 0) } } } }
    case 'turn': return inside(h.bend === undefined ? long * 0.4 : Math.hypot(h.bend.x - h.mouth.x, h.bend.z - h.mouth.z) + 5)
    case 'door': return inside(4.5)
    case 'hall': { const a = inside(1), on = alongTunnel(h, 0), p = add(on.at, scale(on.dir, -4.5)); return { ...a, breach: { ...a.breach, player: { ...a.breach.player, ...looks(p, on.at, 0.08), stance: 'walk' } } } }
    // 515, 514: the nest where they lie, he before it and they awake, a moment apart; and the two that are left.
    case 'awake0': case 'awake1': case 'awake2': { const a = inside(near + 1.7, { stirs: spots.map(() => 1), woke: spots.map((_, k) => (k === i ? ago(1) : null)) }); return { ...a, breach: { ...a.breach, tick: (b.tick + Math.round(Number(at.at(-1)) * 1.3 * TICK_HZ)) as Tick } } }
    case 'left1': case 'left2': return inside((spots.at(-1 - Number(at.at(-1))) ?? near) + 1.7)
    case 'thing': return inside(near + 3, { stirs: spots.map((_, k) => (k === i ? 0.6 : 0)), ...(way === 'feed' ? { over: { actor: b.actors.find((a) => a.pack !== null)!.id, kind: 'velociraptor', metres: near - 1.5, goes: 1, knows: 0.3, does: 'walks', since: ago(4), still: 0, here: 4 } } : {}) })
    case 'met': return way === 'feed' ? inside(near + 3.4, { over: { actor: b.actors.find((a) => a.pack !== null)!.id, kind: 'velociraptor', metres: near, goes: 1, knows: 1, does: 'head', since: ago(1.2), spot: i, still: 0, here: 9 } })
      : way === 'nets' ? inside(near + 4, { stirs: spots.map((_, k) => (k === i ? 1 : 0)), woke: spots.map((_, k) => (k === i ? ago(0.65) : null)) }) : inside(near + 2.4, { stirs: spots.map((_, k) => (k >= i - 1 ? 1 : 0)), woke: spots.map((_, k) => (k >= i - 1 ? ago(1.5) : null)) })
    default: throw new Error(`no such place: ${at}`)
  }
}

const nights = areas.map((id) => ({ id, act: laid(id) })), served = join(root, 'dist', 'look-states'), file = (id: string, at: string): string => `way-${id}-${at}`
const write = async (): Promise<void> => { await mkdir(served, { recursive: true }); for (const { id, act } of nights) for (const at of ats) await writeFile(join(served, `${file(id, at)}.json`), JSON.stringify(stood(act, at))) }
if (flags.has('states')) await write()
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    for (const { id } of nights) for (const at of ats) {
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file(id, at)}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(1 / 30) })
      await page.screenshot({ path: join(out, `${id}-${at}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
      const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.() ?? null)
      console.log(`${id} ${at}: ${cost === null ? '' : `calls ${cost.calls} triangles ${cost.triangles}`}`)
    }
  })
}
