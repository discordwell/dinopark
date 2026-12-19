import { arc, Cut, gold, green, ink, lime, paper, random, tau, tile, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { fronds } from '../fronds.ts'

export const terrains = ['grass', 'forest', 'scrub', 'beach', 'high'] as const
export type Terrain = typeof terrains[number]
export type Reserve = readonly [x: number, z: number, width: number, depth: number]
export const zoneCentre = (x: number, y: number) => ({ x: x * 360 + 180, z: y * 240 + 120 })
const sand = '#ffe3a2'
const soil = {
  grass: ['#8fd458', '#7ecb53', '#a5de5d', '#b6e971', '#58ac42'],
  forest: ['#41ac68', '#3ea764', '#52bb66', '#6ac659', '#30845d'],
  scrub: ['#dfba69', '#d9aa5b', '#e9c773', '#ffdb7d', '#bd8f46'],
  beach: [sand, '#ffdd94', '#ffe9b1', '#fff3cc', '#edc57e'],
  high: ['#93cdad', '#81c5ab', '#a5d5b4', '#d0e4bd', '#6caf9b'],
} as const

export function palm(m: Cut, small: boolean) {
  m.lathe('#ac6536', [[0,1.6,1.5], [10,1.24,1.26,4], [22,.95,.95,5]], 5)
  m.at([5,22,0],0,()=>fronds(m,0,0,0,17,small),4.6)
  m.post(green,5,21,0,3.2,2,2,5)
  if (!small) for (let i = 0; i < 3; i++) m.post(gold,3+i*1.7,20,2.3,1.1,2,1,5)
}

// Joined crowns with a deep skirt, a side facing the sky and a lime cap.
function almond(m: Cut, i: number, broad: boolean) {
  const canopy = ['#2da755','#67bf3f','#36b877','#a5d733','#3dc346'][i%5]!
  const top = ['#77cf3b','#aae049','#76d974','#d8ed54','#86db43'][i%5]!
  const w = broad ? 21 : 17
  m.panel('#765032',0,9,0,3.3,18)
  m.lathe((_,j) => j===0 ? '#147550' : j===1 ? canopy : top,
    [[11,w*.52,9],[14,w,15],[broad?19:25,w*.8,12,-2],[broad?21:30,w*.36,6,-5]],6)
}
function stone(m: Cut, warm: boolean, i: number) {
  const ledge = warm ? ['#b6754c','#e49552','#ffe09c'] : ['#637e94','#91a6b7','#ecf1dd']
  m.lathe((s,j)=>ledge[j===0 ? 0 : j===1 ? 1 : 2]!,
    [[0,18,16],[7,17,16],[18+i,13,12,-4],[21+i,9,9,-5]],6)
}
function leaf(m: Cut, c: string, h: number, w: number) {
  for (let j=0;j<7;j++){
    const [s,t]=arc(j,7)
    const y = j%2 ? h : h*.48
    const mid:V=[s*w*.45,y*.78,t*w*.45]
    const tip:V=[s*w,y,t*w]
    for (const k of [-1,1]) {
      const edge:V=[mid[0]+k*t*w*.22,y*.6,mid[2]-k*s*w*.22]
      m.tri(k>0 ? c : green,[0,0,0],edge,tip)
    }
  }
}
export function patch(m: Cut, terrain: Terrain, i: number, far: boolean) {
  switch (terrain) {
    case 'grass': almond(m,i,true); break
    case 'forest': almond(m,i,false); break
    case 'beach': palm(m,far); break
    case 'high': stone(m,false,i%8); break
    case 'scrub':
      m.at([0,0,0],0,()=>stone(m,true,1),.39)
      m.at([5,0,4],0,()=>leaf(m,lime,9,8))
      break
  }
}

// A continuous 24 m survey. Same displaced corners on both sides of a
// boundary. Leave the outside edge true for the sand and reef mesh.
export function turf(m: Cut, terrain: Terrain, index: number, far: boolean, clear: readonly Reserve[]) {
  const [base, low, high, light, dark]=soil[terrain]
  const {x:ox,z:oz}=zoneCentre(index%8,Math.floor(index/8))
  const point=(i:number,j:number):V=>{
    const x=i*24-180,z=j*24-120,u=ox+x,v=oz+z
    return [x+(u===0||u===2880?0:5*Math.sin(v*.06+u*.04)),0,
      z+(v===0||v===1440?0:5*Math.sin(u*.047-v*.04))]
  }
  for(let j=0;j<10;j++) for(let i=0;i<15;i++){
    const x=ox+i*24,z=oz+j*24
    const tone=(x:number,z:number)=>{
      const f=Math.cos(x*.027+z*.034)+.82*Math.sin(x*.051-z*.015)+.3*Math.sin((x+z)*.135)
      return f>.76?high:f<-.8?low:base
    }
    m.wash(tone(x,z+24),tone(x,z),point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j))
  }
  const r=random((index+223)*3717)
  const casts: [number,number,number,number][]=[]
  const open=(x:number,z:number,d:number)=> !clear.some(([a,b,w,h])=>Math.abs(x-a)<w/2+d&&Math.abs(z-b)<h/2+d)
  // Patches of coloured blades, dry gullies, and scallops of windblown sand.
  for(let i=0;i<108;i++){
    const x=(r()-.5)*316,z=(r()-.5)*204,k=4+14*r(),t=r()
    if(!open(x,z,1)) continue
    const c=t<.25?dark:t<.45?light:high
    if(i%3===0) m.disc(t<.5?low:high,x,.005,z,k,k*.57,7,.18)
    if (terrain==='beach'){
      if(i%3) m.tri(c,[x-k,.012,z],[x+k,.012,z-1],[x+k*.5,.012,z+2])
    } else {
      for (let j=-1;j<2;j++) m.tri(c,[x+j*2,.015,z],[x+2+j*2,.015,z+1],[x+4*j+.7,.2+k*.22,z-1.8])
      if (terrain==='grass'&&i%5===0) m.disc(i%2?paper:gold,x,3,z,1.55,1.55,5)
    }
  }
  // Stratify the mature trees, then grow clumps from the same roots.
  const count={forest:54,grass:5,scrub:17,beach:5,high:7}[terrain]
  for(let i=0;i<count;i++){
    const x=terrain==='forest'?((i%9+r()*.82)*37-164):(r()-.5)*294
    const z=terrain==='forest'?((Math.floor(i/9)+r()*.8)*34-99):(r()-.5)*166
    const size=(.72+r()*.58)*(terrain==='high'?1.39:1)
    for(let j=0;j<(terrain==='forest'?1:i%2?2:3);j++){
      const u=x+[0,20,-19][j]!, v=z+[0,9,-8][j]!
      const s=size*(j===0?1:.58)
      const a=r()*tau
      if(!open(u,v,14*s)||Math.abs(u)+22*s>178||Math.abs(v)+22*s>118) continue
      m.at([u,0,v],a,()=>patch(m,terrain,i+j,far),s)
      casts.push([u,v,(terrain==='scrub'?4:15)*s,(terrain==='scrub'?7:14)*s])
    }
  }
  if(!far) for(let i=0;i<120;i++){
    const x=(r()-.5)*344,z=(r()-.5)*222
    if(!open(x,z,5)) continue
    if(terrain==='beach'||terrain==='high'){
      m.at([x,0,z],i,()=>stone(m,terrain==='beach',0),.05+.12*r())
    } else {
      m.at([x,0,z],i,()=>leaf(m,terrain==='scrub'?'#dfde54':lime,3,4))
      if(i%3===0) m.post(i%2?'#ff7643':gold,x,3,z,1,2,1.7,5)
    }
  }
  m.shadowShape(p=>{for(const [x,z,y,w] of casts) p.disc(ink,x,y,z,w,w*.84,6)})
}

