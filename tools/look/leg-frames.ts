// Usage: node tools/look/leg-frames.ts OUT [--seed=7] [--days=22] [--player=sensible|squares|zoos] [--leg=1] [--eyes=0/40;0/120,3;312,204>320,210,1;rock:2;log:1;hut:0] [--size=800x500] [--no-actors] [--states=NAME] [--meshes] [--ask=U,V]
// Any place of any leg of the night across the island on the built page, he standing there; each picture with its draw calls and triangles.
//   --leg   legs begun: 0 the landing, 1 the road out of it, 2 the next area, and so on
//   --eyes  `ARM/S[,SIDE][,TURN]` on a road, S metres along an arm, SIDE to the right of its middle, turned TURN degrees to the right of the way it goes;
//           `x,z[,h]>x,z[,y]` from a place, his eye or h metres over its ground, to a place y metres over its; `gate:N:FAR` the gate at the end of a road's Nth arm; `KIND:N[:FAR]` the Nth of the land's stands of a kind (land.stands), those on the steepest ground first, from 5 metres (FAR) down the slope;
//           `jeep` by the door of the road's jeep, `wreck:N:FAR` a wreck; `hedge:N:FAR` one across a walk; `end:N:FAR` what else reaches into one; `look:AREA:PIECE:FAR` one of an area's own things by a road (R370); `stall:0` before the half door of the area's stall, `stall:1` inside it;
//           `hut:N:FAR` a hut from FAR metres off along the road or the walk; `mark:N:FAR` a tall mark the same
//           `stub:N:FAR` a road that is shut (R437), from FAR metres before it leaves, or, less than nothing, so far up it; any of them with `+map` after it: the paper held up before him there
//   --purse=0.8  he began with so many times the money; --zone=ID  in place of a leg, one of his zones as the night comes to it; --before  a zone laid as one is that a night of writing 6 was left in, a road as one begun before 2026-12-29 (keep/nightKeep.ts)
//   --road=hatchery>stables,high   (or ids: hatchery1@2,2>safari1@0,5,stables1@1,1) in place of a leg of that island's own night: its road from the one area to the others; --chance: as it was laid before R437
//   --far=2  with so many gondolas from zone to zone (tools/areas/farOn.ts); `post:N:FAR` one of their stations and towers here from FAR metres off, along the walk; `post:N:FAR,on` back along the cable from there, to where it leaves the zone
//   --lit   in a light that is not the night's, to see what stands there
//   --map   with the paper held up before him: on a road the island's sheet; `--map=15,10` at his face, over that cell of 30 by 20
//   --struck  the roads that are shut are struck out on the paper (R445)
//   --one=KIND[ --off=9] one hunter of that kind so far before him and nobody else
//   --states  only writes dist/look-states/NAME.json with him at the first eye, to be played from (tools/proof/hand.ts, ?state=look-states/NAME.json)
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import type { Goal, Journey } from '../../src/contract/journey.ts'
import { kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { hisZone } from '../../src/core/testing/isleWith.ts'
import { roadFrom, startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, onToLeg } from '../../src/core/journey/legs.ts'
import { offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { smokeOver } from '../../src/core/view/roadView.ts'
import { withFar } from '../areas/farOn.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'leg-frames')
const seed = Number(flags.get('seed') ?? 7), days = Number(flags.get('days') ?? 22), leg = Number(flags.get('leg') ?? 1), eyes = (flags.get('eyes') ?? '0/40').split(';')
const zoo = landingZoo(seed), played = playIsle(seed, { ...zoo, cashM: zoo.cashM * Number(flags.get('purse') ?? 1) }, (flags.get('player') ?? 'sensible') as IslePlayer, days, { desk: 'good' }).isle, isle = flags.has('far') ? withFar(played, Number(flags.get('far') || 1)).isle : played
const asked = flags.get('road')?.split('>'), named = (word: string): HeartId => isle.areas.find((a) => a.id === word)?.id ?? hisZone(isle, kindOf(word as HeartId)).id, from = asked && named(asked[0]!), to = (asked?.[1]?.split(/,(?=[a-z])/) ?? []).map((w): Goal => (w === 'town' ? w : named(w)))
/** The night as he comes out on the road from the one area to the others. */
const onRoad = (): Journey => { const j: Journey = { ...startJourney(isle), areas: [from!, ...to.filter((g): g is HeartId => g !== 'town')], seen: [from!], done: [from!] }; return { ...j, leg: { kind: 'road', road: { ...roadFrom(isle, j), ...(flags.has('chance') ? { byChance: true as const } : {}), ...BEFORE } } } }
const BEFORE: { readonly laidBy?: 2 } = flags.has('before') ? { laidBy: 2 } : {}
/** The night in one zone of his, as tools/areas/nightGround.ts lays it: come to after those the night has before it. */
const inZone = (id: HeartId): Journey => { const j = startJourney(isle), n = j.areas.indexOf(id); return { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id, ...(flags.has('before') ? { laidBy: 6 as const } : {}) } } }
const zone = flags.get('zone'), first = layLeg(isle, zone !== undefined ? inZone(named(zone)) : asked === undefined ? startJourney(isle) : onRoad()), act = leg === 0 || asked !== undefined || zone !== undefined ? first : onToLeg(isle, first, leg)
const { level } = act, land = level.land!, g = groundOf(land), road = level.road
console.log(`seed ${seed}, leg ${leg}: ${road === undefined ? act.journey?.seen.at(-1) : `road from ${road.spec.from} to ${road.spec.to.join(', ')}; country ${road.country.join(', ')}; arms ${road.lines.map((l) => Math.round(l.length * 4)).join(', ')} m`}`)

if (flags.has('far')) console.log(`here of gondolas from zone to zone: ${(level.own?.passing ?? []).flatMap((c) => [...c.stations.map((s) => ['station', s] as const), ...c.masts.map((s) => ['tower', s] as const)].map(([what, s]) => `${c.line.name} ${what} ${s.at.x.toFixed(0)},${s.at.z.toFixed(0)}`)).map((s, i) => `${i} ${s}`).join('; ') || 'nothing'}`)

interface P { readonly x: number; readonly z: number }
interface Eye extends P { readonly y: number; readonly yaw: number; readonly pitch: number }
function toward(from: P, to: P, high: number, eye = 1.62): Eye {
  const y = groundAt(level, from) + eye, l = Math.hypot(to.x - from.x, to.z - from.z)
  return { ...from, y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: Math.atan2(surfaceAt(g, to.x, to.z) + high - y, l) }
}
/** From so far off along whatever is walked on nearest it. */
function fromAfar(at: P, far: number, high: number): Eye {
  const lines = road?.lines ?? land.ways.filter((w) => w.kind === 'walk' || w.kind === 'drive').map((w) => w.at.map(([x, z]) => ({ x, z })))
  const line = [...lines].sort((a, b) => offLine(a, at).d - offLine(b, at).d)[0]!, s = offLine(line, at).along
  return toward(pointAlong(line, Math.max(1, s - far)).at, at, high)
}
function eyeOf(name: string): Eye {
  const on = /^(\d+)\/([\d.]+)(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?$/.exec(name)
  if (on !== null && road !== undefined) {
    const q = pointAlong(road.lines[Number(on[1])]!, Number(on[2])), side = Number(on[3] ?? 0), turn = (Number(on[4] ?? 0) * Math.PI) / 180, at = { x: q.at.x - q.along.z * side, z: q.at.z + q.along.x * side }
    const way = { x: q.along.x * Math.cos(turn) - q.along.z * Math.sin(turn), z: q.along.z * Math.cos(turn) + q.along.x * Math.sin(turn) }
    return toward(at, { x: at.x + way.x * 30, z: at.z + way.z * 30 }, 1.62)
  }
  if (name.includes('>')) {
    const [a, b] = name.split('>').map((t) => t.split(',').map(Number)) as [number[], number[]]
    return toward({ x: a[0]!, z: a[1]! }, { x: b[0]!, z: b[1]! }, b[2] ?? 1, a[2])
  }
  const [kind, nth = '0', off] = name.split(':') as [string, string?, string?], n = Number(nth)
  if (kind === 'gate') return fromAfar(road!.ends[n + 1]!.at, Number(off ?? 30), 3)
  if (kind === 'hut') return fromAfar(cellCentreWorld(level.stations[n % level.stations.length]!.cell, level.cellWorldMetres), Number(off ?? 40), 1.6)
  if (kind === 'look') {
    // `look:AREA:PIECE:FAR`: one of an area's own things by the road.
    const [, of, piece, far = '12'] = name.split(':'), of1 = [...land.stands, ...land.lamps].filter((s) => s.look !== undefined && (s.look.of === of || kindOf(s.look.of as HeartId) === of) && s.look.piece === piece)
    return fromAfar(of1[Math.floor(of1.length / 2)]!.at, Number(far), piece === 'mark' ? 4 : piece === 'lamp' ? 3 : 0.8)
  }
  if (kind === 'stub') { const t = road!.stubs![n]!, line = [...road!.lines].sort((a, b) => offLine(a, t.at).d - offLine(b, t.at).d)[0]!, up = -Number(off ?? 0); if (up > 0) return toward({ x: t.at.x + t.out.x * up, z: t.at.z + t.out.z * up }, { x: t.at.x + t.out.x * t.far, z: t.at.z + t.out.z * t.far }, 1.2); return toward(pointAlong(line, offLine(line, t.at).along - Number(off ?? 0)).at, { x: t.at.x + t.out.x * t.far, z: t.at.z + t.out.z * t.far }, 1.4) }
  if (kind === 'jeep') {
    // By the door of the road's jeep, and `wreck:N` by a wreck of it.
    const j = road!.jeeps[0]!, [sn, cs] = [Math.sin(j.yaw), Math.cos(j.yaw)], put = (ahead: number, right: number): P => ({ x: j.at.x - sn * ahead + cs * right, z: j.at.z - cs * ahead - sn * right })
    return toward(put(-0.25, -2.1), put(-0.25, 0), 1.2)
  }
  if (kind === 'wreck') return fromAfar(land.things.filter((t) => t.asset === 'prop.jeep')[n]!.at, Number(off ?? 3.4), 1)
  if (kind === 'end') {
    // What reaches into a walk, its painted end toward him, from so far off along it.
    const all = land.stands.filter((q) => q.end !== undefined)
    return fromAfar(all[(n * 7) % all.length]!.at, Number(off ?? 8), 0.9)
  }
  if (kind === 'stall') {
    // Before its half door, and from the door over its floor.
    const h = level.rooms!.flatMap((r) => r.pens).find((q) => q.stall !== undefined)!, { at, inside, outside } = h.gate, k = n === 0 ? 2.2 : -0.6
    return toward({ x: at.x + (outside.x - inside.x) * k, z: at.z + (outside.z - inside.z) * k }, h.bed!, n === 0 ? 1.6 : 0.6)
  }
  if (kind === 'post') {
    const all = (level.own?.passing ?? []).flatMap((c) => [...c.stations, ...c.masts].map((s) => ({ c, s }))), { c, s } = all[n]!, [far = 18, on] = (off ?? '18').split(',')
    if (on === undefined) return fromAfar(s.at, Number(far), 4)
    // Beside it, and out along its cable.
    const next = [...c.path].sort((p, q) => Math.abs(Math.hypot(p.x - s.at.x, p.z - s.at.z) - 90) - Math.abs(Math.hypot(q.x - s.at.x, q.z - s.at.z) - 90))[0]!, l = Math.hypot(next.x - s.at.x, next.z - s.at.z), back = Number(far)
    return toward({ x: s.at.x - ((next.x - s.at.x) / l) * back + 3, z: s.at.z - ((next.z - s.at.z) / l) * back }, next, 9)
  }
  if (kind === 'mark') return fromAfar(land.stands.filter((s) => s.kind === 'mark')[n]!.at, Number(off ?? 45), 4)
  const slope = (p: P): P => ({ x: surfaceAt(g, p.x - 1.2, p.z) - surfaceAt(g, p.x + 1.2, p.z), z: surfaceAt(g, p.x, p.z - 1.2) - surfaceAt(g, p.x, p.z + 1.2) })
  if (kind === 'smoke') {
    // The Nth smoke over a road's far end (516), from FAR metres short of it along its arm.
    const s = smokeOver(road!)[n]!, far = Number(off ?? 90), end = road!.ends.slice(1)[n]!, line = road!.lines[Math.min(n, road!.lines.length - 1)]!
    const from = pointAlong(line, Math.max(5, offLine(line, end.at).along - far)).at
    return toward(from, s.at, 9)
  }
  if (kind === 'shore') {
    // The Nth water the land ends at (493), from the bank FAR metres short of where it holds him, straight out over it.
    const w = land.ways.filter((x) => x.deep !== undefined)[n]
    if (w === undefined) throw new Error('no such shore')
    const k = Math.floor(w.at.length / 2), [a, b, q] = [w.at[k - 1]!, w.at[k + 1]!, w.at[k]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), back = w.half - 0.9 + Number(off ?? 0)
    const sides = [1, -1].map((s) => ({ x: q[0] - ((b[1] - a[1]) / l) * s * back, z: q[1] + ((b[0] - a[0]) / l) * s * back })), near = (p: { x: number; z: number }): number => Math.min(...land.runs.filter((r) => r.kind === 'deep').map((r) => Math.hypot(r.a.x - p.x, r.a.z - p.z)))
    return toward(sides.sort((x, y) => near(x) - near(y))[0]!, { x: q[0], z: q[1] }, 1.2)
  }
  const steep = land.stands.filter((s) => s.kind === kind).map((s) => ({ s, down: slope(s.at) })).sort((a, b) => Math.hypot(b.down.x, b.down.z) - Math.hypot(a.down.x, a.down.z))
  const { s, down } = steep[n]!, l = Math.max(0.01, Math.hypot(down.x, down.z)), far = Number(off ?? 5)
  return toward({ x: s.at.x + (down.x / l) * far + 0.6, z: s.at.z + (down.z / l) * far }, s.at, 0.6)
}
function stood(e: Eye): BreachAct {
  const b = act.breach, tick = Math.max(b.tick, 200 * TICK_HZ) as Tick
  return { ...act, breach: { ...b, tick, opening: null, map: b.map ?? pickUpMap(level, tick), ...(flags.has('struck') && b.mapNight !== undefined ? { mapNight: { ...b.mapNight, shutRoads: (road?.stubs ?? []).map((_, i) => i) } } : {}), player: { ...b.player, at: { x: e.x, z: e.z }, feet: groundAt(level, e), yaw: e.yaw, pitch: e.pitch, inside: null, underground: null }, ...(flags.has('one') ? { actors: b.actors.map((x, i) => (i === b.actors.findIndex((q) => q.kind === flags.get('one')) ? { ...x, at: { x: e.x - Math.sin(e.yaw) * Number(flags.get('off') ?? 9), z: e.z - Math.cos(e.yaw) * Number(flags.get('off') ?? 9) }, facing: e.yaw + Math.PI } : { ...x, mode: 'dead' as const, at: { x: 2, z: 2 } })) } : {}), ...(flags.has('no-actors') ? { actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: 2, z: 2 } })) } : {}) } }
}
/** The park a night carries for its paper has typed arrays, which JSON makes objects of: the page takes plain ones as well. */
const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v)
const served = join(root, 'dist', 'look-states'), name = flags.get('states') ?? `leg-${seed}-${leg}`
await mkdir(served, { recursive: true })
if (flags.has('states')) await writeFile(join(served, `${name}.json`), JSON.stringify(stood(eyeOf(eyes[0]!)), plain))
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    if (flags.has('lit')) await page.addInitScript(() => { Object.assign(window, { __fpLit: true }) })
    if (!flags.has('map')) await page.addInitScript(() => { Object.assign(window, { __fpNoHeld: true }) })
    for (const [i, spec] of eyes.entries()) {
      let eye: Eye
      const paper = flags.has('map') || spec.endsWith('+map')
      try { eye = eyeOf(spec.replace('+map', '')) } catch { console.log(`${i} ${spec}: none here`); continue }
      await mkdir(served, { recursive: true })
      await writeFile(join(served, `${name}-${i}.json`), JSON.stringify(stood(eye), plain))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${name}-${i}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate((e) => { ;(window as unknown as { __fpEye?: unknown }).__fpEye = e; window.__dino!.step(1 / 30); window.__dino!.step(0) }, eye)
      // The boards' letters are the map's own type, fetched as it is.
      await page.waitForTimeout(1500)
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
      if (paper) {
        await page.evaluate(() => { Object.assign(window, { __fpNoHeld: false }) })
        // The sheet is printed between frames; until it is, he holds an unprinted one.
        for (let k = 0; k < 900 && !(await page.evaluate((n) => '__paperLook' in window && ((window as unknown as { __paperDone?: number[] }).__paperDone ?? []).length >= n, road === undefined ? 2 : 1)); k++) { await page.evaluate(() => window.__dino!.step(0)); await page.waitForTimeout(500) }
        const near = (flags.get('map') ?? '').split(',').map(Number)
        await page.evaluate(() => { window.__dino!.act({ hold: { map: true } }); for (let k = 0; k < 30; k++) window.__dino!.step(1 / 30) })
        if (near.length === 2) await page.evaluate(([x, y]) => { (window as unknown as { __paperLook(c: unknown): void }).__paperLook({ x, y, lean: 1 }); for (let k = 0; k < 5; k++) window.__dino!.step(1 / 30) }, near)
      }
      await page.screenshot({ path: join(out, `${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
      console.log(`${i} ${spec} at ${eye.x.toFixed(1)},${eye.z.toFixed(1)}: calls ${cost?.calls} triangles ${cost?.triangles}`)
      if (flags.has('marks')) console.log(land.stands.filter((s) => s.kind === 'mark').map((s) => `${s.look?.of ?? s.of} ${s.at.x.toFixed(0)},${s.at.z.toFixed(0)} ${Math.hypot(s.at.x - eye.x, s.at.z - eye.z).toFixed(0)} m`).sort((a, b) => Number(/ (\d+) m/.exec(a)![1]) - Number(/ (\d+) m/.exec(b)![1])).slice(0, 3).join('; '))
      if (flags.has('ask')) { const [u, v] = flags.get('ask')!.split(',').map(Number) as [number, number]; console.log((await page.evaluate(([a, b]) => (window as unknown as { __fpAt: (u: number, v: number) => string[] }).__fpAt(a!, b!), [u, v])).slice(0, 5).join('\n')) }
      if (cost && flags.has('meshes')) console.log('   ', Object.entries(cost.meshes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))
    }
  })
}
