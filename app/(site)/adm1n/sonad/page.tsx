import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/admin'
import { q } from '@/lib/db'
import { editWord } from '@/app/actions/admin'
import { AdminNav } from '../AdminNav'

export const metadata: Metadata = { title: 'Admin · words' }

export default async function AdminWords() {
  await requireAdmin()
  const words = await q<{ word: string }>('select word from moderation_words order by word')
  return (
    <div className="k-stack" style={{ gap: 24 }}>
      <AdminNav current="words" />
      <div className="k-panel k-stack">
        <p className="k-muted" style={{ margin: 0 }}>
          A listing whose title or description contains one of these (any case, also inside longer words) goes to the queue
          instead of being published. Other automatic checks: the same photo used by another account, and 6+ listings in 10 minutes.
          3 reports from different people also send a live listing to the queue.
        </p>
        <form action={editWord} className="k-inline-form">
          <input type="hidden" name="op" value="add" />
          <input className="k-input" name="word" placeholder="Word or phrase" required minLength={2} maxLength={60} style={{ flex: 1 }} />
          <button className="k-btn k-btn--accent">Add</button>
        </form>
        <div className="k-chips-sm">
          {words.map(w => (
            <form key={w.word} action={editWord} className="k-pill k-word">
              <input type="hidden" name="op" value="remove" /><input type="hidden" name="word" value={w.word} />
              <span>{w.word}</span><button aria-label={`Remove ${w.word}`} title="Remove">×</button>
            </form>
          ))}
        </div>
      </div>
    </div>
  )
}
