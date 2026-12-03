import Link from 'next/link'

export function AdminNav({ current }: { current: 'queue' | 'users' | 'words' }) {
  const items = [['queue', '/adm1n', 'Queue'], ['users', '/adm1n/kasutajad', 'Users'], ['words', '/adm1n/sonad', 'Words']] as const
  return (
    <nav className="k-subnav" aria-label="Admin">
      <b>Admin</b>
      {items.map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={id === current ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  )
}
