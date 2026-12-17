import { define } from '../definition.ts'
import { Cut, PI, cream, gold, ink, instance, paper, sea, tile } from '../ink.ts'
import { badge, reserve, stripe } from '../plates.ts'

export default define('prop.crate',press=>{
  const m=new Cut(press)
  // Aluminium corners and two heavy straps survive a fork through the lid.
  m.box('#c67d39',0,.594,0,1.115,.98,1.115)
  for(const y of [.084,1.114]) m.box(sea,0,y,0,1.194,.166,1.194)
  for(let i=0;i<4;i++) m.at([0,0,0],i*PI/2,()=>{
    for(let j=0;j<4;j++) m.panel(j%2?'#eba958':'#ffc972',0,.268+j*.218,.561,1.1,.206)
    m.box(ink,-.53,.59,.53,.14,1.17,.14)
    for(const s of [-1,1]){
      m.panel(sea,s*.337,.61,.57,.084,.904)
      m.panel(paper,s*.337,.782,.574,.087,.081)
      m.panel(ink,s*.337,.782,.578,.045,.044)
    }
    if(i%2){
      m.panel(ink,0,.866,.575,.377,.108)
      m.label(stripe,0,.277,.578,.51,.117)
      m.label(reserve,0,.52,.579,.524,.085)
    }else m.label(badge,0,.62,.581,.569,.54,m.night)
    if(m.night && i<2){
      m.surface=tile.leaflet
      for(const x of [-.19,-.046,.065]){
        m.tri(ink,[x,.988,.585],[x+.076,1.054,.585],[x+.27,.427+x*Math.cos(x*17),.585])
        m.tri(cream,[x+.076,1.054,.585],[x+.109,1.037,.585],[x+.27,.427+x*Math.cos(x*17),.585])
      }
      m.surface=tile.enamel
    }
  })
  m.at([0,1.198,0],0,()=>{
    m.panel(cream,0,0,0,1.026,1.026)
    for(const x of [-.335,.335]) m.panel(ink,x,0,.001,.095,1.19)
    m.panel(gold,0,0,.001,.4,1)
    m.label(badge,0,0,.002,.681,.66)
  },1,0,-PI/2)
  m.shadowShape(c=>c.box(ink,0,.6,0,1.2,1.2,1.2))
  return instance(m.finish())
})
