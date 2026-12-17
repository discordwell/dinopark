/**
 * The breach's light and ink (docs/art/looks/brochure.md, "Using the look in a scene"). The picked
 * look's own assets draw with its stock (`lookStock('breach')`), which lights and inks itself; each
 * frame the scene hands it the lamps, the fog, the eye light, the viewport and the time. Every other
 * material in the first-person scene (the retired stand-ins) is lit and inked by a copy of the same
 * model with the same lamps: ambient plus one Lambert term, NIGHT_PRINT.lamp.slots lamps with the
 * look's short falloff (white, or red for a negative power), the eye's light, the lamps' glow in
 * the air, the look's wall wear, lamp highlights on wet ground; then the copier's grey with signal
 * red the one colour kept, the radial fog into the black and its low bank of mist, the darker edge,
 * RGB555 with a 4x4 ordered Bayer threshold, and vertices snapped to the frame's pixel grid. Both
 * write display values; print.ts puts the frame on the canvas.
 *
 * The scene holds no three.js light, fog or environment in the breach, so no light ever changes the
 * program of a material (a change recompiles every material: a minute in software GL).
 *
 * Stand-in materials are patched on clones, so an asset's own materials never change for another
 * screen. Other shader materials (the rain, an effect) are left as they are.
 */
import * as T from 'three'
import { lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { assetLights } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, LampView } from '../../contract/view.ts'
import { NIGHT_PRINT, REFLECTIVE, WET_GROUND } from '../../core/data/look.ts'
import { rainfall } from '../../gfx/lighting.ts'
import type { BriefLight } from './brief.ts'

