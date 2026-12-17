import * as T from 'three'
import { Cut, arc, brick, cream, gold, ink, instance, lemon, orange, paper, PI, red, tau, tile, type Press, type V } from './ink.ts'

type Ring=[number,number,number,number,number?] // z, y, breadth, height, lateral offset
const flank='#f27526', umber='#98353b', throat='#ffe399', mask='#3f293d'
function hide(press:Press) {
  const m=new Cut(press)
  m.surface=tile.hide
  return m
}

function body(m:Cut,rings:Ring[],colors:(strip:number,sector:number)=>string,n=12) {
  const skin=rings.map(([z,y,w,h,x=0])=>Array.from({length:n},(_,i):V=>{
    const [s,c]=arc(i,n)
    return [x+w*s,y+h*c,z]
  }))
  for(let j=1;j<skin.length;j++) {
    const a=skin[j-1]!, b=skin[j]!
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      m.quad(colors(j-1,i),a[i]!,b[i]!,b[k]!,a[k]!)
    }
  }
  for(const j of [0,rings.length-1]){
    const a=skin[j]!
    for(let i=1;i<n-1;i++)m.tri(colors(j?j-1:0,i),a[0]!,a[j?i+1:i]!,a[j?i:i+1]!)
  }
}
function tooth(m:Cut,x:number,y:number,z:number,h:number,r:number,col=paper){
  m.lathe(col,[[y,r,r,x,z],[y+h,.008,.009,x,z-.048]],5)
}
function skull(m:Cut){
  body(m,[[-.45,.03,.48,.43],[.02,.11,.79,.76],[.52,.06,.84,.79],[1,.03,.73,.62],
    [1.47,.07,.66,.54],[2,.09,.65,.55],[2.29,.01,.5,.41],[2.4,.03,.31,.25]],
    (j,i)=>i===5||i===6?mask:i===4||i===7?throat:i===0||i===11?gold:j===1?umber:flank)
  for(const s of [-1,1]){
    // Eye socket, glint and heavy lachrymal ridge
    m.at([s*.765,.25,.59],s*PI/2,()=>{
      m.lathe(mask,[[-.25,.19,.09],[0,.38,.15],[.31,.31,.057]],7)
      m.at([-.076,.04,.158],0,()=>{
        m.surface=m.night?tile.lit:tile.hide
        m.post(m.night?paper:lemon,0,0,0,.175,.06,.16,10)
        m.surface=tile.hide
        m.post(ink,0,.036,0,m.night?.043:.109,.053,m.night?.035:.11,7)
      },1,0,PI/2)
      m.beam(gold,[-.41,.14,.19],[.33,.48,.15],.175)
    })
    m.beam(mask,[s*.616,.21,1.88],[s*.646,.28,1.71],.115)
    for(let i=0;i<4;i++) {
      const z=.64-i*.35
      m.lathe(i%2?brick:red,[[.52-i*.069,.23,.31,s*.42,z],[1.08-i*.083,.15,.23,s*.53,z-.23],
        [1.32-i*.106,.033,.024,s*.62,z-.58]],6)
    }
    for(let i=0;i<9;i++){
      const z=.69+i*.179,w=i<3?.622:i<8?.55:.39
      tooth(m,s*w,-.21-.16*Math.max(0,1-i/4),z,-(i%3?.28:.385),.103)
    }
  }
  for(let i=-2;i<=2;i++)tooth(m,i*.151,-.15,2.29-.03*Math.abs(i),-.31,.086)
}
function mandible(m:Cut){
  body(m,[[-.15,0,.52,.26],[.31,-.09,.68,.32],[1.12,-.16,.6,.22],[1.79,-.12,.49,.19],[2.04,-.03,.3,.12]],
    (_,i)=>i<2||i>9?mask:throat)
  body(m,[[.02,.07,.41,.25],[.91,.01,.46,.16],[1.61,.02,.28,.072]],()=>brick,8)
  for(const s of [-1,1]) for(let i=0;i<8;i++)
    tooth(m,s*(.55-i*.024),-.057,.48+i*.207,i%3?.216:.28,.082,cream)
}

