import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activePartnerPrograms, isProgramEnabled, partnerPrograms } from '../src/lib/partners/registry'

test('ByMoller is not fetched unless BYMOLLER_FEED_URL is set', () => {
  const previous = process.env.BYMOLLER_FEED_URL
  const previousAwin = process.env.AWIN_DATAFEED_API_KEY
  const previousAwinUrl = process.env.AWIN_DIDRIKSONS_FEED_URL
  delete process.env.BYMOLLER_FEED_URL
  delete process.env.AWIN_DATAFEED_API_KEY
  delete process.env.AWIN_DIDRIKSONS_FEED_URL
  try {
    const active = activePartnerPrograms()
    assert.equal(active.some((program) => program.key === 'bymoller'), false)
    assert.equal(active.length, partnerPrograms.filter((program) => program.key !== 'bymoller' && program.network !== 'awin').length)
    assert.equal(partnerPrograms.some((program) => program.key === 'bymoller' && program.enabled === false), true)

    process.env.BYMOLLER_FEED_URL = 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=117670&feedid=999'
    assert.equal(activePartnerPrograms().some((program) => program.key === 'bymoller'), true)
  } finally {
    if (previous == null) delete process.env.BYMOLLER_FEED_URL
    else process.env.BYMOLLER_FEED_URL = previous
    if (previousAwin == null) delete process.env.AWIN_DATAFEED_API_KEY
    else process.env.AWIN_DATAFEED_API_KEY = previousAwin
    if (previousAwinUrl == null) delete process.env.AWIN_DIDRIKSONS_FEED_URL
    else process.env.AWIN_DIDRIKSONS_FEED_URL = previousAwinUrl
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
    ['akvaristikk', ['8276', '80234', '63']],
    ['armystar', ['10942', '109204', '208', '7']],
    ['barlife', ['6236', '58797', '21']],
    ['beslagsmanden', ['11993', '113412', '225']],
    ['bymagnet', ['6429', '116132', '242']],
    ['byravn', ['6313', '58704', '20']],
    ['carls', ['10826', '106047', '179']],
    ['diving2000', ['11498', '111226', '219']],
    ['fuglebutikken', ['8220', '79543', '57']],
    ['gamedog', ['8224', '79759', '61']],
    ['gnagerbutikken', ['8262', '80057', '62']],
    ['idmerke', ['10229', '100590', '160']],
    ['kattinorge', ['8222', '79542', '56']],
    ['krisesikker', ['12815', '119703', '255']],
    ['kronch', ['9244', '91344', '121']],
    ['marinamiracle', ['10915', '106987', '183']],
    ['nattelyst', ['12414', '115881', '241']],
    ['nordiskpuls', ['12314', '115316', '235']],
    ['reptil', ['8218', '79405', '55']],
    ['retrofootball', ['12969', '119278', '252']],
    ['sportshund', ['8225', '79682', '59']],
    ['tropehagenlade', ['10008', '98542', '151']],
    ['tropehagen', ['8735', '85292', '86']],
    ['vstarcam', ['8223', '79544', '58']],
    ['watertrade', ['9841', '96980', '140']],
  ])

  for (const [key, [programId, bannerId, feedId, cookieDays = '40']] of expected) {
    const program = partnerPrograms.find((item) => item.key === key)
    assert.ok(program, key)
    assert.equal(isProgramEnabled(program), true)
    assert.equal(program.partnerId, '57447')
    assert.equal(program.programId, programId)
    assert.equal(program.bannerId, bannerId)
    assert.equal(program.feedId, feedId)
    assert.equal(program.cookieDays, Number(cookieDays))
    assert.equal(program.commissionPercent, undefined)
    assert.ok(program.affiliateTemplate)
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

test('new Partner-ads and Daisycon feeds are on, and already configured shops are not duplicated', () => {
  const added = new Map<string, [string, string, string]>([
    ['globaltools', ['55135', '6', '6.4']],
    ['nordliva', ['118748', '250', '10']],
    ['skulpturer', ['101076', '161', '10']],
    ['cherryvintage', ['92367', '126', '8']],
    ['collagenpro', ['82142', '68', '6']],
    ['copenhagenhealth', ['111030', '217', '25']],
    ['copenhagenhealth2', ['119568', '253', '25']],
    ['illux', ['56608', '12', '7']],
    ['marjoe', ['103507', '172', '20']],
    ['rubio', ['109618', '212', '12']],
    ['wonderliving', ['118580', '249', '15']],
  ])
  for (const [key, [bannerId, feedId, commission]] of added) {
    const program = partnerPrograms.find((item) => item.key === key)
    assert.ok(program, key)
    assert.equal(program.network ?? 'partner-ads', 'partner-ads')
    assert.equal(isProgramEnabled(program), true)
    assert.equal(program.partnerId, '57447')
    assert.equal(program.bannerId, bannerId)
    assert.equal(program.feedId, feedId)
    assert.equal(program.commissionPercent, Number(commission))
    const feed = new URL(program.feedUrl)
    assert.equal(feed.searchParams.get('bannerid'), bannerId)
    assert.equal(feed.searchParams.get('feedid'), feedId)
    assert.match(feed.pathname, /feed_udlaes2\.php$/)
  }

  const daisycon = new Map<string, [string, string]>([
    ['familiebutikken', ['17030', '7']],
    ['minlillekjaere', ['19182', '1']],
    ['inkclub', ['13546', '1']],
    ['hometex', ['15499', '1']],
    ['biopeiser', ['15512', '1']],
    ['winestore', ['20111', '1']],
    ['supernerds', ['17252', '1']],
    ['barlifedaisycon', ['20130', '1']],
    ['billigmarkedet', ['17789', '1']],
    ['aigitime', ['17829', '7']],
    ['plakatbar', ['17695', '1']],
    ['kahoy', ['17828', '8']],
    ['festmagasinet', ['17845', '1']],
    ['strompe', ['19976', '7']],
    ['jmband', ['19878', '1']],
    ['pashminawear', ['20043', '7']],
  ])
  for (const [key, [programId, standardId]] of daisycon) {
    const program = partnerPrograms.find((item) => item.key === key)
    assert.ok(program, key)
    assert.equal(program.network, 'daisycon')
    assert.equal(isProgramEnabled(program), true)
    assert.equal(program.programId, programId)
    assert.equal(program.standardId, standardId)
    const feed = new URL(program.feedUrl)
    assert.equal(feed.hostname, 'daisycon.io')
    assert.equal(feed.searchParams.get('program_id'), programId)
    assert.equal(feed.searchParams.get('standard_id'), standardId)
    assert.equal(feed.searchParams.get('media_id'), '461494')
    assert.equal(feed.searchParams.has('token'), false)
  }

  assert.equal(partnerPrograms.filter((program) => program.key === 'bymagnet').length, 1)
  assert.equal(partnerPrograms.filter((program) => program.key === 'solarcamp').length, 1)
  assert.equal(partnerPrograms.filter((program) => program.key === 'bymoller' && program.enabled === false).length, 1)
  const keys = partnerPrograms.map((program) => program.key)
  assert.equal(new Set(keys).size, keys.length)
})

test('Didriksons stays off until an Awin data-feed key is configured', () => {
  const previousKey = process.env.AWIN_DATAFEED_API_KEY
  const previousUrl = process.env.AWIN_DIDRIKSONS_FEED_URL
  const previousAlt = process.env.DIDRIKSONS_FEED_URL
  delete process.env.AWIN_DATAFEED_API_KEY
  delete process.env.AWIN_DIDRIKSONS_FEED_URL
  delete process.env.DIDRIKSONS_FEED_URL
  try {
    const program = partnerPrograms.find((item) => item.key === 'didriksons')
    assert.ok(program)
    assert.equal(program.network, 'awin')
    assert.equal(program.programId, '127571')
    assert.equal(program.partnerId, '3203031')
    assert.equal(isProgramEnabled(program), false)
    assert.equal(activePartnerPrograms().some((item) => item.key === 'didriksons'), false)

    process.env.AWIN_DATAFEED_API_KEY = 'feed-key'
    assert.equal(isProgramEnabled(program), true)
    assert.equal(activePartnerPrograms().some((item) => item.key === 'didriksons'), true)
  } finally {
    if (previousKey == null) delete process.env.AWIN_DATAFEED_API_KEY
    else process.env.AWIN_DATAFEED_API_KEY = previousKey
    if (previousUrl == null) delete process.env.AWIN_DIDRIKSONS_FEED_URL
    else process.env.AWIN_DIDRIKSONS_FEED_URL = previousUrl
    if (previousAlt == null) delete process.env.DIDRIKSONS_FEED_URL
    else process.env.DIDRIKSONS_FEED_URL = previousAlt
  }
})