const P = NIGHT_PRINT
const f = (n: number) => n.toFixed(4)
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(',')})`

export interface NightLight {
  /** Lights and inks every stand-in material under `root`, which draws `asset`, by the look's model; hides any three.js light in it. */
  apply(root: T.Object3D, asset: string): void
  /** This frame's lamps (the brief lights first, then the lit lamps, the lights the moving things carry and the scenery's nearest `eye`, up to the slots), for the stock and the stand-ins alike. */
  frame(lamps: readonly LampView[], brief: readonly BriefLight[], eye: T.Vector3, time: number, moving?: readonly Light[]): void
  /** The lights the scenery carries (entityLights), in the world. */
  readonly carried: readonly Light[]
  dispose(): void
}

/** What every patched material reads, shared by reference. */
interface Uniforms {
  readonly lookLamps: { value: T.Vector4[] }
  readonly lookViewport: { value: T.Vector2 }
  readonly lookTime: { value: number }
  readonly lookPatina: { value: T.Texture }
}

export function createNightLight(viewport: T.Vector2, scenery: readonly EntityView[]): NightLight {
  const shop = lookStock('breach')
  // The view already submits the stage lamps. brief.ts times the nearest broken bay.
  const carried = scenery.flatMap(e =>
    e.asset.startsWith('opening.') || e.asset === 'fence.broken' ? [] : entityLights(e))
  const patina = shop.maps.patina
  if (!patina) throw new Error("the look's breach stock has no wall wear")
  const uniforms: Uniforms = {
    lookLamps: { value: Array.from({ length: P.lamp.slots }, () => new T.Vector4()) },
    lookViewport: { value: viewport },
    lookTime: { value: 0 },
    lookPatina: { value: patina },
  }
  const patched = new Map<string, T.Material>()
  const clones = new Set<T.Material>()

  const hidden = new T.MeshBasicMaterial({ visible: false })
  clones.add(hidden)
  const ownStock = new Set<T.Material | undefined>([shop.stock, shop.shadow])

  const patch = (material: T.Material, asset: string): T.Material => {
    if (ownStock.has(material)) return material
    // A stand-in's glow in the air or pool on the ground, drawn by adding light: the look's lamp model
    // lights the surfaces and the far lights (points.ts) show the lamp, so it goes (R57: no glow halo).
    // A brief effect keeps its own, printed below.
    const added = material.blending === T.AdditiveBlending
    if (added && !asset.startsWith('fx.')) return hidden
    if (material instanceof T.ShaderMaterial) return inkCopy(material)
    const lit = material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial || material instanceof T.MeshToonMaterial
    const basic = material instanceof T.MeshBasicMaterial || material instanceof T.LineBasicMaterial
    if (!lit && !basic) return material
    const kind: Kind = {
      lit,
      wet: lit && asset in WET_GROUND ? WET_GROUND[asset as keyof typeof WET_GROUND] : 0,
      reflect: lit && asset in REFLECTIVE ? REFLECTIVE[asset as keyof typeof REFLECTIVE] : 0,
      added,
      // Ground lies flat under the eye: snapping it would open cracks between tiles.
      snap: !asset.startsWith('ground.'),
    }
    const key = `${material.uuid}:${kind.wet}:${kind.reflect}:${kind.snap}`
    const done = patched.get(key)
    if (done) return done
    const copy = material.clone()
    copy.onBeforeCompile = material.onBeforeCompile
    copy.customProgramCacheKey = material.customProgramCacheKey
    print(copy, kind, uniforms)
    patched.set(key, copy)
    clones.add(copy)
    return copy
  }

  /**
   * An effect's own shader, its output printed in the look's ink and faded into the dark by its
   * depth. Changed in place, since the effect animates its own uniforms; effects draw only in the breach.
   */
  const inkCopy = (material: T.ShaderMaterial): T.Material => {
    if (inked.has(material)) return material
    inked.add(material)
    const own = material.onBeforeCompile
    const ownKey = material.customProgramCacheKey()
    material.customProgramCacheKey = () => `${ownKey}|night:ink`
    material.onBeforeCompile = (shader, renderer) => {
      own.call(material, shader, renderer)
      const end = shader.fragmentShader.lastIndexOf('}')
      shader.fragmentShader = `${shader.fragmentShader.slice(0, end)}${SHADER_INK}\n}`
    }
    material.needsUpdate = true
    return material
  }

  const lights: Light[] = []
  return {
    carried,
    apply(root, asset) {
      root.traverse((node) => {
        if ((node as T.Light).isLight) node.visible = false
        if (!(node instanceof T.Mesh || node instanceof T.Line)) return
        node.material = Array.isArray(node.material) ? node.material.map((m) => patch(m, asset)) : patch(node.material, asset)
      })
    },
    frame(lamps, brief, eye, time, moving = []) {
      const flat = ([x, , z]: Light) => (x - eye.x) ** 2 + (z - eye.z) ** 2
      const near = lamps
        .filter((l) => l.on)
        .map((l): Light => [l.at.x, P.lampHeight, l.at.z, l.key.startsWith('lamp:station') ? P.power.stationLamp : P.power.walkLamp])
        .concat(carried, moving)
        .sort((a, b) => flat(a) - flat(b))
      lights.length = 0
      for (const b of brief) lights.push([b.at.x, b.at.y, b.at.z, b.power])
      lights.push(...near)
      lights.length = Math.min(lights.length, P.lamp.slots)
      uniforms.lookLamps.value.forEach((slot, i) => slot.set(...(lights[i] ?? ([0, 0, 0, 0] as const))))
      uniforms.lookTime.value = time
      shop.setLights({ lamps: lights, fog: [P.fog.near, P.fog.far], eye: P.eye.power, time, viewport: [viewport.x, viewport.y] })
    },
    dispose() {
      for (const m of clones) m.dispose()
      clones.clear()
      patched.clear()
    },
  }
}

const posed = new T.Object3D()
/** Effect shaders already given the look's ink (inkCopy), for the life of the page. */
const inked = new WeakSet<T.Material>()

// Match render/entities.ts. Long static spans lay whole bays along local X.
export function entityLights(e: EntityView): Light[] {
  const lights = assetLights(e.asset, e.clip, e.clipTime)
  if (!lights.length) return []
  const spec = assetSpec(e.asset)
  const span = spec.pivot === 'span' && e.clip === null && e.length !== null
  const width = spec.size[0]
  const bays = span ? Math.max(1, Math.round(e.length! / width)) : 1
  const bay = (e.length ?? width) / bays
  posed.position.set(e.at.x, e.at.y, e.at.z)
  posed.rotation.set(0, e.facing, 0)
  posed.scale.set(span || e.length === null ? e.scale : e.length / width, e.scale, e.scale)
  if (!span) return worldLights(posed, lights)
  const row: Light[] = []
  for (let i = 0; i < bays; i++)
    for (const [x, y, z, w] of lights)
      row.push([(i - (bays - 1) / 2 + x / width) * bay, y, z, w])
  return worldLights(posed, row)
}

// Lamps, stage lights and timed flashes already arrive via the view and brief.ts.
// Keep one result per live key. A moving tail changes even within the same clip.
export function createMovingLights(): (entities: readonly EntityView[]) => Light[] {
  const memo = new Map<string, { state: string; points: Light[] }>()
  return (entities) =>
    entities.flatMap((e) => {
      if (!MOVING_LIGHTS.has(e.asset)) return []
      const state = [e.asset, e.clip, e.at.x, e.at.y, e.at.z, e.facing, e.scale, e.length,
        e.asset === 'vehicle.helicopter' ? e.clipTime : 0].join('|')
      const cached = memo.get(e.key)
      if (cached?.state === state) return cached.points
      const points = entityLights(e)
      memo.set(e.key, { state, points })
      return points
    })
}

const MOVING_LIGHTS = new Set(['building.strongpoint', 'building.bunker', 'vehicle.helicopter', 'relay.box', 'station.ammo'])

interface Kind {
  /** Lit by the model; otherwise the material's own colour is inked as it is (a glow, a screen). */
  readonly lit: boolean
  /** How wet a ground is, 0 for dry. */
  readonly wet: number
  /** How much of the eye's light a surface sends straight back whichever way it faces (reflective paint), 0 for none. */
  readonly reflect: number
  /** Drawn by adding light: the fog takes it away instead of turning it to mist. */
  readonly added: boolean
  readonly snap: boolean
}

/** Chains the look's light and ink and the vertex snap after the material's own shader changes. */
function print(material: T.Material, kind: Kind, uniforms: Uniforms): void {
  const own = material.onBeforeCompile
  const ownKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `${ownKey}|night:${kind.lit ? 'lit' : 'basic'}:${kind.wet > 0}:${kind.reflect > 0}:${kind.added}:${kind.snap}`
  ;(material as T.Material & { fog: boolean }).fog = false
  material.onBeforeCompile = (shader, renderer) => {
    own.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms, { lookWet: { value: kind.wet }, lookReflect: { value: kind.reflect } })
    shader.defines = {
      ...shader.defines,
      LOOK_LAMPS: P.lamp.slots,
      ...(kind.lit ? { LOOK_LIT: 1 } : {}),
      ...(kind.wet > 0 ? { LOOK_WET: 1 } : {}),
      ...(kind.reflect > 0 ? { LOOK_REFLECT: 1 } : {}),
      ...(kind.added ? { LOOK_ADDED: 1 } : {}),
      ...(kind.snap ? { LOOK_SNAP: 1 } : {}),
    }
    shader.vertexShader = `uniform vec2 lookViewport;\nvarying vec3 lookView;\n${shader.vertexShader.replace('#include <fog_vertex>', `${SNAP}\n#include <fog_vertex>`)}`
    let fragment = `${HEAD}\n${shader.fragmentShader.replace('#include <opaque_fragment>', INK)}`
    if (kind.lit) fragment = fragment.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${LIGHT}`)
    shader.fragmentShader = fragment
  }
  material.needsUpdate = true
}

