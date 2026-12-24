import type { Camera, Object3D, Scene, WebGLProgram, WebGLRenderer } from 'three'

const EVERY_MS = 10

/**
 * Asks the card for the programs of all that is in `scene` and is done when it has them, as three's `compileAsync`; but what is thrown away meanwhile is waited for
 * no longer. Three's own asks its program whether it is ready, finds none, and breaks inside a timer: nobody can catch it, and whoever waits waits for ever
 * ("Cannot read properties of undefined (reading 'isReady')", 2026-12-24, in two save checks of about twenty).
 */
export function compiled(renderer: WebGLRenderer, scene: Object3D, camera: Camera, target: Scene | null = null): Promise<void> {
  const left = renderer.compile(scene, camera, target)
  return new Promise((done) => {
    const ask = (): void => {
      for (const material of left) {
        const { currentProgram } = renderer.properties.get(material) as { readonly currentProgram?: WebGLProgram & { isReady(): boolean } }
        if (currentProgram === undefined || currentProgram.isReady()) left.delete(material)
      }
      if (left.size === 0) done()
      else setTimeout(ask, EVERY_MS)
    }
    // Where the card cannot say without being held up, it is given a moment first (three does the same).
    if (renderer.extensions.has('KHR_parallel_shader_compile')) ask()
    else setTimeout(ask, EVERY_MS)
  })
}
