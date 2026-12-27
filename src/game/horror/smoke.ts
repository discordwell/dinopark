/**
 * The smoke over the areas a road goes to (R341): "the smoke over an area, seen from the road, tells which are bad". It is farther off than the
 * night's air lets anything be seen, so it stands on the sky: on its true bearing, as large as it would be from here, behind whatever stands
 * near by, the fire's light at its foot and what the sky leaves on its rims.
 */
import * as T from 'three'
import type { SceneryView } from '../../contract/view.ts'
import { Cut, random, type V } from '../../assets/looks/brochure/ink.ts'
import { journeyHand } from '../../assets/looks/brochure/journey/index.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { wetGLSL, wetSkin } from './wetSkin.ts'

/** It is drawn at this distance from the eye, inside the clip planes, scaled to match. */
const DRAWN = NIGHT_PRINT.far * 0.93
/** A standing eye's height over the ground; of a lower one the ground hides the rest. */
const FOOT = 1.7

/** The flames at its foot: the layers they are drawn in (assets/looks/brochure/journey/smokeAndBridge.ts lays each a quarter of a metre before the last), set so far before the smoke that the shader knows them by it; and about how high they stand. */
const FIRE = { from: { 1: 3.5, 2: 3.74, 3: 4.46 }, before: 4, high: 44 } as const
/** No two pillars alike (playtest far-5: "the smoke pillars on the horizon are all the same"): each by where it burns, how high the wind lets it stand, how broad it grows, which way it goes over, where it has a waist. */
function shaped(at: { readonly x: number; readonly z: number }, nth: number, strength: 1 | 2 | 3): (p: V) => V {
  const r = random(Math.round(Math.abs(at.x) * 7 + Math.abs(at.z) * 13) + 101 * nth)
  const [tall, wide, hand, lean, waist, knot, turn] = [0.62 + 0.5 * r(), 0.8 + 0.9 * r(), nth % 2 === 0 ? 1 : -1, 10 + 34 * r(), 0.25 + 0.45 * r(), 0.25 + 0.3 * r(), 6.28 * r()]
  return ([x, y, z]) => {
    const h = Math.max(0, Math.min(1, y / 170)), narrow = 1 - knot * Math.exp(-(((h - waist) / 0.1) ** 2))
    return [hand * (x * (1 + (wide - 1) * h) * narrow + lean * h * h + 5 * Math.sin(h * 9 + turn) * h), y * tall, z > FIRE.from[strength] ? z + FIRE.before : z]
  }
}

export function smokes(all: NonNullable<SceneryView['smoke']>): { readonly object: T.Object3D; frame(eye: T.Vector3, seconds: number, under: boolean): void; dispose(): void } {
  const stock = wetSkin()
  const object = new T.Group(), clock = { value: 0 }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...lookStock('breach').lightUniforms, clock },
    vertexShader: `
      attribute vec4 paint; uniform float clock; varying vec3 world, ink; varying float high; varying vec3 lay;
      void main() {
        vec3 p=position; high=clamp(p.y/170.,0.,1.); lay=p; p.z*=.25;
        // It leans with the wind and breathes, the more the higher.
        p.x+=high*high*(5.*sin(clock*.11)+2.4*sin(clock*.29+p.y*.05)); p.y+=high*1.6*sin(clock*.19+p.x*.04);
        vec4 w=modelMatrix*vec4(p,1.); world=w.xyz; ink=paint.rgb; gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      ${wetGLSL}
      uniform float clock; varying vec3 world, ink; varying float high; varying vec3 lay;
      float spark(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float waft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(spark(i),spark(i+vec2(1.,0.)),f.x),mix(spark(i+vec2(0.,1.)),spark(i+vec2(1.,1.)),f.x),f.y); }
      float licks(vec2 p){ return .62*waft(p)+.38*waft(p*2.3+7.1); }
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=horizon(eye,clock)+dp.fog.colour;
        // Its foot is the fire's, never quite still; above it is soot, darker than the sky it stands on.
        float hot=max(0.,ink.r-max(ink.g,ink.b)), flicker=.86+.09*sin(clock*7.3+world.x*3.)+.05*sin(clock*13.7+world.y*5.);
        vec3 c=ink*(.34+.4*hot*flicker);
        // 516 (playtest far-10, 2026-12-27: "the far fire at the gate looks like cut paper"): its flames are no flat shapes. They run up out of the foot, brightest there, tear at their tips, and never hold an edge.
        if (lay.z>${(FIRE.before + 3).toFixed(1)}) {
          float up=clamp(lay.y/${FIRE.high.toFixed(1)},0.,1.), n=licks(vec2(lay.x*.11+sin(clock*.7+lay.y*.07)*.35, lay.y*.075-clock*1.5));
          if (n<up*.78-.06) discard;
          float heat=clamp(1.12-up*1.05+(n-.5)*.95,0.,1.);
          vec3 fire=mix(vec3(.3,.03,.006),vec3(.92,.27,.03),smoothstep(.12,.7,heat));
          fire=mix(fire,vec3(1.,.43,.07),smoothstep(.82,1.,heat));
          // A light, and no painted thing with the night's air before it (storm.ts lets it through as one, by its red).
          gl_FragColor=vec4(screen(fire*flicker,.6),${SAYS.far});
          return;
        }
        float haze=mix(.34,.12,smoothstep(0.,.5,high))*(1.-.86*smoothstep(.12,.5,hot));
        gl_FragColor=vec4(screen(mix(c,air,haze),.6),${SAYS.far});
      }`,
  })
  const each = all.map(({ at, strength }, i) => {
    const m = new Cut({ night: true, stock })
    journeyHand.smoke(m, strength)
    m.reshape(shaped(at, i, strength))
    const drawn = m.finish(false) as T.Mesh
    const mesh = new T.Mesh(drawn.geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = -1
    object.add(mesh)
    return { mesh, at }
  })
  return {
    object,
    frame(eye, seconds, under) {
      object.visible = !under
      clock.value = seconds
      for (const { mesh, at } of each) {
        const [dx, dz] = [at.x - eye.x, at.z - eye.z], far = Math.hypot(dx, dz) || 1, k = DRAWN / Math.max(far, DRAWN)
        // Its foot on the last of the ground that is drawn, for nothing is drawn between that and the true horizon, and the fires hung in the air there (playtest far-2, 433).
        mesh.position.set(eye.x + dx * k, eye.y - FOOT, eye.z + dz * k)
        mesh.scale.setScalar(k)
        // Flat to whoever looks: nobody goes round it.
        mesh.rotation.y = Math.atan2(-dx, -dz)
      }
    },
    dispose() {
      object.removeFromParent()
      for (const { mesh } of each) mesh.geometry.dispose()
      material.dispose()
    },
  }
}
