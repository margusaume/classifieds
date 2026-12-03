import 'server-only'

/** SMS provider is not chosen yet (Messente is the likely Baltic pick). Until then only demo mode
 *  (AUTH_DEMO=1) can verify phones: the code is shown on screen instead of being sent. */
export const smsConfigured = () => false

export async function sendSms(_to: string, _text: string): Promise<void> {
  throw new Error('sms not configured')
}

/** Normalises to +<country><number>. Estonian numbers without a prefix get +372. */
export function normalisePhone(raw: string): string | null {
  let p = raw.replace(/[\s\-().]/g, '')
  if (p.startsWith('00')) p = '+' + p.slice(2)
  if (!p.startsWith('+')) p = '+372' + p
  return /^\+\d{7,15}$/.test(p) ? p : null
}

/** "+37251234567" → "+372 5123 4567" for display. */
export function formatPhone(p: string): string {
  const m = /^\+(372|371|370)(\d+)$/.exec(p)
  if (!m) return p
  return `+${m[1]} ${m[2].replace(/(\d{4})(?=\d)/g, '$1 ')}`.trim()
}
