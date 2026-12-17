import { person } from '../kit/people.ts'

const shirts = [
  ['#df6d54','#f9d598','#42787b','#bf825c'],
  ['#399b9b','#fae180','#745565','#986045'],
  ['#7583ba','#fff1c2','#507653','#e0a77c'],
] as const
const guests=shirts.map(([shirt,accent,trousers,skin])=>person('person.guest',{
  role:'guest', shirt, accent, trousers, skin, hair:'#563e32', crown:'cap', width:.91,
}))
export const guest=guests[0]!
export function makeGuest(index:number) {
  const n=Number.isFinite(index)?Math.trunc(index):0
  return guests[((n%guests.length)+guests.length)%guests.length]!.make()
}
