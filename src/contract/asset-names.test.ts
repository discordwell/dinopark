/**
 * The asset list is the only way to name an asset. The compiler already refuses an unlisted name
 * passed to `getAsset` or given to an `AssetDef`; this test also catches names hidden from it: a
 * string literal handed to `getAsset` through a cast, an `asset: '...'` in a data table, or a
 * registered asset whose size disagrees with the list.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listAssets } from '../assets/registry.ts'
import { ASSETS, assetSpec, isAssetName } from './asset-names.ts'

const ROOT = join(import.meta.dirname, '..', '..')

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : []
  })
}

const files = [...sources(join(ROOT, 'src')), ...sources(join(ROOT, 'tools'))]

describe('the asset list', () => {
  it('has unique names, positive sizes and a description for each', () => {
    const names = ASSETS.map((a) => a.name)
    expect(new Set(names).size).toBe(names.length)
    for (const a of ASSETS) {
      expect(a.size.every((n) => n > 0), a.name).toBe(true)
      expect(a.what.length, a.name).toBeGreaterThan(10)
    }
  })

  it('names every asset the registry holds, at the listed size', () => {
    const defs = listAssets()
    expect(defs.filter((def) => !isAssetName(def.name)).map((def) => def.name)).toEqual([])
    const off = defs.filter((def) => def.size.some((n, i) => Math.abs(n - (assetSpec(def.name).size[i] ?? 0)) > 1e-9))
    expect(off.map((def) => `${def.name}: registered ${def.size.join(' x ')}, listed ${assetSpec(def.name).size.join(' x ')}`)).toEqual([])
  })

  it('names every asset the code asks for by a literal', () => {
    const asked: { file: string; name: string }[] = []
    const patterns = [/getAsset\(\s*['"`]([^'"`]+)['"`]/g, /\basset:\s*['"]([a-z][\w.-]*)['"]/g]
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const pattern of patterns) for (const m of text.matchAll(pattern)) if (m[1]) asked.push({ file: relative(ROOT, file), name: m[1] })
    }
    expect(asked.length).toBeGreaterThan(0)
    expect(asked.filter((a) => !isAssetName(a.name))).toEqual([])
  })
})
