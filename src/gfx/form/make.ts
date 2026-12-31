/** What is asked for of a cut and what comes back, on the page's own thread or off it (forms.worker.ts). */
import { coarser, type Lists } from './coarser.ts'
import { facing, type Eye } from './facing.ts'
import { laid, laidCoarser, type Field, type Laid } from './laid.ts'

/** `lists`: those of a shadow are empty but for `position`, for it is told by nothing else: one ink all over. `square`: metres on a side of the fields it is to be laid by; `fields`: it is laid already; neither: a cut that is drawn as one. `dot`: metres a dot is of it; 0: whole. `eye`: it is only ever seen from there. */
export interface FormAsk { readonly id: number; readonly lists: Lists; readonly square: number | null; readonly fields: readonly Field[] | null; readonly dot: number; readonly eye: Eye | null; readonly plain: readonly number[] }
export interface FormAnswer { readonly id: number; readonly lists: Lists; readonly fields: readonly Field[] | null }

/** The way each triangle faces. */
function facesOf(p: Float32Array): Float32Array {
  const out = new Float32Array(p.length)
  for (let t = 0; t < p.length; t += 9) {
    const ax = p[t + 3]! - p[t]!, ay = p[t + 4]! - p[t + 1]!, az = p[t + 5]! - p[t + 2]!, bx = p[t + 6]! - p[t]!, by = p[t + 7]! - p[t + 1]!, bz = p[t + 8]! - p[t + 2]!, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1
    for (let k = 0; k < 9; k += 3) { out[t + k] = x / l; out[t + k + 1] = y / l; out[t + k + 2] = z / l }
  }
  return out
}
const told = (l: Lists): Lists => { const n = l.position.length / 3; return l.normal.length ? l : { position: l.position, normal: facesOf(l.position), paint: new Float32Array(n * 4), uv: new Float32Array(n * 2) } }

export function make({ id, lists: given, square, fields, dot, eye, plain }: FormAsk): FormAnswer {
  const lists = told(given), has = new Set(plain), is = (s: number): boolean => has.has(Math.round(s))
  if (square === null && fields === null) { const c = coarser(lists, dot, is); return { id, lists: eye ? facing(c, eye) : c, fields: null } }
  const whole: Laid = fields ? { lists, fields } : laid(lists, square!), out = dot === 0 && !eye ? whole : laidCoarser(whole, dot, is, eye)
  return { id, lists: out.lists, fields: out.fields }
}
