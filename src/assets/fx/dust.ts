import * as T from 'three'
import { particles, vapor } from '../kit/fx.ts'
import { random } from '../kit/forms.ts'

const rng=random(916)
const puffs=Array.from({length:28},(_,i)=>({
  angle:i*2.39996,speed:.65+.78*rng(),spread:rng(),size:.35+.48*rng(),phase:rng(),
}))
export const dust=particles('fx.dust','charge',1.46,puffs,()=>({
  geometry:new T.IcosahedronGeometry(1,2),material:vapor('#ba9472',.58),
}),[],(p,u,b)=>{
  const travel=Math.sin(Math.PI*u/2), r=(.22+1.7*travel)*p.speed*Math.sqrt(p.spread)
  b.position.set(Math.cos(p.angle)*r,-.57+.92*travel*p.phase,
    Math.sin(p.angle)*r-.34*u)
  const swell=(.18+.92*travel)*p.size*Math.max(.01,1-Math.max(0,u-.7)*3.32)
  b.rotation.set(.31*p.phase,p.angle+.29*u,.13*p.spread)
  b.scale.set(swell*1.48,swell*(.65+.26*p.phase),swell*1.26)
})
