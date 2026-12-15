import Link from 'next/link'
import { breadcrumbJsonLd } from '../../src/lib/seo'

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(items)) }} />
      <nav className="crumbs" aria-label="Brødsmuler">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <span key={`${item.path}-${item.name}`}>
              {index > 0 ? <span aria-hidden="true"> / </span> : null}
              {last ? <span>{item.name}</span> : <Link href={item.path}>{item.name}</Link>}
            </span>
          )
        })}
      </nav>
    </>
  )
}
