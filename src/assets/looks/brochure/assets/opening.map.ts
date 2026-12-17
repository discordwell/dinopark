import { define } from '../definition.ts'
import { Cut, PI, gold, ink, paper, red, sea, tile, instance, cream } from '../ink.ts'
import { badge, reserve, title } from '../plates.ts'
import { type } from '../buildings-stock.ts'

export default define('opening.map',press=>{
  const m=new Cut(press)
  // The plan already turns the pickup .4 radians. A second .2 is the
  // skew of the folded packet, including the red seal on the near edge.
  m.at([0,.044,0],.2,()=>{
    m.surface=tile.leaflet
    m.box(ink,0,-.017,0,.38,.018,.226)
    m.box(cream,0,-.009,0,.377,.007,.224)
    m.box(sea,0,-.005,0,.374,.003,.221)
    m.at([0,0,0],0,()=>{
      m.panel(paper,0,0,0,.378,.223)
      m.panel(red,0,-.093,.002,.377,.033)
      m.panel(gold,0,.095,.002,.377,.024)
      m.panel(sea,-.081,0,.002,.208,.176)
      m.label(badge,-.082,.006,.004,.18,.17,true)
      m.label(title,.102,.036,.003,.16,.052,true)
      m.label(reserve,.102,-.002,.003,.16,.023,true)
      type(m,'MAP',.103,-.046,.003,.131,.043,ink)
      m.panel(cream,.015,.007,.006,.003,.2)
      if(m.night){
        m.tri(ink,[.139,-.111,.005],[.19,-.111,.005],[.19,-.059,.005])
        m.tri(cream,[.139,-.111,.006],[.14,-.065,.015],[.19,-.059,.006])
      }
    },1,0,-PI/2)
  })
  return instance(m.finish(false))
})
