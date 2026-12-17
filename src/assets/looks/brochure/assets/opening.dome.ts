import { Group } from 'three'
import { define } from '../definition.ts'
import { Cut, PI, arc, instance, type V, paper, cream, mint, blue, sea, glass, ink, gold, red, tile } from '../ink.ts'
import { rose, rim } from '../opening-stock.ts'
import { light, type } from '../buildings-stock.ts'
import { title, badge, stripe } from '../plates.ts'

const black='#071d27'
function shell(m:Cut,broken:boolean) {
  // The door and the tear are opposite, between meridians. The lower
  // courses are nearly vertical so the tunnel can butt against the seal.
  const profile=[[8,0],[8,.39],[7.95,.58],[7.89,1.87],[7.67,2.05],[7.49,2.81],[7.35,3.15],[6.61,4.53],[5.13,6.14],[3.01,7.41],[1.2,7.91]] as const
  const colors=[sea,gold,cream,sea,ink,red,glass,'#11a0b7',blue,mint]
  function point(i:number,j:number,offset=0):V{
    const [r,y]=profile[j]!,[s,c]=arc(i,32)
    return [s*(r+offset),y,c*(r+offset)]
  }
  for(let i=0;i<32;i++){
    const cut=broken&&i>=14&&i<18
    const mouth=i===0||i===31
    for(let j=0;j<10;j++){
      if((mouth&&j<6)||(cut&&j>=2&&j<8))continue
      m.quad(colors[j]!,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
      if(j>=6 && !m.night){
        m.quad(glass,point(i-.034,j,.023),point(i+.034,j,.023),point(i+.034,j+1,.023),point(i-.034,j+1,.023))
      }
      if(i%4===2|| (j>=6 && i%4===0)) {
        m.surface=tile.leaflet
        m.quad(paper,point(i-.07,j,.07),point(i+.07,j,.07),point(i+.07,j+1,.07),point(i-.07,j+1,.07))
        if(j>=2) m.beam(m.night?paper:cream,point(i,j,-.12),point(i,j+1,-.12),.135)
        m.surface=tile.enamel
      }
    }
    if(!mouth && !cut) m.beam(sea,point(i,5,-.12),point(i+1,5,-.12),.19)
    if(!m.night&&(i%4===1)){
      m.tri(paper,point(i+.21,7,.035),point(i+.58,7,.035),point(i+1.04,8,.05))
    }
  }
  m.post(gold,0,7.88,0,1.52,.185,1.32,16)
  m.post(red,0,8.02,0,1.23,.13,1.08,16)
  for(const s of [-1,1])m.at([0,s>0?8.095:7.78,0],0,()=>rose(m,[0,0,0],1.02),1,0,-s*PI/2)
  m.disc(ink,0,.036,0,8,8,32)
  m.disc('#66989f',0,.041,0,7.48,7.48,32)
  m.at([0,.049,1.91],0,()=>{
    rim(m,2.62,.078,.004,gold,32)
    rim(m,2.46,.04,.004,paper,32)
    rose(m,[0,0,.01],2.19)
  },1,0,-PI/2)
  m.shadowShape(c=>c.lathe(ink,[[0,8,8],[3.2,7.39,7.39],[6.3,5,5],[8,.72,.72]],16))
}

function exit(m:Cut) {
  for(const s of [-1,1]){
    m.box(sea,s*1.51,1.58,7.44,.59,3.16,1.14)
    m.box(ink,s*1.33,1.52,7.1,.28,3.04,.67)
    m.box(paper,s*1.57,1.54,6.87,.24,3.08,.28)
    light(m,[s*1.24,1.6,6.735],.086,2.53)
    m.box(gold,s*1.57,.36,6.72,.35,.72,.14)
    for(let i=0;i<3;i++)m.at([s*(2.02+i*.39),1.57,6.64-i*.17],PI,()=>{
      m.surface=tile.leaflet
      for(const k of [-1,1])m.beam(paper,[s*.105,0,0],[-s*.125,k*.33,0],.098)
      m.surface=tile.enamel
    })
    m.at([s*.76,.057,4.45],0,()=>m.panel(cream,0,0,0,.1,7.14),1,0,-PI/2)
  }
  m.box(ink,0,3.28,7.08,3.72,.7,1.83)
  m.box(cream,0,3.67,6.98,3.76,.09,1.23)
  m.at([0,3.32,6.136],PI,()=>{
    m.surface=tile.enamelRed
    m.panel(red,0,0,0,3.52,.55)
    m.surface=tile.lit
    type(m,'E',-.55,0,.014,.435,.417)
    for(const s of [-1,1]){
      m.at([-.16,0,.015],0,()=>m.panel(paper,0,0,0,.48,.077),1,s*.973)
      for(let i=-1;i<2;i++)m.panel(paper,s*1.23,i*.123,.013,.56,.047)
    }
    type(m,'IT',.394,0,.014,.78,.417)
    m.surface=tile.enamel
  })
  light(m,[0,2.916,6.42],2.43,.078,false,.33)
  m.at([0,2.21,7.996],0,()=>m.label(title,0,1.107,.015,3.41,.54))
}

// The renderer supplies bunker.console at Z -6.9. A chart repeater over
// its three low screens is in the breakaway part of the pressure shell.
function chart(m:Cut){
  m.at([0,2.29,-7.03],0,()=>{
    m.box(ink,0,0,0,3.47,1.33,.25)
    m.surface=tile.leaflet
    m.panel(sea,0,0,.131,3.34,1.225)
    m.panel(black,0,0,.138,3.25,1.14)
    m.panel(mint,0,.52,.145,3.25,.036)
    // A plan in the same 2:1 diamonds as the park above.
    const map=(x:number,y:number,z:number):V=>[(x-y)*.141+.033,(x+y)*.074-.081,z]
    function lot(x:number,y:number,w:number,d:number,c:string,z=.154) {
      m.quad(c,map(x,y,z),map(x+w,y,z),map(x+w,y+d,z),map(x,y+d,z))
    }
    m.surface=tile.lit
    for(const [x,y,w,h] of [[-5,-1,3,2],[1,-4,2,3],[1,1,3,2],[-3,2,2,2],[-1.5,-3,1,2]] as const){
      lot(x,y,w,h,'#28605f')
      lot(x+.16,y+.16,w-.32,h-.32,'#18353b',.157)
      lot(x+.42,y+.4,.56,.56,mint,.16)
    }
    for(const [x,y,w,h] of [[-5,1.27,5.17,.19],[-4,-.5,.18,2],[0,-4.49,.2,8.71],[0,-.36,4.48,.21],[0,3.26,4.48,.19],[4.31,-.36,.18,3.74],[-2,-3.56,2,.22]] as const)lot(x,y,w,h,'#446c63',.17)
    lot(-.5,-4.82,1.11,.78,paper,.18)
    m.surface=tile.leaflet
    for(let i=0;i<5;i++)m.panel(mint,1.29,-.082*i+.022,.161,.33-i*.043,.036)
    m.label(badge,-1.29,.171,.16,.478,.455,true)
    m.label(title,-1.29,-.177,.16,.56,.149,true)
    lightRow(m,1.305,.365,.173,4,false)
    m.surface=tile.enamel
  })
}
function lightRow(m:Cut,x:number,y:number,z:number,n:number,alarm:boolean) {
  const prev=m.surface
  m.surface=alarm?tile.stop:tile.lit
  for(let k=0;k<n;k++)m.panel(k%3?paper:gold,x+(k-(n-1)/2)*.104,y,z,.059,.047)
  m.surface=prev
}

function wings(m:Cut,broken:boolean){
  for(const s of [-1,1]){
    m.at([s*2.29,0,-6.43],-s*.51,()=>{
      m.box(sea,0,.8,0,1.44,1.5,.64)
      m.box(ink,0,1.4,.17,1.28,1.82,.47)
      m.surface=tile.leaflet
      m.panel(glass,0,1.61,.41,1.17,1.22)
      m.panel(ink,0,1.71,.42,1.04,.73)
      for(let i=-2;i<=2;i++){
        m.panel(sea,i*.187,1.7,.43,.105,.46)
        m.panel(mint,i*.187,1.7+.126*Math.cos(i*4),.44,.136,.077)
      }
      m.label(stripe,0,.42,.41,1.14,.16)
      lightRow(m,0,2.157,.428,9,broken&&s<0)
      m.box(cream,0,.935,.47,1.42,.168,.74)
      m.surface=tile.enamel
      for(let i=-2;i<=2;i++)m.box(i===-2?red:ink,i*.237,1.04,.616,.13,.067,.13)
      m.panel(ink,0,1.19,.42,.988,.151)
      lightRow(m,0,1.191,.44,7,false)
      m.box(ink,0,2.37,.214,.59,.084,.31)
      light(m,[0,2.48,.216],.421,.123,broken,.22)
    })
  }
}

function torn(m:Cut) {
  // Bent ribs with the bright raw edge showing. Leave the middle empty
  // through the full height of the grip's return arc.
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const y=1.12+i*.708, x=s*(3.06-i*.099)
      const a:V=[x,y,-7.24+i*.27], b:V=[x-.14*s,y+.83,-6.99+i*.26]
      const tip:V=[x*(.55+.28*Math.cos(4*i+s)),y+.13+Math.sin(3*i+s)*.46,-6.51+i*.25+.38*Math.sin(3*i)]
      const crease:V=[x*.8,y+.65,-6.31+i*.3]
      m.surface=tile.leaflet
      m.tri(i%2?sea:glass,a,b,crease)
      m.tri(i%2?mint:ink,a,crease,tip)
      m.tri(paper,[tip[0]+s*.16,tip[1]+.09,tip[2]],crease,tip)
      m.surface=tile.enamel
    }
    // Twisted sill and teeth of the torn-away chart surround, visible
    // even from the level eye, beneath the remaining overhead ribs.
    m.surface=tile.leaflet
    const end:V=[s*1.74,2.82+s*.29,-6.94]
    m.beam(cream,[s*2.94,3.18,-6.58],end,.128)
    m.tri(blue,end,[s*2.18,3.31,-6.62],[s*1.42,2.39+s*.15,-6.77])
    m.tri(mint,end,[s*1.21,3.18,-6.47],[s*1.35,2.91,-6.66])
    m.tri(cream,[s*1.56,1.59,-6.71],[s*.51,1.62,-6.71],[s*1.27,1.85,-6.43])
    m.beam(sea,end,[s*1.28,2.37+s*.28,-6.58],.113)
    m.beam(ink,end,[s*1.63,1.85,-6.72],.051)
    m.surface=tile.enamel
    const kink:V=[s*2.12,2.98+s*.28,-5.99]
    m.beam(cream,[s*2.37,4.52,-6.09],kink,.153)
    m.beam(ink,kink,[s*1.24,3.42+s*.46,-5.58],.165)
    for(let j=0;j<2;j++){
      const x=kink[0]-s*.21*j,y=kink[1]-.39*j
      m.beam(black,kink,[x,y-.68,-5.73],.058)
      m.beam(black,[x,y-.68,-5.73],[x-s*.23,y-1.11,-5.81],.059)
    }
    for(let i=0;i<5;i++){
      m.at([s*(i*.42+.15),.095,-5.81+Math.sin(i*2.38)*.43],i*3.73,()=>m.box(i%2?glass:cream,0,0,0,.37,.061,.23),1,.27)
    }
  }
  m.at([-1.42,1.56,-6.52],.48,()=>{
    m.box(ink,0,0,0,.73,.79,.184)
    m.label(badge,0,0,.094,.57,.55,true)
  },1,.43)
}

export default define('opening.dome',press=>{
  const root=new Group()
  for(const breached of [false,true]){
    const m=new Cut(press)
    shell(m,breached)
    exit(m)
    wings(m,breached)
    if(breached)torn(m)
    else chart(m)
    const room=m.finish()
    room.visible=!breached
    root.add(room)
  }
  return instance(root,{idle:1,breached:1},clip=>{
    root.children[0]!.visible=clip!=='breached'
    root.children[1]!.visible=clip==='breached'
  })
})
