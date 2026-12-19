import { cream, Cut, gold, green, ink, instance, lime, PI, random, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { fronds } from '../fronds.ts'
import type { Terrain,Reserve } from '../island/land.ts'
import { cut,landmark,SetPiece } from './stock.ts'

function tufts(m:Cut,dry:boolean,high:number) {
  m.surface=tile.brush
  for(let j=0;j<8;j++){
    const h=high*(.56+.44*Math.sin(12*j+1)**2)
    m.at([0,0,0],2.4*j,()=>{
      m.tri(dry?'#c37c39':green,[-.29,0,.24],[.3,0,.48],[-.12,h,.82])
      m.tri(dry?'#eab85f':lime,[-.16,0,.37],[.07,0,.37],[.37,h*.85,1.1])
    })
  }
}

function patch(m:Cut,land:Terrain,r:()=>number) {
  m.surface=tile.enamel
  if(land==='high'||land==='scrub'){
    const high=land==='high'
    const h=high?2.9+5*r():.37+.51*r(),w=high?1.7+2.3*r():1.1
    m.surface=tile.outcrop
    m.lathe((i,j)=>j===2?'#cdd6bc':high?i%2?'#658297':'#a6b1b3':'#b06e41',
      [[0,w,w*.78],[h*.43,w*.91,w*.76,.4],[h*.83,w*.74,w*.62,.67],[h,w*.54,w*.53,.24]],6)
    if(high)m.beam('#789391',[-.93,.05,.09],[-w,1.34,.65],1.15)
    else for(let i=0;i<3;i++)m.at([r()*5-2.5,0,1+r()*2.5],i,()=>tufts(m,true,.82+r()))
    return
  }
  if(land==='grass'&&r()<.74){
    tufts(m,false,.47)
    return
  }
  if(land==='forest'){
    const h=4.5+r()*4,w=.36+r()*.39
    m.lathe((i)=>i%2?'#553e38':'#895a36',[[0,1.31*w,1.41*w],[1.1,w,w],[h,.28,.36,.71]],5)
    for(const s of [-1,1]){
      m.beam('#774b28',[.4,h*.54,0],[s*2,h,-.8],.39)
      m.tri('#6e4539',[0,1.7,.12],[s*1.4,.02,.31],[0,.04,-.65])
    }
    m.lathe((i,j)=>j?'#467432':i%2?'#144b34':'#276331',
      [[h-.95,2.4,1.93],[h,4.81,4.52],[h+2.41,3.6,3.47,.91]],6)
    m.at([1.1,0,.43],0,()=>tufts(m,false,1.26))
  }else{
    const h=land==='beach'?5.38+r()*4:6.3
    m.lathe('#946736',[[0,.4,.4],[h*.67,.24,.24,.35],[h,.13,.15,1.3]],6)
    fronds(m,1.3,h,0,Math.floor(r()*99),true)
    tufts(m,false,.84)
  }
}

export function ground(land:Terrain,zone:number,clear:readonly Reserve[],coast:boolean) {
  const set=new SetPiece(),floor=cut()
  const soil={grass:'#77bc61',forest:'#518854',scrub:'#d29b4c',high:'#7b8c89',beach:'#ffdc99'}
  floor.surface=land==='grass'?tile.lawn:land==='beach'?tile.leaflet:tile.glade
  flat(floor,soil[land],0,0,0,360,240)
  if(coast) {
    floor.surface=tile.water
    floor.wash('#000000','#ffffff',[-180,.008,112],[180,.008,112],[180,.008,120],[-180,.008,120])
    flat(floor,'#ffffff',0,.008,144,360,48)
  }
  set.root.add(floor.finish())
  // A clearing never shifts a later tree. Only touched 24 m plots
  // submit triangles through the ordinary frustum.
  const n=land==='forest'?4:land==='grass'||land==='beach'?2:3
  for(let i=0;i<15;i++)for(let j=0;j<10;j++){
    const m=cut(), r=random((zone*150+i*10+j+1)*68993)
    for(let u=0;u<n;u++)for(let v=0;v<n;v++){
      const x=-180+24*(i+(u+.15+.7*r())/n), z=-120+24*(j+(v+.15+.7*r())/n)
      const yaw=r()*PI*2, size=.7+r()*.52,seed=Math.floor(r()*1e6)
      if(coast&&z>111||clear.some(([a,b,w,d])=>Math.abs(x-a)<w*.5+2.4&&Math.abs(z-b)<d*.5+2.4))continue
      m.at([x,0,z],yaw,()=>patch(m,land,random(seed)),size)
    }
    if(m.vertexCount)set.root.add(m.finish())
  }
  return set.finish()
}

export function crop(grown:boolean) {
  const set=new SetPiece()
  for(let k=-3;k<=3;k++) {
    const m=cut()
    flat(m,'#815039',0,.01,k*8,85,8)
    const r=random(97813+k*777)
    for(let x=-41;x<=41;x+=1.32)for(const side of [-1,0,1]){
      const h=(grown?2.1:1.45)+.69*r()
      m.at([x,.018,k*8+side*1.31+r()*.5],r()*6,()=>{
        m.surface=tile.brush
        m.panel(green,0,h/2,0,.17,h)
        m.tri(gold,[-.14,h*.9,0],[.14,h*.94,0],[0,h+.39,0])
        for(const s of [-1,1]){
          m.tri(s>0?lime:'#57bd57',[0,.18,0],[0,h*.71,.14],[s*.89,h*.79,.48])
          m.tri(green,[0,.38,0],[0,h*.81,-.08],[s*.52,h,-.67])
        }
      })
    }
    set.root.add(m.finish())
  }
  return set.finish()
}

export function town(){
  const m=cut()
  m.surface=tile.sky
  // A low row of waterfront houses with the market tower above them.
  m.panel('#281d1e',0,2,0,324,6)
  for(let i=-5;i<=5;i++){
    const x=i*29, h=13+5*(i*i%3)+(i>0?2:0)
    m.panel('#42292a',x,h/2,1,26,h)
    m.tri('#261619',[x-15,h,1],[x+15,h,1],[x+4,h+10,1])
    for(let j=-1;j<=1;j++)m.panel(j===0?'#ffb544':i%3?'#ffdf8d':'#ef802e',x+j*8,9,2,5,j===0?12:6)
    if(i%2)m.panel('#ffe0a8',x+4,h+2,2,5,4)
  }
  m.panel('#291b26',47,23,3,17,45)
  m.panel('#ffd097',47,38,4,12,9)
  m.tri('#261518',[34,44,3],[60,44,3],[47,67,3])
  return instance(landmark(m))
}
