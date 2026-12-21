/**
 * Regression (2026-12-17, the sprawling door frame): standing in a verge's heliconia, its leaves
 * nearer the eye than your hands hid the hands and the map you held up. Held pieces now draw over
 * the world, through copies of their materials, since the look's stock is shared with the world.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { HANDS, HELD_DEPTH, NIGHT_PRINT, PISTOL_HELD } from '../../core/data/look.ts'
import { PRESS, createArming, createDrawing, createHeldOverWorld } from './held.ts'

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

describe('the first rifle', () => {
  // Found by three strangers (breach-d exposed-088, breach-e, breach-f, rounds nine and ten): the rifle "arrived in
  // the hands unnoticed"; it hung lowered from its first frame. Now it comes up and is worked.
  const piece = (key: string, y = -HANDS.drop): EntityView => ({ key, asset: key === 'held:rifle' ? 'fp.rifle' : 'fp.hands', at: { x: 0, y, z: 0 }, facing: 0, clip: 'walk', clipTime: 0.3, scale: 1, variant: 0, tint: 'none' }) as unknown as EntityView
  // Look round twenty-two (R151; local-7: "Nothing told me I had picked it up."; art/wayout): both play the kit's
  // armAtDoor at the eye, on one clock, then go back to the view's own carry.
  it('plays armAtDoor on the hands and rifle together at the eye over HANDS.armSeconds, the frame it is first in the hands', () => {
    const starts: [string, number][] = []
    const arming = createArming((key, y) => starts.push([key, y]))
    expect(arming([piece('held:hands')], 0.1)).toEqual([piece('held:hands')])
    const first = arming([piece('held:hands'), piece('held:rifle')], 0.1)
    expect(first.map((e) => [e.clip, e.clipTime, e.at.y])).toEqual([['armAtDoor', 0, 0], ['armAtDoor', 0, 0]])
    expect(starts).toEqual([['held:hands', 0], ['held:rifle', 0]])
    const mid = arming([piece('held:hands'), piece('held:rifle')], HANDS.armSeconds / 2)
    expect(mid.map((e) => e.clipTime)).toEqual([HANDS.armSeconds / 2, HANDS.armSeconds / 2])
    const later = arming([piece('held:hands'), piece('held:rifle')], HANDS.armSeconds)
    expect(later).toEqual([piece('held:hands'), piece('held:rifle')])
  })
  it('raises nothing when the night opens with the rifle in hand', () => {
    const starts: [string, number][] = []
    const arming = createArming((key, y) => starts.push([key, y]))
    expect(arming([piece('held:hands'), piece('held:rifle')], 0.1).map((e) => e.clip)).toEqual(['walk', 'walk'])
    expect(starts).toEqual([])
  })

  // R218 (night-step-43, frames 380 and 485: "After the map went down ... the rifle rose across the screen for about a
  // second. It looked like an inspect pose and hid the view", once as an animal came): the map put the rifle away, and
  // its coming back is no new rifle; it comes up from below the frame as the hands rise to the ready.
  it('does not work the rifle again when it comes back after the map, and works it when it takes the pistol\'s place', () => {
    const starts: [string, number][] = []
    const arming = createArming((key, y) => starts.push([key, y]))
    const rifle = [piece('held:hands'), piece('held:rifle')]
    const map = [{ ...piece('held:map', 0), asset: 'fp.map' } as EntityView]
    arming(rifle, 0.1)
    arming(map, 0.5)
    arming(map, 2)
    const back = arming(rifle, 0.1)
    expect(back.map((e) => e.clip)).toEqual(['walk', 'walk'])
    expect(starts).toEqual([['held:hands', -HANDS.drop - HANDS.stagedDrop], ['held:rifle', -HANDS.drop - HANDS.stagedDrop]])
    const pistol = [piece('held:hands'), { ...piece('held:pistol'), asset: 'fp.pistol' } as EntityView]
    arming(pistol, 0.1)
    arming(map, 0.5)
    expect(arming(rifle, 0.1).map((e) => e.clip)).toEqual(['armAtDoor', 'armAtDoor'])
  })
})

// R207 (the coordinating session's; night-step-31: "The pistol and its 5 rounds never showed again. I never found how to
// switch back."): the hands change to the pistol by themselves when the rifle is empty, and the change is seen.
describe('the pistol drawn when the rifle is empty', () => {
  const piece = (key: string, clip = 'walk'): EntityView => ({ key, asset: key === 'held:hands' ? 'fp.hands' : key === 'held:rifle' ? 'fp.rifle' : 'fp.pistol', at: { x: 0, y: 0, z: 0 }, facing: 0, clip, clipTime: 0.2, scale: 1, variant: 0, tint: 'none' }) as unknown as EntityView
  const rifle = [piece('held:hands'), piece('held:rifle')]
  const pistol = [piece('held:hands'), piece('held:pistol')]

  it("comes up from below the frame: the pistol's lower played backwards, the frame it takes the rifle's place", () => {
    const drawing = createDrawing()
    expect(drawing(rifle, 0.05)).toEqual(rifle)
    const first = drawing(pistol, 0.05)
    expect(first.map((e) => [e.clip, e.clipTime])).toEqual([['lower', PISTOL_HELD.lowerSeconds], ['lower', PISTOL_HELD.lowerSeconds]])
    const mid = drawing(pistol, PISTOL_HELD.lowerSeconds / 2)
    expect(mid.map((e) => e.clipTime)).toEqual([PISTOL_HELD.lowerSeconds / 2, PISTOL_HELD.lowerSeconds / 2])
    expect(drawing(pistol, PISTOL_HELD.lowerSeconds)).toEqual(pistol)
  })

  it('draws a shot in that time as a shot, and raises nothing for a pistol that follows no rifle', () => {
    const drawing = createDrawing()
    drawing(rifle, 0.05)
    const fired = [piece('held:hands', 'fire'), piece('held:pistol', 'fire')]
    expect(drawing(fired, 0.05)).toEqual(fired)
    const fresh = createDrawing()
    expect(fresh(pistol, 0.05)).toEqual(pistol)
    expect(fresh([piece('held:hands')], 0.05)).toEqual([piece('held:hands')])
    expect(fresh(pistol, 0.05)).toEqual(pistol)
  })
})

