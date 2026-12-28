/** He goes down into his park by night and comes up again (R444): when the night takes over, where he stands on either side of it, and that the island behind it is as it was. */
import { Color, Object3D, Scene } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { fakePage } from '../../testing/fakePage.ts'
import type { VisitAt } from '../app/visitPage.ts'
import { createNightVisit, type NightVisit } from './nightVisit.ts'

/** The night's own page, in a stand-in: what was asked of it, and its ways to end. */
const night = vi.hoisted(() => ({
  asked: [] as { area: string; kind: string; done: (n: unknown) => void; fail: () => void; dropped: boolean }[],
  /** How it goes wrong once it is laid: it throws as it begins, or its first picture never comes up. */
  breaks: null as null | 'begins' | 'settles',
  plays: null as null | { from: unknown; over: (how: string, at: unknown) => void; settles: () => void; gone: boolean },
}))
vi.mock('../app/visitPage.ts', () => ({
  layVisitTo(_isle: unknown, area: string, kind: string) {
    const mine = { area, kind, done: (_: unknown): void => {}, fail: (): void => {}, dropped: false }
    night.asked.push(mine)
    return { night: new Promise((done, fail) => { mine.done = done; mine.fail = () => fail(new Error('no')) }), drop() { mine.dropped = true } }
  },
  playVisit(_stage: unknown, _night: unknown, from: unknown, _headless: boolean, over: (how: string, at: unknown) => void) {
    if (night.breaks === 'begins') throw new Error('no')
    let settles = (): void => {}
    const settled = night.breaks === 'settles' ? Promise.reject(new Error('no')) : new Promise<void>((done) => { settles = done }), mine = { from, over, settles: () => settles(), gone: false }
    night.plays = mine
    return { settled, at: () => from, frame() {}, dispose() { mine.gone = true } }
  },
}))

let stands: VisitAt | null, told: string[], back: VisitAt[], scene: Scene, it_: NightVisit
const things = { day: new Object3D(), hidden: new Object3D() }
beforeEach(() => {
  const { overlay } = fakePage()
  Object.assign(overlay.style, { display: '' })
  night.asked.length = 0
  night.plays = null
  night.breaks = null
  stands = null; told = []; back = []
  scene = new Scene()
  scene.background = new Color('#20b9cc')
  things.day.visible = true
  things.hidden.visible = false
  scene.add(things.day, things.hidden)
  it_ = createNightVisit({
    stage: { scene, renderer: { shadowMap: { enabled: false } } } as never, overlay, headless: true, isle: () => ({}) as never, stands: () => stands,
    seat: { rests: () => told.push('rests'), back: (at) => back.push(at) }, hushed: () => told.push('hushed'), caught: () => told.push('caught'), fails: () => told.push('fails'),
  })
})
afterEach(() => { it_.dispose(); vi.unstubAllGlobals() })

const waits = (): Promise<void> => new Promise((done) => setTimeout(done, 0))
/** So many seconds of the island's page; true where the night had it in the last of them. */
async function runs(seconds: number): Promise<boolean> {
  let has = false
  for (let t = 0; t < seconds; t += 0.05) { has = it_.frame(0.05); if (Math.round(t * 20) % 10 === 0) await waits() }
  await waits()
  return has
}
/** Down into it as far as its first picture. */
async function down(hours: 'calm' | 'hunted', at: VisitAt): Promise<void> {
  it_.choose(hours)
  it_.looks('landing')
  await waits()
  it_.goes('landing')
  night.asked.at(-1)!.done({} as BreachAct)
  await runs(1.6)
  stands = at
  await runs(0.6)
  night.plays!.settles()
  await runs(0.6)
}

it('leaves the day alone in park hours: nothing is laid and it does not get dark', async () => {
  it_.looks('landing')
  it_.goes('landing')
  stands = { x: 10, z: 10, yaw: 0 }
  expect(await runs(3)).toBe(false)
  expect(night.asked).toEqual([])
  expect(it_.dark()).toBe(0)
})

it('gets dark as he falls, and the night takes over where he stands and as he looks, once it is laid and he is down', async () => {
  it_.choose('calm')
  it_.looks('landing')
  await waits()
  // It is laid while he still looks for the place, and once.
  await runs(1)
  expect(night.asked.map((a) => [a.area, a.kind])).toEqual([['landing', 'calm']])
  it_.goes('landing')
  await runs(1.7)
  expect(it_.dark()).toBe(1)
  expect(it_.empty()).toBe(true)
  stands = { x: 40, z: 60, yaw: 0.5, feet: 2 }
  // He walks in the evening till it is there.
  expect(await runs(4)).toBe(false)
  stands = { x: 44, z: 60, yaw: 0.5, feet: 2 }
  night.asked[0]!.done({})
  await waits()
  expect(await runs(1)).toBe(true)
  const from = night.plays!.from as VisitAt
  expect([from.x, from.z, from.feet]).toEqual([44, 60, 2])
  // The seat looks along (sin, cos) of its yaw, the night along (-sin, -cos).
  expect([-Math.sin(from.yaw), -Math.cos(from.yaw)]).toEqual([expect.closeTo(Math.sin(0.5), 6), expect.closeTo(Math.cos(0.5), 6)])
  expect(told).toEqual(['rests', 'hushed'])
  expect(things.day.visible).toBe(false)
  night.plays!.settles()
  await waits()
  expect(it_.at()).toEqual(from)
})

