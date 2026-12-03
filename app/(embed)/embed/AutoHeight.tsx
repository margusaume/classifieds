'use client'
import { useEffect } from 'react'

/** Applies the site's skin and tells the parent page (public/embed.js) how tall the widget is. */
export function AutoHeight({ skin }: { skin: string }) {
  useEffect(() => {
    document.documentElement.dataset.skin = skin
    const send = () => parent.postMessage({ kuuluta: 'height', height: document.documentElement.scrollHeight, name: window.name }, '*')
    const ro = new ResizeObserver(send)
    ro.observe(document.body)
    send()
    return () => ro.disconnect()
  }, [skin])
  return null
}
