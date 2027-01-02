/** How strong a selector of style is, for the tests and for tools/areas/deadRules.ts, which puts this very function into the page: it has to stand by itself. Ids, classes, elements; inside :is, :not and :has the strongest counts, inside :where nothing. */
export type Strength = readonly [ids: number, classes: number, elements: number]
export function strengthOf(selector: string): Strength {
  const split = (s: string): string[] => { const out: string[] = []; let deep = 0, from = 0; for (let i = 0; i <= s.length; i++) { if (i === s.length || (s[i] === ',' && !deep)) { out.push(s.slice(from, i).trim()); from = i + 1 } else deep += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0 } return out }
  const of = (sel: string): [number, number, number] => {
    let s = sel, out: [number, number, number] = [0, 0, 0]
    const add = (x: readonly number[]): void => { out = [out[0] + x[0]!, out[1] + x[1]!, out[2] + x[2]!] }
    for (let m = /:(is|not|has|where)\(/.exec(s); m; m = /:(is|not|has|where)\(/.exec(s)) {
      let deep = 1, i = m.index + m[0].length
      for (; i < s.length && deep; i++) deep += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0
      if (m[1] !== 'where') add(split(s.slice(m.index + m[0].length, i - 1)).map(of).reduce((a, b) => { const k = [0, 1, 2].find((n) => a[n] !== b[n]); return k !== undefined && a[k]! < b[k]! ? b : a }))
      s = `${s.slice(0, m.index)}${s.slice(i)}`
    }
    add([(s.match(/#[\w-]+/g) ?? []).length, (s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!:)[\w-]+/g) ?? []).length, (s.replace(/\[[^\]]*\]|[.#]|::?[\w-]+/g, (x) => (x === '.' || x === '#' ? ' .' : ' ')).match(/(?<![.\w-])[a-z][\w-]*/gi) ?? []).length + (s.match(/::[\w-]+/g) ?? []).length])
    return out
  }
  return of(selector)
}
/** Whether the first is the weaker; of two as strong the later one in the style is in force. */
export const isWeaker = (a: Strength, b: Strength): boolean => { const k = [0, 1, 2].find((n) => a[n] !== b[n]); return k !== undefined && a[k]! < b[k]! }
