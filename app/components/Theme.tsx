'use client'
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

/*
 * Dark mode, same as nutriscore.hei.ee and app.tvstart.com: html.dark switches the skin's
 * dark tokens; the choice is saved in localStorage 'darkMode' ("true"/"false"), and with no
 * saved choice the system setting decides. The script runs in <head> before paint (no flash).
 */
const META = "var m=document.querySelector('meta[name=theme-color]')||document.head.appendChild(document.createElement('meta'));m.name='theme-color';m.content=on?'#000000':'#F5F5F7'"
const INIT = `try{var d=localStorage.getItem('darkMode');var on=d!==null?d==='true':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',on);${META}}catch(e){}`
/** The widget sits inside someone else's page: it follows only the system setting. */
const INIT_EMBED = `try{var on=matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',on)}catch(e){}`

export function ThemeScript({ embed = false }: { embed?: boolean }) {
  return <script dangerouslySetInnerHTML={{ __html: embed ? INIT_EMBED : INIT }} />
}

function setThemeColor(on: boolean) {
  let m = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m) }
  m.content = on ? '#000000' : '#F5F5F7'
}

export function ThemeToggle({ l }: { l: { dark: string; light: string } }) {
  const [dark, setDark] = useState<boolean | null>(null)
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')) }, [])
  const label = dark ? l.light : l.dark
  return (
    <button type="button" className="k-icon-btn" aria-label={label} title={label} aria-pressed={dark ?? undefined}
      onClick={() => {
        const on = !document.documentElement.classList.contains('dark')
        document.documentElement.classList.toggle('dark', on)
        try { localStorage.setItem('darkMode', String(on)) } catch {}
        setThemeColor(on)
        setDark(on)
      }}>
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  )
}
