/**
 * Shapes (R337): how a value of the game is written into a save and read out of one that another version may have written.
 *
 * A shape names every field of its type, and the compiler sees to it that it does: a field added to a type, renamed in it or
 * taken away does not compile until its shape says so. What a file has that today's type has not is dropped; what it lacks is
 * the shape's to answer for:
 *
 *   later(shape, v)   the game has not always had this field: a file without it, or with something else in it, gets `v`
 *   maybe(shape)      an optional field: without it, or with something else in it, it is absent
 *   list(shape, name) a thing in the list that cannot be read is left out; with a name, the reading hears of it (`Reading.lost`)
 *   anything else     must be there: without it the thing it belongs to cannot be read
 *
 * So a new field of an existing type is `later` or `maybe` (old.test.ts opens old files and fails on one that is neither). For what neither
 * can say (a field that was renamed, or means something else now) a thing takes a second word: `thing({ ... }, (raw, from) => raw)`.
 */

/** What a reading knows as it goes, and what it is told. */
export interface Reading {
  /** The `KEPT` (keep.ts) of the version that wrote it. */
  readonly from: number
  /** A member of a list that has a name (`list(of, name)`) could not be read: what it was, whole. */
  lost(name: string, raw: unknown): void
}
/** For what no file is behind. */
export const TODAY: Reading = { from: Infinity, lost: () => {} }

export interface Shape<T> {
  /** What it is made of, in short: two shapes that read the same files say the same. */
  readonly is: string
  /** Throws `Unread` when it is not there. */
  read(raw: unknown, on: Reading): T
  /** Plain data, for JSON. */
  write(value: T): unknown
}
/** Of a field that may be absent. */
export interface Maybe<T> extends Shape<T | undefined> {
  readonly maybe: true
}

export class Unread extends Error {}
const unread = (is: string, raw: unknown): never => {
  throw new Unread(`${JSON.stringify(raw)?.slice(0, 60) ?? 'nothing'} is no ${is}`)
}

const plain = <T>(is: string, test: (raw: unknown) => boolean): Shape<T> => ({ is, read: (raw) => (test(raw) ? (raw as T) : unread(is, raw)), write: (v) => v })
export const num: Shape<number> = plain('number', (r) => typeof r === 'number' && Number.isFinite(r))
export const str: Shape<string> = plain('text', (r) => typeof r === 'string')
export const bool: Shape<boolean> = plain('yes or no', (r) => typeof r === 'boolean')

/** One of these and nothing else. */
export function oneOf<const T extends string | number>(...of: readonly T[]): Shape<T> {
  const all = new Set<unknown>(of)
  return plain(of.join('|'), (r) => all.has(r))
}
/** One of a type's names, each written once: `namesOf<'a' | 'b'>({ a: 1, b: 1 })` does not compile with one missing. A table of the game's by those names does as well. */
export const namesOf = <T extends string>(all: Readonly<Record<T, unknown>>): Shape<T> => oneOf(...(Object.keys(all) as T[]))

export const orNull = <T>(of: Shape<T>): Shape<T | null> => ({ is: `${of.is} or null`, read: (raw, on) => (raw === null ? null : of.read(raw, on)), write: (v) => (v === null ? null : of.write(v)) })

export function later<T>(of: Shape<T>, otherwise: T | (() => T)): Shape<T> {
  const value = (): T => (typeof otherwise === 'function' ? (otherwise as () => T)() : otherwise)
  return {
    is: `${of.is}, later`,
    read(raw, on) {
      if (raw === undefined) return value()
      try { return of.read(raw, on) } catch { return value() }
    },
    write: (v) => of.write(v),
  }
}
export const maybe = <T>(of: Shape<T>): Maybe<T> => ({
  maybe: true,
  is: `${of.is}, maybe`,
  read(raw, on) {
    if (raw === undefined || raw === null) return undefined
    try { return of.read(raw, on) } catch { return undefined }
  },
  write: (v) => (v === undefined ? undefined : of.write(v)),
})
/** `true` or absent. */
export const flag: Maybe<true> = maybe(plain<true>('yes', (r) => r === true))
/** A field that is worked out or lent, and no part of a save. */
export const notKept: Maybe<never> = { maybe: true, is: 'not kept', read: () => undefined, write: () => undefined }

