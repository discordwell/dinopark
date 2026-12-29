/** R85: a drag with the walk tool lays a line of cells the way the pointer went. */
import { Scene } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'
import { createIsoPointer, drawTo, panBy } from './isoPointer.ts'

// While the view goes along with somebody (the town's last evening) a mouse put out of the way, at the window's edge, took it off them for good.
describe('a mouse at the window\'s edge', () => {
  afterEach(() => void vi.unstubAllGlobals())
  /** A pointer over a map whose window has `over` under the mouse. */
  const atEdge = (over: (canvas: HTMLCanvasElement) => unknown) => {
    const heard = new Map<string, (e: unknown) => void>(), on = { addEventListener: (type: string, f: (e: unknown) => void) => heard.set(type, f), removeEventListener: () => {} }
    vi.stubGlobal('window', { ...on, innerWidth: 1280, innerHeight: 720 })
    const canvas = { addEventListener: () => {}, removeEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), style: {} } as unknown as HTMLCanvasElement
    vi.stubGlobal('document', { ...on, elementFromPoint: () => over(canvas) })
    const p = createIsoPointer({ canvas, camera: createIsoCamera(), scene: new Scene(), grid: { cellSize: 24, origin: { x: 0, z: 0 }, width: 30, height: 20 } as never, bounds: { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }, view: { target: { x: 300, z: 200 }, step: 3 } })
    return { p, move: (clientX: number) => heard.get('pointermove')!({ clientX, clientY: 400, pointerType: 'mouse' }), rests: (seconds: number, atEdges?: boolean) => { for (let t = 0; t < seconds; t += 0.05) p.frame(0.05, atEdges) } }
  }
  it('moves the view once it has rested there, but not while the view goes along with something', () => {
    const { p, move, rests } = atEdge((canvas) => canvas), was = p.view()
    move(1279)
    rests(1, false)
    expect(p.view()).toEqual(was)
    rests(0.25)
    move(1200)
    rests(1)
    move(1279)
    rests(0.25)
    expect(p.view()).toEqual(was)
    rests(0.25)
    expect(p.view().target.x).toBeGreaterThan(was.target.x)
  })
  // 2026-12-29: "the map stays where it is while I use the button in the bottom left corner".
  it('leaves the view where it is while a bar, a tray or a window is under it', () => {
    const { p, move, rests } = atEdge(() => ({})), was = p.view()
    move(1279)
    rests(3)
    expect(p.view()).toEqual(was)
  })
})

// day-6, 2026-12-26 (D297): three presses of the wheel on Nettle's evening, and only a leg of it was left to be seen.
describe('the wheel', () => {
  afterEach(() => void vi.unstubAllGlobals())
  it('goes in no nearer than it is told to, out as far as ever, and leaves a view that is nearer already where it is', () => {
    const on = { addEventListener: () => {}, removeEventListener: () => {} }, heard = new Map<string, (e: unknown) => void>()
    vi.stubGlobal('window', { ...on, innerWidth: 1280, innerHeight: 720 })
    vi.stubGlobal('document', on)
    const canvas = { addEventListener: (type: string, f: (e: unknown) => void) => heard.set(type, f), removeEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), style: {} } as never
    const p = createIsoPointer({ canvas, camera: createIsoCamera(), scene: new Scene(), grid: { cellSize: 24, origin: { x: 0, z: 0 } }, bounds: { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }, view: { target: { x: 360, z: 240 }, step: 6 } } as never)
    const wheel = (deltaY: number): number => { vi.stubGlobal('WheelEvent', { DOM_DELTA_LINE: 1 }); heard.get('wheel')!({ preventDefault: () => {}, deltaMode: 0, deltaY, clientX: 640, clientY: 360 }); return p.view().step }
    p.nearest(2)
    expect([wheel(-300), wheel(-300), wheel(-300)]).toEqual([3, 2, 2])
    expect(wheel(300)).toBe(5)
    p.nearest(0)
    expect([wheel(-300), wheel(-300)]).toEqual([2, 0])
    p.nearest(2)
    expect(wheel(-300)).toBe(0)
  })
})

// day-6, 2026-12-26 (D263): the map moved by itself as it was about to click, and an animal was not set down.
describe('a click', () => {
  afterEach(() => void vi.unstubAllGlobals())
  it('is for what lay under the pointer as the button went down, wherever the map has gone since', () => {
    const on = { addEventListener: () => {}, removeEventListener: () => {} }, heard = new Map<string, (e: unknown) => void>()
    vi.stubGlobal('window', { ...on, innerWidth: 1280, innerHeight: 720 })
    vi.stubGlobal('document', on)
    const canvas = { addEventListener: (type: string, f: (e: unknown) => void) => heard.set(type, f), removeEventListener: () => {}, setPointerCapture: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), style: {} } as unknown as HTMLCanvasElement
    const picked: { i: number; j: number }[] = [], during: unknown[] = []
    const p = createIsoPointer({ canvas, camera: createIsoCamera(), scene: new Scene(), grid: { cellSize: 24, origin: { x: 0, z: 0 } }, bounds: { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }, view: { target: { x: 300, z: 200 }, step: 3 }, onPick: (h) => { picked.push(h.cell); during.push(p.hover()?.cell) } })
    const at = { button: 0, pointerId: 1, clientX: 640, clientY: 360, pointerType: 'mouse' }
    heard.get('pointerdown')!(at)
    heard.get('pointermove')!(at)
    const meant = p.hover()!.cell
    p.show({ target: { x: 420, z: 300 }, step: 3 })
    p.frame(0.1, false)
    expect(p.hover()!.cell).not.toEqual(meant)
    heard.get('pointerup')!(at)
    expect(picked).toEqual([meant])
    expect(during).toEqual([meant])
    expect(p.hover()!.cell).not.toEqual(meant)
  })
})

describe('the pan keys', () => {
  const far = (v: { x: number; z: number }) => Math.hypot(v.x, v.z)
  it('never move the view further in one slow frame than in a quick one (a stranger at three frames a second was thrown to the map edge)', () => {
    const quick = far(panBy(1, 0, PLAN_LOOK.panStepSeconds, 4))
    expect(quick).toBeGreaterThan(0)
    expect(far(panBy(1, 0, 0.35, 4))).toBeCloseTo(quick, 6)
    expect(far(panBy(1, 0, 5, 4))).toBeCloseTo(quick, 6)
  })
  it('move a held key steadily: the same distance each frame of the same length', () => {
    const a = panBy(0, 1, 1 / 60, 4), b = panBy(0, 1, 1 / 60, 4)
    expect(a).toEqual(b)
    expect(far(panBy(0, 1, 1 / 30, 4))).toBeCloseTo(2 * far(a), 6)
  })
})

describe('a drawn line', () => {
  it('fills the cells between two the pointer crossed, one side then the other, as a road is laid', () => {
    expect(drawTo([{ i: 0, j: 0 }], { i: 2, j: 1 })).toEqual([{ i: 0, j: 0 }, { i: 1, j: 0 }, { i: 2, j: 0 }, { i: 2, j: 1 }])
  })

  it('takes the line back when the pointer comes back over it', () => {
    const out = drawTo([{ i: 0, j: 0 }, { i: 1, j: 0 }, { i: 2, j: 0 }], { i: 1, j: 0 })
    expect(out).toEqual([{ i: 0, j: 0 }, { i: 1, j: 0 }])
  })

  it('starts where the press is when there is no line yet', () => {
    expect(drawTo([], { i: 4, j: 5 })).toEqual([{ i: 4, j: 5 }])
  })
})
