// docs/proof/room-1's walk (lane/room, 2026-12-20): the prover's hand on tools/proof/hand.ts in step mode, checkpoint to the
// lever and out by the town's gate on compact &way=map&room=1. It steers by the page's own record (op=played), so it is a
// scripted hand, not a cold player, and nothing about timing, aim or turning is drawn from it (R186). Run from the tree's
// root with the hand tool on port 48741 and its shots in ROOM_WALK_OUT: node docs/proof/room-1/walk.ts all
import { readFileSync, appendFileSync } from 'node:fs'
import { nightOf } from '../../../src/core/frontback/night.ts'
import { referencePark } from '../../../src/core/testing/referenceParks.ts'
import { atTheDoor } from '../../../src/core/testing/cut.ts'
import { withWay } from '../../../src/core/breach/mapNight.ts'
import { withRoom } from '../../../src/core/breach/room.ts'
import { fieldTo, nextPoint } from '../../../src/core/breach/way.ts'

const OUT = process.env.ROOM_WALK_OUT ?? '.audit/hand-step'
const H = 'http://localhost:48741/?'
const op = async (q: string) => (await fetch(H + q)).text()
const found = referencePark('compact')
const level = withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map')).level
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const PX = 0.0025

type Row = { t: number; p: number[]; a: unknown[][]; hits: number; lost: number; hurtAt: unknown; rounds: number }
const read = async (): Promise<Row> => {
  await op('op=played&name=drive')
  const d = JSON.parse(readFileSync(`${OUT}/played-drive.json`, 'utf8'))
  return d.rows[d.rows.length - 1]
}
const where = async () => {
  const r = await read()
  return `t=${r.t} p=${r.p.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join(',')} hits=${r.hits} lost=${r.lost} rounds=${r.rounds}`
}
const step = async (q: string) => op(`op=step&${q}`)
const shot = async (label: string) => {
  const res = await step(`ticks=1&name=${label}`)
  const file = res.split('\n')[1]
  const line = `${file} ${label} | ${await where()} | ${res.split('\n').slice(3).join('; ')}`
  appendFileSync(`${OUT}/shots.txt`, line + '\n')
  console.log(line)
}
const turnTo = (yaw: number, want: number) => Math.round(-wrap(want - yaw) / PX)

async function go(x: number, z: number, mode: 'nav' | 'straight', within: number, max = 300) {
  const goal = { x, z }
  const field = mode === 'nav' ? fieldTo(level, goal, 1) : null
  let lastT = -1
  let same = 0
  for (let i = 0; i < max; i++) {
    const r = await read()
    same = r.t === lastT ? same + 1 : 0
    lastT = r.t
    if (same >= 3) { console.log('the night stands still (ended?)', await where()); return }
    const s = { x: r.p[0], z: r.p[1] }
    const d = Math.hypot(x - s.x, z - s.z)
    if (d <= within) {
      await step('ticks=8')
      console.log('at', x, z, await where())
      return
    }
    const aim = field ? nextPoint(level, field, s, goal) : goal
    const want = Math.atan2(-(aim.x - s.x), -(aim.z - s.z))
    const dx = turnTo(r.p[2], want)
    const ms = Math.round(Math.min(700, Math.max(300, (d / 4.5) * 1000 + 250)))
    await step(`ms=${ms}&k=w&dx=${dx}`)
    if (i % 10 === 0) console.log(i, await where())
  }
  throw new Error(`gave up going to ${x},${z}: ${await where()}`)
}
async function face(want: number) {
  for (let i = 0; i < 4; i++) {
    const r = await read()
    const dx = turnTo(r.p[2], want)
    if (Math.abs(dx) < 4) return
    await step(`ticks=10&dx=${dx}`)
  }
}
async function shoot(id: number) {
  for (let i = 0; i < 60; i++) {
    const r = await read()
    const a = r.a.find((x) => x[0] === id) as number[] | undefined
    if (!a || (a as unknown[])[4] === 'dead') { console.log('down', id, await where()); return }
    const want = Math.atan2(-(a[2] - r.p[0]), -(a[3] - r.p[1]))
    const dx = turnTo(r.p[2], want)
    if (Math.abs(dx) > 2) await step(`ticks=9&dx=${dx}`)
    else await step('ticks=15&click=1')
  }
  console.log('gave up shooting', id, await where())
}
const press = async (k: string) => { await step(`ticks=9&k=${k}`); await step('ticks=9') }

const part = process.argv[2] ?? 'all'
if (part === 'a' || part === 'all') {
  await op('op=click&x=640&y=300')
  for (let i = 0; i < 12; i++) await step('ms=3000')
  await shot('checkpoint')
  await step('ticks=9&k=m'); await step('ms=1500'); await shot('map-at-checkpoint'); await step('ticks=9&k=m'); await step('ms=600')
  await go(119, 190, 'nav', 2)
  await go(169, 272, 'nav', 2)
  await shoot(26); await shoot(25)
  await go(132, 337.2, 'nav', 1.0)
  await face(0); await step('ms=1550&k=s'); await shot('keepers-gate')
  await step('ms=1550&k=w'); await press('e'); await shot('through-the-gate')
}
if (part === 'b' || part === 'all') {
  await go(132, 330.2, 'straight', 1.0, 40)
  await step('ticks=9&dy=150'); await shot('wheel-keycap')
  await step('ms=1200&k=e'); await step('ms=600'); await shot('wheel-let-go')
  await step('ms=2500&k=e'); await shot('hatch-ajar')
  await press('e'); await step('ms=600'); await shot('below')
  await step('ticks=9&dy=-150'); await face(Math.PI); await shot('tunnel')
  await go(132, 348, 'straight', 1.0, 60); await shot('room')
  await go(132, 355.8, 'straight', 0.6, 40); await shot('lever-keycap')
  await step('ms=1500&k=e'); await step('ms=600'); await shot('lever-let-go')
  await step('ms=2500&k=e'); await step('ms=400'); await shot('lever-thrown')
  await step('ticks=9&k=m'); await step('ms=1500'); await shot('map-crossed'); await step('ticks=9&k=m'); await step('ms=600')
  await face(0); await shot('room-from-lever')
  await go(132, 340, 'straight', 1.0, 60); await go(132, 329.3, 'straight', 0.5, 40)
  await step('ticks=9&dy=-300'); await shot('glass-from-below')
  await press('e'); await step('ms=600'); await shot('ajar-from-below')
  await press('e'); await step('ms=600'); await step('ticks=9&dy=300'); await shot('up-in-the-pen')
  await face(Math.PI); await go(132, 334.3, 'straight', 0.6, 40); await press('e'); await step('ms=600'); await shot('out-of-the-pen')
}
if (part === 'c' || part === 'all') {
  await go(121, 356, 'nav', 1.5)
  await shoot(21); await shoot(22)
  await go(108, 421, 'nav', 1.5)
  await shot('ending')
}
console.log('done', await where())
