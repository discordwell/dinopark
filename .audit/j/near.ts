import { readFileSync } from 'node:fs'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
const [f, X, Z, R] = process.argv.slice(2), x = Number(X), z = Number(Z), r = Number(R ?? 9)
const j = JSON.parse(readFileSync(f!, 'utf8')), act = j.act?.level ? j.act : j
const d = (p: any): number => Math.hypot(p.x - x, p.z - z)
for (const e of breachScenery(act.level, act.park, act.risk).entities) if (d(e.at) < r) console.log('scenery', d(e.at).toFixed(1), e.key, e.asset, e.at.x.toFixed(1), e.at.z.toFixed(1), e.length ?? '', e.variant ?? '')
for (const e of breachView({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: x - 8, z }, jeep: undefined, underground: null, inside: null } } }, []).entities) if (d(e.at) < r) console.log('frame', d(e.at).toFixed(1), e.key, e.asset)
const walk = (v: any, path: string): void => { if (Array.isArray(v)) v.forEach((q, i) => walk(q, `${path}[${i}]`)); else if (v && typeof v === 'object') { for (const k of ['at', 'center']) if (v[k] && typeof v[k].x === 'number' && d(v[k]) < r) console.log('level', d(v[k]).toFixed(1), path, JSON.stringify(v).slice(0, 170)); for (const [k, q] of Object.entries(v)) walk(q, `${path}.${k}`) } }
walk(act.level, '')
