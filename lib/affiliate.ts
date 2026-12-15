import type { Offer } from './types';
import { isValidAffiliateUrl } from '../src/lib/affiliate-guard';

/** Affiliate guard used by every publishing path. */
export function hasValidAffiliateOffer(offer: Offer): boolean {
  return isValidAffiliateUrl(offer.affiliateUrl);
}

export function filterAffiliateOffers(offers: Offer[]): Offer[] {
  return offers.filter(hasValidAffiliateOffer);
}
