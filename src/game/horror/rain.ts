import * as T from 'three'
import { random } from '../../assets/looks/brochure/ink.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { earthGLSL, type Earth } from './earth.ts'

/** What has a roof and an inside you stand in: a station, the desk at the tunnel's mouth, a cabin of his gondola. They are drawn from the frame's view, not its scenery. */
const ROOFED: ReadonlySet<string> = new Set(['station.security', 'station.checkpoint', 'line.cabin', 'jeep.road'])

/** The roof nearest you, whether you stand under it or look in. */
export function roofBy(entities: readonly EntityView[], eye: { readonly x: number; readonly z: number }): EntityView | null {
  const away = (e: EntityView): number => (e.at.x - eye.x) ** 2 + (e.at.z - eye.z) ** 2
  return entities.reduce<EntityView | null>((best, e) => (ROOFED.has(e.asset) && (best === null || away(e) < away(best)) ? e : best), null)
}

// Sparse, long near streaks interleave with much shorter rain over the walk.
// Both ends wrap together in world space. The game clock also stops the wind.
export function squall(over: Earth) {
  /** Its middle and the sine and cosine of its turn; half its width, its height and half its depth. */
  const roof = { at: { value: new T.Vector4(0, 0, 0, 1) }, half: { value: new T.Vector3() } }
  /** The height of the ground under your feet: the rain falls to that. */
  const feet = { value: 0 }
  /** R402: how far it thins about whoever is high over the land, 0 to 1. */
  const thins = { value: 0 }
  const next = random(74531)
  const points: number[] = [],
    tips: number[] = []
  for (let i = 0; i < 5600; i++) {
    const p = [next() * 44, next() * 11, next() * 44]
    points.push(...p, ...p)
    tips.push(0, 0.077 + 0.201 * next())
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('tip', new T.Float32BufferAttribute(tips, 1))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...lookStock('breach').lightUniforms, roofAt: roof.at, roofHalf: roof.half, earthMap: over.map, earthFrame: over.frame, feet, thins },
    vertexShader: `
      uniform vec4 lamps[16], tint[16];
      uniform int lampCount;
      uniform float time;
      uniform vec4 roofAt;
      uniform vec3 roofHalf;
      uniform float feet, thins;
      ${earthGLSL}
      attribute float tip;
      varying vec4 colour;
      void main(){
        float speed=8.+.091*position.z;
        vec3 p=position;
        p.xz=mod(p.xz-cameraPosition.xz+22.,44.)-22.+cameraPosition.xz;
        p.y=mod(p.y-time*speed,11.)+feet;
        float gust=sin(time*1.28+.17*p.z);
        p+=vec3(-.16-.073*gust,1.,.094)*tip;
        p.x-=(p.y-feet)*.146;
        p.z+=(p.y-feet)*.094;
        float d=length(p-cameraPosition);
        vec3 light=vec3(.30,.48,.64);
        for (int i=0;i<min(5,lampCount);i++) {
          vec3 v=p-lamps[i].xyz;
          v.y*=.62;
          float power=max(0.,1.-dot(v,v)/33.);
          light+=tint[i].rgb*.95*power*power;
        }
        float a= .34*smoothstep(.7,2.8,d)*(1.-smoothstep(6.,21.,d))*smoothstep(0.,.36,p.y-feet)*(1.-.72*thins);
        vec2 in2=p.xz-roofAt.xy;
        vec2 under=abs(vec2(in2.x*roofAt.w-in2.y*roofAt.z,in2.x*roofAt.z+in2.y*roofAt.w));
        if(p.y<roofHalf.y && under.x<roofHalf.x && under.y<roofHalf.z) a=0.;
        if(p.y<lie(p.xz).g) a=0.;
        colour=vec4(light,a*(1.-2.67*tip));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: 'varying vec4 colour; void main(){gl_FragColor=colour;}',
  })
  const drops = new T.LineSegments(geo, mat)
  drops.frustumCulled = false
  return {
    drops,
    feet,
    thins,
    /** Each frame: no drop falls under this. */
    shelter(near: EntityView | null): void {
      if (near === null) return void roof.half.value.set(0, 0, 0)
      const [width, height, depth] = assetSpec(near.asset).size
      roof.at.value.set(near.at.x, near.at.z, Math.sin(near.facing), Math.cos(near.facing))
      roof.half.value.set((width * near.scale) / 2, near.at.y + height * near.scale, (depth * near.scale) / 2)
    },
  }
}