/** The look's vertex snap: a vertex beyond the snap distance lands on a grid of a fraction of a frame pixel. */
const SNAP = `
  lookView = mvPosition.xyz;
  #ifdef LOOK_SNAP
  if (gl_Position.w > ${f(P.snap.beyondMetres)}) {
    vec2 lookGrid = lookViewport * ${f(P.snap.perPixel / 2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }
  #endif`

const HEAD = `
uniform vec4 lookLamps[LOOK_LAMPS];
uniform vec2 lookViewport;
uniform float lookTime, lookWet, lookReflect;
uniform sampler2D lookPatina;
varying vec3 lookView;
vec3 lookGlow = vec3(0.);
vec3 lookWorldAt() { return cameraPosition + (vec4(lookView, 0.) * viewMatrix).xyz; }`

/**
 * The look's light on a lit surface, reckoned in display values as the look does and written back
 * as the material's whole diffuse light (three.js's own lights and environment are dropped). The red
 * of a red lamp lights the surface's grey value, as the look's bounce does, so the ink keeps it red.
 */
const LIGHT = `{
  vec3 lookWorld = lookWorldAt();
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookAxis = abs(lookN);
  vec2 lookFace = lookAxis.y > .7 ? lookWorld.xz : vec2(lookAxis.x > lookAxis.z ? lookWorld.z : lookWorld.x, -lookWorld.y);
  float lookDirt = texture2D(lookPatina, lookFace / ${f(P.wear.every)}).r;
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb * (${f(P.wear.base)} + ${f(P.wear.dirt)} * lookDirt);
  float lookGrey = dot(lookBase, ${v3(P.luma)});
  float lookLight = ${f(P.ambient)} + ${f(P.lambert)} * max(0., dot(lookN, normalize(${v3(P.toward)})));
  vec3 lookRed = vec3(0.);
  vec3 lookShine = vec3(0.);
  #ifdef LOOK_WET
    vec2 lookP = lookWorld.xz;
    float lookPools = lookWet * smoothstep(-.2, .9, sin(lookP.x * .31 + sin(lookP.y * .23)) + cos(lookP.y * .51 - lookP.x * .27) * .48);
  #endif
  for (int i = 0; i < LOOK_LAMPS; i++) {
    vec4 lamp = lookLamps[i];
    if (lamp.w == 0.) continue;
    float power = lamp.w < 0. ? lamp.w * (.78 + .22 * cos(4. * lookTime + 1.8)) : lamp.w;
    vec3 colour = power < 0. ? ${v3(P.signal)} : vec3(.93, 1., .98);
    vec3 delta = lamp.xyz - lookWorld;
    float r = length(delta);
    float pulse = min(${f(P.lamp.cap)}, abs(power) * pow(max(0., 1. - r / ${f(P.lamp.reach)}), 2.) / (1. + ${f(P.lamp.spread)} * r * r));
    float lit = ${f(P.lamp.wrap)} + ${f(1 - P.lamp.wrap)} * max(0., dot(lookN, delta / max(r, 1e-4)));
    if (power > 0.) lookLight += pulse * lit;
    else lookRed += colour * pulse * lit;
    #ifdef LOOK_WET
      if (r < ${f(P.wet.within)}) {
        vec3 toward = normalize(normalize(delta) - lookEye);
        lookShine += colour * lookPools * pow(max(toward.y, 0.), ${f(P.wet.exponent)}) * abs(power) * ${f(P.wet.strength)} / (1. + .025 * r * r);
      }
    #endif
    vec3 toLamp = lamp.xyz - cameraPosition;
    float along = dot(toLamp, lookEye);
    float off = length(toLamp - lookEye * along);
    if (along > 0. && along < lookDistance + .32)
      lookGlow += colour * ${f(P.glow.strength)} * abs(power) * exp(-off * (power < 0. ? ${f(P.glow.red)} : ${f(P.glow.white)})) * (1. - smoothstep(${f(P.glow.from)}, ${f(P.glow.by)}, along));
  }
  vec2 lookSpot = (gl_FragCoord.xy - .5 * lookViewport) / lookViewport.y;
  float lookEyeLight = ${f(P.eye.power)} * exp(-dot(lookSpot, lookSpot) * ${f(P.eye.spread)}) * (1. - smoothstep(${f(P.eye.from)}, ${f(P.eye.by)}, lookDistance));
  lookLight += lookEyeLight * max(0., dot(-lookEye, lookN));
  #ifdef LOOK_REFLECT
    lookLight += lookEyeLight * lookReflect;
  #endif
  vec3 lookOut = lookBase * lookLight + lookGrey * lookRed + lookShine;
  reflectedLight.directDiffuse = sRGBTransferEOTF(vec4(lookOut, 1.)).rgb;
  reflectedLight.indirectDiffuse = vec3(0.);
  reflectedLight.directSpecular = vec3(0.);
  reflectedLight.indirectSpecular = vec3(0.);
}`

