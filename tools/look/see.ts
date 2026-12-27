// What he sees between the lamps (R416), from twelve places of far-10's night (see-places.ts), each at the same second, on the built page.
//   node tools/look/see.ts OUT [--only=NAME,NAME] [--size=800x500] [--also='LEG:X,Z>X,Z[,Y][@]'] [--no-keep]
// Writes OUT/NAME.png, the picture as the canvas has it, and, unless --no-keep, OUT/kept.json.gz: each frame as the night's last pass reads it (src/game/scene/keepFrame.ts), with its air and
// without it (`bare`), for tools/look/see-ways.ts, which tries other ways to light the dark on them with no game, and measures.
//   --also  more places: the leg's number in LEGS, from where to where he looks, that many metres over the ground there; `@`: a hunter twenty metres on the way there
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { driveBuild, root } from '../drive.ts'
import { LEGS, legOf } from './see-places.ts'

type P = readonly [x: number, z: number]
interface Place { readonly name: string; readonly leg: number; readonly from: P; readonly to: P; /** How far over the ground there he looks. */ readonly high?: number; /** One of the night's hunters stands across the way twenty metres before him. */ readonly met?: true }
/** The places. The first five stand for far-10's pictures 2344, 2404, 2410, 2790 and 2850. */
export const PLACES: readonly Place[] = [
  { name: '01-kerb', leg: 2, from: [250, 275], to: [270, 300] },
  { name: '02-bed', leg: 2, from: [350, 345], to: [390, 362] },
  { name: '03-square', leg: 2, from: [400, 375], to: [372, 417] },
  { name: '04-hills', leg: 3, from: [440, 440], to: [484, 414] },
  { name: '05-road', leg: 3, from: [339, 244], to: [376, 310], met: true },
  { name: '06-shore', leg: 3, from: [215, 205], to: [203, 189] },
  { name: '07-lane', leg: 2, from: [225, 340], to: [255, 290] },
  { name: '08-landing', leg: 0, from: [425, 165], to: [455, 125] },
  { name: '09-stables', leg: 4, from: [170, 160], to: [240, 160], met: true },
  { name: '10-hatchery', leg: 6, from: [360, 231], to: [400, 231] },
  { name: '11-wood', leg: 0, from: [551, 413], to: [580, 400], met: true },
  { name: '12-town', leg: 7, from: [430, 237], to: [470, 248], met: true },
  // Not one of the twelve: a lamp's own light, of which nothing is to change.
  { name: 'lamp', leg: 0, from: [210, 302], to: [240, 330] },
]
const SECOND = 200, OFF = 20, HUNTERS: readonly Actor['kind'][] = ['velociraptor', 'dilophosaurus']

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'see')
const only = flags.get('only')?.split(',')
const also = (flags.get('also') ?? '').split(';').filter(Boolean).map((t, i): Place => {
  const [leg, rest] = t.split(':') as [string, string], met = rest.endsWith('@'), [a, b] = rest.replace('@', '').split('>').map((q) => q.split(',').map(Number)) as [number[], number[]]
  return { name: `also-${String(i).padStart(2, '0')}`, leg: Number(leg), from: [a[0]!, a[1]!], to: [b[0]!, b[1]!], ...(b[2] === undefined ? {} : { high: b[2] }), ...(met ? { met } : {}) }
})
const places = [...PLACES, ...also].filter((p) => only === undefined || only.includes(p.name) || p.name.startsWith('also-'))

function stood({ leg, from: [x, z], to: [tx, tz], high = 1.2, met }: Place): { readonly act: BreachAct; readonly eye: { x: number; y: number; z: number; yaw: number; pitch: number }; readonly at: P | null } {
  const act = legOf(LEGS[leg]!), { level, breach: b } = act, land = level.land!, g = groundOf(land), feet = groundAt(level, { x, z }), y = feet + 1.62, l = Math.hypot(tx - x, tz - z)
  const eye = { x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: Math.atan2(surfaceAt(g, tx, tz) + high - y, l) }
  const at = met === undefined ? null : ([x + ((tx - x) / l) * OFF, z + ((tz - z) / l) * OFF] as const)
  // Nobody else is by: whoever would be stands far off, dead.
  const one = b.actors.findIndex((a) => HUNTERS.includes(a.kind))
  if (met !== undefined && one < 0) throw new Error(`no hunter on ${LEGS[leg]}: ${[...new Set(b.actors.map((a) => a.kind))].join(', ')}`)
  const actors = b.actors.map((a, i) => (at !== null && i === one ? { ...a, at: { x: at[0], z: at[1] }, facing: eye.yaw + Math.PI / 2 } : { ...a, mode: 'dead' as const, at: { x: 2, z: 2 } }))
  const tick = Math.max(b.tick, SECOND * TICK_HZ) as Tick
  return { eye, at, act: { ...act, breach: { ...b, tick, opening: null, actors, player: { ...b.player, at: { x, z }, feet, yaw: eye.yaw, pitch: eye.pitch, inside: null, underground: null, stance: 'walk' } } } }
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
    type Page = { __fpKeep(): { uniforms: Record<string, unknown> }; __fpBareAir?: boolean }
    const shown = await page.evaluate((keep) => {
      const w = window as unknown as Page
      window.__dino!.step(1 / 30); window.__dino!.step(0)
      const canvas = document.querySelector('canvas')!, picture = canvas.toDataURL('image/png'), now = keep ? w.__fpKeep() : null
      w.__fpBareAir = true; window.__dino!.step(0)
      const bare = keep ? w.__fpKeep() : null
      w.__fpBareAir = false; window.__dino!.step(0)
      return { picture, now, bare }
    }, !flags.has('no-keep'))
    await writeFile(join(out, `${p.name}.png`), Buffer.from(shown.picture.split(',')[1]!, 'base64'))
    if (shown.now !== null) views.push({ ...p, eye, animal: at, picture: shown.picture, now: apart(shown.now), bare: apart(shown.bare!) })
    console.log(`${p.name}: ${LEGS[p.leg]} from ${p.from} to ${p.to}, ${((Date.now() - began) / 1000).toFixed(0)} s`)
  }
})
if (views.length > 0) await writeFile(join(out, 'kept.json.gz'), gzipSync(JSON.stringify({ views, maps })))
