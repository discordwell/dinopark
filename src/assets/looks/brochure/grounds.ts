import { Cut, arc, gold, green, ink, lime, orange, paper, PI, random, red, sea, tau, tile, type V } from './ink.ts'
import { hallPoint, hallX, hallZ, yaw } from './hall.ts'
import { footprint } from './plates.ts'

export function slab(m:Cut,x:number,z:number,w:number,d:number,grass=false) {
  m.surface=grass?tile.lawn:tile.walk
  const a=x-w/2,b=x+w/2,c=z+d/2,e=z-d/2,y=grass?0:.044
  m.quad(paper,[a,y,c],[b,y,c],[b,y,e],[a,y,e])
  m.surface=tile.enamel
}

function avenue(m:Cut,x:number,z:number,length:number,turn=0) {
  m.at([x,0,z],turn,()=>{
    for(let i=0;i<length;i+=6)slab(m,i+3,0,6,7.2)
    for(const s of [-1,1]) {
      m.box('#b47e56',length/2,.012,s*3.61,length,.09,.46)
      for(let i=0;i<length;i++)m.box(i%4?'#e59462':'#ffcc79',i+.5,.05,s*3.61,.945,.037,.37)
      m.box('#fff7ca',length/2,.053,s*3.22,length,.016,.14)
    }
  })
}
export function terrain(m:Cut) {
  slab(m,0,0,360,360,true)
  avenue(m,-24,24,48)
  avenue(m,24,24,42,PI/2)
  avenue(m,-22,20,36,PI/2)
  avenue(m,-22,28,18,-PI/2)
  slab(m,24,24,7.2,7.2)
  slab(m,0,19.2,8,2.44)
  // The inlaid sun at the entrance
  m.at([hallX,0,hallZ],yaw,()=>{
    for(const [r,y,col] of [[12.4,.054,'#c07151'],[12.18,.056,'#fff2c0'],[11.82,.058,'#f4ba7d'],[11.48,.06,paper]] as const){
      if(col===paper)m.surface=tile.walk
      m.disc(col,0,y,4.5,r,r,48)
    }
    m.surface=tile.enamel
    for(const [r,y,col] of [[2.88,.062,'#fff1c6'],[2.67,.064,orange],[2.49,.066,gold],[1.93,.068,'#ffe792']] as const)
      m.disc(col,0,y,12,r,r,32)
    m.surface=tile.print
    m.quad(paper,[-1.34,.07,13.34],[1.34,.07,13.34],[1.34,.07,10.66],[-1.34,.07,10.66],footprint)
    m.surface=tile.enamel
  })
  const r=random(27)
  for(let j=0;j<20;j++){
    const a=r()*tau,t=5+r()*10
    m.disc(j%3?'#a4d558':'#b9df65',Math.sin(a)*t,.002+j*.0005,Math.cos(a)*t,1+r()*2,1+r()*2,13,.3)
  }
  // A sandy glade and a blue oxbow
  for(const [x,z,rx,rz] of [[0,4,10,6],[2,11,6,4],[0,15,4,3.7]] as const) {
    m.disc('#cddd73',x,.015+z*.0003,z,rx*1.08,rz*1.08,24,.15)
    m.disc('#eedd89',x,.022+z*.0003,z,rx,rz,24,.15)
  }
  for(const [x,z,rx,rz] of [[5,-8,8,5.4],[-10,-6,4,3],[-3,-8,6.5,3.5]] as const) {
    for(const [i,col] of ['#8ac64b','#f9dc86','#fff3ba','#70e1d2','#1ac9c8','#10adc0'].entries()) {
      m.disc(col,x,.032+i*.005+x*.0002,z,rx*(1.2-i*.085),rz*(1.2-i*.085),36,.19)
    }
    for(let j=0;j<12;j++)m.box(j%3?'#a2f4dd':'#67dcd6',x+(r()-.5)*rx,.065,z+(r()-.5)*rz,1.4*r(),.004,.083)
  }
  for(let i=0;i<80;i++){
    const x=r()*24-12,z=r()*18-1
    if((x*x*.4+(z-5)**2)<29)m.disc(i%3?'#e0c270':'#fff3ad',x,.041,z,.07+r()*.29,.08,6)
  }
}

