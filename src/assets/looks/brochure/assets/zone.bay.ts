import { Cut, define, ink, instance, paper, sides, tile } from '../kit.ts'
import patient from './animal.triceratops.ts'

export default define('zone.bay',press=>{
  const m=new Cut(press), enamel='#cde5d9', steel='#8b9e9d', teal='#266459'
  m.box('#90a9a5',0,.027,0,12,.054,6)
  m.box(steel,0,4.93,0,12,.14,6)
  m.box(enamel,0,2.5,-2.93,12,5,.14)
  m.box(teal,0,1.87,-2.83,12,.67,.08)
  m.box('#35534e',0,.231,0,8.33,.36,3.59)
  m.box('#aac196',0,.43,0,8.26,.07,3.45)
  m.box(steel,0,.27,2.826,12,.54,.34)
  m.box(teal,0,4.43,2.83,12,1.14,.34)
  for (const s of sides) {
    m.box(enamel,s*5.91,2.5,0,.18,5,6)
    m.box(ink,s*5.81,2.15,2.87,.36,4.3,.25)
    m.box(steel,s*3.43,2.2,2.934,.115,3.64,.125)
    m.box(steel,s*2.84,4.53,0,4.72,.66,.84)
    m.surface=tile.lit
    m.box(paper,s*2.84,4.19,0,4.45,.076,.7)
    m.surface=tile.enamel
    // Twin wheeled drip poles, saline, meniscus, hose down to the bed.
    const x=s*2.93
    m.box(steel,x,1.59,1.97,.067,3.11,.067)
    m.box(steel,x,3.09,1.97,.81,.06,.06)
    m.box(ink,x,.143,1.97,.77,.15,.23)
    m.box(paper,x-s*.25,2.78,1.97,.312,.57,.133)
    m.box('#55b2bf',x-s*.25,2.67,1.97,.32,.26,.14)
    m.beam(paper,[x-s*.25,2.52,1.97],[x-s*.31,1.09,1.84],.029)
    m.beam(paper,[x-s*.31,1.09,1.84],[x-s*.81,1.24,.54],.029)
    for (const y of [.54,3.81]) m.box(ink,0,y,2.88,11.84,.09,.225)
  }
  // Glazing keeps a clear centre for the profile.
  m.surface=tile.armour
  for (const x of [-5.35,-4.8,1.6,1.89,4.3]) {
    const w=x===-5.35?.41:.116
    m.quad('#bcdbd3',[x,2.91,2.93],[x+w,2.91,2.93],[x+w+.59,3.76,2.93],[x+.59,3.76,2.93])
  }
  m.surface=tile.enamel
  m.box(paper,4.52,1.17,1.72,2.27,.13,1.06)
  for (const x of [3.6,5.42]) m.box(steel,x,.61,1.72,.18,1.12,.87)
  m.box(ink,4.72,1.61,1.75,.92,.76,.44)
  m.surface=tile.interlock
  m.panel('#20655f',4.72,1.61,1.98,.74,.53)
  for (const y of [1.5,1.63,1.76]) m.panel('#c6edd5',4.71,y,1.99,.51,.035)
  m.surface=tile.enamel
  for (const x of [3.76,4.06]) m.post(enamel,x,1.41,1.95,.105,.35,.08)
  const root=m.finish(false)
  const body=patient.make(0,press.night?'breach':'builder')
  body.root.position.set(-.3,.47,.04)
  body.root.rotation.y=-1.27
  root.add(body.root)
  const bay=instance(root,{idle:2.5},(_,t)=>body.setPose('stunHold',t))
  bay.setPose('idle',0)
  return bay
},()=>[[-2.65,3.41,1,9],[2.65,3.41,1,9]])
