import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, sea, tile } from '../ink.ts'
import { banner, title } from '../plates.ts'
import { cap } from '../buildings-stock.ts'

export default define('prop.bench',press=>{
  const m=new Cut(press)
  for(const s of [-1,1]){
    const x=s*.78
    m.box(ink,x,.047,0,.21,.094,.56)
    m.beam(sea,[x,.07,0],[x,.41,-.096],.125)
    m.box(sea,x,.38,.03,.11,.088,.53)
    m.beam(ink,[x,.36,-.16],[x,.883,-.281],.063)
    m.beam(sea,[x,.43,.177],[x,.654,.108],.052)
    m.box(gold,x,.64,-.021,.092,.052,.37)
  }
  for(const z of [-.126,.05,.226]) m.box(gold,0,.45,z,2,.068,.155)
  m.box(ink,0,.55,-.191,1.98,.098,.065)
  m.box(paper,0,.762,-.205,2,.286,.078)
  m.label(title,0,.759,-.16,1.14,.25)
  for(const s of [-1,1]) m.panel(sea,s*.79,.762,-.16,.29,.091)
  if(m.night){
    // A cap, a little gift bag and its broken handle.
    cap(m,.33,.486,.015,-.35)
    m.at([-.26,.489,.191],.05,()=>{
      m.surface=tile.leaflet
      m.box(paper,0,.02,0,.31,.042,.172)
      m.quad(paper,[-.155,0,.102],[.155,0,.102],[.171,-.34,.115],[-.11,-.34,.115])
      m.label(banner,.015,-.162,.119,.221,.318,true)
      m.beam(ink,[-.12,.044,.063],[-.21,.096,-.072],.017)
      m.beam(ink,[.12,.044,.063],[.069,.074,-.084],.015)
    })
  }
  m.shadowShape(c=>{
    c.panel(ink,0,.693,-.201,2,.43)
    c.box(ink,0,.45,0,2,.09,.56)
  })
  return instance(m.finish())
})
