/**
 * The front seat of his own rides (R405): before his night nothing on any page has a word of it; and while he sits, the island goes at a person's pace,
 * and has its clock and its view back when he gets up, by the round's end or by Escape.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Object3D, Vector3 } from 'three'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { SEAT } from '../../core/areas/frontSeat.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { seatRow } from '../running/rideCard.ts'
import type { CarNow } from '../running/rideHand.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { FOV, createFrontSeat, type FrontSeat } from './frontSeat.ts'
import { createSeatAnswers } from './seatAnswers.ts'
import { underLid } from './underLid.ts'

const ROOT = join(import.meta.dirname, '..', '..', '..')

describe('before the night', () => {
  it('no source of the page has a word of it but the one that is asked for after it, and every card asks', () => {
    const files = (readdirSync(join(ROOT, 'src'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')), says: string[] = [], asks: string[] = []
    for (const f of [...files.map((f) => join('src', f)), 'index.html']) {
      const text = readFileSync(join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '')
      if (/front seat|cabin yourself|down here since|gets you up|from its hatch|shuts the lid|hatch is by the fence/i.test(text)) says.push(f)
      for (const line of text.split('\n')) {
        if (/SEAT_WORDS\.(train|cabin)/.test(line)) asks.push(/host\.seat\?\.\(\) \? \{ seat: SEAT_WORDS/.test(line) ? 'asks' : `${f} does not ask`)
        if (/SEAT_WORDS\.lid/.test(line)) asks.push(/ && hatchOf\(shownPen\.id\) \? \{ \.\.\.clicked, hatch: SEAT_WORDS/.test(line) ? 'asks' : `${f} does not ask`)
      }
    }
    expect(says).toEqual([join('src', 'core', 'view', 'seatWords.ts')])
    expect(asks).toEqual(['asks', 'asks', 'asks'])
    // Where the hatches are nobody works out before it, for a pen that stands or for one in his hand.
    const page = readFileSync(join(ROOT, 'src/game/areas/areasGame.ts'), 'utf8')
    expect(page.match(/hatches\.(standing|held)\(/g)).toHaveLength(2)
    expect(page).toMatch(/const area = hasSeat\(r\) \? areaOf\(r\.isle, active\) : undefined; return \(area && hatches\.standing\(/)
    expect(page).toMatch(/const after = hasSeat\(r\) && [^;]*; return after && hatches\.held\(/)
    expect(seatRow(undefined)).toBe('')
    expect(seatRow(SEAT_WORDS.train)).toContain('Take the front seat')
  })

  it('the zoo has no seat to give', () => {
    expect(readFileSync(join(ROOT, 'src/game/running/runGame.ts'), 'utf8')).not.toMatch(/\b(hasSeat|createFrontSeat|sits:|seat:)/)
  })
})

/** As much of a page as the seat needs. */
function fakePage(): { readonly overlay: HTMLElement; readonly canvas: HTMLCanvasElement } {
  const el = (): Record<string, unknown> => {
    const names = new Set<string>(), inside = new Map<string, unknown>()
    return {
      style: {}, append() {}, remove() {}, addEventListener() {}, removeEventListener() {}, textContent: '',
      classList: { add: (n: string) => names.add(n), remove: (n: string) => names.delete(n), contains: (n: string) => names.has(n), toggle: (n: string, on: boolean) => (on ? names.add(n) : names.delete(n)) },
      querySelector(s: string) { if (!inside.has(s)) inside.set(s, el()); return inside.get(s) },
    }
  }
  vi.stubGlobal('document', { createElement: el, documentElement: el(), addEventListener() {}, removeEventListener() {}, pointerLockElement: null, hasFocus: () => true })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 720)
  return { overlay: el() as unknown as HTMLElement, canvas: el() as unknown as HTMLCanvasElement }
}
afterEach(() => vi.unstubAllGlobals())

