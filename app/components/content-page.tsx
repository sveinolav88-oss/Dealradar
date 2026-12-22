import DealStyles from '../deals/deal-styles'
import { SiteFooter } from './site-footer'
import { SiteHeaderSlot } from './site-header-slot'

export function ContentPage({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DealStyles />
      <main className="deals-page">
        <SiteHeaderSlot />
        <article className="content-page">{children}</article>
        <SiteFooter />
      </main>
    </>
  )
}
