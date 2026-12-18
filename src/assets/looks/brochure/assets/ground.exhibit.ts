import { Cut, arc, define, flat, instance, paper, random, tile, type V } from '../kit.ts'
import { exhibition, type Resident } from '../exhibits.ts'
import { crag, feeder, habitats, ribs, rosette, snag, tree } from '../habitat.ts'

// x, z, radii, bend and slope, in hundredths of the enclosure. Water stays
// north of halfway. The three cuts change tributaries, islands and shorelines.
type Pool = [number, number, number, number, number, number]
type Point = [number, number]
type Plan = { water: Pool[], stands: Point[], stone: Point, food: Point }
function site(species: Resident, layout: number): Plan {
  const a = layout === 0, b = layout === 1
  switch (species) {
    case 'gallimimus': return {
      water: [], stands: a ? [[20,23],[69,16]] : b ? [[30,24],[46,17]] : [[75,29],[58,21]],
      stone: a ? [56,36] : b ? [78,23] : [26,31], food: a ? [82,44] : b ? [18,40] : [45,38],
    }
    case 'stegosaurus': return {
      water: a ? [[29,26,15,13,-2,4]] : b ? [[58,32,22,9,4,-3]] : [[32,28,20,10,-4,4],[64,36,9,6,1,0]],
      stands: a ? [[56,19],[69,25],[82,20]] : b ? [[20,22],[30,32],[78,15]] : [[48,16],[75,24],[85,31]],
      stone: a ? [48,41] : b ? [36,15] : [19,41], food: a ? [77,42] : b ? [18,45] : [80,44],
    }
    case 'triceratops': return {
      water: a ? [[74,22,13,10,0,-3]] : b ? [] : [[25,21,12,9,1,2]],
      stands: a ? [[21,22],[44,18]] : b ? [[34,33],[76,23]] : [[48,20],[62,16]],
      stone: a ? [53,36] : b ? [16,20] : [79,29], food: a ? [17,38] : b ? [64,44] : [43,42],
    }
    case 'diplodocus': return {
      water: a ? [[46,27,37,9,8,3],[79,18,11,9,-1,1]] : b ? [[55,26,36,15,3,-1]] :
        [[27,31,18,11,-5,1],[69,22,24,10,2,4]],
      stands: a ? [[22,14],[54,15],[79,36]] : b ? [[14,18],[39,26],[76,12]] : [[25,15],[59,40],[84,39]],
      stone: a ? [64,42] : b ? [46,26] : [41,20], food: a ? [28,43] : b ? [20,43] : [78,45],
    }
    case 'dilophosaurus': return {
      water: a ? [[30,20,19,8,2,3],[67,34,21,9,-4,-1]] : b ? [[47,27,30,7,8,-3]] :
        [[23,27,11,15,2,1],[48,22,12,8,1,-3],[69,35,12,8,-1,2]],
      stands: a ? [[24,39],[54,16],[82,18]] : b ? [[16,17],[40,39],[82,28]] : [[38,36],[66,15],[85,21]],
      stone: a ? [41,34] : b ? [62,17] : [14,16], food: a ? [70,16] : b ? [20,44] : [52,43],
    }
    case 'velociraptor': return {
      water: a ? [[72,28,14,13,0,-4]] : b ? [[30,24,21,7,5,-2],[59,35,9,6,1,0]] : [],
      stands: a ? [[57,17],[80,39]] : b ? [[16,33],[52,17]] : [[28,33],[71,16]],
      stone: a ? [28,26] : b ? [77,24] : [51,18], food: a ? [48,42] : b ? [22,42] : [82,36],
    }
    case 'tyrannosaurus': return {
      water: a ? [[26,29,15,9,-2,5]] : b ? [[48,22,34,8,4,4]] : [[74,32,17,12,-3,-1]],
      stands: a ? [[18,16],[77,24]] : b ? [[16,31],[81,16],[62,40]] : [[34,14],[46,32]],
      stone: a ? [58,27] : b ? [34,34] : [20,28], food: a ? [28,45] : b ? [76,44] : [61,42],
    }
    case 'compy': return {
      water: a ? [[18,36,9,6,0,-1],[36,25,9,8,1,0],[53,17,6,6,0,0]] :
        b ? [[56,28,10,11,1,0],[73,19,6,5,1,0]] : [[50,29,12,9,1,0]],
      stands: a ? [[18,17],[65,26],[79,32]] : b ? [[30,19],[38,34],[82,36]] : [[16,30],[33,16],[76,22]],
      stone: a ? [82,16] : b ? [18,29] : [67,36], food: a ? [54,41] : b ? [66,43] : [29,41],
    }
  }
}

