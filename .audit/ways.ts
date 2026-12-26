// the walks of scripted zoos in month 5 of the closing year, as letters: # path, a.. a pen's front, A.. its ground, G the gate, ~ water
import { playWay, WAYS } from '../tools/play/wise/zoo.ts'
import { KIND, H, W, isPath, isLane, penEnds, type FbPark } from '../src/core/frontback/park.ts'
import { gateOf } from '../src/core/running/sights.ts'
import { cashOf } from '../src/core/running/state.ts'

const [, , seeds = '201,202,203', way = 'rich'] = process.argv
for (const seed of seeds.split(',').map(Number)) {
  let at: FbPark | null = null, cash = 0
  playWay(seed, way, { ...WAYS[way]!, closing: { ...WAYS[way]!.closing, stays: 12 } }, (r) => { if (!at && r.stage === 'closing' && r.move!.month === 5) { at = r.park; cash = cashOf(r) } })
  const park = at as FbPark | null
  if (!park) { console.log(seed, 'no month 5'); continue }
  console.log(`seed ${seed}: ${park.pens.length} pens, $${cash.toFixed(0)}M, ${park.lines?.length ?? 0} lines, ${park.coasters?.length ?? 0} coasters; ${park.pens.map((p, i) => String.fromCharCode(97 + i) + ' ' + p.species).join(', ')}`)
  const fronts = new Map(park.pens.map((p, i) => [penEnds(p).front, String.fromCharCode(97 + i)] as const)), own = new Map(park.pens.map((p, i) => [p.id, String.fromCharCode(65 + i)] as const)), gate = gateOf(park)
  for (let y = 0; y < H; y++) {
    let s = ''
    for (let x = 0; x < W; x++) {
      const c = y * W + x, k = park.kind[c]!
      s += c === gate ? '@' : fronts.get(c) ?? (isPath(k) ? '#' : isLane(k) ? '.' : k === KIND.pen ? own.get(park.owner[c]!) ?? '?' : k === KIND.free ? (park.terrain[c] === 'water' ? '~' : ' ') : '%')
    }
    if (s.trim()) console.log('  ' + s)
  }
}