describe('while he sits', () => {
  const FIRST = RUN_CLOCK.ticksASecond, had = { x: 500, z: 400, half: 210 }
  let seat: FrontSeat, stands: boolean, lean: number, frame: boolean, heard: string[], told: { ups: unknown[]; firsts: number; waits: (number | null)[]; mine: unknown[] }
  /** So many seconds of the page. */
  const on = (seconds: number): void => { for (let i = 0; i < Math.round(seconds * 30); i++) seat.frame(1 / 30) }
  beforeEach(() => {
    const page = fakePage(), car = new Object3D()
    stands = false
    lean = 0
    frame = true
    heard = []
    told = { ups: [], firsts: 0, waits: [], mine: [] }
    car.position.set(40, 6, 30)
    const now = (): CarNow => ({ car: car.rotateZ(lean - car.rotation.z), kind: 'train', stands, v: stands ? 0 : 12, slope: 0, chain: false, falls: 0, riders: 4 }) as unknown as CarNow
    seat = createFrontSeat({
      ...page, headless: true, ground: () => 0, view: () => had, origin: () => ({ x: 1000, z: 2000 }), cue: (c) => heard.push(c.sound), first: () => told.firsts++ === 0, down() {}, hangs: () => frame, up: (v) => told.ups.push(v),
      rides: () => ({ car: now, next: () => ({ k: 0, at: { x: 40, z: 30 } }), mine: (m: unknown) => void told.mine.push(m), waits: (w: number | null) => void told.waits.push(w) }) as never,
    })
  })

  it('hurries the clock till the train is in, slows it to a person\'s pace as it leaves, and gives everything back at the end of the round', () => {
    expect(seat.pace()).toBeNull()
    seat.take(7)
    expect(seat.pace()).toBe(FIRST * SEAT.waits)
    expect(seat.rides()).toBe(false)
    on(2)
    expect(seat.rides(), 'the train is not in yet').toBe(false)
    stands = true
    on(1)
    expect(seat.rides()).toBe(true)
    expect(seat.pace()).toBe(FIRST)
    expect(told.mine.at(-1)).toEqual({ ride: 7, k: 0 })
    stands = false
    on(SEAT.eases / 2)
    expect(seat.pace()).toBeLessThan(FIRST)
    expect(seat.pace()).toBeGreaterThan(FIRST * SEAT.pace)
    on(SEAT.eases)
    expect(seat.pace()).toBeCloseTo(FIRST * SEAT.pace, 6)
    const { lens, view } = seat.frame(1 / 30)!
    expect(lens!.position.x).toBeCloseTo(40, 0)
    expect(view.x).toBeCloseTo(1040, 0)
    stands = true
    on(SEAT.eases + 0.1)
    expect(seat.pace()).toBeCloseTo(FIRST, 6)
    on(SEAT.stays + 1)
    expect(seat.on()).toBe(false)
    expect(seat.pace()).toBeNull()
    expect(told).toMatchObject({ ups: [had], firsts: 1 })
    expect([told.mine.at(-1), told.waits.at(-1)]).toEqual([null, null])
  })

  it('sets him down by Escape wherever he is, and while he waits too', () => {
    seat.take(7)
    seat.key({ code: 'Escape' } as KeyboardEvent)
    on(1)
    expect(told.ups).toEqual([had])
    stands = true
    seat.take(7)
    on(2)
    stands = false
    on(4)
    expect(seat.rides()).toBe(true)
    seat.key({ code: 'Escape' } as KeyboardEvent)
    on(1)
    expect(seat.on()).toBe(false)
    expect(told.ups).toEqual([had, had])
  })

  it('goes with half the track\'s lean and rattles with the rails, and does neither where the settings have the shake off', () => {
    const ways = (shake: number): { readonly tilt: number; readonly moves: number } => {
      COMFORT.shake = shake
      stands = true
      seat.take(7)
      on(3)
      stands = false
      const eyes = Array.from({ length: 30 }, () => seat.frame(1 / 30)!.lens!.position.y), { quaternion } = seat.frame(1 / 30)!.lens!
      seat.end()
      on(2)
      return { tilt: Math.abs(Math.asin(new Vector3(1, 0, 0).applyQuaternion(quaternion).y)), moves: Math.max(...eyes) - Math.min(...eyes) }
    }
    lean = 0.6
    const as = ways(1), calm = ways(0)
    COMFORT.shake = 1
    expect(as.tilt).toBeGreaterThan(0.2)
    expect(as.tilt).toBeLessThan(0.4)
    expect(as.moves).toBeGreaterThan(0)
    expect(calm.tilt).toBeCloseTo(0, 6)
    expect(calm.moves).toBe(0)
  })

  it('takes a picture where he presses for one, once, and none while he waits or where there is no frame for it yet', () => {
    const space = { code: 'Space', preventDefault() {} } as KeyboardEvent
    seat.take(7)
    seat.key(space)
    expect(seat.snaps()).toBe(false)
    stands = true
    on(3)
    seat.key(space)
    expect(seat.snaps()).toBe(true)
    expect(seat.snaps()).toBe(false)
    on(1)
    frame = false
    seat.key(space)
    expect(seat.snaps()).toBe(false)
  })
})

