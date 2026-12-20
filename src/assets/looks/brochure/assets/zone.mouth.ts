import { Cut, define, ink, instance, numberPlate, paper, sides, tile } from '../kit.ts'

export default define('zone.mouth',(press,variant)=>{
  const m=new Cut(press)
  m.box('#969b90',0,.012,0,4,.024,6)
  m.box('#607775',0,2.5,-2.93,4,5,.14)
  for (const s of sides) {
    m.box('#abb6a5',s*1.74,2.5,0,.52,5,6)
    m.box('#44746e',s*1.48,.67,0,.14,1.34,6)
    m.box(paper,s*1.46,1.39,0,.12,.1,6)
    for (const z of [-1,1,2.78]) m.box(ink,s*1.46,1.54,z,.24,3.08,.24)
    m.box('#f4cb6c',s*.86,.03,0,.088,.012,6)
  }
  // The upper shaft stays clear, including the last rung.
  m.box('#899b90',0,3,1.04,3,.16,3.91)
  m.box('#34494a',0,3.94,2.72,3.45,2.12,.52)
  m.box('#aebca6',0,4.92,-1.95,3,.16,2.1)
  m.box('#293d40',0,4.81,-1.93,2,.09,1.77)
  m.box('#436b60',0,3.91,2.993,3.4,.58,.01)
  m.at([0,3.91,3],0,()=>numberPlate(m,variant,1.68,1.68))
  m.surface=tile.lit
  m.box(paper,0,2.87,1.42,2.14,.09,.26)
  return instance(m.finish(false))
},()=>[[0,2.61,-.08,5]])
