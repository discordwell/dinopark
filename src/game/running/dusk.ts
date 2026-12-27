/**
 * The zoo's evening, night and dawn over the plan (R245): the picture is washed by the hour, gold, then rose, then blue,
 * and warm light stands on the ground round the lamps, the gate and every building while it is dark. One quad over the
 * whole frame and one batch of discs, both drawn last; by day neither is drawn. A shower greys it (the escape in the rain has its weather in the builder too). It is a town's evening and nothing more.
 */
import { AddEquation, AdditiveBlending, CanvasTexture, CircleGeometry, Color, CustomBlending, DstColorFactor, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MultiplyBlending, OneFactor, PlaneGeometry, ShaderMaterial, SRGBColorSpace, type Scene } from 'three'

import { lookStock } from '../../assets/looks/brochure/index.ts'

/** The wash at an hour: what the day's colours are multiplied by. */
const WASH: readonly (readonly [number, string])[] = [
  [0, '#4a63a8'], [4.5, '#4a63a8'], [6, '#c79bb0'], [7, '#ffe6c4'], [8.5, '#ffffff'],
  [17, '#ffffff'], [18.5, '#ffe9c0'], [19.7, '#ffc59a'], [20.6, '#b98bb8'], [21.6, '#5a70b4'], [24, '#4a63a8'],
]
/** How much the lamps show at an hour. */
const LAMPS: readonly (readonly [number, number])[] = [[0, 1], [5, 1], [6.6, 0], [19, 0], [20.4, 0.75], [21.5, 1], [24, 1]]

const between = (t: number, a: number, b: number): number => (b === a ? 0 : (t - a) / (b - a))
const from = new Color(), to = new Color()
function washAt(hour: number, out: Color): Color {
  for (let i = 1; i < WASH.length; i++) {
    const [a, ca] = WASH[i - 1]!, [b, cb] = WASH[i]!
    if (hour <= b) return out.copy(from.set(ca)).lerp(to.set(cb), between(hour, a, b))
  }
  return out.set(WASH[0]![1])
}
/** What the picture is multiplied by at an hour, each of its three colours as it is written to the screen. */
export function washOf(hour: number): readonly [number, number, number] {
  const c = washAt(hour, new Color()).convertLinearToSRGB()
  return [c.r, c.g, c.b]
}
export function lampsAt(hour: number): number {
  for (let i = 1; i < LAMPS.length; i++) {
    const [a, la] = LAMPS[i - 1]!, [b, lb] = LAMPS[i]!
    if (hour <= b) return la + (lb - la) * between(hour, a, b)
  }
  return 1
}

/**
 * How something is lit in the evening's picture: what is there already is made brighter by the light's own colour, twice as bright at the most, and so
 * keeps its colours. Light that is added instead turns an animal and the sand it stands on to one white (filmed 2026-12-26). For a material whose
 * colour and map are the light.
 */
export const LIT_UP = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: OneFactor, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false } as const

export interface Light {
  readonly x: number
  readonly z: number
  /** Metres of ground it lights. */
  readonly r: number
  /** The colour the player gave its glass, where that is not the lamps' own warm one (breeds-1 asked for turquoise and had yellow light). */
  readonly ink?: string
}

export interface Dusk {
  /**
   * The hour on the zoo's clock, 0 to 24, what gives light on the ground, and how hard it rains, 0 to 1, `seconds` after the
   * last frame; `shining`: animals that give a light of their own (genes.ts, glow), where they stand now.
   */
  /** `inIt`: seen by somebody on the ground (R405): what stands before a light hides it. */
  frame(hour: number, lights: readonly Light[], rain: number, seconds: number, shining?: readonly Light[], inIt?: boolean): void
  dispose(): void
}

