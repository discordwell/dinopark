/**
 * A zoo with all of the garden in it, for the tests, the tools and the test page (`&gardens=full`): hedges and trees in rows along its
 * walks, a wall, lamps, stalls, fountains, statues of its own animals, and furniture in every pen. The scripted builders lay
 * a hedge where it pays and one garden (running/gardener.ts); a player who likes gardens lays this.
 */
import { FOLK_THINGS } from '../data/folk.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import { act, type Put } from '../frontback/actions.ts'
import { KIND, N, isLane, isPath, penById, penEnds, sideOf, type FbPark, type Turn } from '../frontback/park.ts'
import { cornerSpot, refusedAt, spotAt, sxOf, syOf, walkRuns } from '../frontback/pieces.ts'
import { traffic } from '../running/gardener.ts'
import { readCoasters } from '../frontback/coasterRead.ts'

const piece = (kind: SceneryKind, spot: number, turn: Turn = 'south', more: Partial<Put> = {}): Put => ({ kind, spot, turn, look: 0, ink: 0, ...more })

/** The park with one more thing, or as it was where it does not go. */
function laid(park: FbPark, put: Put): FbPark {
  if (put.spot < 0 || refusedAt(park, put) !== null) return park
  // All of the garden is there, though in the zoo its kinds come one a morning (R309).
  const { shed, ...all } = park, out = act({ ...all, cashM: 1e4 }, { type: 'decor', put: [put], take: [] })
  return out.ok ? { ...out.park, cashM: park.cashM, ...(shed === undefined ? {} : { shed }) } : park
}

export function furnished(given: FbPark): FbPark {
  let park = given
  const busy = traffic(park)
  const walks = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(park.kind[c]!) && busy[c]! > 0).sort((a, b) => busy[b]! - busy[a]! || a - b)
  // ---- his animals in stone, where most come past: each by its own pen's rail
  park.pens.slice(0, 5).forEach((p, i) => {
    const c = cornerSpot(penEnds(p).front)
    for (const [dx, dy] of [[4, 0], [-2, 0], [4, 2], [-2, 2], [0, 4], [2, 4], [0, -2], [6, 0], [-4, 0]] as const) {
      const next = laid(park, piece('statue', spotAt(sxOf(c) + dx, syOf(c) + dy), 'south', { of: p.id, look: i % 3 }))
      if (next !== park) { park = next; break }
    }
  })
  // ---- along the walks, a stretch at a time, both sides of the paving
  walks.forEach((cell, n) => {
    const runs = walkRuns(park, cell), c = cornerSpot(cell), x = sxOf(c), y = syOf(c)
    if (runs === null) return
    const side = (far: 0 | 3, i: number): number => (runs === 'east' ? spotAt(x + i, y + far) : spotAt(x + far, y + i))
    const turn: Turn = runs === 'east' ? 'south' : 'east'
    const rows = (['hedge', 'lamp', 'trees', 'hedge', 'flowers', 'stall', 'hedge', 'wall', 'bench'] as const)
    for (const far of [0, 3] as const) {
      const kind = rows[(n * 2 + far) % rows.length]!
      const most = kind === 'hedge' || kind === 'wall' || kind === 'trees' || kind === 'flowers' ? 4 : 1
      for (let i = 0; i < most; i++) park = laid(park, piece(kind, side(far, most === 1 ? 1 : i), turn, { ink: n % 6 }))
    }
    if (n % 9 === 4) park = laid(park, piece('arch', c + 1 + (runs === 'east' ? spotAt(0, 1) : spotAt(0, 1)), runs === 'east' ? 'east' : 'south'))
    if (n % 7 === 3) for (const [dx, dy] of [[0, 4], [2, 4], [0, -2], [4, 0], [-2, 0]] as const) {
      const next = laid(park, piece(n % 2 ? 'fountain' : 'topiary', spotAt(x + dx, y + dy), 'south', { look: n % 2 }))
      if (next !== park) { park = next; break }
    }
  })
  // ---- over the works, and in the pens
  for (let c = 0, n = 0; c < N && n < 6; c++) if (isLane(park.kind[c]!) && park.kind[c] !== KIND.under) { const next = laid(park, piece('roof', cornerSpot(c))); if (next !== park) { park = next; n++ } }
  for (const p of park.pens) {
    const c = cornerSpot(p.corner), side = sideOf(p.species) * 4
    for (const [kind, i, j] of [['shade', 2, 2], ['pool', side - 5, 3], ['rack', 3, side - 4], ['post', side - 3, side - 3]] as const) park = laid(park, piece(kind, spotAt(sxOf(c) + i, syOf(c) + j)))
  }
  return park
}

