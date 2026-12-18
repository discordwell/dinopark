import { Cut, arc, gold, green, ink, instance, mint, paper, red, sea, tile, PI, type V } from './ink.ts'
import { mapFace, stamp } from './effects.ts'

// The striped kerb is cut out in the middle. Leave the paving, foot
// shadows and prints under the animal. All the wedges share one plane.
export function cordon(m: Cut, caught: boolean) {
  const body = caught ? green : red
  const point = (i: number, r: number): V => {
    const [x,z] = arc(i,48)
    return [x*r,0,z*r]
  }
  m.surface = tile.lit
  for (let i=0;i<48;i++) {
    const sector = (inner:number, outer:number, colour:string) =>
      m.quad(colour,point(i,inner),point(i,outer),point(i+1,outer),point(i+1,inner))
    sector(2.24,2.34,paper)
    // A two-tone pole stripe, sheared in the direction of the chase.
    m.quad(i%6===0 ? paper : body,point(i+.58,2.34),point(i,2.68),point(i+1,2.68),point(i+1+.58,2.34))
    sector(2.68,2.77,ink)
    if (i%6===2) {
      m.tri(body,point(i-1,3),point(i+1,2.81),point(i+3,3))
      m.tri(ink,point(i-1,3),point(i+1,2.81),point(i-1,2.92))
    }
  }
  return instance(m.finish(false))
}

// Heel, three toes, skids, and a knocked-over enamel warning board.
// Local +Z leads away from the numbered opening.
export function exitTrail(m: Cut) {
  for (let i=0;i<4;i++) {
    m.at([i%2 ? .46 : -.41,.012,-2.24+i*1.35],i%2 ? .19 : -.13,()=>{
      for (const x of [-1,0,1]) {
        m.tri('#8c422c',[x*.16-.17,0,-.08],[x*.16+.17,0,-.08],[x*.42,0,x===0?.69:.42])
        m.tri('#d2874b',[x*.16-.11,0,-.1],[x*.16+.04,0,-.1],[x*.11,0,-.51])
      }
      m.disc('#8c422c',0,.007,-.08,.32,.21,7)
    })
  }
  m.at([-1.64,0,.31],-.61,()=>{
    m.box(ink,0,.064,0,.117,.128,2.72)
    m.box(sea,0,.25,-1.29,1.11,.5,.22)
    m.box(gold,0,.25,-1.15,.87,.24,.07)
    m.at([0,.26,1.02],0,()=>{
      m.box(ink,0,0,0,1.39,1.38,.16)
      m.panel(paper,0,0,.086,1.23,1.23)
      m.panel(red,0,0,.105,1.09,1.09)
      m.panel(paper,0,.14,.13,.24,.57)
      m.panel(paper,0,-.33,.13,.24,.21)
    },1,0,-1.4)
  })
  return instance(m.finish(false))
}

// The badge rises separately, beside the event. Keep its centre off
// the animal. The original shield remains variant zero.
export function outcome(m: Cut, variant: number) {
  const circle = Array.from({length:24},(_,i)=>arc(i,24))
  const colour = variant===1 ? green : variant===2 ? red : ink
  m.surface=tile.lit
  stamp(m,circle,ink,1.5,0)
  stamp(m,circle,paper,1.39,.035)
  stamp(m,circle,colour,1.21,.07)
  if (variant===1) {
    m.at([-.084,-.036,.1],0,()=>{
      m.panel(paper,-.42,-.27,0,.46,.81)
      m.panel(paper,.19,-.45,0,1.56,.46)
    },1,PI/4)
  } else {
    m.at([0,0,.1],0,()=>{
      m.panel(paper,0,0,0,1.89,.56)
      m.panel(paper,0,0,0,.56,1.89)
    },1,variant===2 ? 0 : PI/4)
  }
  return instance(mapFace(m,3,28))
}

// A rack of folding hoops. The straps leave the head and tail clear.
export function carry(m: Cut) {
  for (const s of [-1,1]) {
    m.box(ink,s*1.11,.056,0,.18,.112,5.64)
    m.box(gold,s*1.11,.146,0,.16,.07,5.58)
    for (const z of [-1.89,1.89]) m.box(sea,s*1.11,.31,z,.18,.52,.24)
  }
  for (const z of [-1.89,1.89]) {
    m.box(sea,0,.56,z,2.42,.118,.22)
    m.box(paper,0,.627,z,2.29,.035,.158)
  }
  m.box(mint,0,.109,0,2.19,.089,5.4)
  return instance(m.finish(false))
}

// A travelling pair of chevrons. Gold inside the seat's purple edge.
export function relayArrow(m: Cut) {
  m.surface=tile.lit
  for (const z of [-.58,.58]) for (const s of [-1,1]) {
    m.quad('#6731ad',[0,0,z+.82],[s*1.46,0,z-.1],[s*1.46,0,z-.8],[0,0,z+.12])
    m.quad(gold,[0,.018,z+.55],[s*1.26,.018,z-.22],[s*1.26,.018,z-.51],[0,.018,z+.26])
  }
  return instance(m.finish(false))
}
