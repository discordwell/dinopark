// The app shell (unit `shell`). Until it lands this page boots an empty stage and installs a
// window.__dino whose game members reach the contract's stubs.
import { getAsset } from '../assets/registry.ts'
import type { DinoHooks } from '../contract/hooks.ts'
import { assetSpec } from '../contract/asset-names.ts'
import { todo } from '../core/todo.ts'
import { createStage } from '../gfx/stage.ts'

const stage = createStage()
stage.scene.add(getAsset('demo.crate', assetSpec('demo.crate').size).root)
stage.camera.position.set(5, 3.5, 7)
stage.camera.lookAt(0, 1, 0)

let time = 0
const dino: DinoHooks = {
  ready: false,
  state: () => todo('shell: window.__dino.state'),
  view: () => todo('shell: window.__dino.view'),
  act: () => todo('shell: window.__dino.act'),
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
