import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure, type Vec } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'

export const debris = structure('prop.debris', root => {
  const b = root.group('fallen-bay', [.059,0,-.012])
  // Caved-in sheet, with a torn edge through the corrugations. Each fold has a painted
  // face, a galvanized underside and the thickness of its edge, even at ground level.
  const panel = b.group('crumpled-sheet', [-.35, .021, .45])
  panel.g.rotation.y = -.34
  const points: number[] = []
  function quad(a: Vec, b: Vec, c: Vec, d: Vec) { points.push(...a,...b,...d,...b,...c,...d) }
  const skin = (i: number, j: number, under = false): Vec => {
    const x = [-.98,-.35,.11,.94][j]!
    const z = (i - 5) * .119
    const torn = j === 3 ? .139 * Math.sin(i * 7.85) : 0
    const lift = [.012,.30,.15,.028][j]! + (i%2)*.068 + .052*(i/10)*(j/3)
    return [x+torn, lift - (under ? .024 : 0), z + .21*Math.max(0,x)]
  }
  for (let i=0;i<10;i++) for (let j=0;j<3;j++) {
    quad(skin(i,j),skin(i+1,j),skin(i+1,j+1),skin(i,j+1))
    quad(skin(i,j,true),skin(i,j+1,true),skin(i+1,j+1,true),skin(i+1,j,true))
    if (j===0 || j===2) {
      const k=j===0 ? j : j+1
      quad(skin(i,k),skin(i,k,true),skin(i+1,k,true),skin(i+1,k))
    }
    if (i===0 || i===9) {
      const k=i===0 ? i : i+1
      quad(skin(k,j),skin(k,j+1),skin(k,j+1,true),skin(k,j,true))
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  // Faded petrol enamel with iron oxide concentrated on the sheared lip.
  part(panel.g,b.m,geo,'#74958b')
  const tint=geo.getAttribute('color'), points3=geo.getAttribute('position')
  const oxide=new Color('#985234')
  for(let i=0;i<tint.count;i++) {
    if(points3.getX(i)>.77) tint.setXYZ(i,oxide.r,oxide.g,oxide.b)
  }
  panel.bake()

  // A wire bay folded in two planes at the impact. Split each diagonal at the crease.
  const net = (u: number,v: number): Vec => [
    -1.44+2.13*u+.24*v, .055+.10*u+(.90-.57*Math.abs(2*u-1))*v,
    -.82+.20*u-.48*Math.min(u,.5)+.41*Math.max(u-.5,0)+.50*v,
  ]
  function strand(a: number,c: number,line: (u: number) => number, r: number, color: string) {
    const cuts = a<.5 && c>.5 ? [a,.5,c] : [a,c]
    for (let i=1;i<cuts.length;i++) {
      const u=cuts[i-1]!, end=cuts[i]!
      b.bar(color,net(u,line(u)),net(end,line(end)),r,r,5)
    }
  }
  for (let k=-5;k<=11;k++) {
    const start=k/10
    const a=Math.max(0,start), c=Math.min(1,start+.48)
    if (c<=a) continue
    for (const rising of [true,false]) {
      strand(a,c,u=>rising ? (u-start)/.48 : 1-(u-start)/.48,.013,'#a4b9b3')
    }
  }
  for (const v of [0,1]) strand(0,1,()=>v,.046,steel)
  for (const u of [0,1]) b.bar(sea,net(u,0),net(u,1),.055)

  const shoe = b.group('uprooted-foot', [.64,.236,-.98])
  shoe.g.rotation.set(.17,-.38,-.15)
  shoe.course(foot,[0,0,0],[.74,.24,.76],.11)
  shoe.course(steel,[0,.16,0],[.46,.12,.42],.048)
  shoe.bake()
  // Continuous hollow box section. At the buckle the compression face folds
  // inward and one flange opens. The exposed cut at the far end keeps its wall thickness.
  type Ring = readonly [x: number, y: number, z: number, halfWidth: number, halfHeight: number, twist: number]
  const rings: Ring[] = [
    [.65,.32,-.96,.132,.125,-.05], [.70,.45,-.65,.132,.125,-.05],
    [.714,.48,-.58,.132,.125,-.05], [.73,.52,-.48,.132,.125,-.05],
    [.744,.55,-.41,.132,.125,-.05], [.78,.62,-.28,.135,.122,-.03],
    [.82,.69,-.16,.173,.083,.25], [.86,.63,-.065,.107,.057,-.27],
    [.90,.62,.08,.151,.101,.16], [.95,.52,.33,.132,.125,.07],
    [.966,.50,.40,.132,.125,.07], [.99,.46,.50,.132,.125,.07],
    [1.006,.435,.57,.132,.125,.07], [1.24,.143,1.41,.132,.125,.07],
  ]
  function corner(ring: Ring, index: number, inset = 0): Vec {
    const [x,y,z,w,h,twist] = ring
    const u = (index === 0 || index === 3 ? -1 : 1)*(w-inset)
    const v = (index < 2 ? -1 : 1)*(h-inset)
    return [x + u*Math.cos(twist) - v*Math.sin(twist), y + u*Math.sin(twist) + v*Math.cos(twist), z]
  }
  function face(color: string, a: Vec, b1: Vec, c: Vec, d: Vec) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute([...a,...b1,...d,...b1,...c,...d],3))
    geometry.computeVertexNormals()
    part(b.g,b.m,geometry,color)
  }
  for (let i=1;i<rings.length;i++) {
    const prev = rings[i-1]!, next = rings[i]!
    const band = [2,4,10,12].includes(i)
    for (let j=0;j<4;j++) {
      const k=(j+1)%4
      const wall = band ? ochre : j%2 ? '#914638' : '#c66943'
      face(wall,corner(prev,j),corner(prev,k),corner(next,k),corner(next,j))
      face(iron,corner(next,j,.027),corner(next,k,.027),corner(prev,k,.027),corner(prev,j,.027))
      if (i===rings.length-1) face('#afb3a6',corner(next,j),corner(next,k),corner(next,k,.027),corner(next,j,.027))
    }
  }
  // Delaminated lips peel away from the outer side of the crease.
  face('#aaa99c',[.918,.73,-.28],[.981,.76,-.18],[1.026,.80,-.097],[.973,.69,-.16])
  face('#ad8265',[.968,.68,-.14],[1.012,.69,-.08],[1.052,.72,.036],[.991,.64,.04])
  // A second piece of torn clearance facing, curled back to show its cream reverse.
  const strip = b.group('peeled-trim', [.04,.14,.28])
  strip.g.rotation.y=.77
  for (const [x,y,w,angle] of [[-.49,.01,.74,.06],[.09,.13,.50,.43],[.40,.13,.29,-.89]] as const) {
    const flap = strip.box(cream,[x,y,0],[w,.043,.26])
    flap.rotation.z=angle
    strip.box(mint,[x,y+.023,.045],[w,.012,.08]).rotation.z=angle
  }
  strip.bake()
  b.box(iron,[.35,.065,-1.32],[.37,.13,.22]).rotation.y=.35
})