/** The look's ink, in place of three.js's output: grey paper with signal red kept, the fog and its bank of mist, the darker edge, RGB555 stepped by a Bayer threshold. */
const INK = `{
  vec3 lookRay = lookWorldAt() - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 c = sRGBTransferOETF(vec4(max(outgoingLight, 0.), 1.)).rgb;
  float value = dot(c, ${v3(P.luma)});
  vec3 paper = ${v3(P.paper[0])} * value + ${v3(P.paper[1])} * value * value;
  vec3 inked = mix(paper, ${v3(P.signal)} * c.r, smoothstep(${f(P.redShare[0])}, ${f(P.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)));
  float fog = smoothstep(${f(P.fog.near)}, ${f(P.fog.far)}, lookDistance);
  #ifdef LOOK_ADDED
    inked *= 1. - fog;
  #else
    float bank = ${f(P.fog.bank)} * exp(-${f(P.fog.sharpness)} * abs(lookEye.y - ${f(P.fog.at)}));
    inked = inked * (1. - fog) + vec3(bank) * fog;
  #endif
  inked += lookGlow;
  vec2 spot = (gl_FragCoord.xy - .5 * lookViewport) / lookViewport.y;
  inked *= 1. - ${f(P.vignette.strength)} * smoothstep(${f(P.vignette.from)}, ${f(P.vignette.to)}, length(spot));
  const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 p = ivec2(gl_FragCoord.xy) % 4;
  float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
  gl_FragColor = vec4(floor(clamp(inked, 0., 1.) * ${f(P.levels)} + threshold) / ${f(P.levels)}, diffuseColor.a);
}`

