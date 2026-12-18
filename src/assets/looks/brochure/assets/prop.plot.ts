import { Cut, PI, blue, define, flat, gold, ink, instance, paper, red, sea, tile } from '../kit.ts'
import { planPrint } from '../sign-spacing.ts'
import { round } from '../signs.ts'

// The next site on the survey. A little painted view of the snow line
// beyond the bay, and the long curve of a tusk against the dark coat.
function poster(m: Cut) {
  m.panel(ink, 0, 4.4, .13, 9.56, 5.76)
  m.panel(gold, 0, 4.45, .15, 9.31, 5.43)
  m.panel(blue, 0, 4.45, .17, 8.96, 5.08)
  round(m,gold,3,5.82,.18,.81)
  for(const x of [-2.63,1.27]) {
    m.tri(sea,[x-1.8,3.4,.19],[x,6.55,.19],[x+2,3.4,.19])
    m.tri(paper,[x-.71,5.32,.2],[x,6.55,.2],[x+.8,5.29,.2])
  }
  m.quad(paper,[-4.48,1.93,.21],[4.48,1.93,.21],[4.48,3.67,.21],[-4.48,3.16,.21])
  const hide='#71372c'
  round(m,hide,-.98,4.21,.22,2.15,1.34)
  for(const x of [-2.47,-1.69,.03,.82])m.panel(hide,x,3.18,.23,.61,1.62)
  round(m,hide,1.25,4.62,.25,1.31,1.35)
  round(m,'#a85532',.41,4.47,.27,.83,1.02)
  m.quad(hide,[1.71,4.67,.27],[2.56,4.67,.27],[2.86,2.81,.27],[2.38,2.68,.27])
  m.quad(hide,[2.37,2.71,.27],[2.8,3.04,.27],[3.41,2.85,.27],[3.12,2.42,.27])
  m.tri(hide,[3.12,2.42,.27],[3.22,2.87,.27],[3.89,3.34,.27])
  for(const x of [-2.74,-1.99,-1.28,-.55,.14])m.tri(hide,[x,3.95,.23],[x+.69,3.52,.23],[x+.18,2.77,.23])
  round(m,ink,1.71,4.87,.29,.19)
  round(m,paper,1.76,4.93,.31,.073)
  m.quad(paper,[1.38,4.14,.32],[1.8,4.42,.32],[2.81,3.94,.32],[2.71,3.54,.32])
  m.tri(paper,[2.65,3.55,.32],[2.73,3.95,.32],[3.61,3.96,.32])
  m.tri(paper,[3.08,3.77,.32],[3.9,4.89,.32],[3.61,3.96,.32])
}

export default define('prop.plot',(press,variant)=>{
  const cells=variant===4||variant===5?variant:3
  const edge=12*cells-.61
  const m=new Cut(press)
  const k=press.night?1:1.65
  const wood='#a3643c'
  // Peg to peg. Bow the line slightly and keep the corners off the
  // neighbouring tile. The front has a break the width of the walk.
  for(let i=0;i<4;i++)m.at([0,0,0],i*PI/2,()=>{
    const peg=(x:number)=>{
      m.box(wood,x,.87*k,edge,.58*k,1.74*k,.58*k)
      m.box(paper,x,1.49*k,edge,.59*k,.28*k,.59*k)
      m.box(red,x,1.71*k,edge,.61*k,.22*k,.61*k)
      flat(m,'#c18c52',x,.088,edge,1.2,1.2)
    }
    const tie=(a:number,b:number)=>{
      const mid=(a+b)/2
      for(const x of [a,b]){
        m.beam(ink,[x,1.17*k,edge],[mid,.84*k,edge],.33*k)
        m.beam(gold,[x,1.29*k,edge],[mid,.96*k,edge],.28*k)
      }
      if(b-a>10)m.tri(red,[mid-.96*k,.92*k,edge],[mid+.96*k,.92*k,edge],[mid,.12,edge+.13])
    }
    for(let j=0;j<cells;j++){
      const a=edge*(2*j/cells-1),b=edge*(2*(j+1)/cells-1)
      if(i===0 && Math.abs(a)<4)continue
      peg(a)
      if(i!==0 || a>=4 || b<=-4)tie(a,b)
      else{
        peg(-4.5);peg(4.5)
        tie(a,-4.5)
        tie(4.5,cells===4?-a:b)
      }
    }
  })
  const root=m.finish(false)
  const board=new Cut(press)
  board.surface=press.night?tile.leaflet:tile.lit
  for(const x of [-3.7,3.7]) board.box(ink,x,2.5,0,.43,5,.23)
  const supports=board.vertexCount
  poster(board)
  if(press.night)board.at([0,0,0],PI,()=>poster(board))
  const face=board.finish(false)
  face.position.set(-11,0,edge-.94)
  if(!press.night)planPrint(face,4.8,supports)
  root.add(face)
  return instance(root)
})
