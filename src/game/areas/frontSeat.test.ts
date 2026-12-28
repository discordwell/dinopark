/**
 * The front seat of his own rides (R405): before his night nothing on any page has a word of it; and while he sits, the island goes at a person's pace,
 * and has its clock and its view back when he gets up, by the round's end or by Escape.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Object3D, Vector3, type OrthographicCamera } from 'three'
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
import { SORT, worldMaker, type DrawnWorld } from '../../core/geom/drawnWorld.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'
import type { IslandView } from './areasScene.ts'
import { FOV, createFrontSeat, type FrontSeat, type SeatFrame } from './frontSeat.ts'
import { createSeatAnswers } from './seatAnswers.ts'
import { underLid } from './underLid.ts'

/** The plan's own camera over a view of the island, in the metres of the area whose corner this is (areasScene.ts `place`). */
function applyIsoAt(camera: OrthographicCamera, view: IslandView, corner: { readonly x: number; readonly z: number }): void {
  const back = new Vector3(Math.SQRT1_2 * Math.cos(Math.PI / 6), 0.5, Math.SQRT1_2 * Math.cos(Math.PI / 6)).multiplyScalar(9000), aspect = 1280 / 720
  Object.assign(camera, { left: -view.half * aspect, right: view.half * aspect, top: view.half, bottom: -view.half, near: 1, far: 24000 })
  camera.position.set(view.x - corner.x, 0, view.z - corner.z).add(back)
  camera.lookAt(view.x - corner.x, 0, view.z - corner.z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

const ROOT = join(import.meta.dirname, '..', '..', '..')

describe('before the night', () => {
  it('no source of the page has a word of it but the one that is asked for after it, and every card asks', () => {
    const files = (readdirSync(join(ROOT, 'src'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')), says: string[] = [], asks: string[] = []
    for (const f of [...files.map((f) => join('src', f)), 'index.html']) {
      const text = readFileSync(join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '')
      if (/front seat|cabin yourself|down here since|gets you up|from its hatch|shuts the lid|hatch is by the fence|back to building|where you want to stand/i.test(text)) says.push(f)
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
    // Nor is there a sign to walk, nor any going down by it (R444).
    expect(page).toMatch(/const mayWalk = \(\): boolean => hasSeat\(r\) && /)
    expect(page).toMatch(/walk: mayWalk\(\) \? \{ sign: SEAT_WORDS\.walk/)
    expect(page.match(/SEAT_WORDS\.(walk|where)\b/g)).toHaveLength(2)
    expect(page.match(/seat\.stand\(/g)).toHaveLength(2)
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
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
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
      ...page, headless: true, view: () => had, origin: () => ({ x: 1000, z: 2000 }), cue: (c) => heard.push(c.sound), first: () => told.firsts++ === 0, down() {}, hangs: () => frame, up: (v) => told.ups.push(v),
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
      ...fakePage(), headless: true, view: () => had, origin: () => ({ x: 1000, z: 2000 }), cue: (c) => heard.push(c.sound), first: () => firsts++ === 0, down() {}, hangs: () => true, up: (v) => ups.push(v),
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

describe('on his own feet (R444)', () => {
  const CORNER = { x: 1000, z: 2000 }, had = { x: 1100, z: 2090, half: 120 }
  /** A lawn with a wall across it at x = 110 from z = 60 to 120, and a house over 80 to 90. */
  const lawn = (): DrawnWorld => {
    const m = worldMaker({ x0: 0, z0: 0, x1: 720, z1: 480 })
    m.add(110, 0, 60, 110, 0, 120, 110, 3, 120, SORT.thing); m.add(110, 0, 60, 110, 3, 120, 110, 3, 60, SORT.thing)
    return m.done()
  }
  const stand = (x = 100, z = 90) => {
    const ups: IslandView[] = [], heard: string[] = [], world = lawn()
    let known = false, down = 0
    const seat = createFrontSeat({
      ...fakePage(), headless: true, view: () => had, origin: () => CORNER, cue: (c) => heard.push(c.sound), first: () => { throw new Error('it is no ride') }, down: () => void down++, hangs: () => false, up: (v) => ups.push(v), rides: () => { throw new Error('it is no ride') },
      underfoot: { world: (now) => (known ||= now === true) ? world : null, ground: () => 0, rounds: () => [], may: (px, pz) => !(px > 80 && px < 90 && pz > 60 && pz < 120) },
    })
    seat.stand(x, z)
    let last: SeatFrame | null = null
    const on = (seconds: number): SeatFrame | null => { for (let i = 0; i < Math.round(seconds * 60); i++) last = seat.frame(1 / 60); return last }
    const key = (code: string, is: boolean): void => { const e = { code, preventDefault() {} } as KeyboardEvent; if (is) seat.key(e); else seat.released(e) }
    return { seat, ups, heard, on, key, reads: () => { known = true }, downs: () => down }
  }

  it('begins with the plan as he had it, and is one way down without a jump to his eyes, where he clicked', () => {
    const { seat, on, downs } = stand(), first = seat.frame(0)!, lens = first.lens!, plan = createIsoCamera()
    expect(downs()).toBe(1)
    // What lies on the ground is at the same place of the page as on the plan.
    applyIsoAt(plan, had, CORNER)
    for (const [x, z] of [[100, 90], [160, 90], [60, 20]] as const) {
      const a = new Vector3(x, 0, z).project(lens), b = new Vector3(x, 0, z).project(plan)
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.03)
    }
    // Each picture as much nearer as the last, to a tenth.
    let was = lens.position.y, most = 0
    for (let t = 0; t < 1.49; t += 1 / 60) { const y = seat.frame(1 / 60)!.lens!.position.y; most = Math.max(most, was / y); expect(y).toBeLessThanOrEqual(was + 1e-3); was = y }
    expect(most).toBeLessThan(1.25)
    const down = on(0.1)!
    expect(down.life).toBe(1)
    expect(down.lens!.position.y).toBeCloseTo(1.65, 5)
    expect([down.lens!.position.x, down.lens!.position.z]).toEqual([100, 90])
    expect(down.lens!.fov).toBe(FOV)
    // He looks the way the plan looked: north-west.
    const way = new Vector3(0, 0, -1).applyQuaternion(down.lens!.quaternion)
    expect([way.x, way.y, way.z].map((v) => +v.toFixed(3))).toEqual([-0.707, 0, -0.707])
  })
  it('walks three metres a second the way he looks, runs six, and stops at a wall; the island nearly stands', () => {
    const { seat, on, key, heard } = stand()
    on(1.6)
    seat.faces(Math.PI / 2, 0)
    expect(seat.pace()).toBeCloseTo(RUN_CLOCK.ticksASecond * 0.08)
    key('KeyW', true); on(2)
    expect(seat.where()!.x).toBeGreaterThan(105.6)
    expect(seat.where()!.x).toBeLessThan(106.1)
    expect(heard.filter((s) => s === 'step.walk').length).toBeGreaterThan(5)
    key('ShiftLeft', true); on(2)
    expect(heard).toContain('step.sprint')
    expect(seat.where()!.x).toBeCloseTo(110 - 0.35, 1)
    key('KeyW', false); key('KeyS', true); on(1); key('KeyS', false); on(0.5)
    const at = seat.where()!.x
    on(1)
    expect(seat.where()!.x).toBe(at)
    expect(at).toBeLessThan(106)
  })
  it('sets him down beside a house he clicked on, the last of the way going there', () => {
    const { seat, on, reads } = stand(82, 90)
    on(0.5); reads(); on(1.2)
    expect(seat.where()!.x).toBeLessThanOrEqual(80)
    expect(seat.where()!.x).toBeGreaterThan(78)
  })
  it('goes up from where he stands to the plan over that place, and on Escape in his fall back to what he had', () => {
    const a = stand()
    a.on(1.6); a.seat.faces(Math.PI, 0); a.key('KeyW', true); a.on(4); a.key('Escape', true)
    expect(a.ups).toHaveLength(0)
    a.on(1.3)
    const { x, z } = a.ups[0]!
    expect(a.ups).toHaveLength(1)
    expect([x, z - CORNER.z < 79, a.ups[0]!.half]).toEqual([CORNER.x + 100, true, had.half])
    expect(a.seat.on()).toBe(false)
    const b = stand()
    b.on(0.7); b.key('Escape', true); b.on(1)
    expect(b.ups).toEqual([had])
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
