import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { shutOff } from '../../src/core/breach/wayThrough.ts'
const from = oneNight('compact')
for (let seed = 1; seed < 9; seed++) { const to = seed % 3 === 0 ? ['town'] : seed % 2 === 0 ? ['stables', 'hatchery'] : ['aviary', 'stables', 'safari']; const l = roadNight({ seed, from: 'landing', to, late: 0, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as never, from).level; const s = shutOff(l); console.log(seed, l.land!.stands.filter((x) => x.kind === 'mark').map((x) => { const all = l.road!.lines.map((q) => offLine(q, x.at)), b = all.reduce((a, c) => (c.d < a.d ? c : a)); return `${x.of} ${all.indexOf(b)}:${b.along.toFixed(0)} ${(b.d * b.hand).toFixed(0)}` }).join(', '), '| lost', s.lost.map((g) => g.name).join(), 'held', s.held.map((h) => h.square)) }
