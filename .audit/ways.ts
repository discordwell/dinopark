// the way of the last day on scripted zoos, as letters: node .audit/ways.ts SEED,SEED DAYS
// # path, a.. a pen's front, A.. its ground, @ the gate, ~ water, % a building; o the way, S its start, E its end; and after it: rails, squares, how many of them are hidden and how many come towards us
import { KIND, H, W, isPath, isLane, penEnds } from '../src/core/frontback/park.ts'
import { playRunning } from '../src/core/running/play.ts'
import { gateOf } from '../src/core/running/sights.ts'
import * as way from '../src/core/running/walkWay.ts'

const [, , seeds = '5', days = '12'] = process.argv
for (const seed of seeds.split(',').map(Number)) {
  const { run } = playRunning(seed, 'careful', { days: Number(days), leaves: true, lines: 'good', coasters: 'good' }), { park } = run
  const found = way.walkWay(park), cells = found?.cells ?? [], on = new Map(cells.map((c, i) => [c, i === 0 ? 'S' : i === cells.length - 1 ? 'E' : 'o'] as const))
  const hides = (p: typeof park, c: number): boolean => way.hiddenAt(p, ((c % W) + 0.5) * 24, (Math.floor(c / W) + 0.5) * 24) > 0.5
  let toUs = 0
  cells.forEach((c, i) => { if (i && (c - cells[i - 1]! === 1 || c - cells[i - 1]! === W)) toUs++ })
  console.log(`seed ${seed}: ${park.pens.length} pens, day ${park.day}; way ${cells.length} squares past ${found?.past.length ?? 0} rails, ${cells.filter((c) => hides(park, c)).length} hidden, ${toUs} towards us`)
  const fronts = new Map(park.pens.map((p, i) => [penEnds(p).front, String.fromCharCode(97 + i)] as const)), own = new Map(park.pens.map((p, i) => [p.id, String.fromCharCode(65 + i)] as const)), gate = gateOf(park)
  for (let y = 0; y < H; y++) {
    let s = ''
    for (let x = 0; x < W; x++) {
      const c = y * W + x, k = park.kind[c]!, w = on.get(c)
      s += w && w !== 'o' ? w : c === gate ? '@' : fronts.get(c) ? (w ? fronts.get(c)! : fronts.get(c)!) : w ?? (isPath(k) ? '#' : isLane(k) ? '.' : k === KIND.pen ? own.get(park.owner[c]!) ?? '?' : k === KIND.free ? (park.terrain[c] === 'water' ? '~' : ' ') : '%')
    }
    if (s.trim()) console.log('  ' + s)
  }
}
