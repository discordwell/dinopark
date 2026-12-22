import * as T from 'three'
import { random } from '../../../assets/looks/brochure/ink.ts'
import { lookStock } from '../../../assets/looks/brochure/press.ts'

// Sparse, long near streaks interleave with much shorter rain over the walk.
// Both ends wrap together in world space. The game clock also stops the wind.
export function squall() {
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
    uniforms: lookStock('breach').lightUniforms,
    vertexShader: `
      uniform vec4 lamps[16], tint[16];
      uniform int lampCount;
      uniform float time;
      attribute float tip;
      varying vec4 colour;
      void main(){
        float speed=8.+.091*position.z;
        vec3 p=position;
        p.xz=mod(p.xz-cameraPosition.xz+22.,44.)-22.+cameraPosition.xz;
        p.y=mod(p.y-time*speed,11.);
        float gust=sin(time*1.28+.17*p.z);
        p+=vec3(-.16-.073*gust,1.,.094)*tip;
        p.x-=p.y*.146;
        p.z+=p.y*.094;
        float d=length(p-cameraPosition);
        vec3 light=vec3(.30,.48,.64);
        for (int i=0;i<min(5,lampCount);i++) {
          vec3 v=p-lamps[i].xyz;
          v.y*=.62;
          float power=max(0.,1.-dot(v,v)/33.);
          light+=tint[i].rgb*.95*power*power;
        }
        float a= .34*smoothstep(.7,2.8,d)*(1.-smoothstep(6.,21.,d))*smoothstep(0.,.36,p.y);
        colour=vec4(light,a*(1.-2.67*tip));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: 'varying vec4 colour; void main(){gl_FragColor=colour;}',
  })
  const drops = new T.LineSegments(geo, mat)
  drops.frustumCulled = false
  return drops
}
