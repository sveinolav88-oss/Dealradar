import Link from 'next/link'
import { topicLandings, topicPath } from '../../src/lib/landings'

export function PopularSearches({
  heading = 'Populære søk',
  excludeSlug,
}: {
  heading?: string
  excludeSlug?: string
}) {
  const links = topicLandings.filter((landing) => landing.slug !== excludeSlug)
  return (
    <nav className="popular-searches" aria-label={heading}>
      <h2>{heading}</h2>
      <ul>
        {links.map((landing) => (
          <li key={landing.slug}>
            <Link href={topicPath(landing.slug)}>{landing.h1}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
