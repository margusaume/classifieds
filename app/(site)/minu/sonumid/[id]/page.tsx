import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { requireUser } from '@/lib/auth'
import { getConversation, markRead, thread } from '@/lib/messages'
import { formatPrice, timeAgo } from '@/lib/format'
import { listingUrl } from '@/lib/listings'
import { thumbUrl } from '@/lib/photos'
import { toggleBlock } from '@/app/actions/messages'
import { ReplyForm } from './ReplyForm'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'messages') }
}

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { lang } = await getContext()
  const { id } = await params
  const user = await requireUser(`/minu/sonumid/${id}`)
  const c = await getConversation(id, user.id)
  if (!c) notFound()
  // The header may have counted these as unread while this page rendered: the reply form refreshes once.
  const justRead = await markRead(c.id, user.id)
  const msgs = await thread(c.id)
  const live = c.listing_status === 'active'
  return (
    <div className="k-narrow k-narrow--wide k-stack" style={{ gap: 16 }}>
      <nav className="k-crumbs">
        <Link href="/minu">{t(lang, 'my_account')}</Link><span aria-hidden>›</span>
        <Link href="/minu/sonumid">{t(lang, 'messages')}</Link><span aria-hidden>›</span><span>{c.other_name}</span>
      </nav>
      <div className="k-panel k-chat-head">
        <a href={listingUrl({ id: c.listing_id, title: c.listing_title, category_path: c.category_path })} className="k-chat-listing">
          <span className="k-myrow-ph">{c.photo_url ? <img src={thumbUrl(c.photo_url)} alt="" /> : null}</span>
          <span>
            <b>{c.listing_title}</b>
            <span className="k-muted" style={{ display: 'block' }}>{formatPrice(lang, c.price_cents, c.price_type)}{live ? '' : ` · ${t(lang, 'listing_gone')}`}</span>
          </span>
        </a>
        <form action={toggleBlock}>
          <input type="hidden" name="conversation_id" value={c.id} />
          <input type="hidden" name="op" value={c.i_blocked ? 'unblock' : 'block'} />
          <button className="k-btn k-btn--sm k-btn--ghost">{t(lang, c.i_blocked ? 'unblock_user' : 'block_user')}</button>
        </form>
      </div>

      <ol className="k-chat" aria-live="polite">
        {msgs.map(m => {
          const mine = m.sender_id === user.id
          return (
            <li key={m.id} className={mine ? 'is-mine' : ''}>
              <div className="k-bubble">{m.body}</div>
              <span className="k-muted">{mine ? t(lang, 'you') : c.other_name} · {timeAgo(lang, m.created_at)}</span>
            </li>
          )
        })}
      </ol>

      {c.blocked ? (
        <p className="k-note k-note--demo">{t(lang, c.i_blocked ? 'you_blocked' : 'chat_blocked')}</p>
      ) : (
        <ReplyForm conversationId={c.id} refreshBadge={justRead > 0} l={{ send: t(lang, 'send'), placeholder: t(lang, 'messages') }} />
      )}
    </div>
  )
}
