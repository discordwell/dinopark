import * as T from 'three'
import { dustSurface, particles } from '../kit/fx.ts'
import { random } from '../kit/forms.ts'

const rng=random(916)
const puffs=Array.from({length:23},(_,i)=>({
  angle:i*2.39996,speed:.74+.45*rng(),spread:rng(),size:.44+.41*rng(),phase:rng(),
}))
export const dust=particles('fx.dust','charge',1.46,puffs,()=>({
  geometry:new T.IcosahedronGeometry(1,1),
  material:dustSurface(),
}),['#856e5c','#988573','#a2907d'],(p,u,b)=>{
  const travel=Math.sin(Math.PI*u/2), r=(.25+2.95*travel)*Math.sqrt(p.spread)
  const wake=p.phase*(.35+4.75*travel)
  b.position.set(Math.cos(p.angle)*r,-.66+travel*(.56+1.05*(1-p.phase)),1.58-wake+Math.sin(p.angle)*r*.32)
  const swell=(.18+1.37*travel)*p.size*Math.max(.01,1-Math.max(0,u-.69)*3.2)
  b.rotation.set(.41*p.phase,p.angle+.29*u,.13*p.spread)
  b.scale.set(swell*1.31,swell*(.8+.34*(1-p.phase)),swell*1.26)
})
