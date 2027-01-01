// Pictures of the ways down to a keepers' room (breach/waysDown.ts) as he comes to them, each from so many metres: for before and after, and for those who are to say what they see.
//
//   pnpm vite build
//   ISLES=... node tools/play/waysDownShots.ts OUT [--isles=sensible:10,sensible:6] [--of=round,bars,door,station,feed,nest,nets,tunnel,small,hall] [--metres=10,30] [--jobs=3] [--size=720x405] [--second=200] [--legs=townroad]
//
// Of each kind the first on those islands (tunnelDoors.ts `keptIsle`) before which there is room: he stands so far off in front of it, nobody else is alive, and looks at the floor before it. `small`: the small door of a pen's great gate from inside that pen; `hall`: from a
// hall's terminal the door he came in by, and another. Of those with a board (`door`, `tunnel`) one from four metres besides, KIND-4: whether that is read. The trough from seven for ten: an animal of the stables stands between. OUT/KIND-METRES.png, and OUT/places.txt says where each is. `--places=OUT/places.json` takes the same places again in another checkout.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PenId, Tick } from '../../src/contract/ids.ts'
import { waysDown } from '../../src/core/breach/waysDown.ts'
import { depthUnder, onFoot } from '../../src/core/breach/roomPlace.ts'
import { FLOOR_Y } from '../../src/core/view/roomPieces.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { driveBuild, root } from '../drive.ts'
import { legsOfIsle } from './islandLegs.ts'
import { stoodAt } from './getsOff.ts'
import { keptIsle } from './tunnelDoors.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const out = process.argv[2]!, [width, height] = arg('size', '720x405').split('x').map(Number) as [number, number], METRES = arg('metres', '10,30').split(',').map(Number)
interface Shot { readonly name: string; readonly isle: string; readonly leg: string; readonly eye: { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly pitch: number }; readonly feet: number; /** He is under the ground, by this way of the hall's. */ readonly under?: number }

/** A place `metres` off from which one looks at `at`, as near as may be to straight before it: on ground a person stands on, or in the tunnel it is in. */
function before(act: BreachAct, at: Vec2 & { readonly y: number }, outward: Vec2, metres: number, below: boolean): (Vec2 & { readonly y: number }) | null {
  const { level } = act, seen = { ...at, y: at.y + 1.1 }, eye = (p: Vec2 & { readonly y: number }): Vec2 & { y: number } => ({ ...p, y: p.y + PLAYER.eyeHeight })
  if (below) {
    const on = level.land!.below!.tunnels.flatMap((t) => Array.from({ length: 9 }, (_, i) => i / 8).map((s) => ({ x: t.a[0] + (t.b[0] - t.a[0]) * s, z: t.a[1] + (t.b[1] - t.a[1]) * s, y: t.a[2] + (t.b[2] - t.a[2]) * s }))).filter((p) => clear(level, eye(p), seen))
    return on.sort((a, b) => Math.abs(distance(a, at) - metres) - Math.abs(distance(b, at) - metres))[0] ?? null
  }
  const yaw = Math.atan2(outward.x, outward.z), tries = [0, 1, -1, 2, -2, 3, -3, 4, -4].flatMap((k) => [0, 2, -2].map((d) => { const a = yaw + (k * Math.PI) / 14, p = { x: at.x + Math.sin(a) * (metres + d), z: at.z + Math.cos(a) * (metres + d) }; return { ...p, y: groundAt(level, p) } }))
  return tries.find((p) => nodeNear(netOf(level), 'person', p, 1) !== -1 && clear(level, eye(p), seen)) ?? null
}
function shotsOf(act: BreachAct, isle: string, leg: string, wants: Set<string>): Shot[] {
  const { level } = act, got: Shot[] = []
  const take = (kind: string, at: Vec2 & { readonly y: number }, outward: Vec2, below: boolean, metres = METRES, /** So high over it he looks. */ over = 1.1): void => {
    if (!wants.has(kind)) return
    // On the nets over the gorge there is no ground thirty metres before them.
    const from = metres.map((m) => before(act, at, outward, m, below)).map((p, i) => (p === null || Math.abs(distance(p, at) - metres[i]!) > 0.3 * metres[i]! + 1 ? null : p))
    if (kind === 'nets' ? from.every((p) => p === null) : from.includes(null)) return
    wants.delete(kind)
    from.forEach((p, i) => {
      if (p === null) return
      const d = distance(p!, at), y = p!.y + PLAYER.eyeHeight; got.push({ name: `${kind}-${metres[i]}`, isle, leg, feet: p!.y, eye: { x: p!.x, y, z: p!.z, yaw: Math.atan2(-(at.x - p!.x), -(at.z - p!.z)), pitch: Math.atan2(at.y + (metres[i]! < 5 ? over : 1.1) - y, d) } }) })
  }
  for (const d of waysDown(level)) take(d.is, { ...add(d.at, scale(d.out, 0.6)), y: d.floor }, d.out, d.is === 'tunnel', d.is === 'tunnel' ? [4, ...METRES] : d.is === 'door' ? [4, ...METRES] : d.is === 'feed' ? METRES.map((m) => (m === 10 ? 7 : m)) : METRES, d.is === 'door' ? 2.9 : 1.3)
  for (const h of level.rooms?.[0]?.pens ?? []) if (h.front !== undefined) { const g = onFoot(h), q = { ...g.inside, y: groundAt(level, g.inside) }; take('small', q, scale(forward(g.facing), -1), false, [8, 20]) }
  // `hall`: from the terminal of the hall to the door he came in by, and to another.
  const room = level.rooms?.[0]
  if (wants.has('hall') && room !== undefined && room.ways.length > 1 && room.ways.every((w) => w.own === undefined)) {
    wants.delete('hall')
    const floor = FLOOR_Y - depthUnder(level, room), from = add(room.lever.at, scale(forward(room.lever.facing), -1)), y = floor + PLAYER.eyeHeight
    room.ways.slice(0, 2).forEach((w, i) => got.push({ name: `hall-${i}`, isle, leg, feet: 0, under: room.ways[0]!.id, eye: { x: from.x, y, z: from.z, yaw: Math.atan2(-(w.mouth.x - from.x), -(w.mouth.z - from.z)), pitch: 0.05 } }))
  }
  return got
}

