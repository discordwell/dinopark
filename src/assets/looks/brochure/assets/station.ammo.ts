import { define } from '../definition.ts'
import { Cut, cream, glass, gold, ink, paper, red, sea, tile } from '../ink.ts'
import { type } from '../buildings-stock.ts'
import { stripe } from '../plates.ts'
import { switchPose } from '../world-stock.ts'

export default define('station.ammo',press=>switchPose('open','closed',closed=>{
  const m=new Cut(press)
  m.box(ink,0,.501,-.111,1.14,.94,.578)
  m.box(sea,0,.077,0,1.19,.154,.791)
  m.box(m.night?sea:gold,0,.937,0,1.2,.126,.79)
  m.panel(ink,0,.937,.397,.92,.126)
  m.surface=tile.leaflet
  type(m,'AMMO',0,.938,.4,.46,.085)
  m.surface=tile.enamel
  for(const x of [-.536,.536])m.box(glass,x,.482,0,.125,.901,.78)
  for(const y of [.177,.498]){
    m.box(sea,0,y,.201,1.04,.054,.367)
    m.label(stripe,0,y,.389,.91,.045)
    if(!closed){
      for(let i=0;i<7;i++){
        const x=(i-3)*.125
        m.box(m.night?'#5c6863':ink,x,y+.108,.28,.104,.162,.118)
        m.panel(m.night?'#8da099':paper,x,y+.115,.344,.06,.055)
        m.post(gold,x,y+.215,.295,.037,.072,.029,6)
        m.post(cream,x,y+.269,.295,.026,.039,.006,6)
      }
    }
  }
  if(closed){
    m.box(glass,0,.518,.324,.951,.707,.112)
    for(let i=0;i<8;i++)m.panel(sea,0,.246+i*.082,.386,.94,.012)
    m.box(ink,0,.434,.383,.658,.247,.028)
    type(m,'AMMO',0,.435,.4,.51,.135)
  }else{
    m.box(ink,0,.833,.29,.96,.07,.17)
    m.surface=tile.lit
    m.panel(paper,0,.839,.379,.64,.026)
  }
  m.surface=tile.enamel
  m.box(ink,.539,.723,.374,.089,.214,.051)
  m.surface=closed?tile.stop:tile.lit
  m.panel(closed?red:paper,.538,.768,.4,.051,.053)
  m.shadowShape(c=>c.box(ink,0,.5,0,1.2,1,.8))
  return m
}))
