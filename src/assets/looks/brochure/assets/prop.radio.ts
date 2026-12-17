import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { title } from '../plates.ts'

export default define('prop.radio',press=>{
  const m=new Cut(press)
  m.box(ink,0,.118,0,.294,.236,.17)
  m.box(gold,-.116,.018,0,.068,.036,.198)
  m.box(sea,0,.118,.006,.274,.209,.17)
  for(const x of [-.12,.12]){
    m.box(gold,x,.112,0,.032,.221,.19)
    m.box(ink,x,.256,0,.024,.058,.04)
  }
  m.box(ink,0,.285,0,.26,.023,.04)
  m.post(ink,-.076,.32,-.062,.009,.16,.005,5)
  m.post(gold,.061,.247,.043,.021,.024)
  m.panel(ink,0,.157,.093,.201,.052)
  m.panel(paper,-.024,.155,.094,.118,.022)
  for(let i=0;i<5;i++)m.panel(ink,0,.04+i*.015,.095,.159,.009)
  m.label(title,0,.209,.096,.121,.029)
  m.surface=tile.stop
  m.panel(red,.073,.157,.097,.024,.024)
  m.surface=tile.enamel
  if(m.night) {
    m.beam(ink,[-.141,.33,-.064],[-.076,.394,-.062],.009)
    m.tri('#711524',[-.12,.213,.099],[-.059,.208,.099],[-.038,.063,.099])
  }
  m.shadowShape(c=>c.box(ink,0,.124,0,.296,.25,.18))
  return instance(m.finish())
})
