// What he sees between the lamps (R416), from twelve places of far-10's night (see-places.ts), each at the same second, on the built page.
//   node tools/look/see.ts OUT [--only=NAME,NAME] [--size=800x500] [--also='LEG:X,Z>X,Z[,Y][@METRES][#NAME]'] [--no-keep] [--strip=NAME,NAME] [--moon[=DEGREES]] [--round=N] [--ask='NAME:X,Y;...']
// Writes OUT/NAME.png, the picture as the canvas has it, and, unless --no-keep, OUT/kept.json.gz: each frame as the night's last pass reads it (src/game/scene/keepFrame.ts),
// for tools/look/see-ways.ts, which tries other ways to light the dark on them with no game, and measures. Kept in two checkouts, before a change and after it, they are laid side by side there.
//   --also  more places: the leg's number in LEGS, from where to where he looks, that many metres over the ground there; `@`: a hunter so many metres on the way there
//   --moon   with the night's one tear in the cloud before him at each place (R424), half way through; so many degrees to the right of where he looks
//   --round  and N places more on each leg, along its walks and roads, wherever they lie: for tools/look/see-ways.ts --hangs
//   --ask    what is drawn at a point of a place's picture (as --hangs names it), nearest first; with --round those places alone are drawn
//   --strip  at these places three seconds of it too, OUT/strip-NAME-0.png to -9: he walks on and turns his head to the right and back. And how much of the picture changes from one frame to
//            the next, points of a hundred by more than one of the print's steps: as he stands still, as he turns half a degree a frame, as he walks
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { MOON } from '../../src/core/data/moon.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { driveBuild, root } from '../drive.ts'
import { LEGS, legOf } from './see-places.ts'

type P = readonly [x: number, z: number]
interface Place { readonly name: string; readonly leg: number; readonly from: P; readonly to: P; /** How far over the ground there he looks. */ readonly high?: number; /** One of the night's hunters stands across the way so many metres before him. */ readonly met?: number }
/** The places. The first five stand for far-10's pictures 2344, 2404, 2410, 2790 and 2850. */
export const PLACES: readonly Place[] = [
  { name: '01-kerb', leg: 2, from: [250, 275], to: [270, 300] },
  { name: '02-bed', leg: 2, from: [350, 345], to: [390, 362] },
  { name: '03-square', leg: 2, from: [400, 375], to: [372, 417] },
  { name: '04-hills', leg: 3, from: [440, 440], to: [484, 414] },
  { name: '05-road', leg: 3, from: [339, 244], to: [376, 310], met: 20 },
  { name: '06-shore', leg: 3, from: [215, 205], to: [203, 189] },
  { name: '07-lane', leg: 2, from: [225, 340], to: [255, 290] },
  { name: '08-landing', leg: 0, from: [425, 165], to: [455, 125] },
  { name: '09-stables', leg: 4, from: [170, 160], to: [240, 160], met: 20 },
  { name: '10-hatchery', leg: 6, from: [360, 231], to: [400, 231] },
  { name: '11-wood', leg: 0, from: [551, 413], to: [580, 400], met: 20 },
  { name: '12-town', leg: 7, from: [430, 237], to: [470, 248], met: 20 },
  // The middle of three walks of a minute and more on which far-10 saw nothing: along Tansy's fence, the road to the stables, the last one to THE ROAD.
  { name: 'walk-tansy', leg: 0, from: [262, 88], to: [205, 84] },
  { name: 'walk-road', leg: 3, from: [388, 328], to: [416, 356] },
  { name: 'walk-last', leg: 6, from: [130, 282], to: [60, 252], high: 4 },
  // And what is to stay as it is: a face beside the gun, and a lamp's own light.
  { name: 'face', leg: 0, from: [262, 88], to: [205, 84], met: 3 },
  { name: 'lamp', leg: 0, from: [210, 302], to: [240, 330] },
]
const SECOND = 200, HUNTERS: readonly Actor['kind'][] = ['velociraptor', 'dilophosaurus']

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'see')
const only = flags.get('only')?.split(',')
const also = (flags.get('also') ?? '').split(';').filter(Boolean).map((t, i): Place => {
  const [leg, rest] = t.split(':') as [string, string], [line, called] = rest.split('#') as [string, string?], [run, metres] = line.split('@') as [string, string?], [a, b] = run.split('>').map((q) => q.split(',').map(Number)) as [number[], number[]]
  return { name: called ?? `also-${String(i).padStart(2, '0')}`, leg: Number(leg), from: [a[0]!, a[1]!], to: [b[0]!, b[1]!], ...(b[2] === undefined ? {} : { high: b[2] }), ...(metres === undefined ? {} : { met: Number(metres) }) }
})
/** Along the walks and roads of a leg, evenly by their number: from the middle of one length of a way to where it goes on. */
const round = Array.from({ length: flags.has('round') ? LEGS.length : 0 }, (_, leg) => {
  const lengths = legOf(LEGS[leg]!).level.land!.ways.filter((w) => w.kind === 'walk' || w.kind === 'drive' || w.kind === 'track').flatMap((w) => w.at.slice(1).map((b, i) => [w.at[i]!, b] as const)).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5), n = Number(flags.get('round'))
  return Array.from({ length: n }, (_, k): Place => {
    const [a, b] = lengths[Math.floor(((k + 0.5) / n) * lengths.length)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), from: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    return { name: `round-${leg}-${String(k).padStart(2, '0')}`, leg, from, to: [from[0] + ((b[0] - a[0]) / l) * 30, from[1] + ((b[1] - a[1]) / l) * 30], high: 1.6 }
  })
}).flat()
const asked = new Map((flags.get('ask') ?? '').split(';').filter(Boolean).map((t) => { const [name, at] = t.split(':') as [string, string]; return [name, at.split(',').map(Number)] as const }))
const places = [...PLACES.filter((p) => only === undefined || only.includes(p.name)), ...also, ...round].filter((p) => asked.size === 0 || asked.has(p.name))

