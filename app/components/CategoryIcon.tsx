import { Baby, Bike, Briefcase, Car, Home, LayoutGrid, PawPrint, Shirt, Smartphone, Sofa, Ticket, Wrench, type LucideProps } from 'lucide-react'

const ICONS: Record<string, React.ComponentType<LucideProps>> = {
  car: Car, home: Home, smartphone: Smartphone, sofa: Sofa, shirt: Shirt, baby: Baby,
  bike: Bike, 'paw-print': PawPrint, briefcase: Briefcase, wrench: Wrench, ticket: Ticket,
}

export function CategoryIcon({ name, size = 24 }: { name: string | null | undefined; size?: number }) {
  const Icon = (name && ICONS[name]) || LayoutGrid
  return <Icon size={size} strokeWidth={1.5} aria-hidden />
}