export function tyrant(press:Press){
  const root=new T.Group(), m=hide(press)
  body(m,[[-2.31,3.19,.49,.54],[-1.7,3.32,.78,.86],[-1.48,3.32,.85,.94],
    [-.82,3.31,1.01,1.22],[-.56,3.3,1.08,1.3],[.16,3.27,1.17,1.4],[.42,3.27,1.18,1.39],
    [1.13,3.32,1.12,1.28],[1.39,3.38,1,1.16],[1.85,3.64,.82,1.02],[2.18,3.99,.71,.92],
    [2.48,4.24,.75,.91],[2.81,4.44,.61,.75],[3.16,4.5,.45,.44]],
    (j,i)=>i>=4&&i<=7?throat:j%2===1&&(i<2||i>9)?mask:i===0||i===11?gold:flank)
  for(let i=0;i<9;i++){
    const z=2.63-i*.45, y=4.64-Math.abs(.6-z)*.3+Math.max(0,z-1)*.72
    m.lathe(red,[[y-.32,.13,.26,0,z],[y+.3,.05,.08,0,z-.34]],5)
  }
  for(const s of [-1,1]){
    m.beam(flank,[s*.84,3.28,1.36],[s*1.08,2.67,1.5],.26)
    m.beam(gold,[s*1.08,2.67,1.5],[s*.96,2.77,2.08],.17)
    for(const dx of [-.11,.11])tooth(m,s*.96+dx,2.78,2.11,-.3,.081,ink)
  }
  const trunk=m.finish()
  root.add(trunk)
  const tailCut=hide(press)
  body(tailCut,[[-5.08,.71,.044,.061,.85],[-4.4,.37,.14,.17,.6],[-3.8,.03,.22,.24,.3],
    [-3.45,-.11,.24,.28,.11],[-2.75,-.29,.31,.34,-.14],[-2.4,-.29,.36,.4,-.16],
    [-1.7,-.24,.42,.47,-.18],[-1.35,-.16,.49,.56,-.12],[-.63,-.07,.61,.71,-.06],[.22,0,.74,.79]],
    (j,i)=>i===4||i===5?throat:j%2===0&&j<8?mask:flank,10)
  const tail=tailCut.finish()
  tail.position.set(0,3.26,-1.97)
  trunk.add(tail)
  const a=hide(press),b=hide(press)
  skull(a);mandible(b)
  const head=a.finish(),jaw=b.finish()
  trunk.add(head);head.add(jaw)
  head.position.set(0,4.53,2.78)
  jaw.position.set(0,-.43,.24)
  const legs=[-1,1].map(s=>{
    const thigh=hide(press),calf=hide(press),foot=hide(press)
    thigh.lathe((i,j)=>j===3&&i>2&&i<7?umber:flank,
      [[-1.68,.3,.35,0,.79],[-1.35,.49,.52,0,.72],[-.74,.63,.79,0,.38],
        [-.05,.66,.87],[.58,.53,.67,0,-.11],[.89,.19,.3,0,-.15]],10)
    calf.lathe((i,j)=>j?orange:umber,[[-1.21,.21,.25,0,-.81],[-.93,.27,.29,0,-.76],
      [-.37,.36,.44,0,-.34],[.07,.29,.32]],8)
    foot.lathe(flank,[[-.59,.29,.41,0,.31],[-.31,.23,.25,0,.14],[.11,.18,.21]],7)
    for(let i=-1;i<=1;i++){
      const x=.23*i,z=.98-Math.abs(i)*.18
      body(foot,[[.1,-.58,.13,.11,0],[.46,-.57,.148,.176,x],[z,-.61,.135,.118,x*1.46],[z+.23,-.703,.027,.023,x*1.62]],
        j=>j===2?ink:gold,6)
    }
    const hip=thigh.finish(),knee=calf.finish(),ankle=foot.finish()
    root.add(hip);hip.add(knee);knee.add(ankle)
    hip.position.set(s*.87,3.26,0)
    knee.position.set(0,-1.48,.72);ankle.position.set(0,-1.05,-.78)
    return {s,hip,knee,ankle}
  })
  const lengths:Record<string,number>={idle:4,walk:1.72}
  if(press.night)lengths.roar=3
  return instance(root,lengths,(clip,t)=>{
    const phase=t*tau/(lengths[clip]??4),walk=clip==='walk',roar=clip==='roar'?Math.sin(.5*phase)**4:0
    trunk.position.y=(walk?.083*Math.cos(phase*2):.045*Math.sin(phase))
    trunk.rotation.y=.029*Math.sin(phase)
    tail.rotation.y=.19*Math.sin(phase+.37)
    tail.rotation.x=.081*Math.cos(phase)
    head.rotation.y=(press.night?-.34:.17)+.17*Math.sin(phase)
    head.rotation.x=(press.night?.24:.015)+.055*Math.cos(phase)-roar*.24
    jaw.rotation.x=(press.night?.21:.072)+.06*Math.sin(phase)+roar*.53
    for(const {s,hip,knee,ankle} of legs){
      const step=walk?s*.43*Math.sin(phase):s*.17
      const lift=walk?.39*Math.max(0,s*Math.cos(phase)):0
      hip.rotation.x=-step-lift*.3
      knee.rotation.x=lift
      ankle.rotation.x=step-lift*.9
      hip.position.y=3.26+Math.sin(step)*.06-1.22*step*step
    }
  })
}