it('gives him back where he stood when he leaves it, with the day on the stage as it was', async () => {
  await down('calm', { x: 40, z: 60, yaw: 0.5 })
  const yaw = 1.1, was = scene.background
  Object.assign(scene, { background: null })
  night.plays!.over('left', { x: 90, z: 20, yaw })
  expect(await runs(0.05)).toBe(false)
  expect(night.plays!.gone).toBe(true)
  expect(back).toHaveLength(1)
  expect([back[0]!.x, back[0]!.z]).toEqual([90, 20])
  expect([Math.sin(back[0]!.yaw), Math.cos(back[0]!.yaw)]).toEqual([expect.closeTo(-Math.sin(yaw), 6), expect.closeTo(-Math.cos(yaw), 6)])
  expect([things.day.visible, things.hidden.visible]).toEqual([true, false])
  expect(scene.background).toBe(was)
  expect(told).not.toContain('caught')
  await runs(1.5)
  expect(it_.dark()).toBe(0)
})

it('says so where one of his hunters had him', async () => {
  await down('hunted', { x: 40, z: 60, yaw: 0 })
  expect(night.asked[0]!.kind).toBe('hunted')
  night.plays!.over('caught', { x: 41, z: 60, yaw: 0 })
  await runs(0.1)
  expect(told.at(-1)).toBe('caught')
  expect(back).toHaveLength(1)
})

it('drops the night he has thought better of: another hour, the sign put away, or up again before it is there', async () => {
  it_.choose('calm')
  it_.looks('landing')
  await waits()
  it_.choose('hunted')
  it_.looks('landing')
  await waits()
  expect(night.asked.map((a) => a.dropped)).toEqual([true, false])
  it_.looks(null)
  expect(night.asked[1]!.dropped).toBe(true)
  it_.looks('landing')
  await waits()
  it_.goes('landing')
  await runs(1)
  it_.up()
  expect(night.asked[2]!.dropped).toBe(true)
  // It comes all the same, and nothing is done with it.
  night.asked[2]!.done({})
  stands = { x: 1, z: 1, yaw: 0 }
  expect(await runs(3)).toBe(false)
  expect(night.plays).toBeNull()
  expect(it_.dark()).toBe(0)
})

it('does not try the same again each frame, while he looks on, where the night cannot be laid', async () => {
  it_.choose('calm')
  for (let i = 0; i < 20; i++) {
    it_.looks('landing')
    await waits()
    if (i === 0) night.asked[0]!.fail()
  }
  expect(night.asked).toHaveLength(1)
  // Another zone, or the sign put away and taken up again, is another matter.
  it_.looks('hatchery1@2,6')
  await waits()
  it_.looks(null)
  it_.looks('landing')
  await waits()
  expect(night.asked.map((a) => a.area)).toEqual(['landing', 'hatchery1@2,6', 'landing'])
})

// 2026-12-28: laid, and it threw as it began: the page was black for good, and tried again each frame.
it.each(['begins', 'settles'] as const)('puts him back where he stood, by day, where a night that is laid breaks as it %s', async (breaks) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  night.breaks = breaks
  await down('hunted', { x: 40, z: 60, yaw: 0.5 }).catch(() => {})
  expect(await runs(2)).toBe(false)
  expect(back).toHaveLength(1)
  expect([back[0]!.x, back[0]!.z, Math.sin(back[0]!.yaw)]).toEqual([40, 60, expect.closeTo(Math.sin(0.5), 6)])
  expect(told.filter((t) => t === 'fails')).toHaveLength(1)
  expect([things.day.visible, things.hidden.visible, it_.dark()]).toEqual([true, false, 0])
  vi.restoreAllMocks()
})

it('lets him walk on by day where the night cannot be laid', async () => {
  it_.choose('calm')
  it_.goes('landing')
  await waits()
  stands = { x: 1, z: 1, yaw: 0 }
  night.asked[0]!.fail()
  expect(await runs(4)).toBe(false)
  expect(told).toEqual(['fails'])
  expect(it_.dark()).toBe(0)
})
