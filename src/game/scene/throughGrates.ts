/**
 * What comes down through the iron grates of his keepers' tunnels: a light from the night over them, cut by their bars and by whatever goes over them, and the rain. The light itself is a function
 * (`throughGrate`, below) which the last pass over the picture lays on what it falls on, as it does the moon's; here it is told where the grates are, and what stands on them: the animals about a grate are drawn once more, as the light sees them, on to a picture as small as a stamp, and
 * their shape in it is the shadow that goes over the floor, the walls and the air. A grate nobody is on costs no such picture.
 */
import * as T from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import type { GrateView } from '../../contract/view.ts'
import { LAND_LOOK } from '../../core/data/land.ts'
import { halfOfGrate } from '../../core/land/place/below.ts'

/** What may stand in that light is drawn on this layer too (game/horror/index.ts puts the animals and the people on it). */
export const OVER_GRATES = 5
const L = LAND_LOOK.grate
/** The bars of a grate as its light has them: one every so many metres from so far before its end on, and half as wide as they stand there. They are 5 cm thick and throw a broader shadow, for in a picture of so few rows the true one is less than a point. */
const GRATE_BARS = { every: 0.22, first: 1.58, half: 0.048, /** Some of it comes round a bar, and none round a body: the one is seen on the other. */ lets: 0.3, /** And of a hole, where nothing cuts it, so much of what falls between two bars: a grey light, and not the brightest thing down there by twice. */ none: 0.62 } as const
/** So many iron grates let light through at once, the nearest. */
export const GRATES = 2
/**
 * What comes down through an iron grate into a keepers' tunnel, and is cut on its way by the bars, by the sides of its shaft and by whatever stands on it: how much of it there is at a place, 0 to 1. Whoever draws such a place asks this one
 * function: the floor and the walls and the air between (`grateFalls`, `shafts`: the last pass, game/horror/storm.ts) and the rain (below), so that what goes over it goes over all three at once.
 */
export const grateGLSL = `
uniform int grateCount;
uniform vec4 grateAt[${GRATES}];   // its middle, x and z; half its size
uniform vec4 grateLie[${GRATES}];  // how high its bars lie, its tunnel's ceiling and its floor; 1: its bars run along x; 2: it has none
uniform float grateOver[${GRATES}]; // 1: something stands over it, and grateSeen has it
uniform vec3 grateTo;              // the way to the light
uniform vec3 grateInk;             // its colour, as strong as it is
uniform sampler2D grateSeen;       // what stands over them as the light sees it, one beside the other
// What stands on it and is in the way, at a place of its bars ('on': -1 to 1 each way).
float grateShut(int i, vec2 on){ return grateOver[i]>0. ? textureLod(grateSeen,vec2((float(i)+clamp(.5+.5*on.x,.01,.99))/${GRATES}.,.5+.5*on.y),0.).r : 0.; }
float grateBars(int i, vec2 off, float soft){
  if(grateLie[i].w>1.5) return ${GRATE_BARS.none.toFixed(2)};
  float along=grateLie[i].w>.5 ? off.y : off.x, across=grateLie[i].w>.5 ? off.x : off.y;
  float half_=grateLie[i].w>.5 ? grateAt[i].z : grateAt[i].w;
  float bar=abs(fract((along+${(GRATE_BARS.first).toFixed(2)})/${GRATE_BARS.every}+.5)-.5)*${GRATE_BARS.every};
  float beam=abs(abs(across)-.5*half_);
  return mix(${GRATE_BARS.lets},1.,smoothstep(${GRATE_BARS.half}-soft,${GRATE_BARS.half}+soft,bar)*smoothstep(.045-soft,.045+soft,beam));
}
float throughGrate(int i, vec3 p){
  vec4 lie=grateLie[i];
  if(p.y>lie.x-.02) return 0.;
  vec2 lean=grateTo.xz/grateTo.y;
  vec2 top=p.xz+lean*(lie.x-p.y)-grateAt[i].xy, sill=p.xz+lean*max(0.,lie.y-p.y)-grateAt[i].xy;
  vec2 in_=grateAt[i].zw-max(abs(top),abs(sill));
  if(min(in_.x,in_.y)<0.) return 0.;
  return grateBars(i,top,.012+.012*(lie.x-p.y))*(1.-grateShut(i,top/grateAt[i].zw));
}
`
/** What it reads, shared by reference with whoever draws by it. */
export const grateUniforms = {
  grateCount: { value: 0 },
  grateAt: { value: Array.from({ length: GRATES }, () => new T.Vector4()) },
  grateLie: { value: Array.from({ length: GRATES }, () => new T.Vector4()) },
  grateOver: { value: new Float32Array(GRATES) },
  grateTo: { value: new T.Vector3(...L.to).normalize() },
  grateInk: { value: new T.Vector3() },
  grateSeen: { value: null as T.Texture | null },
}
/** That picture's size for one grate, points each way; and how high over the bars the light still finds something in its way. */
const SEEN = { across: 40, high: 7 } as const
const RAIN = { drops: 46, splashes: 14 } as const

export interface ThroughGrates {
  /** The frame's grates, before it is drawn; `seen`: what moves, among which are those that may stand on one. */
  frame(renderer: T.WebGLRenderer, grates: readonly GrateView[], seen: readonly T.Object3D[]): void
  dispose(): void
}

export function createThroughGrates(root: T.Object3D): ThroughGrates {
  const u = grateUniforms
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
        u.grateLie.value[i]!.set(g.top + 0.03, g.roof, g.floor, g.open === true ? 2 : g.northSouth ? 1 : 0)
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
    uniforms: { ...grateUniforms, time: lookStock('breach').lightUniforms.time },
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
