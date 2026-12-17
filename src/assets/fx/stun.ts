import * as T from 'three'
import { joint, rod, oval, type Vec } from '../kit/forms.ts'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'

export const stun=rigidAsset('fx.stun',{fire:.43},root=>{
  const g=joint(root), m=incandescent(4)
  g.name='arcs'
  oval(g,m,'#eeffdc',[0,0,0],[.09,.11,.09],8)
  halo(g,'#44ecce',.72,[0,0,0],[.48,.54,.48])
  groundSpill(g,'#46e2c4',1.23,1.23,false,true)
  for(let i=0;i<9;i++){
    const angle=i*2.39996, h=.64*Math.sin(2.4*i+.7)
    const point=(r:number,y:number,offset:number):Vec=>
      [r*Math.cos(angle+offset),y,r*Math.sin(angle+offset)]
    const knee=point(.35,h*.72,.25), fork=point(.63,h*.53,-.12)
    rod(g,m,'#dcffc4',[0,0,0],knee,.032,.024,5)
    rod(g,m,'#92ffe1',knee,fork,.025,.019,5)
    rod(g,m,'#28dfda',fork,point(1,h,.11),.020,.001,5)
    rod(g,m,'#67efcf',fork,point(.85,h+.21,-.35),.014,.001,5)
  }
},root=>{
  const g=root.getObjectByName('arcs')!
  return (_,t)=>{
    const u=T.MathUtils.clamp(t/.43,0,1)
    g.visible=u<1
    g.scale.setScalar(.22+.78*Math.sin(Math.PI*u)**.45)
    g.rotation.y=.52*u
  }
})
