import { ShapeUtils, Vector2 } from 'three'
import { Cut, blue, cream, gold, ink, loft, paper, PI, red, sea, tile, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { strip as paving } from '../island/arrival.ts'
import { wayOutInk, wayOutPicture } from '../wayout.ts'
import { bolt, cut, landmark, SetPiece } from './stock.ts'
import { part, remains, nest } from './wreck.ts'

export type PlaneState = 'whole' | 'wrecked' | 'overrun'
const outline = [[1,3],[4,3],[6,7],[11,7],[8,0],[11,0],[16,7],[21,7],[24,9],
  [21,11],[16,11],[11,18],[8,18],[11,11],[6,11],[4,15],[1,15],[3,9]]
const icon = 'M'+outline.join('L')+'Z'
export const planePicture = (k:number, filled:number, fresh:number|null=null) =>
  wayOutPicture(k, filled, fresh, icon)
export const planeInk = (c:CanvasRenderingContext2D,x:number,y:number,width=24) =>
  wayOutInk(c,x,y,width,icon)

function destination(k:number, done:number) {
  const m=cut(), w=28+k*14
  m.surface=tile.wayOut
  const code='#'+(k*65536+done*256).toString(16).padStart(6,'0')
  m.quad(code,[-w/2,0,0],[w/2,0,0],[w/2,22,0],[-w/2,22,0],[0,0,1024,1024])
  m.panel('#081d25',14-w/2,11,1,25,19)
  const points=outline.map(([x,y])=>new Vector2(x,y))
  const p=(i:number): V=>[points[i]!.x+2-w/2,20-points[i]!.y,2]
  for (const t of ShapeUtils.triangulateShape(points,[]))
    m.tri('#b8fff2',p(t[0]!),p(t[1]!),p(t[2]!))
  return landmark(m)
}

export function strip(large:boolean) {
  const set=new SetPiece(), m=cut(), lights=cut()
  paving(m,large)
  set.root.add(m.finish())
  const edge=large?21:14.5
  lights.surface=tile.navigation
  // Inset cold studs continue the line after the near runway falls away.
  for(let x=large?-160:-120;x<=(large?160:120);x+=10) for(const s of [-1,1]) {
    lights.box('#82dfed',x,.38,s*edge,.41,.43,.51)
    if(x%20===0) set.lights.push([x,.64,s*edge,2,undefined,'runway'])
  }
  set.root.add(landmark(lights))
  return set.finish()
}

// Sections retain the plan's swept tail, high wing and gold stripe.
// Split the port skin for two real openings. The forward floor stays
// level even after the nose wheel folds.
function airframe(m:Cut, down:boolean, jet:boolean) {
  m.surface=tile.aircraft
  const y=(z:number)=>4.22-(down?.173:0)*z
  const body=(z:number,h:number,x:number):V=>[x,y(z)+h,z]
  const profile=[[0,2.53],[1.6,2.16],[2.55,1.25],[2.55,.14],[2.55,-.69],[2.06,-1.71],[1.12,-2.32]]
  const panel=(a:number,b:number,s:number,h:number,x:number,k:number,r:number,c:string)=>
    m.quad(c,body(a,h,x*s),body(b,h,x*s),body(b,k,r*s),body(a,k,r*s))
  for(const s of [-1,1]) {
    for(const [a,b] of [[-7,-5.5],[-5.5,-1.5],[-1.5,4.1],[4.1,6.7],[6.7,8.5]] as const) {
      const open=s<0&&(a===4.1 || (down&&a===-5.5))
      for(let i=1;i<profile.length;i++){
        if(open&&i>=3&&i<=5) continue
        const [x,h]=profile[i-1]!, [r,k]=profile[i]!
        panel(a,b,s,h!,x!,k!,r!,i===4?gold:i===6?blue:paper)
      }
    }
    for(let i=0;i<8;i++){
      const z=-6.38+1.94*i
      if(s<0&&(i===6 || (down && (i===1||i===2)))) continue
      panel(z-.55,z+.55,s,1.11,2.57,.28,2.57,'#193440')
      m.surface=tile.lens
      panel(z-.431,z+.431,s,.98,2.58,.4,2.58,down?'#325759':'#ffcb79')
      m.surface=tile.aircraft
    }
  }
  m.quad(sea,body(-7,-2.32,-1.12),body(8.5,-2.32,-1.12),body(8.5,-2.32,1.12),body(-7,-2.32,1.12))
  loft(m,[[-16,y(-16)+1.9,.41,.51],[-11,y(-11)+.59,1.55,1.6],[-7,y(-7),2.85,2.58]],
    (j,i)=>j===0?red:i===3||i===8?gold:paper,12)
  loft(m,[[8.5,y(8.5),2.83,2.54],[11.8,y(11.8),2.32,2.11],[13.7,y(13.7),1.44,1.29],[14.4,y(14.4),.69,.67]],
    (j,i)=>i===3||i===8?gold:i===5||i===6?blue:paper,12)
  // Windshield, divider, radome.
  loft(m,[[9.3,y(9.3)+1.11,2.39,1.41],[12.4,y(12.4)+1.16,2.02,1.01],
    [13.21,y(13.21)+1.02,1.53,.51]],'#082734',10)
  m.beam(cream,body(12.5,2,0),body(13.39,.55,0),.14)
  loft(m,[[14.34,y(14.34),.74,.69],[14.84,y(14.84),.41,.4]],ink)
  m.quad(red,body(-16,2,0),body(-16.75,7,0),body(-13.9,7,0),body(-8,1,0))
  m.quad(gold,body(-16.5,5,.018),body(-16.63,6,.018),body(-12.9,6,.018),body(-11.9,5,.018))
  for(const s of [-1,1]){
    const tip=s*16.5
    m.quad(paper,body(4.4,1.79,0),body(.48,1.94,tip),body(-3,1.94,tip),body(-2,1.79,0))
    m.beam(paper,body(4.39,1.74,0),body(.48,1.88,tip),.32,.54)
    m.quad(red,body(1.1,1.78,13.7*s),body(.45,2.47,tip),body(-3,2.47,tip),body(-2.76,1.78,13.7*s))
    m.quad(paper,body(-9.8,1.55,0),body(-12,1.65,s*6.7),body(-14.7,1.65,s*6.7),body(-14,1.55,0))
    const x=s*6.72
    loft(m,[[-3.2,y(-3.2),.6,.6,x],[.7,y(.7),1.39,1.39,x],[2.5,y(2.5),1.29,1.29,x],
      [2.71,y(2.71),1.06,1.06,x]],j=>j===2?ink:red,12)
    m.surface=tile.navigation
    m.box(s<0?'#ff4028':'#70ffaf',tip,6.45,.33,.5,.31,.5)
    m.surface=tile.aircraft
    m.at(body(3,0,x),0,()=>{
      if(!jet)for(let i=0;i<3;i++){
        m.at([0,0,0],0,()=>{
          m.box('#172433',0,1.02,0,.31,1.94,.1)
          m.box(cream,0,1.89,.01,.34,.25,.12)
        },1,i*PI*2/3+s*.83)
      }
      loft(m,[[-.46,0,.36,.36],[.29,0,.16,.16]],gold)
    })
  }
}

function door(m:Cut, down:boolean, ready:boolean) {
  const sill=down?1.81:2.86, z=5.4
  m.at([-2.58,0,z],-PI/2,()=>{
    m.surface=tile.aircraft
    m.box('#163542',0,sill+1.22,-3,3.43,4,.14)
    m.box(ink,0,sill-.09,-1.34,2.7,.18,3.12)
    for(const s of [-1,1]) {
      m.box(sea,1.31*s,sill+1,-1.27,.16,3.4,3)
      m.box(gold,1.31*s,sill+1.24,.09,.169,2.69,.18)
      m.box(ink,.94*s,sill+.34,-1.81,.56,.6,1.65)
    }
    m.surface=tile.lens
    m.box('#ffc35e',0,sill+2.49,.13,2.57,.11,.24)
    m.panel(ready?'#ffcd74':'#855123',0,sill+1.31,-2.88,2.33,2.33)
    m.panel(ink,0,sill+1.61,-2.87,1.53,.52)
    m.surface=tile.enamel
    const steps=down?9:14
    for(let i=0;i<steps;i++){
      const h=sill*(steps-i)/steps
      m.box(sea,0,h-.119,.4+.34*i,2.28,.23,.36)
      m.surface=tile.lens
      m.panel('#caab68',0,h-.032,.592+.34*i,2.26,.064)
      m.surface=tile.enamel
    }
    for(const s of [-1,1]) {
      m.beam(cream,[s*1.08,sill+.92,.4],[s*1.08,1.07,.4+.34*(steps-1)],.09)
      for(const i of [0,steps-1])m.box(ink,s*1.08,sill*(steps-i)/steps+.42,.4+.34*i,.098,.91,.098)
    }
    if(!ready) {
      m.surface=tile.lens
      m.box('#f13818',0,sill+1,.43,2.3,.23,.13)
      bolt(m,false,[0,sill+1,.52],.53)
    }
  })
  if(!down)return
  m.surface=tile.aircraft
  m.box(ink,-.26,4.7,-3.5,.41,3.74,4.22)
  m.box(sea,-1.49,3.1,-3.5,2.65,.24,4.06)
  for(const s of [-1,1]) {
    m.box(sea,-1.31,4.69,-3.5+s*2,2.56,3.39,.2)
    m.beam(gold,[-2.5,6,-3.5+1.8*s],[-4.57,6.91,-3.5+1.8*s],.12)
  }
  m.beam(paper,[-2.52,6.08,-3.5],[-4.97,6.98,-3.5],.22,4)
  m.beam(blue,[-2.44,3,-3.5],[-3.73,1.44,-3.5],.23,4)
  for(const z of [-4.7,-3.8])m.box(gold,-2.55,3.96,z,.049,1.69,.16)
  m.box('#c98341',-1.93,3.96,-4.24,1.21,1.61,1.4)
}

export function planeSockets(k:number):V[] {
  if(!Number.isInteger(k)||k<2||k>6)throw RangeError('Expected 2–6 sockets')
  return [[-2.45,1.22,1.44],[2.45,1.22,1.44],[-2.98,1.22,12.54],
    [2.98,1.22,12.54],[-6.72,1.22,1.05],[6.72,1.22,1.05]].slice(0,k) as V[]
}
export function plane(state:PlaneState,k:number,filled:number,jet:boolean) {
  const set=new SetPiece(), shell=cut(), m=cut()
  const down=state!=='whole', positions=planeSockets(k)
  const done=down ? filled : k
  if(!Number.isInteger(done)||done<0||done>k)throw RangeError('Invalid pull count')
  airframe(shell,down,jet)
  
  const board=destination(k,done)
  board.position.set(0,down?14.6:11.8,0)
  set.root.add(board)
  door(m,down,done===k)
  set.lights.push([-3.37,down?3.51:4.6,5.4,5,undefined,'sodium'])
  m.surface=tile.enamel
  for(const x of [-2.45,2.45]) {
    m.at([x,.61,0],0,()=>m.post('#172232',0,0,0,.61,.52,.61,10),1,PI/2)
  }
  m.beam(cream,[0,.51,down?10.13:11.5],[0,3,11.5],.27)
  m.at([0,.48,down?10.13:11.5],0,()=>m.post(ink,0,0,0,.48,.43,.48,10),1,PI/2)
  positions.forEach(([x,y,z],i)=>{
    const on=i<done
    shell.surface=tile.aircraft
    shell.box(sea,x,y,z-.75,1.48,1.26,.41)
    shell.surface=tile.socket
    const u=.361, f=z+(on?.08:-.28)
    shell.quad(on?'#0001ff':'#0000ff',[x-u,y-u,f],[x+u,y-u,f],[x+u,y+u,f],[x-u,y+u,f],[0,0,1024,1024])
    m.at([x,y,z],0,()=>{
      m.box(sea,0,0,-.69,1.46,1.23,.63)
      m.beam(cream,[0,.42,-.81],[i===2||i===3?-Math.sign(x)*1.56:0,2,-1.37],.21)
      m.box('#051319',0,0,-.38,1.33,1.04,.13)
      for(const s of [-1,1]){
        m.box(cream,s*.61,0,-.21,.104,1.1,.43)
        m.box(ink,0,s*.477,-.21,1.15,.14,.41)
        if(!on)m.box(gold,.41*s,0,-.29,.13,.29,.17)
      }
      if(on)m.at([0,0,-.24],0,()=>part(m))
    })
    set.lights.push([x,y+.51,z+.76,on?2.5:-2])
  })
  if(down){
    set.lights.push([-4,3.68,-3.51,5,undefined,'sodium'])
    for(const s of [-1,1]){
      m.beam(ink,[.34*s,.02,9],[s,.026,19],.17,.04)
      for(let j=0;j<7;j++)m.tri('#231824',[1*s,.036,14+j],[1.51*s,.035,14+j],[s*.9,.035,16+j])
    }
    m.beam(ink,[-2.66,5,-2.2],[-4.4,.36,-2.4],.093)
  }
  if(state==='overrun'){
    for(const s of [-1,1]){
      m.at([s*9,.04,s*3+13],s,()=>nest(m))
      m.at([s*6.3,.03,s*2+16],s*.48,()=>remains(m))
      set.lights.push([s*7,2.25,15+s*2,8])
    }
  }
  for(const x of [-8,8]) {
    set.lights.push([x,4,5,7])
    flat(m,ink,x,.019,4,3,.12)
  }
  shell.surface=tile.aircraft
  for (const s of [-1,1]) {
    shell.beam(cream,[2.44*s,.6,0],[1.84*s,3.88,0],.24)
    if (down) shell.beam(ink,[s*2.98,1,11.49],[s*1.3,2.1,10.4],.44)
  }
  set.root.add(landmark(shell),m.finish())
  return set.finish()
}
