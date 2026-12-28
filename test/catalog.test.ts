import assert from 'node:assert/strict'
import { test } from 'node:test'
import { categoryIsProductName, normalizeCatalogCategory } from '../src/lib/categories'
import { MERCHANT_LISTING_CAP, selectDiverseDeals } from '../src/lib/ranking'
import { baseProductName, groupVariants } from '../src/lib/variants'

test('feed categories that are really product names are remapped', () => {
  assert.equal(categoryIsProductName(
    'Didriksons Arthur, Fiberdunjakke, Herre, DARK NIGHT BLUE',
    'Didriksons Arthur, Fiberdunjakke, Herre, DARK NIGHT BLUE',
  ), true)

  assert.equal(normalizeCatalogCategory({
    name: 'Didriksons Arthur, Fiberdunjakke, Herre, DARK NIGHT BLUE',
    brand: 'Didriksons',
    merchant: 'AktivVinter.no',
    category: 'Didriksons Arthur, Fiberdunjakke, Herre, DARK NIGHT BLUE',
  }), 'Vintersport')

  assert.equal(normalizeCatalogCategory({
    name: 'Helly Hansen Loke, Regnjakke, Herre, Washed Navy',
    brand: 'Helly Hansen',
    merchant: 'AktivVinter.no',
    category: 'Helly Hansen Loke, Regnjakke, Herre, Washed Navy',
  }), 'Friluft og tur')

  assert.equal(normalizeCatalogCategory({
    name: 'Drops Andes Garn Mix 0619 Beige',
    brand: 'Drops - Garnstudio',
    merchant: 'Ritohobby.no',
    category: 'Garn > Garnprodusenter > Drops - Garnstudio > DROPS Andes',
  }), 'Hobby og leker')

  assert.equal(normalizeCatalogCategory({
    name: 'Gavekort Dogsome',
    merchant: 'Dogsome.no',
    category: 'DYREEIER',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Dogsome All Year Off-Road Performance Turbukse Herre',
    merchant: 'Dogsome.no',
    category: 'DYREEIER > Friluftsliv > Tur og sykkel',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Eira Refleks Jakke',
    merchant: 'Dogsome.no',
    category: 'Dame klær og tur utstyr > DYREEIER > Friluftsliv > Jakke-Vest',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Athletic unisex høy ankelsokk',
    merchant: 'Kule Sokker',
    category: 'DYREEIER',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Sokk grå av bambus',
    merchant: 'Kule Sokker',
    category: 'DYREEIER > Kule unisex-sokker > Kule-sokker > Sokker-fottøy',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Stripet sokk med søt hund',
    merchant: 'Kule Sokker',
    category: 'DYREEIER > Hund > Kjæledyr > Sokker-fottøy',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Julius K9 Kobbel',
    merchant: 'Annen butikk',
    category: 'DYREEIER > Hunder > Hundekobbel',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Gavekort',
    merchant: 'Annen butikk',
    category: 'DYREEIER',
  }), 'Annet')

  assert.equal(normalizeCatalogCategory({
    name: 'Noe annet',
    merchant: 'Annen butikk',
    category: 'DYRE EIER',
  }), 'Annet')

  assert.equal(normalizeCatalogCategory({
    name: 'Aurora PRO solcelle lyslenke',
    brand: 'SolarCamp',
    merchant: 'SolarCamp.no',
    category: 'Solcellelamper > Solcellebelysning for vinterbruk',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Bambam, Barnets Første Hånd Og Fot Avtrykk',
    merchant: 'Byhappyme.com',
    category: 'Leker og spill',
  }), 'Hobby og leker')

  assert.equal(normalizeCatalogCategory({
    name: 'Athletic unisex høy ankelsokk',
    merchant: 'Kule Sokker',
    category: 'Ukategorisert',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Non-Stop Dogwear Solid Sock',
    merchant: 'Hund i Norge',
    category: 'HUND SOM HOBBY > Hunder > Potesokker',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Turbukse dame',
    merchant: 'Hund i Norge',
    category: 'Dame bukser',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Akvariegrus sort',
    merchant: 'Dyrebutikk.no',
    category: 'Akvariegrus og akvariedekor',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Kattemage',
    merchant: 'Buddys Choice NO',
    category: 'Kosttilskudd til katt',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Tea Tree Body Wash',
    merchant: 'Australian Bodycare NO',
    category: 'Produkter til daglig kroppspleie',
  }), 'Skjønnhet og personlig pleie')

  assert.equal(normalizeCatalogCategory({
    name: 'Nimue Cleansing Gel 140 ml',
    merchant: 'Staybeautiful Norge',
    category: 'BRANDS > NIMUE > Nimue Rens / Toner / Eksfoliering',
  }), 'Skjønnhet og personlig pleie')

  assert.equal(normalizeCatalogCategory({
    name: 'EMBRACE',
    merchant: 'Cana Care NO',
    category: 'Hudpleie',
  }), 'Skjønnhet og personlig pleie')

  assert.equal(normalizeCatalogCategory({
    name: 'HOUSE NORDIC Fargo Loungesett',
    merchant: 'BOBOHome.no',
    category: 'Møbler > Utendørsmøbler',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'DeepClean støvbeholder',
    merchant: 'Dibea',
    category: 'DeepClean',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'ASUS Vivobook 15',
    merchant: 'Proshop.no',
    category: 'Baerbar PC',
  }), 'Elektronikk')

  assert.equal(normalizeCatalogCategory({
    name: 'Sony WH-1000XM5',
    merchant: 'Proshop.no',
    category: 'Hodetelefoner',
  }), 'Elektronikk')

  assert.equal(normalizeCatalogCategory({
    name: 'Hurtta halsbånd',
    merchant: 'Proshop.no',
    category: 'Hund',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Madden NFL 23',
    merchant: 'Proshop.no',
    category: 'Spill',
  }), 'Hobby og leker')

  assert.equal(normalizeCatalogCategory({
    name: 'Philips Hue lys',
    merchant: 'Proshop.no',
    category: 'Lamper',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Fargeblyanter 12-pk',
    merchant: 'Proshop.no',
    category: 'Skoleutstyr',
  }), 'Annet')

  assert.equal(normalizeCatalogCategory({
    name: 'Norton Utilities Ultimate',
    merchant: 'Proshop.no',
    category: '',
  }), 'Elektronikk')

  assert.equal(normalizeCatalogCategory({
    name: 'Produkt',
    merchant: 'Akvaristikk.no',
    category: 'Ukategorisert',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Sirkulasjonspumpe',
    merchant: 'Annen butikk',
    category: 'Akvariepumper',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Vindjakke',
    merchant: 'Army Star NO',
    category: 'Overdeler',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Halskjede',
    merchant: 'byRavn.no',
    category: 'Halskjeder',
  }), 'Klær og sko')

  assert.equal(normalizeCatalogCategory({
    name: 'Mirka Slipeark 125',
    merchant: 'Carls.nu NO',
    category: 'Slipeark',
  }), 'Verktøy')

  assert.equal(normalizeCatalogCategory({
    name: 'M4 bolt',
    merchant: 'Beslagsmanden.no',
    category: 'Montering > Bolter',
  }), 'Verktøy')

  assert.equal(normalizeCatalogCategory({
    name: 'Home borrmaskin',
    merchant: 'Carls.nu NO',
    category: 'Home > Borrmaskiner',
  }), 'Verktøy')

  assert.equal(normalizeCatalogCategory({
    name: 'Dykkercomputer',
    merchant: 'Diving 2000 NO',
    category: 'Dykkerutstyr',
  }), 'Sport og trening')

  assert.equal(normalizeCatalogCategory({
    name: 'Liverpool Home Shirt',
    merchant: 'RetroFootballStore.no',
    category: 'Home',
  }), 'Sport og trening')

  assert.equal(normalizeCatalogCategory({
    name: 'Sovemaske',
    merchant: 'Nattelyst.no',
    category: 'Sovemasker, Soverommet',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Ansiktsolje',
    merchant: 'Marina Miracle',
    category: '',
  }), 'Skjønnhet og personlig pleie')

  assert.equal(normalizeCatalogCategory({
    name: 'Overvåkningskamera',
    merchant: 'Vstarcam Skandinavia',
    category: 'Ukategorisert',
  }), 'Elektronikk')

  assert.equal(normalizeCatalogCategory({
    name: 'Magnetkrok',
    merchant: 'ByMagnet.com NO',
    category: 'Magnet accessories',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Beredskapspose',
    merchant: 'Krisesikker.no',
    category: 'Oppvarming',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Hundemat',
    merchant: 'Gamedog Hundefor',
    category: 'HUND SOM HOBBY > Hundemat',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Gnagerbur',
    merchant: 'Gnagerbutikken',
    category: 'Bur',
  }), 'Dyr')

  assert.equal(normalizeCatalogCategory({
    name: 'Hummel Sanne Tights',
    merchant: 'Familiebutikken',
    category: 'Barneklær > Jenteklær > Leggings Jente',
  }), 'Baby og barn')

  assert.equal(normalizeCatalogCategory({
    name: 'Tonerkassett, erstatter OKI 47095703 Cyan',
    merchant: 'inkClub',
    category: '',
  }), 'Elektronikk')

  assert.equal(normalizeCatalogCategory({
    name: 'Optimisten',
    merchant: '99 Skulpturer NO',
    category: 'Bronzeskulpturer > Store skulpturer',
  }), 'Hjem og hage')

  assert.equal(normalizeCatalogCategory({
    name: 'Engelsk hjul Holzmann RSM710',
    merchant: 'Globaltools.no',
    category: 'Platesaks, valser og knekker',
  }), 'Verktøy')

  assert.equal(normalizeCatalogCategory({
    name: 'Skinn Armbånd "Ship"',
    merchant: 'Marjoe.no',
    category: 'Ringer',
  }), 'Annet')
})