function stood({ leg, from: [x, z], to: [tx, tz], high = 1.2, met }: Place): { readonly act: BreachAct; readonly eye: { x: number; y: number; z: number; yaw: number; pitch: number }; readonly at: P | null } {
  const act = legOf(LEGS[leg]!), { level, breach: b } = act, land = level.land!, g = groundOf(land), feet = groundAt(level, { x, z }), y = feet + 1.62, l = Math.hypot(tx - x, tz - z)
  const eye = { x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: Math.atan2(surfaceAt(g, tx, tz) + high - y, l) }
  const at = met === undefined ? null : ([x + ((tx - x) / l) * met, z + ((tz - z) / l) * met] as const)
  // Nobody else is by: whoever would be stands far off, dead.
  const one = b.actors.findIndex((a) => HUNTERS.includes(a.kind))
  if (met !== undefined && one < 0) throw new Error(`no hunter on ${LEGS[leg]}: ${[...new Set(b.actors.map((a) => a.kind))].join(', ')}`)
  const actors = b.actors.map((a, i) => (at !== null && i === one ? { ...a, at: { x: at[0], z: at[1] }, facing: eye.yaw + Math.PI / 2 } : { ...a, mode: 'dead' as const, at: { x: 2, z: 2 } }))
  const tick = Math.max(b.tick, SECOND * TICK_HZ) as Tick
  const moon = flags.has('moon') ? { moon: { from: tick - (MOON.seconds / 2) * TICK_HZ, at: { x: x + ((tx - x) / l) * MOON.ahead, z: z + ((tz - z) / l) * MOON.ahead }, yaw: eye.yaw - (Number(flags.get('moon') || 0) * Math.PI) / 180 } } : {}
  return { eye, at, act: { ...act, breach: { ...b, ...moon, tick, opening: null, actors, player: { ...b.player, at: { x, z }, feet, yaw: eye.yaw, pitch: eye.pitch, inside: null, underground: null, stance: 'walk' } } } }
}

