import { blue,cream,gold,ink,paper,PI,sea,tile,type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { tourRoute,walkRoute } from '../island/facilities.ts'
import { cut,landmark,SetPiece } from './stock.ts'
import { walkLamp } from '../fixtures.ts'

export const routes = {
  track:[tourRoute],
  roam:[walkRoute,[[-40,16],[-5,65],[64,99]]],
  locked:[[[-149,51],[158,51]],[[-10,-68],[-10,88]]],
  townRoad:[[[-180,0],[180,0]]],
} as const
export type Route=keyof typeof routes

export function paths(name:Route) {
  const set=new SetPiece(), m=cut(), points=cut()
  const track=name==='track', wild=name==='townRoad'
  const width=track?4:wild?3.7:2.45
  const y=track?.028:.054
  for(const [line,route] of routes[name].entries()){
    for(let j=1;j<route.length;j++) {
      const [x,z]=route[j-1]!,[u,v]=route[j]!
      const len=Math.hypot(u-x,v-z), yaw=Math.atan2(u-x,v-z)
      m.at([x,y+.007*line,z],yaw,()=>{
        m.surface=track?tile.track:wild?tile.enamel:tile.paving
        flat(m,track?'#d79e5d':wild?'#838586':paper,0,0,len/2,width*2,len)
        if(j>1||track)m.disc(track?'#d79e5d':paper,0,-.004,0,width,width)
        for(const s of [-1,1]){
          if(track) {
            flat(m,'#674738',s*1.13,.006,len/2,.86,len)
            for(let i=0;i<len-1;i+=1.17) {
              m.at([s*1.11,.01,i+.5],-.28*s,()=>flat(m,ink,0,0,0,.78,.16))
            }
          }
          m.surface=tile.kerb
          flat(m,wild?cream:track?gold:sea,s*(width-.15),.012,len/2,.29,len)
        }
        if(wild){
          m.surface=tile.leaflet
          for(let x=0;x<len;x+=9)flat(m,'#c3af82',0,.016,x+2,.21,4)
        }
      })
      const n=Math.ceil(len/(track?14:10))
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,s=(i+j)%2?1:-1
        const anchor:V=[x+(u-x)*t+s*(width+.39)*Math.cos(yaw),0,z+(v-z)*t-s*(width+.39)*Math.sin(yaw)]
        const h=track?walkLamp[1]:wild?.9:1.24
        m.surface=tile.lantern
        m.at(anchor,yaw,()=>{
          m.box(ink,0,h/2,0,.19,h,.19)
          m.box(sea,0,.27,0,.36,.54,.36)
          m.box(ink,0,h+.25,0,.64,.12,.64)
          m.box(track?gold:cream,0,h-.26,0,.43,.09,.43)
          if(track){
            for(const s of [-1,1])m.beam(ink,[0,h-.22,s*.2],[0,h+.27,s*.31],.04)
            m.box(cream,0,1.32,0,.22,.42,.22)
          }
        })
        if(!wild)set.lights.push(track?[anchor[0],h,anchor[2],walkLamp[3],'walk']:[anchor[0],h,anchor[2],4,undefined,'sodium'])
        points.surface=wild?tile.lens:tile.navigation
        points.box(track?'#c2fcfb':wild?'#ae875a':'#ffd880',anchor[0],h,anchor[2],.43,wild?.14:.43,.43)
      }
    }
  }
  set.root.add(m.finish(),landmark(points))
  return set.finish()
}

export function edge(moat:boolean) {
  const set=new SetPiece(),m=cut()
  if(moat){
    m.surface=tile.moat
    flat(m,blue,0,.02,0,320,22)
    for(const s of [-1,1]){
      m.surface=tile.leaflet
      m.box('#878369',0,.18,10.58*s,320,.39,.84)
      for(let j=-159;j<160;j+=2)m.box('#463f36',j,.38,10.64*s,.096,.09,.65)
    }
  }else{
    m.surface=tile.fence
    for(let j=0;j<=40;j++){
      m.box(cream,j*7.987-159.74,2,0,.51,4,.51)
      m.surface=tile.lens
      m.box('#c58221',j*7.987-159.74,4,0,.51,.22,.53)
      m.surface=tile.fence
    }
    for(let j=0;j<10;j++)m.box(j===0||j===9?blue:ink,0,.34+.37*j,0,320,j===0||j===9?.28:.061,.17)
  }
  set.root.add(m.finish())
  return set.finish()
}
