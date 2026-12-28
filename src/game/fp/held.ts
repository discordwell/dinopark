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
import type { EntityView } from '../../contract/view.ts'
import { HANDS, HELD_DEPTH, PISTOL_HELD } from '../../core/data/look.ts'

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
        node.userData.unheld = node.material
        node.material = Array.isArray(node.material) ? node.material.map(pressed) : pressed(node.material)
      })
    },
    dispose() {
      for (const copy of new Set(copies.values())) copy.dispose()
      copies.clear()
    },
  }
}

/**
 * Round eleven (R121, R122; three strangers did not notice they were armed, R119 adds no word): the frame the
 * rifle first hangs in the hands, taking it is seen as an act. The first frame raises nothing: a night loaded with the
 * rifle in hand. Look round twenty-two (R151; local-7: "Nothing told me I had picked it up."; art/wayout afd4d3ca): the
 * hands and the rifle play the kit's `armAtDoor` together over HANDS.armSeconds, at the eye with no offset of their own
 * (the right hand lets go, the left takes the fore-end, the magazine is seated, both come back to idle), then hand back
 * to the view's own carry, eased down to it from the eye (`from`, the screen's eased heights); the brass row rises with
 * them (hud.ts, `armRise`).
 */
export function createArming(from: (key: string, y: number) => void): (inEye: readonly EntityView[], seconds: number) => readonly EntityView[] {
  // R218 (the coordinating session's, 2026-12-21; night-step-43: "After the map went down, and when I turned near walls, the
  // rifle rose across the screen for about a second. It looked like an inspect pose and hid the view", once as an animal
  // came): the arming is the rifle coming into the hands, from empty hands or the pistol, not the rifle coming back after
  // the map put it away (no hands drawn, or the map in them, is no change of gun). Back from the map it comes up from
  // below the frame over the hands' own easing (HANDS.seconds), as the hands rise to the ready.
  let gun: 'rifle' | 'other' | null = null
  let shown = false
  let ago = Infinity
  return (inEye, seconds) => {
    const has = inEye.some((e) => e.key === 'held:rifle')
    const away = inEye.some((e) => e.key.startsWith('held:map')) || !inEye.some((e) => e.key === 'held:hands')
    const back = has && !shown && gun === 'rifle'
    if (has && gun === 'other') ago = 0
    else ago += seconds
    if (has) gun = 'rifle'
    else if (!away) gun = 'other'
    shown = has
    if (back) for (const e of inEye) if (e.key === 'held:rifle' || e.key === 'held:hands') from(e.key, e.at.y - HANDS.stagedDrop)
    if (ago >= HANDS.armSeconds) return inEye
    return inEye.map((e) => {
      if (e.key !== 'held:rifle' && e.key !== 'held:hands') return e
      from(e.key, 0)
      return { ...e, at: { ...e.at, y: 0 }, clip: 'armAtDoor', clipTime: ago }
    })
  }
}

/** Look round twenty-two: how far up the rifle and the brass row are `ago` seconds after the rifle came to hand, 0 to 1, eased in and out over HANDS.armSeconds. */
export function armRise(ago: number): number {
  const t = Math.min(1, Math.max(0, ago / HANDS.armSeconds))
  return t * t * (3 - 2 * t)
}

/**
 * R207 (the coordinating session's, 2026-12-21: the hands change to the other gun by themselves, "with the picture and a
 * sound that say so"): the frame the pistol takes the empty rifle's place, the hands and the pistol play the pistol's
 * `lower` backwards over PISTOL_HELD.lowerSeconds, up into the frame from below it, as the map's raise takes it down. A
 * shot in that time is drawn as a shot. The rifle coming back into the hands is createArming's.
 */
export function createDrawing(): (inEye: readonly EntityView[], seconds: number) => readonly EntityView[] {
  let rifleWas = false
  let ago = Infinity
  return (inEye, seconds) => {
    const pistol = inEye.some((e) => e.key === 'held:pistol')
    ago = rifleWas && pistol ? 0 : ago + seconds
    rifleWas = inEye.some((e) => e.key === 'held:rifle')
    if (!pistol || ago >= PISTOL_HELD.lowerSeconds) return inEye
    return inEye.map((e) => ((e.key === 'held:pistol' || e.key === 'held:hands') && e.clip !== 'fire' ? { ...e, clip: 'lower', clipTime: PISTOL_HELD.lowerSeconds - ago } : e))
  }
}