describe('under the lid of a pen (R429)', () => {
  const FIRST = RUN_CLOCK.ticksASecond, had = { x: 500, z: 400, half: 210 }, WAYS: PenWays = { pen: 3, hatch: { x: 209, z: 235 }, gate: { x: 216, z: 235 }, out: { x: 1, z: 0 }, bed: { x: 206, z: 243 } }
  // The look's inks are mixed once, and without a page to draw on: before there is as much of one as the seat needs.
  beforeAll(() => void lookStock('builder'))
  const stand = () => {
    const ups: unknown[] = [], heard: string[] = [], in3 = new Object3D()
    let firsts = 0
    const seat = createFrontSeat({
      ...fakePage(), headless: true, ground: () => 0, view: () => had, origin: () => ({ x: 1000, z: 2000 }), cue: (c) => heard.push(c.sound), first: () => firsts++ === 0, down() {}, hangs: () => true, up: (v) => ups.push(v),
      rides: () => { throw new Error('it is no ride') }, lid: (pen) => (pen === 3 ? underLid(WAYS, in3, FOV, () => 0.2, () => ({ x: 209, z: 200 })) : null),
    })
    return { seat, ups, heard, in3, on: (seconds: number) => { let f = null; for (let i = 0; i < Math.round(seconds * 30); i++) f = seat.frame(1 / 30); return f }, firsts: () => firsts }
  }

  it('puts his eyes half a metre over the pen\'s ground, toward its animal, the island at a person\'s pace, till he lets the lid down', () => {
    const { seat, ups, heard, in3, on, firsts } = stand()
    seat.lift(9)
    expect(seat.on(), 'a pen that has no hatch').toBe(false)
    seat.lift(3)
    const f = on(4)!
    expect(seat.rides()).toBe(true)
    expect(f.lens!.position.x).toBeCloseTo(209, 1)
    expect(f.lens!.position.y).toBeCloseTo(0.7, 1)
    expect(f.lens!.getWorldDirection(new Vector3()).z).toBeLessThan(-0.95)
    expect(f.under?.pen).toBe(3)
    expect(seat.pace()).toBeCloseTo(FIRST * SEAT.pace, 6)
    expect(in3.children).toHaveLength(1)
    // He looks up an animal's leg, and no farther down than the rim.
    seat.look(0, -5000)
    expect(on(0.1)!.lens!.getWorldDirection(new Vector3()).y).toBeCloseTo(Math.sin(0.5), 2)
    seat.look(0, 5000)
    expect(on(0.1)!.lens!.getWorldDirection(new Vector3()).y).toBeGreaterThan(-0.2)
    // It stays open for as long as he likes.
    on(120)
    expect(seat.on()).toBe(true)
    seat.key({ code: 'Escape' } as KeyboardEvent)
    on(1)
    expect([seat.on(), ups, in3.children.length]).toEqual([false, [had], 0])
    expect(heard).toEqual(['ui.click', 'hatch.ajar', 'hatch.ajar'])
    // The first ride of his is still to come, and what is said of it.
    expect(firsts()).toBe(0)
  })

  it('takes a picture there, as from a ride', () => {
    const { seat, on } = stand()
    seat.lift(3)
    on(3)
    seat.key({ code: 'Space', preventDefault() {} } as KeyboardEvent)
    expect(seat.snaps()).toBe(true)
  })
})

describe('what answers him', () => {
  const pose = (x: number, clip: string): AnimalPose => ({ x, z: 0, facing: 1.5, clip }) as unknown as AnimalPose
  it('an animal by the track looks up, one that knows him from much further, and calls to him once; one that sleeps sleeps', () => {
    const answers = createSeatAnswers(), at = (): Map<string, AnimalPose> => new Map([['pen:1:0', pose(30, 'graze')], ['pen:2:0', pose(75, 'graze')], ['pen:3:0', pose(75, 'graze')], ['pen:4:0', pose(20, 'sleep')]])
    let poses = at(), calls = 0
    for (let i = 0; i < 60; i++) { poses = at(); calls += answers.animals(poses, { x: 0, z: 0 }, new Set([3]), 1 / 30).length }
    const faces = (k: string): number => { const f = poses.get(k)!.facing; return Math.atan2(Math.sin(f), Math.cos(f)) }
    expect(faces('pen:1:0')).toBeCloseTo(-Math.PI / 2, 2)
    expect(faces('pen:2:0')).toBe(1.5)
    expect(faces('pen:3:0')).toBeCloseTo(-Math.PI / 2, 2)
    expect(poses.get('pen:4:0')).toMatchObject({ clip: 'sleep', facing: 1.5 })
    expect(calls).toBe(1)
  })
  it('people at the rail wave, and nobody far off or up on a ride of his own', () => {
    const guests = Array.from({ length: 40 }, (_, i) => ({ x: i * 4, z: 3, facing: 0, clip: 'idle' })), wave = createSeatAnswers().people(guests as never, { x: 0, z: 0 }).map((g) => (g as { clip?: string }).clip === 'wave')
    expect(wave.slice(0, 10).filter(Boolean).length).toBeGreaterThan(5)
    expect(wave.slice(11).some(Boolean)).toBe(false)
    expect(createSeatAnswers().people([{ x: 2, z: 2, y: 9, facing: 0, clip: 'idle' }] as never, { x: 0, z: 0 })[0]).toMatchObject({ clip: 'idle' })
  })
})
