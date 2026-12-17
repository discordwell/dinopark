import { define } from '../definition.ts'
import { Cut, type V, PI, cream, gold, ink, instance, paper, random, sea, tile } from '../ink.ts'
import { arrow, cracks, stripe, title } from '../plates.ts'
import { flat } from '../world-stock.ts'
import { type } from '../buildings-stock.ts'

export default define('tunnel.keeper',(press,variant)=>{
  const m=new Cut(press)
  // Continuous folded plates with no end walls. The outside crown is
  // the route visible from above when the builder sinks the bay one metre.
  const shell = (x:number,w:number,inset:number,rib:boolean)=>{
    const profile = [[-1.75,0],[-1.75,1.98],[-1.36,2.62],[-.77,3],[.77,3],[1.36,2.62],[1.75,1.98],[1.75,0]] as const
    const p=(i:number,end:number):V=>{
      const [z,y]=profile[i]!
      return [x+end*w/2,y-(y>2?inset:0)-(y===3&&!m.night?.022:0),z-Math.sign(z)*inset]
    }
    for(let j=0;j<7;j++){
      const col=rib?ink:m.night?j===3?'#787a78':'#abb6ae':j===3?sea:'#64c9c4'
      m.quad(col,p(j,-1),p(j,1),p(j+1,1),p(j+1,-1))
      if(rib)for(const s of [-1,1]){
        const edge=(k:number):V=>[x+s*w/2,profile[k]![1],profile[k]![0]]
        m.quad(sea,p(j,s),p(j+1,s),edge(j+1),edge(j))
      }
    }
  }
  shell(0,8,0,false)
  for(const x of [-2,2])shell(x,.23,.132,true)
  flat(m,m.night?'#616968':ink,0,0,0,8,3.5)
  for(const s of [-1,1]){
    const z=s*1.596
    m.box(sea,0,.343,z,8,.684,.174)
    m.box(cream,0,.634,z,8,.063,.194)
    m.box(gold,0,.979,s*1.382,8,.065,.065)
    m.box(ink,0,1.971,s*1.47,8,.109,.109)
    m.box(sea,0,2.114,s*1.405,8,.087,.087)
    m.box(gold,0,2.215,s*1.349,8,.057,.059)
    for(const x of [-2,2]) {
      m.box(ink,x,1.053,s*1.555,.144,1.453,.155)
      m.box(ink,x,.957,s*1.46,.078,.076,.179)
      m.box(gold,x,1.405,s*1.55,.156,.199,.181)
      m.at([x,1.4,s*1.452],-s*PI/2,()=>m.label(stripe,0,0,0,.151,.164))
    }
    m.at([0,1.537,s*1.712],s===1?PI:0,()=>{
      m.box(ink,0,0,0,1.786,.476,.049)
      type(m,'KEEPER',-.228,0,.036,.995,.208)
      m.label(arrow,.581,0,.041,s===1?-.459:.459,.281)
    })
    flat(m,gold,0,.008,s*1.123,8,.107)
    for(let j=-4;j<4;j++)flat(m,paper,j+.25,.012,s*.987,.46,.063)
  }
  for(let j=-4;j<4;j++)flat(m,'#343c3b',j+.5,.004,0,.031,2.189)
  m.box(ink,0,2.85,0,2.15,.247,.643)
  m.surface=tile.lit
  m.box(paper,0,2.704,0,1.884,.069,.451)
  m.surface=tile.enamel
  for(const x of [-.86,.86])m.box(sea,x,2.725,0,.08,.136,.535)
  if(m.night){
    m.at([.153,2.663,0],0,()=>m.label(cracks,0,0,0,1.161,.44),1,0,PI/2)
    const r=random(390+variant)
    for(const s of [-1,1]){
      // A fracture travelling out from a rib, a thin curtain of dust
      // in the spill of the working tube. Leave the centreline clear.
      m.at([s*1.72,2.989,0],0,()=>m.label(cracks,0,0,0,1.22,.69),1,0,PI/2)
      for(let j=0;j<27;j++){
        const x=s*(1.62+r()*.28),y=1.45+r()*1.26,z=.4+r()*.21
        m.surface=j%4?tile.leaflet:tile.enamel
        m.tri(cream,[x,y,z],[x,y+.017+r()*.087,z+.009],[x,y,z+.007+r()*.013])
      }
    }
  }else {
    // Flush labels in the crown keep within the three-metre headroom.
    m.at([0,2.989,0],0,()=>{
      m.label(title,0,0,0,3.53,.88)
      for(const x of [-2.923,2.923]) m.label(arrow,x,0,0,1.84,.968)
    },1,0,-PI/2)
  }
  m.shadowShape(c=>c.box(ink,0,1.39,0,8,2.78,3.36))
  return instance(m.finish())
})
