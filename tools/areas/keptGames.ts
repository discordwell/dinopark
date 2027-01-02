/** Games that players have kept (a folder of `C/games/0451.json.gz`, each a browser's storage as text), for the tools that ask the page something and for those that ask the rules alone: a fault is looked up in the very game it was met in. */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { openZoo, type ZooKept } from '../../src/core/keep/zooKeep.ts'
import type { IsleRun } from '../../src/core/areas/run.ts'
import type { Run } from '../../src/core/running/state.ts'

/** `text`: as the page's own test address takes it up again (`&kept=1`), under the key `store`. */
export interface KeptGame { readonly name: string; readonly where: 'isles' | 'zoos'; readonly store: string; readonly text: string }
type Stands = { readonly at: string; readonly zoo?: ZooKept; readonly isle?: string }

/** `name`: "C451", the player and the picture. */
export function keptGame(dir: string, name: string): KeptGame {
  const [, who, n] = /^([A-Z]+)(\d+)$/.exec(name) ?? [], file = [join(dir, who ?? '', 'games'), join(dir, who ?? '')].map((d) => join(d, `${String(n).padStart(4, '0')}.json.gz`)).find((f) => existsSync(f))
  if (!file) throw new Error(`no game ${name} in ${dir}`)
  const all = JSON.parse(gunzipSync(readFileSync(file)).toString()) as Record<string, string>
  const last = Object.entries(all).filter(([k]) => /^dinopark\.game/.test(k)).map(([, v]) => JSON.parse(v) as { readonly savedAt: number; readonly stands: Stands }).sort((a, b) => b.savedAt - a.savedAt)[0]
  if (!last) throw new Error(`${file} holds no game`)
  const { stands } = last
  return stands.at === 'zoo' ? { name, where: 'zoos', store: 'dinopark.testZoo', text: JSON.stringify(stands.zoo) } : { name, where: 'isles', store: 'dinopark.areas', text: stands.isle! }
}
/** All that lie there, by their names. */
export const keptNames = (dir: string): readonly string[] => readdirSync(dir).sort().flatMap((who) => { const at = existsSync(join(dir, who, 'games')) ? join(dir, who, 'games') : join(dir, who); return readdirSync(at).flatMap((f) => { const m = /^(\d+)\.json\.gz$/.exec(f); return m ? [`${who}${Number(m[1])}`] : [] }).sort((a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, ''))) })
/** The game itself, for the rules. */
export function zooOf(g: KeptGame): Run { const z = g.where === 'zoos' ? openZoo(JSON.parse(g.text) as ZooKept) : null; if (!z) throw new Error(`${g.name} is no zoo that opens`); return z.run }
export function isleOfKept(g: KeptGame): IsleRun { const i = g.where === 'isles' ? openIsle(g.text) : null; if (!i) throw new Error(`${g.name} is no island that opens`); return i.run }
