import * as T from 'three'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
import { flareBody } from '../firstperson/flare.ts'
import { joint, oval, rod } from '../kit/forms.ts'

export const flare=rigidAsset('prop.flare',{burn:1.1},root=>{
  const tube=joint(root,0,.026,0)
  flareBody(tube)
  const tip=joint(tube,0,0,-.154), fire=joint(tip)
  fire.name='flame'
  const hot=incandescent(36)
  oval(fire,hot,'#fff2df',[0,.012,0],[.042,.048,.049],9)
  for(let i=0;i<7;i++){
    const a=i*2.39996, x=Math.cos(a), z=Math.sin(a), h=.083+.051*(1+Math.cos(1.7*i))
    rod(fire,hot,'#ffa776',[x*.016,.019,z*.015],[x*.032,h*.62,z*.033-.012],.018,.002,5)
    rod(fire,hot,'#ffdfb1',[x*.049,h,z*.039-.017],[x*.056,h+.016,z*.043-.021],.0035,.001,4)
  }
  const shell=new T.MeshBasicMaterial({color:0xff3724,transparent:true,opacity:.36,
    blending:T.AdditiveBlending,depthWrite:false})
  for(const s of [-1,1])
    rod(fire,shell,'#ffffff',[s*.010,.019,0],[s*.031,.109,-.047],.030,.001,6)
  // Preserve the striker silhouette close up. At range the red scatter in
  // the rain must still surround the white flame through foreground grass.
  halo(fire,'#ff1308',.90,[0,.09,-.015],[.14,.14,.14],12,3)
  halo(fire,'#ff4b15',1.04,[0,.10,-.015],[.10,.14,.10],7)
  halo(fire,'#ffa481',.88,[0,.055,-.007],[.06,.07,.055],5.1)
  groundSpill(tip,'#ff160a',4.35,4.35,true,false,.15)
  const smoke=new T.MeshStandardMaterial({color:0xa18b86,flatShading:true,transparent:true,opacity:.18,depthWrite:false})
  const plume=joint(tip)
  plume.name='smoke'
  for(let i=0;i<4;i++){
    const puff=new T.Mesh(new T.IcosahedronGeometry(1,0),smoke)
    puff.position.set(.009*i,.18+i*.048,-.030-.012*i*i)
    puff.scale.set(.025+.014*i,.04+.013*i,.035+.012*i)
    plume.add(puff)
  }
},root=>{
  const fire=root.getObjectByName('flame')!, smoke=root.getObjectByName('smoke')!
  return (_,t)=>{
    const a=t*Math.PI*2/1.1, pulse=1+.09*Math.sin(5*a)+.05*Math.cos(9*a)
    fire.scale.set(pulse,pulse*pulse,pulse)
    smoke.rotation.z=.12*Math.sin(a)
  }
})
