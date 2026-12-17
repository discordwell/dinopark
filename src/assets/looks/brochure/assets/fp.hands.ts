import { Group, MathUtils, Vector3 } from 'three'
import { fpLengths, leftAction, releaseTime, throwHand } from '../../../firstperson/pose.ts'
import { define } from '../definition.ts'
import { Cut, type Press, ink, sea, paper, gold, red, blue, tile, PI } from '../ink.ts'
import { type Section, carry, equipment, flareGrip, flesh, skinLight, joint, nail, loft, thumb } from '../opening-stock.ts'

function sleeve(press:Press){
  const m=new Cut(press)
  // The forearm runs from elbow to wrist in local +Y. Stack two
  // interrupted bands of uniform piping over a wide turned-back cuff.
  m.surface=tile.leaflet
  m.lathe((i,j)=>[ink,sea,i%3===1?sea:blue,ink,sea,gold,ink,paper,red,flesh,skinLight][j]!,[
    [0,.068,.066],[.04,.072,.069],[.119,.065,.065],[.165,.063,.064],
    [.18,.054,.055],[.192,.06,.06],[.201,.059,.058],[.208,.058,.058],
    [.236,.054,.054],[.244,.052,.051],[.255,.037,.039],[.298,.034,.038]
  ],10)
  return m.finish(false)
}

function hand(press:Press,s:number,open:boolean){
  const m=new Cut(press)
  m.surface=tile.leaflet
  loft(m,[[-.044,.024,.029,.021,s*.019],[-.024,.02,.044,.038,s*.017],
    [.008,.014,.042,.051,s*.014],[.037,.001,.036,.046],[.051,-.012,.033,.034]],
    (_,i)=>i===0||i===7?skinLight:i===3||i===4?joint:flesh,10)
  for(let i=0;i<4;i++){
    const y=.06-.026*i, length=[.079,.091,.084,.067][i]!
    const x=.032-(i===3?.012:0)
    // Taper from the broad second phalanx. Even at rest, leave a gap
    // between index and thumb and let the little finger fold in first.
    const profile:Section[]=open?[
      [-length,y+.017*(1-i),.008,.009,s*(x+.003)],[-length+.015,y+.015*(1-i),.011,.011,s*x],
      [-length*.53,y+.009*(1-i),.012,.012,s*(x+.003)],[-.022,y,.013,.013,s*x],[.002,y,.013,.014,s*.028]
    ]:[
      [-.014,y-.006,.007,.009,-s*.037],[-.022,y-.005,.011,.011,-s*.038],
      [-.052,y-.002,.012,.012,-s*.027],[-.062,y+.002,.014,.013,s*.002],[-.046,y+.004,.014,.013,s*x],
      [-.026,y,.014,.014,s*(x+.008)],[.003,y-.003,.013,.014,s*(x+.006)]
    ]
    loft(m,profile,(row,i)=>i===4||i===5?joint:row===2||i===0?skinLight:flesh,7)
    if(open)m.at([s*x,y+.014*(1-i),-length+.01],-s*PI/2,()=>m.panel(nail,0,0,0,.015,.012))
    if(!open){
      m.at([s*-.041,y-.002,-.022],-s*.81,()=>{
        m.panel(nail,0,0,.005,.012,.012)
        m.panel(joint,.002,-.011,.003,.012,.002)
      })
    }
    if(!open&&i<3)m.tri(joint,[s*.03,y-.002,.026],[s*.031,y-.005,.026],[s*.013,y-.03,.044])
  }
  m.at([s*-.028,.034,.035],s*.17,()=>thumb(m,s),1,s*(open?.73:.57),-.51)
  return m.finish(false)
}

export default define('fp.hands',press=>{
  const rig=new Group(), gun=new Group(), up=new Vector3(0,1,0), delta=new Vector3()
  const arms=[-1,1].map(s=>{
    const arm=sleeve(press), palm=new Group()
    const curled=hand(press,s,false), extended=s===-1?hand(press,s,true):null
    palm.add(curled)
    if(extended)palm.add(extended)
    rig.add(arm,palm)
    return {s,arm,palm,curled,extended}
  })
  return equipment(rig,fpLengths,(clip,t)=>{
    carry(gun,clip,t)
    const action=leftAction(clip,t)
    for(const {s,arm,palm,curled,extended} of arms){
      if(s===1){
        palm.position.set(.013,-.017,.023).applyQuaternion(gun.quaternion).add(gun.position)
        palm.quaternion.copy(gun.quaternion)
        palm.rotateY(.09)
        palm.rotateZ(-.34)
        if(clip==='interact')palm.position.y-=.117*action
      }else{
        flareGrip(palm,t)
        palm.rotation.set(-.18,-.36,.34)
        if(clip==='interact'){
          palm.position.lerp(new Vector3(.191,-.175,-.68),action)
          palm.rotation.set(.12+action*1.02,-.41,.31-action*1.56)
        }else if(clip==='throw'){
          const u=MathUtils.clamp(t/fpLengths.throw,0,1)
          throwHand(palm.position,u)
          palm.rotation.set(-.12+.46*action,-.21,.22+.7*action)
        }else if(clip==='reload'){
          const target=new Vector3(-.054,-.142,-.146).applyQuaternion(gun.quaternion).add(gun.position)
          palm.position.lerp(target,action)
        }
        extended!.visible=clip==='interact'&&action>.16||clip==='throw'&&t>fpLengths.throw*releaseTime
        curled.visible=!extended!.visible
      }
      arm.position.set(s*.321,-.316,-.212)
      if(s<0&&clip==='interact')arm.position.y-=action*.118
      if(s<0&&clip==='throw')arm.position.y+=action*.163
      delta.set(0,-.017,.045).applyQuaternion(palm.quaternion).add(palm.position).sub(arm.position)
      arm.scale.y=delta.length()/.29
      arm.quaternion.setFromUnitVectors(up,delta.normalize())
    }
  })
})
