/**
 * The breach's night on top of the `breachNight` preset (src/gfx/lighting.ts), as the look plate
 * sets it up (src/lookpage): the night grade on scenery, a dark wet ground that mirrors the lamps,
 * and a fixed pool of real point lights handed each frame to the lamps nearest the eye.
 *
 * Materials are graded on clones, so an asset's own materials never change for another screen.
 */
import * as T from 'three'
import type { LampView } from '../../contract/view.ts'
import { LIGHT_POOL, NIGHT_LIGHTS, NIGHT_TINT, WET_GROUND } from '../../core/data/look.ts'

type WetKind = keyof typeof WET_GROUND
const isWet = (asset: string): asset is WetKind => asset in WET_GROUND

/** Lamps the wet ground mirrors this frame: positions and colours (black for an unused slot). */
interface Reflections {
  readonly at: { value: T.Vector3[] }
  readonly tint: { value: T.Color[] }
}

export interface NightGrade {
  /** Grades every material under `root`, which draws `asset`. Idempotent per material. */
  apply(root: T.Object3D, asset: string): void
  /** Points the wet ground's mirror at these lamps (nearest first; the rest of the slots go dark). */
  reflect(lamps: readonly { at: T.Vector3; colour: T.Color }[]): void
  dispose(): void
}

export function createNightGrade(): NightGrade {
  const reflections: Reflections = {
    at: { value: Array.from({ length: LIGHT_POOL.reflections }, () => new T.Vector3()) },
    tint: { value: Array.from({ length: LIGHT_POOL.reflections }, () => new T.Color(0)) },
  }
  const graded = new Map<string, T.Material>()
  const clones = new Set<T.Material>()
  const tintScenery = new T.Color(NIGHT_TINT.scenery)
  const tintPlants = new T.Color(NIGHT_TINT.plants)

  const grade = (material: T.Material, asset: string): T.Material => {
    // Lights, halos and emitters keep their own colour: only lit surfaces take the night.
    const lit = material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial
    const wet = isWet(asset) && material instanceof T.MeshStandardMaterial
    const plant = asset.startsWith('plant.')
    if (!lit) return material
    const key = `${material.uuid}:${wet ? asset : plant ? 'plant' : 'scenery'}`
    const done = graded.get(key)
    if (done) return done
    const copy = material.clone()
    copy.onBeforeCompile = material.onBeforeCompile
    copy.customProgramCacheKey = material.customProgramCacheKey
    if (wet) wetten(copy as T.MeshStandardMaterial, WET_GROUND[asset], reflections)
    else (copy as T.MeshStandardMaterial).color.multiply(plant ? tintPlants : tintScenery)
    graded.set(key, copy)
    clones.add(copy)
    return copy
  }

  return {
    apply(root, asset) {
      if (!gradedFamily(asset)) return
      root.traverse((node) => {
        if (!(node instanceof T.Mesh)) return
        node.material = Array.isArray(node.material) ? node.material.map((m) => grade(m, asset)) : grade(node.material, asset)
      })
    },
    reflect(lamps) {
      reflections.at.value.forEach((at, i) => {
        const lamp = lamps[i]
        if (lamp) at.copy(lamp.at)
        reflections.tint.value[i]!.copy(lamp ? lamp.colour : BLACK)
      })
    },
    dispose() {
      for (const m of clones) m.dispose()
      clones.clear()
      graded.clear()
    },
  }
}

const BLACK = new T.Color(0)

/** Animals, people, effects, the held rifle and the markers keep their own colour, as in the look plate. */
const gradedFamily = (asset: string): boolean => !/^(animal|person|fx|fp|marker)\./.test(asset)

/**
 * The look plate's wet ground (src/assets/kit/practicals.ts wetGround) for a ground that already
 * paints itself in a shader: chained after the ground's own shader, its lamps live uniforms.
 */
