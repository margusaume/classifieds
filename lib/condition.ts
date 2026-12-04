/** Categories with their own condition field (tyres/rims, phones) derive the listing's general
 *  `condition` from it, so the post form doesn't ask the same thing twice. */
export const CONDITION_FROM: Record<string, Record<string, string>> = {
  condition_tr: { new: 'new', used: 'used' },
  phone_condition: { new: 'new', like_new: 'like_new', good: 'used', fair: 'used', damaged: 'for_parts' },
}
