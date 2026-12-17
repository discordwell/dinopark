import { Float32BufferAttribute, Mesh } from 'three'
import { cream, foot, iron, mint, steel, structure } from '../kit/buildings.ts'
import { illuminateBay } from './bay.ts'

const glass = '#ffdc8c', cable = '#0ff9ff'
export const electric = structure('fence.electric', b => {
  const current=illuminateBay(b,true,`
    float post=abs(abs(bayPoint.x)-3.67);
    float socket=exp(-4.*post*post-1.6*pow(abs(bayPoint.y-3.62),2.));
    float duct=exp(-3.2*bayPoint.y);
    totalEmissiveRadiance+=gain*(vec3(.26,.15,.05)*socket+vec3(.008,.31,.34)*duct);
  `)
  const heights = [.62,1.02,1.42,1.82,2.22,2.62,3.02]
  // A concrete cable duct catches the light at the foot of each standard.
  b.course('#9d9e8a',[0,.095,0],[8,.19,.59],.07)
  for (const x of [-3.67,3.67]) {
    b.course(foot,[x,.22,0],[.66,.44,.60],.08)
    b.box(steel,[x,1.97,-.082],[.31,3.36,.32])
    b.box(mint,[x,3.28,-.082],[.34,.12,.33])
    for (const y of heights) {
      b.bar(iron,[x,y,-.02],[x,y,.22],.062,.062,5)
      b.bar('#bbd4c2',[x,y,.055],[x,y,.19],.133,.078,6)
    }
    b.course(iron,[x,3.45,0],[.63,.15,.55],.08)
    current.lens(b.course(glass,[x,3.72,0],[.51,.41,.44],.087),5)
    b.course(steel,[x,3.95,0],[.63,.10,.55],.08)
    for(const dx of [-.21,.21]) b.box(steel,[x+dx,3.71,.207],[.039,.42,.042])
    const cx=x-Math.sign(x)*.35
    b.box(iron,[cx,2.75,-.05],[.77,.55,.12])
    b.box(cream,[cx,2.75,-.05],[.69,.47,.14])
    b.relief(steel,[[cx+.09,2.95],[cx-.13,2.73],[cx-.02,2.73],[cx-.09,2.55],
      [cx+.14,2.80],[cx+.02,2.80]],.033,.17)
  }
  b.box(steel,[0,1.65,-.08],[.19,3.22,.24])
  b.box(steel,[0,3.19,-.08],[8,.14,.26])
  b.box(mint,[0,3.28,-.08],[.34,.09,.31])
  for (const y of heights) {
    b.box(iron,[0,y,.06],[.28,.16,.32])
    current.lens(b.bar(cable,[-3.67,y,.215],[3.67,y,.215],.046,.046,6),4.2)
  }
  for (const x of [-3.67,3.67]) current.glow([x,3.71,0],glass,1.29,1.23,.55)
  for (const x of [-2.7,0,2.7]) current.glow([x,.039,.14],cable,2.68,1.93,.28,true)
  for(const y of heights) current.wire([0,y,.215],cable,7.34)
  current.finish()
}, root => {
  // The relay bit belongs to the mesh. Two cloned bays can share the finish and
  // still show different states in one frame.
  const mesh=root.children[0] as Mesh
  const geometry=mesh.geometry
  if (!geometry.morphAttributes.position) {
    geometry.morphTargetsRelative=true
    geometry.morphAttributes.position=[new Float32BufferAttribute(new Float32Array(geometry.attributes.position!.count*3),3)]
  }
  mesh.updateMorphTargets()
  return clip => { mesh.morphTargetInfluences![0]=clip==='on'?1:0 }
}, {on:1,dead:1})
