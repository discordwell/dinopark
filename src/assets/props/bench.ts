import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure, type Outline } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'

export const bench = structure('prop.bench', b => {
  // Cast end frames are continuous around the hand opening. The lower fork bolts to two shoes.
  const contour: Outline = [[.275,.13],[.228,.087],[.079,.378],[-.108,.377],[-.226,.080],
    [-.28,.096],[-.219,.416],[-.285,.811],[-.252,.83],[-.172,.664],
    [.172,.666],[.245,.643],[.265,.603],[.239,.503],[.197,.433]]
  const opening: Outline = [[-.167,.478],[.169,.477],[.207,.590],[.160,.604],[-.145,.600]]
  for (const x of [-.78,.78]) {
    for (const z of [-.23,.227]) b.course(foot,[x,.048,z],[.196,.096,.146],.027)
    const profile = (p: Outline) => p.map(([z,y]) => new Vector2(-z,y))
    const shape = new Shape(profile(contour))
    shape.holes.push(new Path(profile(opening)))
    const casting = new ExtrudeGeometry(shape,{depth:.078,bevelEnabled:false}).rotateY(Math.PI/2)
    part(b.g,b.m,casting,steel,[x-.039,0,0])
    b.course(mint,[x,.657,.015],[.11,.034,.385],.035)
    b.bar(ochre,[x-.047,.421,.13],[x+.047,.421,.13],.024,.024,8)
    b.bar(sea,[x,.404,-.18],[x,.876,-.287],.041)
  }
  for (const z of [-.13,.13]) b.box(iron,[0,.373,z],[1.64,.072,.058])

  // Soft-edged timber slats sit into the castings. Their profile turns up at the front of the seat.
  function slat(z: number, y: number, width: number, depth: number, angle: number, color: string) {
    const seat = b.group('slat',[0,y,z])
    seat.g.rotation.x=angle
    seat.course(color,[0,0,0],[width,.056,depth],.016)
    seat.bake()
  }
  for (const [z,y,angle,color] of [[.231,.458,-.07,'#c99761'],[.105,.449,-.04,'#b18455'],
    [-.020,.445,.014,'#c1915b'],[-.146,.453,.11,'#b68a5c']] as const) slat(z,y,2,.114,angle,color)
  for (const [z,y,color] of [[-.218,.628,'#b6895a'],[-.246,.744,'#c89a65'],[-.271,.848,'#b78858']] as const)
    slat(z,y,2,.112,1.37,color)
  // A narrow enamel cap catches the moonlight along the crest of the back.
  b.course(cream,[0,.888,-.268],[2,.025,.064],.016)
})
