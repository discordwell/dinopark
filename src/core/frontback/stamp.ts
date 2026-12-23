/**
 * The rules' stamp: a short fingerprint of every table in src/core/data/frontBack.ts and of the rules'
 * edition (FB_RULES_EDITION). A saved run carries the stamp it was made under; a load under another
 * stamp is a run from older rules, which the screen says in plain words instead of replaying clicks the
 * rules may now refuse. The scripted players' own numbers and the default names are not rules and are
 * left out.
 */
import * as TABLES from '../data/frontBack.ts'
import * as COASTER from '../data/coaster.ts'
import * as GONDOLA from '../data/gondola.ts'

const NOT_RULES = new Set(['FB_PLAYERS', 'ANIMAL_NAMES'])

/** FNV-1a over a JSON text, as eight hex digits. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** The stamp of a set of tables (the module's own by default), keys in a fixed order. */
export function stampOf(tables: Readonly<Record<string, unknown>> = { ...TABLES, ...GONDOLA, ...COASTER }): string {
  const keys = Object.keys(tables).filter((k) => !NOT_RULES.has(k)).sort()
  return fnv1a(JSON.stringify(keys.map((k) => [k, tables[k]])))
}

/** The stamp of the rules this build plays. */
export const FB_RULES_STAMP = stampOf()

/** Whether a run saved under `stamp` plays under this build's rules. */
export const sameRules = (stamp: string | undefined): boolean => stamp === FB_RULES_STAMP
