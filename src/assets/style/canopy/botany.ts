import * as T from 'three'
import { fixture, oval, part, random, rod, type Vec } from './forms.ts'

const greens=['#11745a','#28814e','#448e49','#75ab48','#369e69','#b4bd55']
function blade(g:T.Group,m:T.Material,start:Vec,angle:number,length:number,lift:number,drop:number,width:number,color:string,split:boolean){
  const pts:number[]=[],cols:number[]=[],indices:number[]=[]
  const c=new T.Color(color), along=new T.Vector3(Math.cos(angle),0,Math.sin(angle)), across=new T.Vector3(-along.z,0,along.x)
  const n=split?16:10
  for(let j=0;j<=n;j++){
    const t=j/n,spread=width*Math.pow(Math.sin(t*Math.PI),.74)
    const spine=new T.Vector3(...start).addScaledVector(along,length*t)
    spine.y+=lift*Math.sin(t*Math.PI*.84)-drop*t*t
    for(const k of [-1,0,1]){
      const edge=split && (j+(k<0?0:2))%5===2 ? .57 : 1
      const v=spine.clone().addScaledVector(across,k*spread*edge)
      v.y-=Math.abs(k)*spread*(k<0?.36:.58)
      pts.push(...v.toArray());c.clone().multiplyScalar(k<0?.79:k>0?1.02:1.18).toArray(cols,cols.length)
    }
    if(j)for(let k=0;k<2;k++){const a=(j-1)*3+k;indices.push(a,a+1,a+3,a+1,a+4,a+3)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);geo.computeVertexNormals()
  part(g,m,geo,'#ffffff')
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
}
export const banana=fixture('flora.heliconia',[5.3,4.8,5.3],(g,m)=>{
  m.side=T.DoubleSide
  const rng=random(36)
  for(let j=0;j<12;j++){
    const a=j*2.40,h=1.2+rng()*1.2
    const end:Vec=[Math.cos(a)*.47,h,Math.sin(a)*.47]
    rod(g,m,'#879545',[0,0,0],end,.12,.072)
    blade(g,m,end,a,1.6+rng(),1.38+rng(),.25+rng()*.5,.37+rng()*.20,greens[j%6]!,true)
  }
  for(let j=0;j<3;j++){
    const x=Math.cos(j*2.4)*.65,z=Math.sin(j*2.4)*.65
    rod(g,m,'#7e913d',[0,0,0],[x,2.5,z],.065,.033)
    for(let i=0;i<5;i++)rod(g,m,i%2?'#f7a53c':'#dd5f32',[x,1.7+i*.18,z],[x+(.18+(i%2)*-.41),1.91+i*.18,z+.07],.097,.018)
  }
})
export const palm=fixture('flora.areca',[7.2,8.5,7.2],(g,m)=>{
  m.side=T.DoubleSide
  const rng=random(783)
  for(let k=0;k<12;k++){
    const pos=(t:number):Vec=>[.76*t*t,t*6.4,.39*Math.sin(t*2.1)]
    const a=pos(k/12),b=pos((k+1)/12)
    rod(g,m,k>9?'#789348':'#847959',a,b,.23-k*.006,.22-k*.006,11)
    const band:Vec=[a[0],a[1]+.055,a[2]]
    rod(g,m,'#a79b78',a,band,.238-k*.006,.232-k*.006,11)
  }
  for(let f=0;f<11;f++){
    const angle=f*2.40, length=2.8+rng()*.82, high=1.05+rng()*.7
    const path=(t:number):Vec=>[.76+Math.cos(angle)*length*t,6.43+high*Math.sin(t*Math.PI)-.74*t*t,.34+Math.sin(angle)*length*t]
    for(let j=0;j<5;j++)rod(g,m,'#849547',path(j/5),path((j+1)/5),.068-j*.009,.062-j*.009,5)
    for(let j=0;j<8;j++)for(const s of [-1,1]){
      const t=.12+j*.105, v=path(t), l=(.53+.46*Math.sin(t*Math.PI))*(1-.57*t)
      blade(g,m,v,angle+s*(1.14-.34*t),l,.09,-.03+.4*(1-t),.11,greens[(f+j%2)%5]!,false)
    }
  }
  for(let i=0;i<5;i++)oval(g,m,'#a77e38',[.76+Math.cos(i)*.21,6.22,.34+Math.sin(i)*.2],[.155,.224,.16],10)
})
export const fern=fixture('flora.rosette',[1.9,1.5,1.9],(g,m)=>{
  m.side=T.DoubleSide
  for(let i=0;i<13;i++)blade(g,m,[0,.04,0],i*2.39,1-.036*i,.43+.056*i,.16,.16,greens[(i+2)%6]!,false)
})
