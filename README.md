# DealRadar

**DealRadar.no** is a Norwegian affiliate deal site. It reads approved Partner-ads, Daisycon and Awin product feeds, scores them, and publishes only the offers that clear the bar.

> **No affiliate link = no DealRadar deal.** Affiliate links are disclosed on the product page.

## What is live

Approved programs live in `src/lib/partners/registry.ts`. ByMoller is kept there with `enabled: false` and is not fetched. Set `BYMOLLER_FEED_URL` to turn it back on. Partner-ads feeds use Danish/Norwegian tags (`<produkt>`, `<produktnavn>`, `<produktid>`) and are decoded as the encoding declared in the XML, usually ISO-8859-1. A response that is an error page is a failed feed even when it contains `<`. Daisycon feeds are UTF-8 `<product_info>` rows (general standard 1, fashion standard 7, and home/garden standard 8 for Kahoy), paged with `records`, and use the click URL from the feed. Daisycon is an allowlist in the registry: a newly approved campaign is ingested only after it is added there. Awin Didriksons NO is skipped until `AWIN_DATAFEED_API_KEY` or `AWIN_DIDRIKSONS_FEED_URL` is set. Shops already in the registry are not added again. One feed timing out or returning an error is recorded and the rest of the catalog still builds.

`/deals` shows up to 100 deduped deals. Size and color variants of the same product are one card, and the same title from several shops is collapsed when the names agree. The default order still follows Deal Score, but the top of that list rotates once per Europe/Oslo day so the same cards are not stuck at the top. One shop cannot fill the whole page: after two cards in a row from the same merchant, the next card is the best remaining deal from another shop, and no merchant contributes more than 30 of the 100. Categories are a fixed list. A feed category that is really the product name is ignored and the product is classified from its name, brand and shop. Product URLs are `/deals/{merchant}/{name}--{id}`. Older `/deals/{slug}?id=` links redirect there. `/kategorier` lists the categories those deals fall into.

Without price history, an in-stock product publishes when the shop's own before-price is at least 25% above the current price. Deal Score still uses 65 as the history and competitor bar. A before-price more than 8× the current price is ignored, so a broken feed price cannot publish a deal by itself. When `DATABASE_URL` is set, `/deals` and product pages recompute the score from stored observations and fall back to the before-price if the database is down. The cron at 03:00 UTC (`/api/cron/ingest-prices`) stores up to 400 in-stock offers per run, rotating merchants so new shops also build history. A separate cron at 07:00 UTC on Thursdays (`/api/cron/newsletter`) sends Ukens beste deals to confirmed subscribers. That is 08:00 in Oslo in winter and 09:00 in summer, because Vercel cron uses UTC. It does not change the price cron. Each feed is streamed outside Next's fetch cache and keeps at most 2000 products, preferring the steepest before-price gaps. Proshop's feed is about 280MB, so pages and `/sitemap.xml` never download feeds: they read a catalog snapshot written at build time and refreshed by the daily cron (`catalog_snapshots`). The deals list is still capped at 30 from one shop and never more than two of that shop in a row.

Shop buttons go through `/api/out`, which records a click when the database is available and redirects only to a Partner-ads `klikbanner.php` URL, a Daisycon `/c/` click on an approved host, an Awin `awin1.com` click, or a host in `AFFILIATE_REDIRECT_HOSTS`. The link `uid` is `{PARTNER_ADS_UID_PREFIX}-{merchant}-{productId}`. On Daisycon that value fills the empty `ws` sub-id and the rest of the tracking URL is left as the feed sent it. On Awin it is sent as `clickref`. `DAISYCON_FEED_TOKEN` is optional until Daisycon requires a feed token on 1 March 2027.

Vercel Web Analytics is mounted in the root layout. Enable it in the Vercel project. It does not need an environment variable.

Canonical host is `https://www.dealradar.no`. The daily cron pings IndexNow with the public key in `public/51d3b14f5971c36c9abab92a520ba948.txt` after price ingest. Search landing pages under `/tilbud/<slug>` are config-driven in `src/lib/landings.ts`. Each page has a Norwegian slug, keyword rules with exclusions, unique title and intro, FAQ markup, and links from «Populære søk» in the footer and on `/kategorier`. A landing page stays indexable and in the sitemap when at least three published deals match. Below that the page still renders, shows related deals, and is `noindex`. Topics were chosen to have about six or more matches in the live catalog.