// All four walks run clockwise. Fan out at the corners across a quarter
// turn. The landward edge runs exactly under the outside survey line.
export function coastline(m: Cut) {
  const sandbar = '#ffdc90', water='#20b9cc'
  // Recess the ocean field. At whole island scale the depth error on
  // clipped, kilometre-wide triangles can exceed the deck of a jetty.
  flat(m,water,0,-8,0,7200,7200)
  const r=random(826)
  for(let i=0;i<1900;i++){
    const x=(r()-.5)*5800,z=(r()-.5)*5500
    if(Math.abs(x)<1470&&Math.abs(z)<750) continue
    m.at([x,-4,z],Math.PI/4,()=>{
      m.disc(i%4?'#38c4d0':'#80e4df',0,0,0,6+r()*27,2.3,6)
      if(i%5===0) m.disc('#a4efea',-12,0,6,9,1.6,5)
    })
  }
  const rim: V[][]=[]
  for(let side=0;side<4;side++){
    const n=side%2?90:180, angle=side*Math.PI/2
    for(let i=0;i<n+14;i++){
      const a=angle+Math.max(0,i-n)*Math.PI/28
      const k=Math.min(i/n,1)
      const x=side===0?2880*k-1440:side===1?1440:side===2?1440-2880*k:-1440
      const z=side===1?1440*k-720:side===2?720:side===3?720-1440*k:-720
      const t=tau*rim.length/596
      const w=43+16*Math.sin(17*t)+10*Math.cos(29*t)+4*Math.sin(83*t)
      const d=125+32*Math.cos(23*t)+13*Math.sin(43*t)
      rim.push([-1, w*.22,w*.81,w,w+6,w+15,d,d+36,d+43,d+115].map(b=>[x+b*Math.sin(a),.024,z-b*Math.cos(a)]))
    }
  }
  const colors=['#efd086',sand,sandbar,paper,'#a2f4de','#4de5cd','#27d8d0','#47e3db','#26cbd0',water]
  for(let i=0;i<rim.length;i++){
    const a=rim[i]!,b=rim[(i+1)%rim.length]!
    for(let j=0;j<colors.length-1;j++){
      const foam=j===7 && Math.sin(i*.39)>.6
      const c=foam?'#b0f8e9':colors[j]!
      m.wash(c,[0,2,3,7].includes(j)?c:colors[j+1]!,a[j]!,b[j]!,b[j+1]!,a[j+1]!)
    }
    if(i%19<3 && i%2===0){
      const [x,,z]=a[4]!
      m.at([x,.025,z],i,()=>stone(m,true,2),.25+r()*.55)
    }
  }
}
