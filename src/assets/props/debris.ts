import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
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
  part(panel.g,b.m,geo,'#839991')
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
  const a: Vec=[.65,.32,-.96], kink: Vec=[.81,.67,-.15], end: Vec=[1.24,.143,1.41]
  // Rectangular tubing, with an open sheared end and two surviving bands of warning paint.
  function tube(from: Vec,to: Vec) {
    const delta = new Vector3(...to).sub(new Vector3(...from))
    const mid = new Vector3(...from).lerp(new Vector3(...to),.5)
    const frame = b.group('tube', mid.toArray() as Vec)
    frame.g.quaternion.setFromUnitVectors(new Vector3(0,0,1),delta.clone().normalize())
    for (const s of [-1,1]) {
      frame.box(steel,[s*.116,0,0],[.032,.25,delta.length()])
      frame.box(sea,[0,s*.109,0],[.205,.032,delta.length()])
    }
    for (const z of [-.22,-.05]) frame.box(ochre,[0,0,z],[.269,.256,.078])
    frame.bake()
  }
  tube(a,kink)
  tube(kink,end)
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
