/**
 * The breach's light (docs/art/looks/brochure.md, "Printing and projection"): every material in the
 * first-person scene is lit by the look's own model instead of three.js's lights. Ambient plus one
 * Lambert term, up to NIGHT_PRINT.lamp.slots lamps with the look's short falloff (white, or red for
 * a negative power), the light the eye carries, lamp highlights on wet ground, and vertices snapped
 * to the frame's pixel grid. The fog is the scene's; print.ts inks the frame.
 *
 * The scene holds no three.js light at all in the breach, so no light ever changes the program of a
 * material (a change recompiles every material: a minute in software GL).
 *
 * Materials are patched on clones, so an asset's own materials never change for another screen.
 * Shader materials (the rain, an effect, the picked look's own stock) are left as they are: the
 * print still inks their pixels.
 */
import * as T from 'three'
import type { LampView } from '../../contract/view.ts'
import { NIGHT_PRINT, WET_GROUND } from '../../core/data/look.ts'
import { rainfall } from '../../gfx/lighting.ts'
import type { BriefLight } from './brief.ts'

const P = NIGHT_PRINT
const f = (n: number) => n.toFixed(4)

/** One lamp for the model: where its light sits and its power (negative: a red safety light). */
export interface Lamp {
  readonly at: T.Vector3
  readonly power: number
}

export interface NightLight {
  /** Lights every material under `root`, which draws `asset`, by the look's model; hides any three.js light in it. */
  apply(root: T.Object3D, asset: string): void
  /** This frame's lamps: the brief lights first, then the lit lamps nearest `eye`, up to the slots. */
  frame(lamps: readonly LampView[], brief: readonly BriefLight[], eye: T.Vector3): void
  dispose(): void
}

/** The lamps every patched material reads, shared by reference. */
interface Uniforms {
  readonly lookLamps: { value: T.Vector4[] }
  readonly lookViewport: { value: T.Vector2 }
}

export function createNightLight(viewport: T.Vector2): NightLight {
  const uniforms: Uniforms = {
    lookLamps: { value: Array.from({ length: P.lamp.slots }, () => new T.Vector4()) },
    lookViewport: { value: viewport },
  }
  const patched = new Map<string, T.Material>()
  const clones = new Set<T.Material>()

  const patch = (material: T.Material, asset: string): T.Material => {
    const lit = material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial || material instanceof T.MeshToonMaterial
    const basic = material instanceof T.MeshBasicMaterial || material instanceof T.LineBasicMaterial
    if (!lit && !basic) return material
    const wet = lit && asset in WET_GROUND ? WET_GROUND[asset as keyof typeof WET_GROUND] : 0
    const key = `${material.uuid}:${wet}`
    const done = patched.get(key)
    if (done) return done
    const copy = material.clone()
    copy.onBeforeCompile = material.onBeforeCompile
    copy.customProgramCacheKey = material.customProgramCacheKey
    print(copy, lit, wet, uniforms)
    patched.set(key, copy)
    clones.add(copy)
    return copy
  }

  return {
    apply(root, asset) {
      root.traverse((node) => {
        if ((node as T.Light).isLight) node.visible = false
        if (!(node instanceof T.Mesh || node instanceof T.Line)) return
        node.material = Array.isArray(node.material) ? node.material.map((m) => patch(m, asset)) : patch(node.material, asset)
      })
    },
    frame(lamps, brief, eye) {
      const flat = (at: { x: number; z: number }) => (at.x - eye.x) ** 2 + (at.z - eye.z) ** 2
      const near = lamps.filter((l) => l.on).sort((a, b) => flat(a.at) - flat(b.at))
      const slots = uniforms.lookLamps.value
      let i = 0
      for (const b of brief) if (i < slots.length) slots[i++]!.set(b.at.x, b.at.y, b.at.z, b.power)
      for (const l of near) {
        if (i >= slots.length) break
        const power = l.key.startsWith('lamp:station') ? P.power.stationLamp : P.power.walkLamp
        slots[i++]!.set(l.at.x, P.lampHeight, l.at.z, power)
      }
      while (i < slots.length) slots[i++]!.set(0, -1000, 0, 0)
    },
    dispose() {
      for (const m of clones) m.dispose()
      clones.clear()
      patched.clear()
    },
  }
}

