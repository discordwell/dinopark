import { getAsset } from '../assets/registry.ts'
import { createStage } from '../gfx/stage.ts'

/** The headless player's handle on the game. See docs/dev/headless.md. */
export interface DinoHooks {
  ready: boolean
  state(): unknown
  act(input: unknown): void
  /** Advances the game clock by `seconds` and draws one frame. */
  step(seconds: number): void
}

declare global {
  interface Window {
    __dino?: DinoHooks
  }
}

const stage = createStage()
stage.scene.add(getAsset('placeholder', [2, 2, 2]).root)
stage.camera.position.set(5, 3.5, 7)
stage.camera.lookAt(0, 1, 0)

let time = 0
const dino: DinoHooks = {
  ready: false,
  state: () => ({ time }),
  act: () => {},
  step(seconds) {
    time += seconds
    stage.render()
  },
}
window.__dino = dino

if (new URLSearchParams(location.search).get('headless') === '1') {
  dino.step(0)
} else {
  let last = performance.now()
  stage.renderer.setAnimationLoop((now) => {
    dino.step((now - last) / 1000)
    last = now
  })
}
dino.ready = true
