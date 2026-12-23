/**
 * An island whose animals have been bred with care (`?areas=1&days=16&bred=1`, a look at what comes later, saved nowhere): each
 * pen's is one that some generations and the laboratory come to, so that the day's plan, its cards, the night and its map can
 * all be seen with animals nobody else has.
 */
import { bornCoat, type Genes } from '../data/genes.ts'
import type { Isle } from '../areas/state.ts'

const twice = <T extends string>(c: T): readonly [T, T] => [c, c]
const BRED: readonly Genes[] = [
  { crown: twice('frill'), marking: twice('stripes'), coat: ['moss', 'slate'], temper: twice('fierce') },
  { size: twice('big'), marking: twice('spots'), coat: ['ochre', 'rust'], build: twice('stout') },
  { crown: twice('ruff'), marking: twice('back'), voice: twice('deep') },
  { crown: twice('horns'), marking: twice('mask'), coat: twice('ash'), size: twice('big') },
  { crown: twice('plates'), marking: ['stripes', null], glow: twice('pale') },
  { crown: twice('crest'), marking: twice('stripes'), coat: ['rust', 'sand'], brood: twice('red') },
  { size: twice('small'), marking: twice('spots'), temper: twice('gentle'), voice: twice('high') },
  { crown: ['frill', 'horns'], coat: ['slate', 'ash'], marking: ['spots', 'stripes'], build: twice('lean') },
]
export const wellBred = (isle: Isle): Isle => {
  let i = 0
  return {
    ...isle,
    areas: isle.areas.map((a) => ({
      ...a,
      site: { ...a.site, pens: a.site.pens.map((p) => { const genes = BRED[i++ % BRED.length]!, coat = bornCoat(genes); return { ...p, genes, ...(coat ? { coat } : {}) } }) },
    })),
  }
}
