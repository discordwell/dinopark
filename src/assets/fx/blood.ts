import * as T from 'three'
import { halo, particles } from '../kit/fx.ts'
import { joint, random } from '../kit/forms.ts'

const rng=random(242), up=new T.Vector3(0,1,0), velocity=new T.Vector3()
const drops=Array.from({length:19},(_,i)=>({
  angle:i*2.39996,speed:i%5===1 ? .12+.22*rng() : .46+.76*rng(),spread:.22+.77*rng(),size:i%6===0?.109:.035+.047*rng(),phase:rng(),
}))
export const blood=particles('fx.blood','attack',.56,drops,()=>{
  // Round the leading face and pinch the trailing end into a short tear.
  const geometry=new T.IcosahedronGeometry(1,1), pos=geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i), width=.74+.23*y
    pos.setXYZ(i,pos.getX(i)*width,y<0 ? 1.28*y : .75*y,pos.getZ(i)*width)
  }
  geometry.computeVertexNormals()
  return {geometry,
  material:new T.MeshStandardMaterial({roughness:.19,metalness:.08,flatShading:true,
    emissive:'#8e0820',emissiveIntensity:.65})}
},['#8b1727','#ae202c','#691523'],(p,u,b)=>{
  const t=.035+1.64*u
  const dx=.61*Math.cos(p.angle)*p.spread*p.speed, dy=p.speed*(.51+.77*Math.sin(p.angle)*p.spread)
  const dz=1.29*p.speed
  b.position.set(dx*t,-.30+dy*t-.33*t*t,-.59+dz*t)
  b.quaternion.setFromUnitVectors(up,velocity.set(dx,dy-.66*t,dz).normalize())
  const w=p.size*(1-.77*u)
  b.scale.set(w,w*(1.67+.75*p.speed),w)
},root=>{
  const origin=joint(root,0,-.27,-.53)
  origin.name='origin'
  halo(origin,'#a00a17',.12,[0,0,.11],[.28,.33,.57])
})
