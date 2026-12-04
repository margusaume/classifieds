'use client'
import { Fragment, startTransition, useActionState, useRef, useState } from 'react'
import { ImagePlus, Loader2, Star, X } from 'lucide-react'
import { saveListing, type PostState } from '@/app/actions/listings'
import { CONDITION_FROM } from '@/lib/condition'

export type FieldOpt = {
  key: string; type: 'select' | 'number' | 'text'; unit?: string; label: string; options?: { v: string; label: string; for?: string }[]
  required?: boolean; min?: number; max?: number; step?: number; hint?: string; section?: string
  optionsBy?: string; showIf?: { key: string; in: string[] }; private?: boolean
}
export type LeafOpt = { id: number; label: string; fields: FieldOpt[] }
export type TopOpt = { id: number; label: string; leaves: LeafOpt[] }
export type Initial = {
  id?: string; category_id?: number; title?: string; description?: string; price?: string; price_type?: string
  condition?: string; city?: string; attrs?: Record<string, string | number>; photos?: { id: string; url: string }[]
}
type L = Record<
  'category' | 'choose' | 'title' | 'title_hint' | 'description' | 'photos' | 'photos_hint' | 'add_photos' | 'uploading'
  | 'remove' | 'make_cover' | 'price_type' | 'pt_fixed' | 'pt_negotiable' | 'free' | 'swap' | 'price_eur' | 'condition'
  | 'cond_new' | 'cond_like_new' | 'cond_used' | 'cond_for_parts' | 'city' | 'your_name' | 'submit' | 'err_upload', string>

