import { activeCampaign, campaignPath } from '../../src/lib/campaigns'
import { SiteHeader } from './site-header'

export function SiteHeaderSlot({ overlay = false }: { overlay?: boolean }) {
  const campaign = activeCampaign()
  return (
    <SiteHeader
      overlay={overlay}
      campaign={campaign ? { href: campaignPath(campaign), label: campaign.navLabel } : null}
    />
  )
}
