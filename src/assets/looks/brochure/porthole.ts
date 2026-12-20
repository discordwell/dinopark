import { Cut, PI, random, tile, type V } from './ink.ts'

// Two faces of a recessed port. Draw from the ladder in units of glass
// radii. The steel rebate covers the overscan, including the drops.
export function porthole(m: Cut, watch: number) {
  const rand = random(486)
  const black = '#08151b', soot = '#19282d', bone = '#c4cbb0'
  let z = .095
  function shape(col: string, ...pairs: [number, number][]) {
    z -= .001
    const p = pairs.map(([x,y]): V => [x,y,z])
    for (let i = 2; i < p.length; i++) m.tri(col, p[0]!, p[i-1]!, p[i]!)
  }
  function oval(col: string, x: number, y: number, rx: number, ry: number, count = 12) {
    z -= .002
    m.at([x,y,z],0,() => m.disc(col,0,0,0,rx,ry,count),1,0,PI/2)
  }
  m.surface = tile.interlock
  m.panel('#476969',0,0,.1,2.04,2.04)
  shape('#71897e',[-1,-1],[1,-1],[1,.1],[-1,.34])
  for (let i = 0; i < 35; i++) {
    const x = rand()*2-1, y = -.46-rand()*.54, w = .04+.09*rand()
    shape(['#38554d','#567461','#263e34','#96a971'][i%4]!,
      [x-w,y],[x+w,y],[x+.48*rand()-.24,y+.44+rand()*.56])
  }
  if (watch) {
    const sail = watch === 3, giant = watch === 4
    const skin = sail ? '#977441' : '#377689', dark = sail ? '#53482d' : '#1c4256'
    if (giant) {
      m.panel('#665b40',0,0,z-=.002,2.04,2.04)
      shape('#383a2a',[-1,.4],[.3,.8],[1,.58],[.7,-.49],[-.8,-.65])
      shape('#998764',[-1,.58],[-.3,1.12],[1,.81],[.32,.62],[-.12,.65])
      shape('#b4ab79',[-1,-.52],[-.12,-.67],[1,-.4],[.5,-.85],[-.44,-.9])
      for (let i=0;i<8;i++) oval('#52503b',-.7+i*.19,-.83+rand()*.2,.085,.048,6)
    } else {
      if (sail) {
        for (const [x,y] of [[-.47,.97],[-.02,.82]] as const) {
          shape('#d4a65a',[x-.28,.23],[x-.22,y-.18],[x,y],[x+.28,y-.08],[x+.52,.22])
          shape('#604b32',[x,.24],[x-.15,y-.13],[x+.12,y-.15],[x+.41,.19])
        }
      } else for (const y of [.68,.51,.33])
        shape('#619996',[-1.1,y+.16],[-.28,y-.19],[-.47,y-.33])
      shape(dark,[-1,-.7],[-1,.23],[-.46,.58],[.03,.5],[.42,.19],[.3,-.38],[-.72,-.84])
      shape(bone,[-.76,-.41],[-.25,-.19],[.82,-.26],[.63,-.48],[-.14,-.54],[-.56,-.83])
      shape(black,[-.57,-.18],[.76,.04],[.87,-.23],[.61,-.39],[-.08,-.38])
      for (let i=0;i<8;i++) {
        const x = -.04+i*.106
        shape('#dcd8ba',[x,-.19],[x+.088,-.19],[x+.052,-.32-.055*(i%3===0?1:0)])
      }
      shape(skin,[-.61,.18],[-.11,.41],[.47,.18],[.81,.13],[.9,-.09],[.76,-.25],[.02,-.245],[-.37,-.15])
      shape(dark,[-.21,-.09],[.22,.13],[.56,.03],[.25,-.16])
      shape('#89a39b',[.23,.18],[.73,.16],[.87,.065],[.57,.08])
      shape(bone,[-1,-.04],[-.56,.26],[-.27,.21],[-.68,.01])
      oval(soot,.65,-.015,.092,.053,7)
      oval(black,.67,-.009,.055,.036,6)
      shape(soot,[-.72,.26],[-.38,.5],[.17,.34],[.05,.14])
    }
    const x = giant ? -.06 : -.235, y = giant ? .02 : .196, r = giant ? .53 : .174
    oval(black,x,y,r*1.36,r*1.12)
    oval('#826f45',x,y,r*1.03,r)
    oval('#c4b372',x,y-.04*r,r*.89,r*.85)
    oval('#111b20',x+.08*r,y,r*.38,r*.94,10)
    shape(soot,[x-1.42*r,y+.71*r],[x-.62*r,y+1.16*r],[x+1.35*r,y+.76*r],[x+r,y+.43*r])
    oval('#a8c1b7',x-.31*r,y+.35*r,.16*r,.10*r,6)
  }
  for (let i=0;i<21;i++) {
    const x=rand()*1.8-.9, y=rand()*1.8-.9
    if (x*x+y*y>.95 || (watch && Math.abs(x)<.48 && y>-.39)) continue
    shape('#afc8bf',[x,y],[x+.019,y],[x+.065,y+.17])
    oval('#526e6b',x,y,.029,.04,6)
    oval('#b0c7c6',x-.008,y-.016,.016,.009,5)
  }
  if (watch) {
    m.surface = tile.breath
    m.quad('#b7cbc0',[.02,-.88,-.12],[1.14,-.88,-.12],[1.14,.16,-.12],[.02,.16,-.12],[0,0,1024,1024])
  }
  m.surface = tile.enamel
}

// A compressed view down the well. The two narrow rails draw the eye
// to the little air bottle and barrel on the wall at the foot.
export function downGlass(m: Cut) {
  m.surface = tile.interlock
  m.panel('#fff7c6',0,0,0,2.1,2.1)
  m.panel('#c3cba3',.25,.02,.005,.86,.48)
  m.panel('#224150',.26,.05,.009,.68,.065)
  m.panel('#224150',.41,-.02,.011,.11,.17)
  m.panel('#24827c',.135,-.025,.012,.29,.092)
  for (const x of [-.84,-.4]) m.panel('#776944',x,0,.015,.07,1.89)
  for (const y of [-.62,-.24,.1,.41,.67]) m.panel('#8f8662',-.62,y,.019,.44,.06)
  m.surface = tile.enamel
}
