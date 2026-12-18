/**
 * Unit `park-screens`. What the builder says about a pen in a line (the hover) and on its card (a click),
 * and where the near seat's wrench stands on its fence: plain HTML from the view, no DOM.
 */
import { escapeMark } from './danger.ts'
import type { BuilderView, PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK, SPECIES_COLOUR } from '../../core/data/planLook.ts'
import { SPECIES } from '../../core/data/species.ts'
import { ANIMAL_BARS } from '../../core/data/advisor.ts'
import { penLabel } from '../../core/view/builderView.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { esc } from './panels.ts'

/** The plant-eater nearest a hungry predator's pen: what it smells. */
function preyOf(v: BuilderView, pen: PenPlan): string | null {
  const mid = (p: PenPlan) => ({ x: p.x + p.span / 2, z: p.z + p.span / 2 })
  const at = mid(pen)
  const near = v.pens
    .filter((p) => p.pen !== pen.pen && SPECIES[p.species].builder.diet === 'herb')
    .map((p) => ({ p, d: Math.hypot(mid(p).x - at.x, mid(p).z - at.z) }))
    .sort((a, b) => a.d - b.d)[0]
  return near ? SPECIES[near.p.species].name.toLowerCase() : null
}

/** A pen's hunger with what feeds it, or nothing. */
function hungerLine(v: BuilderView, pen: PenPlan): string {
  const prey = pen.hungry ? preyOf(v, pen) : null
  return prey ? `<span class="warn">Hungry: smells the ${esc(prey)}</span>` : ''
}

/**
 * R39: the defect the near seat found, mended, said beside the wrench drawn on its fence (fourth stranger: the
 * wrench said only the pen's name on hover and nothing on a click).
 */
export function mendLine(pen: PenPlan): string {
  return pen.defectFound ? '<span class="dp-mended"><i></i>Weak post mended</span>' : ''
}

/** A pen no viewing point sees: what its closed eye on the map means, said on hover. */
const unseenLine = (pen: PenPlan) => (pen.unseen ? '<span class="warn">No viewing point sees it</span>' : '')

/** A pen in a line: its animal and number, its hunger with what feeds it, a mended defect, and whether guests see it. */
export function penLine(v: BuilderView, pen: PenPlan): string {
  const more = [unseenLine(pen), hungerLine(v, pen), mendLine(pen)].filter((l) => l !== '')
  return `<b>${esc(SPECIES[pen.species].name)}</b> ${penLabel(pen.pen)}${more.map((l) => `<br>${l}`).join('')}`
}

/** The two bars' words above the animals' tiles, each beside a bar of its colour. */
export function barLegend(): string {
  return `<div class="dp-legend"><span class="aw"><i></i>${ANIMAL_BARS.awe}</span><span class="me"><i></i>${ANIMAL_BARS.menace}</span></div>`
}

/** A pen's card: its animal's picture, name and number, what it draws and how it escapes (each bar named, R94), its hunger and a mended defect. */
export function penCard(v: BuilderView, pen: PenPlan): string {
  const s = SPECIES[pen.species]
  const pip = (cls: string, of: number, word: string) => `<span class="${cls}"><i><b style="width:${(Math.min(10, of) * 10).toFixed(0)}%"></b></i><small>${word}</small></span>`
  return `<div class="dp-pen" style="border-color:${SPECIES_COLOUR[pen.species]}">${glyph({ tool: 'pen', species: pen.species })}<div><div><b>${esc(s.name)}</b> ${penLabel(pen.pen)}</div><span class="mt">${pip('aw', s.builder.awe, ANIMAL_BARS.awe)}${pip('me', s.builder.menace, ANIMAL_BARS.menace)}</span>${escapeMark(pen)}${hungerLine(v, pen)}${mendLine(pen)}</div></div>`
}

/**
 * R39: the middle of the pen's fence side that faces the seat, where a defect it found is mended, just
 * inside the fence so a hover or a click on the wrench is on the pen and says what it is.
 */
export function mendAt(pen: PenPlan, seat: { readonly x: number; readonly z: number } | undefined): { x: number; z: number } {
  const mid = { x: pen.x + pen.span / 2, z: pen.z + pen.span / 2 }
  if (!seat) return mid
  const dx = seat.x - mid.x
  const dz = seat.z - mid.z
  const out = pen.span / 2 - PLAN_LOOK.mendInside
  return Math.abs(dx) >= Math.abs(dz) ? { x: mid.x + Math.sign(dx) * out, z: mid.z } : { x: mid.x, z: mid.z + Math.sign(dz) * out }
}
