import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activePartnerPrograms, isProgramEnabled, partnerPrograms } from '../src/lib/partners/registry'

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

test('approved programs use the feed banner on the tracking link', () => {
  const expected = new Map([
    ['hundinorge', ['8221', '79683', '60']],
    ['dyrebutikk', ['7987', '81809', '67']],
    ['doggonesmart', ['8655', '84591', '76']],
    ['buddyschoice', ['12982', '119653', '254']],
    ['australianbodycare', ['9241', '91619', '122']],
    ['staybeautiful', ['9404', '93531', '130']],
    ['canacare', ['12448', '116926', '244']],
    ['bobohome', ['11432', '111029', '216']],
    ['dibea', ['12024', '114323', '229']],
    ['proshop', ['7083', '68769', '40']],
  ])

  for (const [key, [programId, bannerId, feedId]] of expected) {
    const program = partnerPrograms.find((item) => item.key === key)
    assert.ok(program, key)
    assert.equal(isProgramEnabled(program), true)
    assert.equal(program.partnerId, '57447')
    assert.equal(program.programId, programId)
    assert.equal(program.bannerId, bannerId)
    assert.equal(program.feedId, feedId)
    assert.equal(program.cookieDays, 40)
    const feed = new URL(program.feedUrl)
    const link = new URL(program.affiliateTemplate)
    assert.equal(feed.searchParams.get('partnerid'), '57447')
    assert.equal(feed.searchParams.get('bannerid'), bannerId)
    assert.equal(feed.searchParams.get('feedid'), feedId)
    assert.equal(link.searchParams.get('partnerid'), '57447')
    assert.equal(link.searchParams.get('bannerid'), bannerId)
    assert.equal(link.searchParams.get('htmlurl'), 'PRODUKTLINK')
  }
})
