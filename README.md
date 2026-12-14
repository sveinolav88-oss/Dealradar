# DealRadar

**DealRadar.no** is a Norwegian affiliate-first deal discovery platform.

> **Core rule: no affiliate link = no DealRadar deal.**

## MVP
- Affiliate product catalog
- Price history
- Evidence-based Deal Score
- Search and categories
- Mobile-first deal pages
- Clear affiliate disclosure
- Automated feed ingestion
- Future price alerts

## Architecture

`Affiliate networks → approved product feeds → product database → price history → deal scoring → published deals → affiliate click`

## Stack

Next.js / TypeScript / PostgreSQL / Vercel

## Current status

Live Partner-ads feeds are published on `/deals`. A product is only shown when it has a real affiliate link and passes Deal Score.

## Tracking

Shop buttons go through `/api/out`. The route records the click when `DATABASE_URL` is set, then redirects only to a Partner-ads `klikbanner.php` URL, or to a host listed in `AFFILIATE_REDIRECT_HOSTS`. Each link carries a Partner-ads `uid` shaped as `{PARTNER_ADS_UID_PREFIX}-{merchant}-{productId}` so the same value can be reused as an Adtraction EPI later.

Vercel Web Analytics is included in the layout. Enable it on the Vercel project. It does not need its own environment variable.
