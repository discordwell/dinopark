/** The printing of the map while he plays (press.ts). In 263 a sheet was drawn whole, square by square, on the card and the thread of the night: frames of 250 and 650 ms in its first ten seconds. */
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, OrthographicCamera, Scene, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { describe, expect, it } from 'vitest'
import { drawnIn, pileOf, type Press } from './press.ts'

/** Things of `triangles` each before the lens, one of them seen through. */
function scene(count: number, triangles: number): Group {
  const root = new Group(), g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(triangles * 9), 3))
  for (let i = 0; i < count; i++) { const m = new Mesh(g, new MeshBasicMaterial({ transparent: i === 3 })); m.name = `thing ${i}`; m.frustumCulled = false; root.add(m) }
  return root
}
/** A card that writes down what it was given, and is done with it when it has been asked a few times. */
function card(): { readonly renderer: WebGLRenderer; readonly drawn: string[][]; readonly into: () => WebGLRenderTarget | null } {
  const drawn: string[][] = []
  let target: WebGLRenderTarget | null = null, asked = 0
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: () => ({}), flush() {}, clientWaitSync: () => (++asked % 4 === 0 ? 0 : 2), deleteSync() {} }
  const renderer = {
    autoClear: true, info: { programs: [] }, getContext: () => gl, getRenderTarget: () => target, setRenderTarget: (t: WebGLRenderTarget | null) => { target = t }, getClearAlpha: () => 1, getClearColor: (c: Color) => c, setClearColor() {},
    render(s: Scene, lens: OrthographicCamera) { const seen: string[] = []; s.traverse((o) => { if (o instanceof Mesh && o.visible && o.layers.test(lens.layers)) seen.push(o.name) }); drawn.push(seen) },
  } as unknown as WebGLRenderer
  return { renderer, drawn, into: () => target }
}
const TARGET = { name: 'the sheet' } as unknown as WebGLRenderTarget
const all = (n: number): string[] => Array.from({ length: n }, (_, i) => `thing ${i}`)

describe('the map printed while he plays', () => {
  it('goes to the card a little at a time: everything once, what is seen through last, and the night gets its card back between two steps', async () => {
    const { renderer, drawn, into } = card(), studio = new Scene(), root = scene(24, 20_000), between: (WebGLRenderTarget | null)[] = []
    studio.add(root)
    const press: Press = { renderer, ground: async () => null, alone: () => false, told: () => void between.push(into()) }
    await drawnIn(press, TARGET, studio, new OrthographicCamera(), pileOf(root))
    expect(drawn.length).toBeGreaterThan(4)
    expect(drawn.flat().sort()).toEqual(all(24).sort())
    expect(drawn.at(-1)).toEqual(['thing 3'])
    // No step has more than a fifth of it, and none leaves the printing's own target bound.
    expect(Math.max(...drawn.map((d) => d.length))).toBeLessThanOrEqual(24 / 5)
    expect(between.every((t) => t === null)).toBe(true)
    root.traverse((o) => { expect(o.layers.mask).toBe(1) })
  })

  it('is drawn in one while nobody plays', async () => {
    const { renderer, drawn } = card(), studio = new Scene(), root = scene(24, 20_000)
    studio.add(root)
    await drawnIn({ renderer, ground: async () => null, alone: () => true }, TARGET, studio, new OrthographicCamera(), pileOf(root))
    expect(drawn.map((d) => d.length)).toEqual([24])
  })
})
