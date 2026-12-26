import type { FindKind } from '../../contract/journey.ts'

/** Where the pieces of each find stand in its own frame, metres [across, before it], and what of them has a body: their radius and how high (journey/finds.ts, view/findsView.ts). */
export const FIND_PLACES = {
  /** The lamp lies with its light toward the way; the pushchair on its side behind it. */
  lamp: { lamp: [0, 0], chair: [-0.9, -1.1] },
  radio: { scale: 0.62 },
  flare: {},
  balloon: { post: [0, 0], bench: [1.9, 0.5], tied: [2.9, 0.5] },
} as const

const small = (radius: number, high: number) => [{ at: [0, 0] as const, radius, high }]
export const FIND_BODIES: Readonly<Record<FindKind, readonly { readonly at: readonly [number, number]; readonly radius: number; readonly high: number }[]>> = {
  lamp: [{ at: [-0.9, -1.1], radius: 0.55, high: 0.9 }],
  radio: [{ at: [0, 0], radius: 0.42, high: 0.7 }],
  flare: [],
  balloon: [{ at: [0, 0], radius: 0.16, high: 7 }, { at: [1.35, 0.5], radius: 0.34, high: 0.9 }, { at: [1.9, 0.5], radius: 0.34, high: 0.9 }, { at: [2.45, 0.5], radius: 0.34, high: 0.9 }],
  // R386, at the lights by a road: as wide as what stands there and does not move.
  bicycle: small(0.45, 0.9), kettle: small(0.4, 0.5), swing: [-0.7, 0.7].flatMap((x) => [-0.6, 0.6].map((z) => ({ at: [x, z] as const, radius: 0.08, high: 2 }))), telephone: small(0.14, 1.1), raincoat: small(0.2, 1.6), telescope: small(0.42, 1.3), easel: small(0.42, 1.6),
  gramophone: small(0.4, 0.6), tap: small(0.3, 0.9), kite: [], brood: [],
}
