import * as T from 'three'
import { groundSpill, halo, incandescent, particles } from '../kit/fx.ts'
import { joint, oval, random } from '../kit/forms.ts'

const rng=random(1703), up=new T.Vector3(0,1,0), velocity=new T.Vector3()
const sparks=Array.from({length:23},(_,i)=>({
  angle:i*2.39996, speed:.63+.76*rng(), spread:.20+.80*rng(), size:.011+.012*rng(), phase:rng(),
}))
export const spark=particles('fx.spark','on',.61,sparks,()=>{
  const geometry=new T.OctahedronGeometry(1)
  const colors=[], pos=geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const c=new T.Color(pos.getY(i)>0?'#fffeda':pos.getY(i)<0?'#ff5b1d':'#ffbd48')
    colors.push(c.r,c.g,c.b)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return {geometry,material:incandescent(5)}
},[],(p,u,b)=>{
  const t=u*(1.8+.4*p.phase)
  const dx=.39*p.speed+.26*Math.cos(p.angle)*p.spread
  const dy=.65*p.speed+.48*Math.sin(p.angle)*p.spread, dz=.58*Math.cos(p.angle+1)*p.spread
  b.position.set(-.28+dx*t,-.32+dy*t-.36*t*t,dz*t)
  b.quaternion.setFromUnitVectors(up,velocity.set(dx,dy-.72*t,dz).normalize())
  const w=p.size*(1-.60*u)
  b.scale.set(w,.055+.105*p.speed*(1-u),w)
},root=>{
  const origin=joint(root,-.28,-.32,0)
  origin.name='origin'
  oval(origin,incandescent(11),'#e3ffff',[0,0,0],[.12,.14,.12],8)
  halo(origin,'#61d8ff',.96,[0,0,0],[.69,.73,.65])
  groundSpill(origin,'#8ddfff',1.8,1.9)
})
