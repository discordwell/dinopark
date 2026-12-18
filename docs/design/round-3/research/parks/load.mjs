// node load.mjs [park.json ...]: the fewest-seconds walk from the night's start to the way out, and to the first rifle.
import { readFileSync } from 'node:fs'
const names = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const files = process.argv.length > 2 ? process.argv.slice(2) : names.map((n) => new URL(`${n}.json`, import.meta.url))
for (const file of files) {
  const park = JSON.parse(readFileSync(file, 'utf8'))
  const next = new Map(park.graph.nodes.map((n) => [n.id, []]))
  for (const e of park.graph.edges) if (e.open !== false) next.get(e.a).push([e.b, e.s, e.kind]), next.get(e.b).push([e.a, e.s, e.kind])
  const walk = (from, to) => {
    const best = new Map([[from, 0]]), back = new Map(), todo = new Set([from])
    while (todo.size) {
      const at = [...todo].reduce((a, b) => (best.get(a) <= best.get(b) ? a : b))
      todo.delete(at)
      if (at === to) break
      for (const [n, s, kind] of next.get(at)) if (best.get(at) + s < (best.get(n) ?? Infinity)) best.set(n, best.get(at) + s), back.set(n, [at, kind]), todo.add(n)
    }
    const kinds = {}
    let steps = 0
    for (let at = to; back.has(at); at = back.get(at)[0], steps++) kinds[back.get(at)[1]] = (kinds[back.get(at)[1]] ?? 0) + 1
    return best.has(to) ? `${steps * park.frame.cellMetres} m, ${Math.round(best.get(to))} s (${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')})` : 'no walk'
  }
  const { start, wayOut, firstRifle } = park.places
  console.log(`${park.name}: to the way out ${walk(start, wayOut)}; to the first rifle ${firstRifle === null ? 'none' : walk(start, firstRifle)}`)
}
