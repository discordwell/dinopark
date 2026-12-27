// How long one who goes straight over the open land of a road of the night, from one gate to the lit letters of another, has nothing (R434; playtest far-11: "65 s, NOTHING happens", "50 s, nothing; third time the same yawn").
//
//   node tools/play/openLand.ts [--islands=1-12] [--jobs=3] [--bare] [--rows]        ISLES: a folder islands are kept in
//
// On every road of each island he walks from each of its gates to each gate it leads to, straight and round what stops him, at a walk, looking where he goes. Written down as he goes: whatever is new to him,
// - seen: within `SEEN` metres, in his picture, nothing before it: by its own light, or half of its height clear of the ground and the growth behind it, before the sky; else no sooner than from eight metres (looked at on the page: 13 m off
//   before a bank a scarecrow is black on black);
// - heard: within its own earshot and no farther than `HEARD`;
// - sky: what stands up over the ground behind it, within `SKY`.
// One of a kind is new once a walk. What grows or lies there by itself (a rock, a thicket, a tree, a ring of either, a pool) is never new, nor what the people of an area stacked or left lying in place of one (far-11 went by seven of
// those in his minute of nothing and wrote none of them down), and no hunter is counted: it is the quiet walk that is measured. A stretch is the time
// from one such moment to the next, the last of them to the gate's own lamps. `--bare`: without what R434 lays. `--rows`: each walk with its longest stretch and what stood at its ends.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { BreachLevel } from '../../src/contract/level.ts'
import { FIELD_KINDS, type FieldKind, type Goal } from '../../src/contract/journey.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { AT_LIGHTS } from '../../src/core/data/journey.ts'
import { WILD_PLACES } from '../../src/core/data/wild.ts'
import { FIELD_MAKES } from '../../src/core/data/field.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { PERSON, netOf, walksStraight, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { legsOfIsle } from './islandLegs.ts'
import { seesIt, shownBy } from '../../src/core/journey/fieldPlaces.ts'
import { metresOf, offLine, pointAlong } from '../../src/core/journey/roadLine.ts'

const SEEN = 25, HEARD = 60, SKY = 60, CONE = Math.cos((46 * Math.PI) / 180), STEP = 1.5

/** Something one can come upon: what it is, where, how high, and from how far it is heard. `own`: its colliders, which hide nothing of it. */
export interface Thing { readonly what: string; readonly at: Vec2; readonly high: number; readonly lit?: true; readonly heard?: number; readonly own?: string; readonly reach?: number }
export interface Moment { readonly s: number; readonly what: string; readonly how: 'seen' | 'heard' | 'sky' | 'on' }
export interface Walk { readonly from: string; readonly to: string; readonly seconds: number; readonly moments: readonly Moment[]; readonly places: readonly Vec2[]; readonly stretches: readonly { readonly seconds: number; readonly from: string; readonly to: string; readonly at: Vec2 }[] }

