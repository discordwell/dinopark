import * as T from 'three'
import { particles } from '../kit/fx.ts'
import { random } from '../kit/forms.ts'

const rng=random(1703)
const flecks=Array.from({length:31},(_,i)=>({
  angle:i*2.39996, speed:.18+.38*rng(), spread:.18+.81*rng(), size:.006+.012*rng(), phase:rng(),
}))
export const spark=particles('fx.spark','on',.61,flecks,()=>({
  geometry:new T.OctahedronGeometry(1),material:new T.MeshBasicMaterial({toneMapped:false}),
}),['#fff8c9','#ffd270','#daf9ff'],(p,u,b)=>{
  const flight=.04+1.48*u, r=p.speed*flight
  const x=r*Math.cos(p.angle), z=r*Math.sin(p.angle), up=(p.spread-.16)*flight-.72*u*u
  b.position.set(x,up-.14,z)
  b.rotation.set(0,-p.angle,0)
  b.rotateZ(Math.atan2(p.spread-1.1*u,p.speed))
  const width=p.size*(1-.62*u)
  b.scale.set(p.size+.089*p.spread*(1-.4*u),width,width)
})
