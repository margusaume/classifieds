'use server'
import { randomInt } from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { q } from '@/lib/db'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { allow } from '@/lib/rate'
import { mailConfigured, sendLoginMail } from '@/lib/mail'
import { formatPhone, normalisePhone, sendSms, smsConfigured } from '@/lib/sms'
import {
  clientIp, endSession, getUser, isAuthDemo, isEmail, newToken, origin, safeNext, sha256, startSession, userForEmail,
} from '@/lib/auth'

export type LoginState = { error?: string; sentTo?: string; demoUrl?: string }

export async function requestLogin(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const { lang, site } = await getContext()
  const email = String(fd.get('email') ?? '').trim().toLowerCase()
  if (!isEmail(email)) return { error: t(lang, 'err_email') }
  const ip = await clientIp()
  if (!(await allow(`login:e:${email}`, 5, 3600)) || (ip && !(await allow(`login:ip:${ip}`, 20, 3600)))) {
    return { error: t(lang, 'err_rate') }
  }
  const token = newToken()
  await q(`insert into login_tokens (token_hash, email, next_path, ip, expires_at)
           values ($1, $2, $3, $4, now() + interval '15 minutes')`,
    [sha256(token), email, safeNext(fd.get('next')), ip])
  const o = await origin()
  // The link is built from the request host: only hosts we serve may appear in an e-mail.
  const host = new URL(o).hostname
  const { sites, isDemoHost } = await getContext()
  const known = host === 'localhost' || host.endsWith('.up.railway.app') || sites.some(s => s.domains.includes(host))
  if (!known) return { error: t(lang, 'err_generic') }
  const url = `${o}/sisene/kinnita?t=${token}`
  if (mailConfigured()) {
    try { await sendLoginMail(email, url, lang, site.name) } catch (e) {
      console.error('login mail failed', (e as Error).message)
      return { error: t(lang, 'err_mail') }
    }
    return { sentTo: email }
  }
  if (isAuthDemo() && isDemoHost) return { sentTo: email, demoUrl: url }
  return { error: t(lang, 'err_mail') }
}

/** POST from the confirm page (not the e-mailed GET), so link scanners cannot use up the token. */
export async function confirmLogin(fd: FormData) {
  const token = String(fd.get('t') ?? '')
  const [row] = await q<{ email: string; next_path: string | null }>(
    `update login_tokens set used_at = now()
      where token_hash = $1 and used_at is null and expires_at > now()
      returning email, next_path`, [sha256(token)])
  if (!row) redirect('/sisene?viga=link')
  await startSession(await userForEmail(row.email))
  redirect(safeNext(row.next_path))
}

export async function logout() {
  await endSession()
  redirect('/')
}

export type FormState = { error?: string; ok?: boolean; demoCode?: string; codeSentTo?: string }

export async function saveName(_prev: FormState, fd: FormData): Promise<FormState> {
  const { lang } = await getContext()
  const u = await getUser()
  if (!u) return { error: t(lang, 'err_generic') }
  const name = String(fd.get('name') ?? '').trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 60) return { error: t(lang, 'err_name') }
  await q('update users set name = $2 where id = $1', [u.id, name])
  revalidatePath('/minu')
  return { ok: true }
}

export async function sendPhoneCode(_prev: FormState, fd: FormData): Promise<FormState> {
  const { lang, isDemoHost } = await getContext()
  const demo = isAuthDemo() && isDemoHost
  const u = await getUser()
  if (!u) return { error: t(lang, 'err_generic') }
  const phone = normalisePhone(String(fd.get('phone') ?? ''))
  if (!phone) return { error: t(lang, 'err_phone') }
  if (!smsConfigured() && !demo) return { error: t(lang, 'err_sms') }
  if (!(await allow(`sms:u:${u.id}`, 5, 3600)) || !(await allow(`sms:p:${phone}`, 5, 3600))) {
    return { error: t(lang, 'err_rate') }
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  await q(`insert into phone_codes (user_id, phone, code_hash, expires_at)
           values ($1, $2, $3, now() + interval '10 minutes')`, [u.id, phone, sha256(`${u.id}:${code}`)])
  if (smsConfigured()) {
    await sendSms(phone, `${code} – kuuluta.ee kood / code`)
    return { codeSentTo: formatPhone(phone) }
  }
  return { codeSentTo: formatPhone(phone), demoCode: code }
}

export async function verifyPhoneCode(_prev: FormState, fd: FormData): Promise<FormState> {
  const { lang } = await getContext()
  const u = await getUser()
  if (!u) return { error: t(lang, 'err_generic') }
  const code = String(fd.get('code') ?? '').replace(/\D/g, '')
  const [pc] = await q<{ id: string; phone: string; code_hash: string; attempts: number }>(
    `select id, phone, code_hash, attempts from phone_codes
      where user_id = $1 and used_at is null and expires_at > now()
      order by created_at desc limit 1`, [u.id])
  if (!pc || pc.attempts >= 5) return { error: t(lang, 'err_code') }
  if (pc.code_hash !== sha256(`${u.id}:${code}`)) {
    await q('update phone_codes set attempts = attempts + 1 where id = $1', [pc.id])
    return { error: t(lang, 'err_code'), codeSentTo: formatPhone(pc.phone) }
  }
  await q('update phone_codes set used_at = now() where id = $1', [pc.id])
  await q('update users set phone = $2, phone_verified_at = now() where id = $1', [u.id, formatPhone(pc.phone)])
  revalidatePath('/lisa')
  revalidatePath('/minu')
  return { ok: true }
}
