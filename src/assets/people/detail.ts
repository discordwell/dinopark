import type { AssetDef } from '../../contract/assets.ts'
import { person, type Wardrobe } from '../kit/people.ts'

const crew = [
  // Member IDs follow core/data/risk's roll call.
  ['#945f46','#443a32','helmet','#ffd02c',1.07,1],     // Okafor, gold shell
  ['#774c39','#392f2b','curls','#83cef5',1.13,.94],   // Reyes, blue pack
  ['#c38a67','#493530','boonie','#b7d842',.93,1.01],  // Dana, citron brim
  ['#ad7551','#6d5141','beret','#ca82d8',1.04,1.02],  // Marsh, orchid beret
  ['#9d694e','#433933','hood','#56d6b2',.99,.96],     // Abara, mint storm hood
  ['#d4a181','#5f392c','bun','#ff284b',.90,.99],      // Lindqvist, crimson radio vest
] as const
const members=crew.map(([skin,hair,crown,accent,width,stature])=>{
  const clothes: Wardrobe={role:'detail',skin,hair,crown,accent,width,stature,shirt:'#40817a',trousers:'#48616a'}
  return person('person.detail',clothes)
})
// The registered asset builds the member whose MemberId is `variant`.
export const detail: AssetDef={...members[0]!,make:(variant=0)=>makeDetail(variant)}
export function makeDetail(index: number) {
  const n=Number.isFinite(index)?Math.trunc(index):0
  return members[((n%members.length)+members.length)%members.length]!.make()
}
