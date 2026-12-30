// Usage: node tools/look/room-frames.ts [--out dir] [--only a,b] [--art name=name,...] [--park compact] [--size 1280x800] [--states] [--time n] [--zone z]
// The keeper rooms' eye (branch home/room-art, 2026-12-22): photographs the pens' gates and the room (&way=map&night=one) on the
// built page from fixed places, the player stood there by hand: a gate from 12 and 4 m; the hall's door from 4 and 1.3 m, the foot of
// its stair, its passage; the room; the terminal from 12, 4 m and at its hold place, at rest, half worked and done.
// Each frame's draw calls and triangles are printed (window.__fpCost, as frames.ts prints them), `--time n` its cost.
// `--only` keeps the frames whose name contains one of the words. `--art a=b` draws asset b wherever the view asks for a
// (window.__fpArt, read by fpScreen.ts for this tool alone), so two sets are seen at the same places.
// `--zone z` takes the z-th zone, `--signalled 0,2` with those zones' all-clear given.
// `--states` only writes the states into dist/look-states/room-<name>.json, for tools/proof/hand.ts (`op=goto&u=?state=...`).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed, Tick } from '../../src/contract/ids.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { furnitureOf } from '../../src/core/breach/roomFurniture.ts'
import { ROOM } from '../../src/core/data/room.ts'
import { TERMINAL } from '../../src/core/data/terminal.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { fromCheckpoint } from '../../src/core/scripted/roomBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
type V = { readonly x: number; readonly z: number }
const yawTo = (from: V, to: V): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
/** The point `d` metres from `at` along yaw `yaw` (0 is north, -z), and `side` metres to its right. */
const along = (at: V, yaw: number, d: number, side = 0): V => ({ x: at.x - Math.sin(yaw) * d + Math.cos(yaw) * side, z: at.z - Math.cos(yaw) * d - Math.sin(yaw) * side })

