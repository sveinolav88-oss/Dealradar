import assert from 'node:assert/strict'
import { test } from 'node:test'
import { subcategoryOf } from '../src/lib/subcategories'

test('pet products land in hund, katt, fugl and akvarium', () => {
  assert.equal(subcategoryOf({ name: 'DGS Aspen Dog Jacket Hundedekken', category: 'Dyr', merchant: 'Dog Gone Smart' }), 'Hund')
  assert.equal(subcategoryOf({ name: 'AFP Vintage katteleke', category: 'Dyr', merchant: 'Dyrebutikk.no' }), 'Katt')
  assert.equal(subcategoryOf({ name: 'Fugleleke Pinne Med Tau', category: 'Dyr', merchant: 'Dyrebutikk.no' }), 'Fugl')
  assert.equal(subcategoryOf({ name: 'Juwel HiFlex reflektor 1200 mm', category: 'Dyr', merchant: 'Dyrebutikk.no' }), 'Akvarium')
  assert.equal(subcategoryOf({ name: 'GPS tracker', category: 'Dyr', merchant: 'Katt i Norge' }), 'Katt')
  assert.equal(subcategoryOf({ name: 'Kamera uten dyrenavn', category: 'Dyr', merchant: 'Tropehagen.no' }), 'Annet')
  assert.equal(subcategoryOf({ name: 'Hundre poser', category: 'Dyr', merchant: 'Dyrebutikk.no' }), 'Annet')
})

test('garment words are not swallowed by a shorter stem', () => {
  assert.equal(subcategoryOf({ name: '2117 of Sweden Kidden, Skijakke, Junior', category: 'Vintersport', merchant: 'AktivVinter.no' }), 'Jakker')
  assert.equal(subcategoryOf({ name: 'Whistler Cheno Skisett, dame', category: 'Vintersport', merchant: 'AktivVinter.no' }), 'Ski og sett')
  assert.equal(subcategoryOf({ name: 'Hvit skjorte', category: 'Klær og sko', merchant: 'Satana.no' }), 'Skjorter')
  assert.equal(subcategoryOf({ name: 'Athletic unisex høy ankelsokk', category: 'Klær og sko', merchant: 'Kule Sokker' }), 'Sokker')
  assert.equal(subcategoryOf({ name: 'Kilpi Alpin, Regnbukser, Herre', category: 'Friluft og tur', merchant: 'AktivVinter.no' }), 'Regntøy')
  assert.equal(subcategoryOf({ name: 'Hendi Presentasjonstallerken', category: 'Hjem og hage', merchant: 'Barlife.no' }), 'Servise')
  assert.equal(subcategoryOf({ name: 'Cool Net slipesett 70x125mm', category: 'Verktøy', merchant: 'Carls.nu NO' }), 'Slipeutstyr')
})
