// What he sees between the lamps (R416), from twelve places of far-10's night (see-places.ts), each at the same second, on the built page.
//   node tools/look/see.ts OUT [--only=NAME,NAME] [--size=800x500] [--also='LEG:X,Z>X,Z[,Y][@KIND]'] [--no-keep]
// Writes OUT/NAME.png, the picture as the canvas has it, and, unless --no-keep, OUT/kept.json.gz: each frame as the night's last pass reads it (src/game/scene/keepFrame.ts), with its air and
// without it (`bare`), for tools/look/see-ways.ts, which tries other ways to light the dark on them with no game, and measures.
//   --also  more places: the leg's number in LEGS, from where to where he looks, that many metres over the ground there; `@animal.velociraptor` one of that kind on the way there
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
interface Place { readonly name: string; readonly leg: number; readonly from: P; readonly to: P; /** How far over the ground there he looks. */ readonly high?: number; /** Who stands twenty metres before him. */ readonly who?: Actor['kind'] }
/** The places. The first five stand for far-10's pictures 2344, 2404, 2410, 2790 and 2850. */
export const PLACES: readonly Place[] = []
const SECOND = 200, OFF = 20

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'see')
const only = flags.get('only')?.split(',')
const also = (flags.get('also') ?? '').split(';').filter(Boolean).map((t, i): Place => {
  const [leg, rest] = t.split(':') as [string, string], [line, who] = rest.split('@') as [string, string?], [a, b] = line.split('>').map((q) => q.split(',').map(Number)) as [number[], number[]]
  return { name: `also-${String(i).padStart(2, '0')}`, leg: Number(leg), from: [a[0]!, a[1]!], to: [b[0]!, b[1]!], ...(b[2] === undefined ? {} : { high: b[2] }), ...(who === undefined ? {} : { who: who as Actor['kind'] }) }
})
const places = [...PLACES, ...also].filter((p) => only === undefined || only.includes(p.name) || p.name.startsWith('also-'))

function stood({ leg, from: [x, z], to: [tx, tz], high = 1.2, who }: Place): { readonly act: BreachAct; readonly eye: { x: number; y: number; z: number; yaw: number; pitch: number }; readonly at: P | null } {
  const act = legOf(LEGS[leg]!), { level, breach: b } = act, land = level.land!, g = groundOf(land), feet = groundAt(level, { x, z }), y = feet + 1.62, l = Math.hypot(tx - x, tz - z)
  const eye = { x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: Math.atan2(surfaceAt(g, tx, tz) + high - y, l) }
  const at = who === undefined ? null : ([x + ((tx - x) / l) * OFF, z + ((tz - z) / l) * OFF] as const)
  // Nobody else is by: whoever would be stands far off, dead.
  const one = b.actors.findIndex((a) => a.kind === who)
  if (who !== undefined && one < 0) throw new Error(`no ${who} on ${LEGS[leg]}: ${[...new Set(b.actors.map((a) => a.kind))].join(', ')}`)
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
