import { define } from '../definition.ts'
import { Cut, brick, cream, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { numberPlate } from '../number.ts'
import { banner, stripe, warning } from '../plates.ts'

export default define('gate.pen', (press, variant) => {
  const m = new Cut(press)
  const structure = press.night ? ink : sea
  for (const x of [-3.36,3.36]) {
    m.box(structure,x,2.7,0,1.26,5.4,1.26)
    m.box(cream,x,3.27,0,1.18,3.91,1.39)
    m.box(structure,x,.62,0,1.39,1.24,1.64)
    m.box(gold,x,4.94,0,1.4,.35,1.57)
    m.box(structure,x,5.36,0,1.4,.51,1.63)
    m.surface=tile.stop
    m.post(red,x,5.77,.26,.24,.32,.19,6)
    m.surface=tile.enamel
    for (const sign of [-1,1]) {
      m.box(red,x,3.43,sign*.72,1.29,1.95,.085)
      m.at([x,3.44,sign*.77],sign<0 ? Math.PI : 0,()=>numberPlate(m,variant,1.26,1.37))
    }
    m.label(stripe,x,1.37,.76,1.21,.3)
    m.panel(paper,x,5.31,.819,1.13,.12)
  }
  const root=m.finish()
  const leaves = [-1,1].map(s=>{
    const a = new Cut(press)
    const mid = -s*1.36
    a.box(structure,mid,1.91,0,2.72,3.47,.22)
    for (let j=0;j<6;j++) {
      const u = -s*(j+.5)*.45
      a.panel(j%2 ? red : brick,u,1.91,.12,.43,3.39)
      a.box(structure,u,4.05,0,.092,1.01,.15)
    }
    for (const y of [.3,3.64,4.57]) a.box(structure,mid,y,0,2.72,.21,.42)
    for (const u of [.12,2.59]) a.box(structure,-s*u,2.37,.16,.22,4.54,.22)
    a.beam(structure,[-s*.19,.37,.18],[-s*2.58,3.55,.18],.23)
    a.label(stripe,mid,3.68,.24,2.71,.38)
    a.label(s<0 ? warning : banner,mid,2.04,.34,1.55,2.12)
    const leaf=a.finish()
    leaf.position.set(s*2.72,0,.19)
    root.add(leaf)
    return {s,leaf}
  })
  return instance(root,{open:1,closed:1},clip=>{
    for (const {s,leaf} of leaves) {
      const open=clip==='open'
      leaf.rotation.y=open ? s*(s>0 ? 1.04 : 1.09) : 0
      leaf.rotation.z=open && press.night ? s*.053 : 0
    }
  })
})
