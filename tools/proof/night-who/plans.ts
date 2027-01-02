// Faults 18 and 27 of 2027-01-02, from above: where a zone's hunters are laid, and the way one takes to him round a shut jeep.
//   node tools/proof/night-who/plans.ts ask OUT.json NIGHT.json [1264] [sensible] [woods1@3,3]     in each of two checkouts: what this one's rules make of it. NIGHT: the kept night `raptor-through-jeep`, unpacked
//   node tools/proof/night-who/plans.ts draw BEFORE.json AFTER.json OUT.svg
// ISLES: the folder the islands are kept in (tunnelDoors.ts).
import { readFileSync, writeFileSync } from 'node:fs'
import { IDLE_INPUT } from '../../../src/contract/breach.ts'
import type { BreachAct } from '../../../src/contract/game.ts'
import { advanceBreach } from '../../../src/core/acts/breach.ts'
import { LEG_GATE } from '../../../src/core/data/journey.ts'
import { SITE } from '../../../src/core/data/scale.ts'
import { restoreNegativeZero } from '../../../src/core/save.ts'
import { legsOfIsle } from '../../play/islandLegs.ts'
import { keptIsle } from '../../play/tunnelDoors.ts'

type P = readonly [number, number]
interface Asked { readonly name: string; readonly walls: readonly (readonly [P, P])[]; readonly gate: P; readonly into: P; readonly pens: readonly (readonly [P, P])[]; readonly pairs: readonly { readonly kind: string; readonly at: P; readonly ring: readonly P[] }[]; readonly jeep: readonly P[] }
const [mode, ...rest] = process.argv.slice(2)
if (mode === 'ask') {
  const [out, night, seed = '1264', builder = 'sensible', zone = 'woods1@3,3'] = rest as [string, string, string?, string?, string?], isle = await keptIsle(Number(seed), builder)
  let asked: Omit<Asked, 'jeep'> | null = null
  for (const [leg, lay] of legsOfIsle(isle)) {
    if (leg !== zone) continue
    const { level } = lay(), g = level.way!.town.gate, m = level.cellWorldMetres
    asked = {
      name: `island ${seed}, ${zone}`, gate: [g.at.x, g.at.z], into: [g.at.x - Math.sin(g.yaw) * LEG_GATE.inMetres, g.at.z - Math.cos(g.yaw) * LEG_GATE.inMetres],
      walls: level.geometry.colliders.flatMap((c) => (c.id.startsWith('way:wall:') && c.shape.kind === 'wall' ? [[[c.shape.a.x, c.shape.a.z], [c.shape.b.x, c.shape.b.z]] as const] : [])),
      pens: level.animals.filter((a) => a.cells.length > 0).map((a) => { const xs = a.cells.map((c) => c % SITE.width), zs = a.cells.map((c) => Math.floor(c / SITE.width)); return [[Math.min(...xs) * m, Math.min(...zs) * m], [(Math.max(...xs) + 1) * m, (Math.max(...zs) + 1) * m]] as const }),
      pairs: level.prowl!.rounds.filter((r) => r.pen === undefined).map((r) => ({ kind: level.packs.find((p) => p.id === r.pack)!.species, at: [(r.places[0]?.at ?? r.home).x, (r.places[0]?.at ?? r.home).z] as const, ring: r.ring.map((p) => [p.x, p.z] as const) })),
    }
    break
  }
  let act = JSON.parse(readFileSync(night, 'utf8'), restoreNegativeZero) as BreachAct
  const jeep: P[] = [], who = act.breach.jeeps![0]!.looks!.who[0]!
  // His gun comes up after two thirds of a second, and they have him.
  for (let i = 0; i < 75; i++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, ...(i > 20 ? { aim: true } : {}) })
    if (!r.ok || r.state.act !== 'breach') break
    act = r.state
    const n = act.breach.jeeps![0]!, a = act.breach.actors[who as number]!, f = { x: -Math.sin(n.yaw), z: -Math.cos(n.yaw) }, d = { x: a.at.x - n.at.x, z: a.at.z - n.at.z }
    jeep.push([d.z * f.x - d.x * f.z, -(d.x * f.x + d.z * f.z)])
  }
  writeFileSync(out, JSON.stringify({ ...asked!, jeep } satisfies Asked))
} else if (mode === 'draw') {
  const [before, after, out] = rest as [string, string, string], W = 620, H = 470
  const plan = (of: Asked, x0: number, label: string): string => {
    const all = [of.gate, ...of.walls.flat(), ...of.pens.flat()], [x1, z1, x2, z2] = [Math.min(...all.map((p) => p[0])) - 12, Math.min(...all.map((p) => p[1])) - 12, Math.max(...all.map((p) => p[0])) + 12, Math.max(...all.map((p) => p[1])) + 12], k = Math.min(W / (x2 - x1), (H - 40) / (z2 - z1)), at = ([x, z]: P): string => `${(x0 + (x - x1) * k).toFixed(1)},${(36 + (z - z1) * k).toFixed(1)}`
    return [`<text x="${x0 + 6}" y="24" font-size="18">27 ${of.name}: ${label}</text>`,
      ...of.pens.map(([a, b]) => { const [x, y] = at(a).split(',').map(Number) as [number, number]; return `<rect x="${x}" y="${y}" width="${(b[0] - a[0]) * k}" height="${(b[1] - a[1]) * k}" fill="#dfe8d2" stroke="#8aa06a"/>` }),
      ...of.walls.map(([a, b]) => `<polyline points="${at(a)} ${at(b)}" stroke="#333" stroke-width="4" fill="none"/>`),
      `<circle cx="${at(of.gate).split(',')[0]}" cy="${at(of.gate).split(',')[1]}" r="6" fill="#d08a00"/>`, `<polyline points="${at(of.gate)} ${at(of.into)}" stroke="#d08a00" stroke-width="3"/>`,
      ...of.pairs.flatMap((p) => [...(p.ring.length > 1 ? [`<polygon points="${p.ring.map(at).join(' ')}" fill="none" stroke="#c33" stroke-width="1.5" stroke-dasharray="4 3"/>`] : []), `<circle cx="${at(p.at).split(',')[0]}" cy="${at(p.at).split(',')[1]}" r="6" fill="${p.kind === 'dilophosaurus' ? '#7a3fb0' : '#c33'}"/>`])].join('\n')
  }
  const car = (of: Asked, x0: number, label: string): string => {
    const k = 34, at = ([x, z]: P): string => `${(x0 + 250 + x * k).toFixed(1)},${(H + 170 + z * k).toFixed(1)}`
    return [`<text x="${x0 + 6}" y="${H + 24}" font-size="18">18 the one that has found him, to his window: ${label}</text>`, `<rect x="${x0 + 250 - 1.2 * k}" y="${H + 170 - 2.25 * k}" width="${2.4 * k}" height="${4.5 * k}" rx="6" fill="#cfd6dd" stroke="#456"/>`, `<circle cx="${x0 + 250 - 0.44 * k}" cy="${H + 170 + 0.2 * k}" r="6" fill="#06c"/>`,
      `<polyline points="${of.jeep.map(at).join(' ')}" fill="none" stroke="#c33" stroke-width="3"/>`, ...of.jeep.filter((_, i) => i % 5 === 0).map((p) => `<circle cx="${at(p).split(',')[0]}" cy="${at(p).split(',')[1]}" r="3.5" fill="#c33"/>`)].join('\n')
  }
  const [a, b] = [before, after].map((f) => JSON.parse(readFileSync(f, 'utf8')) as Asked) as [Asked, Asked]
  writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2 + 20}" height="${H + 330}" font-family="sans-serif"><rect width="100%" height="100%" fill="#fff"/>\n${plan(a, 4, 'before')}\n${plan(b, W + 16, 'after')}\n${car(a, 4, 'before')}\n${car(b, W + 16, 'after')}\n</svg>\n`)
} else { console.error('ask or draw'); process.exit(1) }
