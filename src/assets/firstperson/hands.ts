import * as T from 'three'
import { clay, joint, oval, part, rod, type Vec } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'
import { founderCloth, founderCoral, founderSkin } from '../people/jacket.ts'
import { carry, fpLengths, leftAction, leftPosition, releaseTime } from './pose.ts'

const axis=new T.Vector3(0,1,0)
function arm(root:T.Group,s:number) {
  const m=clay(), sleeve=joint(root), upper=joint(root)
  sleeve.scale.set(.79,1,.79)
  sleeve.name='sleeve'+s
  upper.name='upper'+s
  const profile=[[0,-.048],[.025,-.043],[.069,-.020],[.080,.035],[.092,.117],[.089,.17],
    [.073,.268],[.069,.297],[.071,.311],[.060,.341],[.058,.394]]
  const cloth=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16)
  part(sleeve,m,cloth,founderCloth)
  oval(upper,m,founderCloth,[0,.14,0],[.077,.181,.077],16)
  rod(sleeve,m,'#ad8568',[0,.317,0],[0,.327,0],.067,.066,16)
  rod(sleeve,m,'#f1dcb5',[0,.33,0],[0,.397,0],.066,.061,16)
  rod(sleeve,m,founderCoral,[0,.370,0],[0,.397,0],.064,.062,16)
  oval(sleeve,m,'#af814c',[s*.060,.36,0],[.006,.010,.01],8)
  rod(sleeve,m,founderSkin,[0,.39,0],[0,.444,0],.049,.044,14)
  const h=joint(root)
  h.name='hand'+s
  oval(h,m,founderSkin,[s*.008,0,-.028],[.052,.038,.067],14)
  oval(h,m,founderSkin,[s*.012,.003,-.065],[.054,.034,.033],12)
  const fingers=joint(h)
  fingers.name='curled'+s
  const open=s<0?joint(h):undefined
  if(open) open.name='extended'
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.024, length=.077-.012*Math.abs(i-1)
    const base:Vec=[x,-.001,-.073], knuckle:Vec=[x,-.015,-.096], tip:Vec=[x,-.047,-.086]
    rod(fingers,m,founderSkin,base,knuckle,.015,.015)
    oval(fingers,m,founderSkin,knuckle,[.015,.014,.015],8)
    rod(fingers,m,founderSkin,knuckle,tip,.015,.011)
    if(open) {
      const middle:Vec=[x*1.31,.009,-.103], end:Vec=[x*1.65,.003,-.073-length]
      rod(open,m,founderSkin,base,middle,.014,.013)
      rod(open,m,founderSkin,middle,end,.013,.009)
      oval(open,m,'#cb9780',[end[0],end[1]+.005,end[2]+.004],[.008,.003,.010],8)
    }
  }
  oval(h,m,founderSkin,[-s*.046,.002,-.034],[.021,.025,.043],12).rotation.y=s*.48
  oval(h,m,founderSkin,[-s*.055,-.012,-.063],[.018,.016,.028],10).rotation.y=-s*.32
}

export const hands=rigidAsset('fp.hands',fpLengths,root=>{
  arm(root,-1)
  arm(root,1)
},root=>{
  const carrier=new T.Group(), target=new T.Vector3(), delta=new T.Vector3()
  const extended=root.getObjectByName('extended')!, curled=root.getObjectByName('curled-1')!
  const arms=[-1,1].map(s=>({s,sleeve:root.getObjectByName('sleeve'+s)!,upper:root.getObjectByName('upper'+s)!,
    hand:root.getObjectByName('hand'+s)!,shoulder:new T.Vector3(s*.27,-.35,.072)}))
  return (clip,t)=>{
    const action=leftAction(clip,t)
    extended.visible=(clip==='interact' && action>.12) || (clip==='throw' && t>=fpLengths.throw*releaseTime)
    curled.visible=!extended.visible
    carry(carrier,clip,t)
    for(const {s,sleeve,upper,hand,shoulder} of arms) {
      if(s<0) leftPosition(target,carrier,clip,t)
      else target.set(.050,-.018,.034).applyQuaternion(carrier.quaternion).add(carrier.position)
      sleeve.position.set(s*(s>0?.355:.28),s>0?-.386:-.41,s>0?-.20:-.28)
      if(s>0 && clip==='idle') sleeve.position.set(.44,-.285,-.30)
      if(s<0 && clip==='throw') {
        // Lead with the elbow. The upper sleeve comes in from below the
        // camera while the cuff cuts across the frame after release.
        const reach=T.MathUtils.smoothstep(t/fpLengths.throw,.24,releaseTime)
        sleeve.position.x-=(.115-.028*reach)*action
        sleeve.position.y+=(.36-.037*reach)*action
        sleeve.position.z-=(.028+.084*reach)*action
      }
      // Keep the withdrawing hand low at the ribs during a panel reach or cast.
      if(s>0 && (clip==='throw'||clip==='interact')) target.set(.31,-.33,-.405)
      upper.position.copy(shoulder)
      if(s<0 && clip==='throw') upper.position.x+=.18*action
      delta.copy(sleeve.position).sub(upper.position)
      upper.scale.y=delta.length()/.28
      upper.quaternion.setFromUnitVectors(axis,delta.normalize())
      delta.copy(target).sub(sleeve.position)
      sleeve.scale.y=delta.length()/.44
      sleeve.quaternion.setFromUnitVectors(axis,delta.normalize())
      hand.position.copy(target)
      hand.rotation.copy(carrier.rotation)
      hand.rotateZ(s>0?-1.32:1.20)
      hand.rotateX(s>0?.65:.14)
      if(s<0 && clip==='reload') hand.rotateY(-.65*action)
      if(s<0 && !extended.visible) hand.rotateY(-.40)
      if(s<0 && extended.visible) hand.rotation.set(clip==='throw'?-.75:1.20,clip==='throw'?-.82:-.34,clip==='throw'?-.83:.10)
    }
  }
})