## Stack

Next.js 16 / TypeScript / PostgreSQL (Supabase) / Vercel. Apply `db/schema.sql` before the cron or click log will do anything.

## Scripts

```bash
npm ci
npm test
npm run typecheck
npm run lint
npm run dev
npm run build
```

Postgres integration tests run only when `DATABASE_URL` is set. `npm test` skips them otherwise.

## Environment

Copy `.env.example`. Set these in Vercel before relying on the corresponding feature:

| Variable | Required for |
| --- | --- |
| `CRON_SECRET` | The daily price cron and the Thursday newsletter cron. Vercel Cron must send `Authorization: Bearer <secret>`. |
| `DATABASE_URL` | Price history, click storage, catalog snapshots, and newsletter subscribers. Pages keep working without it. On Vercel use the Supabase **transaction pooler** URI (`postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[POOLER-HOST]:6543/postgres`). Session mode (`:5432` on the pooler host) is rewritten to `:6543` at runtime. |
| `RESEND_API_KEY` | Sending confirmation mail and the weekly digest. Signups are stored without it. |
| `NEWSLETTER_FROM` | From address, for example `DealRadar <nyhetsbrev@nyhetsbrev.dealradar.no>`. Required together with `RESEND_API_KEY`. |
| `NEWSLETTER_REPLY_TO` | Optional. Defaults to `hei@dealradar.no`. |
| `DATABASE_SSL` | Set to `false` for local Postgres. Leave unset on Supabase. |
| `ADMIN_PASSWORD` | `/admin` and `/api/partner-ads/preview`. Both stay locked if this is empty. |
| `ADMIN_USER` | Basic-auth user. Defaults to `admin`. |
| `PARTNER_ADS_UID_PREFIX` | Optional. Defaults to `dealradar`. |
| `AFFILIATE_REDIRECT_HOSTS` | Optional extra redirect hosts for a future network such as Adtraction. |
| `DAISYCON_FEED_TOKEN` | Optional until 1 March 2027, when Daisycon requires a feed token. |
| `AWIN_DATAFEED_API_KEY` | Awin data-feed key from Toolbox → Create-a-Feed. Not the Publisher API key. Required before Didriksons NO is fetched. |
| `AWIN_PUBLISHER_ID` | Optional. Defaults to `3203031`. |
| `AWIN_DIDRIKSONS_FEED_URL` | Optional full Create-a-Feed download URL. Used instead of looking the feed up with the data-feed key. |
| `PARTNER_ADS_FEED_URL` and `*_FEED_URL` | Optional overrides. The registry already has the approved feed URLs. |
| `ADTRACTION_API_TOKEN` | Unused until an Adtraction feed is added. |

Do not commit real values.

## Owner actions

- Create the Supabase schema from `db/schema.sql` and set `DATABASE_URL` plus `CRON_SECRET` so history and clicks persist. The product upsert matches the partial unique index on `products.external_id`. Newsletter tables are in the same file. On a database created before them, apply the newsletter section of `db/schema.sql`.
- For Ukens beste deals, set `RESEND_API_KEY` and `NEWSLETTER_FROM` after the sending domain is verified in Resend. Leave them empty until then: signups are stored, and confirmation mail stays queued.
- Set `ADMIN_PASSWORD` (and optionally `ADMIN_USER`) or `/admin` and the feed preview stay closed.
- Turn on Vercel Web Analytics in the project settings.
- Kule Sokker's feed contains PIM test rows. Those names are dropped and are not published.
- SolarCamp currently has no gap between `nypris` and `glpris`, so that feed can be healthy and still contribute zero deals.
- To publish Didriksons NO, set `AWIN_DATAFEED_API_KEY` in Vercel. In Awin, open Toolbox → Create-a-Feed, copy the download-list link, and use only the key after `/apikey/` or the publisher data-feed key shown there. The Publisher API key will not download product feeds.
