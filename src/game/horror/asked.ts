/** Whether the address asks for the night's horror look, `&look=horror` (R242); the plain page never does. */
export const horrorAsked = (search: string = typeof location === 'undefined' ? '' : location.search): boolean => new URLSearchParams(search).get('look') === 'horror'

/** The blood at the edges of a hurt frame under the look: his rule keeps it, dark and pushed out toward the edges (CSS on its canvas). */
export const HURT_IN_THE_DARK = { filter: 'saturate(.7) brightness(.4) contrast(1.1)', transform: 'scale(1.1)' } as const
