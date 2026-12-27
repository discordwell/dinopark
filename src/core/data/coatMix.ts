/**
 * A coat is one of the six paints (FB_PLAYERS.coats) or, for an animal hatched on the island, two: its body and its
 * back, written 'moss+rust', with nothing on a side that is as nature made it ('+rust'). R278.
 */
export interface CoatParts { readonly body: string | null; readonly back: string | null }

export function coatParts(coat: string | null | undefined): CoatParts {
  if (!coat) return { body: null, back: null }
  const at = coat.indexOf('+')
  return at < 0 ? { body: coat, back: coat } : { body: coat.slice(0, at) || null, back: coat.slice(at + 1) || null }
}

/** The one way each coat is written; undefined for an animal with no paint on it. */
export const coatOf = ({ body, back }: CoatParts): string | undefined => (body === back ? body ?? undefined : `${body ?? ''}+${back ?? ''}`)

export const isMixed = (coat: string | null | undefined): boolean => { const p = coatParts(coat); return p.body !== p.back }

/** Painting an animal of two colours paints its body: what it has from its other parent stays on its back. With no paint, '', all of it is to be as it came. */
export const repainted = (coat: string | null | undefined, paint: string): string => (paint && isMixed(coat) ? coatOf({ body: paint, back: coatParts(coat).back })! : paint)
