import DealStyles from '../deals/deal-styles'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

export function ContentPage({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DealStyles />
      <main className="deals-page">
        <SiteHeader />
        <article className="content-page">{children}</article>
        <SiteFooter />
      </main>
    </>
  )
}