/** Chains the look's light and the vertex snap after the material's own shader changes. */
function print(material: T.Material, lit: boolean, wet: number, uniforms: Uniforms): void {
  const own = material.onBeforeCompile
  const ownKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `${ownKey}|night:${lit ? 'lit' : 'basic'}:${wet > 0 ? 'wet' : 'dry'}`
  material.onBeforeCompile = (shader, renderer) => {
    own.call(material, shader, renderer)
    shader.uniforms.lookLamps = uniforms.lookLamps
    shader.uniforms.lookViewport = uniforms.lookViewport
    shader.uniforms.lookWet = { value: wet }
    shader.vertexShader = 'uniform vec2 lookViewport;\n' + shader.vertexShader.replace('#include <fog_vertex>', `${SNAP}\n#include <fog_vertex>`)
    if (!lit) return
    shader.defines = { ...shader.defines, LOOK_LAMPS: P.lamp.slots, ...(wet > 0 ? { LOOK_WET: 1 } : {}) }
    shader.fragmentShader = `uniform vec4 lookLamps[LOOK_LAMPS];\nuniform vec2 lookViewport;\nuniform float lookWet;\n${shader.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${LIGHT}`)}`
  }
  material.needsUpdate = true
}

/** The packet's vertex snap: a vertex beyond the snap distance lands on a grid of a fraction of a frame pixel. */
const SNAP = `
  if (gl_Position.w > ${f(P.snap.beyondMetres)}) {
    vec2 lookGrid = lookViewport * ${f(P.snap.perPixel / 2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }`

/**
 * The look's light on a lit surface, in display values as the look reckons it, written back as the
 * material's whole diffuse light (three.js's own lights and environment are dropped). The red of a
 * red lamp lights the surface's grey value, as the look's bounce does, so print.ts keeps it red.
 */
const LIGHT = `{
  vec3 lookWorld = cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz;
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb;
  float lookGrey = dot(lookBase, vec3(${P.luma.map(f).join(',')}));
  float lookLight = ${f(P.ambient)} + ${f(P.lambert)} * max(0., dot(lookN, normalize(vec3(${P.toward.map(f).join(',')}))));
  vec3 lookRed = vec3(0.);
  vec3 lookShine = vec3(0.);
  #ifdef LOOK_WET
    vec2 lookP = lookWorld.xz;
    float lookPools = lookWet * smoothstep(-.2, .9, sin(lookP.x * .31 + sin(lookP.y * .23)) + cos(lookP.y * .51 - lookP.x * .27) * .48);
  #endif
  for (int i = 0; i < LOOK_LAMPS; i++) {
    vec4 lamp = lookLamps[i];
    vec3 delta = lamp.xyz - lookWorld;
    float r = length(delta);
    float pulse = min(${f(P.lamp.cap)}, abs(lamp.w) * pow(max(0., 1. - r / ${f(P.lamp.reach)}), 2.) / (1. + ${f(P.lamp.spread)} * r * r));
    float lit = ${f(P.lamp.wrap)} + ${f(1 - P.lamp.wrap)} * max(0., dot(lookN, delta / max(r, 1e-4)));
    vec3 colour = lamp.w < 0. ? vec3(${P.signal.map(f).join(',')}) : vec3(1.);
    if (lamp.w > 0.) lookLight += pulse * lit;
    else lookRed += colour * pulse * lit;
    #ifdef LOOK_WET
      vec3 toward = normalize(normalize(delta) - lookEye);
      lookShine += colour * lookPools * pow(max(toward.y, 0.), ${f(P.wet.exponent)}) * abs(lamp.w) * ${f(P.wet.strength)} / (1. + .025 * r * r);
    #endif
  }
  vec2 lookSpot = (gl_FragCoord.xy - .5 * lookViewport) / lookViewport.y;
  lookLight += ${f(P.eye.power)} * exp(-dot(lookSpot, lookSpot) * ${f(P.eye.spread)}) * max(0., dot(-lookEye, lookN)) * (1. - smoothstep(${f(P.eye.from)}, ${f(P.eye.by)}, lookDistance));
  vec3 lookOut = lookBase * lookLight + lookGrey * lookRed + lookShine;
  reflectedLight.directDiffuse = sRGBTransferEOTF(vec4(lookOut, 1.)).rgb;
  reflectedLight.indirectDiffuse = vec3(0.);
  reflectedLight.directSpecular = vec3(0.);
  reflectedLight.indirectSpecular = vec3(0.);
}`

export interface NightAir {
  readonly rain: T.Object3D
  update(time: number): void
  dispose(): void
}

/** The breach's air: the fog closing to near black, the same black for a sky, and the rain. */
export function createNightAir(scene: T.Scene): NightAir {
  const before = { fog: scene.fog, background: scene.background, environment: scene.environment }
  const black = new T.Color(P.fog.colour)
  scene.fog = new T.Fog(black, P.fog.near, P.fog.far)
  scene.background = black
  scene.environment = null
  const rain = rainfall(P.rain)
  scene.add(rain)
  return {
    rain,
    update(time) {
      rain.material.uniforms.seconds!.value = time
    },
    dispose() {
      rain.removeFromParent()
      rain.geometry.dispose()
      rain.material.dispose()
      scene.fog = before.fog
      scene.background = before.background
      scene.environment = before.environment
    },
  }
}