export default define('ground.exhibit', (press, variant) => {
  const { species, side, layout, id } = exhibition(variant)
  const m = new Cut(press), p = habitats[species], plan = site(species,layout)
  const r = random(Math.imul(variant + 37, 0x85ebca6b))
  const span = 24*side, unit = span/100, size = Math.min(1,side/3)
  const apex = species === 'tyrannosaurus', runner = species === 'gallimimus'
  const marsh = species === 'diplodocus' || species === 'dilophosaurus'
  const hunter = apex || species === 'velociraptor' || species === 'dilophosaurus' || species === 'compy'
  const shadows: [V,number,number][] = []
  const pos = (x: number,z: number,y = 0): V => [(x-50)*unit,y,(z-50)*unit]
  const low = (x: number,z: number,y: number,draw: () => void,angle = 0,scale: number | V = 1) =>
    m.at(pos(x,z,y),angle,draw,scale)
  const cast = (x: number,z: number,y: number,w: number,d: number) => shadows.push([pos(x,z,y),w,d])

  function patch(x: number,z: number,w: number,d: number,y: number,color: string,angle = 0) {
    low(x,z,y,() => m.disc(color,0,0,0,w*unit,d*unit,15,.14),angle)
  }
  // Tapered, worn runs. The two edges share the same centre line and joints.
  function track(points: Point[], width: number, color: string, y: number) {
    let prev: [V,V] | undefined
    points.forEach(([x,z],i) => {
      const a = points[Math.max(i-1,0)]!, b = points[Math.min(i+1,points.length-1)]!
      const dx = b[0]-a[0], dz = b[1]-a[1]
      const w = width * (i && i < points.length-1 ? .85 + .26*Math.sin(2*i+id) : .06) / Math.hypot(dx,dz)
      const next: [V,V] = [pos(x-dz*w,z+dx*w,y),pos(x+dz*w,z-dx*w,y)]
      if (prev) m.quad(color,prev[0],prev[1],next[1],next[0])
      prev = next
    })
  }
  function ground() {
    m.surface = tile.paddock
    flat(m,p.floor,0,0,0,span,span)
    for (let i=0; i<side*side+6; i++) {
      patch(14+r()*72,14+r()*72,4+8*r(),3+5*r(),.003,p.bed,r()*3)
    }
    const [fx,fz] = plan.food
    const runs: Point[][] = [
      [[fx,fz],[47,50],[30,55],[19,63],[17,72],[25,79],[43,82],[57,78],[68,65],[86,59],[93,61]],
      [[fx,fz],[27,52],[46,58],[58,67],[66,80],[78,85],[86,80],[87,70],[78,56],[70,47]],
      [[fx,fz],[56,46],[62,56],[57,64],[42,77],[28,83],[17,79],[15,68],[24,60],[48,58],[78,66],[91,75]],
    ]
    const run = runs[(layout+['gallimimus','diplodocus','tyrannosaurus'].indexOf(species)+3)%3]!
    if (runner) {
      const points: Point[] = Array.from({length: 28},(_,i) => {
        const [s,c] = arc(i-1,24)
        return [50 + 37*s + 4*c,53 + (layout === 1 ? 35 : 30)*c + 6*Math.sin(i*.5)]
      })
      track(points,7,p.trail,.007)
      track(points,4,p.dust,.011)
      track([plan.food,[35,51],[46,58],[74,66],[86,64]],2.6,p.dust,.012)
    } else {
      const w = apex ? 11 : marsh ? 7 : species === 'compy' ? 2.4 : 5.4
      track(run,w,p.trail,.007)
      track(run,w*.58,p.dust,.011)
      patch(fx,fz,8,5,.012,p.dust)
    }
    if (species === 'triceratops' || apex) {
      const x = layout === 0 ? 34 : layout === 1 ? 39 : 68
      const z = apex ? 59 : 64
      patch(x,z,22,14,.013,p.trail)
      patch(x,z,19,11,.015,apex ? '#b99978' : '#c0885a')
      patch(x-2,z,14,8,.017,apex ? '#a08b78' : '#af734c')
      for (let i=0; i<8; i++) patch(x+r()*21-11,z+r()*8-4,1+r()*3,.39,.019,'#e4ba87',.12)
    }
    if (species === 'velociraptor' || species === 'compy') {
      // Parallel scrapes down the dunes and shallow scraped nests.
      for (let i=0; i<(species === 'compy' ? 6 : 3); i++) {
        const x = 18 + r()*62, z = 51+r()*32
        patch(x,z,7,4.2,.013,p.dust)
        patch(x+1,z,5.4,3,.015,p.trail)
        for (let j=0;j<3;j++) patch(x-2+j*2,z,1.8,.33,.017,p.bed,-.76)
      }
    }
    m.surface = tile.enamel
  }
  function water([cx,cz,w,d,bend,slope]: Pool) {
    const count = w > 20 ? 40 : 28
    const point = (s: number,c: number,y: number) =>
      pos(cx+w*s,cz+d*c+slope*s+bend*Math.sin(s*3.1),y)
    const shore = (i: number,k: number) => {
      const [s,c] = arc(i,count)
      const a = k * (1+.036*Math.cos(i*6*Math.PI/count)+.034*Math.sin(i*12*Math.PI/count))
      return point(s*a,c*a,.022)
    }
    // Connect contours edge to edge, with no decals over the rim.
    const bands: [number,string][] = [[1,p.trail],[.94,'#ffdd91'],[.86,paper],[.81,'#75e5d1'],[.69,'#22c5c7']]
    for (let i=0; i<count; i++) {
      for (let j=0; j<bands.length; j++) {
        const [outer,color] = bands[j]!, inner = bands[j+1]?.[0] ?? .48
        m.quad(m.night && j>=3 ? '#31595c' : color, shore(i,outer),shore(i+1,outer),shore(i+1,inner),shore(i,inner))
      }
      // Follow the bend across the centre too, even on narrow channels.
      if (i < count/4 || i >= 3*count/4) m.quad(m.night ? '#122d38' : '#0babc2',shore(i,.48),shore(i+1,.48),
        shore(count/2-i-1,.48),shore(count/2-i,.48))
    }
    for (let i=0; i<w*d*.1+3; i++) {
      const [x,y,z] = point((r()-.5)*1.23,(r()-.5)*.68,.025)
      m.at([x,y,z],-.78,()=>flat(m,i%4 ? '#72e3e2' : paper,0,0,0,.53+1.87*r(),.09+.13*r()))
    }
    if (marsh) for (const s of [-.55,.3,.48]) {
      const [x,y,z] = point(s,.37,.029)
      m.disc('#388e65',x,y,z,1.12*size,.96*size,8)
      m.disc('#aace62',x+.23*size,y+.003,z,.79*size,.67*size,8)
      m.lathe(paper,[[y,.13*size,.13*size,x,z],[.49*size,.38*size,.39*size,x,z]],5)
    }
  }
  function outcrop(x: number,z: number,height: number) {
    const scale = size * height
    low(x,z,0,()=> {
      crag(m,p,3.7,3.15,1)
      m.at([2.8,0,.68],.85,()=>crag(m,p,2.03,2.45,-1))
      m.at([-.75,0,2.26],.31,()=>crag(m,p,.93,1.72,-1))
    },r()*.9,scale)
    cast(x,z,scale*1.54,scale*4.1,scale*2.96)
  }
  function stand(x: number, z: number) {
    const n = Math.max(2,side-1)
    for (let j=0;j<n;j++) {
      const [s,c] = arc(j+.24,n)
      const a = x+3.4*s, b = z+3.4*c
      const u = size*(j ? .53+.37*r() : 1.03)
      low(a,b,0,()=>tree(m,p,j+id),r()*6,u)
      cast(a,b,5*u,3.18*u,2.64*u)
    }
  }
  function garden(x: number,z: number,u: number) {
    const scale = size*u
    low(x,z,.028,() => {
      rosette(m,p,true)
      m.at([1.44,0,.92],1,()=>rosette(m,p,false),.68)
      m.at([-.78,0,1.25],2,()=>crag(m,p,.66,.93,1))
    },r()*6,scale)
    cast(x,z,.54*scale,1.7*scale,1.3*scale)
  }

  m.at([0,0,0],0,()=> {
    ground()
    for (const pool of plan.water) water(pool)
    const [x,z] = plan.stone
    outcrop(x,z,apex ? 2.12 : species === 'velociraptor' ? 1.62 : 1.2)
    if (apex || species === 'velociraptor' || species === 'stegosaurus') {
      outcrop(x+8,z+4,.84)
      outcrop(x-7,z+6,.71)
    }
    for (const [a,b] of plan.stands) {
      stand(a,b)
      garden(a-3,b+4,1.21)
    }
    for (const [cx,cz,w,d,bend,slope] of plan.water) {
      for (const u of [-.74,.41]) {
        const a = cx+u*w, b = cz+d*Math.sqrt(1-u*u)+slope*u+bend*Math.sin(u*3.1)
        outcrop(a,b,.28+r()*.23)
        garden(a+3,b+1,.73)
      }
    }
    const [fx,fz] = plan.food
    low(fx,fz,0,()=>feeder(m,species),.35-layout*.51,size)
    cast(fx,fz,.86*size,2.7*size,1.44*size)
    if (hunter) {
      low(fx+6,fz+1,0,()=>ribs(m),.53,(apex ? 1.63 : 1)*size)
      low(x-4,z+9,0,()=>ribs(m),2.4,.79*size)
    }
    for (let i=0;i<(apex || species === 'diplodocus' ? 4 : 2);i++) {
      const [a,b] = plan.stands[i%plan.stands.length]!
      const u = size*(.64+.39*r())
      low(a+6,b+4+i,0,()=>snag(m,i%2===0),i+layout,u)
      cast(a+6,b+4+i,.59*u,u,u)
    }
    // Short clumps and grazed swaths follow the edges at cell spacing.
    // Below the treeline only flat leaf litter crosses the figure of eight.
    for (let i=0; i<side; i++) {
      const a = 100*(i+.45+r()*.1)/side
      garden(a,8+r()*3,.76)
      garden(8+r()*2,a,.63)
      garden(90+r()*2,a,.52)
      garden(a,91,.39)
      if (i%2===0) outcrop(a,13,.44)
      for (let j=0;j<side;j++) {
        const u = 100*(i+.24+r()*.48)/side, v = 100*(j+.24+r()*.48)/side
        if (v<50) continue
        for (let k=0;k<5;k++) {
          const sx = u+r()*6-3, sz = v+r()*5-2
          patch(sx,sz,1.5,.41,.026,k%2 ? p.bed : p.dust,r()*3)
          if (k%2) patch(sx,sz,.77,.28,.029,p.floor,r()*3)
        }
      }
    }
  },1/side)
  m.shadowShape(a => a.at([0,0,0],0,()=> {
    for (const [[x,y,z],w,d] of shadows) a.disc(paper,x,y,z,w,d,7)
  },1/side))
  return instance(m.finish())
})
