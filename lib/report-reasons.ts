export const REASONS = ['scam', 'wrong_category', 'sold', 'offensive', 'duplicate', 'other'] as const
export type Reason = (typeof REASONS)[number]
