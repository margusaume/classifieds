export const MAX_PHOTOS = 12

/** Public URL of an upload. `s` = small (card thumbnail), `l` = large (listing page). */
export const photoUrl = (id: string, size: 's' | 'l' = 'l') => `/p/${id}-${size}.webp`

/** Card thumbnail for a stored listing photo URL; other URLs (external, seed) pass through. */
export const thumbUrl = (url: string) => url.replace(/^(\/p\/[0-9a-f-]{36})-l\.webp$/, '$1-s.webp')
