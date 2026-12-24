/** @see compiled.ts: a material thrown away while its program is waited for (2026-12-24) broke three's own waiting inside a timer, and the promise never ended. */
import type { WebGLRenderer } from 'three'
import { Material, PerspectiveCamera, Scene } from 'three'
import { expect, it } from 'vitest'
import { compiled } from './compiled.ts'

function card(ready: () => boolean) {
  const [kept, thrown] = [new Material(), new Material()]
  const has = new Map<Material, { currentProgram?: { isReady: () => boolean } }>([[kept, { currentProgram: { isReady: ready } }], [thrown, { currentProgram: { isReady: () => false } }]])
  const renderer = { compile: () => new Set([kept, thrown]), extensions: { has: () => true }, properties: { get: (m: Material) => { if (!has.has(m)) has.set(m, {}); return has.get(m)! } } }
  return { renderer: renderer as unknown as WebGLRenderer, throwAway: () => has.delete(thrown) }
}
const after = (ms: number): Promise<'waits'> => new Promise((done) => setTimeout(() => done('waits'), ms))

it('is done though something it waited for was thrown away meanwhile, and not before the rest is ready', async () => {
  let ready = false
  const { renderer, throwAway } = card(() => ready), over = compiled(renderer, new Scene(), new PerspectiveCamera()).then(() => 'done' as const)
  expect(await Promise.race([over, after(40)])).toBe('waits')
  throwAway()
  expect(await Promise.race([over, after(40)])).toBe('waits')
  ready = true
  expect(await Promise.race([over, after(400)])).toBe('done')
})
