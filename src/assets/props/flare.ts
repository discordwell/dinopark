import * as T from 'three'
import { rigidAsset, vapor } from '../kit/fx.ts'
import { flareBody, ember } from '../firstperson/flare.ts'
import { joint, oval } from '../kit/forms.ts'

export const flare=rigidAsset('prop.flare',{burn:1.1},root=>{
  const tube=joint(root,0,.025,0)
  flareBody(tube)
  const flame=ember(tube)
  flame.name='flame'
  flame.rotation.x=.84
  const halo=new T.Mesh(new T.SphereGeometry(1,16,12),vapor('#ff5939',.41,true))
  halo.scale.set(.17,.15,.21)
  halo.castShadow=false
  flame.add(halo)
  const m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  for(let i=0;i<5;i++)
    oval(flame,m,i%2?'#ffbe72':'#fff0a3',
      [.010*Math.cos(i*2.4),.026+i*.012,-.025-i*.012],[.002,.005,.002],6)
},root=>{
  const flame=root.getObjectByName('flame')!
  const light=flame.children.find(n=>n instanceof T.PointLight) as T.PointLight
  return (_,t)=>{
    const a=t*Math.PI*2/1.1, pulse=.96+.11*Math.sin(5*a)+.08*Math.cos(9*a)
    flame.scale.set(1,pulse,1.09*pulse)
    flame.rotation.z=.16*Math.sin(a*2)
    light.intensity=4.1*pulse
  }
})
