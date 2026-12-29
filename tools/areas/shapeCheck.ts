/** Holds shape.ts to what it promises: each line under an expect-error is one the compiler must refuse. */
import type { Conversion, Kind, NightForm, NightThing, Sources } from './shape.ts'

const form: NightForm = { draws: 'the day\'s own', bodies: () => [] }
declare const whole: Conversion
const { 'garden.hedge': _hedge, ...withoutHedge } = whole, { station: _hut, ...withoutHut } = whole
// @ts-expect-error a garden piece with no night version
export const a: Conversion = withoutHedge
// @ts-expect-error a building with no night version
export const b: Conversion = withoutHut
// @ts-expect-error a form that wants to move its thing
export const c: NightForm = { ...form, at: { x: 0, z: 0 } }
declare const sources: Sources
const { decor: _decor, ...withoutDecor } = sources
// @ts-expect-error a field of the park nobody has answered for
export const d: Sources = withoutDecor
// @ts-expect-error a night thing that is of nothing
export const e: NightThing = { at: { x: 0, z: 0 }, turn: 0, size: 1, form }
export const kinds: readonly Kind[] = ['pen', 'staff', 'garden.statue', 'heart.barn', 'station']
