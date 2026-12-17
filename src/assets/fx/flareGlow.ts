import * as T from 'three'
import { rigidAsset, vapor } from '../kit/fx.ts'
import { joint } from '../kit/forms.ts'

export const flareGlow=rigidAsset('fx.flare-glow',{burn:2.4},root=>{
  const g=joint(root)
  g.name='haze'
  for(const [r,y,h,color,alpha] of [
    [6,0,3,'#f92739',.23],[2.35,.08,1.32,'#ff3947',.40],[.82,.06,.63,'#ff7449',.65],
  ] as const) {
    const fog=new T.Mesh(new T.SphereGeometry(1,24,16),vapor(color,alpha,true))
    fog.position.y=y
    fog.scale.set(r,h,r)
    g.add(fog)
  }
  const lamp=new T.PointLight('#ff4933',100,14)
  lamp.position.y=.12
  lamp.name='flare light'
  root.add(lamp)
},root=>{
  const g=root.getObjectByName('haze')!, lamp=root.getObjectByName('flare light') as T.PointLight
  return (_,t)=>{
    const a=t*2*Math.PI/2.4, pulse=.50+.30*Math.sin(5*a)+.20*Math.cos(9*a)
    g.scale.set( .97+.03*pulse,.94+.06*pulse,.97+.03*pulse)
    lamp.intensity=89+30*pulse
  }
})