const found = referencePark((flag('--park') ?? 'compact') as never)
const signalled = (flag('--signalled') ?? '').split(',').filter(Boolean).map(Number)
const zone = Number(flag('--zone') ?? 0)
const door = atTheDoor(nightOf(found.park, found.seed as Seed).act)
const played = fromCheckpoint(withOneNight(door))
const night: BreachAct = { ...played.act, breach: { ...played.act.breach, actors: played.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
const room = night.level.rooms![zone]!
const own = night.breach.rooms!.zones[zone]!
const full = TERMINAL.seconds

interface Stand { readonly at: V; readonly look: V; readonly pitch?: number; readonly below?: number; readonly lever?: number; readonly done?: boolean }
const ago = (seconds: number): Tick => (night.breach.tick - Math.round(seconds * TICK_HZ)) as Tick
function stood(s: Stand): BreachAct {
  const b = night.breach
  const player = { ...b.player, at: { ...s.at }, yaw: yawTo(s.at, s.look), pitch: s.pitch ?? 0, inside: null, underground: s.below === undefined ? null : room.ways[s.below]!.id }
  const r = {
    ...own,
    lever: (s.done ? 1 : (s.lever ?? 0)) * full,
    ...(s.done ? { thrownAt: ago(6) } : {}),
  }
  return { ...night, breach: { ...b, player, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((x, i) => (i === zone ? { ...x, ...r } : signalled.includes(i) ? { ...x, thrownAt: ago(60) } : x)) }, map: b.map && { ...b.map, raisedSeconds: 0 }, ...(b.mapNight ? { mapNight: { ...b.mapNight, lessonAt: ago(60) } } : {}) } }
}

const shots: [string, BreachAct][] = []
room.pens.forEach((h, i) => {
  shots.push([`p${i}-gate-12`, stood({ at: along(h.gate.at, h.gate.facing, 12, 2), look: h.gate.at })])
  shots.push([`p${i}-gate-4`, stood({ at: along(h.gate.at, h.gate.facing, 4, 1), look: h.gate.at })])
})
room.ways.slice(0, 1).forEach((h, i) => {
  const tag = 'a', end = h.bend ?? h.mouth, back = yawTo(h.at, end), len = Math.hypot(h.at.x - end.x, h.at.z - end.z)
  shots.push([`${tag}-door-4`, stood({ at: along(h.door.at, h.door.facing + Math.PI, 4, 0.7), look: h.door.at })])
  shots.push([`${tag}-door-1`, stood({ at: h.door.before, look: h.door.at })])
  if (h.bend !== undefined) {
    shots.push([`${tag}-corner-from-stair`, stood({ at: along(h.bend, yawTo(h.bend, h.at), 5), look: h.bend, below: i })])
    shots.push([`${tag}-corner-from-room`, stood({ at: along(h.bend, yawTo(h.bend, h.mouth), 5, 0.3), look: h.bend, below: i })])
  }
  shots.push([`${tag}-foot`, stood({ at: along(h.at, back, Math.min(3, len)), look: h.at, pitch: 0.12, below: i })])
  shots.push([`${tag}-tunnel-in`, stood({ at: along(h.at, back, 0.6), look: end, below: i })])
  shots.push([`${tag}-mouth`, stood({ at: along(h.mouth, yawTo(h.mouth, h.bend ?? h.at), 1.2), look: room.room.at, below: i })])
  const c = room.room.at
  const { half } = room.room
  const face = along(room.lever.at, room.lever.facing, ROOM.leverOffWallMetres)
  const from = (d: number, side = 0): V => along(face, room.lever.facing, -d, side)
  const work: [string, Partial<Stand>][] = [['rest', {}], ['half', { lever: 0.5 }], ['done', { done: true }]]
  for (const [name, w] of work) {
    shots.push([`${tag}-clear-12-${name}`, stood({ at: from(12, 1), look: face, below: i, ...w })])
    shots.push([`${tag}-clear-4-${name}`, stood({ at: from(4.4, 0.6), look: face, below: i, ...w })])
    shots.push([`${tag}-clear-1-${name}`, stood({ at: room.lever.at, look: face, below: i, ...w })])
  }
  const corners: [string, V][] = [['nw', { x: c.x - half.x + 1.4, z: c.z - half.z + 1.4 }], ['ne', { x: c.x + half.x - 1.4, z: c.z - half.z + 1.4 }], ['sw', { x: c.x - half.x + 1.4, z: c.z + half.z - 1.4 }], ['se', { x: c.x + half.x - 1.4, z: c.z + half.z - 1.4 }]]
  for (const [name, at] of corners) shots.push([`${tag}-room-${name}`, stood({ at, look: c, below: i })])
  shots.push([`${tag}-room-ne-done`, stood({ at: corners[1]![1], look: c, below: i, done: true })])
  for (const f of furnitureOf(room)) {
    const d = f.kind === 'bay' ? 5.5 : 3.6
    if (f.kind === 'bay') shots.push([`${tag}-bay-near`, stood({ at: { x: f.at.x + f.front.x * 2.4 - f.front.z * -1.1, z: f.at.z + f.front.z * 2.4 + f.front.x * -1.1 }, look: { x: f.at.x - f.front.x * 3 - f.front.z * -1.1, z: f.at.z - f.front.z * 3 + f.front.x * -1.1 }, pitch: 0.05, below: i })])
    shots.push([`${tag}-${f.kind}`, stood({ at: { x: f.at.x + f.front.x * d + f.front.z * 0.8, z: f.at.z + f.front.z * d - f.front.x * 0.8 }, look: f.at, pitch: f.kind === 'board' ? 0.1 : 0, below: i })])
  }
  for (const [name, dx, dz] of [['north', 0, -1], ['south', 0, 1], ['west', -1, 0], ['east', 1, 0]] as const)
    shots.push([`${tag}-look-${name}`, stood({ at: { x: c.x - dx * (half.x - 4), z: c.z - dz * (half.z - 4) }, look: { x: c.x + dx * half.x, z: c.z + dz * half.z }, below: i })])
})

const only = flag('--only')?.split(',') ?? null
const wanted = shots.filter(([name]) => only === null || only.some((w) => name.includes(w)))
const served = join(root, 'dist', 'look-states')
const write = async (): Promise<void> => {
  await mkdir(served, { recursive: true })
  for (const [name, state] of wanted) await writeFile(join(served, `zone${zone}-${name}.json`), JSON.stringify(state))
}
if (args.includes('--states')) {
  await write()
  for (const [name] of wanted) console.log(`room-${name}`)
} else {
  const out = flag('--out') ?? join(root, '.audit', 'room-frames')
  await mkdir(out, { recursive: true })
  const swap = Object.fromEntries((flag('--art') ?? '').split(',').filter(Boolean).map((p) => p.split('=') as [string, string]))
  const [width, height] = (flag('--size') ?? '1280x800').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    await page.addInitScript((art) => ((window as unknown as { __fpArt?: unknown }).__fpArt = art), swap)
    for (const [i, [name]] of wanted.entries()) {
      // The browser keeps the last few pages' scenes: let them go before they fill the machine.
      if (i % 6 === 5) await page.goto('about:blank').then(() => page.waitForTimeout(1500))
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/zone${zone}-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => window.__dino!.step(0.1))
      await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
      const timed = Number(flag('--time') ?? 0)
      const ms = cost && timed > 0
        ? await page.evaluate((n) => {
            const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
            const pixel = new Uint8Array(4)
            const one = () => {
              window.__dino!.step(0)
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            }
            one()
            const t0 = performance.now()
            for (let i = 0; i < n; i++) one()
            return (performance.now() - t0) / n
          }, timed)
        : null
      console.log(`${name}  ${cost ? `calls ${cost.calls}  triangles ${cost.triangles}` : ''}${ms === null ? '' : `  frame ${ms.toFixed(0)} ms`}`)
      if (cost && args.includes('--meshes')) console.log('   ', Object.entries(cost.meshes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))
    }
  })
}
