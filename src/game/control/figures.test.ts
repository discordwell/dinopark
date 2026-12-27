/**
 * The control screen's figures are taken off the card a little at a time (2026-12-24: all at once as the chair turned, they held the page up for one to four
 * seconds in the middle of the alarm).
 */
import type { WebGLRenderer } from 'three'
import { Color } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createFigures } from './figures.ts'

/** A card that counts what it is asked to draw and to wait for. */
function card() {
  const asked = { drawn: 0, waited: 0, refused: 0 }
  /** As WebGL has it: with a buffer bound to read into, a read into memory is refused. Three binds one for as long as an asynchronous read takes. */
  let bound = false
  const renderer = {
    shadowMap: { enabled: true }, autoClear: true, getRenderTarget: () => null, setRenderTarget() {}, getClearColor: (c: Color) => c, getClearAlpha: () => 1, setClearColor() {}, clear() {},
    render() { asked.drawn++ }, compile: () => new Set(), extensions: { has: () => true }, readRenderTargetPixels() { asked.waited++; if (bound) asked.refused++ },
    readRenderTargetPixelsAsync: () => { bound = true; return new Promise<void>((done) => setTimeout(() => { bound = false; done() }, 5)) },
    getContext: () => ({ PIXEL_PACK_BUFFER: 1, bindBuffer: (_: number, buffer: object | null) => { bound = buffer !== null } }),
  }
  return { asked, renderer: renderer as unknown as WebGLRenderer }
}
beforeEach(() => {
  // A canvas nobody looks at: the animals' own plates are painted on one too.
  const context = new Proxy<Record<string, unknown>>({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (of, key) => of[key as string] ?? (() => ({ width: 1, addColorStop() {} })), set: () => true })
  vi.stubGlobal('window', { devicePixelRatio: 2 })
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
})
afterEach(() => vi.unstubAllGlobals())

it('draws nothing as it is made, a few strips in a frame, and waits for none it was given time for', async () => {
  const { asked, renderer } = card(), pens = [{ id: 1, species: 'velociraptor' as const }, { id: 2, species: 'triceratops' as const }]
  const figures = createFigures(renderer, pens, [1], 1)
  expect(asked.drawn).toBe(0)
  let most = 0, still = 0
  for (let frame = 0; frame < 2000 && still < 20; frame++) {
    const before = asked.drawn
    figures.more(4)
    most = Math.max(most, asked.drawn - before)
    still = asked.drawn === before ? still + 1 : 0
    await new Promise((done) => setTimeout(done, 0))
  }
  // Three strips of at most sixteen pictures.
  expect(most).toBeLessThanOrEqual(48)
  expect(asked.drawn).toBeGreaterThan(150)
  for (const way of [0, 1, 2, 3]) figures.get('velociraptor', 'run', way, { x: Math.sin(way), y: Math.cos(way) }, 'out', figures.of(1))
  figures.get('triceratops', 'stand', 0, { x: 1, y: -1 }, 'home', figures.of(2))
  expect(asked.waited).toBe(0)
  // One nobody foresaw is taken at once.
  figures.get('triceratops', 'eat', 1, { x: 1, y: 0 }, 'out', figures.of(2))
  expect(asked.waited).toBe(1)
}, 60_000)

// Seen in play-tests and then in real time (tools/proof/crewCards.check.ts): the crews' cards were empty, taken as the chair turned with strips still on their way.
it('takes a picture that is wanted at once whole, while strips are on their way', async () => {
  const { asked, renderer } = card(), figures = createFigures(renderer, [{ id: 1, species: 'dilophosaurus' }], [1], 1)
  for (let frame = 0; frame < 6; frame++) { figures.more(4); await Promise.resolve() }
  expect(asked.drawn).toBeGreaterThan(0)
  figures.get('dilophosaurus', 'dead', 0, { x: 1, y: -1 }, 'home', figures.of(1))
  expect(asked.waited).toBe(1)
  expect(asked.refused).toBe(0)
})