const served = join(root, 'dist', 'look-states'), [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
await mkdir(out, { recursive: true })
const views: object[] = [], maps: Record<string, object> = {}
/** The land's own pictures are the same for every place of a leg: kept once. */
const apart = (kept: { uniforms: Record<string, unknown> }): object => ({ ...kept, uniforms: Object.fromEntries(Object.entries(kept.uniforms).map(([k, v]) => {
  if (v === null || typeof v !== 'object' || !('texture' in v)) return [k, v]
  const key = createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 12)
  maps[key] = v
  return [k, { map: key }]
})) })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  await mkdir(served, { recursive: true })
  for (const p of places) {
    const began = Date.now(), { act, eye, at } = stood(p)
    await writeFile(join(served, `see-${p.name}.json`), JSON.stringify(act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/see-${p.name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate((e) => { Object.assign(window, { __fpEye: e }); window.__dino!.step(1 / 30); window.__dino!.step(0) }, eye)
    // The letters on the sky are the map's own type, fetched as it is.
    await page.waitForTimeout(1200)
    const shown = await page.evaluate((keep) => {
      window.__dino!.step(1 / 30); window.__dino!.step(0)
      return { picture: document.querySelector('canvas')!.toDataURL('image/png'), kept: keep ? (window as unknown as { __fpKeep(): { uniforms: Record<string, unknown> } }).__fpKeep() : null, cost: (window as unknown as { __fpCost(): { calls: number; triangles: number } }).__fpCost() }
    }, !flags.has('no-keep'))
    await writeFile(join(out, `${p.name}.png`), Buffer.from(shown.picture.split(',')[1]!, 'base64'))
    const ask = asked.get(p.name)
    if (ask !== undefined) console.log(`${p.name} at ${ask}:\n  ${(await page.evaluate(([x, y]) => { const c = document.querySelector('canvas')!; return (window as unknown as { __fpAt(u: number, v: number): string[] }).__fpAt((x! + 0.5) / c.width, (y! + 0.5) / c.height) }, ask)).slice(0, 3).join('\n  ')}`)
    if (shown.kept !== null) views.push({ ...p, eye, animal: at, picture: shown.picture, kept: apart(shown.kept) })
    if (flags.get('strip')?.split(',').includes(p.name)) {
      const said: string[] = [], pictures: string[] = []
      for (const how of ['still', 'turns', 'walks', 'strip'] as const) {
        const r = await page.evaluate(({ how, e }) => {
          const w = window as unknown as { __fpEye: unknown }, canvas = document.querySelector('canvas')!, seen = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d', { willReadFrequently: true })!, pictures: string[] = []
          let was: Uint8ClampedArray | null = null, changed = 0, frames = 0
          for (let k = 0; k < (how === 'strip' ? 91 : 25); k++) {
            const t = k / 30, on = how === 'walks' || how === 'strip' ? 1.5 * t : 0, turn = how === 'turns' ? (k * 0.5 * Math.PI) / 180 : how === 'strip' ? 0.45 * Math.sin((Math.PI * t) / 3) ** 2 : 0
            w.__fpEye = { ...e, x: e.x - Math.sin(e.yaw) * on, z: e.z - Math.cos(e.yaw) * on, yaw: e.yaw - turn }
            window.__dino!.step(1 / 30)
            if (how === 'strip') { if (k % 10 === 0) pictures.push(canvas.toDataURL('image/png')); continue }
            seen.drawImage(canvas, 0, 0)
            const now: Uint8ClampedArray = seen.getImageData(0, 0, canvas.width, canvas.height).data
            if (was !== null) { frames++; for (let i = 0; i < now.length; i += 4) if (Math.abs(now[i]! - was[i]!) > 9 || Math.abs(now[i + 1]! - was[i + 1]!) > 9 || Math.abs(now[i + 2]! - was[i + 2]!) > 9) changed++ }
            was = now
          }
          return { pictures, share: frames === 0 ? 0 : (400 * changed) / frames / was!.length }
        }, { how, e: eye })
        if (how === 'strip') pictures.push(...r.pictures); else said.push(`${how} ${r.share.toFixed(1)}`)
      }
      const files = await Promise.all(pictures.map(async (d, i) => { const f = join(out, `strip-${p.name}-${i}.png`); await writeFile(f, Buffer.from(d.split(',')[1]!, 'base64')); return f }))
      console.log(`${p.name}: changes from frame to frame, points of a hundred: ${said.join(', ')}; ${files.length} pictures of its strip`)
    }
    console.log(`${p.name}: ${LEGS[p.leg]} from ${p.from} to ${p.to}, ${shown.cost.calls} calls, ${shown.cost.triangles} triangles, ${((Date.now() - began) / 1000).toFixed(0)} s`)
  }
})
if (views.length > 0) await writeFile(join(out, 'kept.json.gz'), gzipSync(JSON.stringify({ views, maps })))
