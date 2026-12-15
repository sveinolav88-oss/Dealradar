# DealRadar roadmap

## Phase 1 — foundation
- [x] Next.js/TypeScript app
- [x] Mobile-first homepage
- [x] Affiliate-only publishing rule
- [x] Evidence-based Deal Score
- [x] PostgreSQL schema
- [x] Adtraction integration plan

## Phase 2 — live data
- [ ] Adtraction channel approval
- [x] Partner-ads programs connected (ByMoller is disabled until the program is rejoined)
- [x] Product feed importer for Partner-ads
- [x] EAN/GTIN captured when the feed sends one
- [x] Price history collection via the 03:00 UTC cron (needs `DATABASE_URL`)
- [x] Automated score calculation, with feed-only fallback
- [x] First real affiliate deals on `/deals`

## Phase 3 — growth
- [x] SEO product URLs and category pages
- [x] Vercel Web Analytics, Partner-ads `uid`, and outbound click log
- [x] Admin feed and click summary at `/admin`
- [ ] Revenue / EPI performance once Adtraction or Partner-ads conversion exports exist
- [ ] Automated social creatives
- [ ] Paid traffic experiments

## Phase 4 — retention
- [ ] Price alerts
- [ ] Email notifications
- [ ] Saved products
- [ ] Personalised deal feed