test('size and color variants collapse to one deal', () => {
  const jackets = ['S', 'M', 'L'].map((size, index) => ({
    id: `jacket-${size}`,
    merchant: 'AktivVinter.no',
    name: `Didriksons Arvid, Fiberdunjakke, Herre, Black - ${size}`,
    currentPrice: 507,
    referencePrice: 900,
    imageUrl: 'https://cdn.example/arvid.jpg',
    score: { score: 65 - index },
  }))
  const shirt = {
    id: 'shirt',
    merchant: 'Satana.no',
    name: 'Aeonian LYNGEN T-shirt - Sort - M',
    currentPrice: 199,
    referencePrice: 399,
    imageUrl: 'https://cdn.example/lyngen.jpg',
    score: { score: 70 },
  }
  const grouped = groupVariants([...jackets, shirt])
  assert.equal(grouped.length, 2)
  const jacket = grouped.find((deal) => deal.merchant === 'AktivVinter.no')
  assert.equal(jacket?.variantCount, 3)
  assert.equal(jacket?.id, 'jacket-S')
  assert.equal(baseProductName('Aeonian LYNGEN T-shirt - Sort - M'), 'aeonian lyngen t shirt')
})

test('size and colour variants of the same dog jacket collapse to one deal', () => {
  const jackets = [
    'DGS Aspen Dog Jacket Hundedekken Vinterdekken - 20 cm - blå',
    'DGS Aspen Dog Jacket Hundedekken Vinterdekken - 20 cm - Svart X',
    'DGS Aspen Dog Jacket Hundedekken Vinterdekken - 65 cm - blå',
    'DGS Aspen Dog Jacket Hundedekken Vinterdekken - 55cm - Svart X',
    'DGS Aspen Dog Jacket Hundedekken Vinterdekken - 50 cm - Svart X',
  ].map((name, index) => ({
    id: `aspen-${index}`,
    merchant: 'Dog Gone Smart',
    name,
    currentPrice: 120 + index * 10,
    referencePrice: 699,
    imageUrl: `https://cdn.example/aspen-${index}.jpg`,
    productUrl: 'https://dgspetproducts.no/shop/dog-gone-smart-hundedekken-aspen/',
    score: { score: 72 - index },
  }))
  const grouped = groupVariants(jackets)
  assert.equal(grouped.length, 1)
  assert.equal(grouped[0]?.variantCount, 5)
  assert.equal(grouped[0]?.id, 'aspen-0')
  assert.equal(
    baseProductName('DGS Aspen Dog Jacket Hundedekken Vinterdekken - 20 cm - Svart X'),
    baseProductName('DGS Aspen Dog Jacket Hundedekken Vinterdekken - 65 cm - blå'),
  )
})

