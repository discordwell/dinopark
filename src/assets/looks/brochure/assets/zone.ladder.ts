import { Cut, define, instance, paper, sides } from '../kit.ts'
export default define('zone.ladder',press=>{
  const m=new Cut(press)
  for (const s of sides) {
    m.box('#efb648',s*.48,2.5,.127,.114,5,.145)
    for (const y of [.26,1.65,3.1,4.54]) m.box('#38515a',s*.48,y,-.042,.15,.12,.41)
    m.box('#253636',s*.48,.074,.124,.174,.148,.2)
  }
  for (let i=0;i<15;i++) m.box(paper,0,.29+.316*i,.154,.91,.073,.109)
  return instance(m.finish(false))
})