const array = (raw: unknown, is: string): readonly unknown[] => (Array.isArray(raw) ? raw : unread(is, raw))
export function list<T>(of: Shape<T>, name?: string): Shape<T[]> {
  const is = `[${of.is}]`
  return {
    is,
    read: (raw, on) => array(raw, is).flatMap((r) => {
      try { return [of.read(r, on)] } catch { if (name) on.lost(name, r); return [] }
    }),
    write: (v) => v.map((x) => of.write(x)),
  }
}
/** A thing written with what it is worth today, $M, for the version that has no such thing any more (`worthOf`). */
export const priced = <T>(of: Shape<T>, m: (v: T) => number): Shape<T> => ({ ...of, write: (v) => ({ ...(of.write(v) as object), worthM: m(v) }) })
export const worthOf = (raw: unknown): number => { const m = (raw as { worthM?: unknown } | null)?.worthM; return typeof m === 'number' && m > 0 ? m : 0 }
/** A list whose members stand by their places: with one of them unread it is no use. */
export function whole<T>(of: Shape<T>): Shape<T[]> {
  const is = `[${of.is}] whole`
  return { is, read: (raw, on) => array(raw, is).map((r) => of.read(r, on)), write: (v) => v.map((x) => of.write(x)) }
}
/** Numbers by their places, some of which nobody has written to yet: they count as nothing. */
export const counts: Shape<number[]> = { is: '[number or nothing] whole', read: (raw, on) => array(raw, 'counts').map((n) => (n === null ? 0 : num.read(n, on))), write: (v) => Array.from(v, (n) => n ?? 0) }
export const pair = <A, B>(a: Shape<A>, b: Shape<B>): Shape<readonly [A, B]> => ({
  is: `(${a.is}, ${b.is})`,
  read: (raw, on) => { const r = array(raw, 'pair'); return [a.read(r[0], on), b.read(r[1], on)] },
  write: ([x, y]) => [a.write(x), b.write(y)],
})
/** A map, written as its pairs in their order. */
export const mapOf = <K, V>(key: Shape<K>, value: Shape<V>): Shape<Map<K, V>> => {
  const pairs = list(pair(key, value))
  return { is: `map ${pairs.is}`, read: (raw, on) => new Map(pairs.read(raw, on)), write: (v) => pairs.write([...v]) }
}
/** A record whose names are not a type's own fields: numbers, or some of a set of names. */
export const recordOf = <K extends string | number, V>(key: Shape<K>, value: Shape<V>): Shape<Partial<Record<K, V>>> => ({
  is: `{${key.is}: ${value.is}}`,
  read(raw, on) {
    const out: Partial<Record<K, V>> = {}
    for (const [k, v] of Object.entries(fields(raw))) {
      try { out[key.read(k, on)] = value.read(v, on) } catch { /* a name or a value of another version's */ }
    }
    return out
  },
  write: (v) => Object.fromEntries((Object.entries(v) as [string, V][]).map(([k, x]) => [k, value.write(x)])),
})
/** A name that is a number: what an object's own keys are to JSON. */
export const digits: Shape<number> = { is: 'digits', read: (raw) => (typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : unread('digits', raw)), write: String }

const fields = (raw: unknown): Readonly<Record<string, unknown>> => (typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : unread('thing', raw))

