/** Whether the address asks for the night's horror look, `&look=horror` (R242); the plain page never does. */
export const horrorAsked = (search: string = typeof location === 'undefined' ? '' : location.search): boolean => new URLSearchParams(search).get('look') === 'horror'
