/**
 * What comes down through the iron grates of his keepers' tunnels: a light from the night over them, cut by their bars and by whatever goes over them, and the rain. The light itself is a function of the look's own materials
 * (`throughGrate`, assets/looks/brochure/illumination.ts); here it is told where the grates are, and what stands on them: the animals about a grate are drawn once more, as the light sees them, on to a picture as small as a stamp, and
 * their shape in it is the shadow that goes over the floor, the walls and the air. A grate nobody is on costs no such picture.
 */
import * as T from 'three'
import { GRATES, grateGLSL, lookStock } from '../../assets/looks/brochure/index.ts'
import type { GrateView } from '../../contract/view.ts'
import { LAND_LOOK } from '../../core/data/land.ts'
import { halfOfGrate } from '../../core/land/place/below.ts'

/** What may stand in that light is drawn on this layer too (game/horror/index.ts puts the animals and the people on it). */
export const OVER_GRATES = 5
const L = LAND_LOOK.grate
/** That picture's size for one grate, points each way; and how high over the bars the light still finds something in its way. */
const SEEN = { across: 40, high: 7 } as const
const RAIN = { drops: 46, splashes: 14 } as const

export interface ThroughGrates {
  /** The frame's grates, before it is drawn; `seen`: what moves, among which are those that may stand on one. */
  frame(renderer: T.WebGLRenderer, grates: readonly GrateView[], seen: readonly T.Object3D[]): void
  dispose(): void
}

export function createThroughGrates(root: T.Object3D): ThroughGrates {
  const { lightUniforms: u } = lookStock('breach')
  const target = new T.WebGLRenderTarget(SEEN.across * GRATES, SEEN.across, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true })
  target.depthTexture = new T.DepthTexture(SEEN.across * GRATES, SEEN.across, T.UnsignedIntType)
  // Depth, not colour: whatever a body is painted with, it is there. One more pass makes 0 and 1 of it.
  const shape = new T.WebGLRenderTarget(SEEN.across * GRATES, SEEN.across, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false })
  const cover = new T.BufferGeometry()
  cover.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const stamp = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { deep: { value: target.depthTexture } }, vertexShader: 'varying vec2 at; void main(){ at=.5+.5*position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D deep; varying vec2 at; void main(){ gl_FragColor=vec4(texture2D(deep,at).r<.9999 ? 1. : 0.); }' })
  const sheet = new T.Mesh(cover, stamp), flat = new T.OrthographicCamera(), press = new T.Scene()
  sheet.frustumCulled = false
  press.add(sheet)
  const eye = new T.Camera()
  eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false
  eye.layers.set(OVER_GRATES)
  const rain = drops()
  root.add(rain)
  u.grateTo.value.set(...L.to).normalize()
  /** Slantwise, as the light comes: every place over the bars lands where its shadow falls on them. */
  const look = (g: GrateView): void => {
    const half = halfOfGrate(g), [lx, lz] = [L.to[0] / L.to[1], L.to[2] / L.to[1]], y0 = g.top - 0.03
    eye.projectionMatrix.set(
      1 / half.x, -lx / half.x, 0, (lx * y0 - g.at.x) / half.x,
      0, -lz / half.z, 1 / half.z, (lz * y0 - g.at.z) / half.z,
      0, -2 / SEEN.high, 0, 1 + (2 * y0) / SEEN.high,
      0, 0, 0, 1)
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  }
  return {
    frame(renderer, grates, seen) {
      const near = grates.slice(0, GRATES), strength = L.strength * ((window as unknown as { __fpGrate?: number }).__fpGrate ?? 1)
      u.grateCount.value = near.length
      rain.visible = near.some((g) => g.rain)
      if (near.length === 0) return
      u.grateInk.value.set(...L.ink).multiplyScalar(strength)
      u.grateSeen.value = shape.texture
      let drawn = false
      near.forEach((g, i) => {
        const half = halfOfGrate(g)
        u.grateAt.value[i]!.set(g.at.x, g.at.z, half.x, half.z)
        u.grateLie.value[i]!.set(g.top + 0.03, g.roof, g.floor, g.northSouth ? 1 : 0)
        u.grateOver.value[i] = g.shut > 0 ? 1 : 0
        if (g.shut <= 0) return
        const was = { target: renderer.getRenderTarget(), clear: renderer.autoClear }
        if (!drawn) { renderer.setRenderTarget(target); renderer.clear() }
        drawn = true
        look(g)
        renderer.autoClear = false
        target.viewport.set(i * SEEN.across, 0, SEEN.across, SEEN.across)
        target.scissor.copy(target.viewport)
        target.scissorTest = true
        renderer.setRenderTarget(target)
        for (const o of seen) renderer.render(o as T.Scene, eye)
        target.scissorTest = false
        target.viewport.set(0, 0, SEEN.across * GRATES, SEEN.across)
        renderer.setRenderTarget(was.target)
        renderer.autoClear = was.clear
      })
      if (drawn) {
        const was = renderer.getRenderTarget()
        renderer.setRenderTarget(shape)
        renderer.render(press, flat)
        renderer.setRenderTarget(was)
      }
    },
    dispose() {
      u.grateCount.value = 0
      u.grateSeen.value = null
      rain.removeFromParent()
      rain.geometry.dispose()
      rain.material.dispose()
      cover.dispose()
      stamp.dispose()
      target.depthTexture?.dispose()
      target.dispose()
      shape.dispose()
    },
  }
}

