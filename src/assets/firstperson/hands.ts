import * as T from 'three'
import { clay, joint, oval, rod, type Vec } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'
import { carry, fpLengths, leftAction, leftPosition } from './pose.ts'

const cuff='#355c5a', cloth='#528079', hide='#93704f', pad='#594d40'
const axis=new T.Vector3(0,1,0)
function sleeve(root:T.Group,s:number) {
  // Build along the forearm, from a camera-cropped sleeve to the wrist.
  const g=joint(root), m=clay()
  g.name='sleeve'+s
  oval(g,m,cloth,[0,.19,0],[.093,.232,.099],14)
  rod(g,m,cloth,[0,.165,0],[0,.393,0],.090,.068,12)
  rod(g,m,'#bad1b2',[0,.27,0],[0,.30,0],.097,.094,14)
  rod(g,m,cuff,[0,.365,0],[0,.438,0],.076,.065,12)
  rod(g,m,hide,[0,.414,0],[0,.47,0],.061,.051,12)
  const h=joint(root)
  h.name='hand'+s
  oval(h,m,hide,[0,0,-.024],[.057,.051,.076],14)
  oval(h,m,pad,[s*.025,.023,-.024],[.039,.034,.059])
  const fingers=joint(h)
  fingers.name='curled'+s
  if (s<0) {
    const open=joint(h)
    open.name='extended'
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.025
      const a:Vec=[x,0,-.064], b:Vec=[x*1.15,.004,-.109], c:Vec=[x*1.32,-.009,-.158+.012*Math.abs(i-1)]
      rod(open,m,hide,a,b,.015,.014)
      rod(open,m,hide,b,c,.014,.010)
      oval(open,m,pad,c,[.010,.011,.013])
    }
  }
  for(let i=0;i<4;i++) {
    const z=-.095+i*.030, span=1-Math.abs(i-1)*.066
    const a:Vec=[s*.026,-.01,z], b:Vec=[-s*.022,-.042*span,z-.005], c:Vec=[-s*.05,-.019,z+.002]
    rod(fingers,m,hide,a,b,.021,.018)
    oval(fingers,m,hide,b,[.019,.019,.02])
    rod(fingers,m,pad,b,c,.018,.014)
    oval(fingers,m,pad,c,[.014,.014,.015])
  }
  oval(h,m,hide,[-s*.045,.014,-.050],[.028,.022,.051],12).rotation.y=s*.48
}
export const hands=rigidAsset('fp.hands',fpLengths,root=>{
  sleeve(root,-1)
  sleeve(root,1)
},root=>{
  const carrier=new T.Group(), target=new T.Vector3(), delta=new T.Vector3()
  const extended=root.getObjectByName('extended')!, curled=root.getObjectByName('curled-1')!
  const arms=[-1,1].map(s=>({s, sleeve:root.getObjectByName('sleeve'+s)!,hand:root.getObjectByName('hand'+s)!,
    start:new T.Vector3(s>0?.385:-.23,s>0?-.438:-.492,s>0?-.08:-.16)}))
  return (clip,t)=>{
    extended.visible=(clip==='interact' && leftAction(clip,t)>.12) || (clip==='throw' && t>fpLengths.throw*.50)
    curled.visible=!extended.visible
    carry(carrier,clip,t)
    for(const {s,sleeve,hand,start} of arms) {
      if(s<0) leftPosition(target,carrier,clip,t)
      else target.copy(carrier.position)
      const a=leftAction(clip,t)
      sleeve.position.copy(start)
      if(s<0 && clip==='throw') sleeve.position.y+=.18*a
      delta.copy(target).sub(sleeve.position)
      sleeve.scale.y=delta.length()/.47
      sleeve.quaternion.setFromUnitVectors(axis,delta.normalize())
      hand.position.copy(target)
      hand.rotation.copy(carrier.rotation)
      hand.rotation.z+=s>0?-.78:1.13+(clip==='interact'?.75*a:0)
      hand.rotation.x+=s>0?.34:-.21+(clip==='throw'?.84*a:0)
    }
  }
})
