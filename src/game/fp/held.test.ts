/**
 * Regression (2026-12-17, the sprawling door frame): standing in a verge's heliconia, its leaves
 * nearer the eye than your hands hid the hands and the map you held up. Held pieces now draw over
 * the world, through copies of their materials, since the look's stock is shared with the world.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { HELD_DEPTH, NIGHT_PRINT } from '../../core/data/look.ts'
import { PRESS, createHeldOverWorld } from './held.ts'

const ndcZ = (camera: T.PerspectiveCamera, metres: number): { z: number; w: number } => {
  const v = new T.Vector4(0, 0, -metres, 1).applyMatrix4(camera.projectionMatrix)
  return { z: v.z, w: v.w }
}

describe('held pieces over the world', () => {
  it('a held map half a metre out is nearer in depth than a leaf a tenth of a metre from the eye', () => {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 16 / 9, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.updateProjectionMatrix()
    // PRESS in depth after the divide: z' = mix(-w, z, share) / w.
    const held = (metres: number) => {
      const { z, w } = ndcZ(camera, metres)
      return (-w + (z + w) * HELD_DEPTH.share) / w
    }
    const leaf = ndcZ(camera, 0.1)
    expect(held(0.5)).toBeLessThan(leaf.z / leaf.w)
    // The held pieces keep their own order: a hand behind the map stays behind it.
    expect(held(0.7)).toBeGreaterThan(held(0.5))
  })

  // Regression (the fourth night, frame 29): standing against a building, the wall cut a dark band down the held map.
  it('a held map is nearer in depth than a wall the eye stands so close to that the near plane cuts it', () => {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 16 / 9, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.updateProjectionMatrix()
    const held = (metres: number) => {
      const { z, w } = ndcZ(camera, metres)
      return (-w + (z + w) * HELD_DEPTH.share) / w
    }
    // The wall's face a hundredth beyond the near plane, where the plane cuts it.
    const wall = ndcZ(camera, NIGHT_PRINT.near * 1.01)
    expect(held(0.7)).toBeLessThan(wall.z / wall.w)
  })

  it('presses copies of the held materials after their own shader changes, and leaves the shared stock as it is', () => {
    // The look's stock material, drawn by the world as well as the hands.
    const stock = new T.ShaderMaterial({ uniforms: { lookTime: { value: 0 } } })
    stock.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('}', '  gl_Position.xy = floor(gl_Position.xy);\n}')
    }
    const world = new T.Mesh(new T.BoxGeometry(), stock)
    const hand = new T.Mesh(new T.BoxGeometry(), stock)
    const finger = new T.Mesh(new T.BoxGeometry(), stock)
    const held = createHeldOverWorld()
    held.over(new T.Group().add(hand, finger))
    held.over(hand)

    expect(world.material).toBe(stock)
    expect(hand.material).not.toBe(stock)
    expect(finger.material).toBe(hand.material)
    const copy = hand.material as T.ShaderMaterial
    expect(copy.uniforms).toBe(stock.uniforms)

    const compile = (m: T.Material) => {
      const shader = { vertexShader: 'void main() {\n  gl_Position = vec4(0.0);\n}', fragmentShader: '', uniforms: {} } as unknown as T.WebGLProgramParametersWithUniforms
      m.onBeforeCompile(shader, {} as T.WebGLRenderer)
      return shader.vertexShader.trim().split('\n').map((l) => l.trim())
    }
    const lines = compile(copy)
    expect(lines.at(-2)).toBe(PRESS)
    expect(lines.filter((l) => l === PRESS)).toHaveLength(1)
    expect(lines.indexOf('gl_Position.xy = floor(gl_Position.xy);')).toBeLessThan(lines.indexOf(PRESS))
    expect(copy.customProgramCacheKey()).toMatch(/\|held$/)
    expect(compile(stock)).not.toContain(PRESS)
    expect(stock.customProgramCacheKey()).not.toMatch(/held/)
    held.dispose()
  })
})
