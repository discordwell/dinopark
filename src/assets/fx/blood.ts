import * as T from 'three'
import { particles } from '../kit/fx.ts'
import { random } from '../kit/forms.ts'

const rng=random(242)
const drops=Array.from({length:27},(_,i)=>({
  angle:i*2.39996,speed:.43+.63*rng(),spread:.16+.79*rng(),size:.012+.039*rng()**2,phase:rng(),
}))
export const blood=particles('fx.blood','attack',.56,drops,()=>({
  geometry:new T.IcosahedronGeometry(1,1),material:new T.MeshStandardMaterial({roughness:.36,emissive:'#632226',emissiveIntensity:.30}),
}),['#b33745','#e36564','#9d3244','#d14d55'],(p,u,b)=>{
  const flight=.08+1.47*u, r=flight*p.speed*p.spread
  b.position.set(Math.cos(p.angle)*r,.02+flight*p.speed*.49-1.03*u*u,
    Math.sin(p.angle)*r*.72+(p.phase-.49)*flight*.55)
  b.rotation.set(0,-p.angle,0)
  b.rotateZ(.82-1.9*u)
  const radius=p.size*(1-.48*u)
  b.scale.set(radius*(1.55+p.speed),radius,radius)
})
