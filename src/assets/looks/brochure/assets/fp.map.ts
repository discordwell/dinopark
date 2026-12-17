import { Group, MathUtils } from 'three'
import { define } from '../definition.ts'
import { Cut, paper, ink, red, gold, cream, sea, tile } from '../ink.ts'
import { badge, title } from '../plates.ts'
import { type } from '../buildings-stock.ts'
import { equipment, thumb, flesh } from '../opening-stock.ts'

export default define('fp.map',press=>{
  const sheet=new Group()
  const m=new Cut(press)
  m.surface=tile.leaflet
  m.panel(cream,0,0,-.001,.52,.36)
  m.panel(ink,0,-.013,0,.485,.311)
  m.panel(paper,0,.156,0,.516,.047)
  m.label(title,-.172,.157,.002,.099,.028,true)
  m.label(badge,-.236,.157,.003,.039,.037,true)
  let x=-.112
  for(const word of ['WISH','YOU','WERE','HERE']){
    type(m,word,x+word.length*.007,.156,.002,word.length*.014,.016,ink)
    x+=word.length*.014+.009
  }
  m.panel(red,.206,.156,.003,.098,.019)
  // The folds die out in the border. No second plane, diagonal or
  // duplicate U at the centre of the live print.
  for(const s of [-1,1]){
    m.panel(gold,s*.249,0,.002,.01,.36)
    m.panel(sea,s*.256,0,.002,.004,.36)
    m.at([s*.26,0,0],-s*.62,()=>{
      m.panel(paper,s*.01,0,0,.02,.36)
      m.panel(red,s*.017,0,.001,.005,.36)
    })
    for(const y of [-.174,.173])m.tri(cream,[s*.084,y-.007,.004],[s*.089,y+.007,.004],[s*.078,y+.007,.004])
    for(let i=0;i<3;i++)m.post('#c8825f',s*.263,-.019+i*.029,-.006,.016,.026,.015,6)
    m.lathe(flesh,[[-.21,.025,.024,s*.249,0],[-.121,.03,.029,s*.25,0],[-.084,.024,.029,s*.255,0],[-.057,.018,.019,s*.253,.01]],7)
    m.post(red,s*.248,-.188,0,.031,.013,.031,8)
    m.at([s*.238,-.036,.016],-s*.18,()=>thumb(m,s),1,s*.43)
  }
  sheet.add(m.finish(false))
  const page=new Cut(press)
  page.surface=tile.leaflet
  page.quad(paper,[-.238,-.164,.001],[.238,-.164,.001],[.238,.138,.001],[-.238,.138,.001],[0,0,1024,1024])
  const face=page.finish(false)
  face.name='face'
  sheet.add(face)
  return equipment(sheet,{idle:3},(_clip,t)=>{
    const up=MathUtils.smoothstep(t,0,.5)
    sheet.position.set(0,-.38+.26*up,-.46)
    sheet.rotation.x=-.55+.35*up
  })
})
