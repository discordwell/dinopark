import { Cut, cream, gold, ink, paper, PI, red, tile } from '../ink.ts'

export function remains(m: Cut) {
  m.disc('#4c1022',0,.036,0,2.18,1.25,13,.32)
  m.lathe((i,j) => j ? i%3 ? '#ab3034' : '#631929' : '#381221',
    [[.04,1.52,.78],[.53,1.48,.71],[.78,1.08,.46]],8)
  // Torn flank, standing half-ribs and one trailing leg.
  m.beam('#782531',[-1.2,.34,.09],[-2,.27,.65],.39)
  m.beam(cream,[-2,.24,.65],[-2.61,.13,.28],.17)
  m.post(paper,-2.63,.17,.28,.21,.25,.17,5)
  m.surface = tile.tooth
  for(let i=-2;i<=2;i++) {
    const x=i*.39, h=1.48-.068*i*i
    m.beam(cream,[x,.38,.47],[x+.08,h-.22,.53],.116)
    m.beam(paper,[x+.08,h-.22,.53],[x+.16,h,.22],.109)
    m.beam(cream,[x+.16,h,.22],[x+.14,h-.14,-.17],.09)
  }
  m.surface = tile.enamel
}

export function nest(m: Cut) {
  m.disc('#211420',0,.018,0,2.48,2.02,11,.21)
  for(let i=0;i<13;i++) {
    m.at([0,0,0],i*PI*2/13,()=>{
      const y=.3+.13*Math.sin(5*i)
      m.beam('#593128',[-1,.17,1.64],[.91,y,1.51],.46)
      m.beam(i%3 ? '#9a612d' : cream,[-.9,y+.19,1.64],[.74,y+.33,1.53],.134)
      m.tri(i%2 ? '#37512f' : '#915824',[-.63,y+.22,1.4],[.81,y,1.8],[.34,y+.62,2.3])
    })
  }
  for(const [x,z] of [[-.45,.37],[.33,.04],[0,-.6]] as const)
    m.lathe('#f9d596',[[.053,.23,.26,x,z],[.49,.38,.36,x,z],[.95,.18,.18,x+.07,z]],6)
}

// Matching, pull-out saffron power units at the job and in the gear.
export function part(m: Cut) {
  m.box(ink,0,0,0,.89,.62,.46)
  m.box(gold,0,.03,.04,.79,.58,.47)
  for(const s of [-1,1]) {
    m.box(ink,.251*s,0,.04,.084,.66,.51)
    m.box(cream,.315*s,0,.29,.035,.53,.018)
    m.box(red,.21*s,.36,0,.11,.12,.14)
  }
  m.box(ink,0,.43,0,.51,.07,.11)
}
