/** Where the pieces of each find stand in its own frame, metres [across, before it], and what of them has a body: their radius and how high (journey/finds.ts, view/findsView.ts). */
export const FIND_PLACES = {
  /** The lamp lies with its light toward the way; the pushchair on its side behind it. */
  lamp: { lamp: [0, 0], chair: [-0.9, -1.1] },
  radio: { scale: 0.62 },
  flare: {},
  balloon: { post: [0, 0], bench: [1.9, 0.5], tied: [2.9, 0.5] },
} as const

export const FIND_BODIES: Readonly<Record<'lamp' | 'radio' | 'flare' | 'balloon', readonly { readonly at: readonly [number, number]; readonly radius: number; readonly high: number }[]>> = {
  lamp: [{ at: [-0.9, -1.1], radius: 0.55, high: 0.9 }],
  radio: [{ at: [0, 0], radius: 0.42, high: 0.7 }],
  flare: [],
  balloon: [{ at: [0, 0], radius: 0.16, high: 7 }, { at: [1.35, 0.5], radius: 0.34, high: 0.9 }, { at: [1.9, 0.5], radius: 0.34, high: 0.9 }, { at: [2.45, 0.5], radius: 0.34, high: 0.9 }],
}