/** A shape for every field of T: `maybe` for those its type lets be absent, and for no other. */
export type Fields<T> = { readonly [K in keyof T]-?: Record<never, never> extends Pick<T, K> ? Maybe<Exclude<T[K], undefined>> : Shape<T[K]> }
/** `was`: what an older version wrote, put into today's words before it is read. */
export function thing<T extends object>(of: Fields<T>, was: (raw: Readonly<Record<string, unknown>>, from: number) => Readonly<Record<string, unknown>> = (raw) => raw): Shape<T> {
  const all = Object.entries(of) as [string, Shape<unknown>][]
  return {
    is: `{${all.map(([k, s]) => `${k}: ${s.is}`).join('; ')}}`,
    read(raw, on) {
      const r = was(fields(raw), on.from), out: Record<string, unknown> = {}
      for (const [k, s] of all) {
        let v: unknown
        try { v = s.read(r[k], on) } catch (e) { throw e instanceof Unread ? new Unread(`${k}: ${e.message}`) : e }
        if (v !== undefined) out[k] = v
      }
      return out as T
    },
    write(value) {
      const out: Record<string, unknown> = {}
      for (const [k, s] of all) { const v = s.write((value as Record<string, unknown>)[k]); if (v !== undefined) out[k] = v }
      return out
    },
  }
}
/** A thing written as its values alone, in this order: for one of which a save has many. A field more goes at the end. */
export const asRow = <T extends object>(of: Shape<T>, names: readonly (keyof T & string)[]): Shape<T> => ({
  is: `(${names.join(', ')}) of ${of.is}`,
  read: (raw, on) => { const r = array(raw, of.is); return of.read(Object.fromEntries(names.map((k, i) => [k, r[i]])), on) },
  write: (v) => { const w = of.write(v) as Record<string, unknown>; return names.map((k) => w[k]) },
})
/** One of several things, told apart by the field `by`. */
export function either<By extends string, T extends { readonly [K in By]: string }>(by: By, of: { readonly [N in T[By]]: Shape<Extract<T, { readonly [K in By]: N }>> }): Shape<T> {
  const all = of as unknown as Readonly<Record<string, Shape<T>>>
  const shapeOf = (n: unknown): Shape<T> => (typeof n === 'string' && Object.hasOwn(all, n) ? all[n]! : unread(Object.keys(all).join('|'), n))
  return {
    is: Object.entries(all).map(([n, s]) => `${n} ${s.is}`).join(' or '),
    read: (raw, on) => shapeOf(fields(raw)[by]).read(raw, on),
    write: (v) => shapeOf(v[by]).write(v),
  }
}

// ---------------------------------------------------------------- a value for every square of a site

/** Values as "value*count" runs: a site's 600 squares are mostly the same few. */
export function runs(values: ArrayLike<number | string>): string {
  const out: string[] = []
  for (let i = 0; i < values.length;) {
    let n = 1
    while (values[i + n] === values[i]) n++
    out.push(n > 1 ? `${values[i]}*${n}` : String(values[i]))
    i += n
  }
  return out.join(' ')
}
const unrun = (raw: unknown, length: number): string[] => {
  const out = str.read(raw, TODAY).split(' ').flatMap((r) => { const [v, n] = r.split('*'); return Array.from({ length: n ? Math.min(Number(n), length + 1) : 1 }, () => v!) })
  return out.length === length ? out : unread(`${length} squares`, `${out.length} of them`)
}
type Cells = Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Int16Array<ArrayBuffer>
/** A number for every square. */
export const cellsOf = <A extends Cells>(Kind: { from(values: number[]): A }, length: number): Shape<A> => ({
  is: `${length} numbers`,
  read: (raw) => Kind.from(unrun(raw, length).map((v) => (Number.isInteger(Number(v)) ? Number(v) : unread('number', v)))),
  write: runs,
})
/** One of these names for every square. */
export const namedCells = <T extends string>(of: Shape<T>, length: number): Shape<T[]> => ({ is: `${length} of ${of.is}`, read: (raw, on) => unrun(raw, length).map((v) => of.read(v, on)), write: runs })