export function PostForm({ tops, initial, sellerName, cities, maxPhotos, l }: {
  tops: TopOpt[]; initial: Initial; sellerName: string; cities: string[]; maxPhotos: number; l: L
}) {
  const [state, action, pending] = useActionState<PostState, FormData>(saveListing, {})
  const initialTop = tops.find(t => t.leaves.some(x => x.id === initial.category_id))
  const [topId, setTopId] = useState<number | undefined>(initialTop?.id ?? (tops.length === 1 ? tops[0].id : undefined))
  const top = tops.find(t => t.id === topId)
  const [catId, setCatId] = useState<number | undefined>(initial.category_id ?? (top?.leaves.length === 1 ? top.leaves[0].id : undefined))
  const leaf = top?.leaves.find(x => x.id === catId)
  const [priceType, setPriceType] = useState(initial.price_type ?? 'fixed')
  // Field values that other fields depend on (showIf, optionsBy): kept in state so the form reacts.
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial.attrs ?? {}).map(([k, v]) => [k, String(v)])))
  const watch = (k: string, v: string) => setVals(s => (s[k] === v ? s : { ...s, [k]: v }))
  const [photos, setPhotos] = useState(initial.photos ?? [])
  const [uploading, setUploading] = useState(0)
  const [uploadError, setUploadError] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setUploadError(false)
    const list = [...files].slice(0, Math.max(0, maxPhotos - photos.length))
    setUploading(n => n + list.length)
    // Upload two at a time; each result is appended in the order it finishes.
    const queue = [...list]
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try {
          const fd = new FormData()
          fd.append('file', f)
          const r = await fetch('/api/uploads', { method: 'POST', body: fd })
          if (!r.ok) throw new Error(String(r.status))
          const p = (await r.json()) as { id: string; url: string }
          setPhotos(ps => (ps.length < maxPhotos ? [...ps, p] : ps))
        } catch { setUploadError(true) } finally { setUploading(n => n - 1) }
      }
    }
    await Promise.all([worker(), worker()])
    if (fileRef.current) fileRef.current.value = ''
  }

  const showPrice = priceType === 'fixed' || priceType === 'negotiable'
  return (
    // Submit by hand: a plain `action={...}` form is reset by React after every run, which would wipe
    // the user's input when the server returns a validation error.
    <form className="k-stack k-post" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)) }}>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="photos" value={photos.map(p => p.id).join(',')} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="k-hp" aria-hidden />

      <section className="k-panel k-stack">
        <div className="k-row2">
          <label className="k-field">
            <span>{l.category}</span>
            <select className="k-select" value={topId ?? ''} required
              onChange={e => { const t = tops.find(x => x.id === Number(e.target.value)); setTopId(t?.id); setCatId(t?.leaves.length === 1 ? t.leaves[0].id : undefined) }}>
              <option value="" disabled>{l.choose}</option>
              {tops.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          {top && top.leaves.length > 1 && (
            <label className="k-field">
              <span className="k-pad" aria-hidden>&nbsp;</span>
              <select className="k-select" value={catId ?? ''} required onChange={e => setCatId(Number(e.target.value) || undefined)}>
                <option value="" disabled>{l.choose}</option>
                {top.leaves.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
          )}
        </div>
        <input type="hidden" name="category_id" value={catId ?? ''} />
        <label className="k-field">
          <span>{l.title}</span>
          <input className="k-input" name="title" required minLength={3} maxLength={120} defaultValue={initial.title} placeholder={l.title_hint} />
        </label>
      </section>

      <section className="k-panel k-stack">
        <div>
          <b>{l.photos}</b>
          <div className="k-muted">{l.photos_hint.replace('{n}', String(maxPhotos))}</div>
        </div>
        <div className="k-photo-grid">
          {photos.map((p, i) => (
            <div key={p.id} className={`k-photo${i === 0 ? ' k-photo--cover' : ''}`}>
              <img src={p.url} alt="" />
              <div className="k-photo-tools">
                {i > 0 && (
                  <button type="button" title={l.make_cover} aria-label={l.make_cover}
                    onClick={() => setPhotos(ps => [ps[i], ...ps.filter((_, j) => j !== i)])}><Star size={16} aria-hidden /></button>
                )}
                <button type="button" title={l.remove} aria-label={l.remove}
                  onClick={() => setPhotos(ps => ps.filter((_, j) => j !== i))}><X size={16} aria-hidden /></button>
              </div>
            </div>
          ))}
          {Array.from({ length: uploading }, (_, i) => (
            <div key={`u${i}`} className="k-photo k-photo--busy" aria-label={l.uploading}><Loader2 size={24} className="k-spin" aria-hidden /></div>
          ))}
          {photos.length + uploading < maxPhotos && (
            <button type="button" className="k-photo k-photo--add" onClick={() => fileRef.current?.click()}>
              <ImagePlus size={28} strokeWidth={1.5} aria-hidden /><span>{l.add_photos}</span>
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => addFiles(e.target.files)} />
        {uploadError && <p className="k-error" role="alert">{l.err_upload}</p>}
      </section>

      <section className="k-panel k-stack">
        <label className="k-field">
          <span>{l.description}</span>
          <textarea className="k-input k-textarea" name="description" rows={7} maxLength={5000} defaultValue={initial.description} />
        </label>
        {leaf && leaf.fields.length > 0 && (
          <div className="k-row2">
            {leaf.fields.filter(f => !f.showIf || f.showIf.in.includes(vals[f.showIf.key] ?? '')).map(f => (
              <Fragment key={f.key}>
                {f.section && <h3 className="k-form-section">{f.section}</h3>}
                <label className="k-field">
                  <span>{f.label}{f.unit ? ` (${f.unit})` : ''}{f.required ? ' *' : ''}{f.private ? ` 🔒` : ''}</span>
                  {f.type === 'select' ? (
                    <select className="k-select" name={`attr_${f.key}`} required={f.required}
                      value={vals[f.key] ?? ''} onChange={e => watch(f.key, e.target.value)}>
                      <option value="">—</option>
                      {f.options?.filter(o => !f.optionsBy || !o.for || o.for === vals[f.optionsBy]).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input className="k-input" name={`attr_${f.key}`} required={f.required} maxLength={100}
                      inputMode={f.type === 'number' ? 'decimal' : undefined}
                      pattern={f.type === 'number' ? '[0-9]+([.,][0-9]+)?' : undefined}
                      defaultValue={initial.attrs?.[f.key] != null ? String(initial.attrs[f.key]).replace('.', ',') : ''} />
                  )}
                  {f.hint && <small className="k-muted">{f.hint}</small>}
                </label>
              </Fragment>
            ))}
          </div>
        )}
        <div className="k-row2">
          {!leaf?.fields.some(f => f.key in CONDITION_FROM) && (
            <label className="k-field">
              <span>{l.condition}</span>
              <select className="k-select" name="condition" defaultValue={initial.condition ?? ''}>
                <option value="">—</option>
                <option value="new">{l.cond_new}</option>
                <option value="like_new">{l.cond_like_new}</option>
                <option value="used">{l.cond_used}</option>
                <option value="for_parts">{l.cond_for_parts}</option>
              </select>
            </label>
          )}
          <label className="k-field">
            <span>{l.city}</span>
            <input className="k-input" name="city" list="k-cities" maxLength={60} defaultValue={initial.city} autoComplete="address-level2" />
            <datalist id="k-cities">{cities.map(c => <option key={c} value={c} />)}</datalist>
          </label>
        </div>
      </section>

      <section className="k-panel k-stack">
        <fieldset className="k-field k-seg-wrap">
          <legend>{l.price_type}</legend>
          <div className="k-seg">
            {([['fixed', l.pt_fixed], ['negotiable', l.pt_negotiable], ['free', l.free], ['swap', l.swap]] as const).map(([v, label]) => (
              <label key={v}><input type="radio" name="price_type" value={v} checked={priceType === v} onChange={() => setPriceType(v)} /><span>{label}</span></label>
            ))}
          </div>
        </fieldset>
        {showPrice && (
          <label className="k-field" style={{ maxWidth: 240 }}>
            <span>{l.price_eur}</span>
            <input className="k-input" name="price" inputMode="decimal" required={priceType === 'fixed'} defaultValue={initial.price} placeholder="0" />
          </label>
        )}
      </section>

      <section className="k-panel k-stack">
        <label className="k-field" style={{ maxWidth: 360 }}>
          <span>{l.your_name}</span>
          <input className="k-input" name="seller_name" required minLength={2} maxLength={60} defaultValue={sellerName} autoComplete="name" />
        </label>
      </section>

      {state.error && <p className="k-error" role="alert">{state.error}</p>}
      <button className="k-btn k-btn--accent k-btn--block k-btn--lg" disabled={pending || uploading > 0 || !catId}>
        {pending && <Loader2 size={18} className="k-spin" aria-hidden />}{l.submit}
      </button>
    </form>
  )
}
