import { Group, MathUtils } from 'three'
import { fpLengths, releaseTime, throwHand } from '../../../firstperson/pose.ts'
import { define } from '../definition.ts'
import { Cut, paper, ink, gold, red, arc, tile, PI } from '../ink.ts'
import { equipment, flareGrip } from '../opening-stock.ts'

export default define('fp.flare',press=>{
  const tube=new Group(), m=new Cut(press)
  m.at([0,0,0],0,()=>{
    m.surface=tile.enamelRed
    m.post(red,0,0,0,.021,.29,.021,10)
    m.surface=tile.leaflet
    m.post(ink,0,.126,0,.024,.057,.024,10)
    m.post(paper,0,-.104,0,.023,.062,.023,10)
    m.post(ink,0,-.143,0,.025,.024,.023,10)
    for(const y of [-.128,-.08,.106])m.post(gold,0,y,0,.025,.009,.025,10)
    for(let i=0;i<6;i++)m.at([0,0,0],i*PI/3,()=>{
      m.tri(ink,[-.009,-.115,.023],[.009,-.115,.023],[0,-.092,.023])
    })
  },1,0,PI/2)
  tube.add(m.finish(false))
  const jet=new Cut(press)
  jet.surface=tile.pin
  jet.at([0,0,-.093],0,()=>jet.post(paper,0,0,0,.019,.204,.002,7),1,0,-PI/2)
  for(let i=0;i<21;i++){
    const [s,c]=arc(i,21), r=.041+.013*(i%5), z=-.08-.034*(i%6)
    jet.surface=i%4?tile.stop:tile.pin
    if(i<14)jet.tri(red,[s*.027,c*.027,0],[s*.027+c*.024,c*.027-s*.024,-.038],[s*.054,c*.054,z])
    jet.tri(paper,[s*r,c*r,z],[s*r+.007,c*r+.004,z],[s*r*1.21,c*r*1.24,z-.039])
  }
  const flame=jet.finish(false)
  flame.position.z=-.152
  tube.add(flame)
  return equipment(tube,{idle:fpLengths.idle,throw:fpLengths.throw,burn:1.1},(clip,t)=>{
    flareGrip(tube,t)
    tube.rotation.set(1.37,-.22,.19)
    if(clip==='throw'){
      const u=MathUtils.clamp(t/fpLengths.throw,0,1)
      throwHand(tube.position,Math.min(u,releaseTime))
      if(u<releaseTime)tube.rotation.x+=.9*Math.sin(PI*u/releaseTime)
      else{
        const flight=(u-releaseTime)/(1-releaseTime)
        tube.position.x+=.31*flight
        tube.position.z-=3.9*flight
        tube.position.y+=.83*Math.sin(PI*flight)
        tube.rotation.x+=5.8*flight
      }
    }
    tube.translateZ(-.068)
    tube.position.z-=.018
    flame.visible=clip!=='idle'
    flame.scale.setScalar(flame.visible?(clip==='throw'?.56:1)*(.98+.121*Math.cos(t*41)):0)
    flame.rotation.z=t*13
  })
})
