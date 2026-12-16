import * as T from 'three'
import type { AssetDef } from '../../../contract/assets.ts'
import { disposeTree } from '../../kit.ts'
import { batch, clay, joint, oval, part, rod, type Vec } from './forms.ts'
import { hide, loft, type Ring } from './hide.ts'

export const clips = ['idle','walk','run','attack','roar','death'] as const
const horn='#ac8045', ivory='#ffebbc', ink='#193638', gold='#ffb428'
const TAU=2*Math.PI
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const ease=(n:number)=>{const s=clamp(n);return s*s*(3-2*s)}
const pulse=(t:number,lo:number,peak:number,end:number)=>ease((t-lo)/(peak-lo))*(1-ease((t-peak)/(end-peak)))

export const apex:AssetDef = {name:'animal.apex', size:[2.7,5.6,12.4], make(){
  const root=new T.Group(), carriage=joint(root,0,3.6,0), body=joint(carriage,0,-3.6,0)
  const paint=clay(), skin=hide(), facial=hide(true)
  const rings:Ring[]=[
    [-7.15,2.75,.009,.012],[-6.75,2.72,.084,.105],[-6.2,2.68,.14,.165],[-5.6,2.66,.2,.22],
    [-4.8,2.69,.29,.31],[-4,2.83,.38,.41],[-3.3,3,.47,.5],[-2.6,3.19,.6,.65],
    [-1.95,3.34,.77,.82],[-1.35,3.41,.92,.99],[-.66,3.37,1.07,1.19],[0,3.32,1.16,1.28],
    [.66,3.31,1.14,1.24],[1.19,3.38,1.01,1.14],[1.66,3.56,.82,.98],[2.02,3.78,.67,.9],
    [2.4,3.99,.64,.83],[2.82,4.1,.64,.77],[3.14,4.13,.54,.6],[3.42,4.13,.14,.24]
  ]
  const hull=loft(rings,36)
  const bones:T.Bone[]=[]
  function bone(parent:T.Object3D,loc:Vec){
    const b=new T.Bone();b.position.set(...loc);parent.add(b);bones.push(b);return b
  }
  const base=bone(body,[0,0,0]), tail=bone(base,[0,3.35,-1.25]), mid=bone(tail,[0,-.45,-2.35]), tip=bone(mid,[0,-.23,-1.82])
  const neck=bone(base,[0,3.43,1.28]), skull=bone(neck,[0,.67,1.49])
  const influences:number[]=[], weights:number[]=[]
  const stops=[[-6.3,3],[-4.55,2],[-2.55,1],[-.8,0],[1.13,0],[2.06,4],[3.18,5]]
  for(let i=0;i<hull.getAttribute('position').count;i++){
    const z=hull.getAttribute('position').getZ(i)
    let j=1
    while(j<stops.length-1 && z>stops[j]![0]!)j++
    const a=stops[j-1]!,b=stops[j]!,w=ease((z-a[0]!)/(b[0]!-a[0]!))
    influences.push(a[1]!,b[1]!,0,0);weights.push(1-w,w,0,0)
  }
  hull.setAttribute('skinIndex',new T.Uint16BufferAttribute(influences,4))
  hull.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  hull.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(weights.length/4*3).fill(1),3))
  const mantle=new T.SkinnedMesh(hull,skin)
  mantle.castShadow=mantle.receiveShadow=true
  body.add(mantle);root.updateMatrixWorld(true);mantle.bind(new T.Skeleton(bones))
  mantle.frustumCulled=false

  const face=joint(skull), jaw=joint(skull,0,-.30,.08)
  part(face,facial,loft([[-.49,.02,.08,.12],[-.32,.09,.6,.55],[-.02,.16,.81,.73],[.4,.18,.91,.75],
    [.81,.16,.82,.66],[1.12,.08,.67,.51],[1.64,.04,.58,.44],[2,.06,.57,.41],[2.21,.05,.46,.34],
    [2.28,.02,.1,.2],[2.29,.02,.005,.01]],32,.72),'#ffffff')
  part(jaw,paint,loft([[-.32,.02,.04,.06],[-.12,-.04,.59,.32],[.28,-.19,.76,.39],[.69,-.27,.7,.31],
    [1.12,-.3,.54,.2],[1.68,-.26,.47,.17],[1.99,-.20,.42,.16],[2.13,-.17,.27,.11],[2.18,-.17,.003,.008]],28,.8),'#d49662')
  oval(jaw,paint,'#803642',[0,-.085,1.13],[.56,.105,1.01],20)
  oval(jaw,paint,'#cf6466',[0,.002,1.02],[.385,.095,.88],18)
  oval(face,paint,'#7f3540',[0,-.34,1.2],[.61,.115,1.03],18)

  for(const side of [-1,1]){
    const s=side
    // The high orbital shelf squeezes the eye between two coloured bony ridges.
    const orbit=oval(face,paint,ink,[s*.78,.29,.55],[.176,.36,.49],18);orbit.rotation.x=-.24
    oval(face,paint,'#098e8a',[s*.865,.32,.60],[.115,.249,.36],20)
    oval(face,paint,'#302e25',[s*.934,.35,.675],[.085,.14,.19],18)
    oval(face,paint,'#ffbb32',[s*.993,.36,.705],[.058,.10,.113],18)
    oval(face,paint,'#201d29',[s*1.038,.36,.721],[.02,.081,.036],12)
    oval(face,paint,'#fff8d5',[s*1.051,.404,.752],[.014,.023,.02],10)
    const brow=joint(face,s*.64,.50,.34);brow.rotation.z=-s*.23
    part(brow,paint,loft([[-.48,.12,.015,.035],[-.32,.15,.19,.34],[-.14,.21,.27,.46],
      [.05,.14,.3,.44],[.31,.01,.26,.32],[.56,-.105,.17,.17],[.7,-.10,.014,.025]],18,.86),gold)
    for(let j=0;j<3;j++) oval(face,paint,'#e49a32',[s*(.78+.035*j),.36-.12*j,.14-.055*j],[.11,.095,.16],12)
    const cheek=oval(face,facial,'#edbf94',[s*.72,-.09,.05],[.21,.41,.47],16);cheek.rotation.x=.32
    oval(face,paint,'#b9643b',[s*.53,.18,1.90],[.09,.115,.203],16)
    oval(face,paint,'#382f31',[s*.59,.18,1.92],[.049,.071,.132],14)
    for(let i=0;i<11;i++){
      const z=.55+i*.145, width=.77-.20*clamp((z-.55)/.8)-.13*clamp((z-1.72)/.35)
      const lip=-.38-.1*Math.cos((z-.55)*2)
      const len=(i%3===1?.31:.20)+.035*Math.sin(i*2.4)
      rod(face,paint,ivory,[s*width,lip+.07,z],[s*(width-.035),lip-len,z-.055],.078,0,9)
      if(i>1)rod(jaw,paint,'#ecd3a7',[s*(width-.075),-.16,z+.05],[s*(width-.095),.025+(i%3)*.032,z+.018],.061,0,8)
    }
    for(let i=0;i<6;i++) oval(face,paint,'#814630',[s*(.575+.025*Math.cos(i)), -.10+(i%2)*.08,1.28+i*.127],[.017,.021,.028],9)
  }
  for(const s of [-1,0,1])rod(face,paint,ivory,[s*.25,-.24,2.17],[s*.23,-.48,2.12],.079,0,9)
  for(let i=0;i<9;i++){
    const r=rings[8+i]!
    const owner=r[0]<-1.25 ? tail : r[0]>1.6 ? neck : base
    const pos=owner.worldToLocal(new T.Vector3(0,r[1]+r[3]-.05,r[0]))
    const scute=oval(owner,paint,'#643d33',pos.toArray() as Vec,[.12,.12+.04*Math.cos(i),.24],12)
    scute.rotation.x=-.25
  }
  const legs=[-1,1].map(s=>{
    const thigh=joint(body,s*.76,3.58,0), shin=joint(thigh,0,-1.70,0), ankle=joint(shin,0,-1.45,0)
    part(thigh,skin,loft([[-1.97,0,.09,.12],[-1.86,.04,.35,.4],[-1.6,.05,.45,.48],[-1.22,-.04,.48,.60],
      [-.72,-.15,.54,.77],[-.14,-.24,.58,.88],[.36,-.27,.48,.74],[.69,-.24,.33,.51],[.81,-.21,.015,.04]],28,1,true),'#f9d5b8')
    part(shin,paint,loft([[-1.63,0,.09,.1],[-1.52,-.015,.22,.215],[-1.19,.03,.23,.23],[-.81,.03,.27,.32],
      [-.44,-.05,.34,.40],[-.15,-.07,.37,.4],[.16,0,.27,.31],[.29,0,.025,.04]],22,1,true),'#ad653e')
    part(ankle,paint,loft([[-.74,.21,.18,.22],[-.64,.17,.22,.22],[-.38,.09,.19,.19],[-.09,-.01,.23,.20],[.13,-.06,.20,.22],[.20,-.05,.04,.04]],20,1,true),'#a7804f')
    oval(ankle,paint,'#a98154',[0,-.68,.29],[.34,.17,.37],16)
    for(const digit of [-1,0,1]){
      const end:Vec=[digit*.48,-.77,.95-Math.abs(digit)*.16]
      rod(ankle,paint,'#a68558',[digit*.11,-.69,.32],end,.17,.095,12)
      for(let j=1;j<=3;j++)oval(ankle,paint,'#c29c66',[digit*(.13+.087*j),-.696,.35+(.15-Math.abs(digit)*.032)*j],[.125,.065,.091],12)
      rod(ankle,paint,'#403d38',end,[end[0]+digit*.08,-.83,end[2]+.22],.098,.008,10)
    }
    rod(ankle,paint,horn,[s*.125,-.28,-.05],[s*.24,-.41,-.24],.088,.012)
    batch(thigh)
    return {thigh,shin,ankle}
  })
  const arms=[-1,1].map(s=>{
    const arm=joint(body,s*.77,3.20,1.55)
    oval(arm,facial,'#efc79f',[s*.03,-.12,.045],[.26,.37,.32],14)
    rod(arm,paint,'#cb794a',[s*.09,-.1,.08],[s*.19,-.56,.09],.21,.12,12)
    rod(arm,paint,'#d69a61',[s*.19,-.56,.09],[s*.21,-.49,.61],.13,.09,12)
    for(const finger of [-1,1]) rod(arm,paint,'#61533e',[s*.21+finger*.042,-.49,.57],[s*.21+finger*.08,-.65,.76],.071,.012,9)
    batch(arm);return arm
  })
  batch(base)
  function setPose(clip:string,t:number){
    const walk=clip==='walk', run=clip==='run', dead=clip==='death'
    const gait=walk||run, phase=TAU*(t/(run?.72:1.42)+.07), breath=Math.sin(t*2.05)
    const strike=clip==='attack'?pulse(t%1.9,.18,.64,1.35):0
    const gape=clip==='roar'?pulse(t%2.9,.13,.86,2.27):0
    const fall=dead?ease(t/1.24):0
    carriage.position.set(0,3.6+(gait?-.09*Math.cos(phase*2):.022*breath)-.33*strike-2.55*fall,1.02*strike)
    carriage.rotation.set(.087*strike-.048*gape,0,fall*1.46+(gait?.042*Math.sin(phase):.019*Math.sin(t*1.32)))
    body.scale.set(1+.013*breath,1,1)
    neck.rotation.set(.21*strike-.32*gape+(gait?.055*Math.cos(phase*2):.035*breath),.088*Math.sin(t*1.35),0)
    skull.rotation.set(-.12*strike-.18*gape+.025*breath,.065*Math.sin(t*1.35+.6),.048*Math.sin(t*1.02))
    jaw.rotation.x=.04+.022*(breath+1)+.85*gape+.92*pulse(clip==='attack'?t%1.9:0,.09,.44,.77)+.22*fall
    for(const [i,b] of [tail,mid,tip].entries())b.rotation.set(-.035+.042*Math.sin(t*1.7-i*.55)-.08*strike,.15*Math.sin((gait?phase:t*1.5)-i*.63)+.07,0)
    legs.forEach(({thigh,shin,ankle},i)=>{
      const p=phase+i*Math.PI, lift=gait?Math.pow(Math.max(0,Math.cos(p)),1.7)*(run?.72:.34):0
      const dz=gait?Math.sin(p)*(run?1.20:.80):(i-.5)*.44+.12*strike
      const dy=carriage.position.y-.85-lift+.1*strike+2.55*fall
      const d=Math.min(3.143,Math.hypot(dy,dz)), a=1.7,b=1.45
      const bend=Math.acos(T.MathUtils.clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
      thigh.rotation.x=-Math.atan2(dz,dy)-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))-.64*fall
      shin.rotation.x=bend+.77*fall
      ankle.rotation.x=-thigh.rotation.x-shin.rotation.x+.22*lift
      arms[i]!.rotation.x=.10*breath+(gait?.17*Math.sin(p):0)-.38*strike
    })
  }
  setPose('idle',0)
  return {root,clips,setPose,dispose:()=>disposeTree(root)}
}}
