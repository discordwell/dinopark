// Usage: node tools/look/room-frames.ts [--out dir] [--only a,b] [--art name=name,...] [--park compact] [--size 1280x800] [--states] [--time n] [--zone z]
// The keeper rooms' eye (branch home/room-art, 2026-12-22): photographs the way in and the room (&way=map&room=1) on the
// built page from fixed places, the player stood there by hand: the hatch in its pen from 12, 4 and 1.3 m, its wheel at
// rest, half turned and its lid up; the foot of the ladder, the tunnel, the room; the all-clear from 12, 4 m and at its
// hold place, at rest, half worked and done; the hatch's window from below, with nothing at it and with an animal.
// Each frame's draw calls and triangles are printed (window.__fpCost, as frames.ts prints them), `--time n` its cost.
// `--only` keeps the frames whose name contains one of the words. `--art a=b` draws asset b wherever the view asks for a
// (window.__fpArt, read by fpScreen.ts for this tool alone), so two sets are seen at the same places.
// `--zone z` takes the z-th zone of the night of rooms (&rooms=1) in place of the prototype's one room, `--signalled 0,2` with those zones' all-clear given.
// `--states` only writes the states into dist/look-states/room-<name>.json, for tools/proof/hand.ts (`op=goto&u=?state=...`).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed, Tick } from '../../src/contract/ids.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withRoom } from '../../src/core/breach/room.ts'
import { furnitureOf } from '../../src/core/breach/roomFurniture.ts'
import { ALL_CLEAR, ROOM } from '../../src/core/data/room.ts'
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
const zone = flag('--zone') === null ? null : Number(flag('--zone'))
const door = atTheDoor(nightOf(found.park, found.seed as Seed).act)
const played = fromCheckpoint(zone === null ? withRoom(withWay(door, 'map')) : withWay(door, 'map', { rooms: true }))
const night: BreachAct = { ...played.act, breach: { ...played.act.breach, actors: played.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
const room = zone === null ? night.level.room! : night.level.rooms![zone]!
const own = zone === null ? night.breach.room! : night.breach.rooms!.zones[zone]!
const full = zone === null ? ROOM.leverSeconds : ALL_CLEAR.seconds

interface Stand { readonly at: V; readonly look: V; readonly pitch?: number; readonly below?: number; readonly wheel?: number; readonly ajar?: boolean; readonly lever?: number; readonly done?: boolean; readonly watch?: boolean }
const ago = (seconds: number): Tick => (night.breach.tick - Math.round(seconds * TICK_HZ)) as Tick
function stood(hatch: number, s: Stand): BreachAct {
  const b = night.breach
  const h = room.hatches[hatch]!
  const player = { ...b.player, at: { ...s.at }, yaw: yawTo(s.at, s.look), pitch: s.pitch ?? 0, inside: null, underground: s.below === undefined ? null : h.pen }
  const r = {
    ...own,
    wheels: own.wheels.map((w, i) => (i === hatch ? (s.wheel ?? (s.below === undefined ? 0 : 1)) * ROOM.wheelSeconds : w)),
    hatches: own.hatches.map((x, i) => (i === hatch && s.ajar ? { state: 'ajar' as const, since: ago(1) } : x)),
    lever: (s.done ? 1 : (s.lever ?? 0)) * full,
    ...(s.done ? { thrownAt: ago(6) } : {}),
  }
  // An animal at the hatch: the first hunter, alive, at its window.
  const at = along(h.at, h.facing, 1.2)
  let put = false
  const actors = !s.watch ? b.actors : b.actors.map((a) => (put || a.kind !== 'velociraptor' ? a : ((put = true), { ...a, mode: 'rest' as const, at })))
  return { ...night, breach: { ...b, actors: actors as typeof b.actors, player, ...(zone === null ? { room: r } : { rooms: { ...b.rooms!, zones: b.rooms!.zones.map((x, i) => (i === zone ? { ...x, ...r } : signalled.includes(i) ? { ...x, thrownAt: ago(60) } : x)) } }), map: b.map && { ...b.map, raisedSeconds: 0 }, ...(b.mapNight ? { mapNight: { ...b.mapNight, lessonAt: ago(60) } } : {}) } }
}

const shots: [string, BreachAct][] = []
const outHatch = Math.max(0, room.hatches.findIndex((h) => (zone === null ? h.hold === 'out' : h.bend !== undefined)))
room.hatches.forEach((h, i) => {
  const tag = i === outHatch ? 'a' : `p${i}`
  const front = (d: number, side = 0): V => along(h.at, h.facing, d, side)
  shots.push([`${tag}-gate-12`, stood(i, { at: along(h.gate.at, h.gate.facing, 12, 2), look: h.gate.at })])
  shots.push([`${tag}-gate-4`, stood(i, { at: along(h.gate.at, h.gate.facing, 4, 1), look: h.gate.at })])
  for (const d of [12, 4]) shots.push([`${tag}-hatch-${d}`, stood(i, { at: front(d, d / 6), look: h.at, pitch: -0.6 / d })])
  if (i !== outHatch) return
  shots.push([`${tag}-hatch-side`, stood(i, { at: along(h.at, h.facing + 1.2, 3), look: h.at, pitch: -0.25 })])
  for (const w of [0, 0.5, 1]) shots.push([`${tag}-hatch-1-wheel${w * 100}`, stood(i, { at: front(1.9), look: h.at, pitch: -0.55, wheel: w, ajar: w === 1 })])
  // The tunnel's leg at the hatch: straight to the mouth, or to its corner.
  const end = h.bend ?? h.mouth
  const back = yawTo(h.at, end)
  const len = Math.hypot(h.at.x - end.x, h.at.z - end.z)
  if (h.bend !== undefined) {
    const first = yawTo(h.bend, h.mouth)
    shots.push([`${tag}-corner-from-pen`, stood(i, { at: along(h.bend, yawTo(h.bend, h.at), 5), look: h.bend, below: i })])
    shots.push([`${tag}-corner-from-room`, stood(i, { at: along(h.bend, first, 5, 0.3), look: h.bend, below: i })])
  }
  shots.push([`${tag}-foot-up`, stood(i, { at: along(h.at, back, 0.35), look: h.at, pitch: 1.2, below: i })])
  shots.push([`${tag}-foot-up-watched`, stood(i, { at: along(h.at, back, 0.35), look: h.at, pitch: 1.2, below: i, watch: true })])
  shots.push([`${tag}-foot-up-ajar`, stood(i, { at: along(h.at, back, 0.35), look: h.at, pitch: 1.2, below: i, ajar: true })])
  shots.push([`${tag}-foot`, stood(i, { at: along(h.at, back, 3), look: h.at, pitch: 0.12, below: i })])
  shots.push([`${tag}-tunnel-in`, stood(i, { at: along(h.at, back, 0.6), look: end, below: i })])
  shots.push([`${tag}-tunnel-mid`, stood(i, { at: along(h.at, back, len / 2, 0.4), look: end, below: i })])
  shots.push([`${tag}-tunnel-wall`, stood(i, { at: along(h.at, back, len / 2 - 3, 0.7), look: along(h.at, back, len / 2, -1.6), below: i })])
  shots.push([`${tag}-tunnel-end`, stood(i, { at: along(h.mouth, yawTo(h.mouth, h.bend ?? h.at), 5), look: h.mouth, below: i })])
  shots.push([`${tag}-mouth`, stood(i, { at: along(h.mouth, yawTo(h.mouth, h.bend ?? h.at), 1.2), look: room.room.at, below: i })])
  const c = room.room.at
  const { half } = room.room
  const face = along(room.lever.at, room.lever.facing, ROOM.leverOffWallMetres)
  const from = (d: number, side = 0): V => along(face, room.lever.facing, -d, side)
  const work: [string, Partial<Stand>][] = [['rest', {}], ['half', { lever: 0.5 }], ['done', { done: true }]]
  for (const [name, w] of work) {
    shots.push([`${tag}-clear-12-${name}`, stood(i, { at: from(12, 1), look: face, below: i, ...w })])
    shots.push([`${tag}-clear-4-${name}`, stood(i, { at: from(4.4, 0.6), look: face, below: i, ...w })])
    shots.push([`${tag}-clear-1-${name}`, stood(i, { at: room.lever.at, look: face, below: i, ...w })])
  }
  const corners: [string, V][] = [['nw', { x: c.x - half.x + 1.4, z: c.z - half.z + 1.4 }], ['ne', { x: c.x + half.x - 1.4, z: c.z - half.z + 1.4 }], ['sw', { x: c.x - half.x + 1.4, z: c.z + half.z - 1.4 }], ['se', { x: c.x + half.x - 1.4, z: c.z + half.z - 1.4 }]]
  for (const [name, at] of corners) shots.push([`${tag}-room-${name}`, stood(i, { at, look: c, below: i })])
  shots.push([`${tag}-room-ne-done`, stood(i, { at: corners[1]![1], look: c, below: i, done: true })])
  for (const f of furnitureOf(room)) {
    const d = f.kind === 'bay' ? 5.5 : 3.6
    if (f.kind === 'bay') shots.push([`${tag}-bay-near`, stood(i, { at: { x: f.at.x + f.front.x * 2.4 - f.front.z * -1.1, z: f.at.z + f.front.z * 2.4 + f.front.x * -1.1 }, look: { x: f.at.x - f.front.x * 3 - f.front.z * -1.1, z: f.at.z - f.front.z * 3 + f.front.x * -1.1 }, pitch: 0.05, below: i })])
    shots.push([`${tag}-${f.kind}`, stood(i, { at: { x: f.at.x + f.front.x * d + f.front.z * 0.8, z: f.at.z + f.front.z * d - f.front.x * 0.8 }, look: f.at, pitch: f.kind === 'board' ? 0.1 : 0, below: i })])
  }
  for (const [name, dx, dz] of [['north', 0, -1], ['south', 0, 1], ['west', -1, 0], ['east', 1, 0]] as const)
    shots.push([`${tag}-look-${name}`, stood(i, { at: { x: c.x - dx * (half.x - 4), z: c.z - dz * (half.z - 4) }, look: { x: c.x + dx * half.x, z: c.z + dz * half.z }, below: i })])
})

const only = flag('--only')?.split(',') ?? null
const wanted = shots.filter(([name]) => only === null || only.some((w) => name.includes(w)))
const served = join(root, 'dist', 'look-states')
const write = async (): Promise<void> => {
  await mkdir(served, { recursive: true })
  for (const [name, state] of wanted) await writeFile(join(served, `${zone === null ? 'room' : `zone${zone}`}-${name}.json`), JSON.stringify(state))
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
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${zone === null ? 'room' : `zone${zone}`}-${name}.json`))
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