/** The park with one of each thing he builds for those with something of their own to do (data/folk.ts), wherever it first goes, spread over it: the test page's `&folk=all`. */
export function withFolkThings(given: FbPark): FbPark {
  return FOLK_THINGS.reduce((park, kind, i) => {
    for (let n = 0; n < 6000; n++) {
      const next = laid(park, piece(kind, (900 + i * 560 + n * 7) % 6000, (['south', 'east', 'north', 'west'] as const)[i % 4]!))
      if (next !== park) return next
    }
    throw new Error(`no room for ${kind}`)
  }, given)
}

/** The park with the head of an animal that answers it on the front car of each coaster that has none: a hunter's before another's. */
export function headed(park: FbPark): FbPark {
  let out = park
  for (const c of park.coasters ?? []) {
    if (c.head) continue
    const ran = readCoasters(out).get(c.id)!.answers.map((a) => penById(out, a.pen)).filter((p) => p !== undefined), of = ran.find((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus' || p.species === 'tyrannosaurus') ?? ran[0] ?? out.pens.find((p) => p.species === 'velociraptor') ?? out.pens[0]
    const next = of && act(out, { type: 'coaster', do: 'set', id: c.id, set: { head: of.id } })
    if (next?.ok) out = next.park
  }
  return out
}

/** The park with every pen dressed another way, and the walk to it (R350): the test page's `&walks=all`. */
export function cornered(given: FbPark): FbPark {
  const LOOKS = [[4, 5, 2, 0], [2, 2, 4, 1], [5, 4, 3, 3], [1, 3, 1, 0], [3, 1, 3, 2], [0, 0, 0, 0]] as const
  return given.pens.reduce((park, p, i) => {
    const [fence, ground, plants, sign] = LOOKS[i % LOOKS.length]!, out = act({ ...park, cashM: 1e4 }, { type: 'dress', id: p.id, look: { fence, ground, plants, sign, walk: { day: 0 } } })
    return out.ok ? { ...out.park, cashM: park.cashM } : park
  }, given)
}

/** The park with a statue of each time one of its animals was out, on the nearest ground to where it was (R349): the test page's `&moments=all`. */
export function toldOf(given: FbPark): FbPark {
  let park = given
  for (const p of given.pens) for (const had of p.had ?? []) {
    if (had.at === undefined) continue
    const c = cornerSpot(had.at), spots = Array.from({ length: 289 }, (_, i) => [(i % 17) - 7, Math.floor(i / 17) - 7] as const).sort(([a, b], [x, y]) => Math.abs(a - 1) + Math.abs(b - 1) - Math.abs(x - 1) - Math.abs(y - 1))
    for (const [dx, dy] of spots) { const next = laid(park, piece('statue', spotAt(sxOf(c) + dx, syOf(c) + dy), 'south', { of: p.id, look: 2, moment: { had, on: 'zoo' } })); if (next !== park) { park = next; break } }
  }
  return park
}

/** The park with a closed ring of hedges round a block of its cells, a spot out from it: a zone somebody walled shut. */
export function hedgedRound(given: FbPark, x0: number, y0: number, x1: number, y1: number): FbPark {
  let park = given
  const [a, b, c, d] = [x0 * 4 - 1, y0 * 4 - 1, x1 * 4, y1 * 4]
  for (let x = a; x <= c; x++) for (const y of [b, d]) park = laid(park, piece('hedge', spotAt(x, y)))
  for (let y = b; y <= d; y++) for (const x of [a, c]) park = laid(park, piece('hedge', spotAt(x, y)))
  return park
}
