// the walks of scripted zoos in month 5 of the closing year, as letters: # path, a.. a pen's front, A.. its ground, @ the gate, ~ water; o the way of the last day, S its start, E its end
import { playWay, WAYS } from '../tools/play/wise/zoo.ts'
import { KIND, H, W, isPath, isLane, penEnds, type FbPark } from '../src/core/frontback/park.ts'
import { gateOf } from '../src/core/running/sights.ts'
import { cashOf } from '../src/core/running/state.ts'
import { broken, walkWay } from '../src/core/running/walkWay.ts'

const [, , seeds = '201,202,203', way = 'rich', month = '5'] = process.argv
for (const seed of seeds.split(',').map(Number)) {
  let at: FbPark | null = null, cash = 0
  try { playWay(seed, way, { ...WAYS[way]!, closing: { ...WAYS[way]!.closing, stays: 12 } }, (r) => { if (!at && r.stage === 'closing' && r.move!.month === Number(month)) { at = r.park; cash = cashOf(r); throw new Error('seen') } }) } catch (e) { if ((e as Error).message !== 'seen') throw e }
  const park = at as FbPark | null
  if (!park) { console.log(seed, 'no such month'); continue }
  const t = performance.now(), found = walkWay(park), ms = performance.now() - t, on = new Map(found?.cells.map((c, i) => [c, i === 0 ? 'S' : i === found.cells.length - 1 ? 'E' : 'o'] as const))
  const out = [`seed ${seed}: ${park.pens.length} pens, $${cash.toFixed(0)}M, ${park.lines?.length ?? 0} lines, ${park.coasters?.length ?? 0} coasters; way ${found?.cells.length ?? 0} squares past ${found?.past.length ?? 0} rails, ${found ? broken(found.cells) : 0} broken, ${ms.toFixed(1)} ms`]
  const fronts = new Map(park.pens.map((p, i) => [penEnds(p).front, String.fromCharCode(97 + i)] as const)), own = new Map(park.pens.map((p, i) => [p.id, String.fromCharCode(65 + i)] as const)), gate = gateOf(park)
  for (let y = 0; y < H; y++) {
    let s = ''
    for (let x = 0; x < W; x++) {
      const c = y * W + x, k = park.kind[c]!, w = on.get(c)
      s += w && w !== 'o' ? w : c === gate ? '@' : fronts.get(c) ?? w ?? (isPath(k) ? '#' : isLane(k) ? '.' : k === KIND.pen ? own.get(park.owner[c]!) ?? '?' : k === KIND.free ? (park.terrain[c] === 'water' ? '~' : ' ') : '%')
    }
    if (s.trim()) out.push('  ' + s)
  }
  console.log(out.join('\n'))
}