/** Everything on a road that is something, and not only ground. */
export function thingsOf(level: BreachLevel): Thing[] {
  const land = level.land!, road = level.road!, out: Thing[] = []
  for (const s of land.stands) {
    if (s.kind === 'place') out.push({ what: s.place!, at: s.at, high: WILD_PLACES[s.place!].top, own: `land:${s.id}`, reach: s.radius, ...(s.lamp ? { lit: true as const } : {}) })
    else if (s.kind === 'mark') out.push({ what: `mark ${s.look?.of ?? s.of}`, at: s.at, high: 5, own: `land:${s.id}`, reach: s.radius, ...(s.lamp ? { lit: true as const } : {}) })
  }
  for (const f of level.finds ?? []) out.push({ what: f.kind, at: f.at, high: 1.2, lit: true, own: 'find:', ...(f.kind in AT_LIGHTS.heard ? { heard: AT_LIGHTS.heard[f.kind as keyof typeof AT_LIGHTS.heard].metres } : {}) })
  for (const j of road.jeeps) out.push({ what: 'jeep', at: j.at, high: 1.7, lit: true, heard: 40, reach: 2.2 })
  for (const t of land.things) if (t.asset === 'prop.jeep' || t.asset === 'prop.carcass') out.push({ what: t.asset === 'prop.jeep' ? 'wreck' : 'carcass', at: t.at, high: t.asset === 'prop.jeep' ? 1.5 : 0.5, reach: 2.2 })
  for (const s of level.stations) out.push({ what: 'hut', at: cellCentreWorld(s.cell, level.cellWorldMetres), high: 3, lit: true, own: 'station', reach: 3 })
  for (const p of road.posts) out.push({ what: 'signpost', at: p.at, high: 2.4 })
  for (const t of road.turns ?? []) out.push({ what: `letters ${t.arm}`, at: t.at, high: 3.5, lit: true, own: 'road:turn' })
  for (const g of road.shut ?? []) out.push({ what: `gate of ${g.area}`, at: g.at, high: 5, own: 'road:shut', reach: 8 })
  for (const c of land.crossings) if (c.kind === 'deck') out.push({ what: c.id.startsWith('road:') ? 'bridge' : 'plank', at: { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, high: 0.8 })
  for (const t of road.field?.things ?? []) { const m = FIELD_MAKES[t.kind]; out.push({ what: t.kind, at: t.at, high: m.high, own: 'field:', reach: Math.min(2, m.radius), ...(m.sound === undefined ? {} : { heard: m.sound.metres }) }) }
  for (const h of road.field?.his ?? []) out.push({ what: `his ${h.saddled === true ? 'saddled ' : ''}${h.species}`, at: h.at, high: 2.6, reach: 1.5, own: 'field:' })
  const wild = level.animals.find((a) => (a.pen as number) === 990)
  if (wild !== undefined && wild.cells[0] !== undefined) out.push({ what: `wild ${wild.species}`, at: cellCentreWorld(wild.cells[0], level.cellWorldMetres), high: 3, reach: 4 })
  return out
}

/** Him on his way from one gate to another, a place every `STEP` metres. */
export function wayOf(level: BreachLevel, a: Vec2, b: Vec2): Vec2[] {
  const spot = (p: Vec2) => ({ x: p.x, z: p.z, y: groundAt(level, p) }), way = wayBetween(level, PERSON, spot(a), spot(b))
  if (way === null) return []
  // The net's way goes from corner to corner of its own grid: pulled taut, as one goes who has the letters before him.
  const net = netOf(level), pulled = (of: readonly Vec2[]): Vec2[] => { const got = [of[0]!]; for (let i = 0; i < of.length - 1;) { let n = Math.min(of.length - 1, i + 24); while (n > i + 1 && !walksStraight(net, PERSON, spot(of[i]!), spot(of[n]!))) n--; got.push(of[n]!); i = n } return got }
  let taut: Vec2[] = way.at.map(({ x, z }) => ({ x, z }))
  for (let turn = 0; turn < 4; turn++) { const long = metresOf(taut), n = Math.max(2, Math.round(long / (turn % 2 === 0 ? 11 : 7))); taut = pulled(Array.from({ length: n + 1 }, (_, i) => pointAlong(taut, (long * i) / n).at).reverse()) }
  const out: Vec2[] = []
  let left = 0
  for (let i = 1; i < taut.length; i++) {
    const [p, q] = [taut[i - 1]!, taut[i]!], long = distance(p, q)
    for (; left < long; left += STEP) out.push({ x: p.x + ((q.x - p.x) * left) / long, z: p.z + ((q.z - p.z) * left) / long })
    left -= long
  }
  return out
}

export function walkOf(level: BreachLevel, things: readonly Thing[], from: string, to: string, places: readonly Vec2[]): Walk {
  const land = level.land!, met = new Set<string>(), moments: Moment[] = [], at: Vec2[] = []
  const said = (s: number, what: string, how: Moment['how'], p: Vec2): void => { const key = `${how === 'heard' ? 'heard ' : ''}${what}`; if (met.has(key)) return; met.add(key); moments.push({ s, what, how }); at.push(p) }
  const water = land.ways.filter((w) => w.kind === 'stream' && !w.id.startsWith('stream:mere')).map((w) => ({ what: w.id === 'stream:0' ? 'river' : 'lake', half: w.half, line: w.at.map(([x, z]) => ({ x, z })) }))
  const roads = land.ways.filter((w) => w.id.startsWith('road:') && !w.id.includes('past')).map((w) => w.at.map(([x, z]) => ({ x, z })))
  const end = places.at(-1)!, prints = level.road!.field?.prints ?? [], shapes = level.road!.field === undefined ? [] : land.mounds.filter((m) => m.rise < 0 || m.rise > 3.5)
  // The letters he walks to, over the gate: whether the ground hides them from him.
  const shown = shownBy(land), letters = { x: end.x, z: end.z, y: groundAt(level, end) + 5.4 }, hides = (eye: Vec2 & { readonly y: number }): boolean => { const d = distance(eye, letters); for (let m = 2; m < d - 6; m += 2) { const t = m / d; if (groundAt(level, { x: eye.x + (letters.x - eye.x) * t, z: eye.z + (letters.z - eye.z) * t }) > eye.y + (letters.y - eye.y) * t) return true } return false }
  let lost = false
  for (let i = 0; i < places.length; i++) {
    const p = places[i]!, s = (i * STEP) / PLAYER.walk, on = places[Math.min(places.length - 1, i + 8)]!, eye = { x: p.x, z: p.z, y: groundAt(level, p) + PLAYER.eyeHeight }
    const [dx, dz] = distance(on, p) < 0.5 ? [0, 1] : [(on.x - p.x) / distance(on, p), (on.z - p.z) / distance(on, p)]
    for (const w of water) if (offLine(w.line, p).d < w.half + 7) said(s, w.what, 'on', p)
    if (prints.some((q) => distance(q.at, p) < 3.2)) said(s, 'tracks', 'on', p)
    // What the land does counts where it does it: down where the letters are gone, and as they are there again; up on a rise with them before him.
    for (const m of shapes) if (distance(m.at, p) < m.radius * 0.8 && distance(end, p) > 40) { const gone = hides(eye); if (m.rise < 0 && gone) { lost = true; said(s, 'down, the letters gone', 'on', p) } else if (m.rise > 0 && !gone && distance(m.at, p) < m.radius * 0.5) said(s, 'a rise', 'on', p) }
    if (lost && !hides(eye)) { lost = false; said(s, 'the letters again', 'on', p) }
    if (i > 12) for (const r of roads) if (offLine(r, p).d < 3.4) said(s, 'the road', 'on', p)
    for (const t of things) {
      const d = distance(t.at, p)
      if (d > Math.max(SKY, HEARD) + 1) continue
      if (t.heard !== undefined && d <= Math.min(HEARD, t.heard)) said(s, t.what, 'heard', p)
      if (met.has(t.what) || d > SKY) continue
      // In his picture; what he all but stands at he has seen.
      if (d > 3 + (t.reach ?? 0) && ((t.at.x - p.x) * dx + (t.at.z - p.z) * dz) / d < CONE) continue
      const off = d - (t.reach ?? 0), near = off <= SEEN
      if ((near || t.high >= 3) && seesIt(shown(eye, t.at, t.high, Math.min(3, t.reach ?? 0)), off, t.lit === true) && clear(level, eye, { x: t.at.x, z: t.at.z, y: groundAt(level, t.at) + t.high * 0.85 }, t.own)) said(s, t.what, near ? 'seen' : 'sky', p)
    }
    if (distance(p, end) < SEEN) { moments.push({ s, what: 'the gate', how: 'seen' }); at.push(p); break }
  }
  const marks = [{ s: 0, what: 'sets out', at: places[0]! }, ...moments.map((m, i) => ({ s: m.s, what: m.what, at: at[i]! }))]
  return { from, to, seconds: moments.at(-1)?.s ?? 0, moments, places, stretches: marks.slice(1).map((m, i) => ({ seconds: m.s - marks[i]!.s, from: marks[i]!.what, to: m.what, at: marks[i]!.at })) }
}

/** Every such walk on a road. */
export function walksOver(level: BreachLevel): Walk[] {
  const road = level.road!, things = thingsOf(level), inside = (i: number): Vec2 => { const e = road.ends[i]!; return { x: e.at.x - Math.sin(e.yaw) * 6, z: e.at.z - Math.cos(e.yaw) * 6 } }
  return road.ends.flatMap((a, i) => road.ends.flatMap((b, j): Walk[] => {
    if (i === j || b.to === null) return []
    const places = wayOf(level, inside(i), inside(j))
    return places.length === 0 ? [] : [walkOf(level, things, a.to ?? road.spec.from, b.to, places)]
  }))
}

/** One of so many, by size. */
const of = (all: readonly number[], share: number): number => [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * share))] ?? 0
export interface Row { readonly island: number; readonly leg: string; readonly walks: readonly Walk[] }
export function table(rows: readonly Row[]): string {
  const line = (name: string, walks: readonly Walk[]): string => {
    const long = walks.map((w) => Math.max(...w.stretches.map((s) => s.seconds))), all = walks.flatMap((w) => w.stretches.map((s) => s.seconds)), time = all.reduce((n, s) => n + s, 0), over = (n: number): number => all.filter((s) => s > n).reduce((t, s) => t + s, 0)
    return `${name.padEnd(16)} ${String(walks.length).padStart(4)} ${of(walks.map((w) => w.seconds), 0.5).toFixed(0).padStart(6)} s ${of(long, 0.5).toFixed(0).padStart(8)} ${of(long, 0.9).toFixed(0).padStart(6)} ${Math.max(...long).toFixed(0).padStart(6)} ${`${Math.round((100 * long.filter((s) => s > 25).length) / walks.length)}%`.padStart(9)} ${`${Math.round((100 * all.filter((s) => s < 15).length) / all.length)}%`.padStart(9)} ${`${Math.round((100 * over(15)) / time)}%`.padStart(9)} ${`${Math.round((100 * over(25)) / time)}%`.padStart(9)}`
  }
  const legs = [...new Set(rows.map((r) => r.island))].map((i) => line(`island ${i}`, rows.filter((r) => r.island === i).flatMap((r) => r.walks)))
  return ['road of          walks  a walk   longest: half, 9 of 10, most   over 25  stretches  time in   time in', '                                                              in it     < 15 s    > 15 s    > 25 s', ...legs, line('all', rows.flatMap((r) => r.walks))].join('\n')
}

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or, has = (name: string): boolean => process.argv.includes(`--${name}`)
/** An island of the scripted player, as islandLegs.ts plays it, kept. */
export function isleKept(seed: number): Isle {
  const dir = process.env.ISLES, days = [9, 24, 16][seed % 3]!, file = `${dir}/legs-${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

if (process.argv[1]?.endsWith('openLand.ts')) {
  if (has('one')) {
    const island = Number(arg('islands', '1')), met: FieldKind[] = []
    // What he comes by on his way to the first gate a road leads to.
    const had = (road: BreachLevel, to: Goal): readonly FieldKind[] => { const w = walksOver(road).find((x) => x.from === road.road!.spec.from && x.to === to), by = (road.road!.field?.things ?? []).filter((t) => w?.places.some((p) => distance(p, t.at) <= 14) === true).map((t) => t.kind); met.push(...by); return by }
    for (const [leg, lay] of legsOfIsle(isleKept(island), { bare: has('bare'), had })) if (leg.startsWith('road')) {
      const from = performance.now(), { level } = lay(), laid = performance.now() - from
      console.error(`${island} ${leg}: laid in ${(laid / 1000).toFixed(1)} s; ${(level.road!.field?.things ?? []).map((t) => t.kind).join(', ')}; his: ${(level.road!.field?.his ?? []).map((h) => `${h.name} the ${h.species}`).join(', ')}; ${level.road!.field?.prints.length ?? 0} prints; ${level.land!.mounds.length} mounds`)
      console.log(`ROW ${JSON.stringify({ island, leg, walks: walksOver(level).map((w) => ({ ...w, places: [] })) })}`)
    }
    const often = FIELD_KINDS.map((k) => met.filter((m) => m === k).length)
    console.error(`${island} a night by the first gate each time: ${met.length} of these things, ${often.filter((n) => n > 0).length} kinds, the oftenest ${Math.max(...often)} times`)
  } else {
    const [a, b] = arg('islands', '1-12').split('-').map(Number) as [number, number?], todo = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), rows: Row[] = []
    await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
      for (let n = todo.shift(); n !== undefined; n = todo.shift()) {
        const child = spawn(process.execPath, [import.meta.filename, '--one', `--islands=${n}`, ...(has('bare') ? ['--bare'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d) => { out += d })
        await new Promise((done) => child.on('close', done))
        for (const l of out.split('\n')) if (l.startsWith('ROW ')) rows.push(JSON.parse(l.slice(4)) as Row)
      }
    }))
    rows.sort((x, y) => x.island - y.island)
    if (has('rows')) for (const r of rows) for (const w of r.walks) { const l = w.stretches.reduce((m, s) => (s.seconds > m.seconds ? s : m)); console.log(`${r.island} ${r.leg}: ${w.from} to ${w.to}, ${w.seconds.toFixed(0)} s; longest ${l.seconds.toFixed(0)} s from ${l.from} (${l.at.x.toFixed(0)}, ${l.at.z.toFixed(0)}) to ${l.to}; ${w.moments.map((m) => `${m.s.toFixed(0)} ${m.how === 'heard' ? 'hears ' : ''}${m.what}`).join(', ')}`) }
    console.log(table(rows))
  }
}
