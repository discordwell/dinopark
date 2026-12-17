import * as T from 'three'
import { groundSpill, halo, incandescent, particles } from '../kit/fx.ts'
import { joint, oval, random } from '../kit/forms.ts'

const rng=random(1703), up=new T.Vector3(0,1,0), velocity=new T.Vector3()
const sparks=Array.from({length:23},(_,i)=>({
  angle:i*2.39996, speed:.63+.76*rng(), spread:.20+.80*rng(), size:.027+.019*rng(), phase:rng(),
}))
export const spark=particles('fx.spark','on',.61,sparks,()=>{
  const geometry=new T.OctahedronGeometry(1,1)
  const colors=[], pos=geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const c=new T.Color(pos.getY(i)>0?'#fffeda':pos.getY(i)<0?'#ff4609':'#ffac27')
    colors.push(c.r,c.g,c.b)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  // Evaluate the optical thickness in shard space, before stretching
  // along velocity. Hot centres and amber fringes stay in one instanced fan.
  const material=incandescent(16)
  material.transparent=true
  material.blending=T.AdditiveBlending
  material.depthWrite=false
  material.customProgramCacheKey=()=>'spark-shards'
  const compile=material.onBeforeCompile.bind(material)
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    const vary='varying vec3 shard; varying vec3 sight;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      shard=position;
      sight=inverse(mat3(modelViewMatrix*instanceMatrix))*(-mvPosition.xyz);`)
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float depth=max(0.,dot(normalize(shard),normalize(sight)));
      outgoingLight*=pow(depth,6.);
      diffuseColor.a*=smoothstep(.10,.85,depth);
      #include <opaque_fragment>`)
  }
  return {geometry,material}
},[],(p,u,b)=>{
  const t=u*(1.8+.4*p.phase)
  const dx=.39*p.speed+.26*Math.cos(p.angle)*p.spread
  const dy=.65*p.speed+.48*Math.sin(p.angle)*p.spread, dz=.58*Math.cos(p.angle+1)*p.spread
  b.position.set(-.28+dx*t,-.32+dy*t-.36*t*t,dz*t)
  b.quaternion.setFromUnitVectors(up,velocity.set(dx,dy-.72*t,dz).normalize())
  const w=p.size*(1-.66*u)
  b.scale.set(w,.068+.15*p.speed*(1-u),w)
},root=>{
  const origin=joint(root,-.28,-.32,0)
  origin.name='origin'
  oval(origin,incandescent(11),'#fff3af',[0,0,0],[.12,.14,.12],8)
  halo(origin,'#ffae27',.99,[0,0,0],[.83,.89,.83])
  halo(origin,'#ff8315',.44,[.35,.29,0],[1.76,1.63,1.74])
  groundSpill(origin,'#ffad25',2.43,2.58)
})
