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

export const mailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM)

/** Sends the login link through Resend. Throws when mail is not configured or Resend refuses. */
export async function sendLoginMail(to: string, url: string, lang: Lang, siteName: string) {
  if (!mailConfigured()) throw new Error('mail not configured')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject: SUBJECT[lang], text: BODY[lang](url, siteName) }),
  })
  if (!r.ok) throw new Error(`resend ${r.status}`)
}
