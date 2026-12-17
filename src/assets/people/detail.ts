import { person, type Wardrobe } from '../kit/people.ts'

const crew = [
  ['#945f46','#443a32','helmet','#f4b44a',1,1],
  ['#d4a181','#5f392c','bun','#ff796d',.92,.96],
  ['#774c39','#423a38','curls','#90daef',1.07,.97],
  ['#c38a67','#493530','cap','#c8e563',.95,1.03],
  ['#ad7551','#6d5141','swept','#dda4e8',1.06,1.02],
  ['#e2b298','#8b8173','helmet','#6ee5be',.96,.98],
] as const
const members=crew.map(([skin,hair,crown,accent,width,stature])=>{
  const clothes: Wardrobe={role:'detail',skin,hair,crown,accent,width,stature,shirt:'#40817a',trousers:'#48616a'}
  return person('person.detail',clothes)
})
export const detail=members[0]!
export function makeDetail(index: number) {
  const n=Number.isFinite(index)?Math.trunc(index):0
  return members[((n%members.length)+members.length)%members.length]!.make()
}
