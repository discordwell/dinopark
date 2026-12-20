import { Cut, define, instance, paper, sides, tile } from '../kit.ts'

export default define('zone.wall',press=>{
  const m=new Cut(press)
  m.surface=tile.cladding
  m.box('#cdd0ba',0,2.5,-.059,4,5,.28)
  m.surface=tile.enamel
  m.box('#577771',0,.65,.094,4,1.3,.04)
  m.box('#273f40',0,.15,.134,4,.3,.13)
  m.box(paper,0,1.36,.124,4,.105,.06)
  m.box('#385858',0,1.49,.123,4,.17,.05)
  m.box('#818e85',0,3.74,.09,4,.06,.072)
  for (const s of sides) {
    m.box('#91a197',s*1.91,2.5,.112,.17,5,.168)
    for (const y of [1.85,3.45,4.29]) m.panel('#666c68',s*1.57,y,.085,.062,.065)
  }
  return instance(m.finish(false))
})
