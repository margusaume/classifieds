import 'server-only'
import type { Lang } from './i18n'

const SUBJECT: Record<Lang, string> = {
  et: 'Sinu sisselogimise link',
  ru: 'Ваша ссылка для входа',
  en: 'Your login link',
}
const BODY: Record<Lang, (url: string, site: string) => string> = {
  et: (u, s) => `Tere!\n\nLogi ${s} keskkonda sisse sellel lingil (kehtib 15 minutit):\n${u}\n\nKui sa ei küsinud linki, võid selle kirja kustutada.`,
  ru: (u, s) => `Здравствуйте!\n\nВойдите на ${s} по этой ссылке (действует 15 минут):\n${u}\n\nЕсли вы не запрашивали ссылку, просто удалите это письмо.`,
  en: (u, s) => `Hello!\n\nLog in to ${s} with this link (valid for 15 minutes):\n${u}\n\nIf you did not ask for it, you can delete this e-mail.`,
}

/** Sender for every site in this app (add-on sites too): kuuluta.ee is the domain verified in Resend.
 *  Not a secret, so it lives here, not in Railway variables. */
export const MAIL_FROM = 'kuuluta.ee <noreply@kuuluta.ee>'

export const mailConfigured = () => !!process.env.RESEND_API_KEY

/** Plain-text e-mail through Resend. Throws when mail is not configured or Resend refuses. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured()) throw new Error('mail not configured')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: MAIL_FROM, to, subject, text }),
  })
  if (!r.ok) throw new Error(`resend ${r.status}`)
}

/** Sends the login link. Throws when mail is not configured or Resend refuses. */
export async function sendLoginMail(to: string, url: string, lang: Lang, siteName: string) {
  await sendMail(to, SUBJECT[lang], BODY[lang](url, siteName))
}
