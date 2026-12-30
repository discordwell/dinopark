/**
 * Step 2 of the conversion: the list of what a zone's night has changed, each entry with what it touches and its reason (kinds.ts `Change`). Gathered from what the night has laid until each of its hands writes its own entry: what
 * the animals did (land/place/harm.ts, escape.ts), what was torn open so that nobody is held (breach/opened.ts, ownScenery.ts), what the lateness of the hour threw down (journey/worse.ts), what lies below and leads there.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { LandSide } from '../../contract/land.ts'
import { siteOf } from '../land/place/site.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, scale, add, type Vec2 } from '../geom/vec2.ts'
import type { Change, ConvertedPark, DayId, NightThing, Why } from './kinds.ts'

const SIDES: readonly LandSide[] = ['north', 'east', 'south', 'west']
/** By the beginning of its id or its asset, why the land has a thing the day has not. */
const LEFT_BY: readonly (readonly [RegExp, Why])[] = [[/^(escape|harm):|:marks$/, 'the escape did it']]

export function changesOf({ things }: ConvertedPark, { level, park }: Pick<BreachAct, 'level' | 'park'>): Change[] {
  const { land } = level, out: Change[] = [], all = [...things.values()]
  const breaks = (of: DayId, why: Why, part?: string, seen?: readonly Vec2[]): void => void out.push({ does: 'breaks', of, why, ...(part === undefined ? {} : { part }), ...(seen === undefined ? {} : { seen }) })
  const adds = (what: string, at: Vec2, why: Why): void => void out.push({ does: 'adds', what, at, why })
  const nearest = (kind: NightThing['kind'], p: Vec2, within: number): NightThing | undefined => {
    let best: NightThing | undefined, d = within
    for (const t of all) if (t.kind === kind) { const e = distance(t.at, p); if (e < d) [best, d] = [t, e] }
    return best
  }
  // ---- what the animals did
  const trees = land?.harm?.some((h) => h.what === 'tree') === true ? siteOf(level, park).trees : []
  for (const h of land?.harm ?? []) {
    if (h.what === 'tree') { const stood = trees[Number(h.id.slice('tree:tree:day:'.length))], t = stood && nearest('tree', stood, 0.5); if (t) out.push({ does: 'takes away', of: t.id, why: 'the escape did it', seen: h.seen }) }
    if (h.what === 'bridge') { const t = nearest('walk', scale(add(h.a, h.b), 0.5), 24); if (t) breaks(t.id, 'the escape did it', undefined, h.seen) }
  }
  for (const t of all) if (t.kind === 'pen') {
    const down = level.geometry.colliders.every((c) => !c.id.startsWith(`fence:${t.is.pen.id}:`)) || (level.rooms ?? []).some((r) => r.pens.some((h) => (h.pen as number) === t.is.pen.id && h.fence === 'broken'))
    if (down) for (const side of SIDES) breaks(t.id, 'the escape did it', `fence ${side}`)
  }
  for (const t of all) if (t.kind === 'tree' && t.is.built === 'on a walk') out.push({ does: 'takes away', of: t.id, why: 'his walk lies over it' })
  for (const t of all) if (t.kind === 'range' && park.grounds?.some((g) => (g.id as number) === t.is.id && g.out) === true) breaks(t.id, 'the escape did it', 'fence')
  for (const t of land?.things ?? []) {
    const stood = t.id.startsWith('escape:') && t.asset === 'prop.ices' ? nearest('beside', t.at, 0.5) : undefined
    if (stood) breaks(stood.id, 'the escape did it')
    else for (const [re, why] of LEFT_BY) if (re.test(t.id)) adds(t.asset, t.at, why)
  }
  for (const s of land?.stands ?? []) if (/^(escape|harm):/.test(s.id)) adds(s.kind === 'place' ? s.place ?? 'place' : s.kind, s.at, 'the escape did it')
  for (const l of level.loose ?? []) adds('rounds lying loose', l.at, 'the escape did it')
  for (const w of level.way?.airfield.wrecks ?? []) adds('helicopter down', w.at, 'the escape did it')
  // ---- what gave way so that nobody is held or shut off, and what lies where he comes late
  for (const p of level.own?.pieces ?? []) if (p.broken === true) breaks(`garden.${p.kind}:${p.id}`, p.kind === 'statue' && p.dug === true ? 'the escape did it' : p.dug === true ? 'it lies below ground' : 'the story needs it')
  // ---- what stood where the night has its great gate, the wall of that, or the wire
  const gates = level.geometry.colliders.filter((c) => /^(way:(gate|wall)|tide:wire)/.test(c.id))
  for (const t of all) {
    const gone = t.kind === 'lamp' ? !(land?.lamps ?? []).some((l) => distance(l.at, t.at) < 0.6) : t.kind === 'clump' ? !(land?.stands ?? []).some((s) => s.id.startsWith(`grown:${t.id.slice('clump:'.length)}:`)) : false
    if (gone && gates.some((c) => signedDistance(c.shape, t.at).distance < 2.2)) out.push({ does: 'takes away', of: t.id, why: 'the story needs it' })
  }
  // ---- what lies below, and what leads there and out
  for (const r of level.rooms ?? []) { adds('mast over a hall', r.mast.at, 'it lies below ground'); for (const w of r.ways) adds('door down to the hall', w.door.at, 'it lies below ground'); for (const h of r.pens) if (h.front !== undefined) adds('small door in a big gate', h.front.at, 'the story needs it') }
  for (const m of land?.below?.mouths ?? []) {
    adds('gate in an arch', m.at, 'the alarm lets it down')
    const over = all.find((t) => t.kind === 'walk' && Math.abs(t.at.x + m.out.x * 4 - m.at.x) < 4.5 && Math.abs(t.at.z + m.out.z * 4 - m.at.z) < 4.5)
    if (over) breaks(over.id, 'a ramp goes down there', 'arm')
  }
  for (const p of land?.pits ?? []) if (p.pen === undefined && p.arch !== true) adds(p.id.startsWith('court:') ? 'court before a gate' : 'pit', scale(add(p.box.min, p.box.max), 0.5), p.id.startsWith('heart:') ? 'the land has it' : 'it lies below ground')
  for (const s of land?.outs ?? []) adds('lamp by a way out', s.post, 'the story needs it')
  for (const s of level.way?.signs ?? []) adds('sign', s.at, 'the story needs it')
  for (const s of level.stiles ?? []) adds('stile', s.at, 'the story needs it')
  for (const l of land?.lamps ?? []) if (l.bite === true) adds('lamp over the bite', l.at, 'the story needs it')
  return out
}