/** The look's ink at the end of an effect's own shader: grey paper with signal red kept, faded into the dark by its depth. */
const SHADER_INK = `{
  vec3 lookC = sRGBTransferOETF(vec4(clamp(gl_FragColor.rgb, 0., 1.), 1.)).rgb;
  float lookV = dot(lookC, ${v3(P.luma)});
  vec3 lookPaper = ${v3(P.paper[0])} * lookV + ${v3(P.paper[1])} * lookV * lookV;
  lookC = mix(lookPaper, ${v3(P.signal)} * lookC.r, smoothstep(${f(P.redShare[0])}, ${f(P.redShare[1])}, (lookC.r - max(lookC.g, lookC.b)) / max(lookC.r, 1e-4)));
  float lookZ = ${f(P.near * P.far)} / (${f(P.far)} - gl_FragCoord.z * ${f(P.far - P.near)});
  gl_FragColor.rgb = lookC * (1. - smoothstep(${f(P.fog.near)}, ${f(P.fog.far)}, lookZ));
}`

export interface NightAir {
  readonly rain: T.Object3D
  update(time: number): void
  dispose(): void
}

/** The breach's air: black behind everything, the look's sky pass (black zenith, a low bank of mist), and the rain. */
export function createNightAir(scene: T.Scene): NightAir {
  const before = { fog: scene.fog, background: scene.background, environment: scene.environment }
  scene.fog = null
  scene.background = new T.Color(0)
  scene.environment = null
  const sky = lookStock('breach').atmosphere()
  const rain = rainfall(P.rain.strength, P.rain.grey)
  scene.add(sky, rain)
  return {
    rain,
    update(time) {
      rain.material.uniforms.seconds!.value = time
    },
    dispose() {
      sky.removeFromParent()
      rain.removeFromParent()
      rain.geometry.dispose()
      rain.material.dispose()
      scene.fog = before.fog
      scene.background = before.background
      scene.environment = before.environment
    },
  }
}
