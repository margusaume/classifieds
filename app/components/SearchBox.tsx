import { Search } from 'lucide-react'

export function SearchBox({ placeholder, button, big, defaultValue }: {
  placeholder: string; button?: string; big?: boolean; defaultValue?: string
}) {
  return (
    <form action="/otsi" method="get" role="search" className={`k-search${big ? ' k-search--big' : ''}`}>
      <Search size={18} strokeWidth={2} aria-hidden />
      <label className="k-visually-hidden" htmlFor={big ? 'q-big' : 'q'}>{placeholder}</label>
      <input id={big ? 'q-big' : 'q'} name="q" type="search" placeholder={placeholder} defaultValue={defaultValue} autoComplete="off" />
      {button && <button className="k-btn k-btn--accent" type="submit">{button}</button>}
    </form>
  )
}