if (process.argv.includes('--draw')) {
  const [part, of] = arg('part', '0/1').split('/').map(Number) as [number, number], shots = (JSON.parse(readFileSync(join(out, 'places.json'), 'utf8')) as Shot[]).filter((_, i) => i % of === part), served = join(root, 'dist', 'look-states')
  mkdirSync(served, { recursive: true })
  await driveBuild(900, async (page, url) => {
    await page.setViewportSize({ width, height })
    for (const s of shots) {
      const act = deserialize(readFileSync(join(out, `${s.isle.replace(':', '-')}-${s.leg.replace(/[^a-z0-9]/g, '_')}.v8`))) as BreachAct, stood = stoodAt(act, s.eye, s.eye.yaw, s.feet), tick = Math.max(stood.breach.tick, Number(arg('second', '200')) * TICK_HZ) as Tick
      writeFileSync(join(served, `down-${s.name}.json`), JSON.stringify({ ...stood, breach: { ...stood.breach, tick, player: { ...stood.breach.player, pitch: s.eye.pitch, ...(s.under === undefined ? {} : { underground: s.under as PenId }) } } }))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/down-${s.name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate((e) => { Object.assign(window, { __fpEye: e }); window.__dino!.step(1 / 30); window.__dino!.step(0) }, s.eye)
      await page.waitForTimeout(600)
      const shown = await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0); return { picture: document.querySelector('canvas')!.toDataURL('image/png'), cost: (window as unknown as { __fpCost(): { calls: number; triangles: number } }).__fpCost() } })
      writeFileSync(join(out, `${s.name}.png`), Buffer.from(shown.picture.split(',')[1]!, 'base64'))
      console.log(`${s.name}: ${s.isle} ${s.leg} ${s.eye.x.toFixed(1)},${s.eye.z.toFixed(1)}, ${shown.cost.calls} calls, ${shown.cost.triangles} triangles`)
    }
  })
} else {
  mkdirSync(out, { recursive: true })
  const given = arg('places', ''), wants = new Set(arg('of', 'round,bars,door,station,feed,nest,nets,tunnel,small,hall').split(',')), file = (s: Pick<Shot, 'isle' | 'leg'>): string => join(out, `${s.isle.replace(':', '-')}-${s.leg.replace(/[^a-z0-9]/g, '_')}.v8`)
  const isle = arg('find', '')
  if (isle !== '') {
    // One island: its zones laid, and what of each kind is on it (or the ground of the places given) written down.
    const [builder, seed] = isle.split(':') as [string, string], its = given === '' ? [] : (JSON.parse(readFileSync(given, 'utf8')) as Shot[]).filter((s) => s.isle === isle && wants.has(s.name.split('-')[0]!)), found: Shot[] = []
    for (const [leg, lay] of legsOfIsle(await keptIsle(Number(seed), builder))) {
      if (leg.startsWith('road') || (given === '' ? wants.size === 0 || !leg.startsWith(arg('legs', '')) : !its.some((s) => s.leg === leg))) continue
      const act = lay(), mine = given === '' ? shotsOf(act, isle, leg, wants) : its.filter((s) => s.leg === leg)
      found.push(...mine)
      if (mine.length > 0) writeFileSync(file(mine[0]!), serialize(act))
    }
    writeFileSync(join(out, `found-${isle.replace(':', '-')}.json`), JSON.stringify(found))
  } else {
    if (!existsSync(join(root, 'dist', 'index.html'))) throw new Error('pnpm vite build first')
    const also = process.argv.slice(3).filter((a) => a.startsWith('--')), run = (args: readonly string[]): Promise<void> => new Promise((done) => { spawn(process.execPath, [import.meta.filename, out, ...also, ...args], { stdio: 'inherit', env: { ...process.env, DRIVE_NO_BUILD: '1' } }).on('close', () => done()) })
    const isles = given === '' ? arg('isles', 'sensible:10,sensible:6').split(',') : [...new Set((JSON.parse(readFileSync(given, 'utf8')) as Shot[]).map((s) => s.isle))]
    await Promise.all(isles.map((i) => run([`--find=${i}`])))
    // Of each kind those of the first island that has it.
    const all = isles.map((i) => JSON.parse(readFileSync(join(out, `found-${i.replace(':', '-')}.json`), 'utf8')) as Shot[]), kind = (s: Shot): string => s.name.split('-')[0]!, shots = given !== '' ? all.flat() : [...wants].flatMap((k) => all.map((f) => f.filter((s) => kind(s) === k)).find((f) => f.length > 0) ?? [])
    writeFileSync(join(out, 'places.json'), JSON.stringify(shots))
    const none = [...wants].filter((k) => !shots.some((s) => kind(s) === k))
    if (none.length > 0) console.log(`none with room: ${none.join(', ')}`)
    const jobs = Math.min(Number(arg('jobs', '3')), shots.length)
    await Promise.all(Array.from({ length: jobs }, (_, i) => run(['--draw', `--part=${i}/${jobs}`])))
  }
}