test('colour-only pillow variants collapse to one deal', () => {
  const grouped = groupVariants([
    {
      id: 'pute-kobber',
      merchant: 'HOME-TEX',
      name: 'Pyntepute - 45x45 cm - fuskepels - kobber',
      currentPrice: 80,
      referencePrice: 200,
      score: { score: 65 },
    },
    {
      id: 'pute-vinrod',
      merchant: 'HOME-TEX',
      name: 'Pyntepute - 45x45 cm - fuskepels - vinrød',
      currentPrice: 80,
      referencePrice: 200,
      score: { score: 64 },
    },
  ])
  assert.equal(grouped.length, 1)
  assert.equal(grouped[0]?.id, 'pute-kobber')
})

test('different products keep separate cards even when the titles look similar', () => {
  const grouped = groupVariants([
    {
      id: 'bok-1',
      merchant: 'Familiebutikken',
      name: 'Drømmen Om Paradis',
      currentPrice: 50,
      referencePrice: 399,
      score: { score: 65 },
    },
    {
      id: 'bok-2',
      merchant: 'Familiebutikken',
      name: 'Los Peregrinos',
      currentPrice: 50,
      referencePrice: 399,
      score: { score: 65 },
    },
  ])
  assert.equal(grouped.length, 2)
})

test('the default list does not let one merchant take every slot', () => {
  const deals = [
    ...Array.from({ length: 80 }, (_, index) => ({ id: `a${index}`, merchant: 'AktivVinter.no', score: 65 })),
    ...Array.from({ length: 20 }, (_, index) => ({ id: `s${index}`, merchant: 'Satana.no', score: 65 })),
  ]
  const selected = selectDiverseDeals(deals, 40, MERCHANT_LISTING_CAP, 2)
  const aktiv = selected.filter((deal) => deal.merchant === 'AktivVinter.no').length
  const satana = selected.filter((deal) => deal.merchant === 'Satana.no').length
  assert.equal(selected.length, 40)
  assert.ok(satana >= 10)
  assert.ok(aktiv < 40)
  assert.equal(selected[0].merchant, 'AktivVinter.no')
  const streak = selected.some((deal, index) => (
    index >= 2
    && deal.merchant === selected[index - 1].merchant
    && deal.merchant === selected[index - 2].merchant
    && selected.slice(index).some((later) => later.merchant !== deal.merchant)
  ))
  assert.equal(streak, false)
})
