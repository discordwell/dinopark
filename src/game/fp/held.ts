/**
 * Unit `fp-view`. What hangs on the eye is drawn over the world: each held material's depth is
 * pressed into the front `HELD_DEPTH.share` of the depth range, after every other change to its
 * vertex shader (the night print's snap included), so the held pieces still hide one another.
 *
 * The look's materials are shared by every asset drawn in its stock, the world's included, so the
 * held pieces get pressed copies; a copy shares its original's uniforms, so what the look and the
 * night set each frame reaches it.
 */
import * as T from 'three'
import { HELD_DEPTH } from '../../core/data/look.ts'

/** The vertex shader's last line: clip z moved from [-w, w] into [-w, -w + 2·share·w]. */
export const PRESS = `gl_Position.z = mix(-gl_Position.w, gl_Position.z, ${HELD_DEPTH.share.toFixed(4)});`

export interface HeldOverWorld {
  /** Draws everything under `root` over the world. Call after the look has patched its materials. */
  over(root: T.Object3D): void
  dispose(): void
}

export function createHeldOverWorld(): HeldOverWorld {
  const copies = new Map<T.Material, T.Material>()
  const pressed = (material: T.Material): T.Material => {
    const done = copies.get(material)
    if (done) return done
    const copy = material.clone()
    if (material instanceof T.ShaderMaterial) (copy as T.ShaderMaterial).uniforms = material.uniforms
    const own = material.onBeforeCompile
    const ownKey = material.customProgramCacheKey()
    copy.customProgramCacheKey = () => `${ownKey}|held`
    copy.onBeforeCompile = (shader, renderer) => {
      own.call(copy, shader, renderer)
      const end = shader.vertexShader.lastIndexOf('}')
      shader.vertexShader = `${shader.vertexShader.slice(0, end)}  ${PRESS}\n}`
    }
    copies.set(material, copy)
    copies.set(copy, copy)
    return copy
  }
  return {
    over(root) {
      root.traverse((node) => {
        if (!(node instanceof T.Mesh || node instanceof T.Line)) return
        node.material = Array.isArray(node.material) ? node.material.map(pressed) : pressed(node.material)
      })
    },
    dispose() {
      for (const copy of new Set(copies.values())) copy.dispose()
      copies.clear()
    },
  }
}
