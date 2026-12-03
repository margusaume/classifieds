'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** "Log in" in the network bar: comes back to the page the user was on. */
export function NetLoginLink({ label }: { label: string }) {
  const path = usePathname()
  const next = path && !path.startsWith('/sisene') ? `?next=${encodeURIComponent(path)}` : ''
  return <Link href={`/sisene${next}`} className="k-net-login">{label}</Link>
}