/** The rain that comes through them: long drops down to the floor, and where one meets it a short spurt. None falls where something stands over the bars. */
function drops(): T.LineSegments<T.BufferGeometry, T.ShaderMaterial> {
  const place: number[] = [], tip: number[] = [], of: number[] = []
  let s = 9173
  const next = (): number => (s = (s * 16807) % 2147483647) / 2147483647
  for (let g = 0; g < GRATES; g++) for (let k = 0; k < RAIN.drops + RAIN.splashes; k++) {
    const at = [next() * 2 - 1, next(), next() * 2 - 1], splash = k < RAIN.drops ? 0 : 1
    for (const end of [0, 1]) { place.push(...at); tip.push(end); of.push(g + 10 * splash) }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  geometry.setAttribute('tip', new T.Float32BufferAttribute(tip, 1))
  geometry.setAttribute('of', new T.Float32BufferAttribute(of, 1))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: lookStock('breach').lightUniforms,
    vertexShader: `
      attribute float tip, of;
      uniform float time;
      varying float a;
      ${grateGLSL}
      void main(){
        bool spurt=of>5.;
        int i=int(of-(spurt?10.:0.)+.5);
        vec4 at=grateAt[i], lie_=grateLie[i];
        float high=lie_.x-lie_.z, t=position.y+time*(spurt?2.6:8.5/high), n=floor(t);
        t-=n;
        // Each falls somewhere else than the one before it.
        vec2 on=fract(vec2(position.x,position.z)*.5+.5+n*vec2(.618,.414))*2.-1.;
        vec3 p=vec3(at.x+on.x*at.z*.97,lie_.x-t*high,at.y+on.y*at.w*.97);
        if(spurt) {
          vec2 way=vec2(cos(n*2.4+position.x*9.),sin(n*2.4+position.x*9.));
          p.y=lie_.z+.02+tip*.10*(1.-t); p.xz+=way*(.03+.12*t)*(.3+tip);
          a=t<.42 ? .55*(1.-t/.42) : 0.;
        } else { p.y+=tip*.26; a=(.16+.5*tip)*step(p.y,lie_.x+.1); }
        a*=(i<grateCount ? 1. : 0.)*(1.-.92*grateShut(i,on))*(.35+.65*min(1.,length(grateInk)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.50,.64,.72,a); }',
  })
  const out = new T.LineSegments(geometry, material)
  out.name = 'rain:grates'
  out.frustumCulled = false
  return out
}
