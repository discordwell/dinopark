import { define } from '../definition.ts'
import { Cut, instance, mint, paper, random, tile } from '../ink.ts'
import { contour, fill } from '../world-stock.ts'

// Low bits match ground.path (N=1, E=2, S=4, W=8). Higher bits vary the current.
export default define('ground.water', (press,variant) => {
  const m = new Cut(press), r = random(7184 + (variant >>> 4))
  const night = m.night
  contour(m,variant&15,(section,side)=>{
    const edge = section(0,0), foam = section(.7,0), shallows = section(1.02,0), deep = section(2.52,0)
    fill(m,deep,night?'#09161d':'#0dabbd')
    for(let j=1;j<edge.length;j++){
      m.quad(night?'#806e54':(side+j)%3?'#ffdd87':'#ecc170',edge[j-1]!,edge[j]!,foam[j]!,foam[j-1]!)
      m.quad(night?'#93a5a0':'#fff6c4',foam[j-1]!,foam[j]!,shallows[j]!,shallows[j-1]!)
      m.quad(night?'#243639':'#40d4ce',shallows[j-1]!,shallows[j]!,deep[j]!,deep[j-1]!)
    }
    if (!night && edge.length>3) {
      const [x,,z] = foam[1]!
      for (const a of [0,1]) {
        const u=x+a*1.03,v=z+a*.68,s=a?.48:.83
        m.disc('#6b935b',u+.09,.002,v-.12,s,s*.75,6)
        m.disc('#d99b57',u,.004,v,s,s*.76,6)
        m.disc('#ffecaa',u-.09,.007,v+.1,s*.84,s*.52,6)
      }
    }
  })
  // The press already reflects each scene lamp in wet paving. Only the thin
  // windward faces take that ink here, leaving black gaps between reflections.
  if(night) m.surface = tile.walk
  for(let j=0;j<(night?76:10);j++){
    const x=(r()-.5)*(night?13:11), z=(r()-.5)*(night?16:11)
    const w=.27+r()*(night?2.26:1.56), d=.06+r()*.17
    const col=j%3?mint:paper
    m.quad(col,[x-w,.009,z],[x+w*.75,.009,z+d],[x+w,.009,z],[x-w*.43,.009,z-d])
  }
  return instance(m.finish(false))
})
