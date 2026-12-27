// Usage: node tools/look/field-frames.ts OUT --night=FILE | --isle=SEED/LEG [--from=x,z] --to=GOAL [--many=6] [--only=his,gate] [--near=13] [--bare] [--size=800x500]
// What one sees who goes straight over the open land of a road of the night to the lit letters of a land (R434): of the walk tools/play/openLand.ts measures, a picture at each of `many` moments spread over it, some steps on from where he
// first has what is there, with that before him; at every one the seconds he has walked. FILE: a player's kept night (SAVE{...}END, or its JSON), whose road is laid anew with what the open land has; LEG: 1 the road out of the landing, 2 the
// next and so on. `--only`: those alone whose name begins so (`his`, `down`, `a rise`, `tracks`, or a kind). `--bare`: the same places without it. Every hunter is dead.
import { mkdirSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn } from '../../src/core/keep/nightKeep.ts'
import { roadFrom } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { driveBuild, root } from '../drive.ts'
import { legsOfIsle } from '../play/islandLegs.ts'
import { isleKept, thingsOf, walkOf, wayOf } from '../play/openLand.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'field-frames'), served = join(root, 'dist', 'look-states'), many = Number(flags.get('many') ?? 6), NEAR = Number(flags.get('near') ?? 13)
const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]

/** The road, with what the open land has and without. */
function roads(): { readonly full: BreachAct; readonly bare: BreachAct } {
  const file = flags.get('night')
  if (file !== undefined) {
    const s = readFileSync(file, 'utf8'), d = JSON.parse(s.includes('SAVE{') ? s.slice(s.indexOf('SAVE{') + 4, s.lastIndexOf('}END') + 1) : s) as Record<string, string>
    const { stands } = JSON.parse(d['dinopark.game']!) as { stands: { isle: string; night: string } }, { isle } = openIsle(stands.isle)!.run, j = journeyIn(stands.night, isle)!
    if (j.leg.kind !== 'road') throw new Error('that night stands in an area')
    const lay = (field: ReturnType<typeof roadFrom>['field']): BreachAct => layLeg(isle, { ...j, leg: { kind: 'road', road: { ...(j.leg as { readonly road: ReturnType<typeof roadFrom> }).road, field } } })
    return { full: lay(roadFrom(isle, j).field), bare: lay(undefined) }
  }
  const [seed, leg] = flags.get('isle')!.split('/').map(Number) as [number, number]
  const nth = (bare: boolean): BreachAct => { let n = 0; for (const [name, lay] of legsOfIsle(isleKept(seed), { bare, had: () => [] })) if (name.startsWith('road') && ++n === leg) return lay(); throw new Error(`no road ${leg}`) }
  return { full: nth(false), bare: nth(true) }
}
const { full, bare } = roads(), { level } = full, road = level.road!, shown = flags.has('bare') ? bare : full
const to = road.ends.find((e) => e.to === flags.get('to')) ?? road.ends[1]!, start = road.ends[0]!, from = flags.get('from')?.split(',').map(Number)
const a: Vec2 = from === undefined ? { x: start.at.x - Math.sin(start.yaw) * 6, z: start.at.z - Math.cos(start.yaw) * 6 } : { x: from[0]!, z: from[1]! }, b: Vec2 = { x: to.at.x - Math.sin(to.yaw) * 6, z: to.at.z - Math.cos(to.yaw) * 6 }
const places = wayOf(level, a, b), things = thingsOf(level), walk = walkOf(level, things, 'here', to.to!, places), field = new Set<string>([...road.field!.things.map((t) => t.kind), 'tracks', 'down, the letters gone', 'a rise'])
const only = flags.get('only')?.split(','), mine = walk.moments.filter((m) => m.how !== 'heard' && (only === undefined ? field.has(m.what) || m.what.startsWith('his ') : only.some((o) => m.what.startsWith(o))))
console.log(walk.moments.map((m) => `${m.s.toFixed(0)} ${m.how} ${m.what}`).join(', '))
// Of what is there as many as were asked for, his own first, then spread over the walk.
const first = mine.filter((m) => m.what.startsWith('his ')), rest = mine.filter((m) => !m.what.startsWith('his ')), left = Math.max(0, many - first.length)
const picked = [...first.slice(0, many), ...rest.filter((_, i) => rest.length <= left || Math.floor((i * left) / rest.length) !== Math.floor(((i - 1) * left) / rest.length))].slice(0, many).sort((p, q) => p.s - q.s)

const states = picked.map((m) => {
  const i0 = Math.round((m.s * 3) / 1.5), it = things.filter((t) => t.what === m.what && distance(t.at, places[Math.min(places.length - 1, i0)]!) < 70).sort((p, q) => distance(p.at, places[i0]!) - distance(q.at, places[i0]!))[0]
  // On from there till it is so near, what is low nearer, or as near as he comes to it.
  const near = it !== undefined && it.high < 1.5 && it.lit !== true ? NEAR * 0.55 : NEAR
  let i = i0
  if (it !== undefined) while (i + 1 < places.length && distance(it.at, places[i]!) > near + (it.reach ?? 0) && distance(it.at, places[i + 1]!) < distance(it.at, places[i]!)) i++
  const p = places[Math.min(i, places.length - 1)]!, on = places[Math.min(places.length - 1, i + 8)]!, way = Math.atan2(-(on.x - p.x), -(on.z - p.z)), eye = it === undefined ? way : Math.atan2(-(it.at.x - p.x), -(it.at.z - p.z)), turn = Math.atan2(Math.sin(eye - way), Math.cos(eye - way))
  const player = { ...shown.breach.player, at: p, feet: groundAt(shown.level, p), yaw: way + turn * 0.72, pitch: m.what === 'tracks' ? -0.24 : -0.02, underground: null, inside: null }
  const act = { ...shown, breach: { ...shown.breach, actors: shown.breach.actors.map((x) => (x.pack === null ? x : { ...x, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, map: shown.breach.map ?? pickUpMap(shown.level, shown.breach.tick), phase: 'crossing', armed: true, tick: tickOf(TICK_HZ * 20), player } } as BreachAct
  return { act, what: m.what, s: (i * 1.5) / 3, p }
})
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await mkdir(served, { recursive: true })
  for (const [n, s] of states.entries()) {
    await writeFile(join(served, `field-${n}.json`), JSON.stringify(s.act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/field-${n}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
    await page.waitForTimeout(2500)
    await page.evaluate(() => { window.__dino!.act({ hold: {} }); for (let k = 0; k < 75; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) })
    const cost = await page.evaluate(() => { const c = (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number>; each: Record<string, number> } }).__fpCost?.(); return c === undefined ? null : { calls: c.calls, triangles: c.triangles, field: c.meshes['prop.field'] ?? 0, theirs: Math.round(c.each['prop.field'] ?? 0) } })
    console.log(`${n} ${s.what} at ${s.p.x.toFixed(0)}, ${s.p.z.toFixed(0)}, ${s.s.toFixed(0)} s on: ${JSON.stringify(cost)}`)
    await page.screenshot({ path: join(out, `${String(n).padStart(2, '0')}-${s.what.replace(/[^a-z]+/g, '-')}.jpg`), type: 'jpeg', quality: 85, timeout: 300_000 })
  }
})
