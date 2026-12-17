/**
 * Unit `park-screens`. A small picture for each palette entry, drawn as inline SVG: pens carry their
 * species' colour from the plan, the rest a plain line drawing of the part.
 */
import type { BuilderTool } from '../../contract/view.ts'
import { FENCE_LOOK, PLAN_COLOUR, SPECIES_COLOUR } from '../../core/data/planLook.ts'

const svg = (body: string): string =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#123849" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

const MONOGRAM = { gallimimus: 'Ga', stegosaurus: 'St', triceratops: 'Tr', diplodocus: 'Dp', dilophosaurus: 'Di', velociraptor: 'Ve', tyrannosaurus: 'Ty' } as const

const BUILDING = {
  visitorCenter: '<path d="M3 19h18M5 19v-5a7 7 0 0 1 14 0v5M12 7V4"/><path d="M9 19v-3h6v3"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5-9V3"/><path d="M7.5 14h9"/>',
  bunker: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12h6"/>',
  strongpoint: '<circle cx="12" cy="12" r="8.5"/><path d="M9 8v8M15 8v8M9 12h6"/>',
} as const

/** The inline SVG for `tool`. */
export function glyph(tool: BuilderTool): string {
  switch (tool.tool) {
    case 'pen': {
      const colour = SPECIES_COLOUR[tool.species]
      return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="${PLAN_COLOUR.paddock}" stroke="#123849" stroke-width="1.5"/><circle cx="12" cy="12" r="7.5" fill="${colour}"/><text x="12" y="15.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif" fill="#fff">${MONOGRAM[tool.species]}</text></svg>`
    }
    case 'building':
      return svg(BUILDING[tool.building])
    case 'tier': {
      const look = FENCE_LOOK[tool.tier]
      const inner = look.inner ? `<rect x="7" y="7" width="10" height="10" stroke="${look.inner}" stroke-width="1.2"/>` : ''
      return `<svg class="ic" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" fill="${PLAN_COLOUR.paddock}" stroke="${look.colour}" stroke-width="${Math.min(5, look.width)}"/>${inner}</svg>`
    }
    case 'walk':
      return svg('<path d="M4 20c4-1 3-6 8-8s4-7 8-8" stroke-width="6"/><path d="M4 20c4-1 3-6 8-8s4-7 8-8" stroke="#ffe2ad" stroke-width="3.2"/>')
    case 'view':
      return tool.kind === 'platform'
        ? svg('<path d="M4 10l8-5 8 5z" fill="#2ec4c7"/><path d="M6 10v8M18 10v8M4 18h16"/>')
        : svg('<path d="M3 13h18M5 13v6M19 13v6M8 13V9h8v4"/><path d="M12 5v4" stroke="#ffb928"/>')
    case 'glass':
      return svg('<path d="M4 19V11a8 8 0 0 1 16 0v8" stroke="#107e96"/><path d="M8 19v-7M12 19V7M16 19v-7" stroke="#107e96" stroke-width="1"/><path d="M3 19h18"/>')
    case 'station':
      return svg('<path d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z" fill="#148363"/>')
    case 'tunnel':
      return svg('<path d="M3 9h18" stroke-dasharray="2 2"/><path d="M6 20v-5a6 6 0 0 1 12 0v5"/><path d="M3 20h18"/>')
    case 'remove':
      return svg('<path d="M6 6l12 12M18 6L6 18" stroke="#ed4034" stroke-width="2.2"/>')
    case 'inspectPen':
      return svg('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5" stroke-width="2.4"/>')
    case 'inspect':
      return svg('<path d="M6 3l12 9-5.5 1 3 6.5-2.6 1.2-3-6.5L6 18z" fill="#123849" stroke="none"/>')
  }
}
