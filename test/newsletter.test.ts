import assert from 'node:assert/strict'
import { test } from 'node:test'
import { signupMessages } from '../src/lib/newsletter-copy'
import {
  chunkItems,
  digestIssueKey,
  escapeHtml,
  formatNok,
  normalizeEmail,
  renderConfirmEmail,
  renderDigest,
  selectDigestDeals,
  unsubscribeHeaders,
  type DigestDealInput,
} from '../src/lib/newsletter-mail'
import { resendConfigured, sendResendEmail } from '../src/lib/resend'

const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fjakke'

function deal(overrides: Partial<DigestDealInput> = {}): DigestDealInput {
  return {
    id: 'sku-1',
    name: 'Test jakke <rød>',
    merchant: 'Butikken',
    currentPrice: 499,
    referencePrice: 999,
    affiliateUrl,
    imageUrl: 'https://cdn.example/jakke.jpg',
    ...overrides,
  }
}

test('email normalisation rejects blanks and keeps a normal address', () => {
  assert.equal(normalizeEmail('  Ada@Example.com '), 'ada@example.com')
  assert.equal(normalizeEmail('ikke-en-adresse'), null)
  assert.equal(normalizeEmail('a@b'), null)
  assert.equal(normalizeEmail('a..b@example.com'), null)
})

test('digest keeps catalog order and skips deals without a tracked link', () => {
  const ranked = [
    deal({ id: 'low', name: 'Liten rabatt', referencePrice: 500, currentPrice: 400 }),
    deal({ id: 'broken', name: 'Uten lenke', affiliateUrl: null }),
    deal({ id: 'high', name: 'Stor rabatt', referencePrice: 1000, currentPrice: 100 }),
  ]
  const picked = selectDigestDeals(ranked, 10)
  assert.deepEqual(picked.map((item) => item.id), ['low', 'high'])
  assert.equal(picked[0].discount, 20)
  assert.equal(picked[1].discount, 90)
  assert.match(picked[0].shopUrl, /^https:\/\/www\.dealradar\.no\/api\/out\?/)
})

test('digest issue key uses the Oslo calendar week', () => {
  assert.equal(digestIssueKey(new Date('2026-01-01T11:00:00.000Z')), '2026-W01')
  assert.equal(digestIssueKey(new Date('2025-12-29T11:00:00.000Z')), '2026-W01')
})

test('digest email marks ads and links through click tracking', () => {
  const [item] = selectDigestDeals([deal()])
  const rendered = renderDigest([item], 'abcdefghijklmnopqrstuvwxyz012345')
  assert.match(rendered.subject, /^Ukens beste deals, /)
  assert.match(rendered.html, /ANNONSE/)
  assert.match(rendered.html, /Annonselenke/)
  assert.match(rendered.html, /\/api\/out\?/)
  assert.match(rendered.html, /Test jakke &lt;rød&gt;/)
  assert.match(rendered.html, new RegExp(escapeHtml(formatNok(499))))
  assert.match(rendered.text, /annonselenke/i)
  assert.equal(rendered.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
  assert.match(rendered.headers['List-Unsubscribe'], /^<https:\/\/www\.dealradar\.no\/nyhetsbrev\/avmeld\?token=/)
  assert.deepEqual(
    unsubscribeHeaders('abcdefghijklmnopqrstuvwxyz012345')['List-Unsubscribe'],
    '<https://www.dealradar.no/nyhetsbrev/avmeld?token=abcdefghijklmnopqrstuvwxyz012345>',
  )
})

test('confirmation email includes a confirm link and one-click unsubscribe', () => {
  const message = renderConfirmEmail('abcdefghijklmnopqrstuvwxyz012345')
  assert.match(message.html, /Bekreft e-posten/)
  assert.match(message.html, /nyhetsbrev\/bekreft\?token=/)
  assert.match(message.headers['List-Unsubscribe'], /nyhetsbrev\/avmeld\?token=/)
})

test('html escape closes a tag', () => {
  assert.equal(escapeHtml(`<script>"'`), '&lt;script&gt;&quot;&#39;')
})

test('batches split without dropping a recipient', () => {
  assert.deepEqual(chunkItems([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
})

test('resend stays quiet when it is not configured', async () => {
  const previousKey = process.env.RESEND_API_KEY
  const previousFrom = process.env.NEWSLETTER_FROM
  delete process.env.RESEND_API_KEY
  delete process.env.NEWSLETTER_FROM
  assert.equal(resendConfigured(), false)
  let called = false
  const result = await sendResendEmail({
    to: 'ada@example.com',
    subject: 'Hei',
    html: '<p>Hei</p>',
    text: 'Hei',
  }, () => {
    called = true
    return Promise.resolve(new Response())
  })
  assert.equal(called, false)
  assert.equal(result.ok, false)
  if (previousKey) process.env.RESEND_API_KEY = previousKey
  if (previousFrom) process.env.NEWSLETTER_FROM = previousFrom
})

test('signup refuses a missing consent tick without storing anything', async () => {
  const { subscribeToNewsletter } = await import('../src/lib/newsletter')
  const result = await subscribeToNewsletter('ada@example.com', false)
  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.error, 'consent_required')
    assert.equal(result.message, signupMessages.consent_required)
  }
})

test('newsletter cron rejects a missing bearer token', async () => {
  const previous = process.env.CRON_SECRET
  process.env.CRON_SECRET = 'newsletter-test-secret'
  const { GET } = await import('../app/api/cron/newsletter/route')
  const response = await GET(new Request('https://www.dealradar.no/api/cron/newsletter'))
  assert.equal(response.status, 401)
  if (previous === undefined) delete process.env.CRON_SECRET
  else process.env.CRON_SECRET = previous
})