function wetten(material: T.MeshStandardMaterial, { dry, puddle, rough }: { readonly dry: number; readonly puddle: number; readonly rough: number }, reflections: Reflections): void {
  const own = material.onBeforeCompile
  const ownKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `${ownKey}|wet:${dry}:${puddle}:${rough}`
  material.onBeforeCompile = (shader, renderer) => {
    own.call(material, shader, renderer)
    shader.defines = { ...shader.defines, WET_LAMPS: LIGHT_POOL.reflections, WET_ROUGH: rough.toFixed(3) }
    shader.uniforms.wetLampAt = reflections.at
    shader.uniforms.wetLampTint = reflections.tint
    shader.vertexShader = 'varying vec3 wetAt;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 wetPoint = vec4(transformed, 1.);
       #ifdef USE_INSTANCING
         wetPoint = instanceMatrix * wetPoint;
       #endif
       wetAt = (modelMatrix * wetPoint).xyz;
       #include <project_vertex>`,
    )
    shader.fragmentShader = 'varying vec3 wetAt;\nuniform vec3 wetLampAt[WET_LAMPS]; uniform vec3 wetLampTint[WET_LAMPS];\n' + shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `vec2 wetP = wetAt.xz;
        float wetPools = smoothstep(-.4,.62,sin(wetP.x*.92+sin(wetP.y*.7))+cos(wetP.y*1.53-wetP.x*.8)*.48+sin(wetP.x*3.3+wetP.y*1.8)*.18);
        diffuseColor.rgb *= mix(${dry.toFixed(3)}, ${puddle.toFixed(3)}, wetPools);
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, WET_ROUGH, wetPools * .6);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 incoming = normalize(wetAt - cameraPosition);
          // Ripples fade with distance before they alias into bands; far glints fade as the lamp's own light does.
          float near = 1. - smoothstep(6., 30., distance(wetAt, cameraPosition));
          float ripple = sin(wetP.y*32.+sin(wetP.x*2.3))*sin(wetP.x*14.+wetP.y) * near;
          vec3 ray = reflect(incoming, normalize(vec3(.024*ripple, 1., .047*sin(wetP.x*21.+wetP.y*9.)*near)));
          for (int j = 0; j < WET_LAMPS; j++) {
            vec3 toLamp = wetLampAt[j] - wetAt;
            float shine = max(0., dot(ray, normalize(toLamp)));
            float fall = 1. / (1. + dot(toLamp, toLamp) / 900.);
            outgoingLight += wetLampTint[j] * wetPools * fall * (pow(shine, 66.) * .43 + pow(shine, 700.) * 1.3);
          }
          outgoingLight += vec3(.014,.031,.047) * wetPools * pow(1. - abs(incoming.y), 2.);
        }
        #include <opaque_fragment>`,
      )
  }
  material.needsUpdate = true
}

// ---------------------------------------------------------------- the light pool

export interface BriefLight {
  readonly at: T.Vector3
  readonly colour: number
  readonly intensity: number
  readonly reach: number
}

export interface LightPool {
  /** Gives the lamp lights to the lit lamps nearest `eye` and the brief lights to `brief`, nearest first. */
  frame(lamps: readonly LampView[], brief: readonly BriefLight[], eye: T.Vector3): readonly LampView[]
  dispose(): void
}

export function createLightPool(parent: T.Object3D): LightPool {
  const make = () => {
    const light = new T.PointLight(0xffffff, 0, 1, 2)
    parent.add(light)
    return light
  }
  const lampLights = Array.from({ length: LIGHT_POOL.lamps }, make)
  const briefLights = Array.from({ length: LIGHT_POOL.brief }, make)
  const flat = (x: number, z: number, eye: T.Vector3) => (x - eye.x) ** 2 + (z - eye.z) ** 2
  return {
    frame(lamps, brief, eye) {
      const lit = lamps.filter((l) => l.on).sort((a, b) => flat(a.at.x, a.at.z, eye) - flat(b.at.x, b.at.z, eye))
      lampLights.forEach((light, i) => {
        const lamp = lit[i]
        light.intensity = lamp ? (lamp.key.startsWith('lamp:station') ? NIGHT_LIGHTS.stationLamp.intensity : NIGHT_LIGHTS.walkLamp.intensity) : 0
        if (!lamp) return
        light.distance = lamp.key.startsWith('lamp:station') ? NIGHT_LIGHTS.stationLamp.reach : NIGHT_LIGHTS.walkLamp.reach
        light.position.set(lamp.at.x, lamp.at.y, lamp.at.z)
        light.color.setHex(lamp.colour)
      })
      const near = [...brief].sort((a, b) => flat(a.at.x, a.at.z, eye) - flat(b.at.x, b.at.z, eye))
      briefLights.forEach((light, i) => {
        const b = near[i]
        light.intensity = b ? b.intensity : 0
        if (!b) return
        light.position.copy(b.at)
        light.distance = b.reach
        light.color.setHex(b.colour)
      })
      return lit
    },
    dispose() {
      for (const light of [...lampLights, ...briefLights]) {
        light.removeFromParent()
        light.dispose()
      }
    },
  }
}