export function createDusk(scene: Scene): Dusk {
  const wash = new Color('#ffffff')
  const quad = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { wash: { value: wash }, wet: { value: 0 }, t: { value: 0 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // The day's inks are written to the canvas as they are seen, so the wash is too.
      // Rain: short slanting strokes that fall, two depths of them, a little darker than what they fall before.
      fragmentShader: `uniform vec3 wash;uniform float wet;uniform float t;
float strokes(vec2 p,float s){p.x+=p.y*.24;float c=floor(p.x/s),r=fract(sin(c*127.1)*43758.5),y=fract(p.y/(s*34.)+t*(1.5+r)+r*7.);return smoothstep(0.,.04,y)*smoothstep(.2,.08,y)*step(.5,r);}
void main(){vec3 w=pow(wash,vec3(1./2.2));float s=wet>0.?(strokes(gl_FragCoord.xy,5.)+strokes(gl_FragCoord.xy*1.35+40.,6.))*wet*.15:0.;gl_FragColor=vec4(w*(1.-s),1.);}`,
      blending: MultiplyBlending, premultipliedAlpha: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }),
  )
  quad.frustumCulled = false
  quad.renderOrder = 9000
  quad.visible = false
  scene.add(quad)

  /** A pool of light, from its middle to its edge. */
  const pool = (stops: readonly (readonly [number, string])[]): CanvasTexture => {
    const glow = document.createElement('canvas')
    glow.width = glow.height = 64
    const g = glow.getContext('2d')
    if (g) {
      const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      for (const [at, c] of stops) fade.addColorStop(at, c)
      g.fillStyle = fade
      g.fillRect(0, 0, 64, 64)
    }
    const t = new CanvasTexture(glow)
    // Painted in screen colours: read as linear, its orange came out white.
    t.colorSpace = SRGBColorSpace
    return t
  }
  const texture = pool([[0, 'rgba(255,176,84,1)'], [0.35, 'rgba(255,150,60,.42)'], [1, 'rgba(255,130,40,0)']])
  const white = pool([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.42)'], [1, 'rgba(255,255,255,0)']])
  const lamplight = (map: CanvasTexture): MeshBasicMaterial => new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })
  const material = lamplight(texture), tinted = lamplight(white)
  const disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2)
  let pools: readonly InstancedMesh[] = []
  let laid = ''
  const m = new Matrix4()
  const lay = (lights: readonly Light[]): void => {
    const key = lights.map((l) => `${l.x.toFixed(0)},${l.z.toFixed(0)},${l.r}${l.ink ?? ''}`).join('|')
    if (key === laid) return
    laid = key
    for (const p of pools) { p.removeFromParent(); p.dispose() }
    pools = [lights.filter((l) => !l.ink), lights.filter((l) => l.ink)].flatMap((of, k) => {
      if (!of.length) return []
      const p = new InstancedMesh(disc, k ? tinted : material, of.length)
      of.forEach((l, i) => { p.setMatrixAt(i, m.makeScale(l.r, 1, l.r).setPosition(l.x, 0.6, l.z)); if (l.ink) p.setColorAt(i, to.set(l.ink)) })
      p.renderOrder = 9001
      p.frustumCulled = false
      scene.add(p)
      return [p]
    })
  }

  // An animal's own light is cold where a lamp's is warm, and goes where it goes.
  const cold = new MeshBasicMaterial({ map: texture, color: '#3affc0', blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })
  let own: InstancedMesh | null = null
  const shine = (shining: readonly Light[], lit: number): void => {
    if (shining.length && (own?.instanceMatrix.count ?? 0) < shining.length) {
      own?.removeFromParent()
      own?.dispose()
      own = new InstancedMesh(disc, cold, shining.length + 4)
      own.renderOrder = 9001
      own.frustumCulled = false
      scene.add(own)
    }
    if (!own) return
    own.count = shining.length
    own.visible = lit > 0 && shining.length > 0
    if (!own.visible) return
    shining.forEach((l, i) => own!.setMatrixAt(i, m.makeScale(l.r, 1, l.r).setPosition(l.x, 0.6, l.z)))
    own.instanceMatrix.needsUpdate = true
    cold.opacity = lit * 0.75
  }

  return {
    frame(hour, lights, rain, seconds, shining = [], inIt = false) {
      for (const m of [material, tinted, cold]) m.depthTest = inIt
      washAt(hour, wash)
      if (rain > 0) wash.multiply(from.set('#ffffff').lerp(to.set('#93a3b5'), rain))
      const { uniforms } = quad.material as ShaderMaterial
      uniforms.wet!.value = rain
      uniforms.t!.value = (uniforms.t!.value + seconds) % 1000
      quad.visible = wash.r < 0.995 || wash.g < 0.995 || wash.b < 0.995
      const lit = lampsAt(hour)
      if (lit > 0) lay(lights)
      material.opacity = tinted.opacity = lit * 0.7
      for (const p of pools) p.visible = lit > 0
      shine(shining, lit)
      lookStock('builder').setLights({ wash: [wash.r ** (1 / 2.2), wash.g ** (1 / 2.2), wash.b ** (1 / 2.2)] })
    },
    dispose() {
      quad.removeFromParent()
      quad.geometry.dispose()
      ;(quad.material as ShaderMaterial).dispose()
      for (const p of pools) { p.removeFromParent(); p.dispose() }
      own?.removeFromParent()
      own?.dispose()
      disc.dispose()
      material.dispose()
      tinted.dispose()
      white.dispose()
      cold.dispose()
      lookStock('builder').setLights({ wash: [1, 1, 1] })
      texture.dispose()
    },
  }
}