function fronds(m:Cut,x:number,y:number,z:number,seed:number,small=false) {
  const rng=random(seed)
  const n=small?7:11
  for(let i=0;i<n;i++){
    const a=i*tau/n+rng()*.2,len=.65+rng()*.34,
      up=i%3===0?1.82:1, fall=i%3===0?.39:1.4
    const light=[lime,'#50b737','#91cc39','#60bf35'][i%4]!,dark=['#248f45','#17885c','#45a22f'][i%3]!
    const pt=(t:number,dx:number,dy:number):V=>{
      const d=3.56*t*len
      return [x+d*Math.sin(a)+dx*Math.cos(a),y+up*t*(3.18-3*t)-fall*t*t+dy,z+d*Math.cos(a)-dx*Math.sin(a)]
    }
    for(const side of [-1,1]){
      const color=side===1?light:dark
      const parts=small?2:5
      for(let j=0;j<parts;j++){
        const t=j/parts,b=t+1/parts,w=.68*Math.sin(t*PI),v=.68*Math.sin(b*PI)
        const edge=pt(t,w*side,-w*.5),tip=pt(b,v*side,-v*.5)
        if(!small&&j>0&&j<4) {
          const cut=pt(t+.013,w*side*.65,-w*.37)
          m.tri(color,pt(t,0,0),edge,cut)
          m.quad(color,pt(t,0,0),cut,tip,pt(b,0,0))
        } else m.quad(color,pt(t,0,0),edge,tip,pt(b,0,0))
      }
    }
  }
}
function palm(m:Cut,seed:number) {
  m.lathe((i,j)=>j%2?'#a05535':'#db9350',
    [[0,.37,.36],[.52,.25,.25,.03],[1.7,.22,.23,.22],[1.82,.24,.25,.23],
      [3.55,.17,.18,.5],[3.69,.18,.19,.52],[5.54,.16,.16,.84],[5.8,.29,.29,.87]],6)
  fronds(m,.85,5.8,0,seed)
  for(let i=0;i<3;i++)m.post(i%2?orange:gold,.84+i*.22,5.48,.22,.16,.36,.21,5)
}
function rock(m:Cut,x:number,z:number,h:number) {
  m.at([x,0,z],x*3,()=>{
    m.lathe((i,j)=>j?'#d7c087':i%2?'#928471':'#ac9f7d',
      [[0,.99,.88],[.85,.85,.74,.13],[1.2,.48,.42,.2,.08]],6)
  },h)
}
function shrub(m:Cut,x:number,z:number,size:number,i:number) {
  m.at([x,0,z],i*2,()=>{
    m.lathe((k,j)=>j?i%2?'#4cbb45':'#83cd38':green,[[0,.86,.8],[.51,1,.94],[1.14,.6,.53,.1]],6)
    if(i%4!==0) for(let j=0;j<4;j++){
      const [s,c]=arc(j,4)
      m.post(i%3?j%2?red:orange:gold,s*.55,1.1,c*.6,.14,.28,.22,4)
    }
  },size)
}
export function planting(m:Cut) {
  const r=random(51)
  const palms=[
    [-13,12,.93],[-14,9,.62],[-14,-12,1.3],[-12,-10,.86],[-7,-14,.9],
    [10,-14,1.12],[14,-10,1.32],[13,2,1.07],[14,5,.72],[12,12,.93],
    [-27,-2,1.18],[-28,2,.75],[-26,-11,1.08],[-17,-21,1.35],
    [-37,9,.9],[-43,17,1.35],[-40,25,1.16],[-35,28,.82],
    [-31,33,1.38],[-28,32,.86],[-27,42,1.18],
    [-13,31,.81],[-9,32,1.12],[-2,32,.94],[6,31,1.21],[16,32,1.15],
    [28,30,.91],[31,23,1.26],[29,16,.73],[30,7,1.24],[29,-6,.96]
  ]
  for(const [i,p] of palms.entries()){
    const [x,z,size]=p as V
    m.at([x,0,z],r()*tau,()=>palm(m,i*129+3),size)
    for(let j=0;j<4;j++) shrub(m,x+r()*3-1.5,z+r()*3-1.5,.5+r()*.55,j+i)
  }
  for(const [x,z] of [[-11,13],[-14,-9],[-3,-13],[8,-13],[13,-6],[14,1],[13,11],[-9,-3]] as const){
    for(let j=0;j<6;j++)rock(m,x+r()*4-2,z+r()*2-1,.36+r()*1.22)
  }
  // Edge groves are planted in islands so the lawn stays readable at map scale.
  for(const [x,z] of [[-30,-9],[-38,5],[-41,19],[-19,-24],[-8,-24],[3,-23],[14,-23],
    [21,-21],[33,-6],[34,6],[32,18],[32,29],[14,35],[-2,37],[-13,37],[-36,34]] as const) {
    for(let i=0;i<7;i++){
      const a=x+r()*12-6,b=z+r()*7-3.5,s=.73+r()*.91
      m.at([a,0,b],r()*tau,()=>{
        m.post('#956044',0,1.76,0,.27,3.5,.2,6)
        for(let j=0;j<5;j++){
          const [sa,ca]=arc(j,5),h=j?2.74+r():4.43
          const X=j?sa*1.23:0,Z=j?ca*1.23:0
          const cols=i%2?[sea,'#159167','#4eb838']:[green,'#45aa3c','#89ca39']
          m.lathe((k,l)=>cols[l]!,[[h-.9,.83,.84,X,Z],[h,1.54,1.56,X,Z],
            [h+.75,1.28,1.26,X,Z],[h+1.41,.56,.51,X+.12,Z]],6)
        }
      },s)
    }
  }
  for(let i=0;i<71;i++){
    const x=r()*30-15,z=r()*30-15
    if((Math.abs(x)>10||Math.abs(z)>11) && (Math.abs(x)>5||z<0))
      m.at([x,0,z],r()*tau,()=>fronds(m,0,.51,0,i,true),.27+r()*.26)
  }
  for(const s of [-1,1]) {
    const [x,z]=hallPoint(s*11.8,5.7)
    m.at([x,0,z],s*1.2,()=>palm(m,18),1.09)
    for(let i=0;i<12;i++){
      const [a,b]=hallPoint(s*(6.51+i*.58),6.92+r()*.64)
      shrub(m,a,b,.66+r()*.5,i)
    }
  }
  for(let i=0;i<44;i++) {
    const x=-16+i*.91
    if(i%10<7)shrub(m,x,28.6+r()*.46,.49+r()*.37,i)
  }
}
