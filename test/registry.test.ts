import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activePartnerPrograms, partnerPrograms } from '../src/lib/partners/registry'

test('ByMoller is not fetched unless BYMOLLER_FEED_URL is set', () => {
  const previous = process.env.BYMOLLER_FEED_URL
  delete process.env.BYMOLLER_FEED_URL
  try {
    const active = activePartnerPrograms()
    assert.equal(active.some((program) => program.key === 'bymoller'), false)
    assert.equal(active.length, partnerPrograms.length - 1)
    assert.equal(partnerPrograms.some((program) => program.key === 'bymoller' && program.enabled === false), true)

    process.env.BYMOLLER_FEED_URL = 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=117670&feedid=999'
    assert.equal(activePartnerPrograms().some((program) => program.key === 'bymoller'), true)
  } finally {
    if (previous == null) delete process.env.BYMOLLER_FEED_URL
    else process.env.BYMOLLER_FEED_URL = previous
  }
})
